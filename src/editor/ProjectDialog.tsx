import { useEffect, useState } from 'react';
import { Dialog } from 'radix-ui';
import { FilePlus2, FolderOpen, Plane, X } from 'lucide-react';
import { templates, createProject } from '../catalog/templates';
import {
  generateGeometry,
  geometryBounds,
  projectFaces,
  projectPoint,
} from '../geometry/aircraft';
import { listProjects } from '../storage/projects';
import type { AircraftProject } from '../schemas/project';

const previews = Object.fromEntries(
  templates.map((template) => {
    const meshes = generateGeometry(createProject(template.id));
    const bounds = geometryBounds(meshes);
    return [
      template.id,
      {
        faces: projectFaces(meshes, 'top'),
        center: projectPoint(bounds.center, 'top'),
        scale: 100 / bounds.extent,
      },
    ];
  }),
);

export function ProjectDialog({
  mode,
  onClose,
  onCreate,
  onOpen,
  busy,
  currentId,
}: {
  mode: 'new' | 'open';
  onClose: () => void;
  onCreate: (id: string) => void;
  onOpen: (id: string) => void;
  busy: boolean;
  currentId: string;
}) {
  const [tab, setTab] = useState(mode);
  const [projects, setProjects] = useState<AircraftProject[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    listProjects()
      .then((result) => {
        if (!active) return;
        setProjects(result.projects);
        if (result.invalidCount)
          setError(
            `${result.invalidCount} unreadable project(s) were left untouched in storage.`,
          );
        setLoading(false);
      })
      .catch((reason: unknown) => {
        if (active) {
          setError(
            reason instanceof Error
              ? reason.message
              : 'Could not read local projects.',
          );
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="project-dialog" aria-busy={busy}>
          <div className="dialog-heading">
            <div>
              <span className="eyebrow">YOUR LOCAL WORKSHOP</span>
              <Dialog.Title>Project library</Dialog.Title>
            </div>
            <Dialog.Close
              className="icon-button"
              aria-label="Close project library"
              disabled={busy}
            >
              <X size={19} />
            </Dialog.Close>
          </div>
          <Dialog.Description>
            Choose a starting point or pick up a saved design. Your current
            project is saved before switching. Templates provide the main
            airframe and cockpit canopy. Engines and landing gear are still to
            come.
          </Dialog.Description>
          <div className="dialog-tabs">
            <button
              className={tab === 'new' ? 'active' : ''}
              aria-pressed={tab === 'new'}
              onClick={() => setTab('new')}
            >
              <FilePlus2 size={15} /> New aircraft
            </button>
            <button
              className={tab === 'open' ? 'active' : ''}
              aria-pressed={tab === 'open'}
              onClick={() => setTab('open')}
            >
              <FolderOpen size={15} /> Local projects{' '}
              <span className="count">{projects.length}</span>
            </button>
          </div>
          {error && (
            <p className="dialog-error" role="alert">
              {error}
            </p>
          )}
          {tab === 'new' ? (
            <div className="template-grid">
              {templates.map((template) => {
                const preview = previews[template.id];
                return (
                  <button
                    className="template-card"
                    disabled={busy}
                    key={template.id}
                    onClick={() => onCreate(template.id)}
                  >
                    <div className="template-preview">
                      <span className="template-designation">
                        {template.designation}
                      </span>
                      {template.id === 'blank' ? (
                        <FilePlus2 size={36} strokeWidth={1} />
                      ) : (
                        <svg viewBox="-70 -60 140 120" aria-hidden="true">
                          <g
                            transform={`scale(${preview.scale}) translate(${-preview.center[0]},${-preview.center[1]})`}
                          >
                            {preview.faces.map((face) => (
                              <polygon
                                key={face.key}
                                points={face.points
                                  .map(([x, y]) => `${x},${y}`)
                                  .join(' ')}
                                fill="#89a6bf"
                                stroke="#bfd7ec"
                                strokeWidth="0.35"
                                vectorEffect="non-scaling-stroke"
                              />
                            ))}
                          </g>
                        </svg>
                      )}
                    </div>
                    <div className="template-card-content">
                      <h3>{template.name}</h3>
                      <p>{template.description}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="saved-projects">
              {loading && <p>Reading local projects…</p>}
              {!loading && !projects.length && (
                <p className="empty-hint">
                  No saved projects yet. Save your aircraft to keep it here.
                </p>
              )}
              {projects.map((project) => (
                <button
                  key={project.id}
                  className="saved-project"
                  disabled={busy}
                  onClick={() => onOpen(project.id)}
                >
                  <Plane size={22} />
                  <span>
                    <strong>{project.name}</strong>
                    <small>
                      {project.components.length} components ·{' '}
                      {new Date(project.updatedAt).toLocaleString()}
                    </small>
                  </span>
                  <span className="saved-project-tag">
                    {project.id === currentId ? 'CURRENT' : 'OPEN'}
                  </span>
                </button>
              ))}
            </div>
          )}
          <div className="dialog-footer">
            <span className="small-dot" /> Stored on this device · No account
            needed
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
