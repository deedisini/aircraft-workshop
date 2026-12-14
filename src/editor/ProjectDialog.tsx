import { useCallback, useEffect, useMemo, useState } from 'react';
import { Dialog } from 'radix-ui';
import {
  Check,
  FilePlus2,
  FolderOpen,
  Pencil,
  Plane,
  Trash2,
  X,
} from 'lucide-react';
import { templates, createProject } from '../catalog/templates';
import {
  generateGeometry,
  geometryBounds,
  projectFaces,
  projectPoint,
} from '../geometry/aircraft';
import { listProjects } from '../storage/projects';
import type { AircraftProject } from '../schemas/project';
import { ConfirmDialog } from './ConfirmDialog';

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

type ProjectSort = 'date' | 'name' | 'components';

function sortProjects(projects: AircraftProject[], sort: ProjectSort) {
  return [...projects].sort((a, b) => {
    if (sort === 'name') {
      const result = a.name.localeCompare(b.name, undefined, {
        numeric: true,
        sensitivity: 'base',
      });
      return result || b.updatedAt.localeCompare(a.updatedAt);
    }
    if (sort === 'components') {
      return (
        b.components.length - a.components.length ||
        b.updatedAt.localeCompare(a.updatedAt) ||
        a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
      );
    }
    return (
      b.updatedAt.localeCompare(a.updatedAt) ||
      a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
    );
  });
}

export function ProjectDialog({
  mode,
  onClose,
  onCreate,
  onOpen,
  onDelete,
  onRename,
  busy,
  currentId,
}: {
  mode: 'new' | 'open';
  onClose: () => void;
  onCreate: (id: string) => void;
  onOpen: (id: string) => void;
  onDelete: (ids: string[]) => Promise<void>;
  onRename: (updates: { id: string; name: string }[]) => Promise<void>;
  busy: boolean;
  currentId: string;
}) {
  const [tab, setTab] = useState(mode);
  const [projects, setProjects] = useState<AircraftProject[]>([]);
  const [sort, setSort] = useState<ProjectSort>('date');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [pendingDelete, setPendingDelete] = useState<string[] | null>(null);
  const [renameId, setRenameId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [batchRename, setBatchRename] = useState(false);
  const [batchRenameValue, setBatchRenameValue] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const result = await listProjects();
      setProjects(result.projects);
      setSelectedIds((current) => {
        const valid = new Set(result.projects.map((project) => project.id));
        return new Set([...current].filter((id) => valid.has(id)));
      });
      setError(
        result.invalidCount
          ? `${result.invalidCount} unreadable project(s) were left untouched in storage.`
          : '',
      );
    } catch (reason: unknown) {
      setError(
        reason instanceof Error
          ? reason.message
          : 'Could not read local projects.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void refresh(), 0);
    return () => window.clearTimeout(timer);
  }, [refresh]);

  const orderedProjects = useMemo(
    () => sortProjects(projects, sort),
    [projects, sort],
  );
  const allSelected =
    orderedProjects.length > 0 &&
    orderedProjects.every((project) => selectedIds.has(project.id));
  const selectedProjects = orderedProjects.filter((project) =>
    selectedIds.has(project.id),
  );

  const toggleSelected = (id: string) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAll = () => {
    setSelectedIds(
      allSelected
        ? new Set()
        : new Set(orderedProjects.map((project) => project.id)),
    );
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    const ids = pendingDelete;
    setPendingDelete(null);
    await onDelete(ids);
    await refresh();
  };

  const saveRename = async () => {
    if (!renameId) return;
    const name = renameValue.trim();
    if (!name) {
      setError('Project names cannot be empty.');
      return;
    }
    setRenameId(null);
    await onRename([{ id: renameId, name }]);
    await refresh();
  };

  const saveBatchRename = async () => {
    const prefix = batchRenameValue.trim();
    if (!prefix) {
      setError('Enter a name prefix for the selected projects.');
      return;
    }
    if (prefix.length > 94) {
      setError('The name prefix must be 94 characters or shorter.');
      return;
    }
    const updates = selectedProjects.map((project, index) => ({
      id: project.id,
      name: `${prefix} ${index + 1}`,
    }));
    setBatchRename(false);
    await onRename(updates);
    await refresh();
  };

  const pendingNames = (pendingDelete ?? [])
    .map((id) => projects.find((project) => project.id === id)?.name)
    .filter((name): name is string => Boolean(name));
  const deletingCurrent = (pendingDelete ?? []).includes(currentId);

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
              {!loading && projects.length > 0 && (
                <>
                  <div className="saved-project-toolbar">
                    <label className="selection-toggle">
                      <input
                        type="checkbox"
                        aria-label="Select all projects"
                        checked={allSelected}
                        onChange={selectAll}
                      />
                      Select all
                    </label>
                    <label className="sort-control">
                      <span>Sort</span>
                      <select
                        aria-label="Sort projects"
                        value={sort}
                        onChange={(event) =>
                          setSort(event.target.value as ProjectSort)
                        }
                      >
                        <option value="date">By date</option>
                        <option value="name">By name</option>
                        <option value="components">By component amount</option>
                      </select>
                    </label>
                  </div>
                  {selectedProjects.length > 0 && (
                    <div className="saved-project-bulk-actions">
                      <span>{selectedProjects.length} selected</span>
                      <button
                        type="button"
                        onClick={() => {
                          setBatchRename(true);
                          setBatchRenameValue('');
                        }}
                        disabled={busy}
                      >
                        <Pencil size={14} /> Rename selected
                      </button>
                      <button
                        type="button"
                        className="danger-action"
                        onClick={() =>
                          setPendingDelete(
                            selectedProjects.map((project) => project.id),
                          )
                        }
                        disabled={busy}
                      >
                        <Trash2 size={14} /> Delete selected
                      </button>
                    </div>
                  )}
                </>
              )}
              {!loading && !projects.length && (
                <p className="empty-hint">
                  No saved projects yet. Save your aircraft to keep it here.
                </p>
              )}
              {orderedProjects.map((project) => (
                <div
                  key={project.id}
                  className="saved-project"
                  data-project-id={project.id}
                >
                  <input
                    type="checkbox"
                    aria-label={`Select ${project.name}`}
                    checked={selectedIds.has(project.id)}
                    onChange={() => toggleSelected(project.id)}
                    disabled={busy}
                  />
                  {renameId === project.id ? (
                    <form
                      className="saved-project-rename"
                      onSubmit={(event) => {
                        event.preventDefault();
                        void saveRename();
                      }}
                    >
                      <input
                        aria-label={`Rename ${project.name}`}
                        value={renameValue}
                        maxLength={100}
                        onChange={(event) => setRenameValue(event.target.value)}
                        autoFocus
                      />
                      <button
                        type="submit"
                        className="icon-button"
                        aria-label={`Save renamed ${project.name}`}
                        disabled={busy}
                      >
                        <Check size={15} />
                      </button>
                      <button
                        type="button"
                        className="icon-button"
                        aria-label={`Cancel renaming ${project.name}`}
                        onClick={() => setRenameId(null)}
                        disabled={busy}
                      >
                        <X size={15} />
                      </button>
                    </form>
                  ) : (
                    <button
                      type="button"
                      className="saved-project-open"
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
                  )}
                  {renameId !== project.id && (
                    <div className="saved-project-actions">
                      <button
                        type="button"
                        className="icon-button"
                        aria-label="Rename project"
                        title={`Rename ${project.name}`}
                        onClick={() => {
                          setRenameId(project.id);
                          setRenameValue(project.name);
                          setBatchRename(false);
                        }}
                        disabled={busy}
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        className="icon-button danger"
                        aria-label="Delete project"
                        title={`Delete ${project.name}`}
                        onClick={() => setPendingDelete([project.id])}
                        disabled={busy}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
          <div className="dialog-footer">
            <span className="small-dot" /> Stored on this device · No account
            needed
          </div>
        </Dialog.Content>
      </Dialog.Portal>
      {batchRename && (
        <Dialog.Root
          open
          onOpenChange={(open) => {
            if (!open && !busy) setBatchRename(false);
          }}
        >
          <Dialog.Portal>
            <Dialog.Overlay className="dialog-overlay confirm-overlay" />
            <Dialog.Content className="batch-rename-panel">
              <Dialog.Title>Rename selected projects</Dialog.Title>
              <Dialog.Description>
                Each selected project will receive this prefix followed by its
                order number.
              </Dialog.Description>
              <label htmlFor="batch-rename-prefix">Name prefix</label>
              <input
                id="batch-rename-prefix"
                value={batchRenameValue}
                maxLength={94}
                onChange={(event) => setBatchRenameValue(event.target.value)}
                autoFocus
              />
              <div className="confirm-actions">
                <button
                  type="button"
                  onClick={() => setBatchRename(false)}
                  disabled={busy}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void saveBatchRename()}
                  disabled={busy}
                >
                  <Pencil size={14} /> Rename projects
                </button>
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      )}
      {pendingDelete && (
        <ConfirmDialog
          title={`Delete ${pendingDelete.length === 1 ? 'project' : `${pendingDelete.length} projects`}?`}
          description={`${pendingNames.join(', ')} will be removed from this device and cannot be recovered from the library. Export a JSON backup first if you may need ${pendingDelete.length === 1 ? 'it' : 'them'} later.${deletingCurrent ? ' The active project will switch to another saved project, or to a blank unsaved project if none remain.' : ''}`}
          confirmLabel={`Delete ${pendingDelete.length === 1 ? 'project' : 'projects'}`}
          busy={busy}
          onCancel={() => setPendingDelete(null)}
          onConfirm={confirmDelete}
        />
      )}
    </Dialog.Root>
  );
}
