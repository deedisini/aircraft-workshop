import { describe, expect, it } from 'vitest';
import { createProject, templates } from '../catalog/templates';
import {
  cockpitStyles,
  createComponent,
  parseProject,
} from '../schemas/project';
import { dimensionControls, resizeDimension, setCoordinate } from './controls';
import { outlineOf, splitAfter } from './outline';
import {
  generateGeometry,
  geometryBounds,
  projectFaces,
  projectPoint,
  views,
  worldPosition,
} from './aircraft';

describe('shared aircraft geometry', () => {
  it('renders distinct cockpit styles with matching dimensions after point and size edits', () => {
    const silhouettes = new Set<string>();
    for (const style of cockpitStyles) {
      const project = createProject('blank');
      const component = createComponent('cockpit');
      if (component.kind !== 'cockpit') throw new Error('Expected cockpit');
      let cockpit = { ...component, style };
      const meshFor = () => {
        project.components = [cockpit];
        return generateGeometry(parseProject(project));
      };
      const initial = meshFor();
      silhouettes.add(
        JSON.stringify(projectFaces(initial, 'side').map((f) => f.points)),
      );
      expect(Object.keys(initial[0].faceColors ?? {}).length > 0).toBe(
        style === 'open',
      );
      cockpit = { ...cockpit, outline: splitAfter(outlineOf(cockpit), 2) };
      cockpit.outline = setCoordinate(cockpit, 2, 'Z', 0.7);
      const resized = resizeDimension(cockpit, 'width', 2.3);
      if (resized.kind !== 'cockpit') throw new Error('Expected cockpit');
      cockpit = resized;
      const meshes = meshFor();
      const bounds = geometryBounds(meshes);
      expect(bounds.dimensions[1]).toBeCloseTo(2.3);
      for (const [i, key] of ['length', 'width', 'height'].entries())
        expect(bounds.dimensions[i]).toBeCloseTo(
          dimensionControls(cockpit).find((c) => c.spec.key === key)!.value,
        );
      for (const vertex of meshes[0].vertices)
        expect(vertex.every(Number.isFinite)).toBe(true);
    }
    expect(silhouettes.size).toBe(3);
  });
  it.each(templates.map((template) => template.id))(
    'deterministically generates finite geometry for %s',
    (id) => {
      const project = createProject(id);
      expect(
        project.components.filter((item) => item.kind === 'cockpit'),
      ).toHaveLength(id === 'blank' ? 0 : 1);
      const cockpit = project.components.find(
        (item) => item.kind === 'cockpit',
      );
      if (cockpit?.kind === 'cockpit')
        expect(cockpit.style).toBe(
          ['sailplane', 'military-twin-tail'].includes(id)
            ? 'bubble'
            : 'conventional',
        );
      const meshes = generateGeometry(project);
      expect(generateGeometry(project)).toEqual(meshes);
      for (const mesh of meshes)
        for (const vertex of mesh.vertices)
          expect(vertex.every(Number.isFinite)).toBe(true);
      for (const view of views)
        expect(projectFaces(meshes, view).length > 0).toBe(id !== 'blank');
    },
  );

  it('projects the same spatial point consistently in all orientations', () => {
    expect(projectPoint([3, 5, 7], 'top')).toEqual([5, 3, 7]);
    expect(projectPoint([3, 5, 7], 'bottom')).toEqual([-5, 3, -7]);
    expect(projectPoint([3, 5, 7], 'front')).toEqual([5, -7, -3]);
    expect(projectPoint([3, 5, 7], 'side')).toEqual([3, -7, -5]);
  });

  it('preserves symmetric wing extent and updates every relevant projection', () => {
    const project = createProject();
    const wing = project.components.find(
      (component) => component.kind === 'wing',
    )!;
    if (wing.kind !== 'wing') throw new Error('Expected wing.');
    const before = generateGeometry(project);
    wing.parameters.span = 30;
    const after = generateGeometry(project);
    expect(geometryBounds(after).dimensions[1]).toBe(30);
    const wingMesh = after.find((mesh) => mesh.id === wing.id)!;
    expect(Math.min(...wingMesh.vertices.map((v) => v[1]))).toBe(-15);
    expect(Math.max(...wingMesh.vertices.map((v) => v[1]))).toBe(15);
    for (const view of ['top', 'bottom', 'front'] as const)
      expect(projectFaces(before, view)).not.toEqual(projectFaces(after, view));
  });

  it('accumulates parent translations and hides descendants without changing measurements', () => {
    const project = createProject();
    const original = geometryBounds(generateGeometry(project));
    project.components[0].position.x = 10;
    const wing = project.components[1];
    expect(worldPosition(wing, project.components).x).toBe(
      wing.position.x + 10,
    );
    expect(geometryBounds(generateGeometry(project)).dimensions).toEqual(
      original.dimensions,
    );
    project.components[0].visible = false;
    const hidden = generateGeometry(project);
    expect(hidden.every((mesh) => !mesh.visible)).toBe(true);
    expect(projectFaces(hidden, 'top')).toHaveLength(0);
    expect(geometryBounds(hidden).dimensions).toEqual(original.dimensions);
  });
});
