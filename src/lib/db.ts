import Dexie, { Table } from 'dexie';
import { z } from 'zod';
import { INITIAL_EXERCISES, INITIAL_LOGS } from '../data/defaultData';
import {
  ExerciseTemplate,
  ExerciseTemplateSchema,
  hasDangerousKeys,
  WorkoutLogEntry,
  WorkoutLogEntrySchema,
} from './schemas';

export const LEGACY_STORAGE_KEY_EXERCISES = 'ironlog_exercises_v1';
export const LEGACY_STORAGE_KEY_LOGS = 'ironlog_logs_v1';

export class IronLogDB extends Dexie {
  exercises!: Table<ExerciseTemplate, string>;
  logs!: Table<WorkoutLogEntry, string>;

  constructor(name = 'IronLogDB') {
    super(name);
    this.version(1).stores({
      exercises: 'id, order, category, name',
      logs: 'id, exerciseId, dateKey, timestamp',
    });
  }
}

export const db = new IronLogDB('IronLogDB');

function parseLegacyArray<T>(
  raw: string | null,
  itemSchema: z.ZodType<T>,
  maxItems: number
): T[] | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (hasDangerousKeys(parsed)) {
      return null;
    }
    const result = z.array(itemSchema).max(maxItems).safeParse(parsed);
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

export async function seedOrMigrateDatabase(
  database: IronLogDB = db,
  storage: Pick<Storage, 'getItem' | 'removeItem'> | null =
    typeof window !== 'undefined' ? window.localStorage : null
): Promise<void> {
  const didMigrateOrSeed = await database.transaction(
    'rw',
    database.exercises,
    database.logs,
    async () => {
      const existingExercises = await database.exercises.count();
      const existingLogs = await database.logs.count();
      if (existingExercises > 0 || existingLogs > 0) {
        return false;
      }

      const legacyExRaw = storage ? storage.getItem(LEGACY_STORAGE_KEY_EXERCISES) : null;
      const legacyLogsRaw = storage ? storage.getItem(LEGACY_STORAGE_KEY_LOGS) : null;

      const migratedExercises = parseLegacyArray(
        legacyExRaw,
        ExerciseTemplateSchema,
        1000
      );
      const migratedLogs = parseLegacyArray(
        legacyLogsRaw,
        WorkoutLogEntrySchema,
        50000
      );

      const exercisesToSeed =
        migratedExercises && migratedExercises.length > 0
          ? migratedExercises.map((ex, idx) => ({
              ...ex,
              order: ex.order ?? idx,
            }))
          : INITIAL_EXERCISES.map((ex, idx) => ({
              ...ex,
              order: idx,
            }));

      const logsToSeed = migratedLogs !== null ? migratedLogs : INITIAL_LOGS;

      if (exercisesToSeed.length > 0) {
        await database.exercises.bulkPut(exercisesToSeed);
      }
      if (logsToSeed.length > 0) {
        await database.logs.bulkPut(logsToSeed);
      }

      return true;
    }
  );

  if (didMigrateOrSeed && storage) {
    try {
      storage.removeItem(LEGACY_STORAGE_KEY_EXERCISES);
      storage.removeItem(LEGACY_STORAGE_KEY_LOGS);
    } catch {
      // Ignore storage cleanup errors
    }
  }
}

let readyPromise: Promise<void> | null = null;

export function ensureDatabaseReady(): Promise<void> {
  if (!readyPromise) {
    readyPromise = seedOrMigrateDatabase(db).catch((err) => {
      readyPromise = null;
      throw err;
    });
  }
  return readyPromise;
}
