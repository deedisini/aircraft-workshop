import { describe, expect, it } from 'vitest';
import { createProject } from '../catalog/templates';
import { createComponent, parseProject } from './project';
import { importProjectText, serializeProject } from '../exports/project';
import { generateGeometry } from '../geometry/aircraft';
import { outlineOf } from '../geometry/outline';

describe('project validation and portability', () => {
  it('migrates existing projects without adding cockpits and preserves schema 3 canopy edits', () => {
    const project = createProject();
    const cockpit = project.components.find((item) => item.kind === 'cockpit')!;
    expect(cockpit.parentId).toBe(project.components[0].id);
    const legacy = {
      ...project,
      components: project.components.filter((item) => item.kind !== 'cockpit'),
    };
    for (const version of [1, 2]) {
      const upgraded = parseProject({ ...legacy, schemaVersion: version });
      expect(upgraded.schemaVersion).toBe(4);
      expect(upgraded.components).toEqual(legacy.components);
    }
    expect(() => parseProject({ ...project, schemaVersion: 2 })).toThrow(
      'cockpits require schema 4',
    );
    expect(parseProject(JSON.parse(serializeProject(project)))).toEqual(
      project,
    );
  });
  it('migrates schema 3 bubble canopies with exact edited and default geometry', () => {
    for (const edited of [false, true]) {
      const project = createProject('sailplane');
      const cockpit = project.components.find(
        (item) => item.kind === 'cockpit',
      )!;
      if (edited) {
        cockpit.outline = structuredClone(outlineOf(cockpit));
        cockpit.outline[2].point[2] = 1.4;
      }
      const legacy = JSON.parse(JSON.stringify(project));
      legacy.schemaVersion = 3;
      delete legacy.components.find(
        (item: { kind: string }) => item.kind === 'cockpit',
      ).style;
      const upgraded = parseProject(legacy);
      expect(upgraded).toEqual(project);
      expect(generateGeometry(upgraded)).toEqual(generateGeometry(project));
      expect(legacy.schemaVersion).toBe(3);
    }
    const invalid = createProject();
    expect(() => parseProject({ ...invalid, schemaVersion: 3 })).toThrow(
      'styles require schema 4',
    );
    expect(() =>
      parseProject({
        ...invalid,
        components: invalid.components.map((item) =>
          item.kind === 'cockpit' ? { ...item, style: 'unknown' } : item,
        ),
      }),
    ).toThrow('Invalid project');
  });
  it('round trips exact parameters and geometry through JSON', () => {
    const project = createProject();
    const restored = parseProject(JSON.parse(serializeProject(project)));
    expect(restored).toEqual(project);
    expect(generateGeometry(restored)).toEqual(generateGeometry(project));
  });
  it('imports independent IDs while preserving parent relationships', () => {
    const project = createProject();
    const copy = importProjectText(serializeProject(project));
    expect(copy.id).not.toBe(project.id);
    expect(copy.components[1].parentId).toBe(copy.components[0].id);
    for (let index = 0; index < project.components.length; index++) {
      expect(copy.components[index].id).not.toBe(project.components[index].id);
      expect(copy.components[index].parameters).toEqual(
        project.components[index].parameters,
      );
    }
  });
  it('rejects malformed JSON and unsupported schemas', () => {
    expect(() => importProjectText('{')).toThrow('not valid JSON');
    expect(() =>
      parseProject({ ...createProject(), schemaVersion: 5 }),
    ).toThrow('Unsupported');
  });
  it('rejects non-finite numbers, unknown properties, and invalid names', () => {
    const project = createProject();
    expect(() => parseProject({ ...project, name: '  ' })).toThrow();
    expect(() => parseProject({ ...project, script: 'alert(1)' })).toThrow();
    project.components[0].position.x = Infinity;
    expect(() => parseProject(project)).toThrow();
  });
  it('rejects dangling references, duplicate IDs, cycles, and excessive depth', () => {
    const project = createProject();
    project.components[0].parentId = crypto.randomUUID();
    expect(() => parseProject(project)).toThrow('parent is missing');
    project.components[0].parentId = project.components[1].id;
    expect(() => parseProject(project)).toThrow('cycle');
    project.components[0].parentId = null;
    project.components.push(project.components[0]);
    expect(() => parseProject(project)).toThrow('unique');
    project.components = [];
    for (let index = 0; index < 17; index++)
      project.components.push(
        createComponent('fin', project.components.at(-1)?.id ?? null),
      );
    expect(() => parseProject(project)).toThrow('16 levels');
  });
  it('enforces component count and parameter bounds', () => {
    const project = createProject('blank');
    project.components = Array.from({ length: 257 }, () =>
      createComponent('fin'),
    );
    expect(() => parseProject(project)).toThrow();
    project.components = [createComponent('fuselage')];
    if (project.components[0].kind === 'fuselage')
      project.components[0].parameters.length = -1;
    expect(() => parseProject(project)).toThrow();
  });
});
