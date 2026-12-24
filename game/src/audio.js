// audio.js — tiny WebAudio synth: no audio files, everything is oscillators.
// A soft plucked-string loop for the vale, plus one-shots for pickups,
// quest chimes, the buggy engine and the Sky Bell.

let ctx = null;
let master = null;
let engineNodes = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  startMusic();
}

function tone(freq, dur, type = 'sine', vol = 0.2, when = 0, slide = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(vol, t + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

// A gentle pentatonic wander, one pluck every 420 ms, never twice the same.
const SCALE = [261.6, 293.7, 329.6, 392.0, 440.0, 523.3, 587.3];
let noteIdx = 3;
function startMusic() {
  setInterval(() => {
    if (!ctx || document.hidden) return;
    noteIdx = Math.max(0, Math.min(SCALE.length - 1,
      noteIdx + [0, 1, -1, 2, -2][Math.floor(Math.random() * 5)]));
    tone(SCALE[noteIdx], 0.9, 'triangle', 0.055);
    if (Math.random() < 0.3) tone(SCALE[noteIdx] / 2, 1.4, 'sine', 0.045);
  }, 430);
}

export const sfx = {
  coin() { tone(988, 0.12, 'square', 0.06); tone(1319, 0.22, 'square', 0.06, 0.07); },
  heart() { tone(659, 0.2, 'sine', 0.14); tone(880, 0.3, 'sine', 0.14, 0.1); },
  shard() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.5, 'triangle', 0.14, i * 0.09)); },
  quest() { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.7, 'triangle', 0.16, i * 0.12)); },
  talk() { tone(440, 0.09, 'sine', 0.08); tone(554, 0.12, 'sine', 0.08, 0.08); },
  swing() { tone(900, 0.16, 'sawtooth', 0.05, 0, -620); },
  hurt() { tone(220, 0.25, 'sawtooth', 0.12, 0, -110); },
  pop() { tone(520, 0.14, 'sine', 0.16, 0, 380); },
  bell() {
    tone(196, 2.6, 'sine', 0.28);
    tone(392, 2.0, 'sine', 0.14);
    tone(587, 1.4, 'sine', 0.07);
  },
  beacon() { [262, 392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.9, 'triangle', 0.15, i * 0.14)); },
  honk() { tone(370, 0.28, 'square', 0.09); tone(466, 0.28, 'square', 0.07); },
  door() { tone(180, 0.12, 'square', 0.08, 0, 90); },
  fanfare() {
    [523, 523, 523, 659, 784, 1047].forEach((f, i) =>
      tone(f, i === 5 ? 1.4 : 0.32, 'triangle', 0.18, i * 0.17));
  },
};

// The buggy engine: a low putter whose pitch follows speed.
export function setEngine(on, speedRatio = 0) {
  if (!ctx) return;
  if (on && !engineNodes) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.value = 55;
    gain.gain.value = 0.035;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    osc.connect(filter).connect(gain).connect(master);
    osc.start();
    engineNodes = { osc, gain };
  } else if (!on && engineNodes) {
    engineNodes.gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.2);
    const dead = engineNodes;
    setTimeout(() => dead.osc.stop(), 260);
    engineNodes = null;
  } else if (on && engineNodes) {
    engineNodes.osc.frequency.value = 55 + speedRatio * 95;
  }
}
