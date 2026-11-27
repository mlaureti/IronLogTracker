import {
  APP_NAME,
  BackupEnvelopeV1Schema,
  CURRENT_SCHEMA_VERSION,
  hasDangerousKeys,
  LegacyBackupV0Schema,
  MAX_JSON_DEPTH,
  TrainingBackupEnvelope,
} from './schemas';
import { db, IronLogDB } from './db';

export const MAX_IMPORT_BYTES = 2 * 1024 * 1024;
export { hasDangerousKeys, MAX_JSON_DEPTH };

export type BackupParseResult =
  | {
      ok: true;
      envelope: TrainingBackupEnvelope;
      migratedFrom?: string;
    }
  | {
      ok: false;
      error: string;
    };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseAndMigrateBackup(rawJson: string): BackupParseResult {
  const byteLength = new TextEncoder().encode(rawJson).byteLength;
  if (byteLength > MAX_IMPORT_BYTES) {
    return {
      ok: false,
      error: 'Backup exceeds the 2 MB limit. Please upload a smaller JSON file.',
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return {
      ok: false,
      error: 'Could not parse JSON. Please verify the JSON syntax is complete.',
    };
  }

  if (!isRecord(parsed) || hasDangerousKeys(parsed)) {
    return {
      ok: false,
      error: 'Invalid or unsafe JSON structure.',
    };
  }

  if ('schemaVersion' in parsed) {
    if (parsed.schemaVersion !== CURRENT_SCHEMA_VERSION) {
      return {
        ok: false,
        error: `Unsupported schemaVersion: ${String(parsed.schemaVersion)}. Supported versions: ${CURRENT_SCHEMA_VERSION}.`,
      };
    }

    const v1Result = BackupEnvelopeV1Schema.safeParse(parsed);
    if (!v1Result.success) {
      const firstIssue = v1Result.error.issues[0];
      const path = firstIssue?.path.join('.') || 'root';
      return {
        ok: false,
        error: `Backup validation failed at "${path}": ${firstIssue?.message ?? 'invalid schema'}.`,
      };
    }

    return { ok: true, envelope: v1Result.data };
  }

  if (parsed.app === 'IronLog Training Tracker' || parsed.version === 1) {
    const legacyResult = LegacyBackupV0Schema.safeParse(parsed);
    if (!legacyResult.success) {
      const firstIssue = legacyResult.error.issues[0];
      const path = firstIssue?.path.join('.') || 'root';
      return {
        ok: false,
        error: `Legacy backup validation failed at "${path}": ${firstIssue?.message ?? 'invalid schema'}.`,
      };
    }

    const envelope: TrainingBackupEnvelope = {
      appName: APP_NAME,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      exportedAt: legacyResult.data.exportedAt ?? new Date().toISOString(),
      data: {
        exercises: legacyResult.data.exercises ?? [],
        logs: legacyResult.data.logs ?? [],
      },
    };

    return {
      ok: true,
      envelope,
      migratedFrom: '0.x-legacy',
    };
  }

  return {
    ok: false,
    error: 'Unrecognized JSON backup format: missing appName and schemaVersion.',
  };
}

export async function exportDatabaseToEnvelope(
  database: IronLogDB = db
): Promise<TrainingBackupEnvelope> {
  return database.transaction('r', database.exercises, database.logs, async () => {
    const exercises = (await database.exercises.toArray()).sort(
      (a, b) => (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER)
    );
    const logs = (await database.logs.toArray()).sort((a, b) =>
      a.timestamp > b.timestamp ? -1 : a.timestamp < b.timestamp ? 1 : 0
    );

    return {
      appName: APP_NAME,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      data: {
        exercises,
        logs,
      },
    };
  });
}

export async function importEnvelopeToDatabase(
  envelope: TrainingBackupEnvelope,
  mode: 'merge' | 'replace',
  database: IronLogDB = db
): Promise<{ exercisesImported: number; logsImported: number }> {
  const validated = BackupEnvelopeV1Schema.parse(envelope);

  return database.transaction('rw', database.exercises, database.logs, async () => {
    if (mode === 'replace') {
      await database.exercises.clear();
      await database.logs.clear();

      const orderedExercises = validated.data.exercises.map((ex, idx) => ({
        ...ex,
        order: ex.order ?? idx,
      }));

      if (orderedExercises.length > 0) {
        await database.exercises.bulkAdd(orderedExercises);
      }
      if (validated.data.logs.length > 0) {
        await database.logs.bulkAdd(validated.data.logs);
      }

      return {
        exercisesImported: orderedExercises.length,
        logsImported: validated.data.logs.length,
      };
    }

    const existingExercises = await database.exercises.toArray();
    const existingExIds = new Set(existingExercises.map((e) => e.id));
    let nextOrder =
      existingExercises.reduce((max, e) => Math.max(max, e.order ?? 0), -1) + 1;

    const newExercises = validated.data.exercises
      .filter((e) => !existingExIds.has(e.id))
      .map((e) => ({
        ...e,
        order: e.order ?? nextOrder++,
      }));

    const existingLogIds = new Set(await database.logs.toCollection().primaryKeys());
    const newLogs = validated.data.logs.filter((l) => !existingLogIds.has(l.id));

    if (newExercises.length > 0) {
      await database.exercises.bulkAdd(newExercises);
    }
    if (newLogs.length > 0) {
      await database.logs.bulkAdd(newLogs);
    }

    return {
      exercisesImported: newExercises.length,
      logsImported: newLogs.length,
    };
  });
}
