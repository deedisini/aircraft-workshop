import type { AircraftComponent, SurfaceCockpit } from '../schemas/project';

import type { Vec3, Mesh } from './aircraft';
import { sampleBodyRings, sampleOutline, type BodyRing } from './outline';

type Fuselage = Extract<AircraftComponent, { kind: 'fuselage' }>;

interface SurfacePatch {
  component: SurfaceCockpit;
  x0: number;
  x1: number;
  a0: number;
  a1: number;
  region: 'flight-side' | 'flight-windshield' | 'flight-roof' | 'recess';
  xCuts: number[];
  angleCuts: number[];
}

const SEGMENTS = 16;
const TAU = Math.PI * 2;

// Normalized frame bands keep the panes visibly separate without creating a
// second mesh or changing the host fuselage silhouette. The narrow bands are
// deliberately symmetric so the same patch reads correctly from top, front
// and side projections.
const flightDeckLongitudinal = [
  0, 0.06, 0.1, 0.26, 0.3, 0.66, 0.7, 0.92, 0.96, 1,
];
const flightDeckLongitudinalFrames = [
  [0, 0.1],
  [0.26, 0.3],
  [0.66, 0.7],
  [0.92, 1],
] as const;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function radiusAt(rings: BodyRing[], x: number): number {
  for (let i = 0; i < rings.length - 1; i++) {
    const a = rings[i];
    const b = rings[i + 1];

    if (x >= a[0] && x <= b[0] && b[0] > a[0]) {
      const t = (x - a[0]) / (b[0] - a[0]);
      return lerp(a[2], b[2], t);
    }
  }

  return 0;
}

function makePatch(
  component: SurfaceCockpit,
  x0: number,
  x1: number,
  a0: number,
  a1: number,
  region: SurfacePatch['region'],
): SurfacePatch {
  const longitudinal =
    region === 'recess'
      ? [0, 0.06, 0.1, 0.22, 0.26, 0.9, 0.94, 1]
      : flightDeckLongitudinal;
  const transverse =
    region === 'recess'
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
    region,
    xCuts: longitudinal.map((t) => lerp(x0, x1, t)),
    angleCuts: transverse.map((t) => lerp(a0, a1, t)),
  };
}

function makePatches(
  component: SurfaceCockpit,
  rings: BodyRing[],
): SurfacePatch[] {
  const { width, height } = component.parameters;
  const center = component.position.x;
  const detailOutline = sampleOutline(component);
  const detailMinX = Math.min(...detailOutline.map(([x]) => x));
  const detailMaxX = Math.max(...detailOutline.map(([x]) => x));
  const detailWidth = Math.max(
    width * 0.02,
    2 * Math.max(...detailOutline.map(([, y]) => Math.abs(y))),
  );
  const detailHeight = Math.max(
    height * 0.02,
    2 * Math.max(...detailOutline.map(([, , z]) => Math.abs(z))),
  );

  const minimumX = rings[0][0];
  const maximumX = rings.at(-1)![0];
  const x0 = Math.max(minimumX, center + detailMinX);
  const x1 = Math.min(maximumX, center + detailMaxX);

  if (x1 - x0 <= 0.000001) return [];

  const radii = [
    radiusAt(rings, x0),
    radiusAt(rings, x1),
    ...rings.filter(([x]) => x >= x0 && x <= x1).map(([, , upper]) => upper),
  ].filter((radius) => radius > 0.000001);
  const radius = Math.min(...radii);

  if (!Number.isFinite(radius)) return [];

  const halfAngle = Math.asin(Math.min(0.98, detailWidth / (2 * radius)));
  const roofFactor = Math.min(1.5, detailHeight / height);
  const innerAngle = Math.min(
    halfAngle * 0.65,
    Math.max(0.08, halfAngle * (0.28 + 0.18 * roofFactor)),
  );
  const top = Math.PI / 2;

  if (component.style === 'flight-deck') {
    const windshieldEnd = lerp(x0, x1, 0.32);
    return [
      makePatch(
        component,
        x0,
        x1,
        top - halfAngle,
        top - innerAngle,
        'flight-side',
      ),
      makePatch(
        component,
        x0,
        windshieldEnd,
        top - innerAngle,
        top + innerAngle,
        'flight-windshield',
      ),
      makePatch(
        component,
        x0,
        x1,
        top + innerAngle,
        top + halfAngle,
        'flight-side',
      ),
    ];
  }

  if (component.style === 'flight-deck-roof')
    return [
      makePatch(
        component,
        x0,
        x1,
        top - halfAngle,
        top + halfAngle,
        'flight-roof',
      ),
    ];

  return [
    makePatch(component, x0, x1, top - halfAngle, top + halfAngle, 'recess'),
  ];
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

  if (patch.region === 'recess') {
    if (u < 0.08 || u > 0.92 || v < 0.06 || v > 0.94) {
      return bodyColor;
    }

    // A visual windscreen strip at the forward end.
    if (u < 0.26) {
      return patch.component.color;
    }

    // A dark representation of the cockpit opening.
    return '#15212b';
  }

  const longitudinalFrame = flightDeckLongitudinalFrames.some(
    ([start, end]) => u >= start && u <= end,
  );
  const transverseFrame =
    v < 0.025 ||
    v > 0.975 ||
    Math.abs(v - 1 / 3) < 0.02 ||
    Math.abs(v - 2 / 3) < 0.02;
  const frame = longitudinalFrame || transverseFrame;

  return frame ? bodyColor : patch.component.color;
}

export function fuselageSurfaceGeometry(
  body: Fuselage,
  details: SurfaceCockpit[],
) {
  const rings = sampleBodyRings(body);

  const patches = details.flatMap((detail) => makePatches(detail, rings));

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
          const upper = lerp(a[2], b[2], t);
          const lower = lerp(a[3], b[3], t);
          const vertical = Math.sin(angle);

          return [
            x,
            ry * lerp(Math.cos(start), Math.cos(end), s),
            vertical >= 0
              ? upper * lerp(Math.sin(start), Math.sin(end), s)
              : -lower * lerp(Math.sin(start), Math.sin(end), s),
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

        const vertical = Math.sin(theta);
        return [
          ring[0],
          Math.cos(theta) * ring[1],
          vertical >= 0 ? vertical * ring[2] : -vertical * ring[3],
        ];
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
