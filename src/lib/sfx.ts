// Apple Taptic Engine / macOS / iOS / VisionOS inspired acoustic haptics
// Built from ultra-short damped physical impulses + filtered micro-transients (no synth beeps)

let ctx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;
let enabled = true;
let lastHoverAt = 0;

export function setSfxEnabled(next: boolean) {
  enabled = next;
}

export function isSfxEnabled() {
  return enabled;
}

function getContext(): AudioContext | null {
  if (!enabled || typeof window === "undefined") return null;
  if (!ctx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();
  }
  if (ctx.state === "suspended") {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

function getNoiseBuffer(audio: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === audio.sampleRate) {
    return noiseBuffer;
  }
  const length = Math.floor(audio.sampleRate * 0.08);
  const buffer = audio.createBuffer(1, length, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buffer;
  return buffer;
}

function vibrate(pattern: number | number[]) {
  if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
    try {
      navigator.vibrate(pattern);
    } catch {
      // ignore unsupported browsers
    }
  }
}

/** Short damped sinusoidal body thump (mimics Taptic linear resonant actuator) */
function thump(
  audio: AudioContext,
  freqStart: number,
  freqEnd: number,
  duration: number,
  peak: number,
  delay = 0
) {
  const now = audio.currentTime + delay;
  const osc = audio.createOscillator();
  const gain = audio.createGain();

  osc.type = "sine";
  osc.frequency.setValueAtTime(freqStart, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(peak, now + 0.0018);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(audio.destination);
  osc.start(now);
  osc.stop(now + duration + 0.006);
}

/** Ultra-short bandpass-filtered micro-transient (mimics glass/aluminum physical tap) */
function transient(
  audio: AudioContext,
  centerFreq: number,
  q: number,
  duration: number,
  peak: number,
  delay = 0
) {
  const now = audio.currentTime + delay;
  const src = audio.createBufferSource();
  src.buffer = getNoiseBuffer(audio);

  const filter = audio.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(centerFreq, now);
  filter.Q.setValueAtTime(q, now);

  const gain = audio.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(peak, now + 0.001);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(audio.destination);
  src.start(now);
  src.stop(now + duration + 0.006);
}

/** Apple Watch Digital Crown micro-detent on hover */
export function playHover() {
  const now = performance.now();
  if (now - lastHoverAt < 58) return;
  lastHoverAt = now;
  const audio = getContext();
  if (!audio) return;

  transient(audio, 3400, 3.2, 0.006, 0.022);
  thump(audio, 240, 110, 0.011, 0.02);
}

/** MacBook Force Touch / iOS Taptic soft tap on click */
export function playClick() {
  const audio = getContext();
  if (!audio) return;
  vibrate(6);

  thump(audio, 195, 78, 0.018, 0.085);
  transient(audio, 2500, 2.4, 0.007, 0.036);
}

/** iOS Switch / AirPods tactile two-stage pop */
export function playToggle(on: boolean) {
  const audio = getContext();
  if (!audio) return;
  vibrate(on ? [5, 16, 7] : 6);

  if (on) {
    // Crisp soft click + upward wooden-glass pop
    transient(audio, 2800, 2.5, 0.006, 0.032, 0);
    thump(audio, 210, 120, 0.014, 0.06, 0);
    thump(audio, 340, 480, 0.022, 0.055, 0.014);
    transient(audio, 3600, 3.0, 0.006, 0.024, 0.014);
  } else {
    // Grounded downward mechanical release
    transient(audio, 2200, 2.2, 0.006, 0.028, 0);
    thump(audio, 310, 140, 0.02, 0.065, 0);
    thump(audio, 165, 72, 0.018, 0.055, 0.012);
  }
}

/** VisionOS / macOS airy glass aperture expand */
export function playExpand() {
  const audio = getContext();
  if (!audio) return;
  vibrate(8);

  // Initial tactile thump + gentle silk-air lift + faint glass overtone
  thump(audio, 165, 82, 0.022, 0.075, 0);
  transient(audio, 1600, 1.1, 0.042, 0.026, 0.004);
  thump(audio, 520, 680, 0.075, 0.018, 0.01);
}

/** iOS sheet dismiss / soft cushioned thud */
export function playClose() {
  const audio = getContext();
  if (!audio) return;
  vibrate(5);

  transient(audio, 1400, 1.4, 0.016, 0.024, 0);
  thump(audio, 185, 68, 0.028, 0.085, 0);
}

/** Subtle kinetic friction brush on momentum throw */
export function playThrow(speed: number) {
  const audio = getContext();
  if (!audio) return;
  const intensity = Math.min(1, Math.max(0.18, speed / 38));

  transient(audio, 900 + intensity * 700, 0.9, 0.045, 0.024 * intensity, 0);
  thump(audio, 140 + intensity * 60, 70, 0.02, 0.032 * intensity, 0);
}

/** Apple Pay / AirDrop soft glassy confirmation double-chime */
export function playSuccess() {
  const audio = getContext();
  if (!audio) return;
  vibrate([6, 40, 10]);

  // Subtle initial tap
  thump(audio, 180, 90, 0.016, 0.05, 0);

  // Soft pure glass harmonic interval (C6 -> G6)
  const notes = [
    { freq: 1046.5, delay: 0.01, dur: 0.22, gain: 0.024 },
    { freq: 1567.98, delay: 0.085, dur: 0.28, gain: 0.026 },
  ];

  for (const n of notes) {
    const now = audio.currentTime + n.delay;
    const osc = audio.createOscillator();
    const g = audio.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(n.freq, now);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(n.gain, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + n.dur);

    osc.connect(g);
    g.connect(audio.destination);
    osc.start(now);
    osc.stop(now + n.dur + 0.01);
  }
}
