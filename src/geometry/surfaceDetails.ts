import type { AircraftComponent, SurfaceCockpit } from '../schemas/project';

import type { Vec3, Mesh } from './aircraft';
import { sampleOutline } from './outline';

type Fuselage = Extract<AircraftComponent, { kind: 'fuselage' }>;

interface SurfacePatch {
  component: SurfaceCockpit;
  x0: number;
  x1: number;
  a0: number;
  a1: number;
  xCuts: number[];
  angleCuts: number[];
}

const SEGMENTS = 16;
const TAU = Math.PI * 2;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function radiusAt(rings: Vec3[], x: number): number {
  for (let i = 0; i < rings.length - 1; i++) {
    const a = rings[i];
    const b = rings[i + 1];

    if (x >= a[0] && x <= b[0] && b[0] > a[0]) {
      const t = (x - a[0]) / (b[0] - a[0]);
      return lerp(a[1], b[1], t);
    }
  }

  return 0;
}

function makePatch(
  component: SurfaceCockpit,
  rings: Vec3[],
): SurfacePatch | null {
  const { length, width } = component.parameters;
  const center = component.position.x;

  const radius = radiusAt(rings, center);

  if (radius <= 0.000001) return null;

  const halfAngle = Math.asin(Math.min(0.98, width / (2 * radius)));

  const x0 = center - length / 2;
  const x1 = center + length / 2;

  const a0 = Math.PI / 2 - halfAngle;
  const a1 = Math.PI / 2 + halfAngle;

  const open = component.style === 'open-recess';

  const longitudinal = open ? [0, 0.08, 0.22, 0.92, 1] : [0, 0.08, 0.92, 1];

  const transverse = open
    ? [0, 0.06, 0.94, 1]
    : [
        0,
        0.025,
        1 / 3 - 0.02,
        1 / 3 + 0.02,
        2 / 3 - 0.02,
        2 / 3 + 0.02,
        0.975,
        1,
      ];

  return {
    component,
    x0,
    x1,
    a0,
    a1,
    xCuts: longitudinal.map((t) => lerp(x0, x1, t)),
    angleCuts: transverse.map((t) => lerp(a0, a1, t)),
  };
}

function cuts(min: number, max: number, additional: number[]): number[] {
  return [
    ...new Set([min, max, ...additional.filter((x) => x > min && x < max)]),
  ].sort((a, b) => a - b);
}

function patchColor(
  patch: SurfacePatch,
  x: number,
  angle: number,
  bodyColor: string,
): string {
  const u = (x - patch.x0) / (patch.x1 - patch.x0);
  const v = (angle - patch.a0) / (patch.a1 - patch.a0);

  if (patch.component.style === 'open-recess') {
    if (u < 0.08 || u > 0.92 || v < 0.06 || v > 0.94) {
      return bodyColor;
    }

    // A visual windscreen strip at the forward end.
    if (u < 0.22) {
      return patch.component.color;
    }

    // A dark representation of the cockpit opening.
    return '#15212b';
  }

  const frame =
    u < 0.08 ||
    u > 0.92 ||
    v < 0.025 ||
    v > 0.975 ||
    Math.abs(v - 1 / 3) < 0.02 ||
    Math.abs(v - 2 / 3) < 0.02;

  return frame ? bodyColor : patch.component.color;
}

export function fuselageSurfaceGeometry(
  body: Fuselage,
  details: SurfaceCockpit[],
) {
  const rings = sampleOutline(body);

  const patches = details
    .map((detail) => makePatch(detail, rings))
    .filter((p): p is SurfacePatch => p !== null);

  const vertices: Vec3[] = [];
  const faces: number[][] = [];

  const faceColors: NonNullable<Mesh['faceColors']> = {};
  const faceOwners: Record<number, string> = {};

  function addFace(points: Vec3[], patch?: SurfacePatch, color?: string) {
    const start = vertices.length;
    const index = faces.length;

    vertices.push(...points);
    faces.push(points.map((_, i) => start + i));

    if (patch) {
      faceOwners[index] = patch.component.id;
    }

    if (color) {
      faceColors[index] = color;
    }
  }

  for (let i = 0; i < rings.length - 1; i++) {
    const a = rings[i];
    const b = rings[i + 1];

    if (b[0] <= a[0]) continue;

    const xs = cuts(
      a[0],
      b[0],
      patches.flatMap((p) => p.xCuts),
    );

    for (let j = 0; j < xs.length - 1; j++) {
      const xa = xs[j];
      const xb = xs[j + 1];
      const xm = (xa + xb) / 2;

      const active = patches.filter((p) => xm >= p.x0 && xm <= p.x1);

      for (let k = 0; k < SEGMENTS; k++) {
        const start = (k * TAU) / SEGMENTS;
        const end = ((k + 1) * TAU) / SEGMENTS;

        const angles = cuts(
          start,
          end,
          active.flatMap((p) => p.angleCuts),
        );

        // Interpolate within the existing faceted surface.
        function point(x: number, angle: number): Vec3 {
          const t = (x - a[0]) / (b[0] - a[0]);
          const s = (angle - start) / (end - start);

          const ry = lerp(a[1], b[1], t);
          const rz = lerp(a[2], b[2], t);

          return [
            x,
            ry * lerp(Math.cos(start), Math.cos(end), s),
            rz * lerp(Math.sin(start), Math.sin(end), s),
          ];
        }

        for (let n = 0; n < angles.length - 1; n++) {
          const aa = angles[n];
          const ab = angles[n + 1];
          const am = (aa + ab) / 2;

          const patch = active.find((p) => am >= p.a0 && am <= p.a1);

          addFace(
            [point(xa, aa), point(xa, ab), point(xb, ab), point(xb, aa)],
            patch,
            patch ? patchColor(patch, xm, am, body.color) : undefined,
          );
        }
      }
    }
  }

  // Preserve the original fuselage end caps.
  for (const ring of [rings[0], rings.at(-1)!]) {
    addFace(
      Array.from({ length: SEGMENTS }, (_, i): Vec3 => {
        const theta = (i * TAU) / SEGMENTS;

        return [ring[0], Math.cos(theta) * ring[1], Math.sin(theta) * ring[2]];
      }),
    );
  }

  return {
    vertices,
    faces,
    faceColors,
    faceOwners,
  };
}
