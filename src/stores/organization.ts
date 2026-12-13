import { worldPosition } from '../geometry/aircraft';
import { parseProject, type AircraftProject } from '../schemas/project';

export type DropPlacement = 'before' | 'inside' | 'after';

export function subtreeIds(project: AircraftProject, id: string): Set<string> {
  const ids = new Set([id]);
  let size = 0;
  while (size !== ids.size) {
    size = ids.size;
    for (const item of project.components)
      if (item.parentId && ids.has(item.parentId)) ids.add(item.id);
  }
  return ids;
}

export function moveAssembly(
  project: AircraftProject,
  id: string,
  targetId: string | null,
  placement: DropPlacement,
): AircraftProject {
  const source = project.components.find((item) => item.id === id);
  const target = project.components.find((item) => item.id === targetId);
  if (!source || (targetId && !target))
    throw new Error('This component no longer exists.');
  if (id === targetId) return project;
  const moving = subtreeIds(project, id);
  if (project.components.some((item) => moving.has(item.id) && item.locked))
    throw new Error('Unlock the assembly and its children before moving it.');
  if (targetId && moving.has(targetId))
    throw new Error('An assembly cannot be placed inside its own children.');
  const parentId = target
    ? placement === 'inside'
      ? target.id
      : target.parentId
    : null;
  const parent = project.components.find((item) => item.id === parentId);
  if (parent?.locked)
    throw new Error(
      'Unlock the destination assembly before organizing its children.',
    );
  const byParent = new Map<string | null, AircraftProject['components']>();
  for (const item of project.components) {
    if (item === source) continue;
    const group = byParent.get(item.parentId) ?? [];
    group.push(item);
    byParent.set(item.parentId, group);
  }
  const siblings = byParent.get(parentId) ?? [];
  const index =
    target && placement !== 'inside'
      ? siblings.indexOf(target) + (placement === 'after' ? 1 : 0)
      : siblings.length;
  if (
    source.parentId === parentId &&
    project.components
      .filter((item) => item.parentId === parentId)
      .indexOf(source) === index
  )
    return project;
  const world = worldPosition(source, project.components);
  const parentWorld = parent
    ? worldPosition(parent, project.components)
    : { x: 0, y: 0, z: 0 };
  const position =
    source.parentId === parentId
      ? source.position
      : {
          x: world.x - parentWorld.x,
          y: world.y - parentWorld.y,
          z: world.z - parentWorld.z,
        };
  if (Object.values(position).some((value) => Math.abs(value) > 200))
    throw new Error('This move would require a local offset over 200 m.');
  siblings.splice(index, 0, { ...source, parentId, position });
  byParent.set(parentId, siblings);
  const ordered: AircraftProject['components'] = [];
  const visit = (parent: string | null) => {
    for (const child of byParent.get(parent) ?? []) {
      ordered.push(child);
      visit(child.id);
    }
  };
  visit(null);
  return parseProject({ ...project, components: ordered });
}
