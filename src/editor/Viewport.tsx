import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Hand,
  Maximize2,
  Minimize2,
  ZoomIn,
  ZoomOut,
  Crosshair,
  PenTool,
} from 'lucide-react';
import { defaultCamera, useCameras } from '../stores/camera';
import {
  projectFaces,
  projectPoint,
  generateGeometry,
  geometryBounds,
  isVisible,
  viewLabels,
  type Bounds,
  type Mesh,
  type View,
} from '../geometry/aircraft';
import { useEditor } from '../stores/editor';
import { PointTools } from './OutlineEditor';
import { isSurfaceCockpit } from '../schemas/project';

export function Viewport({
  view,
  cameraSession,
  meshes,
  bounds: incomingBounds,
  zoom,
  grid,
  blueprint,
  maximized,
  onMaximize,
}: {
  view: View;
  cameraSession: string;
  meshes: Mesh[];
  bounds: Bounds;
  zoom: number;
  grid: boolean;
  blueprint: boolean;
  maximized: boolean;
  onMaximize: () => void;
}) {
  const gridId = useId().replace(/:/g, '');
  const selectedId = useEditor((state) => state.selectedId);
  const select = useEditor((state) => state.select);
  const project = useEditor((state) => state.project);
  const gesture = useEditor((state) => state.gesture);
  const bounds = useMemo(
    () =>
      gesture ? geometryBounds(generateGeometry(gesture)) : incomingBounds,
    [gesture, incomingBounds],
  );
  const component = project.components.find((item) => item.id === selectedId);
  const canEdit =
    component !== undefined &&
    !component.locked &&
    !isSurfaceCockpit(component) &&
    isVisible(component, project.components);
  const cameras = useCameras();
  const camera =
    cameras.session === cameraSession
      ? (cameras.views[view] ?? defaultCamera)
      : defaultCamera;
  const pan = camera;
  const editing = camera.editPoints && canEdit;
  const setCamera = (change: Partial<typeof camera>) =>
    cameras.update(cameraSession, view, change);
  const svg = useRef<SVGSVGElement>(null);
  const [pointControls, setPointControls] = useState<HTMLDivElement | null>(
    null,
  );
  const moved = useRef(false);
  const [drag, setDrag] = useState<{
    x: number;
    y: number;
    startX: number;
    startY: number;
    id: number;
  } | null>(null);
  const faces = useMemo(() => projectFaces(meshes, view), [meshes, view]);
  const center = projectPoint(bounds.center, view);
  const scale = (425 / bounds.extent) * zoom * camera.zoom;
  useEffect(() => {
    const element = svg.current;
    if (!element) return;
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      if (useEditor.getState().gesture) return;
      const state = useCameras.getState();
      const current =
        state.session === cameraSession
          ? (state.views[view] ?? defaultCamera)
          : defaultCamera;
      const matrix = element.getScreenCTM();
      if (!matrix) return;
      const pointer = new DOMPoint(
        event.clientX,
        event.clientY,
      ).matrixTransform(matrix.inverse());
      const next = Math.max(
        0.25,
        Math.min(
          8,
          current.zoom *
            Math.exp(-Math.max(-100, Math.min(100, event.deltaY)) * 0.003),
        ),
      );
      const ratio = next / current.zoom;
      state.update(cameraSession, view, {
        zoom: next,
        x: pointer.x - (pointer.x - current.x) * ratio,
        y: pointer.y - (pointer.y - current.y) * ratio,
      });
    };
    const surface = element.parentElement!;
    surface.addEventListener('wheel', wheel, { passive: false });
    return () => surface.removeEventListener('wheel', wheel);
  }, [cameraSession, view]);
  const gridStep = bounds.extent > 80 ? 10 : bounds.extent > 35 ? 5 : 1;
  const scaledStep = gridStep * scale;
  return (
    <section
      className={`viewport ${maximized ? 'maximized' : ''}`}
      aria-label={`${viewLabels[view]} viewport`}
    >
      <header className="viewport-heading">
        <span>
          <span className="view-number">
            {view === 'top'
              ? '01'
              : view === 'front'
                ? '02'
                : view === 'side'
                  ? '03'
                  : '04'}
          </span>
          {viewLabels[view]}
        </span>
        <div className="viewport-tools">
          <button
            className="icon-button"
            aria-label={`Edit points in ${viewLabels[view]} view`}
            title={
              canEdit
                ? 'Edit the selected component in this view'
                : 'Select a visible, unlocked component to edit points'
            }
            aria-pressed={!!editing}
            disabled={!canEdit}
            onClick={() =>
              setCamera({ editPoints: !camera.editPoints, panMode: false })
            }
          >
            <PenTool size={14} />
          </button>
          <button
            className="icon-button"
            aria-label={`Pan ${viewLabels[view]} view`}
            title="Pan tool. Drag to move this view."
            aria-pressed={camera.panMode}
            onClick={() => setCamera({ panMode: !camera.panMode })}
          >
            <Hand size={14} />
          </button>
          {(pan.x !== 0 || pan.y !== 0 || camera.zoom !== 1) && (
            <button
              className="icon-button"
              title="Reset this camera"
              aria-label={`Center ${viewLabels[view]} view`}
              onClick={() => setCamera({ x: 0, y: 0, zoom: 1 })}
            >
              <Crosshair size={14} />
            </button>
          )}
          <button
            className="icon-button"
            aria-label={`${maximized ? 'Restore' : 'Maximize'} ${viewLabels[view]} view`}
            onClick={onMaximize}
          >
            {maximized ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
          </button>
        </div>
      </header>
      {editing && (
        <div className="viewport-point-slot" ref={setPointControls} />
      )}
      <div className="viewport-drawing">
        <svg
          ref={svg}
          viewBox="-300 -210 600 420"
          role="img"
          aria-label={`${viewLabels[view]} aircraft drawing`}
          data-view={view}
          tabIndex={0}
          aria-description="Drag empty space to pan, or enable the hand tool to drag over parts. Scroll to zoom. Arrow keys pan. Plus and minus zoom. Home resets this view."
          onKeyDown={(event) => {
            const delta: Record<string, number[]> = {
              ArrowLeft: [-15, 0],
              ArrowRight: [15, 0],
              ArrowUp: [0, -15],
              ArrowDown: [0, 15],
            };
            if (event.key === 'Home') {
              event.preventDefault();
              setCamera({ x: 0, y: 0, zoom: 1 });
            } else if (['+', '=', '-', '_'].includes(event.key)) {
              event.preventDefault();
              setCamera({
                zoom: Math.max(
                  0.25,
                  Math.min(
                    8,
                    camera.zoom *
                      (event.key === '-' || event.key === '_' ? 1 / 1.2 : 1.2),
                  ),
                ),
              });
            } else if (Object.hasOwn(delta, event.key)) {
              event.preventDefault();
              const [dx, dy] = delta[event.key];
              setCamera({ x: pan.x + dx, y: pan.y + dy });
            }
          }}
          className={drag ? 'panning' : camera.panMode ? 'pan-tool' : ''}
          onClickCapture={(event) => {
            if (moved.current || camera.panMode || event.altKey)
              event.stopPropagation();
          }}
          onPointerDown={(event) => {
            if (!event.isPrimary) return;
            moved.current = false;
            const overPart =
              event.target instanceof SVGElement &&
              event.target.closest('[data-component-id]');
            if (
              event.button === 1 ||
              (event.button === 0 &&
                (event.altKey || camera.panMode || !overPart))
            ) {
              event.preventDefault();
              event.currentTarget.focus({ preventScroll: true });
              event.currentTarget.setPointerCapture(event.pointerId);
              setDrag({
                x: event.clientX,
                y: event.clientY,
                startX: pan.x,
                startY: pan.y,
                id: event.pointerId,
              });
            }
          }}
          onPointerMove={(event) => {
            if (drag && drag.id === event.pointerId) {
              const rect = event.currentTarget.getBoundingClientRect();
              const unit = Math.max(600 / rect.width, 420 / rect.height);
              if (
                Math.hypot(event.clientX - drag.x, event.clientY - drag.y) > 3
              )
                moved.current = true;
              setCamera({
                x: drag.startX + (event.clientX - drag.x) * unit,
                y: drag.startY + (event.clientY - drag.y) * unit,
              });
            }
          }}
          onPointerUp={() => setDrag(null)}
          onPointerCancel={() => setDrag(null)}
          onLostPointerCapture={() => setDrag(null)}
        >
          <title>
            {viewLabels[view]} projection of the shared aircraft geometry
          </title>
          <defs>
            <pattern
              id={gridId}
              width={scaledStep}
              height={scaledStep}
              patternUnits="userSpaceOnUse"
              x={pan.x}
              y={pan.y}
            >
              <path
                d={`M ${scaledStep} 0 H 0 V ${scaledStep}`}
                fill="none"
                stroke="#283541"
                strokeWidth="0.6"
              />
            </pattern>
          </defs>
          {grid && !editing && (
            <rect
              x="-300"
              y="-210"
              width="600"
              height="420"
              fill={`url(#${gridId})`}
            />
          )}
          <g transform={`translate(${pan.x},${pan.y})`}>
            {grid && !editing && (
              <g
                stroke="#496073"
                strokeWidth="0.65"
                strokeDasharray="6 6"
                opacity="0.75"
              >
                <path d="M -300 0 H 300" />
                <path d="M 0 -210 V 210" />
              </g>
            )}
            <g
              transform={`scale(${scale}) translate(${-center[0]},${-center[1]})`}
            >
              {faces.map((face) => (
                <polygon
                  key={face.key}
                  data-component-id={face.id}
                  data-selected={selectedId === face.id}
                  points={face.points.map(([x, y]) => `${x},${y}`).join(' ')}
                  fill={blueprint ? '#203b53' : face.color}
                  stroke={
                    selectedId === face.id
                      ? '#6ab8ff'
                      : blueprint
                        ? '#7eadd0'
                        : '#53697d'
                  }
                  strokeWidth={selectedId === face.id ? 1.1 : 0.5}
                  vectorEffect="non-scaling-stroke"
                  strokeLinejoin="round"
                  onClick={(event) => {
                    if (!event.altKey) select(face.id);
                  }}
                />
              ))}
            </g>
          </g>
          {!faces.length && (
            <text x="0" y="0" textAnchor="middle" fill="#8b9baa" fontSize="14">
              {meshes.length
                ? 'All components are hidden'
                : 'Add a component to begin'}
            </text>
          )}
        </svg>
        {editing && component && (
          <PointTools
            key={component.id}
            component={component}
            overlay={{
              view,
              bounds,
              camera,
              zoom,
              controlsTarget: pointControls,
            }}
          />
        )}
      </div>
      <footer className="viewport-footer">
        <span className="axis-label">
          {view === 'top' || view === 'bottom'
            ? '↑ NOSE'
            : view === 'side'
              ? '← NOSE'
              : 'FRONT ELEVATION'}
        </span>
        <span>
          {editing
            ? 'Point editing'
            : grid
              ? `${gridStep} m grid`
              : 'Grid hidden'}{' '}
          · {Math.round(zoom * camera.zoom * 100)}%
        </span>
        <div className="viewport-zoom">
          <button
            className="icon-button"
            aria-label={`Zoom out ${viewLabels[view]} view`}
            disabled={camera.zoom <= 0.25}
            onClick={() =>
              setCamera({ zoom: Math.max(0.25, camera.zoom / 1.2) })
            }
          >
            <ZoomOut size={14} />
          </button>
          <button
            className="icon-button"
            aria-label={`Zoom in ${viewLabels[view]} view`}
            disabled={camera.zoom >= 8}
            onClick={() => setCamera({ zoom: Math.min(8, camera.zoom * 1.2) })}
          >
            <ZoomIn size={14} />
          </button>
        </div>
      </footer>
    </section>
  );
}
