import { LockKeyhole, Settings2 } from 'lucide-react';
import { dimensionControls } from '../geometry/controls';
import { PointProperties } from './PointSliders';
import { subtreeIds, useEditor } from '../stores/editor';
import { NumberField, TextField } from './Fields';
import { OutlineEditor } from './OutlineEditor';
import { cockpitStyles, type CockpitStyle } from '../schemas/project';
import { cockpitStyleLabels } from '../catalog/cockpits';

export function Properties() {
  const {
    project,
    selectedId,
    updateComponent,
    updateParameter,
    renameProject,
    beginGesture,
    endGesture,
    setCockpitStyle,
  } = useEditor();
  const component = project.components.find((item) => item.id === selectedId);
  const descendants = component
    ? subtreeIds(project, component.id)
    : new Set<string>();
  return (
    <aside className="panel properties-panel" aria-label="Properties">
      <div className="panel-heading">
        <span>
          <Settings2 size={15} /> Properties
        </span>
        <span className="eyebrow">METERS</span>
      </div>
      <section className="property-section project-details">
        <TextField
          label="Project name"
          value={project.name}
          maxLength={100}
          onCommit={renameProject}
        />
      </section>
      {component ? (
        <div key={component.id} className="component-properties">
          <section className="property-section">
            <div className="section-heading">
              <h2>
                {component.kind === 'wing'
                  ? 'Paired lifting surface'
                  : component.kind === 'fin'
                    ? 'Vertical surface'
                    : component.kind === 'cockpit'
                      ? 'Cockpit geometry'
                      : 'Body geometry'}
              </h2>
              <span className="type-badge">{component.kind}</span>
            </div>
            {component.locked && (
              <p className="lock-note">
                <LockKeyhole size={13} /> Locked. Unlock in the assembly panel
                to edit.
              </p>
            )}
            <TextField
              label="Component name"
              value={component.name}
              disabled={component.locked}
              onCommit={(name) => updateComponent(component.id, { name })}
            />
            {component.kind === 'cockpit' && (
              <>
                <label className="field-label" htmlFor="cockpit-style">
                  Cockpit style
                </label>
                <select
                  id="cockpit-style"
                  value={component.style}
                  disabled={component.locked}
                  onChange={(event) =>
                    setCockpitStyle(
                      component.id,
                      event.target.value as CockpitStyle,
                    )
                  }
                >
                  {cockpitStyles.map((style) => (
                    <option key={style} value={style}>
                      {cockpitStyleLabels[style]}
                    </option>
                  ))}
                </select>
                <p className="subtle-note">
                  {component.style === 'open'
                    ? 'Open rim and windscreen with a shallow well. Does not cut into the parent fuselage.'
                    : component.style === 'bubble'
                      ? 'Rounded canopy for fighters, gliders and similar designs.'
                      : 'Faceted windshield and enclosed cabin roof.'}
                  {component.outline &&
                    ' Custom points are kept. Reset outline in the point editor to use this style’s default profile.'}
                </p>
              </>
            )}
            <OutlineEditor component={component} />
            {dimensionControls(component).map(({ spec, value }) => (
              <NumberField
                key={spec.key}
                spec={spec}
                value={value}
                metric
                disabled={component.locked || spec.min === spec.max}
                onCommit={(value) =>
                  updateParameter(component.id, spec.key, value)
                }
              />
            ))}
            <PointProperties component={component} />
            {component.kind === 'wing' && (
              <p className="subtle-note">
                Both sides update together. Span is the full left-to-right
                width.
              </p>
            )}
          </section>
          <section className="property-section">
            <div className="section-heading">
              <h2>Placement</h2>
              <span className="eyebrow">RELATIVE TO PARENT</span>
            </div>
            <label className="field-label" htmlFor="parent-component">
              Attach to
            </label>
            <select
              id="parent-component"
              value={component.parentId ?? ''}
              disabled={component.locked}
              onChange={(event) =>
                updateComponent(component.id, {
                  parentId: event.target.value || null,
                })
              }
            >
              <option value="">Aircraft origin</option>
              {project.components
                .filter((item) => !descendants.has(item.id))
                .map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
            </select>
            {(['x', 'y', 'z'] as const).map((axis) => (
              <NumberField
                key={axis}
                axis={axis}
                disabled={component.locked}
                spec={{
                  key: axis,
                  label: `${axis.toUpperCase()} · ${axis === 'x' ? 'Fore / aft' : axis === 'y' ? 'Left / right' : 'Up / down'}`,
                  min: -200,
                  max: 200,
                  step: 0.1,
                  default: 0,
                }}
                value={component.position[axis]}
                onCommit={(value) =>
                  updateComponent(component.id, {
                    position: { ...component.position, [axis]: value },
                  })
                }
              />
            ))}
            <p className="subtle-note">
              Hold an arrow to repeat 0.1 m steps. Changing the parent keeps
              these offsets and moves the attached assembly.
            </p>
          </section>
          <section className="property-section appearance-section">
            <h2>Appearance</h2>
            <label className="color-control">
              <span>Surface color</span>
              <span>{component.color.toUpperCase()}</span>
              <input
                type="color"
                aria-label="Surface color"
                value={component.color}
                disabled={component.locked}
                onFocus={beginGesture}
                onBlur={endGesture}
                onChange={(event) =>
                  updateComponent(component.id, { color: event.target.value })
                }
              />
            </label>
          </section>
        </div>
      ) : (
        <div className="empty-hint">
          Select an aircraft component to edit its geometry and placement.
        </div>
      )}
    </aside>
  );
}
