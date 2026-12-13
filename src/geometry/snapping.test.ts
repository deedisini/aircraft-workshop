import { describe, expect, it } from 'vitest';
import { createComponent } from '../schemas/project';
import {
  references,
  snapPosition,
  type SnapOptions,
  type XY,
} from './snapping';

const off: SnapOptions = {
  enabled: true,
  spacing: 0.25,
  grid: false,
  datum: false,
  align: false,
  square: false,
  anchors: false,
  edges: false,
};
const points: XY[] = [
  [1, 2],
  [3, 4],
  [5, 6],
];
function snap(cursor: XY, options: Partial<SnapOptions>) {
  return snapPosition(
    cursor,
    { ...off, ...options },
    0.1,
    points,
    0,
    'point',
    false,
    [],
  );
}
describe('local snapping', () => {
  it('applies the selected grid in both directions and respects master bypass', () => {
    expect(snap([0.39, -0.29], { grid: true })?.point).toEqual([0.5, -0.25]);
    expect(snap([0.39, -0.29], { grid: true, enabled: false })).toBeNull();
    expect(snap([0.39, -0.29], {})).toBeNull();
  });
  it('matches other points and local zero independently within tolerance', () => {
    expect(snap([0.05, 4.07], { datum: true, align: true })?.point).toEqual([
      0, 4,
    ]);
    expect(snap([1.01, 2.01], { align: true })).toBeNull();
    expect(snap([3.11, 1], { align: true })).toBeNull();
  });
  it('forms right angles against oblique segments without wrapping open paths', () => {
    const result = snap([4.02, 3.02], { square: true, grid: true });
    expect(result?.mode).toBe('square');
    expect(result?.point[0]).toBeCloseTo(4);
    expect(result?.point[1]).toBeCloseTo(3);
    expect(snap([3.4, 4.8], { square: true })).toBeNull();
  });
  it('prioritizes part anchors over edges, accounting for placement and inherited visibility', () => {
    const root = createComponent('fuselage');
    const wing = createComponent('wing', root.id);
    const fin = createComponent('fin');
    root.position.x = 5;
    wing.position.x = 2;
    fin.position.x = 1;
    const parts = references(fin, [root, wing, fin], 'side').filter(
      (p) => p.name === wing.name,
    );
    const [x, y] = parts[0].anchors[0];
    expect(x).toBeCloseTo(4.1);
    const options = { ...off, anchors: true, edges: true, grid: true };
    const near = snapPosition(
      [x + 0.02, y],
      options,
      0.1,
      points,
      1,
      'incoming',
      false,
      parts,
    );
    expect(near?.mode).toBe('anchors');
    expect(near?.part).toBe(wing.name);
    const edge = snapPosition(
      [x + 1, y + 0.05],
      options,
      0.1,
      points,
      0,
      'point',
      false,
      parts,
    );
    expect(edge?.mode).toBe('edges');
    expect(edge?.point[1]).toBeCloseTo(y);
    root.visible = false;
    expect(references(fin, [root, wing, fin], 'side')).toHaveLength(0);
  });
});
