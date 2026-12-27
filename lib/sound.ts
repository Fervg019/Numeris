export type Sfx =
  | "tap"
  | "tick"
  | "paper"
  | "step"
  | "good"
  | "soft"
  | "missed"
  | "turn"
  | "finish";

const KEY = "numeris.sound";

let ctx: AudioContext | null = null;
let enabled: boolean | null = null;
let noiseBuffer: AudioBuffer | null = null;
/* Each play shifts the pitch by up to 3%, so repeated sounds do not wear thin. */
let pitch = 1;

/* Sound starts off: many students practise in quiet rooms. */
function readEnabled(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(KEY) === "on";
  } catch {
    return false;
  }
}

export function isSoundOn(): boolean {
  if (enabled === null) enabled = readEnabled();
  return enabled;
}

export function setSoundOn(on: boolean) {
  enabled = on;
  try {
    window.localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    /* private mode: sound choice stays for this page only */
  }
  window.dispatchEvent(new Event("numeris-sound"));
}

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const w = window as typeof window & { webkitAudioContext?: typeof AudioContext };
    const AC = window.AudioContext ?? w.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function tone(
  c: AudioContext,
  type: OscillatorType,
  f0: number,
  f1: number,
  at: number,
  dur: number,
  peak: number
) {
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f0 * pitch, at);
  if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(f1 * pitch, at + dur);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(peak, at + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(at);
  osc.stop(at + dur + 0.03);
}

function noise(
  c: AudioContext,
  at: number,
  dur: number,
  peak: number,
  freq: number,
  q: number
) {
  if (!noiseBuffer) {
    const length = Math.floor(c.sampleRate * 0.6);
    noiseBuffer = c.createBuffer(1, length, c.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
  }
  const src = c.createBufferSource();
  src.buffer = noiseBuffer;
  src.loop = true;
  const filter = c.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = freq * pitch;
  filter.Q.value = q;
  const gain = c.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(peak, at + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(c.destination);
  src.start(at);
  src.stop(at + dur + 0.03);
}

/** Play one short, soft interface sound. Silent when sound is turned off. */
export function playSfx(name: Sfx) {
  if (!isSoundOn()) return;
  const c = getCtx();
  if (!c) return;
  pitch = 1 + (Math.random() * 0.06 - 0.03);
  const t = c.currentTime + 0.005;

  switch (name) {
    case "tap":
      /* Soft wooden tap, about 40ms. */
      noise(c, t, 0.04, 0.018, 1100, 1.2);
      tone(c, "triangle", 380, 240, t, 0.06, 0.04);
      break;
    case "tick":
      /* Pen tick. The pitch rises with each mark awarded. */
      noise(c, t, 0.018, 0.012, 2200, 2);
      tone(c, "sine", 760, 580, t, 0.05, 0.04);
      break;
    case "paper":
      /* Paper slide for a hint, about 120ms. */
      noise(c, t, 0.12, 0.03, 1500, 0.8);
      tone(c, "sine", 330, 262, t, 0.09, 0.015);
      break;
    case "step":
      /* Pencil scratch for each worked step, about 90ms. */
      noise(c, t, 0.09, 0.022, 3000, 1.6);
      tone(c, "triangle", 900, 720, t, 0.07, 0.016);
      break;
    case "good":
      /* Two-note chime: Got it. */
      tone(c, "sine", 587.33, 587.33, t, 0.16, 0.05);
      tone(c, "sine", 880, 880, t + 0.085, 0.3, 0.042);
      tone(c, "triangle", 1174.66, 1174.66, t + 0.085, 0.22, 0.012);
      break;
    case "soft":
      /* Single neutral note: Partly. */
      tone(c, "sine", 392, 392, t, 0.18, 0.045);
      break;
    case "missed":
      /* Low soft thud, never a buzzer. */
      tone(c, "sine", 120, 68, t, 0.16, 0.055);
      noise(c, t, 0.04, 0.014, 240, 0.8);
      break;
    case "turn":
      /* Page turn: moving to the next question. */
      noise(c, t, 0.16, 0.028, 1700, 0.7);
      tone(c, "sine", 300, 235, t, 0.12, 0.016);
      break;
    case "finish":
      /* Four-note phrase: set complete. */
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        tone(c, "sine", freq, freq, t + i * 0.09, 0.55, 0.038);
      });
      tone(c, "triangle", 261.63, 261.63, t, 0.6, 0.022);
      break;
  }
}
