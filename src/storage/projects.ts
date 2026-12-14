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

export async function clearLastProjectId(): Promise<void> {
  const operation = pending.then(() =>
    db.transaction('rw', db.settings, async () => {
      await db.settings.delete('lastProjectId');
    }),
  );
  pending = operation.then(
    () => undefined,
    () => undefined,
  );
  await operation;
}

export async function deleteStoredProjects(ids: string[]): Promise<void> {
  const uniqueIds = [...new Set(ids)];
  if (!uniqueIds.length) return;
  const operation = pending.then(() =>
    db.transaction('rw', db.projects, db.settings, async () => {
      await db.projects.bulkDelete(uniqueIds);
      const last = await db.settings.get('lastProjectId');
      if (last && uniqueIds.includes(last.value))
        await db.settings.delete('lastProjectId');
    }),
  );
  pending = operation.then(
    () => undefined,
    () => undefined,
  );
  await operation;
}

export async function renameStoredProjects(
  updates: { id: string; name: string }[],
): Promise<void> {
  const normalized = updates.map(({ id, name }) => ({
    id,
    name: name.trim(),
  }));
  if (normalized.some(({ name }) => !name))
    throw new Error('Project names cannot be empty.');
  const operation = pending.then(() =>
    db.transaction('rw', db.projects, async () => {
      const now = new Date().toISOString();
      for (const update of normalized) {
        const existing = await db.projects.get(update.id);
        if (!existing)
          throw new Error('This local project could not be found.');
        await db.projects.put(
          parseProject({
            ...existing,
            name: update.name,
            updatedAt: now,
          }),
        );
      }
    }),
  );
  pending = operation.then(
    () => undefined,
    () => undefined,
  );
  await operation;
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
