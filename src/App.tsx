import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CircleHelp,
  Copy,
  Download,
  FilePlus2,
  FolderOpen,
  Grid2X2,
  LoaderCircle,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Plane,
  Redo2,
  Save,
  Scan,
  Undo2,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { version } from '../package.json';
import { useCameras } from './stores/camera';
import { createProject } from './catalog/templates';
import {
  LayoutControls,
  ResizableViews,
  ResizableWorkspace,
} from './editor/ResizableWorkspace';
import { ProjectDialog } from './editor/ProjectDialog';
import { Viewport } from './editor/Viewport';
import {
  downloadProject,
  importProjectText,
  MAX_IMPORT_BYTES,
} from './exports/project';
import {
  generateGeometry,
  geometryBounds,
  type View,
} from './geometry/aircraft';
import { cloneProject } from './schemas/project';
import {
  clearLastProjectId,
  deleteStoredProjects,
  listProjects,
  loadLastProject,
  loadProject,
  renameStoredProjects,
  saveProject,
} from './storage/projects';
import { useEditor } from './stores/editor';

async function persistCurrent() {
  const state = useEditor.getState();
  state.endGesture();
  const snapshot = useEditor.getState().project;
  await saveProject(snapshot);
  useEditor.getState().markSaved(snapshot);
}

export default function App() {
  const {
    project,
    selectedId,
    dirty,
    past,
    future,
    undo,
    redo,
    error,
    clearError,
  } = useEditor();
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{
    text: string;
    error?: boolean;
  } | null>(null);
  const [library, setLibrary] = useState<'new' | 'open' | null>(null);
  const [zoom, setZoom] = useState(1);
  const [fitKey, setFitKey] = useState(0);
  const [grid, setGrid] = useState(true);
  const [blueprint, setBlueprint] = useState(false);
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [maximized, setMaximized] = useState<View | null>(null);
  const [help, setHelp] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const operation = useRef(false);
  const meshes = useMemo(() => generateGeometry(project), [project]);
  const bounds = useMemo(() => geometryBounds(meshes), [meshes]);
  const selection = project.components.find((item) => item.id === selectedId);
  useEffect(() => {
    useCameras.setState({ session: `${project.id}-${fitKey}`, views: {} });
  }, [project.id, fitKey]);

  const run = useCallback(async (action: () => Promise<void>) => {
    if (operation.current) return;
    operation.current = true;
    setBusy(true);
    try {
      await action();
    } catch (reason) {
      setNotice({
        text:
          reason instanceof Error
            ? reason.message
            : 'The operation could not be completed. Your current project is still open.',
        error: true,
      });
    } finally {
      operation.current = false;
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    loadLastProject()
      .then((stored) => {
        if (active && stored) useEditor.getState().replace(stored);
      })
      .catch((reason: unknown) => {
        if (active)
          setNotice({
            text: `Could not restore the last project. ${reason instanceof Error ? reason.message : 'Storage is unavailable.'} You can still edit and export a backup.`,
            error: true,
          });
      })
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    const timer = window.setInterval(() => {
      const state = useEditor.getState();
      if (state.dirty && !state.gesture) void run(persistCurrent);
    }, 30_000);
    return () => window.clearInterval(timer);
  }, [ready, run]);

  useEffect(() => {
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (useEditor.getState().dirty) {
        event.preventDefault();
        event.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', beforeUnload);
    return () => window.removeEventListener('beforeunload', beforeUnload);
  }, []);

  const save = useCallback(
    () =>
      run(async () => {
        await persistCurrent();
        setNotice({ text: 'Project saved on this device.' });
      }),
    [run],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!ready || busy || library) return;
      const modifier = event.ctrlKey || event.metaKey;
      if (modifier && event.key.toLowerCase() === 's') {
        event.preventDefault();
        if (event.target instanceof HTMLInputElement) event.target.blur();
        void save();
        return;
      }
      if (
        event.target instanceof HTMLElement &&
        (event.target.isContentEditable ||
          ['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target.tagName))
      )
        return;
      if (modifier && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
      }
      if (modifier && event.key.toLowerCase() === 'y') {
        event.preventDefault();
        redo();
      }
      if (event.key === 'Escape' && !event.defaultPrevented) setMaximized(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [ready, busy, library, save, undo, redo]);

  const switchProject = (templateId?: string, projectId?: string) =>
    run(async () => {
      await persistCurrent();
      const next = projectId
        ? await loadProject(projectId)
        : createProject(templateId);
      await saveProject(next);
      useEditor.getState().replace(next);
      setLibrary(null);
      setMaximized(null);
      setZoom(1);
      setNotice({
        text: projectId ? 'Local project opened.' : 'New aircraft ready.',
      });
    });

  const renameProjects = (updates: { id: string; name: string }[]) =>
    run(async () => {
      const normalized = updates.map(({ id, name }) => ({
        id,
        name: name.trim(),
      }));
      if (normalized.some(({ name }) => !name))
        throw new Error('Project names cannot be empty.');
      await persistCurrent();
      const current = useEditor.getState().project;
      const currentUpdate = normalized.find(({ id }) => id === current.id);
      await renameStoredProjects(
        normalized.filter(({ id }) => id !== current.id),
      );
      if (currentUpdate) {
        useEditor.getState().renameProject(currentUpdate.name);
        await persistCurrent();
      }
      setNotice({
        text:
          normalized.length === 1
            ? 'Project renamed.'
            : `${normalized.length} projects renamed.`,
      });
    });

  const deleteProjects = (ids: string[]) =>
    run(async () => {
      const uniqueIds = [...new Set(ids)];
      if (!uniqueIds.length) return;
      await persistCurrent();
      const current = useEditor.getState().project;
      await deleteStoredProjects(uniqueIds);
      if (uniqueIds.includes(current.id)) {
        const remaining = (await listProjects()).projects;
        const next = remaining[0];
        if (next) {
          await saveProject(next);
          useEditor.getState().replace(next);
        } else {
          await clearLastProjectId();
          useEditor.getState().replace(createProject('blank'), true);
        }
        setMaximized(null);
        setZoom(1);
        setFitKey((key) => key + 1);
      }
      setNotice({
        text:
          uniqueIds.length === 1
            ? 'Project deleted from this device.'
            : `${uniqueIds.length} projects deleted from this device.`,
      });
    });

  const importFile = (file: File) =>
    run(async () => {
      if (file.size > MAX_IMPORT_BYTES)
        throw new Error('Project files must be 10 MiB or smaller.');
      const next = importProjectText(await file.text());
      await persistCurrent();
      await saveProject(next);
      useEditor.getState().replace(next);
      setZoom(1);
      setMaximized(null);
      setNotice({ text: 'Backup imported as an independent project.' });
    });

  if (!ready)
    return (
      <div className="loading-screen">
        <Plane size={36} />
        <h1>Aircraft Workshop</h1>
        <p>Opening your local workspace…</p>
      </div>
    );

  return (
    <div className="workshop">
      <header className="app-header">
        <div className="brand">
          <div>
            <h1>
              AIRCRAFT<span>WORKSHOP</span>
            </h1>
            <span className="version">v{version} / DEVELOPMENT</span>
          </div>
        </div>
        <div className="project-identity">
          <span className={`save-dot ${dirty ? 'unsaved' : ''}`} />
          <span>{project.name}</span>
        </div>
        <div className="header-actions">
          <button onClick={() => setLibrary('open')} disabled={busy}>
            <FolderOpen size={15} /> Projects
          </button>
          <button
            className="primary"
            onClick={() => setLibrary('new')}
            disabled={busy}
          >
            <FilePlus2 size={15} /> New aircraft
          </button>
        </div>
      </header>
      <div className="toolbar" role="toolbar" aria-label="Editor actions">
        <div className="toolbar-group">
          <button
            className="icon-button"
            aria-label={
              leftOpen ? 'Hide assembly panel' : 'Show assembly panel'
            }
            title="Toggle assembly panel"
            onClick={() => setLeftOpen(!leftOpen)}
          >
            {leftOpen ? (
              <PanelLeftClose size={17} />
            ) : (
              <PanelLeftOpen size={17} />
            )}
          </button>
          <span className="toolbar-label">DESIGN WORKSPACE</span>
        </div>
        <div className="toolbar-group">
          <button
            className="icon-button"
            aria-label="Undo"
            title="Undo (Ctrl+Z)"
            onClick={undo}
            disabled={!past.length || busy}
          >
            <Undo2 size={17} />
          </button>
          <button
            className="icon-button"
            aria-label="Redo"
            title="Redo (Ctrl+Shift+Z)"
            onClick={redo}
            disabled={!future.length || busy}
          >
            <Redo2 size={17} />
          </button>
        </div>
        <div className="toolbar-group">
          <button
            onClick={() => void save()}
            disabled={busy}
            title="Save locally (Ctrl+S)"
          >
            {busy ? (
              <LoaderCircle size={15} className="spin" />
            ) : (
              <Save size={15} />
            )}{' '}
            Save
          </button>
          <button
            className="icon-button"
            disabled={busy}
            aria-label="Duplicate project"
            title="Save an independent copy of this project"
            onClick={() =>
              void run(async () => {
                await persistCurrent();
                const next = cloneProject(useEditor.getState().project);
                next.name = `${next.name.slice(0, 95)} copy`;
                await saveProject(next);
                useEditor.getState().replace(next);
                setNotice({ text: 'Independent project copy created.' });
              })
            }
          >
            <Copy size={15} />
          </button>
        </div>
        <div className="toolbar-group">
          <button
            disabled={busy}
            onClick={() => inputRef.current?.click()}
            title="Restore a JSON project backup"
          >
            <Upload size={15} /> Import
          </button>
          <button
            onClick={() => {
              try {
                downloadProject(useEditor.getState().project);
                setNotice({ text: 'JSON backup downloaded.' });
              } catch (reason) {
                setNotice({
                  text:
                    reason instanceof Error ? reason.message : 'Export failed.',
                  error: true,
                });
              }
            }}
          >
            <Download size={15} /> Export JSON
          </button>
        </div>
        <div className="toolbar-spacer" />
        <div className="toolbar-group">
          <button
            aria-pressed={grid}
            className={grid ? 'active' : ''}
            title="Toggle reference grid"
            onClick={() => setGrid(!grid)}
          >
            <Grid2X2 size={15} /> Grid
          </button>
          <button
            className={blueprint ? 'active' : ''}
            aria-pressed={blueprint}
            onClick={() => setBlueprint(!blueprint)}
          >
            Blueprint
          </button>
        </div>
        <div className="toolbar-group">
          <button
            className="icon-button"
            aria-label="Help"
            title="Workspace help"
            aria-expanded={help}
            onClick={() => setHelp(!help)}
          >
            <CircleHelp size={17} />
          </button>
          <button
            className="icon-button"
            aria-label={
              rightOpen ? 'Hide properties panel' : 'Show properties panel'
            }
            title="Toggle properties panel"
            onClick={() => setRightOpen(!rightOpen)}
          >
            {rightOpen ? (
              <PanelRightClose size={17} />
            ) : (
              <PanelRightOpen size={17} />
            )}
          </button>
        </div>
      </div>
      {help && (
        <div className="help-bar">
          <strong>Quick guide</strong>
          <span>
            Drag a grip between rows to reorder, onto a row to attach, or to
            Aircraft root to detach. Keyboard users can pick up and drop with
            Space, move with ↑ or ↓, and cancel with Escape.
          </span>
          <span>
            Drag dividers or focus them and use arrow keys to resize. Drag empty
            drawing space or use the hand tool to pan. Scroll to zoom that view.
            <kbd>Ctrl S</kbd> Save · <kbd>Ctrl Z</kbd> Undo
          </span>
          <button
            className="icon-button"
            aria-label="Close help"
            onClick={() => setHelp(false)}
          >
            <X size={15} />
          </button>
        </div>
      )}
      <ResizableWorkspace leftOpen={leftOpen} rightOpen={rightOpen} busy={busy}>
        <main className="canvas-area" aria-label="Aircraft design workspace">
          <div className="canvas-heading">
            <div>
              <h2>{project.name}</h2>
            </div>
            <LayoutControls />
          </div>
          <ResizableViews
            maximized={maximized}
            renderView={(view) => (
              <Viewport
                key={`${project.id}-${view}-${fitKey}`}
                view={view}
                cameraSession={`${project.id}-${fitKey}`}
                meshes={meshes}
                bounds={bounds}
                zoom={zoom}
                grid={grid}
                blueprint={blueprint}
                maximized={maximized === view}
                onMaximize={() =>
                  setMaximized(maximized === view ? null : view)
                }
              />
            )}
          />
          <div className="canvas-bottom">
            <div className="measurements">
              <span>
                LENGTH{' '}
                <strong data-testid="aircraft-length">
                  {bounds.dimensions[0].toFixed(1)} <small>m</small>
                </strong>
              </span>
              <span>
                SPAN{' '}
                <strong data-testid="aircraft-span">
                  {bounds.dimensions[1].toFixed(1)} <small>m</small>
                </strong>
              </span>
              <span>
                HEIGHT{' '}
                <strong>
                  {bounds.dimensions[2].toFixed(1)} <small>m</small>
                </strong>
              </span>
            </div>
            <div className="zoom-controls">
              <button
                className="icon-button"
                aria-label="Zoom out"
                disabled={zoom <= 0.5}
                onClick={() => setZoom(Math.max(0.5, zoom - 0.25))}
              >
                <ZoomOut size={15} />
              </button>
              <span>{Math.round(zoom * 100)}%</span>
              <button
                className="icon-button"
                aria-label="Zoom in"
                disabled={zoom >= 3}
                onClick={() => setZoom(Math.min(3, zoom + 0.25))}
              >
                <ZoomIn size={15} />
              </button>
              <button
                title="Reset zoom and center all views"
                onClick={() => {
                  setZoom(1);
                  setFitKey((key) => key + 1);
                }}
              >
                <Scan size={14} /> Fit
              </button>
            </div>
          </div>
        </main>
      </ResizableWorkspace>
      <footer className="status-bar">
        <span className={`save-status ${dirty ? 'pending' : ''}`} role="status">
          {busy ? (
            <LoaderCircle size={12} className="spin" />
          ) : dirty ? (
            <span className="small-dot" />
          ) : (
            <Check size={13} />
          )}
          {busy
            ? 'Saving / opening…'
            : dirty
              ? 'Unsaved changes · autosave every 30s'
              : 'Saved locally'}
        </span>
        <span>
          {selection ? `${selection.name} selected` : 'No component selected'}
        </span>
        <span className="status-right">
          {project.components.length} components <span>·</span> METRIC{' '}
          <span>·</span> Concept design
        </span>
      </footer>
      {(notice || error) && (
        <div
          className={`toast ${error || notice?.error ? 'error' : ''}`}
          role={error || notice?.error ? 'alert' : 'status'}
        >
          <span>{error ?? notice?.text}</span>
          <button
            className="icon-button"
            aria-label="Dismiss notification"
            onClick={() => {
              clearError();
              setNotice(null);
            }}
          >
            <X size={15} />
          </button>
        </div>
      )}
      <input
        ref={inputRef}
        type="file"
        accept=".json,.aircraft.json,application/json"
        hidden
        aria-label="Import project file"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file) void importFile(file);
        }}
      />
      {library && (
        <ProjectDialog
          mode={library}
          busy={busy}
          currentId={project.id}
          onClose={() => setLibrary(null)}
          onCreate={(id) => void switchProject(id)}
          onOpen={(id) => void switchProject(undefined, id)}
          onDelete={deleteProjects}
          onRename={renameProjects}
        />
      )}
    </div>
  );
}
