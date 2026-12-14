import { describe, expect, it } from 'vitest';
import { createProject, templates } from '../catalog/templates';
import { createComponent, parseProject } from '../schemas/project';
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

    for (const style of ['conventional', 'bubble', 'open'] as const) {
      const project = createProject('blank');
      const component = createComponent('cockpit');

      if (component.kind !== 'cockpit') {
        throw new Error('Expected cockpit');
      }

      let cockpit: typeof component = { ...component, style };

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

      cockpit = {
        ...cockpit,
        outline: splitAfter(outlineOf(cockpit), 2),
      };

      cockpit.outline = setCoordinate(cockpit, 2, 'Z', 0.7);

      const resized = resizeDimension(cockpit, 'width', 2.3);

      if (resized.kind !== 'cockpit') {
        throw new Error('Expected cockpit');
      }

      cockpit = resized;

      const meshes = meshFor();
      const bounds = geometryBounds(meshes);

      expect(bounds.dimensions[1]).toBeCloseTo(2.3);

      for (const [i, key] of ['length', 'width', 'height'].entries()) {
        expect(bounds.dimensions[i]).toBeCloseTo(
          dimensionControls(cockpit).find((c) => c.spec.key === key)!.value,
        );
      }

      for (const vertex of meshes[0].vertices) {
        expect(vertex.every(Number.isFinite)).toBe(true);
      }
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

      if (cockpit?.kind === 'cockpit') {
        expect(cockpit.style).toBe(
          templates.find((t) => t.id === id)?.cockpitStyle ?? 'conventional',
        );
      }

      const meshes = generateGeometry(project);

      expect(generateGeometry(project)).toEqual(meshes);

      for (const mesh of meshes) {
        for (const vertex of mesh.vertices) {
          expect(vertex.every(Number.isFinite)).toBe(true);
        }
      }

      for (const view of views) {
        expect(projectFaces(meshes, view).length > 0).toBe(id !== 'blank');
      }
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

    if (wing.kind !== 'wing') {
      throw new Error('Expected wing.');
    }

    const before = generateGeometry(project);

    wing.parameters.span = 30;

    const after = generateGeometry(project);

    expect(geometryBounds(after).dimensions[1]).toBe(30);

    const wingMesh = after.find((mesh) => mesh.id === wing.id)!;

    expect(Math.min(...wingMesh.vertices.map((v) => v[1]))).toBe(-15);

    expect(Math.max(...wingMesh.vertices.map((v) => v[1]))).toBe(15);

    for (const view of ['top', 'bottom', 'front'] as const) {
      expect(projectFaces(before, view)).not.toEqual(projectFaces(after, view));
    }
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

  // Surface-based cockpit regression tests.

  it.each(['airliner', 'widebody'])(
    'renders integrated flight-deck artwork without expanding the fuselage bounds for %s',
    (id) => {
      const project = createProject(id);

      const body = project.components.find((c) => c.kind === 'fuselage');

      const cockpit = project.components.find((c) => c.kind === 'cockpit');

      if (!body || body.kind !== 'fuselage') {
        throw new Error('Expected fuselage.');
      }

      if (!cockpit || cockpit.kind !== 'cockpit') {
        throw new Error('Expected cockpit.');
      }

      expect(cockpit.style).toBe('flight-deck');

      const meshes = generateGeometry(project);

      const bodyMesh = meshes.find((m) => m.id === body.id)!;

      expect(Object.values(bodyMesh.faceOwners ?? {})).toContain(cockpit.id);

      const cockpitFaceColors = Object.entries(bodyMesh.faceOwners ?? {})
        .filter(([, owner]) => owner === cockpit.id)
        .map(([index]) => bodyMesh.faceColors?.[Number(index)]);

      expect(cockpitFaceColors).toContain(body.color);
      expect(cockpitFaceColors).toContain(cockpit.color);
      expect(
        cockpitFaceColors.filter((color) => color === body.color).length,
      ).toBeGreaterThan(8);

      const independentMesh = meshes.find((m) => m.id === cockpit.id)!;

      expect(independentMesh.vertices).toHaveLength(0);

      const originalBody = generateGeometry({
        ...project,
        components: [body],
      });

      const expected = geometryBounds(originalBody);
      const actual = geometryBounds([bodyMesh]);

      actual.dimensions.forEach((dimension, axis) => {
        expect(dimension).toBeCloseTo(expected.dimensions[axis], 6);
      });

      expect(
        projectFaces(meshes, 'top').some((face) => face.id === cockpit.id),
      ).toBe(true);
    },
  );

  it('renders a recessed cockpit appearance on its parent fuselage', () => {
    const project = createProject('trainer');

    const cockpit = project.components.find((c) => c.kind === 'cockpit');

    if (!cockpit || cockpit.kind !== 'cockpit') {
      throw new Error('Expected cockpit.');
    }

    cockpit.style = 'open-recess';

    const meshes = generateGeometry(project);

    expect(
      projectFaces(meshes, 'top').some(
        (face) => face.id === cockpit.id && face.color === '#15212b',
      ),
    ).toBe(true);

    cockpit.visible = false;

    expect(
      projectFaces(generateGeometry(project), 'top').some(
        (face) => face.id === cockpit.id,
      ),
    ).toBe(false);
  });

  it('separates non-roof and roof-wrap flight decks and follows cockpit point edits', () => {
    const project = createProject('airliner');
    const cockpit = project.components.find((c) => c.kind === 'cockpit');

    if (!cockpit || cockpit.kind !== 'cockpit') {
      throw new Error('Expected cockpit.');
    }

    const facesFor = () =>
      projectFaces(generateGeometry(project), 'top').filter(
        (face) => face.id === cockpit.id,
      );

    const sidePanes = facesFor();
    cockpit.style = 'flight-deck-roof';
    const roofPanes = facesFor();

    expect(roofPanes).not.toEqual(sidePanes);
    expect(new Set(roofPanes.map((face) => face.key))).not.toEqual(
      new Set(sidePanes.map((face) => face.key)),
    );

    cockpit.style = 'flight-deck';
    const beforeEdit = facesFor();
    cockpit.outline = structuredClone(outlineOf(cockpit));
    cockpit.outline[2].point[0] = -0.05;
    cockpit.outline = setCoordinate(cockpit, 2, 'Y', 0.25);
    cockpit.outline = setCoordinate(cockpit, 3, 'Y', 0.25);
    const afterEdit = facesFor();

    expect(afterEdit).not.toEqual(beforeEdit);
    expect(
      afterEdit.every((face) =>
        face.points.every((point) => point.every(Number.isFinite)),
      ),
    ).toBe(true);
  });

  it('updates integrated glazing when its parent fuselage changes dimensions', () => {
    const project = createProject('airliner');

    const body = project.components.find((c) => c.kind === 'fuselage');

    const cockpit = project.components.find((c) => c.kind === 'cockpit');

    if (!body || body.kind !== 'fuselage') {
      throw new Error('Expected fuselage.');
    }

    if (!cockpit || cockpit.kind !== 'cockpit') {
      throw new Error('Expected cockpit.');
    }

    const cockpitFaces = () =>
      projectFaces(generateGeometry(project), 'top').filter(
        (face) => face.id === cockpit.id,
      );

    const before = cockpitFaces();

    expect(before.length).toBeGreaterThan(0);

    body.parameters.width *= 1.2;

    const after = cockpitFaces();

    expect(after.length).toBeGreaterThan(0);
    expect(after).not.toEqual(before);

    for (const face of after) {
      for (const vertex of face.points) {
        expect(vertex.every(Number.isFinite)).toBe(true);
      }
    }
  });

  it('keeps a surface cockpit inside a tapered parent when moved toward the nose', () => {
    const project = createProject('airliner');
    const body = project.components.find((c) => c.kind === 'fuselage');
    const cockpit = project.components.find((c) => c.kind === 'cockpit');

    if (!body || body.kind !== 'fuselage') {
      throw new Error('Expected fuselage.');
    }

    if (!cockpit || cockpit.kind !== 'cockpit') {
      throw new Error('Expected cockpit.');
    }

    const expected = geometryBounds(
      generateGeometry({
        ...project,
        components: [body],
      }),
    );

    cockpit.position.x = -body.parameters.length / 2 + 0.4;
    cockpit.parameters.width = 3;

    const bodyMesh = generateGeometry(project).find((m) => m.id === body.id)!;
    const actual = geometryBounds([bodyMesh]);

    expect(actual.dimensions).toEqual(expected.dimensions);
    expect(actual.min).toEqual(expected.min);
    expect(actual.max).toEqual(expected.max);
  });

  it('maintains finite framing for unattached surface cockpits', () => {
    const project = createProject('blank');
    const cockpit = createComponent('cockpit');

    if (cockpit.kind !== 'cockpit') {
      throw new Error('Expected cockpit.');
    }

    cockpit.style = 'flight-deck';

    project.components = [cockpit];

    const meshes = generateGeometry(project);
    const bounds = geometryBounds(meshes);

    expect(bounds.dimensions.every(Number.isFinite)).toBe(true);
    expect(bounds.center.every(Number.isFinite)).toBe(true);
    expect(Number.isFinite(bounds.extent)).toBe(true);
  });
});
