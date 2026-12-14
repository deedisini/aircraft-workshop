import { sampleBodyRings, sampleOutline } from './outline';
import { openCockpitGeometry } from './cockpit';
import { isBody, isSurfaceCockpit } from '../schemas/project';

import { fuselageSurfaceGeometry } from './surfaceDetails';
import type {
  AircraftComponent,
  AircraftProject,
  Position,
} from '../schemas/project';

export type View = 'top' | 'front' | 'side' | 'bottom';
export const views: View[] = ['top', 'front', 'side', 'bottom'];
export const viewLabels: Record<View, string> = {
  top: 'Top',
  front: 'Front',
  side: 'Left side',
  bottom: 'Bottom',
};
export type Vec3 = [number, number, number];
export interface Mesh {
  id: string;
  color: string;
  visible: boolean;
  vertices: Vec3[];
  faces: number[][];
  faceColors?: Record<number, string>;
  faceOwners?: Record<number, string>;
}
export interface Bounds {
  min: Vec3;
  max: Vec3;
  center: Vec3;
  dimensions: Vec3;
  extent: number;
}
const add = (a: Position, b: Position): Position => ({
  x: a.x + b.x,
  y: a.y + b.y,
  z: a.z + b.z,
});

export function worldPosition(
  component: AircraftComponent,
  components: AircraftComponent[],
): Position {
  let position = component.position;
  let parent = components.find((item) => item.id === component.parentId);
  let depth = 0;
  while (parent && depth++ < 16) {
    position = add(position, parent.position);
    parent = components.find((item) => item.id === parent?.parentId);
  }
  return position;
}

export function isVisible(
  component: AircraftComponent,
  components: AircraftComponent[],
): boolean {
  if (!component.visible) return false;
  let parent = components.find((item) => item.id === component.parentId);
  let depth = 0;
  while (parent && depth++ < 16) {
    if (!parent.visible) return false;
    parent = components.find((item) => item.id === parent?.parentId);
  }
  return true;
}

function prism(
  vertices: Vec3[],
  faces: number[][],
  lower: Vec3[],
  upper: Vec3[],
) {
  const start = vertices.length;
  const count = lower.length;
  vertices.push(...lower, ...upper);
  faces.push(
    lower.map((_, i) => start + i),
    upper.map((_, i) => start + count + i),
  );
  for (let i = 0; i < count; i++)
    faces.push([
      start + i,
      start + ((i + 1) % count),
      start + ((i + 1) % count) + count,
      start + i + count,
    ]);
}

export function generateGeometry(project: AircraftProject): Mesh[] {
  return project.components.map((component) => {
    const vertices: Vec3[] = [];
    const faces: number[][] = [];
    let faceColors: Mesh['faceColors'];
    let faceOwners: Mesh['faceOwners'];

    const outline = sampleOutline(component);

    const surfaceChildren =
      component.kind === 'fuselage'
        ? project.components
            .filter(isSurfaceCockpit)
            .filter(
              (child) =>
                child.parentId === component.id &&
                isVisible(child, project.components),
            )
        : [];

    if (isSurfaceCockpit(component)) {
      // Surface details are rendered through their parent.
      // Their independent mesh remains empty.
    } else if (component.kind === 'fuselage' && surfaceChildren.length > 0) {
      const surface = fuselageSurfaceGeometry(component, surfaceChildren);

      vertices.push(...surface.vertices);
      faces.push(...surface.faces);

      faceColors = surface.faceColors;
      faceOwners = surface.faceOwners;
    } else if (component.kind === 'cockpit' && component.style === 'open') {
      const open = openCockpitGeometry(outline);
      vertices.push(...open.vertices);
      faces.push(...open.faces);
      faceColors = open.faceColors;
    } else if (isBody(component)) {
      const rings = sampleBodyRings(component);
      const cabinSection =
        component.kind === 'cockpit' && component.style === 'conventional'
          ? [
              [-1, 0],
              [-0.75, 1],
              [0.75, 1],
              [1, 0],
              [0.75, -1],
              [-0.75, -1],
            ]
          : null;
      const segments = cabinSection?.length ?? 16;
      for (const [x, widthRadius, upperRadius, lowerRadius] of rings) {
        for (let i = 0; i < segments; i++) {
          const theta = (i * Math.PI * 2) / segments;
          const vertical = cabinSection?.[i][1] ?? Math.sin(theta);
          vertices.push([
            x,
            (cabinSection?.[i][0] ?? Math.cos(theta)) * widthRadius,
            vertical * (vertical >= 0 ? upperRadius : -lowerRadius),
          ]);
        }
      }
      for (let ring = 0; ring < rings.length - 1; ring++) {
        for (let i = 0; i < segments; i++) {
          const next = (i + 1) % segments;
          faces.push([
            ring * segments + i,
            ring * segments + next,
            (ring + 1) * segments + next,
            (ring + 1) * segments + i,
          ]);
        }
      }
      faces.push(
        Array.from({ length: segments }, (_, i) => i),
        Array.from(
          { length: segments },
          (_, i) => (rings.length - 1) * segments + i,
        ),
      );
    } else if (component.kind === 'wing') {
      const p = component.parameters;
      for (const side of [-1, 1]) {
        prism(
          vertices,
          faces,
          outline.map(([x, y, z]) => [x, side * y, z - p.thickness / 2]),
          outline.map(([x, y, z]) => [x, side * y, z + p.thickness / 2]),
        );
      }
    } else {
      const p = component.parameters;
      prism(
        vertices,
        faces,
        outline.map(([x, , z]) => [x, -p.thickness / 2, z]),
        outline.map(([x, , z]) => [x, p.thickness / 2, z]),
      );
    }
    const position = worldPosition(component, project.components);
    return {
      id: component.id,
      color: component.color,
      visible: isVisible(component, project.components),
      faces,
      ...(faceColors ? { faceColors } : {}),
      ...(faceOwners ? { faceOwners } : {}),
      vertices: vertices.map(([x, y, z]): Vec3 => [
        x + position.x,
        y + position.y,
        z + position.z,
      ]),
    };
  });
}

export function geometryBounds(meshes: Mesh[]): Bounds {
  const min: Vec3 = [Infinity, Infinity, Infinity];
  const max: Vec3 = [-Infinity, -Infinity, -Infinity];
  for (const mesh of meshes)
    for (const vertex of mesh.vertices)
      for (let axis = 0; axis < 3; axis++) {
        min[axis] = Math.min(min[axis], vertex[axis]);
        max[axis] = Math.max(max[axis], vertex[axis]);
      }
  if (!Number.isFinite(min[0]))
    return {
      min: [0, 0, 0],
      max: [0, 0, 0],
      center: [0, 0, 0],
      dimensions: [0, 0, 0],
      extent: 20,
    };
  const dimensions = max.map((value, axis) => value - min[axis]) as Vec3;
  return {
    min,
    max,
    dimensions,
    center: min.map((value, axis) => (value + max[axis]) / 2) as Vec3,
    extent: Math.max(...dimensions, 2) * 1.2,
  };
}

export function projectPoint([x, y, z]: Vec3, view: View): Vec3 {
  switch (view) {
    case 'top':
      return [y, x, z];
    case 'bottom':
      return [-y, x, -z];
    case 'front':
      return [y, -z, -x];
    case 'side':
      return [x, -z, -y];
  }
}

export function projectFaces(meshes: Mesh[], view: View) {
  return meshes
    .filter((mesh) => mesh.visible)
    .flatMap((mesh) =>
      mesh.faces.map((face, index) => {
        const points = face.map((vertex) =>
          projectPoint(mesh.vertices[vertex], view),
        );
        const area = points.reduce((sum, [x, y], i) => {
          const next = points[(i + 1) % points.length];
          return sum + x * next[1] - next[0] * y;
        }, 0);
        return {
          id: mesh.faceOwners?.[index] ?? mesh.id,
          key: `${mesh.id}-${index}`,
          color: mesh.faceColors?.[index] ?? mesh.color,
          points,
          area,
          depth: points.reduce((sum, p) => sum + p[2], 0) / points.length,
        };
      }),
    )
    .filter((face) => Math.abs(face.area) > 1e-8)
    .sort((a, b) => a.depth - b.depth);
}
