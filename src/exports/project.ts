import {
  cloneProject,
  parseProject,
  type AircraftProject,
} from '../schemas/project';

export const MAX_IMPORT_BYTES = 10 * 1024 * 1024;

export function serializeProject(project: AircraftProject): string {
  return JSON.stringify(parseProject(project), null, 2);
}

export function importProjectText(text: string): AircraftProject {
  if (new TextEncoder().encode(text).byteLength > MAX_IMPORT_BYTES)
    throw new Error('Project files must be 10 MiB or smaller.');
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new Error('This file is not valid JSON.');
  }
  return cloneProject(parseProject(value));
}

export function downloadProject(project: AircraftProject) {
  const blob = new Blob([serializeProject(project)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${project.name.replace(/[^a-zA-Z0-9_-]+/g, '-').slice(0, 80) || 'aircraft'}.aircraft.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
