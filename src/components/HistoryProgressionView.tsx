import React, { useState, useMemo } from 'react';
import {
  Calendar,
  TrendingUp,
  Trash2,
  ArrowUpRight,
  Search,
  Timer,
  Dumbbell,
} from 'lucide-react';
import { ExerciseTemplate, WorkoutLogEntry } from '../types/training';

interface HistoryProgressionViewProps {
  exercises: ExerciseTemplate[];
  logs: WorkoutLogEntry[];
  onDeleteLog: (id: string) => void;
  onLoadExerciseIntoLogger: (exerciseId: string) => void;
  onStartTimer: (pauseMinutes: number, exerciseName: string) => void;
}

export const HistoryProgressionView: React.FC<HistoryProgressionViewProps> = ({
  exercises,
  logs,
  onDeleteLog,
  onLoadExerciseIntoLogger,
  onStartTimer,
}) => {
  const [selectedDateFilter, setSelectedDateFilter] = useState<string>('ALL');
  const [selectedProgressionExId, setSelectedProgressionExId] = useState<string>(
    exercises.find((e) => e.id === 'ex-pull-ups')?.id || exercises[0]?.id || ''
  );
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Distinct training dates sorted newest first
  const distinctDates = useMemo(() => {
    const set = new Set<string>();
    logs.forEach((l) => set.add(l.dateKey));
    return Array.from(set).sort((a, b) => (a > b ? -1 : 1));
  }, [logs]);

  // Filtered logs for session history list
  const filteredLogs = useMemo(() => {
    return logs.filter((l) => {
      const matchesDate = selectedDateFilter === 'ALL' || l.dateKey === selectedDateFilter;
      const matchesQuery =
        !searchQuery.trim() ||
        l.exerciseName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        l.comments.toLowerCase().includes(searchQuery.toLowerCase()) ||
        l.repetitions.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesDate && matchesQuery;
    });
  }, [logs, selectedDateFilter, searchQuery]);

  // Group filtered logs by dateKey
  const groupedByDate = useMemo(() => {
    const groups: Record<string, WorkoutLogEntry[]> = {};
    filteredLogs.forEach((log) => {
      if (!groups[log.dateKey]) groups[log.dateKey] = [];
      groups[log.dateKey].push(log);
    });
    return Object.entries(groups).sort(([a], [b]) => (a > b ? -1 : 1));
  }, [filteredLogs]);

  // Progression series for the selected exercise (sorted oldest -> newest for chart)
  const progressionSeries = useMemo(() => {
    const exLogs = logs
      .filter((l) => l.exerciseId === selectedProgressionExId)
      .slice()
      .sort((a, b) => (a.timestamp > b.timestamp ? 1 : -1));

    return exLogs.map((l) => {
      const totalReps = l.setsArray.reduce((acc, v) => acc + v, 0);
      const maxSingleSet = l.setsArray.length > 0 ? Math.max(...l.setsArray) : 0;
      const numericMetric = parseFloat(l.metricValue) || 0;
      return {
        ...l,
        totalReps,
        maxSingleSet,
        numericMetric,
      };
    });
  }, [logs, selectedProgressionExId]);

  const selectedProgressionExercise = useMemo(
    () => exercises.find((e) => e.id === selectedProgressionExId),
    [exercises, selectedProgressionExId]
  );

  const maxTotalRepsInSeries = useMemo(() => {
    if (progressionSeries.length === 0) return 10;
    return Math.max(10, ...progressionSeries.map((p) => p.totalReps));
  }, [progressionSeries]);

  return (
    <div className="space-y-6">
      {/* Top KPI Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#131B2E] border border-slate-200 dark:border-slate-800 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Training Days</p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {distinctDates.length}
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#131B2E] border border-slate-200 dark:border-slate-800 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Logged Exercises</p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {logs.length}
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#131B2E] border border-slate-200 dark:border-slate-800 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Total Sets</p>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
            {logs.reduce((acc, l) => acc + l.setsArray.length, 0)}
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#131B2E] border border-slate-200 dark:border-slate-800 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Total Repetitions</p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {logs.reduce(
              (acc, l) => acc + l.setsArray.reduce((s, r) => s + r, 0),
              0
            )}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (5 cols on desktop): Exercise Progression Analytics */}
        <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#131B2E] border border-slate-200 dark:border-slate-800 p-4 sm:p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-emerald-500" />
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Progression by Exercise
              </h2>
            </div>
            {selectedProgressionExercise && (
              <button
                type="button"
                onClick={() => onLoadExerciseIntoLogger(selectedProgressionExercise.id)}
                className="min-h-[44px] px-3 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-semibold flex items-center gap-1 hover:bg-emerald-500/20 transition whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Log Now</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div>
            <label
              htmlFor="progression-exercise-select"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5"
            >
              Inspect Exercise Trend
            </label>
            <select
              id="progression-exercise-select"
              value={selectedProgressionExId}
              onChange={(e) => setSelectedProgressionExId(e.target.value)}
              className="w-full min-h-[44px] rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {exercises.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.name}
                </option>
              ))}
            </select>
          </div>

          {progressionSeries.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
              No logged history yet for this exercise.
            </div>
          ) : (
            <div className="space-y-4">
              {/* Visual Bar & Trend Chart */}
              <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 p-4">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-3">
                  <span>Total Reps &amp; Metric by Session</span>
                  <span className="font-mono tabular-nums">
                    {progressionSeries.length} {progressionSeries.length === 1 ? 'session' : 'sessions'}
                  </span>
                </div>

                <div className="flex items-end gap-3 h-40 pt-4 px-1 overflow-x-auto">
                  {progressionSeries.map((pt) => {
                    const heightPct = Math.max(
                      16,
                      Math.round((pt.totalReps / maxTotalRepsInSeries) * 100)
                    );
                    return (
                      <div
                        key={pt.id}
                        className="flex-1 min-w-[64px] flex flex-col items-center gap-1.5"
                      >
                        <div className="text-xs font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                          {pt.totalReps}r
                        </div>
                        <div className="w-full h-20 flex items-end justify-center">
                          <div
                            className="w-10 rounded-t-lg bg-emerald-500/85 hover:bg-emerald-400 transition-all"
                            style={{ height: `${heightPct}%` }}
                            title={`${pt.dateKey}: ${pt.repetitions} (${pt.totalReps} total reps)`}
                          />
                        </div>
                        <div className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                          {pt.dateKey.slice(5)}
                        </div>
                        <div className="text-xs font-mono text-emerald-600 dark:text-emerald-400 tabular-nums">
                          {pt.metricValue ? `${pt.metricValue}` : 'BW'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Chronological Table for Selected Exercise */}
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {progressionSeries
                  .slice()
                  .reverse()
                  .map((item) => (
                    <div key={item.id} className="py-2.5 flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums">
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {item.dateKey}
                          </span>
                          <span aria-hidden="true" className="text-slate-400">
                            |
                          </span>
                          <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                            Reps: {item.repetitions}
                          </span>
                          {item.metricValue && (
                            <>
                              <span aria-hidden="true" className="text-slate-400">
                                |
                              </span>
                              <span className="text-slate-700 dark:text-slate-300">
                                Val: {item.metricValue}
                              </span>
                            </>
                          )}
                        </div>
                        {item.comments && (
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {item.comments}
                          </p>
                        )}
                      </div>
                      <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                        {item.totalReps} reps
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column (7 cols on desktop): Full Training History by Date */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-2xl bg-white dark:bg-[#131B2E] border border-slate-200 dark:border-slate-800 p-4 sm:p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-emerald-500" />
                <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                  Training Log History
                </h2>
              </div>

              {/* Search Input */}
              <div className="relative flex-1 sm:max-w-xs">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter by exercise or comment..."
                  aria-label="Filter training logs"
                  className="w-full min-h-[44px] rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 pl-9 pr-3 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            {/* Horizontal Date Scroller (Functional filter buttons) */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setSelectedDateFilter('ALL')}
                className={`min-h-[44px] px-3.5 py-1.5 rounded-xl text-xs font-semibold transition whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedDateFilter === 'ALL'
                    ? 'bg-slate-900 text-white dark:bg-emerald-500 dark:text-slate-950'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                All Dates ({logs.length})
              </button>
              {distinctDates.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setSelectedDateFilter(d)}
                  className={`min-h-[44px] px-3.5 py-1.5 rounded-xl font-mono text-xs font-semibold transition whitespace-nowrap shrink-0 tabular-nums cursor-pointer ${
                    selectedDateFilter === d
                      ? 'bg-slate-900 text-white dark:bg-emerald-500 dark:text-slate-950'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>

            {groupedByDate.length === 0 ? (
              <div className="py-12 text-center space-y-2">
                <Dumbbell className="w-8 h-8 text-slate-400 mx-auto" />
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  No matching training entries found
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {groupedByDate.map(([dateKey, entries]) => (
                  <div key={dateKey} className="space-y-2.5">
                    <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
                      <span className="font-mono text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                        Session | {dateKey}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                        {entries.length} exercises |{' '}
                        {entries.reduce((acc, e) => acc + e.setsArray.length, 0)} sets
                      </span>
                    </div>

                    <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
                      {entries.map((entry) => {
                        const formattedTime = new Date(entry.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        });
                        return (
                          <div
                            key={entry.id}
                            className="py-3 flex flex-col gap-1.5 hover:bg-slate-50/50 dark:hover:bg-slate-900/30 rounded-xl px-2 transition"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <button
                                  type="button"
                                  onClick={() => onLoadExerciseIntoLogger(entry.exerciseId)}
                                  className="text-sm font-bold text-slate-900 dark:text-white hover:text-emerald-500 text-left truncate block cursor-pointer"
                                >
                                  {entry.exerciseName}
                                </button>
                                {/* Clean unboxed metadata with | separators */}
                                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                                  {entry.metricValue ? (
                                    <>
                                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                                        Val: {entry.metricValue}
                                      </span>
                                      <span aria-hidden="true">|</span>
                                    </>
                                  ) : null}
                                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                                    Reps: {entry.repetitions}
                                  </span>
                                  {entry.suggestedSets !== null && (
                                    <>
                                      <span aria-hidden="true">|</span>
                                      <span>Target: {entry.suggestedSets} sets</span>
                                    </>
                                  )}
                                  <span aria-hidden="true">|</span>
                                  <span>Pause: {entry.pauseMinutes}m</span>
                                  <span aria-hidden="true">|</span>
                                  <span>{formattedTime}</span>
                                </div>
                              </div>

                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onStartTimer(entry.pauseMinutes, entry.exerciseName)
                                  }
                                  aria-label={`Start ${entry.pauseMinutes} minute rest timer for ${entry.exerciseName}`}
                                  title={`Start ${entry.pauseMinutes}m rest timer`}
                                  className="min-h-[44px] min-w-[44px] rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-400 hover:text-emerald-500 transition cursor-pointer"
                                >
                                  <Timer className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeleteLog(entry.id)}
                                  aria-label={`Delete log entry for ${entry.exerciseName}`}
                                  title="Delete log entry"
                                  className="min-h-[44px] min-w-[44px] rounded-xl hover:bg-rose-500/10 flex items-center justify-center text-slate-400 hover:text-rose-500 transition cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>

                            {entry.comments && (
                              <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/70 rounded-lg px-3 py-1.5">
                                {entry.comments}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
