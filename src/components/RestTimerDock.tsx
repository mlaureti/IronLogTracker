import React from 'react';
import { Play, Pause, RotateCcw, X, Timer, Volume2 } from 'lucide-react';
import { playTimerChime } from '../utils/sound';

interface RestTimerDockProps {
  remainingSeconds: number;
  totalSeconds: number;
  isRunning: boolean;
  exerciseName: string;
  isFinished: boolean;
  onTogglePause: () => void;
  onAdjustSeconds: (delta: number) => void;
  onReset: () => void;
  onStartPreset: (minutes: number, label?: string) => void;
  onDismiss: () => void;
}

export const RestTimerDock: React.FC<RestTimerDockProps> = ({
  remainingSeconds,
  totalSeconds,
  isRunning,
  exerciseName,
  isFinished,
  onTogglePause,
  onAdjustSeconds,
  onReset,
  onStartPreset,
  onDismiss,
}) => {
  const formatTime = (secs: number) => {
    const absSecs = Math.max(0, Math.round(secs));
    const mins = Math.floor(absSecs / 60);
    const rem = absSecs % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  const progressPercent =
    totalSeconds > 0
      ? Math.min(100, Math.max(0, ((totalSeconds - remainingSeconds) / totalSeconds) * 100))
      : 0;

  if (totalSeconds === 0 && !isFinished) {
    return null;
  }

  return (
    <div className="fixed bottom-[68px] lg:bottom-6 left-0 right-0 z-30 px-3 sm:px-6 pointer-events-none">
      <div
        className={`mx-auto max-w-2xl pointer-events-auto rounded-2xl border shadow-xl transition-colors duration-200 overflow-hidden ${
          isFinished
            ? 'bg-amber-500 text-slate-950 border-amber-400'
            : 'bg-white/95 dark:bg-[#131B2E]/95 backdrop-blur-md text-slate-900 dark:text-slate-100 border-slate-200 dark:border-slate-700/80'
        }`}
      >
        {/* Top subtle progress bar */}
        <div className="h-1 w-full bg-slate-200 dark:bg-slate-800">
          <div
            className={`h-full transition-all duration-300 ${
              isFinished ? 'bg-slate-950' : 'bg-emerald-500'
            }`}
            style={{ width: `${isFinished ? 100 : progressPercent}%` }}
          />
        </div>

        <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          {/* Left: Timer Readout & Exercise Label */}
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                isFinished
                  ? 'bg-slate-950 text-amber-400'
                  : isRunning
                  ? 'bg-emerald-500/15 text-emerald-500'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
              }`}
            >
              <Timer className="w-5 h-5" />
            </div>

            <div className="min-w-0">
              <div className="flex items-baseline gap-2">
                <span className="font-mono text-2xl font-bold tracking-tight tabular-nums">
                  {formatTime(remainingSeconds)}
                </span>
                <span
                  className={`text-xs font-medium truncate ${
                    isFinished ? 'text-slate-900 font-semibold' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {isFinished
                    ? 'Rest Complete - Ready for next set!'
                    : `Pause | ${(totalSeconds / 60).toFixed(1).replace(/\.0$/, '')} min`}
                </span>
              </div>
              {exerciseName && (
                <p
                  className={`text-xs truncate max-w-[200px] sm:max-w-xs ${
                    isFinished ? 'text-slate-900/80' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {exerciseName}
                </p>
              )}
            </div>
          </div>

          {/* Right: Interactive Timer Controls (all >= 44px touch targets) */}
          <div className="flex items-center gap-1.5 ml-auto">
            {!isFinished && (
              <>
                <button
                  type="button"
                  onClick={() => onAdjustSeconds(-15)}
                  className="min-h-[44px] px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-xs font-mono font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 active:scale-95 transition whitespace-nowrap shrink-0 cursor-pointer"
                  title="Subtract 15 seconds"
                >
                  -15s
                </button>
                <button
                  type="button"
                  onClick={() => onAdjustSeconds(15)}
                  className="min-h-[44px] px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-xs font-mono font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 active:scale-95 transition whitespace-nowrap shrink-0 cursor-pointer"
                  title="Add 15 seconds"
                >
                  +15s
                </button>
                <button
                  type="button"
                  onClick={onTogglePause}
                  className={`min-h-[44px] min-w-[44px] px-3 rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 transition active:scale-95 cursor-pointer whitespace-nowrap shrink-0 ${
                    isRunning
                      ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30'
                      : 'bg-emerald-600 text-white hover:bg-emerald-500'
                  }`}
                  aria-label={isRunning ? 'Pause rest timer' : 'Resume rest timer'}
                >
                  {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  <span className="hidden sm:inline">{isRunning ? 'Pause' : 'Resume'}</span>
                </button>
              </>
            )}

            {isFinished && (
              <>
                <button
                  type="button"
                  onClick={onReset}
                  className="min-h-[44px] px-3.5 rounded-xl bg-slate-950 text-white text-xs font-semibold flex items-center gap-1.5 hover:bg-slate-800 transition whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Restart</span>
                </button>
                <button
                  type="button"
                  onClick={onDismiss}
                  className="min-h-[44px] px-3.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold flex items-center gap-1.5 transition whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                  <span>Stop Alarm</span>
                </button>
              </>
            )}

            {!isFinished && (
              <>
                <button
                  type="button"
                  onClick={onReset}
                  className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center transition cursor-pointer"
                  title="Reset Timer"
                  aria-label="Reset Timer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={onDismiss}
                  className="min-h-[44px] min-w-[44px] rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center justify-center transition cursor-pointer"
                  title="Dismiss Timer"
                  aria-label="Dismiss Timer"
                >
                  <X className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Quick Preset Bar */}
        <div
          className={`px-4 py-2 border-t flex items-center justify-between gap-2 text-xs ${
            isFinished
              ? 'border-amber-600/30 bg-amber-400/40 text-slate-900'
              : 'border-slate-100 dark:border-slate-800/80 bg-slate-50/60 dark:bg-slate-900/40 text-slate-500 dark:text-slate-400'
          }`}
        >
          <span className="text-[11px] font-medium whitespace-nowrap">Quick Pause:</span>
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {[1, 1.5, 2, 2.5, 3].map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => onStartPreset(mins, exerciseName)}
                className={`px-2.5 py-1 rounded-lg font-mono text-xs font-medium transition whitespace-nowrap shrink-0 cursor-pointer ${
                  Math.abs(totalSeconds - mins * 60) < 1
                    ? 'bg-slate-900 text-white dark:bg-emerald-500 dark:text-slate-950 font-semibold'
                    : 'hover:bg-slate-200/70 dark:hover:bg-slate-800'
                }`}
              >
                {mins}m
              </button>
            ))}
            <button
              type="button"
              onClick={playTimerChime}
              className="px-2 py-1 rounded-lg hover:bg-slate-200/70 dark:hover:bg-slate-800 flex items-center gap-1 text-[11px] whitespace-nowrap shrink-0 cursor-pointer"
              title="Test completion sound"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Test Beep</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
