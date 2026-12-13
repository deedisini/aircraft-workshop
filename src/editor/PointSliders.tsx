import { useEffect, useRef, useState } from 'react';
import type { AircraftComponent } from '../schemas/project';
import { outlineOf, type Plane } from '../geometry/outline';
import { pointControls, setCoordinate } from '../geometry/controls';
import { useEditor } from '../stores/editor';
import { NumberField } from './Fields';

export function PointSliders({
  component,
  plane,
  active,
  onSelect,
}: {
  component: AircraftComponent;
  plane?: Plane;
  active?: number;
  onSelect?: (index: number) => void;
}) {
  const update = useEditor((state) => state.updateComponent);
  const nodes = outlineOf(component);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = list.current;
    if (!box || active === undefined) return;
    const row = box.children[active] as HTMLElement | undefined;
    if (!row) return;
    if (row.offsetTop < box.scrollTop) box.scrollTop = row.offsetTop;
    else if (
      row.offsetTop + row.offsetHeight >
      box.scrollTop + box.clientHeight
    )
      box.scrollTop = row.offsetTop + row.offsetHeight - box.clientHeight;
  }, [active, nodes.length, plane]);
  return (
    <div
      className="point-sliders"
      ref={list}
      aria-label="Point coordinates"
      role="group"
    >
      {nodes.map((_, index) => (
        <div
          key={index}
          className="coordinate-row"
          data-active={active === index}
          onFocusCapture={() => onSelect?.(index)}
        >
          {pointControls(component, nodes, index)
            .filter(
              ({ axis }) =>
                !plane ||
                axis !==
                  (plane === 'side' ? 'Y' : plane === 'front' ? 'X' : 'Z'),
            )
            .map(({ axis, value, spec }) => (
              <NumberField
                key={axis}
                spec={spec}
                value={value}
                metric
                resettable={false}
                disabled={
                  component.locked ||
                  spec.min.toFixed(3) === spec.max.toFixed(3)
                }
                onCommit={(amount) =>
                  update(component.id, {
                    outline: setCoordinate(component, index, axis, amount),
                  })
                }
              />
            ))}
        </div>
      ))}
    </div>
  );
}

export function PointProperties({
  component,
}: {
  component: AircraftComponent;
}) {
  const [expanded, setExpanded] = useState(false);
  return (
    <details
      className="point-properties"
      onToggle={(event) => setExpanded(event.currentTarget.open)}
    >
      <summary>Point coordinates ({outlineOf(component).length})</summary>
      {expanded && <PointSliders component={component} />}
    </details>
  );
}
