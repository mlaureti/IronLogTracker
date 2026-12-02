import { useState, useEffect, useCallback, useRef } from 'react';
import { startTimerAlarm, stopTimerAlarm, unlockTimerAudio } from '../utils/sound';
import { useWakeLock } from './useWakeLock';

export function computeRemainingSeconds(
  endAtMs: number,
  nowMs: number = Date.now()
): number {
  return Math.max(0, Math.ceil((endAtMs - nowMs) / 1000));
}

export function useRestTimer() {
  const [totalSeconds, setTotalSeconds] = useState<number>(0);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(0);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [isFinished, setIsFinished] = useState<boolean>(false);
  const [exerciseName, setExerciseName] = useState<string>('');

  const endAtRef = useRef<number | null>(null);

  useWakeLock(isRunning || isFinished);

  const syncFromClock = useCallback(() => {
    const endAt = endAtRef.current;
    if (endAt === null) return;
    const rem = computeRemainingSeconds(endAt, Date.now());
    if (rem <= 0) {
      endAtRef.current = null;
      setRemainingSeconds(0);
      setIsRunning(false);
      setIsFinished(true);
      return;
    }
    setRemainingSeconds((prev) => (prev === rem ? prev : rem));
  }, []);

  // Wall-clock interval + immediate resync on app/tab return
  useEffect(() => {
    if (!isRunning) return;

    syncFromClock();
    const interval = setInterval(syncFromClock, 250);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncFromClock();
      }
    };
    const handleFocus = () => {
      syncFromClock();
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleFocus);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleFocus);
    };
  }, [isRunning, syncFromClock]);

  // Repeating alarm while timer is finished
  useEffect(() => {
    if (!isFinished) {
      stopTimerAlarm();
      return;
    }
    startTimerAlarm();
    return () => {
      stopTimerAlarm();
    };
  }, [isFinished]);

  const start = useCallback((pauseMinutes: number, nextExerciseName: string) => {
    unlockTimerAudio();
    stopTimerAlarm();
    const secs = Math.max(10, Math.round(pauseMinutes * 60));
    endAtRef.current = Date.now() + secs * 1000;
    setTotalSeconds(secs);
    setRemainingSeconds(secs);
    setExerciseName(nextExerciseName);
    setIsFinished(false);
    setIsRunning(true);
  }, []);

  const stop = useCallback(() => {
    stopTimerAlarm();
    endAtRef.current = null;
    setIsRunning(false);
    setIsFinished(false);
    setTotalSeconds(0);
    setRemainingSeconds(0);
  }, []);

  const togglePause = useCallback(() => {
    if (isRunning) {
      const rem =
        endAtRef.current !== null
          ? computeRemainingSeconds(endAtRef.current, Date.now())
          : remainingSeconds;
      endAtRef.current = null;
      setRemainingSeconds(rem);
      setIsRunning(false);
      return;
    }
    if (remainingSeconds <= 0) return;
    unlockTimerAudio();
    endAtRef.current = Date.now() + remainingSeconds * 1000;
    setIsFinished(false);
    setIsRunning(true);
  }, [isRunning, remainingSeconds]);

  const adjustSeconds = useCallback(
    (delta: number, fallbackMinutes?: number, nextExerciseName?: string) => {
      unlockTimerAudio();
      stopTimerAlarm();
      setIsFinished(false);
      if (totalSeconds === 0) {
        const secs = Math.max(
          10,
          Math.round((fallbackMinutes ?? 2.5) * 60) + delta
        );
        endAtRef.current = null;
        setTotalSeconds(secs);
        setRemainingSeconds(secs);
        setExerciseName(nextExerciseName || 'Rest Interval');
        return;
      }
      const currentRem =
        isRunning && endAtRef.current !== null
          ? computeRemainingSeconds(endAtRef.current, Date.now())
          : remainingSeconds;
      const nextRem = Math.max(5, currentRem + delta);
      if (isRunning) {
        endAtRef.current = Date.now() + nextRem * 1000;
      }
      setRemainingSeconds(nextRem);
      setTotalSeconds((prev) => Math.max(prev, nextRem));
    },
    [totalSeconds, isRunning, remainingSeconds]
  );

  const reset = useCallback(
    (fallbackMinutes?: number, nextExerciseName?: string) => {
      unlockTimerAudio();
      stopTimerAlarm();
      const secs =
        totalSeconds > 0
          ? totalSeconds
          : Math.max(10, Math.round((fallbackMinutes ?? 2.5) * 60));
      endAtRef.current = Date.now() + secs * 1000;
      setIsFinished(false);
      setTotalSeconds(secs);
      setRemainingSeconds(secs);
      if (nextExerciseName && !exerciseName) {
        setExerciseName(nextExerciseName);
      }
      setIsRunning(true);
    },
    [totalSeconds, exerciseName]
  );

  return {
    totalSeconds,
    remainingSeconds,
    isRunning,
    isFinished,
    exerciseName,
    start,
    togglePause,
    stop,
    adjustSeconds,
    reset,
  };
}
