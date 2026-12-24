// Apple Taptic Engine / macOS / iOS / VisionOS inspired acoustic haptics
// Built from ultra-short damped physical impulses + filtered micro-transients & velvety air wooshes

let ctx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;
let enabled = true;
let lastHoverAt = 0;
let lastTickAt = 0;
let lastWooshAt = 0;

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
  // 260ms buffer so both crisp 6ms clicks and silky 180ms air wooshes use zero GC allocations
  const length = Math.floor(audio.sampleRate * 0.26);
  const buffer = audio.createBuffer(1, length, audio.sampleRate);
  const data = buffer.getChannelData(0);
  // Subtle pink-leaning smoothing for velvety Apple-style air transients
  let b0 = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.55 * b0 + white * 0.45;
    data[i] = b0 * 1.45;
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

/** iOS Picker Wheel / Digital Crown scroll detent tick as items glide past */
export function playScrollTick(speed = 10) {
  const now = performance.now();
  if (now - lastTickAt < 46) return;
  lastTickAt = now;
  const audio = getContext();
  if (!audio) return;

  const norm = Math.min(1, Math.max(0, speed / 35));
  const clickFreq = 2200 + norm * 1400;
  const bodyFreq = 180 + norm * 90;

  vibrate(3);
  transient(audio, clickFreq, 3.6, 0.0065, 0.026 + norm * 0.014);
  thump(audio, bodyFreq, 82, 0.012, 0.038 + norm * 0.018);
}

/** Silky Apple VisionOS / macOS spatial swipe woosh */
export function playWoosh(speed = 18) {
  const now = performance.now();
  if (now - lastWooshAt < 130) return;
  lastWooshAt = now;
  const audio = getContext();
  if (!audio) return;

  const intensity = Math.min(1, Math.max(0.3, speed / 36));
  const dur = 0.145 + intensity * 0.055;
  const t0 = audio.currentTime;

  const src = audio.createBufferSource();
  src.buffer = getNoiseBuffer(audio);

  const filter = audio.createBiquadFilter();
  filter.type = "bandpass";
  filter.Q.setValueAtTime(1.15, t0);
  // Velvety rising-then-falling air sweep
  filter.frequency.setValueAtTime(340 + intensity * 140, t0);
  filter.frequency.exponentialRampToValueAtTime(980 + intensity * 620, t0 + dur * 0.36);
  filter.frequency.exponentialRampToValueAtTime(280, t0 + dur);

  const gain = audio.createGain();
  const peak = 0.042 + intensity * 0.036;
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.linearRampToValueAtTime(peak, t0 + dur * 0.28);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(audio.destination);
  src.start(t0);
  src.stop(t0 + dur + 0.01);

  // Subtle grounded low air pressure warmth
  thump(audio, 130 + intensity * 45, 58, 0.045, 0.026 * intensity);
}

/** iOS Switch / AirPods tactile two-stage pop */
export function playToggle(on: boolean) {
  const audio = getContext();
  if (!audio) return;
  vibrate(on ? [5, 16, 7] : 6);

  if (on) {
    transient(audio, 2800, 2.5, 0.006, 0.032, 0);
    thump(audio, 210, 120, 0.014, 0.06, 0);
    thump(audio, 340, 480, 0.022, 0.055, 0.014);
    transient(audio, 3600, 3.0, 0.006, 0.024, 0.014);
  } else {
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

/** Kinetic momentum throw combines airy spatial woosh */
export function playThrow(speed: number) {
  playWoosh(speed);
}

/** Apple Pay / AirDrop soft glassy confirmation double-chime */
export function playSuccess() {
  const audio = getContext();
  if (!audio) return;
  vibrate([6, 40, 10]);

  thump(audio, 180, 90, 0.016, 0.05, 0);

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

/** Crisp rope/fabric snap & cord whip-crack when pulling the spanduk too hard */
export function playRopeSnap() {
  const audio = getContext();
  if (!audio) return;
  vibrate([18, 22, 12]);

  // Sharp taut-cord crack + tearing rip noise
  transient(audio, 2900, 1.4, 0.045, 0.22, 0);
  transient(audio, 1300, 0.9, 0.095, 0.16, 0.018);
  thump(audio, 280, 62, 0.055, 0.18, 0);
  thump(audio, 150, 42, 0.11, 0.14, 0.03);
}

let customHihuuCache: HTMLAudioElement | null | "missing" = null;

/**
 * Viral Indonesian "HI-HUUU!" meme sound easter egg.
 * Plays `/hihuu.mp3` if placed in `public/hihuu.mp3`; otherwise synthesizes
 * a cheeky two-syllable formant vocal "HI-HUUU!" via Web Audio API.
 */
export function playHihuu() {
  if (!enabled || typeof window === "undefined") return;
  vibrate([10, 35, 16]);

  if (customHihuuCache && customHihuuCache !== "missing") {
    try {
      customHihuuCache.currentTime = 0;
      customHihuuCache.play().catch(() => synthesizeHihuu());
      return;
    } catch {
      synthesizeHihuu();
      return;
    }
  }

  if (customHihuuCache === null) {
    // Probe once for optional custom /hihuu.mp3; fall back immediately if absent
    fetch("/hihuu.mp3", { method: "HEAD" })
      .then((res) => {
        if (res.ok) {
          const el = new Audio("/hihuu.mp3");
          el.volume = 0.85;
          customHihuuCache = el;
          el.play().catch(() => synthesizeHihuu());
        } else {
          customHihuuCache = "missing";
          synthesizeHihuu();
        }
      })
      .catch(() => {
        customHihuuCache = "missing";
        synthesizeHihuu();
      });
    return;
  }

  synthesizeHihuu();
}

function synthesizeHihuu() {
  const audio = getContext();
  if (!audio) return;

  const t0 = audio.currentTime + 0.02;

  // Helper to synthesize a vocal syllable using sawtooth glottal source + 3 vowel formant filters
  function vocalSyllable(opts: {
    start: number;
    dur: number;
    pitchCurve: Array<[number, number]>;
    formants: [number, number, number];
    gainPeak: number;
    vibrato?: boolean;
  }) {
    if (!audio) return;
    const { start, dur, pitchCurve, formants, gainPeak, vibrato } = opts;

    // Breathy /h/ onset aspiration
    const breathSrc = audio.createBufferSource();
    breathSrc.buffer = getNoiseBuffer(audio);
    const breathFilter = audio.createBiquadFilter();
    breathFilter.type = "bandpass";
    breathFilter.frequency.setValueAtTime(formants[1] * 0.9, start);
    breathFilter.Q.setValueAtTime(1.8, start);
    const breathGain = audio.createGain();
    breathGain.gain.setValueAtTime(0.0001, start);
    breathGain.gain.linearRampToValueAtTime(gainPeak * 0.35, start + 0.018);
    breathGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.065);
    breathSrc.connect(breathFilter);
    breathFilter.connect(breathGain);
    breathGain.connect(audio.destination);
    breathSrc.start(start);
    breathSrc.stop(start + 0.08);

    // Glottal voice oscillator
    const osc = audio.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(pitchCurve[0][1], start);
    for (let i = 1; i < pitchCurve.length; i++) {
      osc.frequency.exponentialRampToValueAtTime(pitchCurve[i][1], start + pitchCurve[i][0] * dur);
    }

    if (vibrato) {
      const lfo = audio.createOscillator();
      const lfoGain = audio.createGain();
      lfo.frequency.setValueAtTime(9.5, start);
      lfoGain.gain.setValueAtTime(18, start);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      lfo.start(start + 0.05);
      lfo.stop(start + dur + 0.03);
    }

    const masterGain = audio.createGain();
    masterGain.gain.setValueAtTime(0.0001, start);
    masterGain.gain.linearRampToValueAtTime(gainPeak, start + 0.028);
    masterGain.gain.setValueAtTime(gainPeak * 0.92, start + dur * 0.72);
    masterGain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

    // Parallel 3-formant vocal tract resonators
    const qVals = [5.5, 7.5, 9.0];
    const weights = [1.0, 0.75, 0.32];
    for (let i = 0; i < 3; i++) {
      const f = audio.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.setValueAtTime(formants[i], start);
      f.Q.setValueAtTime(qVals[i], start);

      const g = audio.createGain();
      g.gain.setValueAtTime(weights[i], start);

      osc.connect(f);
      f.connect(g);
      g.connect(masterGain);
    }

    masterGain.connect(audio.destination);
    osc.start(start);
    osc.stop(start + dur + 0.03);
  }

  // Syllable 1: Quick cheeky high "HI-" [i] vowel
  vocalSyllable({
    start: t0,
    dur: 0.13,
    pitchCurve: [
      [0, 390],
      [0.45, 510],
      [1.0, 470],
    ],
    formants: [320, 2350, 3050],
    gainPeak: 0.24,
  });

  // Syllable 2: Playful soaring & dipping "-HUUU!" [u] vowel
  vocalSyllable({
    start: t0 + 0.125,
    dur: 0.44,
    pitchCurve: [
      [0, 460],
      [0.24, 720],
      [0.58, 660],
      [0.85, 540],
      [1.0, 430],
    ],
    formants: [360, 860, 2450],
    gainPeak: 0.28,
    vibrato: true,
  });
}
