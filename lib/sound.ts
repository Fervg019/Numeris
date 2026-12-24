export type Sfx = "tap" | "tick" | "paper" | "good" | "soft" | "finish";

const KEY = "numeris.sound";

let ctx: AudioContext | null = null;
let enabled: boolean | null = null;
let noiseBuffer: AudioBuffer | null = null;

function readEnabled(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return window.localStorage.getItem(KEY) !== "off";
  } catch {
    return true;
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
  osc.frequency.setValueAtTime(f0, at);
  if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(f1, at + dur);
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
  filter.frequency.value = freq;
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
  const t = c.currentTime + 0.005;

  switch (name) {
    case "tap":
      noise(c, t, 0.032, 0.018, 1300, 1.1);
      tone(c, "triangle", 392, 224, t, 0.07, 0.045);
      break;
    case "tick":
      noise(c, t, 0.018, 0.012, 2200, 2);
      tone(c, "sine", 760, 580, t, 0.05, 0.04);
      break;
    case "paper":
      noise(c, t, 0.14, 0.032, 1500, 0.8);
      tone(c, "sine", 330, 262, t, 0.1, 0.016);
      break;
    case "good":
      tone(c, "sine", 587.33, 587.33, t, 0.16, 0.05);
      tone(c, "sine", 880, 880, t + 0.085, 0.3, 0.042);
      tone(c, "triangle", 1174.66, 1174.66, t + 0.085, 0.22, 0.012);
      break;
    case "soft":
      tone(c, "sine", 277.18, 220, t, 0.16, 0.045);
      noise(c, t, 0.05, 0.016, 600, 0.8);
      break;
    case "finish":
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        tone(c, "sine", freq, freq, t + i * 0.09, 0.55, 0.038);
      });
      tone(c, "triangle", 261.63, 261.63, t, 0.6, 0.022);
      break;
  }
}
