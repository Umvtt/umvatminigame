import { useSyncExternalStore } from "react";
import { readJSON, writeJSON } from "./storage";

/**
 * Tiny synthesized sound effects (Web Audio, no files). Off by default and always quiet;
 * the player turns them on from the header. The preference is saved locally.
 */
export type Sound =
  | "tap" | "tick" | "blip" | "success" | "milestone" | "thud" | "whoosh" | "ding" | "shh" | "reveal" | "chord";

const KEY = "doodad:sound";
let enabled = readJSON<boolean>(KEY, false);
const subs = new Set<() => void>();
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noise: AudioBuffer | null = null;

function audio() {
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function tone(freq: number, at: number, dur: number, vol: number, type: OscillatorType = "sine", glideTo?: number) {
  const c = audio();
  if (!c || !master) return;
  const t = c.currentTime + at;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function hiss(dur: number, vol: number, from: number, to: number) {
  const c = audio();
  if (!c || !master) return;
  if (!noise) {
    noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t = c.currentTime;
  const src = c.createBufferSource();
  src.buffer = noise;
  const f = c.createBiquadFilter();
  f.type = "bandpass";
  f.frequency.setValueAtTime(from, t);
  f.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.3);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(master);
  src.start(t);
  src.stop(t + dur + 0.05);
}

const RECIPES: Record<Sound, () => void> = {
  tap: () => tone(520, 0, 0.06, 0.05, "triangle"),
  tick: () => tone(1400, 0, 0.03, 0.025, "square"),
  blip: () => tone(660, 0, 0.08, 0.05, "sine", 760),
  success: () => { tone(660, 0, 0.16, 0.05); tone(990, 0.09, 0.22, 0.05); },
  milestone: () => { tone(523, 0, 0.14, 0.045); tone(659, 0.08, 0.14, 0.045); tone(784, 0.16, 0.3, 0.05); },
  chord: () => { tone(392, 0, 0.9, 0.035); tone(494, 0.04, 0.9, 0.03); tone(587, 0.08, 1, 0.03); tone(784, 0.14, 1.1, 0.025); },
  thud: () => tone(150, 0, 0.22, 0.09, "sine", 55),
  whoosh: () => hiss(0.32, 0.05, 400, 2400),
  ding: () => { tone(1318, 0, 1.1, 0.04); tone(1046, 0.18, 1.3, 0.035); },
  shh: () => hiss(0.4, 0.018, 3000, 1800),
  reveal: () => { tone(880, 0, 0.05, 0.03, "triangle"); tone(1100, 0.06, 0.05, 0.03, "triangle"); tone(1320, 0.12, 0.12, 0.035, "triangle"); },
};

export function play(name: Sound) {
  if (!enabled || typeof window === "undefined") return;
  try {
    RECIPES[name]();
  } catch {
    /* audio is decoration; never let it break a game */
  }
}

export function setSoundEnabled(on: boolean) {
  enabled = on;
  writeJSON(KEY, on);
  subs.forEach((f) => f());
  if (on) play("blip");
}

export function useSoundEnabled() {
  return useSyncExternalStore(
    (cb) => { subs.add(cb); return () => subs.delete(cb); },
    () => enabled,
    () => false,
  );
}

/**
 * A musical note for games that are about sound (Echo, Low to High). These play even when
 * sound effects are off, because the player asked for them by pressing a button.
 */
export function playNote(freq: number, dur = 0.4, vol = 0.07, type: OscillatorType = "triangle") {
  tone(freq, 0, dur, vol, type);
}
