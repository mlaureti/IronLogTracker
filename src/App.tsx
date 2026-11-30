import React, { useState, useEffect, useCallback } from 'react';
import {
  Dumbbell,
  History,
  ListChecks,
  FileJson,
  Copy,
  Check,
  Sun,
  Moon,
} from 'lucide-react';
import {
  ExerciseTemplate,
  TrainingBackupEnvelope,
  WorkoutLogEntry,
} from './types/training';
import { useTrainingStore } from './hooks/useTrainingStore';
import { exportDatabaseToEnvelope } from './lib/backup';
import { ExerciseLogger } from './components/ExerciseLogger';
import { HistoryProgressionView } from './components/HistoryProgressionView';
import { ExerciseLibraryView } from './components/ExerciseLibraryView';
import { JsonBackupView } from './components/JsonBackupView';
import { RestTimerDock } from './components/RestTimerDock';
import { PWAInstallButton } from './components/PWAInstallButton';
import { PWAUpdatePrompt } from './components/PWAUpdatePrompt';
import { OfflineIndicator } from './components/OfflineIndicator';
import { startTimerAlarm, stopTimerAlarm, unlockTimerAudio } from './utils/sound';

type ActiveTab = 'logger' | 'history' | 'library' | 'backup';

const STORAGE_KEY_THEME = 'ironlog_theme_v1';

export default function App() {
  const {
    isReady,
    exercises,
    logs,
    addLog,
    updateLog,
    deleteLog,
    saveExercise,
    deleteExercise,
    importBackup,
    resetToDefaults,
  } = useTrainingStore();

  // Theme State (lightweight UI preference only)
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_THEME);
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      if (typeof window !== 'undefined' && window.matchMedia) {
        return window.matchMedia('(prefers-color-scheme: dark)').matches;
      }
      return true;
    } catch {
      return true;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_KEY_THEME, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage quota errors
    }
  }, [isDark]);

  const [activeTab, setActiveTab] = useState<ActiveTab>('logger');
  const [selectedExerciseId, setSelectedExerciseId] = useState<string>('ex-pull-ups');

  useEffect(() => {
    if (!isReady || exercises.length === 0) return;
    if (!exercises.some((e) => e.id === selectedExerciseId)) {
      setSelectedExerciseId(exercises[3]?.id || exercises[0].id);
    }
  }, [isReady, exercises, selectedExerciseId]);

  // Built-in Rest Countdown Timer State
  const [timerTotalSeconds, setTimerTotalSeconds] = useState<number>(0);
  const [timerRemainingSeconds, setTimerRemainingSeconds] = useState<number>(0);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);
  const [timerFinished, setTimerFinished] = useState<boolean>(false);
  const [timerExerciseName, setTimerExerciseName] = useState<string>('');

  // Toast feedback state
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [quickCopied, setQuickCopied] = useState<boolean>(false);

  const triggerToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3000);
  }, []);

  // Countdown interval
  useEffect(() => {
    if (!timerRunning) return;
    const interval = setInterval(() => {
      setTimerRemainingSeconds((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          setTimerFinished(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [timerRunning]);

  useEffect(() => {
    if (!timerFinished) {
      stopTimerAlarm();
      return;
    }
    startTimerAlarm();
    return () => {
      stopTimerAlarm();
    };
  }, [timerFinished]);

  const handleStartTimer = useCallback((pauseMinutes: number, exerciseName: string) => {
    unlockTimerAudio();
    stopTimerAlarm();
    const secs = Math.max(10, Math.round(pauseMinutes * 60));
    setTimerTotalSeconds(secs);
    setTimerRemainingSeconds(secs);
    setTimerExerciseName(exerciseName);
    setTimerFinished(false);
    setTimerRunning(true);
  }, []);

  const handleStopTimer = useCallback(() => {
    stopTimerAlarm();
    setTimerRunning(false);
    setTimerFinished(false);
    setTimerTotalSeconds(0);
    setTimerRemainingSeconds(0);
  }, []);

  const handleAdjustTimerSeconds = useCallback(
    (delta: number, fallbackMinutes?: number, exerciseName?: string) => {
      unlockTimerAudio();
      stopTimerAlarm();
      setTimerFinished(false);
      if (timerTotalSeconds === 0) {
        const secs = Math.max(
          10,
          Math.round((fallbackMinutes ?? 2.5) * 60) + delta
        );
        setTimerTotalSeconds(secs);
        setTimerRemainingSeconds(secs);
        setTimerExerciseName(exerciseName || 'Rest Interval');
        return;
      }
      const nextRem = Math.max(5, timerRemainingSeconds + delta);
      setTimerRemainingSeconds(nextRem);
      setTimerTotalSeconds((prev) => Math.max(prev, nextRem));
    },
    [timerTotalSeconds, timerRemainingSeconds]
  );

  const handleResetTimer = useCallback(
    (fallbackMinutes?: number, exerciseName?: string) => {
      unlockTimerAudio();
      stopTimerAlarm();
      const secs =
        timerTotalSeconds > 0
          ? timerTotalSeconds
          : Math.max(10, Math.round((fallbackMinutes ?? 2.5) * 60));
      setTimerFinished(false);
      setTimerTotalSeconds(secs);
      setTimerRemainingSeconds(secs);
      if (exerciseName && !timerExerciseName) {
        setTimerExerciseName(exerciseName);
      }
      setTimerRunning(true);
    },
    [timerTotalSeconds, timerExerciseName]
  );

  const handleLogExercise = (
    entry: Omit<WorkoutLogEntry, 'id' | 'timestamp' | 'dateKey'>,
    autoStartTimer: boolean
  ) => {
    const now = new Date();
    const newLog: WorkoutLogEntry = {
      ...entry,
      id: `log-${now.getTime()}`,
      timestamp: now.toISOString(),
      dateKey: now.toISOString().slice(0, 10),
    };

    void addLog(newLog);
    triggerToast(`Logged ${entry.exerciseName} (${entry.repetitions})`);

    if (autoStartTimer && entry.pauseMinutes > 0) {
      handleStartTimer(entry.pauseMinutes, entry.exerciseName);
    }
  };

  const handleUpdateLog = (updated: WorkoutLogEntry) => {
    void updateLog(updated);
    triggerToast(`Updated ${updated.exerciseName}`);
  };

  const handleDeleteLog = (id: string) => {
    void deleteLog(id);
    triggerToast('Deleted workout log entry');
  };

  const handleSaveExercise = (exercise: ExerciseTemplate) => {
    void saveExercise(exercise);
    setSelectedExerciseId(exercise.id);
    triggerToast(`Saved exercise "${exercise.name}"`);
  };

  const handleDeleteExercise = (id: string) => {
    void deleteExercise(id);
    if (selectedExerciseId === id) {
      const next = exercises.find((e) => e.id !== id);
      if (next) setSelectedExerciseId(next.id);
    }
    triggerToast('Removed exercise from library');
  };

  const handleQuickCopyJsonBackup = async () => {
    const payload = await exportDatabaseToEnvelope();
    const jsonString = JSON.stringify(payload, null, 2);

    try {
      await navigator.clipboard.writeText(jsonString);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = jsonString;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setQuickCopied(true);
    triggerToast(
      `Copied ${payload.data.logs.length} logs & ${payload.data.exercises.length} exercises as JSON to clipboard`
    );
    setTimeout(() => setQuickCopied(false), 2500);
  };

  const handleImportBackup = async (
    envelope: TrainingBackupEnvelope,
    mode: 'merge' | 'replace'
  ) => {
    await importBackup(envelope, mode);
    triggerToast('Training backup imported successfully');
  };

  const handleResetToDefaults = async () => {
    await resetToDefaults();
    setSelectedExerciseId('ex-pull-ups');
    triggerToast('Reset to starter routine');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-[#0B0F17] dark:text-slate-100 pb-28 lg:pb-16">
      <OfflineIndicator />
      <PWAUpdatePrompt />

      {/* Top Navigation Bar - Strict 3-Zone Contract */}
      <header className="sticky top-0 z-30 h-14 bg-white/90 dark:bg-[#0B0F17]/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800/90 px-4 sm:px-6 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setActiveTab('logger');
          }}
          className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
        >
          IronLog
        </a>

        {/* Zone 2: 4 concise single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
          <button
            type="button"
            onClick={() => setActiveTab('logger')}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'logger'
                ? 'text-emerald-600 dark:text-emerald-400 font-semibold underline underline-offset-8 decoration-2'
                : 'hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Log Exercise
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'history'
                ? 'text-emerald-600 dark:text-emerald-400 font-semibold underline underline-offset-8 decoration-2'
                : 'hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            History
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('library')}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'library'
                ? 'text-emerald-600 dark:text-emerald-400 font-semibold underline underline-offset-8 decoration-2'
                : 'hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Exercises
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('backup')}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'backup'
                ? 'text-emerald-600 dark:text-emerald-400 font-semibold underline underline-offset-8 decoration-2'
                : 'hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            JSON Backup
          </button>
        </nav>

        {/* Zone 3: Compact Install, Theme Toggle, and Export JSON */}
        <div className="flex items-center gap-1.5 shrink-0">
          <PWAInstallButton />

          <button
            type="button"
            onClick={() => setIsDark((prev) => !prev)}
            className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition cursor-pointer"
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => {
              void handleQuickCopyJsonBackup();
            }}
            className="min-h-[44px] px-3 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
          >
            {quickCopied ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">JSON Copied</span>
                <span className="sm:hidden">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Export JSON</span>
                <span className="sm:hidden">Export</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-3.5 sm:px-6 pt-4 sm:pt-6 space-y-5">
        {/* Toast Feedback Banner */}
        {toastMessage && (
          <div className="fixed top-16 right-4 z-50 rounded-xl bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950 px-4 py-2.5 text-xs font-semibold shadow-lg flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" />
            <span>{toastMessage}</span>
          </div>
        )}

        {!isReady ? (
          <div className="max-w-lg mx-auto rounded-2xl bg-white dark:bg-[#131B2E] border border-slate-200 dark:border-slate-800 p-6 text-center text-xs text-slate-500 dark:text-slate-400">
            Loading local training database...
          </div>
        ) : (
          <>
            {activeTab === 'logger' && (
              <ExerciseLogger
                exercises={exercises}
                logs={logs}
                selectedExerciseId={selectedExerciseId}
                onSelectExercise={setSelectedExerciseId}
                onLogExercise={handleLogExercise}
                onUpdateLog={handleUpdateLog}
                onDeleteLog={handleDeleteLog}
                timerRemainingSeconds={timerRemainingSeconds}
                timerTotalSeconds={timerTotalSeconds}
                timerRunning={timerRunning}
                timerFinished={timerFinished}
                timerExerciseName={timerExerciseName}
                onStartTimer={handleStartTimer}
                onToggleTimerPause={() => setTimerRunning((r) => !r)}
                onAdjustTimerSeconds={handleAdjustTimerSeconds}
                onResetTimer={handleResetTimer}
                onStopTimer={handleStopTimer}
                onNavigateTab={setActiveTab}
              />
            )}

            {activeTab === 'history' && (
              <HistoryProgressionView
                exercises={exercises}
                logs={logs}
                onDeleteLog={handleDeleteLog}
                onLoadExerciseIntoLogger={(exId) => {
                  setSelectedExerciseId(exId);
                  setActiveTab('logger');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onStartTimer={handleStartTimer}
              />
            )}

            {activeTab === 'library' && (
              <ExerciseLibraryView
                exercises={exercises}
                onSaveExercise={handleSaveExercise}
                onDeleteExercise={handleDeleteExercise}
                onSelectForLogging={(exId) => {
                  setSelectedExerciseId(exId);
                  setActiveTab('logger');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            )}

            {activeTab === 'backup' && (
              <JsonBackupView
                exercises={exercises}
                logs={logs}
                onImportBackup={handleImportBackup}
                onResetToDefaults={handleResetToDefaults}
              />
            )}
          </>
        )}
      </main>

      {/* Built-in Rest Countdown Dock (shown on non-logger tabs so logger keeps one inline timer) */}
      {activeTab !== 'logger' && (
        <RestTimerDock
          remainingSeconds={timerRemainingSeconds}
          totalSeconds={timerTotalSeconds}
          isRunning={timerRunning}
          exerciseName={timerExerciseName}
          isFinished={timerFinished}
          onTogglePause={() => setTimerRunning((r) => !r)}
          onAdjustSeconds={(delta) => handleAdjustTimerSeconds(delta)}
          onReset={() => handleResetTimer()}
          onStartPreset={(mins, label) => handleStartTimer(mins, label || 'Custom Rest')}
          onDismiss={handleStopTimer}
        />
      )}

      {/* Mobile Fixed Bottom Tab Bar (Thumb-Zone Navigation Anchor) */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#0B0F17]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-4 items-center min-h-[64px] pb-[env(safe-area-inset-bottom)] px-2"
      >
        <button
          type="button"
          onClick={() => setActiveTab('logger')}
          className={`min-h-[48px] flex flex-col items-center justify-center rounded-xl transition cursor-pointer ${
            activeTab === 'logger'
              ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Dumbbell className="w-5 h-5" />
          <span className="text-[11px] tracking-tight mt-0.5 whitespace-nowrap">Log</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('history')}
          className={`min-h-[48px] flex flex-col items-center justify-center rounded-xl transition cursor-pointer ${
            activeTab === 'history'
              ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <History className="w-5 h-5" />
          <span className="text-[11px] tracking-tight mt-0.5 whitespace-nowrap">History</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('library')}
          className={`min-h-[48px] flex flex-col items-center justify-center rounded-xl transition cursor-pointer ${
            activeTab === 'library'
              ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <ListChecks className="w-5 h-5" />
          <span className="text-[11px] tracking-tight mt-0.5 whitespace-nowrap">Exercises</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('backup')}
          className={`min-h-[48px] flex flex-col items-center justify-center rounded-xl transition cursor-pointer ${
            activeTab === 'backup'
              ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <FileJson className="w-5 h-5" />
          <span className="text-[11px] tracking-tight mt-0.5 whitespace-nowrap">Backup</span>
        </button>
      </nav>
    </div>
  );
}
