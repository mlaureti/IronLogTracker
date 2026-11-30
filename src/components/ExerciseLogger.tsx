import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  MoreHorizontal,
  Plus,
  Minus,
  Check,
  Undo2,
  Play,
  Pause,
  Square,
  RotateCcw,
  Volume2,
  ListChecks,
  History,
  Trash2,
} from 'lucide-react';
import { ExerciseTemplate, WorkoutLogEntry } from '../types/training';
import { parseRepetitionsToSets } from '../data/defaultData';
import { playTimerChime, unlockTimerAudio } from '../utils/sound';

type AppTab = 'logger' | 'history' | 'library' | 'backup';

interface ExerciseLoggerProps {
  exercises: ExerciseTemplate[];
  logs: WorkoutLogEntry[];
  selectedExerciseId: string;
  onSelectExercise: (id: string) => void;
  onLogExercise: (
    entry: Omit<WorkoutLogEntry, 'id' | 'timestamp' | 'dateKey'>,
    autoStartTimer: boolean
  ) => void;
  onUpdateLog: (updated: WorkoutLogEntry) => void;
  onDeleteLog: (id: string) => void;
  timerRemainingSeconds: number;
  timerTotalSeconds: number;
  timerRunning: boolean;
  timerFinished: boolean;
  timerExerciseName: string;
  onStartTimer: (pauseMinutes: number, exerciseName: string) => void;
  onToggleTimerPause: () => void;
  onAdjustTimerSeconds: (
    delta: number,
    fallbackMinutes?: number,
    exerciseName?: string
  ) => void;
  onResetTimer: (fallbackMinutes?: number, exerciseName?: string) => void;
  onStopTimer: () => void;
  onNavigateTab: (tab: AppTab) => void;
}

function formatSeconds(secs: number): string {
  const safe = Math.max(0, Math.round(secs));
  const mins = Math.floor(safe / 60);
  const rem = safe % 60;
  return `${mins}:${String(rem).padStart(2, '0')}`;
}

function formatDelta(diff: number): string {
  if (diff > 0) return `+${diff}`;
  if (diff < 0) return `${diff}`;
  return '=';
}

function formatMetricDisplay(value: string, metricType: ExerciseTemplate['metricType']): string {
  const trimmed = value.trim();
  if (!trimmed) return 'Bodyweight';
  if (metricType === 'Weight (lbs)') return `${trimmed} lbs`;
  if (metricType === 'Incline (%)') return `${trimmed}% incline`;
  if (metricType === 'Time (min)') return `${trimmed} min`;
  return trimmed;
}

export const ExerciseLogger: React.FC<ExerciseLoggerProps> = ({
  exercises,
  logs,
  selectedExerciseId,
  onSelectExercise,
  onLogExercise,
  onUpdateLog,
  onDeleteLog,
  timerRemainingSeconds,
  timerTotalSeconds,
  timerRunning,
  timerFinished,
  onStartTimer,
  onToggleTimerPause,
  onAdjustTimerSeconds,
  onResetTimer,
  onStopTimer,
  onNavigateTab,
}) => {
  const selectedIndex = useMemo(() => {
    const idx = exercises.findIndex((e) => e.id === selectedExerciseId);
    return idx >= 0 ? idx : 0;
  }, [exercises, selectedExerciseId]);

  const selectedExercise = exercises[selectedIndex] ?? exercises[0];
  const todayKey = new Date().toISOString().slice(0, 10);

  const todaysLogs = useMemo(
    () => logs.filter((l) => l.dateKey === todayKey),
    [logs, todayKey]
  );

  const loggedTodayIds = useMemo(
    () => new Set(todaysLogs.map((l) => l.exerciseId)),
    [todaysLogs]
  );

  const todaysLogForExercise = useMemo(() => {
    if (!selectedExercise) return null;
    return todaysLogs.find((l) => l.exerciseId === selectedExercise.id) ?? null;
  }, [todaysLogs, selectedExercise]);

  const previousLogForExercise = useMemo(() => {
    if (!selectedExercise) return null;
    return (
      logs.find(
        (l) => l.exerciseId === selectedExercise.id && l.dateKey !== todayKey
      ) ?? null
    );
  }, [logs, selectedExercise, todayKey]);

  const [pickerOpen, setPickerOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [editingWeight, setEditingWeight] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);

  const [metricDraft, setMetricDraft] = useState('');
  const [noteDraft, setNoteDraft] = useState('');
  const [customRepsDraft, setCustomRepsDraft] = useState('10');

  const menuRef = useRef<HTMLDivElement>(null);

  const baselineMetric = useMemo(() => {
    if (!selectedExercise) return '';
    if (todaysLogForExercise) return todaysLogForExercise.metricValue;
    if (previousLogForExercise) return previousLogForExercise.metricValue;
    return selectedExercise.defaultMetric;
  }, [selectedExercise, todaysLogForExercise, previousLogForExercise]);

  useEffect(() => {
    setMetricDraft(baselineMetric);
    setNoteDraft(todaysLogForExercise?.comments ?? '');
    setEditingWeight(false);
    setCustomOpen(false);
    setPickerOpen(false);
    setMenuOpen(false);
  }, [selectedExercise?.id, baselineMetric, todaysLogForExercise?.id]);

  useEffect(() => {
    if (!menuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('mousedown', handleClickOutside);
    };
  }, [menuOpen]);

  if (!selectedExercise) {
    return (
      <div className="max-w-lg mx-auto rounded-2xl bg-white dark:bg-[#131B2E] border border-slate-200 dark:border-slate-800 p-6 text-center space-y-3">
        <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
          No exercises in your library yet.
        </p>
        <button
          type="button"
          onClick={() => onNavigateTab('library')}
          className="min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
        >
          Add Exercises
        </button>
      </div>
    );
  }

  const lastSets = useMemo(() => {
    const raw = previousLogForExercise
      ? previousLogForExercise.setsArray
      : parseRepetitionsToSets(selectedExercise.defaultReps);
    return raw.length > 0 ? raw : [10];
  }, [previousLogForExercise, selectedExercise.defaultReps]);

  const todaySets = todaysLogForExercise ? todaysLogForExercise.setsArray : [];
  const pauseMinutes =
    todaysLogForExercise?.pauseMinutes ??
    previousLogForExercise?.pauseMinutes ??
    selectedExercise.pauseMinutes;
  const suggestedSets = selectedExercise.suggestedSets || lastSets.length;
  const lastCue =
    previousLogForExercise?.comments || selectedExercise.defaultComments || '';

  const nextSetIndex = todaySets.length;
  const nextSetNumber = nextSetIndex + 1;
  const targetRepsForNextSet = Math.max(
    1,
    lastSets[nextSetIndex] ?? lastSets[lastSets.length - 1] ?? 10
  );

  // 10 consecutive rep buttons arranged in 2 rows of 5
  const repChipStart = Math.max(1, targetRepsForNextSet - 4);
  const repChips = Array.from({ length: 10 }, (_, idx) => repChipStart + idx);

  const lastTotal = lastSets.reduce((sum, n) => sum + n, 0);
  const todayTotal = todaySets.reduce((sum, n) => sum + n, 0);
  const matchedLastTotal =
    todaySets.length === 0
      ? 0
      : todaySets.length >= lastSets.length
      ? lastTotal
      : todaySets.reduce((sum, _, idx) => sum + (lastSets[idx] ?? 0), 0);
  const matchedDelta = todaySets.length > 0 ? todayTotal - matchedLastTotal : 0;

  const defaultRestSeconds = Math.max(10, Math.round(pauseMinutes * 60));
  const hasActiveTimer = timerTotalSeconds > 0 || timerFinished;
  const displayTimerSeconds = hasActiveTimer
    ? timerRemainingSeconds
    : defaultRestSeconds;
  const timerProgressPct =
    timerTotalSeconds > 0
      ? Math.min(
          100,
          Math.max(0, (timerRemainingSeconds / timerTotalSeconds) * 100)
        )
      : 100;

  const handleCycleExercise = (delta: number) => {
    if (exercises.length <= 1) return;
    const nextIdx = (selectedIndex + delta + exercises.length) % exercises.length;
    onSelectExercise(exercises[nextIdx].id);
  };

  const handleLogSetReps = (reps: number) => {
    const cleanReps = Math.max(0, Math.round(reps));
    const nextSets = [...todaySets, cleanReps];
    const effectiveMetric = metricDraft.trim();
    const effectiveComments = noteDraft.trim();

    if (todaysLogForExercise) {
      onUpdateLog({
        ...todaysLogForExercise,
        metricValue: effectiveMetric,
        repetitions: nextSets.join(','),
        setsArray: nextSets,
        pauseMinutes,
        comments: effectiveComments,
      });
      if (pauseMinutes > 0) {
        onStartTimer(pauseMinutes, selectedExercise.name);
      }
    } else {
      onLogExercise(
        {
          exerciseId: selectedExercise.id,
          exerciseName: selectedExercise.name,
          metricValue: effectiveMetric,
          repetitions: String(cleanReps),
          setsArray: [cleanReps],
          suggestedSets: selectedExercise.suggestedSets ?? null,
          pauseMinutes,
          comments: effectiveComments,
        },
        pauseMinutes > 0
      );
    }

    setCustomOpen(false);
  };

  const handleUndoLastSet = () => {
    if (!todaysLogForExercise) return;
    if (todaySets.length <= 1) {
      onDeleteLog(todaysLogForExercise.id);
      return;
    }
    const nextSets = todaySets.slice(0, -1);
    onUpdateLog({
      ...todaysLogForExercise,
      repetitions: nextSets.join(','),
      setsArray: nextSets,
    });
  };

  const handleClearTodaySets = () => {
    if (!todaysLogForExercise) return;
    onDeleteLog(todaysLogForExercise.id);
    setMenuOpen(false);
  };

  const handleSaveWeight = () => {
    setEditingWeight(false);
    if (todaysLogForExercise) {
      onUpdateLog({
        ...todaysLogForExercise,
        metricValue: metricDraft.trim(),
      });
    }
  };

  const handleSaveNote = (value: string) => {
    setNoteDraft(value);
    if (todaysLogForExercise) {
      onUpdateLog({
        ...todaysLogForExercise,
        comments: value.trim(),
      });
    }
  };

  const adjustMetricDraft = (delta: number) => {
    const current = parseFloat(metricDraft) || 0;
    const next = Math.max(0, Number((current + delta).toFixed(1)));
    setMetricDraft(String(next));
  };

  const deltaBadgeStyle =
    todaySets.length === 0
      ? 'border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
      : matchedDelta > 0
      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
      : matchedDelta < 0
      ? 'border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-400'
      : 'border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200';

  return (
    <div className="max-w-lg mx-auto space-y-3">
      <section
        aria-label="Log Exercise"
        className="rounded-2xl bg-white dark:bg-[#131B2E] border border-slate-200 dark:border-slate-800/90 p-4 sm:p-5 shadow-sm space-y-4"
      >
        {/* Top Row: Exercise Switcher + Menu */}
        <div className="space-y-2 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 flex-1 min-w-0">
              <button
                type="button"
                onClick={() => handleCycleExercise(-1)}
                className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer shrink-0"
                aria-label="Previous exercise"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setPickerOpen((prev) => !prev)}
                aria-expanded={pickerOpen}
                className="min-h-[44px] px-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/80 flex items-center gap-1 flex-1 min-w-0 text-left transition cursor-pointer"
              >
                <h1 className="font-display text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white truncate">
                  {selectedExercise.name}
                </h1>
                <ChevronDown
                  className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                    pickerOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <button
                type="button"
                onClick={() => handleCycleExercise(1)}
                className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer shrink-0"
                aria-label="Next exercise"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="relative shrink-0" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-expanded={menuOpen}
                aria-label="Exercise options"
                className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-12 z-30 w-52 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131B2E] shadow-xl p-1.5 space-y-1 text-xs"
                >
                  {todaySets.length > 0 && (
                    <>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          handleUndoLastSet();
                          setMenuOpen(false);
                        }}
                        className="w-full min-h-[40px] px-3 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 text-slate-700 dark:text-slate-200 cursor-pointer"
                      >
                        <Undo2 className="w-3.5 h-3.5" />
                        <span>Undo last set</span>
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleClearTodaySets}
                        className="w-full min-h-[40px] px-3 rounded-lg hover:bg-rose-500/10 flex items-center gap-2 text-rose-600 dark:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Clear today&apos;s sets</span>
                      </button>
                      <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                    </>
                  )}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onNavigateTab('library');
                    }}
                    className="w-full min-h-[40px] px-3 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-semibold cursor-pointer"
                  >
                    <ListChecks className="w-3.5 h-3.5" />
                    <span>Manage Exercises</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onNavigateTab('history');
                    }}
                    className="w-full min-h-[40px] px-3 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    <History className="w-3.5 h-3.5" />
                    <span>View History</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Quiet Target Description Line + Compact Note Trigger */}
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2">
              {editingWeight ? (
                <div className="inline-flex items-center gap-1.5 py-0.5">
                  <button
                    type="button"
                    onClick={() => adjustMetricDraft(-2.5)}
                    className="min-h-[36px] min-w-[36px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 flex items-center justify-center text-slate-700 dark:text-slate-200 cursor-pointer"
                    aria-label="Decrease weight or metric"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <input
                    type="text"
                    inputMode="decimal"
                    maxLength={64}
                    value={metricDraft}
                    onChange={(e) => setMetricDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSaveWeight();
                    }}
                    aria-label="Weight or metric value"
                    className="w-20 min-h-[36px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 text-center font-mono text-xs font-bold text-slate-900 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => adjustMetricDraft(2.5)}
                    className="min-h-[36px] min-w-[36px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 flex items-center justify-center text-slate-700 dark:text-slate-200 cursor-pointer"
                    aria-label="Increase weight or metric"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveWeight}
                    className="min-h-[36px] px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setEditingWeight(true)}
                  className="font-semibold text-slate-900 dark:text-white underline decoration-dotted underline-offset-4 hover:text-emerald-600 dark:hover:text-emerald-400 cursor-pointer"
                  title="Tap to adjust weight or metric"
                >
                  {formatMetricDisplay(metricDraft, selectedExercise.metricType)}
                </button>
              )}
              <span aria-hidden="true">|</span>
              <span>Target {suggestedSets} {suggestedSets === 1 ? 'set' : 'sets'}</span>
              <span aria-hidden="true">|</span>
              <span>{pauseMinutes}m rest</span>
            </div>

            <button
              type="button"
              onClick={() => setNoteOpen((prev) => !prev)}
              aria-expanded={noteOpen}
              className={`min-h-[36px] px-2.5 rounded-lg border text-xs font-medium transition cursor-pointer whitespace-nowrap shrink-0 ${
                noteOpen || noteDraft.trim()
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {noteOpen ? 'Note -' : '+ Note'}
            </button>
          </div>

          {/* Expandable Routine Quick-Picker */}
          {pickerOpen && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 p-2 space-y-1 max-h-60 overflow-y-auto">
              {exercises.map((ex) => {
                const isSelected = ex.id === selectedExercise.id;
                const isDone = loggedTodayIds.has(ex.id);
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => {
                      onSelectExercise(ex.id);
                      setPickerOpen(false);
                    }}
                    className={`w-full min-h-[44px] px-3 py-2 rounded-lg text-left flex items-center justify-between gap-2 text-xs transition cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold'
                        : 'hover:bg-slate-200/60 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      {isDone ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      ) : (
                        <span className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span className="truncate">{ex.name}</span>
                    </span>
                    <span className="font-mono text-slate-500 dark:text-slate-400 shrink-0">
                      {ex.suggestedSets}s / {ex.pauseMinutes}m
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Collapsible Note Panel */}
          {noteOpen && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 p-3 space-y-2 text-xs">
              {lastCue && (
                <p className="text-slate-600 dark:text-slate-300">
                  <strong className="text-slate-900 dark:text-white">Last cue:</strong> &ldquo;{lastCue}&rdquo;
                </p>
              )}
              <input
                type="text"
                maxLength={1000}
                value={noteDraft}
                onChange={(e) => handleSaveNote(e.target.value)}
                placeholder="Add today's form note (optional)..."
                aria-label="Today's training note"
                className="w-full min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          )}
        </div>

        {/* Aligned Last vs Today Pill Box */}
        <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-3 space-y-2.5 text-xs">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2 min-w-0">
              <span className="w-11 pt-1 text-slate-500 dark:text-slate-400 shrink-0 font-medium">
                Last
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {lastSets.map((val, idx) => (
                  <span
                    key={idx}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900 font-mono text-slate-600 dark:text-slate-300 tabular-nums"
                  >
                    S{idx + 1}: {val}
                  </span>
                ))}
              </div>
            </div>

            <div
              className="shrink-0 pt-1 font-mono tabular-nums text-slate-500 dark:text-slate-400"
              title={previousLogForExercise ? `Last logged on ${previousLogForExercise.dateKey}` : 'Target total reps'}
            >
              Last:{' '}
              <strong className="text-slate-900 dark:text-white">{lastTotal}</strong>
            </div>
          </div>

          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2 min-w-0">
              <span className="w-11 pt-1 font-semibold text-slate-900 dark:text-white shrink-0">
                Today
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {todaySets.map((val, idx) => {
                  const prev = lastSets[idx];
                  const diff = prev !== undefined ? val - prev : null;
                  return (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-lg border border-emerald-500/40 bg-emerald-500/10 font-mono font-semibold text-slate-900 dark:text-white tabular-nums"
                    >
                      S{idx + 1}: {val}
                      {diff !== null && (
                        <span
                          className={`ml-1 ${
                            diff > 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : diff < 0
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          ({formatDelta(diff)})
                        </span>
                      )}
                    </span>
                  );
                })}
                <span className="px-2.5 py-1 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 text-slate-400 dark:text-slate-500 font-mono tabular-nums">
                  S{nextSetNumber}: _
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
              <div className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                Today:{' '}
                <strong className="text-slate-900 dark:text-white">{todayTotal}</strong>
              </div>

              {todaySets.length > 0 && (
                <>
                  <span
                    className={`px-1.5 py-0.5 rounded-md border font-mono font-semibold tabular-nums ${deltaBadgeStyle}`}
                    title="Difference vs matched sets from last session"
                  >
                    {formatDelta(matchedDelta)}
                  </span>
                  <button
                    type="button"
                    onClick={handleUndoLastSet}
                    className="min-h-[36px] min-w-[36px] rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0 cursor-pointer"
                    title="Undo last logged set"
                    aria-label="Undo last logged set"
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* 10 Rep Buttons in 2 Rows of 5 */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              Tap reps for Set {nextSetNumber}{' '}
              <span className="font-normal text-slate-500 dark:text-slate-400">
                (auto-starts {pauseMinutes}m rest)
              </span>
            </span>
            <button
              type="button"
              onClick={() => {
                setCustomRepsDraft(String(targetRepsForNextSet));
                setCustomOpen((prev) => !prev);
              }}
              aria-expanded={customOpen}
              className="min-h-[36px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
            >
              {customOpen ? 'Close' : 'Other'}
            </button>
          </div>

          <div
            role="group"
            aria-label={`Rep count choices for Set ${nextSetNumber}`}
            className="grid grid-cols-5 gap-1.5 sm:gap-2"
          >
            {repChips.map((reps) => {
              const isTarget = reps === targetRepsForNextSet;
              return (
                <button
                  key={reps}
                  type="button"
                  onClick={() => handleLogSetReps(reps)}
                  className={`min-h-[48px] rounded-xl border font-mono text-base font-bold tabular-nums active:scale-95 transition cursor-pointer ${
                    isTarget
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 ring-1 ring-emerald-500/30 hover:bg-emerald-500/25'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {reps}
                </button>
              );
            })}
          </div>

          {customOpen && (
            <div className="flex items-center gap-2 pt-1">
              <input
                type="number"
                min="0"
                inputMode="numeric"
                value={customRepsDraft}
                onChange={(e) => setCustomRepsDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    const n = parseInt(customRepsDraft, 10);
                    if (!isNaN(n) && n >= 0) handleLogSetReps(n);
                  }
                }}
                aria-label="Custom rep count"
                className="w-24 min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-center font-mono text-base font-bold text-slate-900 dark:text-white"
              />
              <button
                type="button"
                onClick={() => {
                  const n = parseInt(customRepsDraft, 10);
                  if (!isNaN(n) && n >= 0) handleLogSetReps(n);
                }}
                className="flex-1 min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
              >
                Log Set {nextSetNumber}
              </button>
            </div>
          )}
        </div>

        {/* Inline Rest Timer Card */}
        <div
          className={`rounded-xl border p-3.5 space-y-2.5 transition-colors ${
            timerFinished
              ? 'border-amber-400 bg-amber-500/15'
              : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div
                className={`text-xs font-medium ${
                  timerFinished
                    ? 'text-amber-800 dark:text-amber-300 font-semibold'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {timerFinished
                  ? 'Rest Complete - Ready for next set!'
                  : `Rest Timer (${
                      timerTotalSeconds > 0
                        ? (timerTotalSeconds / 60).toFixed(1).replace(/\.0$/, '')
                        : pauseMinutes
                    }m)`}
              </div>
              <div className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                {formatSeconds(displayTimerSeconds)}
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {timerFinished ? (
                <>
                  <button
                    type="button"
                    onClick={() => onResetTimer(pauseMinutes, selectedExercise.name)}
                    className="min-h-[44px] px-3.5 rounded-xl bg-slate-950 text-white text-xs font-semibold flex items-center gap-1.5 hover:bg-slate-800 transition cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Restart</span>
                  </button>
                  <button
                    type="button"
                    onClick={onStopTimer}
                    className="min-h-[44px] px-3.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition cursor-pointer"
                  >
                    <Square className="w-3.5 h-3.5" />
                    <span>Stop Alarm</span>
                  </button>
                </>
              ) : (
                <>
                  {timerRunning ? (
                    <button
                      type="button"
                      onClick={onToggleTimerPause}
                      className="min-h-[44px] px-3.5 rounded-xl border border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Pause className="w-3.5 h-3.5" />
                      <span>Pause</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        if (hasActiveTimer && timerRemainingSeconds > 0) {
                          unlockTimerAudio();
                          onToggleTimerPause();
                        } else {
                          onStartTimer(pauseMinutes, selectedExercise.name);
                        }
                      }}
                      className="min-h-[44px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>Start</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onResetTimer(pauseMinutes, selectedExercise.name)}
                    aria-label="Reset timer"
                    title="Reset Timer"
                    className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={onStopTimer}
                    aria-label="Stop timer"
                    title="Stop Timer"
                    className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition cursor-pointer"
                  >
                    <Square className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                timerFinished ? 'bg-amber-500' : 'bg-emerald-500'
              }`}
              style={{ width: `${timerFinished ? 100 : timerProgressPct}%` }}
            />
          </div>

          {/* Quick Adjustments, Presets & Test Beep */}
          <div className="pt-1.5 border-t border-slate-200/70 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-1.5 text-xs">
            <div className="flex flex-wrap items-center gap-1">
              {!timerFinished && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      onAdjustTimerSeconds(-15, pauseMinutes, selectedExercise.name)
                    }
                    className="min-h-[40px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/90 font-mono text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                    title="Subtract 15 seconds"
                  >
                    -15s
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onAdjustTimerSeconds(15, pauseMinutes, selectedExercise.name)
                    }
                    className="min-h-[40px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/90 font-mono text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                    title="Add 15 seconds"
                  >
                    +15s
                  </button>
                </>
              )}

              {[1, 1.5, 2, 2.5, 3].map((mins) => {
                const activeSecs =
                  timerTotalSeconds > 0 ? timerTotalSeconds : defaultRestSeconds;
                const isSelected = Math.abs(activeSecs - mins * 60) < 1;
                return (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => onStartTimer(mins, selectedExercise.name)}
                    className={`min-h-[40px] px-2.5 rounded-lg font-mono text-xs font-medium transition cursor-pointer ${
                      isSelected
                        ? 'bg-slate-900 text-white dark:bg-emerald-500 dark:text-slate-950 font-semibold'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                    }`}
                  >
                    {mins}m
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                unlockTimerAudio();
                playTimerChime();
              }}
              className="min-h-[40px] px-2.5 rounded-lg text-xs text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white flex items-center gap-1 cursor-pointer shrink-0"
              title="Test completion sound"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Test Beep</span>
            </button>
          </div>
        </div>
      </section>

      {/* Quiet Progress Footer */}
      <div className="flex items-center justify-between px-2 text-xs text-slate-500 dark:text-slate-400">
        <span>
          {loggedTodayIds.size} of {exercises.length} exercises logged today
        </span>
        <button
          type="button"
          onClick={() => onNavigateTab('library')}
          className="font-semibold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
        >
          Manage Exercises -&gt;
        </button>
      </div>
    </div>
  );
};
