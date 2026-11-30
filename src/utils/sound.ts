// Web Audio API synthesizer for rest timer completion alarm (zero external audio files, 100% offline)

export const ALARM_REPEAT_MS = 2000;

let audioCtx: AudioContext | null = null;
let alarmIntervalId: ReturnType<typeof setInterval> | null = null;
const activeOscillators = new Set<OscillatorNode>();

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (audioCtx && audioCtx.state !== 'closed') {
    return audioCtx;
  }
  const win: Window & {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  } = window;
  const AudioCtx = win.AudioContext || win.webkitAudioContext;
  if (!AudioCtx) return null;
  audioCtx = new AudioCtx();
  return audioCtx;
}

export function unlockTimerAudio(): void {
  try {
    const ctx = getAudioContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume();
    }
  } catch {
    // Ignore audio context blocks if browser forbids audio
  }
}

export function playTimerChime(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const playTone = (freq: number, startOffset: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffset);

      gain.gain.setValueAtTime(0.001, ctx.currentTime + startOffset);
      gain.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + startOffset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + startOffset + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      activeOscillators.add(osc);
      const cleanup = () => {
        activeOscillators.delete(osc);
      };
      if (typeof osc.addEventListener === 'function') {
        osc.addEventListener('ended', cleanup);
      }

      osc.start(ctx.currentTime + startOffset);
      osc.stop(ctx.currentTime + startOffset + duration);
    };

    // Three-note athletic ascending chime
    playTone(587.33, 0, 0.16); // D5
    playTone(783.99, 0.18, 0.16); // G5
    playTone(1174.66, 0.36, 0.35); // D6

    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate([160, 80, 160]);
    }
  } catch {
    // Ignore audio context blocks if user has not interacted yet
  }
}

export function stopTimerAlarm(): void {
  if (alarmIntervalId !== null) {
    clearInterval(alarmIntervalId);
    alarmIntervalId = null;
  }

  for (const osc of activeOscillators) {
    try {
      osc.stop();
    } catch {
      // Ignore oscillators already stopped
    }
    try {
      osc.disconnect();
    } catch {
      // Ignore already disconnected nodes
    }
  }
  activeOscillators.clear();
}

export function startTimerAlarm(): void {
  stopTimerAlarm();
  playTimerChime();
  alarmIntervalId = setInterval(() => {
    playTimerChime();
  }, ALARM_REPEAT_MS);
}

export function isTimerAlarmActive(): boolean {
  return alarmIntervalId !== null;
}
