import { describe, expect, it, vi } from 'vitest';
import { computeRemainingSeconds } from '../useRestTimer';
import { createWakeLockController, WakeLockSentinelLike } from '../../utils/wakeLock';

describe('Wall-clock rest timer calculations', () => {
  it('computes exact remaining seconds after background suspension with zero drift', () => {
    const startMs = 1_000_000;
    const endAtMs = startMs + 150 * 1000; // 2.5 minutes

    // Simulate switching away for 90 seconds with zero interval ticks
    const after90s = startMs + 90 * 1000;
    expect(computeRemainingSeconds(endAtMs, after90s)).toBe(60);
  });

  it('rounds partial remaining milliseconds up cleanly', () => {
    const endAtMs = 10_000;
    expect(computeRemainingSeconds(endAtMs, 8_999)).toBe(2); // 1001ms
    expect(computeRemainingSeconds(endAtMs, 9_000)).toBe(1); // 1000ms
    expect(computeRemainingSeconds(endAtMs, 9_999)).toBe(1); // 1ms
  });

  it('clamps to 0 when the timer expired while backgrounded', () => {
    const endAtMs = 50_000;
    expect(computeRemainingSeconds(endAtMs, 50_000)).toBe(0);
    expect(computeRemainingSeconds(endAtMs, 95_000)).toBe(0);
  });
});

describe('Screen Wake Lock controller', () => {
  it('acquires wake lock once and avoids duplicate requests while active', async () => {
    const listeners = new Map<string, () => void>();
    const sentinel: WakeLockSentinelLike = {
      released: false,
      release: vi.fn(async () => {
        sentinel.released = true;
      }),
      addEventListener: vi.fn((type: string, cb: () => void) => {
        listeners.set(type, cb);
      }),
    };

    const request = vi.fn(async () => sentinel);
    const controller = createWakeLockController({ wakeLock: { request } });

    expect(controller.isActive()).toBe(false);
    expect(await controller.acquire()).toBe(true);
    expect(controller.isActive()).toBe(true);
    expect(request).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenCalledWith('screen');

    // Second acquire while still active is a no-op
    expect(await controller.acquire()).toBe(true);
    expect(request).toHaveBeenCalledTimes(1);

    // Explicit release marks inactive
    await controller.release();
    expect(sentinel.release).toHaveBeenCalledTimes(1);
    expect(controller.isActive()).toBe(false);
  });

  it('allows re-acquisition after OS fires sentinel release event', async () => {
    let releaseHandler: (() => void) | undefined;
    const makeSentinel = (): WakeLockSentinelLike => ({
      released: false,
      release: vi.fn(async () => undefined),
      addEventListener: vi.fn((type: string, cb: () => void) => {
        if (type === 'release') releaseHandler = cb;
      }),
    });

    const request = vi
      .fn<() => Promise<WakeLockSentinelLike>>()
      .mockResolvedValueOnce(makeSentinel())
      .mockResolvedValueOnce(makeSentinel());

    const controller = createWakeLockController({ wakeLock: { request } });
    await controller.acquire();
    expect(controller.isActive()).toBe(true);

    // Simulate OS releasing wake lock when user switches apps
    releaseHandler?.();
    expect(controller.isActive()).toBe(false);

    // Returning to app re-acquires cleanly
    expect(await controller.acquire()).toBe(true);
    expect(request).toHaveBeenCalledTimes(2);
  });

  it('handles unsupported browsers and rejected requests safely', async () => {
    const unsupported = createWakeLockController({});
    expect(await unsupported.acquire()).toBe(false);
    await expect(unsupported.release()).resolves.toBeUndefined();

    const rejected = createWakeLockController({
      wakeLock: {
        request: vi.fn(async () => {
          throw new Error('Battery saver enabled');
        }),
      },
    });
    expect(await rejected.acquire()).toBe(false);
    expect(rejected.isActive()).toBe(false);
  });
});
