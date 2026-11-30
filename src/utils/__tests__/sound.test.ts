import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ALARM_REPEAT_MS,
  isTimerAlarmActive,
  startTimerAlarm,
  stopTimerAlarm,
} from '../sound';

interface MockOscillator {
  type: OscillatorType;
  frequency: { setValueAtTime: ReturnType<typeof vi.fn> };
  connect: ReturnType<typeof vi.fn>;
  disconnect: ReturnType<typeof vi.fn>;
  start: ReturnType<typeof vi.fn>;
  stop: ReturnType<typeof vi.fn>;
  addEventListener: ReturnType<typeof vi.fn>;
}

describe('Rest timer repeating alarm', () => {
  let createdOscillators: MockOscillator[];

  beforeEach(() => {
    vi.useFakeTimers();
    createdOscillators = [];

    class MockAudioContext {
      currentTime = 0;
      state: AudioContextState = 'running';
      destination = {};
      resume = vi.fn(async () => undefined);

      createOscillator() {
        const osc: MockOscillator = {
          type: 'sine',
          frequency: { setValueAtTime: vi.fn() },
          connect: vi.fn(),
          disconnect: vi.fn(),
          start: vi.fn(),
          stop: vi.fn(),
          addEventListener: vi.fn(),
        };
        createdOscillators.push(osc);
        return osc;
      }

      createGain() {
        return {
          gain: {
            setValueAtTime: vi.fn(),
            exponentialRampToValueAtTime: vi.fn(),
          },
          connect: vi.fn(),
        };
      }
    }

    vi.stubGlobal('window', { AudioContext: MockAudioContext });
  });

  afterEach(() => {
    stopTimerAlarm();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('plays immediately and repeats until stopped', () => {
    startTimerAlarm();
    expect(isTimerAlarmActive()).toBe(true);
    // 3-note chime creates 3 oscillators immediately
    expect(createdOscillators).toHaveLength(3);

    vi.advanceTimersByTime(ALARM_REPEAT_MS);
    expect(createdOscillators).toHaveLength(6);

    vi.advanceTimersByTime(ALARM_REPEAT_MS);
    expect(createdOscillators).toHaveLength(9);

    stopTimerAlarm();
    expect(isTimerAlarmActive()).toBe(false);

    // Verify all active oscillators were stopped immediately
    for (const osc of createdOscillators) {
      expect(osc.stop).toHaveBeenCalled();
    }

    // Verify no further chimes play after stopping
    vi.advanceTimersByTime(ALARM_REPEAT_MS * 4);
    expect(createdOscillators).toHaveLength(9);
  });

  it('does not stack duplicate intervals when startTimerAlarm is called repeatedly', () => {
    startTimerAlarm();
    expect(createdOscillators).toHaveLength(3);

    startTimerAlarm();
    expect(createdOscillators).toHaveLength(6);

    vi.advanceTimersByTime(ALARM_REPEAT_MS);
    expect(createdOscillators).toHaveLength(9);
  });
});
