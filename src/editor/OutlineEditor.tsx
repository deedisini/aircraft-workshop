import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Dialog } from 'radix-ui';
import { PenTool, Plus, Minus, Undo2, Redo2, RotateCcw } from 'lucide-react';
import {
  maxPoints,
  isBody,
  type AircraftComponent,
  type OutlineNode,
} from '../schemas/project';
import { useEditor } from '../stores/editor';
import {
  generateGeometry,
  geometryBounds,
  projectFaces,
  projectPoint,
  worldPosition,
  views,
  viewLabels,
  type Bounds,
  type Vec3,
  type View,
} from '../geometry/aircraft';
import type { Camera } from '../stores/camera';
import {
  projected,
  references,
  snapPosition,
  type SnapResult,
  type XY,
} from '../geometry/snapping';
import { PointSliders } from './PointSliders';
import { SnapControls } from './SnapControls';
import { snapLabels, toggleSnaps, useSnapping } from '../stores/snapping';
import {
  localPoint,
  bodyPoint,
  movePoint,
  outlineOf,
  segment,
  splitAfter,
  type Plane,
  type Target,
  type BodySide,
} from '../geometry/outline';

function coordinate(n: number) {
  return n.toFixed(3).replace(/(\.\d\d)0$/, '$1');
}

export function OutlineEditor({
  component,
  initialView,
  triggerLabel,
}: {
  component: AircraftComponent;
  initialView?: View;
  triggerLabel?: string;
}) {
  return (
    <Dialog.Root key={component.locked ? 'locked' : 'editable'}>
      <Dialog.Trigger asChild>
        <button className="edit-points" disabled={component.locked}>
          <PenTool size={15} /> {triggerLabel ?? 'Edit points'}
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content
          className="project-dialog outline-dialog"
          onKeyDown={(event) => {
            if (
              event.key.toLowerCase() === 's' &&
              !event.ctrlKey &&
              !event.altKey &&
              !event.metaKey &&
              !event.repeat &&
              !(event.target instanceof HTMLSelectElement) &&
              !(
                event.target instanceof HTMLInputElement &&
                event.target.type !== 'range'
              )
            ) {
              event.preventDefault();
              toggleSnaps();
            }
          }}
          onEscapeKeyDown={(event) => event.stopPropagation()}
        >
          <PointTools component={component} initialView={initialView} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function PointTools({
  component: c,
  initialView,
  overlay,
}: {
  component: AircraftComponent;
  initialView?: View;
  overlay?: {
    view: View;
    bounds: Bounds;
    camera: Camera;
    zoom: number;
    controlsTarget: HTMLElement | null;
  };
}) {
  const {
    project,
    updateComponent,
    undo,
    redo,
    past,
    future,
    beginGesture,
    endGesture,
    error,
    gesture,
  } = useEditor();
  const body = isBody(c);
  const snapping = useSnapping();
  const [snap, setSnap] = useState<SnapResult | null>(null);
  const [partPlane, setPartPlane] = useState<Plane>(
    c.kind === 'wing' ? 'top' : 'side',
  );
  const [bodySide, setBodySide] = useState<BodySide>('upper');
  const [mode, setMode] = useState<'part' | View>(initialView ?? 'part');
  const plane = overlay?.view ?? (mode === 'part' ? partPlane : mode);
  const aircraft = !!overlay || mode !== 'part';
  const meshes = useMemo(
    () => (aircraft ? generateGeometry(project) : []),
    [aircraft, project],
  );
  const sceneBounds = useMemo(
    () =>
      overlay?.bounds ??
      geometryBounds(gesture ? generateGeometry(gesture) : meshes),
    [overlay?.bounds, gesture, meshes],
  );
  const faces = useMemo(
    () => (aircraft && !overlay ? projectFaces(meshes, plane) : []),
    [aircraft, overlay, meshes, plane],
  );
  const position = worldPosition(c, project.components);
  const [partX, partY] = projectPoint(
    [position.x, position.y, position.z],
    plane,
  );
  const [selected, select] = useState(body ? 2 : 1);
  const [selectedPoints, setSelectedPoints] = useState<number[]>([
    body ? 2 : 1,
  ]);
  const nodes = outlineOf(c);
  const last = nodes.length - 1;
  const active = Math.min(selected, last);
  const node = nodes[active];
  const next = nodes[(active + 1) % nodes.length];
  const displayNode = (component: AircraftComponent, source: OutlineNode) => {
    if (!body || plane !== 'side' || bodySide === 'upper') return source;
    const mirror = (point?: Vec3) =>
      point ? ([point[0], point[1], -point[2]] as Vec3) : undefined;
    return {
      ...source,
      point: bodyPoint(component, source, 'lower'),
      incoming: mirror(source.incoming),
      outgoing: mirror(source.outgoing),
    };
  };
  const canSplit =
    nodes.length < maxPoints[c.kind] &&
    (!body || (active < last && next.point[0] - node.point[0] > 0.0002));
  const canRemove = body ? active > 0 && active < last : nodes.length > 3;
  const commit = (outline?: OutlineNode[]) => {
    if (outline && JSON.stringify(outline) === JSON.stringify(nodes)) return;
    updateComponent(c.id, { outline });
  };
  const [x, y, z] = localPoint(c, node.point);
  const stage = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 800, height: 380 });
  const [drag, setDrag] = useState<{
    id: number;
    x: number;
    y: number;
    index: number;
    target: Target;
    start: AircraftComponent;
    origin: XY;
    points: XY[];
    parts: ReturnType<typeof references>;
  } | null>(null);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) =>
      setSize(entry.contentRect),
    );
    observer.observe(stage.current!);
    function release() {
      endGesture();
      setDrag(null);
      setSnap(null);
    }
    window.addEventListener('blur', release);
    return () => {
      window.removeEventListener('blur', release);
      observer.disconnect();
      endGesture();
    };
  }, [endGesture]);

  // Keep a stable meter-to-pixel transform throughout pointer capture.
  const frame = drag?.start ?? c;
  const frameNodes = outlineOf(frame).map((source) =>
    displayNode(frame, source),
  );
  const displayNodes = nodes.map((source) => displayNode(c, source));
  const group = selectedPoints
    .filter((index) => index >= 0 && index < nodes.length)
    .sort((a, b) => a - b);
  const groupCenter: Vec3 =
    group.length > 1
      ? ([0, 1, 2].map(
          (axis) =>
            group.reduce(
              (sum, index) => sum + displayNodes[index].point[axis],
              0,
            ) / group.length,
        ) as Vec3)
      : displayNodes[active].point;
  const parts =
    snapping.enabled && (snapping.anchors || snapping.edges)
      ? (drag?.parts ?? references(c, project.components, plane))
      : [];
  const coords = frameNodes.flatMap((n) =>
    [n.point, n.incoming, n.outgoing]
      .filter((p): p is Vec3 => !!p)
      .map((p) => projectPoint(localPoint(frame, p), plane)),
  );
  const xs = coords.map((p) => p[0]),
    ys = coords.map((p) => p[1]);
  if (body) {
    if (plane === 'top') xs.push(...xs.map((v) => -v));
    else ys.push(...ys.map((v) => -v));
  }
  const left = Math.min(...xs),
    right = Math.max(...xs);
  const top = Math.min(...ys),
    bottom = Math.max(...ys);
  const unit = Math.min(size.width / 600, size.height / 420);
  const scale = aircraft
    ? ((unit * 425) / sceneBounds.extent) *
      (overlay?.zoom ?? 1) *
      (overlay?.camera.zoom ?? 1)
    : Math.min(
        (size.width - 76) / Math.max(0.1, right - left),
        (size.height - 76) / Math.max(0.1, bottom - top),
      );
  const center = projectPoint(sceneBounds.center, plane);
  const originX = aircraft
    ? size.width / 2 +
      (partX - center[0]) * scale +
      (overlay?.camera.x ?? 0) * unit
    : (size.width - (left + right) * scale) / 2;
  const originY = aircraft
    ? size.height / 2 +
      (partY - center[1]) * scale +
      (overlay?.camera.y ?? 0) * unit
    : (size.height - (top + bottom) * scale) / 2;
  const pitch = snapping.spacing * scale;
  const gridStride = Math.max(1, Math.ceil(5 / Math.max(pitch, 0.001)));
  const gridPitch = Math.max(5, pitch * gridStride);
  const guidePoint = ([a, b]: XY) => [originX + a * scale, originY + b * scale];
  function screen(p: Vec3) {
    const [a, b] = projectPoint(localPoint(c, p), plane);
    return [originX + a * scale, originY + b * scale];
  }
  const path = displayNodes
    .slice(0, body ? last : nodes.length)
    .map((n, i) => {
      const [a, b, d, e] = segment(n, displayNodes[(i + 1) % nodes.length]).map(
        screen,
      );
      return `${i === 0 ? 'M' + a : ''} C${b} ${d} ${e}`;
    })
    .join(' ');
  const [ax, ay] = screen(displayNodes[active].point);
  const handles: { type: Target; value: Vec3 }[] = [];
  if (bodySide === 'upper' || !body) {
    if (!body || active > 0)
      handles.push({
        type: 'incoming',
        value: segment(displayNodes.at(active - 1)!, displayNodes[active])[2],
      });
    if (!body || active < last)
      handles.push({
        type: 'outgoing',
        value: segment(
          displayNodes[active],
          displayNodes[(active + 1) % nodes.length],
        )[1],
      });
  }
  function marker(
    index: number,
    target: Target,
    value: Vec3,
    axis?: 'horizontal' | 'vertical',
    groupIndices?: number[],
  ) {
    const [pointLeft, pointTop] = screen(value);
    const left = pointLeft + (axis === 'horizontal' ? 34 : 0);
    const top = pointTop + (axis === 'vertical' ? -34 : 0);
    const label = axis
      ? `Move ${groupIndices && groupIndices.length > 1 ? `${groupIndices.length} selected points` : `point ${index + 1}`} along ${axis} axis`
      : target === 'point'
        ? `${body && bodySide === 'lower' ? 'Lower ' : ''}Point ${index + 1}`
        : target === 'incoming'
          ? 'Incoming handle'
          : 'Outgoing handle';
    return (
      <button
        key={`${target}${index}${axis ?? ''}`}
        className={`outline-marker${axis ? ` axis-arrow ${axis}` : ''}`}
        data-target={target}
        aria-label={label}
        title={label}
        aria-pressed={
          target === 'point' && !axis ? group.includes(index) : undefined
        }
        style={{ left, top }}
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0 || drag) return;
          event.stopPropagation();
          event.currentTarget.focus({ preventScroll: true });
          event.currentTarget.setPointerCapture(event.pointerId);
          select(index);
          if (!event.shiftKey && !axis) setSelectedPoints([index]);
          beginGesture();
          setDrag({
            id: event.pointerId,
            x: event.clientX,
            y: event.clientY,
            index,
            target,
            start: c,
            origin: projected(
              c,
              plane,
              axis && groupIndices?.length ? groupCenter : value,
            ),
            points: displayNodes.map((n) => projected(c, plane, n.point)),
            parts,
          });
        }}
        onClick={(event) => {
          select(index);
          if (event.shiftKey) {
            setSelectedPoints((current) =>
              current.includes(index)
                ? current.filter((item) => item !== index)
                : [...current, index],
            );
          } else if (!axis) setSelectedPoints([index]);
        }}
        onPointerMove={(event) => {
          if (
            !drag ||
            event.pointerId !== drag.id ||
            !useEditor.getState().gesture
          )
            return;
          const dx = event.clientX - drag.x,
            dy = event.clientY - drag.y;
          if (!dx && !dy) {
            setSnap(null);
            commit(drag.start.outline);
            return;
          }
          const [a, b] = drag.origin;
          const cursor: XY = [
            a + (axis === 'vertical' ? 0 : dx / scale),
            b + (axis === 'horizontal' ? 0 : dy / scale),
          ];
          const hit = event.altKey
            ? null
            : snapPosition(
                cursor,
                snapping,
                8 / scale,
                drag.points,
                drag.index,
                drag.target,
                !body,
                drag.parts,
              );
          const [u, v] = hit?.point ?? cursor;
          const snapped: XY = [
            axis === 'vertical' ? a : u,
            axis === 'horizontal' ? b : v,
          ];
          let outline = outlineOf(drag.start);
          for (const pointIndex of groupIndices?.length
            ? groupIndices
            : [drag.index]) {
            outline = movePoint(
              { ...drag.start, outline },
              plane,
              pointIndex,
              drag.target,
              snapped[0] - a,
              snapped[1] - b,
              bodySide,
            );
          }
          const movedIndices = groupIndices?.length
            ? groupIndices
            : [drag.index];
          const actualPoints = movedIndices.map((pointIndex) =>
            projected(
              drag.start,
              plane,
              displayNode(drag.start, outline[pointIndex])[drag.target]!,
            ),
          );
          const actual: XY = [
            actualPoints.reduce((sum, point) => sum + point[0], 0) /
              actualPoints.length,
            actualPoints.reduce((sum, point) => sum + point[1], 0) /
              actualPoints.length,
          ];
          setSnap(
            hit &&
              Math.hypot(actual[0] - snapped[0], actual[1] - snapped[1]) < 1e-7
              ? hit
              : null,
          );
          commit(outline);
        }}
        onLostPointerCapture={() => {
          setDrag(null);
          setSnap(null);
          endGesture();
        }}
        onKeyDown={(event) => {
          const step = event.shiftKey ? 0.1 : 0.01;
          const dx =
            axis !== 'vertical' && event.key === 'ArrowLeft'
              ? -step
              : axis !== 'vertical' && event.key === 'ArrowRight'
                ? step
                : 0;
          const dy =
            axis !== 'horizontal' && event.key === 'ArrowUp'
              ? -step
              : axis !== 'horizontal' && event.key === 'ArrowDown'
                ? step
                : 0;
          if (!(dx || dy)) return;
          event.preventDefault();
          event.stopPropagation();
          select(index);
          beginGesture();
          select(index);
          setSelectedPoints([index]);
          commit(movePoint(c, plane, index, target, dx, dy, bodySide));
        }}
        onKeyUp={endGesture}
        onBlur={endGesture}
      />
    );
  }
  return (
    <div
      className={overlay ? 'viewport-point-editor' : 'point-editor'}
      data-pan={overlay?.camera.panMode}
      onKeyDown={(event) => {
        if (
          overlay &&
          !event.defaultPrevented &&
          event.key.toLowerCase() === 's' &&
          !event.ctrlKey &&
          !event.metaKey &&
          !event.altKey &&
          !event.repeat &&
          !(event.target instanceof HTMLSelectElement) &&
          !(
            event.target instanceof HTMLInputElement &&
            event.target.type !== 'range'
          )
        ) {
          event.preventDefault();
          toggleSnaps();
        }
      }}
    >
      {!overlay && (
        <>
          <div className="dialog-heading">
            <div>
              <span className="eyebrow">
                {aircraft
                  ? `${viewLabels[plane]} aircraft view`
                  : body
                    ? c.kind === 'cockpit'
                      ? 'Cockpit profile'
                      : 'Fuselage profile'
                    : c.kind === 'wing'
                      ? 'Top view · Mirrored wing'
                      : 'Left side · Fin'}
              </span>
              <Dialog.Title>{c.name}</Dialog.Title>
            </div>
            <Dialog.Close className="primary">Done</Dialog.Close>
          </div>
          <Dialog.Description>
            Drag circles to move points and squares to bend curves. Arrows move
            the selected point or group along one axis. Shift-click points to
            build a group. Keyboard arrows move 0.01 m, Shift + arrows 0.1 m. S
            toggles snapping; hold Alt to bypass it while dragging.
          </Dialog.Description>
          <label className="field-label" htmlFor="point-editing-view">
            Editing view
          </label>
          <select
            id="point-editing-view"
            value={mode}
            onChange={(event) => {
              endGesture();
              setSnap(null);
              setMode(event.target.value as 'part' | View);
            }}
          >
            <option value="part">Part only</option>
            {views.map((view) => (
              <option key={view} value={view}>
                {viewLabels[view]} aircraft view
              </option>
            ))}
          </select>
          {aircraft && (
            <p className="subtle-note">
              {body && plane === 'front'
                ? 'Front station controls edit half-width and half-height. Use the point picker where stations overlap.'
                : body && plane === 'side'
                  ? 'Choose the upper or lower fuselage edge, then drag stations vertically to shape each side independently.'
                  : c.kind === 'wing' && plane === 'side'
                    ? 'This view edits fore/aft coordinates. Use Top or Bottom for span; Tip rise controls the wing slope.'
                    : c.kind === 'wing' && plane === 'front'
                      ? 'Points follow the wing’s span and rise. Fore/aft coordinates stay fixed. Use the point picker for overlapping points.'
                      : c.kind === 'fin' && plane !== 'side'
                        ? 'Edge-on outline: Front edits height; Top and Bottom edit fore/aft. Thickness controls width.'
                        : 'Edit the selected part in aircraft context. Parent offsets are included.'}
            </p>
          )}
          <div className="point-toolbar">
            {body && mode === 'part' && (
              <>
                <button
                  aria-pressed={plane === 'side'}
                  onClick={() => setPartPlane('side')}
                >
                  Side · Height
                </button>
                <button
                  aria-pressed={plane === 'top'}
                  onClick={() => setPartPlane('top')}
                >
                  Top · Width
                </button>
              </>
            )}
            {body && plane === 'side' && (
              <>
                <button
                  aria-pressed={bodySide === 'upper'}
                  onClick={() => setBodySide('upper')}
                >
                  Upper edge
                </button>
                <button
                  aria-pressed={bodySide === 'lower'}
                  onClick={() => setBodySide('lower')}
                >
                  Lower edge
                </button>
              </>
            )}
            <select
              aria-label="Selected point"
              value={active}
              onChange={(e) => {
                const index = Number(e.target.value);
                select(index);
                setSelectedPoints([index]);
              }}
            >
              {nodes.map((_, i) => (
                <option key={i} value={i}>
                  Point {i + 1}
                </option>
              ))}
            </select>
            <button
              disabled={!canSplit}
              title="Split the segment after this point"
              onClick={() => {
                commit(splitAfter(nodes, active));
                select(active + 1);
                setSelectedPoints([active + 1]);
              }}
            >
              <Plus size={15} />
              Add point
            </button>
            <button
              disabled={!canRemove}
              onClick={() => {
                commit(nodes.filter((_, i) => active !== i));
                select(Math.min(active, last - 1));
                setSelectedPoints([Math.min(active, last - 1)]);
              }}
            >
              <Minus size={15} />
              Remove point
            </button>
            <button
              disabled={!node.incoming && !node.outgoing}
              onClick={() =>
                commit(
                  nodes.map((n, i) => (i === active ? { point: n.point } : n)),
                )
              }
            >
              Reset handles
            </button>
          </div>
          <SnapControls />
        </>
      )}
      {overlay?.controlsTarget &&
        createPortal(
          <div className="viewport-point-controls">
            {body && plane === 'side' && (
              <>
                <button
                  aria-pressed={bodySide === 'upper'}
                  onClick={() => setBodySide('upper')}
                >
                  Upper edge
                </button>
                <button
                  aria-pressed={bodySide === 'lower'}
                  onClick={() => setBodySide('lower')}
                >
                  Lower edge
                </button>
              </>
            )}
            <select
              aria-label={`Selected point in ${viewLabels[plane]} view`}
              value={active}
              onChange={(event) => select(Number(event.target.value))}
            >
              {nodes.map((_, i) => (
                <option key={i} value={i}>
                  Point {i + 1}
                </option>
              ))}
            </select>
            <OutlineEditor
              component={c}
              initialView={plane}
              triggerLabel="Point tools"
            />
          </div>,
          overlay.controlsTarget,
        )}
      <div className="outline-workspace">
        <div
          ref={stage}
          className="point-stage"
          data-grid={snapping.enabled && snapping.grid}
        >
          <svg width="100%" height="100%" aria-hidden="true">
            {faces.map((face) => (
              <polygon
                key={face.key}
                points={face.points
                  .map(
                    ([a, b]) =>
                      `${originX + (a - partX) * scale},${originY + (b - partY) * scale}`,
                  )
                  .join(' ')}
                fill={face.color}
                fillOpacity={face.id === c.id ? 0.35 : 0.15}
                stroke="#53697d"
                strokeWidth="0.6"
              />
            ))}
            {snapping.enabled && snapping.grid && (
              <g stroke="#21313f" strokeWidth=".75">
                {Array.from(
                  { length: Math.ceil(size.width / gridPitch) + 1 },
                  (_, i) => {
                    const x = (originX % gridPitch) + i * gridPitch;
                    return <line key={i} x1={x} x2={x} y2={size.height} />;
                  },
                )}
                {Array.from(
                  { length: Math.ceil(size.height / gridPitch) + 1 },
                  (_, i) => {
                    const y = (originY % gridPitch) + i * gridPitch;
                    return <line key={i} y1={y} y2={y} x2={size.width} />;
                  },
                )}
              </g>
            )}
            {parts.map((part, i) => (
              <g
                key={i}
                className="snap-reference"
                fill="#8de6c1"
                stroke="#8de6c1"
              >
                {snapping.edges && (
                  <polyline
                    points={[
                      part.edges[0][0],
                      ...part.edges.map((edge) => edge[1]),
                    ]
                      .map((p) => guidePoint(p).join(','))
                      .join(' ')}
                    fill="none"
                    strokeDasharray="6 4"
                    opacity=".65"
                  />
                )}
                {snapping.anchors &&
                  part.anchors.map((p, j) => {
                    const [cx, cy] = guidePoint(p);
                    return (
                      <circle key={j} cx={cx} cy={cy} r="3" opacity=".85" />
                    );
                  })}
              </g>
            ))}
            {body && plane !== 'front' && (
              <path
                d={
                  plane === 'top' || plane === 'bottom'
                    ? `M${originX} 0 V${size.height}`
                    : `M0 ${originY} H${size.width}`
                }
                stroke="#7294b1"
                strokeDasharray="8 6"
              />
            )}
            <path
              d={body ? path : path + 'Z'}
              stroke="#addaff"
              strokeWidth={2}
              fill={body ? 'none' : c.color}
              fillOpacity=".22"
            />
            {body && plane !== 'front' && (
              <path
                d={path}
                stroke="#7d9fbb"
                strokeWidth={1.5}
                fill="none"
                transform={
                  plane === 'top' || plane === 'bottom'
                    ? `translate(${originX * 2} 0) scale(-1 1)`
                    : `translate(0 ${originY * 2}) scale(1 -1)`
                }
              />
            )}
            {handles.map(({ type, value }) => {
              const [hx, hy] = screen(value);
              return (
                <line
                  key={type}
                  x1={ax}
                  y1={ay}
                  x2={hx}
                  y2={hy}
                  stroke="#eac383"
                  strokeDasharray="4 3"
                />
              );
            })}
            {snap && snapping.enabled && (
              <g stroke="#8de6c1" strokeWidth="1.5" fill="none">
                {snap.guides.map(([a, b], i) => {
                  const [x1, y1] = guidePoint(a),
                    [x2, y2] = guidePoint(b);
                  return (
                    <line
                      key={i}
                      x1={x1}
                      x2={x2}
                      y1={y1}
                      y2={y2}
                      strokeDasharray="5 3"
                    />
                  );
                })}
                <circle
                  cx={guidePoint(snap.point)[0]}
                  cy={guidePoint(snap.point)[1]}
                  r="11"
                />
              </g>
            )}
          </svg>
          {displayNodes.map(
            (n, i) => i !== active && marker(i, 'point', n.point),
          )}
          {marker(active, 'point', displayNodes[active].point)}
          {marker(active, 'point', groupCenter, 'horizontal', group)}
          {marker(active, 'point', groupCenter, 'vertical', group)}
          {snapping.enabled && snapping.grid && gridStride > 1 && (
            <span className="grid-scale">
              Grid lines every{' '}
              {Number((gridStride * snapping.spacing).toFixed(2))} m
            </span>
          )}
          {handles.map(({ type, value }) => marker(active, type, value))}
          {snap && snapping.enabled && (
            <span className="snap-cue">
              {snapLabels[snap.mode]}
              {snap.part && ' · ' + snap.part}
            </span>
          )}
        </div>
        {!overlay && (
          <PointSliders
            component={c}
            plane={plane}
            active={active}
            onSelect={select}
          />
        )}
      </div>
      {!overlay && (
        <>
          <div className="point-toolbar">
            <output>
              X {coordinate(x)} m · Y {coordinate(y)} m · Z {coordinate(z)} m
            </output>
            <button disabled={!past.length} onClick={undo}>
              <Undo2 size={15} />
              Undo
            </button>
            <button disabled={!future.length} onClick={redo}>
              <Redo2 size={15} />
              Redo
            </button>
            <button
              disabled={!c.outline}
              onClick={() => {
                commit();
                select(body ? 2 : 1);
              }}
            >
              <RotateCcw size={14} />
              Reset outline
            </button>
          </div>
          {error && (
            <p className="dialog-error" role="alert">
              {error}
            </p>
          )}
        </>
      )}
    </div>
  );
}
