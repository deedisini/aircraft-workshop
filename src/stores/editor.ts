import { create } from 'zustand';
import { createProject } from '../catalog/templates';
import { cockpitDefaults } from '../catalog/cockpits';
import { resizeDimension } from '../geometry/controls';
import { moveAssembly, subtreeIds, type DropPlacement } from './organization';
import {
  createComponent,
  parseProject,
  type AircraftComponent,
  type AircraftProject,
  type ComponentKind,
  type CockpitStyle,
} from '../schemas/project';

export { subtreeIds } from './organization';

interface EditorState {
  project: AircraftProject;
  selectedId: string | null;
  past: AircraftProject[];
  future: AircraftProject[];
  gesture: AircraftProject | null;
  dirty: boolean;
  error: string | null;
  select: (id: string | null) => void;
  apply: (change: (project: AircraftProject) => unknown) => void;
  renameProject: (name: string) => void;
  updateComponent: (
    id: string,
    fields: Partial<
      Pick<
        AircraftComponent,
        | 'name'
        | 'parentId'
        | 'position'
        | 'color'
        | 'visible'
        | 'locked'
        | 'outline'
      >
    >,
  ) => void;
  updateParameter: (id: string, key: string, value: number) => void;
  setCockpitStyle: (id: string, style: CockpitStyle) => void;
  addComponent: (kind: ComponentKind) => void;
  removeComponent: (id: string) => void;
  duplicateComponent: (id: string) => void;
  moveComponent: (
    id: string,
    targetId: string | null,
    placement: DropPlacement,
  ) => void;
  beginGesture: () => void;
  endGesture: () => void;
  undo: () => void;
  redo: () => void;
  replace: (project: AircraftProject, dirty?: boolean) => void;
  markSaved: (snapshot: AircraftProject) => void;
  clearError: () => void;
}

const initial = createProject();
export const useEditor = create<EditorState>()((set, get) => ({
  project: initial,
  selectedId: initial.components[0].id,
  past: [],
  future: [],
  gesture: null,
  dirty: true,
  error: null,
  select: (selectedId) => {
    get().endGesture();
    set({ selectedId });
  },
  clearError: () => set({ error: null }),
  apply: (change) => {
    const state = get();
    try {
      const project = parseProject(change(state.project));
      if (JSON.stringify(project) === JSON.stringify(state.project)) return;
      project.updatedAt = new Date().toISOString();
      set({
        project,
        dirty: true,
        error: null,
        future: [],
        past: state.gesture
          ? state.past
          : [...state.past, state.project].slice(-100),
        selectedId: project.components.some(
          (item) => item.id === state.selectedId,
        )
          ? state.selectedId
          : (project.components[0]?.id ?? null),
      });
    } catch (error) {
      set({
        error:
          error instanceof Error
            ? error.message
            : 'Could not apply this change.',
      });
    }
  },
  renameProject: (name) => get().apply((project) => ({ ...project, name })),
  moveComponent: (id, targetId, placement) => {
    get().endGesture();
    get().clearError();
    get().apply((project) => moveAssembly(project, id, targetId, placement));
  },
  updateComponent: (id, fields) => {
    const component = get().project.components.find((item) => item.id === id);
    if (
      !component ||
      (component.locked &&
        !(Object.keys(fields).length === 1 && 'locked' in fields))
    )
      return;
    get().apply((project) => ({
      ...project,
      components: project.components.map((item) =>
        item.id === id ? { ...item, ...fields } : item,
      ),
    }));
  },
  updateParameter: (id, key, value) => {
    const component = get().project.components.find((item) => item.id === id);
    if (!component || component.locked) return;
    get().apply((project) => ({
      ...project,
      components: project.components.map((item) =>
        item.id === id ? resizeDimension(item, key, value) : item,
      ),
    }));
  },
  setCockpitStyle: (id, style) => {
    get().endGesture();
    get().apply((project) => ({
      ...project,
      components: project.components.map((item) =>
        item.id === id && item.kind === 'cockpit' && !item.locked
          ? { ...item, style }
          : item,
      ),
    }));
  },
  addComponent: (kind) => {
    let component = createComponent(kind);
    if (kind === 'cockpit') {
      const { project, selectedId } = get();
      const selected = project.components.find(
        (item) => item.id === selectedId,
      );
      const body =
        selected?.kind === 'fuselage'
          ? selected
          : project.components.find((item) => item.kind === 'fuselage');
      if (body?.kind === 'fuselage')
        component = {
          ...createComponent('cockpit', body.id),
          kind: 'cockpit',
          style: 'conventional',
          ...cockpitDefaults(body.parameters),
        };
    }
    get().apply((project) => ({
      ...project,
      components: [...project.components, component],
    }));
    if (get().project.components.some((item) => item.id === component.id))
      set({ selectedId: component.id });
  },
  removeComponent: (id) => {
    const ids = subtreeIds(get().project, id);
    if (
      get().project.components.some((item) => ids.has(item.id) && item.locked)
    ) {
      set({
        error:
          'Unlock this component and its children before deleting the assembly.',
      });
      return;
    }
    get().apply((project) => ({
      ...project,
      components: project.components.filter((item) => !ids.has(item.id)),
    }));
  },
  duplicateComponent: (id) => {
    const project = get().project;
    const ids = subtreeIds(project, id);
    if (project.components.some((item) => ids.has(item.id) && item.locked)) {
      set({
        error:
          'Unlock this component and its children before duplicating the assembly.',
      });
      return;
    }
    const replacements = new Map(
      [...ids].map((key) => [key, crypto.randomUUID()]),
    );
    const copies = project.components
      .filter((item) => ids.has(item.id))
      .map((item) => ({
        ...item,
        id: replacements.get(item.id),
        parentId: item.parentId
          ? (replacements.get(item.parentId) ?? item.parentId)
          : null,
        name: item.id === id ? `${item.name.slice(0, 75)} copy` : item.name,
      }));
    get().apply((current) => ({
      ...current,
      components: [...current.components, ...copies],
    }));
    const selectedId = replacements.get(id);
    if (
      selectedId &&
      get().project.components.some((item) => item.id === selectedId)
    )
      set({ selectedId });
  },
  beginGesture: () => {
    if (!get().gesture) set({ gesture: get().project });
  },
  endGesture: () => {
    const { gesture, project, past } = get();
    if (!gesture) return;
    set({
      gesture: null,
      past: gesture !== project ? [...past, gesture].slice(-100) : past,
    });
  },
  undo: () => {
    get().endGesture();
    const { past, project, future, selectedId } = get();
    const previous = past.at(-1);
    if (previous)
      set({
        project: previous,
        past: past.slice(0, -1),
        future: [project, ...future].slice(0, 100),
        dirty: true,
        error: null,
        selectedId: previous.components.some((item) => item.id === selectedId)
          ? selectedId
          : (previous.components[0]?.id ?? null),
      });
  },
  redo: () => {
    get().endGesture();
    const { past, project, future, selectedId } = get();
    const next = future[0];
    if (next)
      set({
        project: next,
        past: [...past, project].slice(-100),
        future: future.slice(1),
        dirty: true,
        error: null,
        selectedId: next.components.some((item) => item.id === selectedId)
          ? selectedId
          : (next.components[0]?.id ?? null),
      });
  },
  replace: (value, dirty = false) => {
    const project = parseProject(value);
    set({
      project,
      dirty,
      selectedId: project.components[0]?.id ?? null,
      past: [],
      future: [],
      gesture: null,
      error: null,
    });
  },
  markSaved: (snapshot) => {
    if (get().project === snapshot) set({ dirty: false });
  },
}));
