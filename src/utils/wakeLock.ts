export interface WakeLockSentinelLike {
  released?: boolean;
  release: () => Promise<void>;
  addEventListener?: (type: string, listener: () => void) => void;
}

export interface WakeLockNavigatorLike {
  wakeLock?: {
    request: (type: 'screen') => Promise<WakeLockSentinelLike>;
  };
}

export interface WakeLockController {
  acquire: () => Promise<boolean>;
  release: () => Promise<void>;
  isActive: () => boolean;
}

export function createWakeLockController(
  nav: WakeLockNavigatorLike | null =
    typeof navigator !== 'undefined' ? navigator : null
): WakeLockController {
  let sentinel: WakeLockSentinelLike | null = null;
  let pendingAcquire: Promise<boolean> | null = null;
  let wantsLock = false;

  const isActive = (): boolean => {
    return sentinel !== null && sentinel.released !== true;
  };

  const release = async (): Promise<void> => {
    wantsLock = false;
    const current = sentinel;
    sentinel = null;
    if (!current) return;
    try {
      await current.release();
    } catch {
      // Ignore wake lock release errors
    }
  };

  const acquire = async (): Promise<boolean> => {
    wantsLock = true;
    if (isActive()) {
      return true;
    }
    if (pendingAcquire) {
      return pendingAcquire;
    }
    if (!nav?.wakeLock || typeof nav.wakeLock.request !== 'function') {
      return false;
    }

    pendingAcquire = (async () => {
      try {
        const nextSentinel = await nav.wakeLock!.request('screen');
        if (!wantsLock) {
          try {
            await nextSentinel.release();
          } catch {
            // Ignore cleanup release error
          }
          return false;
        }
        sentinel = nextSentinel;
        if (typeof nextSentinel.addEventListener === 'function') {
          nextSentinel.addEventListener('release', () => {
            if (sentinel === nextSentinel) {
              sentinel = null;
            }
          });
        }
        return true;
      } catch {
        sentinel = null;
        return false;
      } finally {
        pendingAcquire = null;
      }
    })();

    return pendingAcquire;
  };

  return {
    acquire,
    release,
    isActive,
  };
}
