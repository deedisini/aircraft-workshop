import { Magnet } from 'lucide-react';
import type { SnapMode } from '../geometry/snapping';
import { snapLabels, toggleSnaps, useSnapping } from '../stores/snapping';
const hints: Record<SnapMode, string> = {
  grid: 'Round drag positions to the selected spacing',
  datum: 'Snap to the local centerline and zero station',
  align: 'Match either coordinate of another outline point',
  square: 'Make a 90° corner with the adjacent segment',
  anchors: 'Snap to an anchor on another visible part',
  edges: 'Snap to a projected outline on another visible part',
};
export function SnapControls() {
  const options = useSnapping();
  return (
    <div
      className="point-toolbar snap-toolbar"
      role="group"
      aria-label="Snapping"
    >
      <button
        aria-pressed={options.enabled}
        title="Toggle all snapping (S). Hold Alt to bypass."
        aria-keyshortcuts="S"
        onClick={toggleSnaps}
      >
        <Magnet size={15} />
        Snap
      </button>
      {(Object.keys(snapLabels) as SnapMode[]).map((key) => (
        <button
          key={key}
          aria-pressed={options[key]}
          title={hints[key]}
          disabled={!options.enabled}
          onClick={() => useSnapping.setState({ [key]: !options[key] })}
        >
          {snapLabels[key]}
        </button>
      ))}
      <select
        aria-label="Grid spacing"
        disabled={!options.enabled || !options.grid}
        value={options.spacing}
        onChange={(event) =>
          useSnapping.setState({ spacing: Number(event.target.value) })
        }
      >
        {[0.05, 0.1, 0.25, 0.5, 1].map((value) => (
          <option value={value} key={value}>
            {value} m
          </option>
        ))}
      </select>
    </div>
  );
}
