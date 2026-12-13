import { describe, expect, it } from 'vitest';
import { createComponent, type AircraftComponent } from '../schemas/project';
import {
  dimensionControls,
  pointControls,
  resizeDimension,
  setCoordinate,
} from './controls';
import { movePoint, outlineOf, sampleOutline, splitAfter } from './outline';

const measure = (c: AircraftComponent, key: string) =>
  dimensionControls(c).find((b) => b.spec.key === key)?.value;
const position = (c: AircraftComponent, i: number) =>
  pointControls(c, outlineOf(c), i).map((s) => s.value);

describe('shared outline controls', () => {
  it('reads the sampled fuselage envelope and scales both curves and anchors', () => {
    let body = createComponent('fuselage');
    body.outline = setCoordinate(body, 2, 'Z', 2);
    expect(measure(body, 'height')).toBeCloseTo(4);
    body.outline = movePoint(body, 'side', 2, 'outgoing', 0, -1);
    const old = Math.max(...sampleOutline(body).map((p) => p[2]));
    expect(old).toBeGreaterThan(2);
    expect(measure(body, 'height')).toBeCloseTo(2 * old);
    body = resizeDimension(body, 'height', 6);
    expect(Math.max(...sampleOutline(body).map((p) => p[2]))).toBeCloseTo(3);
    expect(position(body, 2)[2]).toBeCloseTo(6 / old);
    expect(measure(body, 'width')).toBeCloseTo(2.6);
    expect(position(body, 2)[0]).toBeCloseTo(-5.4);
  });
  it('maps span and rise to the extremity of a mirrored wing', () => {
    let wing = createComponent('wing');
    wing.outline = setCoordinate(wing, 1, 'Y', 12);
    expect(measure(wing, 'span')).toBeCloseTo(24);
    expect(measure(wing, 'rise')).toBeCloseTo((0.6 * 12) / 11);
    wing = resizeDimension(wing, 'span', 18);
    expect(position(wing, 1)[1]).toBeCloseTo(9);
    expect(position(wing, 1)[0]).toBeCloseTo(0.3);
    wing = resizeDimension(wing, 'rise', 1);
    expect(measure(wing, 'rise')).toBeCloseTo(1);
  });
  it('keeps the tip chord stable on subdivision and moves the entire cap with sweep', () => {
    let fin = createComponent('fin');
    fin.outline = setCoordinate(fin, 1, 'Z', 3);
    fin.outline = setCoordinate(fin, 2, 'X', 1.7);
    expect(measure(fin, 'tipChord')).toBeCloseTo(2);
    fin.outline = splitAfter(fin.outline, 1);
    expect(measure(fin, 'tipChord')).toBeCloseTo(2);
    fin = resizeDimension(fin, 'tipChord', 3);
    fin = resizeDimension(fin, 'sweep', 2);
    expect(measure(fin, 'sweep')).toBeCloseTo(2);
    expect(position(fin, 1)[0]).toBeCloseTo(0.3);
    expect(position(fin, 2)[0]).toBeCloseTo(1.8);
    expect(position(fin, 3)[0]).toBeCloseTo(3.3);
    fin = resizeDimension(fin, 'rootChord', 4);
    expect(measure(fin, 'rootChord')).toBeCloseTo(4);
    expect(measure(fin, 'height')).toBeCloseTo(3.4);
    expect(measure(fin, 'tipChord')).toBeCloseTo(3);
  });
  it('omits the missing chord on a triangular fin and never creates an infinite range', () => {
    const fin = createComponent('fin');
    fin.outline = outlineOf(fin).filter((_, i) => i !== 2);
    expect(measure(fin, 'tipChord')).toBeUndefined();
    expect(measure(fin, 'sweep')).toBeCloseTo(1.4);
    for (const control of dimensionControls(fin)) {
      expect(
        [control.value, control.spec.min, control.spec.max].every(
          Number.isFinite,
        ),
      ).toBe(true);
    }
  });
});
