import {
  parameterSpecs,
  isBody,
  type AircraftComponent,
  type OutlineNode,
  type ParameterSpec,
} from '../schemas/project';
import {
  localPoint,
  movePoint,
  outlineOf,
  sampleBodyRings,
  sampleOutline,
  stationBounds,
} from './outline';

type Surface = Extract<AircraftComponent, { kind: 'wing' | 'fin' }>;
export type Axis = 'X' | 'Y' | 'Z';
export interface MetricControl {
  spec: ParameterSpec;
  value: number;
}

// Use the same chord weight as movePoint so slider endpoints are reachable.
function chordBounds(c: Surface, node: OutlineNode) {
  const { rootChord, tipChord } = c.parameters;
  const [, v, w] = node.point;
  const x = localPoint(c, node.point)[0];
  const weight = rootChord >= tipChord ? v : w;
  const unit = Math.max(rootChord, tipChord);
  return [x + (-4 - weight) * unit, x + (4 - weight) * unit];
}

export function pointControls(
  c: AircraftComponent,
  nodes: OutlineNode[],
  index: number,
) {
  const node = nodes[index];
  const [x, y, z] = localPoint(c, node.point);
  const controls: (MetricControl & { axis: Axis })[] = [];
  function add(axis: Axis, value: number, min: number, max: number) {
    controls.push({
      axis,
      value,
      spec: {
        key: axis,
        label: `Point ${index + 1} ${axis}`,
        min,
        max,
        step: 0.01,
        default: value,
      },
    });
  }
  if (isBody(c)) {
    const [a, b] = stationBounds(nodes, index);
    add('X', x, a * c.parameters.length, b * c.parameters.length);
    add('Y', y, 0, 1.5 * c.parameters.width);
    add('Z', z, 0, 1.5 * c.parameters.height);
  } else {
    const [a, b] = chordBounds(c, node);
    add('X', x, a, b);
    if (c.kind === 'wing') add('Y', y, 0, 0.75 * c.parameters.span);
    else add('Z', z, 0, 1.5 * c.parameters.height);
  }
  return controls;
}

export function setCoordinate(
  c: AircraftComponent,
  index: number,
  axis: Axis,
  value: number,
) {
  const [x, y, z] = localPoint(c, outlineOf(c)[index].point);
  if (axis === 'Y') return movePoint(c, 'top', index, 'point', value - y, 0);
  if (axis === 'Z') return movePoint(c, 'side', index, 'point', 0, z - value);
  return c.kind === 'wing'
    ? movePoint(c, 'top', index, 'point', 0, value - x)
    : movePoint(c, 'side', index, 'point', value - x, 0);
}

// Group by station, never by array index. Splitting the cap should keep both corners.
function ends(c: Surface) {
  const nodes = outlineOf(c);
  const local = nodes.map((n) => localPoint(c, n.point)[0]);
  // Interior points inserted on a straight cap do not replace either corner.
  function interior(i: number) {
    const prev = (i + nodes.length - 1) % nodes.length,
      next = (i + 1) % nodes.length;
    const station = nodes[i].point[0];
    const a = nodes[prev].point[0] - station,
      b = nodes[next].point[0] - station;
    const dx = local[prev] - local[i],
      dy = local[next] - local[i];
    return a * b + dx * dy < 0 && Math.abs(a * dy - b * dx) < 1e-9;
  }
  const points = nodes
    .map((node, index) => ({
      index,
      station: node.point[0],
      x: local[index],
      bounds: chordBounds(c, node),
    }))
    .sort((a, b) => a.station - b.station);
  const mid = (points[0].station + points[points.length - 1].station) / 2;
  function cap(group: typeof points) {
    const corners = group.filter((p) => !interior(p.index));
    const end = (corners[1] ?? corners[0] ?? group[0])?.station;
    const members = group.slice(
      0,
      group.map((p) => p.station).lastIndexOf(end) + 1,
    );
    const lead = Math.min(...members.map((p) => p.x));
    const chord = Math.max(...members.map((p) => p.x)) - lead;
    return { members, lead, chord };
  }
  return {
    root: cap(points.filter((p) => p.station <= mid)),
    tip: cap(points.filter((p) => p.station > mid).reverse()),
  };
}

interface Binding extends MetricControl {
  factor?: number;
  shifts?: { index: number; rate: number }[];
}

function surfaceBinding(
  spec: ParameterSpec,
  { root, tip }: ReturnType<typeof ends>,
): Binding | null {
  const sweep = spec.key === 'sweep';
  const group = spec.key === 'rootChord' ? root : tip;
  const value = sweep ? tip.lead - root.lead : group.chord;
  if (!Number.isFinite(value) || (!sweep && value < 1e-8)) return null;
  const shifts = group.members.map((p) => ({
    index: p.index,
    rate: sweep ? 1 : (p.x - group.lead) / group.chord,
  }));
  let min = Math.min(value, spec.min),
    max = Math.max(value, spec.max);
  for (const [i, { rate }] of shifts.entries()) {
    if (!rate) continue;
    const { x, bounds } = group.members[i];
    min = Math.max(min, value + (bounds[0] - x) / rate);
    max = Math.min(max, value + (bounds[1] - x) / rate);
  }
  return { value, spec: { ...spec, min, max }, shifts };
}

export function dimensionControls(c: AircraftComponent): Binding[] {
  const factors: Record<string, number> = {};
  const caps = c.outline && !isBody(c) ? ends(c) : null;
  if (c.outline) {
    const points = sampleOutline(c);
    const maxY = Math.max(...points.map((p) => p[1]));
    const maxZ = Math.max(...points.map((p) => p[2]));
    if (isBody(c)) {
      factors.width = (2 * maxY) / c.parameters.width;
      const rings = sampleBodyRings(c);
      const minZ = Math.min(...rings.map(([, , , lower]) => lower));
      factors.height = (maxZ - minZ) / c.parameters.height;
    } else if (c.kind === 'wing') {
      factors.span = factors.rise = (2 * maxY) / c.parameters.span;
    } else {
      factors.height = maxZ / c.parameters.height;
    }
  }
  const result: Binding[] = [];
  for (const spec of parameterSpecs[c.kind]) {
    if (caps && ['rootChord', 'tipChord', 'sweep'].includes(spec.key)) {
      const binding = surfaceBinding(spec, caps);
      if (binding) result.push(binding);
      continue;
    }
    const factor = factors[spec.key] ?? 1;
    const raw = (c.parameters as Record<string, number>)[spec.key];
    result.push({
      value: raw * factor,
      factor,
      spec: { ...spec, min: spec.min * factor, max: spec.max * factor },
    });
  }
  return result;
}

export function resizeDimension(
  c: AircraftComponent,
  key: string,
  value: number,
): AircraftComponent {
  const control = dimensionControls(c).find((b) => b.spec.key === key);
  if (
    !control ||
    value < control.spec.min - 1e-9 ||
    value > control.spec.max + 1e-9 ||
    !Number.isFinite(value)
  )
    throw new Error('Invalid project: dimension outside the editable range.');
  if (control.shifts) {
    let result = c;
    for (const { index, rate } of control.shifts) {
      if (!rate) continue;
      const dx = (value - control.value) * rate;
      const outline =
        result.kind === 'wing'
          ? movePoint(result, 'top', index, 'point', 0, dx)
          : movePoint(result, 'side', index, 'point', dx, 0);
      result = { ...result, outline };
    }
    return result;
  }
  if (!control.factor) return c;
  const base = parameterSpecs[c.kind].find((item) => item.key === key)!;
  const raw = Math.min(base.max, Math.max(base.min, value / control.factor));
  const resized = { ...c };
  resized.parameters = { ...c.parameters, [key]: raw };
  return resized;
}
