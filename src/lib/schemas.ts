import { z } from 'zod';

export const APP_NAME = 'ironlog-training-tracker' as const;
export const CURRENT_SCHEMA_VERSION = '1.0.0' as const;
export const MAX_JSON_DEPTH = 32;
export const MAX_REPS_MULTIPLIER = 200;

const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const ISO_DATETIME_REGEX =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,9})?(Z|[+-]\d{2}:\d{2})$/;

function isValidIsoDatetime(val: string): boolean {
  return ISO_DATETIME_REGEX.test(val) && !Number.isNaN(Date.parse(val));
}

function hasBoundedRepsMultiplier(val: string): boolean {
  const match = val.trim().match(/^(\d+)\s*[xX*]\s*\(/);
  if (!match) return true;
  const mult = parseInt(match[1], 10);
  return Number.isFinite(mult) && mult >= 1 && mult <= MAX_REPS_MULTIPLIER;
}

export function hasDangerousKeys(
  value: unknown,
  maxDepth = MAX_JSON_DEPTH
): boolean {
  const stack: Array<{ node: unknown; depth: number }> = [{ node: value, depth: 0 }];
  while (stack.length > 0) {
    const current = stack.pop();
    if (!current) continue;
    if (current.depth > maxDepth) {
      return true;
    }
    const { node, depth } = current;
    if (Array.isArray(node)) {
      for (let i = 0; i < node.length; i++) {
        const item = node[i];
        if (typeof item === 'object' && item !== null) {
          stack.push({ node: item, depth: depth + 1 });
        }
      }
    } else if (typeof node === 'object' && node !== null) {
      for (const [key, child] of Object.entries(node)) {
        if (DANGEROUS_KEYS.has(key)) {
          return true;
        }
        if (typeof child === 'object' && child !== null) {
          stack.push({ node: child, depth: depth + 1 });
        }
      }
    }
  }
  return false;
}

export const IsoDatetimeSchema = z
  .string()
  .min(1)
  .max(64)
  .refine(isValidIsoDatetime, {
    message: 'Expected a valid ISO-8601 datetime string.',
  });

export const MetricTypeSchema = z.enum([
  'Weight (lbs)',
  'Incline (%)',
  'Time (min)',
  'Resistance / Value',
]);

export const ExerciseCategorySchema = z.enum([
  'Warmup & Core',
  'Upper Body Pull',
  'Upper Body Push',
  'Shoulders & Stability',
  'Custom',
]);

export const ExerciseTemplateSchema = z.strictObject({
  id: z.string().min(1).max(128),
  name: z.string().min(1).max(200),
  category: ExerciseCategorySchema,
  defaultMetric: z.string().max(64),
  metricType: MetricTypeSchema,
  defaultReps: z
    .string()
    .max(128)
    .refine(hasBoundedRepsMultiplier, {
      message: 'Repetition multiplier must be between 1 and 200.',
    }),
  suggestedSets: z.number().int().min(1).max(100),
  pauseMinutes: z.number().finite().min(0).max(120),
  defaultComments: z.string().max(1000),
  order: z.number().int().min(0).max(100000).optional(),
});

export const WorkoutLogEntrySchema = z.strictObject({
  id: z.string().min(1).max(128),
  exerciseId: z.string().min(1).max(128),
  exerciseName: z.string().min(1).max(200),
  metricValue: z.string().max(64),
  repetitions: z.string().min(1).max(256),
  setsArray: z.array(z.number().int().min(0).max(10000)).max(200),
  suggestedSets: z.number().int().min(1).max(100).nullable(),
  pauseMinutes: z.number().finite().min(0).max(120),
  comments: z.string().max(1000),
  timestamp: IsoDatetimeSchema,
  dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export const BackupEnvelopeV1Schema = z.strictObject({
  appName: z.literal(APP_NAME),
  schemaVersion: z.literal(CURRENT_SCHEMA_VERSION),
  exportedAt: IsoDatetimeSchema,
  data: z.strictObject({
    exercises: z.array(ExerciseTemplateSchema).max(1000),
    logs: z.array(WorkoutLogEntrySchema).max(50000),
  }),
});

export const LegacyBackupV0Schema = z
  .strictObject({
    app: z.literal('IronLog Training Tracker').optional(),
    version: z.literal(1).optional(),
    exportedAt: IsoDatetimeSchema.optional(),
    exercises: z.array(ExerciseTemplateSchema).max(1000).optional(),
    logs: z.array(WorkoutLogEntrySchema).max(50000).optional(),
  })
  .refine((val) => Array.isArray(val.exercises) || Array.isArray(val.logs), {
    message: 'Legacy backup must contain exercises or logs arrays.',
  });

export type MetricType = z.infer<typeof MetricTypeSchema>;
export type ExerciseCategory = z.infer<typeof ExerciseCategorySchema>;
export type ExerciseTemplate = z.infer<typeof ExerciseTemplateSchema>;
export type WorkoutLogEntry = z.infer<typeof WorkoutLogEntrySchema>;
export type TrainingBackupEnvelope = z.infer<typeof BackupEnvelopeV1Schema>;
