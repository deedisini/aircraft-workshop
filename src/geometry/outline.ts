import type { AircraftComponent, OutlineNode } from '../schemas/project';
import { isBody } from '../schemas/project';
import type { Vec3, View } from './aircraft';

export type Target = keyof OutlineNode;
export type Plane = View;
const body: Vec3[] = [
  [-0.5, 0.02, 0.02],
  [-0.45, 0.5, 0.5],
  [-0.3, 1, 1],
  [0.18, 1, 1],
  [0.36, 0.65, 0.65],
  [0.5, 0.02, 0.02],
];
const surface: Vec3[] = [
  [0, 0, 0],
  [1, 0, 0],
  [1, 0, 1],
  [0, 1, 0],
];
const canopy: Vec3[] = [
  [-0.5, 0.02, 0.02],
  [-0.35, 0.65, 0.55],
  [-0.12, 1, 1],
  [0.18, 0.95, 0.85],
  [0.38, 0.5, 0.4],
  [0.5, 0.02, 0.02],
];
const cabin: Vec3[] = [
  [-0.5, 0.5, 0.35],
  [-0.3, 1, 1],
  [-0.1, 1, 1],
  [0.18, 1, 1],
  [0.38, 0.9, 0.85],
  [0.5, 0.8, 0.65],
];
const openCockpit: Vec3[] = [
  [-0.5, 0.1, 0.2],
  [-0.3, 0.8, 1],
  [-0.1, 1, 0.45],
  [0.18, 1, 0.35],
  [0.38, 0.7, 0.3],
  [0.5, 0.1, 0.2],
];

export function outlineOf(c: AircraftComponent): OutlineNode[] {
  return (
    c.outline ??
    (c.kind === 'cockpit'
      ? c.style === 'conventional'
        ? cabin
        : c.style === 'open'
          ? openCockpit
          : canopy
      : c.kind === 'fuselage'
        ? body
        : surface
    ).map((point) => ({ point }))
  );
}

// For a fuselage the last two coordinates describe the radii of a section.
export function localPoint(c: AircraftComponent, [u, v, w]: Vec3): Vec3 {
  if (isBody(c)) {
    const { length, width, height } = c.parameters;
    return [u * length, (v * width) / 2, (w * height) / 2];
  }
  const { rootChord, tipChord, sweep } = c.parameters;
  const x = -rootChord / 2 + u * sweep + v * rootChord + w * tipChord;
  return c.kind === 'wing'
    ? [x, (u * c.parameters.span) / 2, u * c.parameters.rise]
    : [x, 0, u * c.parameters.height];
}

function mix(a: Vec3, b: Vec3, t = 0.5): Vec3 {
  return [
    a[0] + t * (b[0] - a[0]),
    a[1] + t * (b[1] - a[1]),
    a[2] + t * (b[2] - a[2]),
  ];
}

export function segment(
  a: OutlineNode,
  b: OutlineNode,
): [Vec3, Vec3, Vec3, Vec3] {
  return [
    a.point,
    a.outgoing ?? mix(a.point, b.point, 1 / 3),
    b.incoming ?? mix(b.point, a.point, 1 / 3),
    b.point,
  ];
}

function subdivide([a, b, c, d]: ReturnType<typeof segment>, t: number) {
  const ab = mix(a, b, t);
  const bc = mix(b, c, t);
  const cd = mix(c, d, t);
  const incoming = mix(ab, bc, t);
  const outgoing = mix(bc, cd, t);
  return { ab, cd, incoming, outgoing, point: mix(incoming, outgoing, t) };
}

export function splitAfter(nodes: OutlineNode[], index: number) {
  const next = (index + 1) % nodes.length;
  const a = nodes[index],
    b = nodes[next];
  const result = nodes.slice();
  let added: OutlineNode = { point: mix(a.point, b.point) };
  if (a.outgoing || b.incoming) {
    const { ab, cd, ...middle } = subdivide(segment(a, b), 0.5);
    result[index] = { ...a, outgoing: ab };
    result[next] = { ...b, incoming: cd };
    added = middle;
  }
  result.splice(index + 1, 0, added);
  return result;
}

export function sampleOutline(c: AircraftComponent) {
  const nodes = outlineOf(c);
  const result: Vec3[] = [];
  nodes.forEach((node, i) => {
    result.push(localPoint(c, node.point));
    const next = nodes[i + 1] ?? (!isBody(c) ? nodes[0] : null);
    if (next && (node.outgoing || next.incoming)) {
      const curve = segment(node, next);
      for (let j = 1; j < 8; j++)
        result.push(localPoint(c, subdivide(curve, j / 8).point));
    }
  });
  return result;
}

const clamp = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(max, n));

export function stationBounds(
  nodes: OutlineNode[],
  index: number,
): [number, number] {
  const x = nodes[index].point[0];
  if (index === 0 || index === nodes.length - 1) return [x, x];
  return [
    Math.min(x, nodes[index - 1].point[0] + 0.0001),
    Math.max(x, nodes[index + 1].point[0] - 0.0001),
  ];
}

// Translate a drag in projected meters back into the component's parameter basis.
export function movePoint(
  c: AircraftComponent,
  plane: Plane,
  i: number,
  target: Target,
  dx: number,
  dy: number,
) {
  const nodes = outlineOf(c).slice();
  const node = { ...nodes[i] };
  nodes[i] = node;
  const prev = nodes.at(i - 1)!;
  const next = nodes[(i + 1) % nodes.length];
  const start =
    target === 'point'
      ? node.point
      : target === 'incoming'
        ? segment(prev, node)[2]
        : segment(node, next)[1];
  const [u, v, w] = start;
  let end: Vec3;
  if (isBody(c)) {
    const { length, width, height } = c.parameters;
    const min = i === 0 ? -0.5 : prev.point[0];
    const max = i === nodes.length - 1 ? 0.5 : next.point[0];
    const x = u + (plane === 'front' ? 0 : plane === 'side' ? dx : dy) / length;
    const station =
      target === 'incoming'
        ? clamp(x, min, node.point[0])
        : target === 'outgoing'
          ? clamp(x, node.point[0], max)
          : clamp(x, ...stationBounds(nodes, i));
    end = [
      station,
      clamp(
        v +
          (plane === 'side'
            ? 0
            : (2 * dx * (plane === 'bottom' ? -1 : 1)) / width),
        0,
        3,
      ),
      clamp(
        w - (plane === 'side' || plane === 'front' ? (2 * dy) / height : 0),
        0,
        3,
      ),
    ];
    // A station move can shorten the adjacent segments.
    if (target === 'point') {
      if (prev.outgoing && i > 0)
        nodes[i - 1] = {
          ...prev,
          outgoing: [
            Math.min(prev.outgoing[0], station),
            prev.outgoing[1],
            prev.outgoing[2],
          ],
        };
      if (next.incoming && i < nodes.length - 1)
        nodes[i + 1] = {
          ...next,
          incoming: [
            Math.max(next.incoming[0], station),
            next.incoming[1],
            next.incoming[2],
          ],
        };
    }
  } else {
    const { sweep, rootChord, tipChord } = c.parameters;
    const top = plane === 'top' || plane === 'bottom';
    const direction = plane === 'bottom' ? -1 : 1;
    const spanDelta =
      c.kind === 'wing'
        ? top
          ? (2 * dx * direction) / c.parameters.span
          : plane === 'front'
            ? ((dx * c.parameters.span) / 2 - dy * c.parameters.rise) /
              ((c.parameters.span / 2) ** 2 + c.parameters.rise ** 2)
            : 0
        : top
          ? 0
          : -dy / c.parameters.height;
    const span = clamp(u + spanDelta, 0, 1.5);
    const offset = (plane === 'front' ? 0 : top ? dy : dx) - (span - u) * sweep;
    end =
      rootChord >= tipChord
        ? [span, clamp(v + offset / rootChord, -4, 4), w]
        : [span, v, clamp(w + offset / tipChord, -4, 4)];
  }
  if (end.every((value, axis) => value === start[axis])) return outlineOf(c);
  node[target] = end;
  if (target === 'point') {
    for (const key of ['incoming', 'outgoing'] as const) {
      const handle = node[key];
      if (!handle) continue;
      const [a, b, d] = handle;
      node[key] = isBody(c)
        ? [
            clamp(
              a + (end[0] - u),
              key === 'incoming' ? prev.point[0] : end[0],
              key === 'incoming' ? end[0] : next.point[0],
            ),
            clamp(b + (end[1] - v), 0, 3),
            clamp(d + (end[2] - w), 0, 3),
          ]
        : [
            clamp(a + (end[0] - u), 0, 1.5),
            clamp(b + (end[1] - v), -4, 4),
            clamp(d + (end[2] - w), -4, 4),
          ];
    }
  }
  return nodes;
}
