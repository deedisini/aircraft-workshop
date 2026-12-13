import { beforeEach, describe, expect, it } from 'vitest';
import { createProject } from '../catalog/templates';
import { useEditor } from './editor';
import { worldPosition } from '../geometry/aircraft';
import { createComponent } from '../schemas/project';
import { outlineOf } from '../geometry/outline';

const state = () => useEditor.getState();
beforeEach(() => state().replace(createProject()));

describe('editor transactions', () => {
  it('changes cockpit style without losing edits, supports undo and respects locks', () => {
    const cockpit = state().project.components.find(
      (item) => item.kind === 'cockpit',
    )!;
    state().updateComponent(cockpit.id, {
      outline: structuredClone(outlineOf(cockpit)),
      color: '#aabbcc',
      position: { x: 1, y: 2, z: 3 },
    });
    const before = state().project;
    const old = before.components.find((item) => item.id === cockpit.id)!;
    state().setCockpitStyle(cockpit.id, 'open');
    expect(
      state().project.components.find((item) => item.id === cockpit.id),
    ).toEqual({ ...old, style: 'open' });
    expect(
      state().project.components.filter((item) => item.id !== cockpit.id),
    ).toEqual(before.components.filter((item) => item.id !== cockpit.id));
    state().undo();
    expect(state().project).toEqual(before);
    state().redo();
    state().updateComponent(cockpit.id, { locked: true });
    const locked = state().project;
    state().setCockpitStyle(cockpit.id, 'bubble');
    expect(state().project).toBe(locked);
  });
  it('moves a branch without displacing its descendants and rolls back in one step', () => {
    const project = createProject();
    const [body, wing, tail, fin] = project.components;
    body.position.x = 10;
    fin.parentId = tail.id;
    state().replace(project);
    state().moveComponent(tail.id, wing.id, 'inside');
    const moved = state().project.components;
    expect(moved.find((item) => item.id === tail.id)?.parentId).toBe(wing.id);
    expect(moved.find((item) => item.id === fin.id)).toEqual(fin);
    for (const original of project.components) {
      const next = worldPosition(
        moved.find((item) => item.id === original.id)!,
        moved,
      );
      const before = worldPosition(original, project.components);
      for (const axis of ['x', 'y', 'z'] as const)
        expect(next[axis]).toBeCloseTo(before[axis], 10);
    }
    state().undo();
    expect(state().project).toEqual(project);
    state().redo();
    expect(state().project.components).toEqual(moved);
  });
  it('ignores no-op drops and rejects cycles, locked branches, and excess depth without creating history', () => {
    const project = createProject();
    const [body, wing, tail, fin] = project.components;
    fin.locked = true;
    fin.parentId = tail.id;
    for (let i = 0; i < 14; i++)
      project.components.push(
        createComponent(
          'fin',
          i === 0 ? wing.id : project.components.at(-1)!.id,
        ),
      );
    state().replace(project);
    const original = state().project;
    state().moveComponent(wing.id, tail.id, 'before');
    expect(state().error).toBeNull();
    state().moveComponent(wing.id, project.components.at(-1)!.id, 'inside');
    expect(state().error).toContain('own children');
    state().moveComponent(tail.id, body.id, 'before');
    expect(state().error).toContain('Unlock');
    state().moveComponent(wing.id, tail.id, 'inside');
    expect(state().error).toContain('16 levels');
    expect(state().project).toBe(original);
    expect(state().past).toHaveLength(0);
    expect(state().dirty).toBe(false);
  });
  it('groups slider movement into one reversible operation and preserves unrelated components', () => {
    const before = state().project;
    const wing = before.components[1];
    state().beginGesture();
    state().updateParameter(wing.id, 'span', 25);
    state().updateParameter(wing.id, 'span', 30);
    state().endGesture();
    expect(state().past).toHaveLength(1);
    expect(state().project.components[0]).toEqual(before.components[0]);
    state().undo();
    expect(state().project).toEqual(before);
    state().redo();
    expect(state().project.components[1].parameters).toMatchObject({
      span: 30,
    });
  });
  it('keeps the current document on rejected edits and respects locks', () => {
    const before = state().project;
    state().updateParameter(before.components[1].id, 'span', -1);
    expect(state().project).toBe(before);
    expect(state().error).toContain('Invalid project');
    state().updateComponent(before.components[1].id, { locked: true });
    const locked = state().project;
    state().updateParameter(before.components[1].id, 'span', 30);
    expect(state().project).toBe(locked);
    state().removeComponent(before.components[0].id);
    expect(state().project).toBe(locked);
    expect(state().error).toContain('Unlock');
  });
  it('duplicates and removes complete subtrees with undo recovery', () => {
    const before = state().project;
    state().duplicateComponent(before.components[0].id);
    expect(state().project.components).toHaveLength(
      before.components.length * 2,
    );
    const copiedRoot = state().project.components[before.components.length];
    expect(
      state().project.components[before.components.length + 1].parentId,
    ).toBe(copiedRoot.id);
    state().removeComponent(copiedRoot.id);
    expect(state().project.components).toEqual(before.components);
    state().undo();
    expect(state().project.components).toHaveLength(
      before.components.length * 2,
    );
  });
  it('does not clear newer changes when an earlier save completes', () => {
    const snapshot = state().project;
    state().renameProject('Edited while saving');
    state().markSaved(snapshot);
    expect(state().dirty).toBe(true);
    state().markSaved(state().project);
    expect(state().dirty).toBe(false);
  });
  it('bounds history and clears redo after a new edit', () => {
    for (let index = 0; index < 105; index++)
      state().renameProject(`Design ${index}`);
    expect(state().past).toHaveLength(100);
    state().undo();
    expect(state().future).toHaveLength(1);
    state().renameProject('New direction');
    expect(state().future).toHaveLength(0);
  });
});
