import { describe, expect, it } from 'vitest';
import { createProject } from '../catalog/templates';
import { createComponent, parseProject } from '../schemas/project';
import { importProjectText, serializeProject } from '../exports/project';
import { generateGeometry } from './aircraft';
import {
  localPoint,
  movePoint,
  outlineOf,
  sampleBodyRings,
  sampleOutline,
  splitAfter,
} from './outline';

describe('editable outlines', () => {
  it('inverts all four projections while preserving hidden coordinates and surface constraints', () => {
    const body = createComponent('fuselage');
    const before = localPoint(body, outlineOf(body)[2].point);
    const front = movePoint(body, 'front', 2, 'point', 0.2, -0.3);
    localPoint(body, front[2].point).forEach((value, i) =>
      expect(value).toBeCloseTo(
        [before[0], before[1] + 0.2, before[2] + 0.3][i],
      ),
    );
    expect(movePoint(body, 'bottom', 2, 'point', -0.2, 0.3)).toEqual(
      movePoint(body, 'top', 2, 'point', 0.2, 0.3),
    );
    const wing = createComponent('wing');
    expect(movePoint(wing, 'bottom', 1, 'point', -0.2, 0.3)).toEqual(
      movePoint(wing, 'top', 1, 'point', 0.2, 0.3),
    );
    const start = localPoint(wing, outlineOf(wing)[1].point);
    const side = localPoint(
      wing,
      movePoint(wing, 'side', 1, 'point', 0.2, 2)[1].point,
    );
    expect(side[0]).toBeCloseTo(start[0] + 0.2);
    expect(side.slice(1)).toEqual(start.slice(1));
    const wingFront = localPoint(
      wing,
      movePoint(wing, 'front', 1, 'point', 0.2, -0.1)[1].point,
    );
    expect(wingFront[0]).toBeCloseTo(start[0]);
    expect(wingFront[1]).toBeGreaterThan(start[1]);
    const fin = createComponent('fin');
    const finStart = localPoint(fin, outlineOf(fin)[3].point);
    const finFront = localPoint(
      fin,
      movePoint(fin, 'front', 3, 'point', 4, -0.2)[3].point,
    );
    expect(finFront[0]).toBeCloseTo(finStart[0]);
    expect(finFront[1]).toBe(0);
    expect(finFront[2]).toBeCloseTo(finStart[2] + 0.2);
    expect(movePoint(fin, 'bottom', 2, 'point', 8, 0.2)).toEqual(
      movePoint(fin, 'top', 2, 'point', -8, 0.2),
    );
  });
  it('opens version 1 without altering geometry, IDs or dimensions', () => {
    const current = createProject();
    current.components = current.components.filter(
      (item) => item.kind !== 'cockpit',
    );
    const legacy = { ...current, schemaVersion: 1 };
    expect(parseProject(legacy)).toEqual(current);
    expect(legacy.schemaVersion).toBe(1);
    legacy.components[0].outline = outlineOf(legacy.components[0]);
    expect(() => parseProject(legacy)).toThrow('schema 1');
  });

  it('keeps a curved wing mirrored through backup and import', () => {
    const project = createProject('blank');
    const wing = createComponent('wing');
    wing.outline = movePoint(wing, 'top', 1, 'incoming', 0, -2);
    project.components = [wing];
    const restored = importProjectText(serializeProject(project));
    const [mesh] = generateGeometry(restored);
    expect(mesh.vertices).toEqual(generateGeometry(project)[0].vertices);
    expect(mesh.vertices.length).toBe(44);
    const half = mesh.vertices.length / 2;
    mesh.vertices.slice(0, half).forEach(([x, y, z], i) => {
      const reflected = mesh.vertices[half + i];
      expect(reflected[0]).toBe(x);
      expect(reflected[1]).toBeCloseTo(-y);
      expect(reflected[2]).toBe(z);
    });
  });

  it('splits a cubic without changing the curve, even after resizing', () => {
    const fin = createComponent('fin');
    if (fin.kind !== 'fin') throw new Error('Expected fin');
    fin.outline = movePoint(fin, 'side', 0, 'outgoing', -0.5, 0.1);
    const split = splitAfter(fin.outline, 0);
    fin.parameters.tipChord = 2;
    fin.parameters.sweep = 1;
    const original = sampleOutline(fin);
    const divided = sampleOutline({ ...fin, outline: split });
    for (let i = 0; i <= 8; i++) {
      original[i].forEach((v, k) =>
        expect(divided[i * 2][k]).toBeCloseTo(v, 10),
      );
    }
    expect(splitAfter(split, 4)).toHaveLength(6);
  });

  it('preserves independent radii, endpoint stations and ordered handles', () => {
    const c = createComponent('fuselage');
    const [x, y, z] = localPoint(c, outlineOf(c)[2].point);
    c.outline = movePoint(c, 'top', 2, 'point', 0.3, 0);
    c.outline = movePoint(c, 'side', 2, 'point', 0, -0.5);
    const moved = localPoint(c, c.outline[2].point);
    expect(moved[0]).toBe(x);
    expect(moved[1]).toBeCloseTo(y + 0.3);
    expect(moved[2]).toBeCloseTo(z + 0.5);
    c.outline = movePoint(c, 'side', 0, 'point', 2, 0);
    expect(c.outline[0].point[0]).toBe(-0.5);
    c.outline = movePoint(c, 'side', 1, 'outgoing', 20, -1);
    c.outline = movePoint(c, 'side', 2, 'point', -30, 0);
    expect(() =>
      parseProject({ ...createProject(), components: [c] }),
    ).not.toThrow();
  });

  it('keeps the upper edge stable while editing a fuselage lower edge', () => {
    const c = createComponent('fuselage');
    const before = sampleBodyRings(c);
    const upper = outlineOf(c)[2].point[2];
    const edited = movePoint(c, 'side', 2, 'point', 0, 0.8, 'lower');
    expect(edited[2].point[2]).toBe(upper);
    expect(edited[2].lower).toBeGreaterThan(edited[2].point[2]);
    const after = sampleBodyRings({ ...c, outline: edited });
    expect(after[2][2]).toBeCloseTo(before[2][2]);
    expect(after[2][3]).toBeLessThan(before[2][3]);
    expect(() =>
      parseProject({
        ...createProject(),
        components: [{ ...c, outline: edited }],
      }),
    ).not.toThrow();
  });

  it('rejects invalid station order, excessive counts and out-of-range handles', () => {
    const project = createProject();
    const c = createComponent('fuselage');
    project.components = [c];
    c.outline = outlineOf(c);
    c.outline[1].incoming = [0, 1, 1];
    expect(() => parseProject(project)).toThrow();
    delete c.outline[1].incoming;
    c.outline[1].point = [0, 1, 1];
    expect(() => parseProject(project)).toThrow();
    const wing = createComponent('wing');
    project.components = [wing];
    wing.outline = Array(129).fill({ point: [1, 0, 0] });
    expect(() => parseProject(project)).toThrow();
    wing.outline = undefined;
    wing.outline = outlineOf(wing);
    wing.outline[0].outgoing = [Infinity, 0, 0];
    expect(() => parseProject(project)).toThrow();
  });
});
