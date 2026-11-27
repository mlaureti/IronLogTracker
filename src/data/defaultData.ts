import { ExerciseTemplate, WorkoutLogEntry } from '../types/training';

export const INITIAL_EXERCISES: ExerciseTemplate[] = [
  {
    id: 'ex-ramer-planche',
    name: 'Ramer en planche',
    category: 'Warmup & Core',
    defaultMetric: '6',
    metricType: 'Time (min)',
    defaultReps: '1',
    suggestedSets: 1,
    pauseMinutes: 1,
    defaultComments: '1-',
  },
  {
    id: 'ex-front-side-diag-warmup',
    name: 'Front, side and diagonal lift warmup',
    category: 'Warmup & Core',
    defaultMetric: '7.4',
    metricType: 'Weight (lbs)',
    defaultReps: '1x(10,10,10)',
    suggestedSets: 1,
    pauseMinutes: 1,
    defaultComments: '10 side by side, 10 diagonals, 10 fonts',
  },
  {
    id: 'ex-epaule-band-rouge',
    name: 'A genou, epaule avec band elastic rouge',
    category: 'Shoulders & Stability',
    defaultMetric: '',
    metricType: 'Resistance / Value',
    defaultReps: '5',
    suggestedSets: 1,
    pauseMinutes: 2,
    defaultComments: 'Elastic band shoulder warmup on knees',
  },
  {
    id: 'ex-pull-ups',
    name: 'Pull-ups',
    category: 'Upper Body Pull',
    defaultMetric: '165',
    metricType: 'Weight (lbs)',
    defaultReps: '7,6,6',
    suggestedSets: 3,
    pauseMinutes: 2.5,
    defaultComments: "deux derniers de la derniere serie... jusqu'au yeux seulement",
  },
  {
    id: 'ex-dip',
    name: 'Dip',
    category: 'Upper Body Push',
    defaultMetric: '165',
    metricType: 'Weight (lbs)',
    defaultReps: '14,14,14',
    suggestedSets: 3,
    pauseMinutes: 2.5,
    defaultComments: 'Douleur palm main gauche',
  },
  {
    id: 'ex-inverse-military-press',
    name: 'Inverse 1 arm military press',
    category: 'Shoulders & Stability',
    defaultMetric: '30',
    metricType: 'Weight (lbs)',
    defaultReps: '2,9,10,10',
    suggestedSets: 4,
    pauseMinutes: 2.5,
    defaultComments: 'Warm up with 7lbs + 3 30lbs',
  },
  {
    id: 'ex-pushup-bosu-renverse',
    name: 'Pushup bosu renverse',
    category: 'Upper Body Push',
    defaultMetric: '165',
    metricType: 'Weight (lbs)',
    defaultReps: '12,12,12',
    suggestedSets: 3,
    pauseMinutes: 2.5,
    defaultComments: '3- slow - ventre touche au bosu Pied sur boite',
  },
  {
    id: 'ex-dumbbell-pullover-suisse',
    name: 'Dumbell Pull Over sur ballon suisse',
    category: 'Upper Body Pull',
    defaultMetric: '40',
    metricType: 'Weight (lbs)',
    defaultReps: '8,8,8',
    suggestedSets: 3,
    pauseMinutes: 2.5,
    defaultComments: 'Tete non soutenu par le ballon suisse',
  },
  {
    id: 'ex-plate-russian-twist',
    name: 'Plate Russian Twist',
    category: 'Warmup & Core',
    defaultMetric: '40',
    metricType: 'Weight (lbs)',
    defaultReps: '18,18,18',
    suggestedSets: 3,
    pauseMinutes: 2,
    defaultComments: '',
  },
];

export const MAX_PARSED_SETS = 200;

export function parseRepetitionsToSets(repString: string): number[] {
  const trimmed = repString.trim();
  if (!trimmed) return [];

  // Handle compound pattern like "1x(10,10,10)" with bounded output
  const compoundMatch = trimmed.match(/^(\d+)\s*[xX*]\s*\(([\d,\s]+)\)$/);
  if (compoundMatch) {
    const rawMultiplier = parseInt(compoundMatch[1], 10) || 1;
    const multiplier = Math.min(Math.max(1, rawMultiplier), MAX_PARSED_SETS);
    const innerNums = compoundMatch[2]
      .split(',')
      .map((s) => parseInt(s.trim(), 10))
      .filter((n) => !isNaN(n) && n >= 0);
    const results: number[] = [];
    for (let i = 0; i < multiplier && results.length < MAX_PARSED_SETS; i++) {
      for (const num of innerNums) {
        if (results.length >= MAX_PARSED_SETS) break;
        results.push(num);
      }
    }
    return results;
  }

  // Standard comma-separated sets like "7,6,6" or "14,14,14" or single "1"
  if (/^[\d,\s]+$/.test(trimmed)) {
    return trimmed
      .split(',')
      .map((s) => parseInt(s.trim(), 10))
      .filter((n) => !isNaN(n) && n >= 0)
      .slice(0, MAX_PARSED_SETS);
  }

  // Fallback: extract any integers
  const matches = trimmed.match(/\d+/g);
  return matches ? matches.map((m) => parseInt(m, 10)).slice(0, MAX_PARSED_SETS) : [];
}

export function isSimpleSetFormat(repString: string): boolean {
  const trimmed = repString.trim();
  if (!trimmed) return true;
  return /^\d+(\s*,\s*\d+)*$/.test(trimmed);
}

// Baseline logs from the user's 11/25/2026 Google Sheet screenshot + an earlier session for progression comparison
export const INITIAL_LOGS: WorkoutLogEntry[] = [
  // Session 1: 2026-11-25 (Exact rows from screenshot)
  {
    id: 'log-20261125-1',
    exerciseId: 'ex-ramer-planche',
    exerciseName: 'Ramer en planche',
    metricValue: '6',
    repetitions: '1',
    setsArray: [1],
    suggestedSets: 1,
    pauseMinutes: 1,
    comments: '1-',
    timestamp: '2026-11-25T10:15:00.000Z',
    dateKey: '2026-11-25',
  },
  {
    id: 'log-20261125-2',
    exerciseId: 'ex-front-side-diag-warmup',
    exerciseName: 'Front, side and diagonal lift warmup',
    metricValue: '7.4',
    repetitions: '1x(10,10,10)',
    setsArray: [10, 10, 10],
    suggestedSets: 1,
    pauseMinutes: 1,
    comments: '10 side by side, 10 diagonals, 10 fonts',
    timestamp: '2026-11-25T10:18:00.000Z',
    dateKey: '2026-11-25',
  },
  {
    id: 'log-20261125-3',
    exerciseId: 'ex-epaule-band-rouge',
    exerciseName: 'A genou, epaule avec band elastic rouge',
    metricValue: '',
    repetitions: '5',
    setsArray: [5],
    suggestedSets: null,
    pauseMinutes: 2,
    comments: '',
    timestamp: '2026-11-25T10:21:00.000Z',
    dateKey: '2026-11-25',
  },
  {
    id: 'log-20261125-4',
    exerciseId: 'ex-pull-ups',
    exerciseName: 'Pull-ups',
    metricValue: '165',
    repetitions: '7,6,6',
    setsArray: [7, 6, 6],
    suggestedSets: 3,
    pauseMinutes: 2.5,
    comments: "deux derniers de la derniere serie... jusqu'au yeux seulement",
    timestamp: '2026-11-25T10:30:00.000Z',
    dateKey: '2026-11-25',
  },
  {
    id: 'log-20261125-5',
    exerciseId: 'ex-dip',
    exerciseName: 'Dip',
    metricValue: '165',
    repetitions: '14,14,14',
    setsArray: [14, 14, 14],
    suggestedSets: 3,
    pauseMinutes: 2.5,
    comments: 'Douleur palm main gauche',
    timestamp: '2026-11-25T10:40:00.000Z',
    dateKey: '2026-11-25',
  },
  {
    id: 'log-20261125-6',
    exerciseId: 'ex-inverse-military-press',
    exerciseName: 'Inverse 1 arm military press',
    metricValue: '30',
    repetitions: '2,9,10,10',
    setsArray: [2, 9, 10, 10],
    suggestedSets: 4,
    pauseMinutes: 2.5,
    comments: 'Warm up with 7lbs + 3 30lbs',
    timestamp: '2026-11-25T10:50:00.000Z',
    dateKey: '2026-11-25',
  },
  {
    id: 'log-20261125-7',
    exerciseId: 'ex-pushup-bosu-renverse',
    exerciseName: 'Pushup bosu renverse',
    metricValue: '165',
    repetitions: '12,12,12',
    setsArray: [12, 12, 12],
    suggestedSets: 3,
    pauseMinutes: 2.5,
    comments: '3- slow - ventre touche au bosu Pied sur boite',
    timestamp: '2026-11-25T11:00:00.000Z',
    dateKey: '2026-11-25',
  },
  {
    id: 'log-20261125-8',
    exerciseId: 'ex-dumbbell-pullover-suisse',
    exerciseName: 'Dumbell Pull Over sur ballon suisse',
    metricValue: '40',
    repetitions: '8,8,8',
    setsArray: [8, 8, 8],
    suggestedSets: 3,
    pauseMinutes: 2.5,
    comments: 'Tete non soutenu par le ballon suisse',
    timestamp: '2026-11-25T11:10:00.000Z',
    dateKey: '2026-11-25',
  },
  {
    id: 'log-20261125-9',
    exerciseId: 'ex-plate-russian-twist',
    exerciseName: 'Plate Russian Twist',
    metricValue: '40',
    repetitions: '18,18,18',
    setsArray: [18, 18, 18],
    suggestedSets: 3,
    pauseMinutes: 2,
    comments: '',
    timestamp: '2026-11-25T11:18:00.000Z',
    dateKey: '2026-11-25',
  },
  // Earlier session (2026-11-22) so progression history shows real comparison across dates
  {
    id: 'log-20261122-1',
    exerciseId: 'ex-pull-ups',
    exerciseName: 'Pull-ups',
    metricValue: '165',
    repetitions: '6,6,5',
    setsArray: [6, 6, 5],
    suggestedSets: 3,
    pauseMinutes: 2.5,
    comments: 'Full range of motion',
    timestamp: '2026-11-22T10:25:00.000Z',
    dateKey: '2026-11-22',
  },
  {
    id: 'log-20261122-2',
    exerciseId: 'ex-dip',
    exerciseName: 'Dip',
    metricValue: '165',
    repetitions: '13,13,12',
    setsArray: [13, 13, 12],
    suggestedSets: 3,
    pauseMinutes: 2.5,
    comments: 'Bonne stabilite',
    timestamp: '2026-11-22T10:35:00.000Z',
    dateKey: '2026-11-22',
  },
  {
    id: 'log-20261122-3',
    exerciseId: 'ex-inverse-military-press',
    exerciseName: 'Inverse 1 arm military press',
    metricValue: '27.5',
    repetitions: '10,10,9',
    setsArray: [10, 10, 9],
    suggestedSets: 3,
    pauseMinutes: 2.5,
    comments: 'Ready to move up to 30lbs next session',
    timestamp: '2026-11-22T10:45:00.000Z',
    dateKey: '2026-11-22',
  },
  {
    id: 'log-20261122-4',
    exerciseId: 'ex-plate-russian-twist',
    exerciseName: 'Plate Russian Twist',
    metricValue: '35',
    repetitions: '16,16,16',
    setsArray: [16, 16, 16],
    suggestedSets: 3,
    pauseMinutes: 2,
    comments: 'Controlled rotation',
    timestamp: '2026-11-22T11:05:00.000Z',
    dateKey: '2026-11-22',
  },
];
