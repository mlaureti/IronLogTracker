import { afterEach, describe, expect, it } from 'vitest';
import {
  INITIAL_EXERCISES,
  INITIAL_LOGS,
  MAX_PARSED_SETS,
  parseRepetitionsToSets,
} from '../../data/defaultData';
import {
  exportDatabaseToEnvelope,
  importEnvelopeToDatabase,
  MAX_IMPORT_BYTES,
  parseAndMigrateBackup,
} from '../backup';
import {
  IronLogDB,
  LEGACY_STORAGE_KEY_EXERCISES,
  LEGACY_STORAGE_KEY_LOGS,
  seedOrMigrateDatabase,
} from '../db';
import { APP_NAME, CURRENT_SCHEMA_VERSION, TrainingBackupEnvelope } from '../schemas';

const createdDbs: IronLogDB[] = [];

function makeTestDb(): IronLogDB {
  const db = new IronLogDB(`test-ironlog-${Date.now()}-${Math.random()}`);
  createdDbs.push(db);
  return db;
}

afterEach(async () => {
  while (createdDbs.length > 0) {
    const db = createdDbs.pop();
    if (db) {
      db.close();
      await db.delete();
    }
  }
});

describe('Backup validation, migration, and Dexie portability', () => {
  it('parses a valid v1.0.0 envelope cleanly', () => {
    const envelope: TrainingBackupEnvelope = {
      appName: APP_NAME,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      exportedAt: '2026-11-27T12:00:00.000Z',
      data: {
        exercises: INITIAL_EXERCISES.slice(0, 2),
        logs: INITIAL_LOGS.slice(0, 2),
      },
    };

    const res = parseAndMigrateBackup(JSON.stringify(envelope));
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.envelope.appName).toBe(APP_NAME);
      expect(res.envelope.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
      expect(res.envelope.data.exercises).toHaveLength(2);
      expect(res.envelope.data.logs).toHaveLength(2);
    }
  });

  it('rejects malformed JSON syntax', () => {
    const res = parseAndMigrateBackup('{not valid json');
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error).toMatch(/parse JSON/i);
    }
  });

  it('rejects oversized payloads exceeding 2 MB', () => {
    const huge = '{"a":"' + 'x'.repeat(MAX_IMPORT_BYTES + 100) + '"}';
    const res = parseAndMigrateBackup(huge);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error).toMatch(/2 MB/i);
    }
  });

  it('rejects prototype pollution keys (__proto__, constructor, prototype)', () => {
    const payloads = [
      '{"appName":"ironlog-training-tracker","schemaVersion":"1.0.0","exportedAt":"2026-11-27T00:00:00Z","__proto__":{"polluted":true},"data":{"exercises":[],"logs":[]}}',
      '{"appName":"ironlog-training-tracker","schemaVersion":"1.0.0","exportedAt":"2026-11-27T00:00:00Z","data":{"constructor":{},"exercises":[],"logs":[]}}',
      '{"appName":"ironlog-training-tracker","schemaVersion":"1.0.0","exportedAt":"2026-11-27T00:00:00Z","data":{"prototype":{},"exercises":[],"logs":[]}}',
    ];

    for (const raw of payloads) {
      const res = parseAndMigrateBackup(raw);
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.error).toMatch(/unsafe|invalid/i);
      }
    }
  });

  it('rejects unknown schemaVersion values', () => {
    const raw = JSON.stringify({
      appName: APP_NAME,
      schemaVersion: '9.9.9',
      exportedAt: '2026-11-27T00:00:00Z',
      data: { exercises: [], logs: [] },
    });

    const res = parseAndMigrateBackup(raw);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error).toMatch(/Unsupported schemaVersion/i);
    }
  });

  it('rejects unexpected extra fields under strict Zod validation', () => {
    const raw = JSON.stringify({
      appName: APP_NAME,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      exportedAt: '2026-11-27T00:00:00Z',
      unexpectedRootField: true,
      data: { exercises: [], logs: [] },
    });

    const res = parseAndMigrateBackup(raw);
    expect(res.ok).toBe(false);
  });

  it('migrates legacy v0 IronLog backup format to v1.0.0 envelope', () => {
    const legacy = {
      app: 'IronLog Training Tracker',
      version: 1,
      exportedAt: '2026-11-25T12:00:00.000Z',
      exercises: [INITIAL_EXERCISES[0]],
      logs: [INITIAL_LOGS[0]],
    };

    const res = parseAndMigrateBackup(JSON.stringify(legacy));
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.migratedFrom).toBe('0.x-legacy');
      expect(res.envelope.appName).toBe(APP_NAME);
      expect(res.envelope.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
      expect(res.envelope.data.exercises).toHaveLength(1);
      expect(res.envelope.data.logs).toHaveLength(1);
    }
  });

  it('preserves all data through Export -> Clear IndexedDB -> Import round-trip', async () => {
    const db = makeTestDb();
    await seedOrMigrateDatabase(db, null);

    const exported = await exportDatabaseToEnvelope(db);
    expect(exported.appName).toBe(APP_NAME);
    expect(exported.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
    expect(exported.data.exercises).toHaveLength(INITIAL_EXERCISES.length);
    expect(exported.data.logs).toHaveLength(INITIAL_LOGS.length);

    await db.transaction('rw', db.exercises, db.logs, async () => {
      await db.exercises.clear();
      await db.logs.clear();
    });
    expect(await db.exercises.count()).toBe(0);
    expect(await db.logs.count()).toBe(0);

    const parsed = parseAndMigrateBackup(JSON.stringify(exported));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    await importEnvelopeToDatabase(parsed.envelope, 'replace', db);
    const reExported = await exportDatabaseToEnvelope(db);

    expect(reExported.data.exercises).toEqual(exported.data.exercises);
    expect(reExported.data.logs).toEqual(exported.data.logs);
  });

  it('merges incoming backups without duplicating existing IDs', async () => {
    const db = makeTestDb();
    await seedOrMigrateDatabase(db, null);

    const newExercise = {
      ...INITIAL_EXERCISES[0],
      id: 'ex-custom-merge-test',
      name: 'Barbell Row',
    };
    const newLog = {
      ...INITIAL_LOGS[0],
      id: 'log-custom-merge-test',
      exerciseId: 'ex-custom-merge-test',
      exerciseName: 'Barbell Row',
    };

    const incoming: TrainingBackupEnvelope = {
      appName: APP_NAME,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      exportedAt: '2026-11-27T12:00:00.000Z',
      data: {
        exercises: [INITIAL_EXERCISES[0], newExercise],
        logs: [INITIAL_LOGS[0], newLog],
      },
    };

    const result = await importEnvelopeToDatabase(incoming, 'merge', db);
    expect(result.exercisesImported).toBe(1);
    expect(result.logsImported).toBe(1);
    expect(await db.exercises.count()).toBe(INITIAL_EXERCISES.length + 1);
    expect(await db.logs.count()).toBe(INITIAL_LOGS.length + 1);
  });

  it('rolls back replace transaction atomically when mid-import write fails', async () => {
    const db = makeTestDb();
    await seedOrMigrateDatabase(db, null);

    const duplicateLog = INITIAL_LOGS[0];
    const brokenEnvelope: TrainingBackupEnvelope = {
      appName: APP_NAME,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      exportedAt: '2026-11-27T12:00:00.000Z',
      data: {
        exercises: [INITIAL_EXERCISES[0]],
        logs: [duplicateLog, duplicateLog],
      },
    };

    await expect(
      importEnvelopeToDatabase(brokenEnvelope, 'replace', db)
    ).rejects.toThrow();

    expect(await db.exercises.count()).toBe(INITIAL_EXERCISES.length);
    expect(await db.logs.count()).toBe(INITIAL_LOGS.length);
  });

  it('migrates legacy localStorage data into Dexie and cleans old keys', async () => {
    const db = makeTestDb();
    const store = new Map<string, string>([
      [LEGACY_STORAGE_KEY_EXERCISES, JSON.stringify([INITIAL_EXERCISES[3]])],
      [LEGACY_STORAGE_KEY_LOGS, JSON.stringify([INITIAL_LOGS[3]])],
      ['ironlog_theme_v1', 'dark'],
    ]);

    const mockStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      removeItem: (k: string) => {
        store.delete(k);
      },
    };

    await seedOrMigrateDatabase(db, mockStorage);

    expect(await db.exercises.count()).toBe(1);
    expect(await db.logs.count()).toBe(1);
    expect(store.has(LEGACY_STORAGE_KEY_EXERCISES)).toBe(false);
    expect(store.has(LEGACY_STORAGE_KEY_LOGS)).toBe(false);
    expect(store.get('ironlog_theme_v1')).toBe('dark');
  });

  it('falls back safely to initial defaults if legacy localStorage is corrupted', async () => {
    const db = makeTestDb();
    const store = new Map<string, string>([
      [LEGACY_STORAGE_KEY_EXERCISES, '{corrupt'],
      [LEGACY_STORAGE_KEY_LOGS, 'not-an-array'],
    ]);

    const mockStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      removeItem: (k: string) => {
        store.delete(k);
      },
    };

    await seedOrMigrateDatabase(db, mockStorage);

    expect(await db.exercises.count()).toBe(INITIAL_EXERCISES.length);
    expect(await db.logs.count()).toBe(INITIAL_LOGS.length);
  });

  it('caps parseRepetitionsToSets output against multiplier DoS payloads', () => {
    const sets = parseRepetitionsToSets('999999999x(1,2,3)');
    expect(sets.length).toBe(MAX_PARSED_SETS);
  });

  it('rejects backups with unbounded defaultReps multipliers', () => {
    const raw = JSON.stringify({
      appName: APP_NAME,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      exportedAt: '2026-11-27T12:00:00.000Z',
      data: {
        exercises: [
          {
            ...INITIAL_EXERCISES[0],
            defaultReps: '999999999x(1,2,3)',
          },
        ],
        logs: [],
      },
    });

    const res = parseAndMigrateBackup(raw);
    expect(res.ok).toBe(false);
  });

  it('rejects deeply nested JSON without throwing a stack overflow', () => {
    const raw = '['.repeat(200) + ']'.repeat(200);
    const wrapped =
      '{"appName":"ironlog-training-tracker","schemaVersion":"1.0.0","exportedAt":"2026-11-27T12:00:00.000Z","data":{"extra":' +
      raw +
      ',"exercises":[],"logs":[]}}';

    const res = parseAndMigrateBackup(wrapped);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error).toMatch(/unsafe|invalid/i);
    }
  });

  it('rejects non-ISO timestamps and out-of-range exercise order values', () => {
    const badTimestamp = JSON.stringify({
      appName: APP_NAME,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      exportedAt: '2026-11-27T12:00:00.000Z',
      data: {
        exercises: [],
        logs: [
          {
            ...INITIAL_LOGS[0],
            timestamp: 'not-a-valid-date',
          },
        ],
      },
    });
    expect(parseAndMigrateBackup(badTimestamp).ok).toBe(false);

    const badOrder = JSON.stringify({
      appName: APP_NAME,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      exportedAt: '2026-11-27T12:00:00.000Z',
      data: {
        exercises: [
          {
            ...INITIAL_EXERCISES[0],
            order: 999999,
          },
        ],
        logs: [],
      },
    });
    expect(parseAndMigrateBackup(badOrder).ok).toBe(false);
  });
});
