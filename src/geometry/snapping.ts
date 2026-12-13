import type { AircraftComponent } from '../schemas/project';
import { isBody } from '../schemas/project';
import { isVisible, projectPoint, worldPosition, type Vec3 } from './aircraft';
import {
  localPoint,
  outlineOf,
  sampleOutline,
  type Plane,
  type Target,
} from './outline';

export type XY = [number, number];
type Edge = [XY, XY];
export type SnapMode =
  'grid' | 'datum' | 'align' | 'square' | 'anchors' | 'edges';
export interface SnapOptions extends Record<SnapMode, boolean> {
  enabled: boolean;
  spacing: number;
}
export interface SnapResult {
  point: XY;
  mode: SnapMode;
  guides: Edge[];
  part?: string;
}
interface Reference {
  name: string;
  anchors: XY[];
  edges: Edge[];
}
export function projected(c: AircraftComponent, plane: Plane, value: Vec3): XY {
  const [x, y] = projectPoint(localPoint(c, value), plane);
  return [x, y];
}

// Other parts are projected into the edited component's local drawing plane.
export function references(
  c: AircraftComponent,
  components: AircraftComponent[],
  plane: Plane,
): Reference[] {
  const origin = worldPosition(c, components);
  const refs: Reference[] = [];
  for (const part of components) {
    if (part.id === c.id || !isVisible(part, components)) continue;
    const pos = worldPosition(part, components);
    const samples = sampleOutline(part);
    const anchors = outlineOf(part).map((n) => localPoint(part, n.point));
    const body = isBody(part);
    const edgeOn =
      (part.kind === 'wing' && plane === 'side') ||
      (part.kind === 'fin' && plane !== 'side');
    const signs =
      body && plane === 'front'
        ? [
            [-1, -1],
            [-1, 1],
            [1, -1],
            [1, 1],
          ]
        : (body || edgeOn || part.kind === 'wing' ? [-1, 1] : [1]).map(
            (sign) => [sign, sign],
          );
    for (const [sign, vertical] of signs) {
      function toLocal([x, y, z]: Vec3): XY {
        if (body) {
          y *= sign;
          z *= vertical;
        } else if (part.kind === 'wing') {
          if (edgeOn) z += (sign * part.parameters.thickness) / 2;
          else y *= sign;
        } else if (edgeOn && part.kind === 'fin')
          y = (sign * part.parameters.thickness) / 2;
        const [a, b] = projectPoint(
          [x + pos.x - origin.x, y + pos.y - origin.y, z + pos.z - origin.z],
          plane,
        );
        return [a, b];
      }
      const contour = samples.map(toLocal);
      const edges = contour
        .slice(body ? 1 : 0)
        .map((_, i): Edge => [contour[i], contour[(i + 1) % contour.length]]);
      refs.push({ name: part.name, anchors: anchors.map(toLocal), edges });
    }
  }
  return refs;
}

function closest([x, y]: XY, [[a, b], [c, d]]: Edge, line = false): XY {
  const dx = c - a,
    dy = d - b;
  const length = dx * dx + dy * dy;
  if (!length) return [a, b];
  const t = ((x - a) * dx + (y - b) * dy) / length;
  const f = line ? t : Math.max(0, Math.min(1, t));
  return [a + f * dx, b + f * dy];
}

export function snapPosition(
  pointer: XY,
  options: SnapOptions,
  tolerance: number,
  points: XY[],
  index: number,
  target: Target,
  closed: boolean,
  parts: Reference[],
): SnapResult | null {
  if (!options.enabled) return null;
  let hit: SnapResult | null = null;
  let distance = tolerance;
  function consider(point: XY, mode: SnapMode, guides: Edge[], part?: string) {
    const d = Math.hypot(point[0] - pointer[0], point[1] - pointer[1]);
    if (d <= distance) {
      distance = d;
      hit = { point, mode, guides, part };
    }
  }
  if (options.anchors) {
    for (const part of parts)
      for (const p of part.anchors) consider(p, 'anchors', [], part.name);
    if (hit) return hit;
  }
  if (options.edges) {
    for (const part of parts)
      for (const edge of part.edges)
        consider(closest(pointer, edge), 'edges', [edge], part.name);
    if (hit) return hit;
  }
  if (options.square) {
    const at = (offset: number) =>
      points[closed ? (offset + points.length) % points.length : offset];
    const directions =
      target === 'point' ? [-1, 1] : [target === 'incoming' ? 1 : -1];
    for (const direction of directions) {
      const corner = index + (target === 'point' ? direction : 0);
      const a = at(corner),
        b = at(corner + direction);
      if (!a || !b || (a[0] === b[0] && a[1] === b[1])) continue;
      const point = closest(
        pointer,
        [a, [a[0] + a[1] - b[1], a[1] + b[0] - a[0]]],
        true,
      );
      consider(point, 'square', [
        [a, b],
        [a, point],
      ]);
    }
    if (hit) return hit;
  }
  const point: XY = [...pointer];
  const guides: Edge[] = [];
  let mode: SnapMode | undefined;
  for (const axis of [0, 1] as const) {
    if (options.datum && Math.abs(pointer[axis]) <= tolerance) {
      point[axis] = 0;
      mode = 'datum';
      guides.push(
        axis === 0
          ? [
              [0, -1000],
              [0, 1000],
            ]
          : [
              [-1000, 0],
              [1000, 0],
            ],
      );
      continue;
    }
    let match: XY | undefined;
    let best = tolerance;
    if (options.align) {
      points.forEach((p, i) => {
        if (i === index && target === 'point') return;
        const diff = Math.abs(p[axis] - pointer[axis]);
        if (diff <= best) {
          match = p;
          best = diff;
        }
      });
    }
    if (match) {
      point[axis] = match[axis];
      guides.push([match, point]);
      mode = 'align';
    } else if (options.grid) {
      point[axis] =
        Math.round(pointer[axis] / options.spacing) * options.spacing;
      mode ??= 'grid';
    }
  }
  return mode ? { point, mode, guides } : null;
}
