import { useEffect, useRef } from 'react';
import { createWakeLockController, WakeLockController } from '../utils/wakeLock';

export function useWakeLock(active: boolean): void {
  const controllerRef = useRef<WakeLockController | null>(null);

  if (!controllerRef.current) {
    controllerRef.current = createWakeLockController();
  }

  useEffect(() => {
    const controller = controllerRef.current;
    if (!controller) return;

    if (!active) {
      void controller.release();
      return;
    }

    const requestIfVisible = () => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        void controller.acquire();
      }
    };

    requestIfVisible();

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void controller.acquire();
      }
    };

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibilityChange);
    }

    return () => {
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibilityChange);
      }
      void controller.release();
    };
  }, [active]);
}
