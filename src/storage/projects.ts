import Dexie, { type Table } from 'dexie';
import { parseProject, type AircraftProject } from '../schemas/project';

class WorkshopDatabase extends Dexie {
  projects!: Table<AircraftProject, string>;
  settings!: Table<{ key: string; value: string }, string>;
  constructor() {
    super('aircraft-workshop');
    this.version(1).stores({ projects: 'id, updatedAt', settings: 'key' });
  }
}
const db = new WorkshopDatabase();
let pending: Promise<unknown> = Promise.resolve();

export function saveProject(project: AircraftProject): Promise<void> {
  const snapshot = parseProject(project);
  const operation = pending.then(() =>
    db.transaction('rw', db.projects, db.settings, async () => {
      await db.projects.put(snapshot);
      await db.settings.put({ key: 'lastProjectId', value: snapshot.id });
    }),
  );
  // The returned promise carries errors to the caller. Keep the queue usable after a failed write.
  pending = operation.then(
    () => undefined,
    () => undefined,
  );
  return operation;
}

export async function loadProject(id: string): Promise<AircraftProject> {
  const value = await db.projects.get(id);
  if (!value) throw new Error('This local project could not be found.');
  return parseProject(value);
}

export async function loadLastProject(): Promise<AircraftProject | null> {
  const last = await db.settings.get('lastProjectId');
  return last ? loadProject(last.value) : null;
}

export async function listProjects() {
  const rows = await db.projects.orderBy('updatedAt').reverse().toArray();
  const projects: AircraftProject[] = [];
  let invalidCount = 0;
  for (const row of rows) {
    try {
      projects.push(parseProject(row));
    } catch {
      invalidCount++;
    }
  }
  return { projects, invalidCount };
}
