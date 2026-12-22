// Authentic NES-style 8-bit Chiptune Christmas BGM ("Jingle Bells" arrangement)
// 3 channels: Square lead + Square arpeggio harmony + Triangle bassline

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let timerId: number | null = null;
let stepIndex = 0;
let playing = false;

const NOTE: Record<string, number> = {
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0,
};

// 64 eighth-note steps = 8 bars of Jingle Bells chorus + festive turnaround
type Step = {
  lead?: string;
  leadLen?: number; // in steps
  harm?: string;
  bass?: string;
};

const PATTERN: Step[] = [
  // Bar 1: E5 E5 E5 - (C major)
  { lead: "E5", leadLen: 1.7, harm: "C5", bass: "C3" },
  { harm: "G4" },
  { lead: "E5", leadLen: 1.7, harm: "E5", bass: "G3" },
  { harm: "G4" },
  { lead: "E5", leadLen: 3.4, harm: "C5", bass: "C3" },
  { harm: "G4" },
  { harm: "E5", bass: "G3" },
  { harm: "G4" },

  // Bar 2: E5 E5 E5 - (C major)
  { lead: "E5", leadLen: 1.7, harm: "C5", bass: "C3" },
  { harm: "G4" },
  { lead: "E5", leadLen: 1.7, harm: "E5", bass: "G3" },
  { harm: "G4" },
  { lead: "E5", leadLen: 3.4, harm: "C5", bass: "C3" },
  { harm: "G4" },
  { harm: "E5", bass: "G3" },
  { harm: "G4" },

  // Bar 3: E5 G5 C5. D5 (C major)
  { lead: "E5", leadLen: 1.7, harm: "C5", bass: "C3" },
  { harm: "G4" },
  { lead: "G5", leadLen: 1.7, harm: "E5", bass: "G3" },
  { harm: "C5" },
  { lead: "C5", leadLen: 2.6, harm: "G4", bass: "C3" },
  { harm: "E4" },
  { harm: "G4", bass: "G3" },
  { lead: "D5", leadLen: 1.0, harm: "B4" },

  // Bar 4: E5 - - - (C major -> C7)
  { lead: "E5", leadLen: 6.5, harm: "C5", bass: "C3" },
  { harm: "G4" },
  { harm: "E5", bass: "G3" },
  { harm: "G4" },
  { harm: "C5", bass: "C3" },
  { harm: "G4" },
  { harm: "E5", bass: "E3" },
  { harm: "G4" },

  // Bar 5: F5 F5 F5. F5 (F major)
  { lead: "F5", leadLen: 1.7, harm: "A4", bass: "F3" },
  { harm: "C5" },
  { lead: "F5", leadLen: 1.7, harm: "A4", bass: "C3" },
  { harm: "C5" },
  { lead: "F5", leadLen: 2.5, harm: "A4", bass: "F3" },
  { harm: "C5" },
  { harm: "A4", bass: "C3" },
  { lead: "F5", leadLen: 1.0, harm: "C5" },

  // Bar 6: F5 E5 E5 E5 E5 (C major)
  { lead: "F5", leadLen: 1.7, harm: "A4", bass: "C3" },
  { harm: "C5" },
  { lead: "E5", leadLen: 1.7, harm: "G4", bass: "G3" },
  { harm: "C5" },
  { lead: "E5", leadLen: 1.7, harm: "G4", bass: "C3" },
  { harm: "C5" },
  { lead: "E5", leadLen: 0.9, harm: "G4", bass: "G3" },
  { lead: "E5", leadLen: 0.9, harm: "C5" },

  // Bar 7: E5 D5 D5 E5 (D7 -> G7)
  { lead: "E5", leadLen: 1.7, harm: "A4", bass: "D3" },
  { harm: "F4" },
  { lead: "D5", leadLen: 1.7, harm: "A4", bass: "A3" },
  { harm: "F4" },
  { lead: "D5", leadLen: 1.7, harm: "B4", bass: "G3" },
  { harm: "G4" },
  { lead: "E5", leadLen: 1.7, harm: "B4", bass: "D3" },
  { harm: "G4" },

  // Bar 8: D5 - G5 - (G7 turnaround -> loop)
  { lead: "D5", leadLen: 3.4, harm: "B4", bass: "G3" },
  { harm: "G4" },
  { harm: "F5", bass: "D3" },
  { harm: "B4" },
  { lead: "G5", leadLen: 3.4, harm: "B4", bass: "G3" },
  { harm: "D5" },
  { harm: "F5", bass: "B3" },
  { harm: "D5" },
];

const STEP_MS = 215; // ~139 BPM cheerful 8-bit holiday tempo

function playChipNote(
  audio: AudioContext,
  dest: AudioNode,
  freq: number,
  durationSec: number,
  type: OscillatorType,
  peak: number
) {
  const now = audio.currentTime;
  const osc = audio.createOscillator();
  const gain = audio.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(peak, now + 0.008);
  gain.gain.setValueAtTime(peak * 0.82, now + Math.max(0.02, durationSec * 0.72));
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(gain);
  gain.connect(dest);
  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

function tick() {
  if (!playing || !ctx || !master) return;
  if (ctx.state === "suspended") {
    ctx.resume().catch(() => {});
  }

  const step = PATTERN[stepIndex % PATTERN.length];
  const stepSec = STEP_MS / 1000;

  if (step.lead && NOTE[step.lead]) {
    playChipNote(ctx, master, NOTE[step.lead], (step.leadLen ?? 1) * stepSec, "square", 0.16);
  }
  if (step.harm && NOTE[step.harm]) {
    playChipNote(ctx, master, NOTE[step.harm], stepSec * 0.85, "square", 0.055);
  }
  if (step.bass && NOTE[step.bass]) {
    playChipNote(ctx, master, NOTE[step.bass], stepSec * 1.65, "triangle", 0.24);
  }

  stepIndex = (stepIndex + 1) % PATTERN.length;
}

export function startChristmasBgm() {
  if (typeof window === "undefined") return;
  if (!ctx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    ctx = new AudioCtx();
    master = ctx.createGain();
    master.gain.setValueAtTime(0.28, ctx.currentTime);
    master.connect(ctx.destination);
  }

  if (ctx.state === "suspended") {
    ctx.resume().catch(() => {});
  }

  if (playing) return;
  playing = true;
  stepIndex = 0;

  if (master) {
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(0.001, ctx.currentTime);
    master.gain.linearRampToValueAtTime(0.28, ctx.currentTime + 0.25);
  }

  tick();
  timerId = window.setInterval(tick, STEP_MS);
}

export function stopChristmasBgm() {
  playing = false;
  if (timerId !== null) {
    window.clearInterval(timerId);
    timerId = null;
  }
  if (ctx && master) {
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setTargetAtTime(0.0001, now, 0.06);
  }
}
