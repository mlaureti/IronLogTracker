import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Plus, Edit3, Trash2, Check, X, ArrowUpRight } from 'lucide-react';
import { ExerciseTemplate, MetricType } from '../types/training';

interface ExerciseLibraryViewProps {
  exercises: ExerciseTemplate[];
  onSaveExercise: (exercise: ExerciseTemplate) => void;
  onDeleteExercise: (id: string) => void;
  onSelectForLogging: (id: string) => void;
}

const CATEGORIES: ExerciseTemplate['category'][] = [
  'Warmup & Core',
  'Upper Body Pull',
  'Upper Body Push',
  'Shoulders & Stability',
  'Custom',
];

const METRIC_TYPES: MetricType[] = [
  'Weight (lbs)',
  'Incline (%)',
  'Time (min)',
  'Resistance / Value',
];

export const ExerciseLibraryView: React.FC<ExerciseLibraryViewProps> = ({
  exercises,
  onSaveExercise,
  onDeleteExercise,
  onSelectForLogging,
}) => {
  const [editingEx, setEditingEx] = useState<ExerciseTemplate | null>(null);
  const [isCreating, setIsCreating] = useState<boolean>(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  const isModalOpen = editingEx !== null;

  useEffect(() => {
    if (!isModalOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      nameInputRef.current?.focus();
    }, 0);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setEditingEx(null);
        setIsCreating(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [isModalOpen]);

  const closeEditor = () => {
    setEditingEx(null);
    setIsCreating(false);
  };

  const startNewExercise = () => {
    setConfirmDeleteId(null);
    setIsCreating(true);
    setEditingEx({
      id: `ex-custom-${Date.now()}`,
      name: '',
      category: 'Custom',
      defaultMetric: '',
      metricType: 'Weight (lbs)',
      defaultReps: '10,10,10',
      suggestedSets: 3,
      pauseMinutes: 2,
      defaultComments: '',
    });
  };

  const startEditExercise = (ex: ExerciseTemplate) => {
    setConfirmDeleteId(null);
    setIsCreating(false);
    setEditingEx({ ...ex });
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEx || !editingEx.name.trim()) return;
    onSaveExercise({
      ...editingEx,
      name: editingEx.name.trim(),
      defaultMetric: editingEx.defaultMetric.trim(),
      defaultReps: editingEx.defaultReps.trim() || '10,10,10',
      suggestedSets: Math.min(100, Math.max(1, editingEx.suggestedSets || 1)),
      pauseMinutes: Math.min(120, Math.max(0, editingEx.pauseMinutes || 0)),
      defaultComments: editingEx.defaultComments.trim(),
    });
    closeEditor();
  };

  const editorModal =
    editingEx && typeof document !== 'undefined'
      ? createPortal(
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) closeEditor();
            }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm sm:p-4"
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="exercise-editor-title"
              className="w-full sm:max-w-xl max-h-[90dvh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-white dark:bg-[#131B2E] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
            >
              {/* Fixed Modal Header */}
              <div className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-slate-100 dark:border-slate-800">
                <h3
                  id="exercise-editor-title"
                  className="text-base font-bold text-slate-900 dark:text-white truncate"
                >
                  {isCreating ? 'Create New Exercise' : `Edit ${editingEx.name}`}
                </h3>
                <button
                  type="button"
                  onClick={closeEditor}
                  aria-label="Close exercise editor"
                  className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveForm} className="flex flex-col flex-1 min-h-0">
                {/* Scrollable Body */}
                <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="ex-name-input"
                        className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                      >
                        Exercise Name
                      </label>
                      <input
                        id="ex-name-input"
                        ref={nameInputRef}
                        type="text"
                        required
                        maxLength={200}
                        value={editingEx.name}
                        onChange={(e) => setEditingEx({ ...editingEx, name: e.target.value })}
                        placeholder="e.g. Pull-ups or Bench Press"
                        className="w-full min-h-[44px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-3.5 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="ex-category-select"
                        className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                      >
                        Category
                      </label>
                      <select
                        id="ex-category-select"
                        value={editingEx.category}
                        onChange={(e) =>
                          setEditingEx({
                            ...editingEx,
                            category: e.target.value as ExerciseTemplate['category'],
                          })
                        }
                        className="w-full min-h-[44px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      >
                        {CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="ex-metric-type-select"
                        className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                      >
                        Metric Unit Type
                      </label>
                      <select
                        id="ex-metric-type-select"
                        value={editingEx.metricType}
                        onChange={(e) =>
                          setEditingEx({
                            ...editingEx,
                            metricType: e.target.value as MetricType,
                          })
                        }
                        className="w-full min-h-[44px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      >
                        {METRIC_TYPES.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="ex-default-metric-input"
                        className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                      >
                        Default Weight / Incline / Time
                      </label>
                      <input
                        id="ex-default-metric-input"
                        type="text"
                        maxLength={64}
                        value={editingEx.defaultMetric}
                        onChange={(e) =>
                          setEditingEx({ ...editingEx, defaultMetric: e.target.value })
                        }
                        placeholder="e.g. 165 or 7.4"
                        className="w-full min-h-[44px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-3.5 font-mono text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="ex-default-reps-input"
                        className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                      >
                        Default Repetition Pattern
                      </label>
                      <input
                        id="ex-default-reps-input"
                        type="text"
                        maxLength={128}
                        value={editingEx.defaultReps}
                        onChange={(e) =>
                          setEditingEx({ ...editingEx, defaultReps: e.target.value })
                        }
                        placeholder="e.g. 14,14,14 or 1x(10,10,10)"
                        className="w-full min-h-[44px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-3.5 font-mono text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="ex-suggested-sets-input"
                        className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                      >
                        Suggested Sets
                      </label>
                      <input
                        id="ex-suggested-sets-input"
                        type="number"
                        min={1}
                        max={100}
                        value={editingEx.suggestedSets}
                        onChange={(e) =>
                          setEditingEx({
                            ...editingEx,
                            suggestedSets: parseInt(e.target.value, 10) || 1,
                          })
                        }
                        className="w-full min-h-[44px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-3.5 font-mono text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="ex-pause-minutes-input"
                        className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                      >
                        Default Pause Minutes
                      </label>
                      <input
                        id="ex-pause-minutes-input"
                        type="number"
                        step="0.5"
                        min={0}
                        max={120}
                        value={editingEx.pauseMinutes}
                        onChange={(e) => {
                          const parsed = parseFloat(e.target.value);
                          setEditingEx({
                            ...editingEx,
                            pauseMinutes: Number.isFinite(parsed) ? parsed : 0,
                          });
                        }}
                        className="w-full min-h-[44px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-3.5 font-mono text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="ex-default-comments-input"
                        className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                      >
                        Default Comment / Cue
                      </label>
                      <input
                        id="ex-default-comments-input"
                        type="text"
                        maxLength={1000}
                        value={editingEx.defaultComments}
                        onChange={(e) =>
                          setEditingEx({ ...editingEx, defaultComments: e.target.value })
                        }
                        placeholder="Optional form note or reminder"
                        className="w-full min-h-[44px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-3.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Fixed Modal Footer */}
                <div className="shrink-0 flex items-center justify-end gap-2 px-4 sm:px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50">
                  <button
                    type="button"
                    onClick={closeEditor}
                    className="min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="min-h-[44px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    <span>Save Exercise</span>
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-white dark:bg-[#131B2E] border border-slate-200 dark:border-slate-800 p-4 sm:p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              Exercise Library ({exercises.length})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Manage your exercises, default weights, target sets, and rest times.
            </p>
          </div>

          <button
            type="button"
            onClick={startNewExercise}
            className="min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Custom Exercise</span>
          </button>
        </div>

        {/* Exercise Library List */}
        <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800/80">
          {exercises.map((ex, idx) => (
            <div
              key={ex.id}
              className="py-3.5 flex flex-wrap sm:flex-nowrap items-start sm:items-center justify-between gap-3"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800/90 flex items-center justify-center font-mono text-xs font-bold text-slate-500 dark:text-slate-400 shrink-0 tabular-nums">
                  {String(idx + 1).padStart(2, '0')}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {ex.name}
                    </h3>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      | {ex.category}
                    </span>
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                    <span>
                      Default:{' '}
                      <strong className="text-slate-800 dark:text-slate-200">
                        {ex.defaultMetric || 'None'}
                      </strong>
                    </span>
                    <span aria-hidden="true">|</span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                      Reps: {ex.defaultReps}
                    </span>
                    <span aria-hidden="true">|</span>
                    <span>Sets: {ex.suggestedSets}</span>
                    <span aria-hidden="true">|</span>
                    <span>Pause: {ex.pauseMinutes}m</span>
                  </div>
                  {ex.defaultComments && (
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 italic">
                      &ldquo;{ex.defaultComments}&rdquo;
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5 ml-auto shrink-0">
                <button
                  type="button"
                  onClick={() => onSelectForLogging(ex.id)}
                  className="min-h-[44px] px-3 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 text-xs font-semibold flex items-center gap-1 transition whitespace-nowrap cursor-pointer"
                >
                  <span>Load in Logger</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => startEditExercise(ex)}
                  aria-label={`Edit ${ex.name}`}
                  title="Edit exercise defaults"
                  className="min-h-[44px] min-w-[44px] rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition cursor-pointer"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                {exercises.length > 1 &&
                  (confirmDeleteId === ex.id ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteExercise(ex.id);
                          setConfirmDeleteId(null);
                        }}
                        aria-label={`Confirm delete ${ex.name}`}
                        className="min-h-[44px] px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold transition cursor-pointer"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        aria-label={`Cancel delete ${ex.name}`}
                        className="min-h-[44px] px-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(ex.id)}
                      aria-label={`Delete ${ex.name}`}
                      title="Delete exercise"
                      className="min-h-[44px] min-w-[44px] rounded-xl hover:bg-rose-500/10 flex items-center justify-center text-slate-400 hover:text-rose-500 transition cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {editorModal}
    </div>
  );
};
