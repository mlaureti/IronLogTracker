import { useEffect, useState, useMemo, useCallback } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, ensureDatabaseReady } from '../lib/db';
import { importEnvelopeToDatabase } from '../lib/backup';
import { INITIAL_EXERCISES, INITIAL_LOGS } from '../data/defaultData';
import {
  ExerciseTemplate,
  ExerciseTemplateSchema,
  TrainingBackupEnvelope,
  WorkoutLogEntry,
  WorkoutLogEntrySchema,
} from '../lib/schemas';

export function useTrainingStore() {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let active = true;
    ensureDatabaseReady()
      .then(() => {
        if (active) setIsReady(true);
      })
      .catch(() => {
        if (active) setIsReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const rawExercises = useLiveQuery(() => db.exercises.toArray(), [], undefined);
  const rawLogs = useLiveQuery(() => db.logs.toArray(), [], undefined);

  const exercises = useMemo<ExerciseTemplate[]>(() => {
    if (!rawExercises) return [];
    return rawExercises
      .slice()
      .sort(
        (a, b) =>
          (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER)
      );
  }, [rawExercises]);

  const logs = useMemo<WorkoutLogEntry[]>(() => {
    if (!rawLogs) return [];
    return rawLogs
      .slice()
      .sort((a, b) =>
        a.timestamp > b.timestamp ? -1 : a.timestamp < b.timestamp ? 1 : 0
      );
  }, [rawLogs]);

  const addLog = useCallback(async (entry: WorkoutLogEntry) => {
    const validated = WorkoutLogEntrySchema.parse(entry);
    await db.logs.add(validated);
  }, []);

  const updateLog = useCallback(async (updated: WorkoutLogEntry) => {
    const validated = WorkoutLogEntrySchema.parse(updated);
    await db.logs.put(validated);
  }, []);

  const deleteLog = useCallback(async (id: string) => {
    await db.logs.delete(id);
  }, []);

  const saveExercise = useCallback(async (exercise: ExerciseTemplate) => {
    const validated = ExerciseTemplateSchema.parse(exercise);
    await db.transaction('rw', db.exercises, async () => {
      const existing = await db.exercises.get(validated.id);
      if (existing) {
        await db.exercises.put({
          ...validated,
          order: validated.order ?? existing.order,
        });
        return;
      }
      const all = await db.exercises.toArray();
      const maxOrder = all.reduce((max, e) => Math.max(max, e.order ?? 0), -1);
      await db.exercises.put({
        ...validated,
        order: validated.order ?? maxOrder + 1,
      });
    });
  }, []);

  const deleteExercise = useCallback(async (id: string) => {
    await db.exercises.delete(id);
  }, []);

  const importBackup = useCallback(
    async (envelope: TrainingBackupEnvelope, mode: 'merge' | 'replace') => {
      return importEnvelopeToDatabase(envelope, mode, db);
    },
    []
  );

  const resetToDefaults = useCallback(async () => {
    await db.transaction('rw', db.exercises, db.logs, async () => {
      await db.exercises.clear();
      await db.logs.clear();
      await db.exercises.bulkAdd(
        INITIAL_EXERCISES.map((ex, idx) => ({ ...ex, order: idx }))
      );
      await db.logs.bulkAdd(INITIAL_LOGS);
    });
  }, []);

  return {
    isReady: isReady && rawExercises !== undefined && rawLogs !== undefined,
    exercises,
    logs,
    addLog,
    updateLog,
    deleteLog,
    saveExercise,
    deleteExercise,
    importBackup,
    resetToDefaults,
  };
}
