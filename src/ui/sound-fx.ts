export type OfficeSoundKind = "explosion" | "alert" | "complete" | "fire_drill";

let sharedAudioCtx: AudioContext | null = null;
let cachedNoiseBuffer: AudioBuffer | null = null;
let ambientIntervalId: number | null = null;
let ambientStepIdx = 0;

function getOrCreateAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    const AudioCtxCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtxCtor) return null;

    if (!sharedAudioCtx || sharedAudioCtx.state === "closed") {
      sharedAudioCtx = new AudioCtxCtor();
      cachedNoiseBuffer = null;
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (cachedNoiseBuffer && cachedNoiseBuffer.sampleRate === ctx.sampleRate) {
    return cachedNoiseBuffer;
  }
  const durationSec = 0.46;
  const frameCount = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, frameCount, ctx.sampleRate);
  const channel = buffer.getChannelData(0);
  for (let i = 0; i < frameCount; i++) {
    channel[i] = Math.random() * 2 - 1;
  }
  cachedNoiseBuffer = buffer;
  return buffer;
}

function playExplosion(ctx: AudioContext): void {
  const now = ctx.currentTime;

  // 1. Low-pass filtered white noise boom (~0.45s)
  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.Q.setValueAtTime(1.4, now);
  filter.frequency.setValueAtTime(980, now);
  filter.frequency.exponentialRampToValueAtTime(85, now + 0.43);

  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.001, now);
  noiseGain.gain.linearRampToValueAtTime(0.22, now + 0.012);
  noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);

  noise.connect(filter);
  filter.connect(noiseGain);
  noiseGain.connect(ctx.destination);
  noise.start(now);
  noise.stop(now + 0.46);

  // 2. Descending 8-bit square wave crunch
  const osc = ctx.createOscillator();
  osc.type = "square";
  osc.frequency.setValueAtTime(210, now);
  osc.frequency.exponentialRampToValueAtTime(42, now + 0.42);

  const oscGain = ctx.createGain();
  oscGain.gain.setValueAtTime(0.001, now);
  oscGain.gain.linearRampToValueAtTime(0.11, now + 0.01);
  oscGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.44);

  osc.connect(oscGain);
  oscGain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.45);
}

function playAlert(ctx: AudioContext): void {
  const now = ctx.currentTime;
  const pulses = [
    { offset: 0, hi: 880, lo: 587.33 },
    { offset: 0.14, hi: 987.77, lo: 659.25 },
  ];

  for (const pulse of pulses) {
    const start = now + pulse.offset;
    const end = start + 0.095;

    const oscA = ctx.createOscillator();
    oscA.type = "square";
    oscA.frequency.setValueAtTime(pulse.hi, start);

    const oscB = ctx.createOscillator();
    oscB.type = "triangle";
    oscB.frequency.setValueAtTime(pulse.lo, start);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(0.075, start + 0.008);
    gain.gain.setValueAtTime(0.075, end - 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);

    oscA.connect(gain);
    oscB.connect(gain);
    gain.connect(ctx.destination);

    oscA.start(start);
    oscB.start(start);
    oscA.stop(end + 0.01);
    oscB.stop(end + 0.01);
  }
}

function playComplete(ctx: AudioContext): void {
  const now = ctx.currentTime;
  // Warm 3-note retro major chord chime: C5 - E5 - G5
  const notes = [
    { freq: 523.25, offset: 0.0, dur: 0.24 },
    { freq: 659.25, offset: 0.075, dur: 0.26 },
    { freq: 783.99, offset: 0.15, dur: 0.36 },
  ];

  for (const note of notes) {
    const start = now + note.offset;
    const end = start + note.dur;

    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(note.freq, start);

    const harmonic = ctx.createOscillator();
    harmonic.type = "square";
    harmonic.frequency.setValueAtTime(note.freq, start);

    const oscGain = ctx.createGain();
    oscGain.gain.setValueAtTime(0.0001, start);
    oscGain.gain.linearRampToValueAtTime(0.095, start + 0.012);
    oscGain.gain.exponentialRampToValueAtTime(0.0001, end);

    const harmonicGain = ctx.createGain();
    harmonicGain.gain.setValueAtTime(0.0001, start);
    harmonicGain.gain.linearRampToValueAtTime(0.024, start + 0.01);
    harmonicGain.gain.exponentialRampToValueAtTime(0.0001, end * 0.85);

    osc.connect(oscGain);
    oscGain.connect(ctx.destination);

    harmonic.connect(harmonicGain);
    harmonicGain.connect(ctx.destination);

    osc.start(start);
    harmonic.start(start);
    osc.stop(end + 0.02);
    harmonic.stop(end + 0.02);
  }
}

function playFireDrillBell(ctx: AudioContext): void {
  const now = ctx.currentTime;
  for (let i = 0; i < 3; i++) {
    const start = now + i * 0.18;
    const end = start + 0.12;
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(1174.66, start);
    osc.frequency.setValueAtTime(932.33, start + 0.06);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(0.08, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(end + 0.01);
  }
}

function playAmbientTick(ctx: AudioContext): void {
  if (ctx.state !== "running") return;
  const now = ctx.currentTime;
  // Gentle Lo-Fi Cmaj7 pentatonic chime
  const scale = [261.63, 329.63, 392.0, 493.88, 587.33, 493.88, 392.0, 329.63];
  const freq = scale[ambientStepIdx % scale.length];
  ambientStepIdx++;

  const osc = ctx.createOscillator();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(freq, now);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.015, now + 0.06);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.56);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.58);

  // Subtle soft mechanical key click every beat
  if (ambientStepIdx % 2 === 1) {
    const noise = ctx.createBufferSource();
    noise.buffer = getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(2100, now);
    bp.Q.setValueAtTime(2.0, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.008, now);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);
    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.035);
  }
}

export function syncAmbientOfficeAudio(enabled: boolean, activeWorking: boolean): void {
  if (typeof window === "undefined") return;
  const shouldRun = enabled && activeWorking;
  if (!shouldRun) {
    if (ambientIntervalId !== null) {
      window.clearInterval(ambientIntervalId);
      ambientIntervalId = null;
    }
    return;
  }

  if (ambientIntervalId !== null) return;

  const ctx = getOrCreateAudioContext();
  if (ctx && ctx.state === "suspended") {
    void ctx.resume().catch(() => {});
  }
  ambientIntervalId = window.setInterval(() => {
    const audio = getOrCreateAudioContext();
    if (audio && audio.state === "running") {
      playAmbientTick(audio);
    }
  }, 680);
}

function synthesizeSound(ctx: AudioContext, kind: OfficeSoundKind): void {
  if (kind === "explosion") {
    playExplosion(ctx);
  } else if (kind === "alert") {
    playAlert(ctx);
  } else if (kind === "fire_drill") {
    playFireDrillBell(ctx);
  } else {
    playComplete(ctx);
  }
}

/**
 * Plays crisp 8-bit procedural Web Audio feedback (0 KB external assets).
 * Strictly silent when `enabled` is false or when Web Audio is blocked/unsupported.
 */
export function playOfficeSound(kind: OfficeSoundKind, enabled: boolean): void {
  if (!enabled) return;

  try {
    const ctx = getOrCreateAudioContext();
    if (!ctx) return;

    if (ctx.state === "running") {
      synthesizeSound(ctx, kind);
      return;
    }

    if (ctx.state === "suspended") {
      const requestedAt = performance.now();
      void ctx
        .resume()
        .then(() => {
          if (ctx.state === "running" && performance.now() - requestedAt < 300) {
            synthesizeSound(ctx, kind);
          }
        })
        .catch(() => {
          // Autoplay policy blocked; fail silently
        });
    }
  } catch {
    // Web Audio unsupported or blocked; fail silently
  }
}
