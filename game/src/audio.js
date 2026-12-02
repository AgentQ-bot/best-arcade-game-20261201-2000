// audio.js — tiny synthesized sound effects; no audio files, no network.
let ctx = null;

function ensureContext() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function blip(freqFrom, freqTo, seconds, type, gainValue) {
  const audio = ensureContext();
  if (!audio) return;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  const now = audio.currentTime;
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), now + seconds);
  gain.gain.setValueAtTime(gainValue, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
  osc.connect(gain).connect(audio.destination);
  osc.start(now);
  osc.stop(now + seconds);
}

export function playEvent(event) {
  switch (event.type) {
    case 'shoot': blip(880, 420, 0.07, 'square', 0.05); break;
    case 'hit': blip(300, 180, 0.05, 'square', 0.06); break;
    case 'kill': blip(520, 90, 0.16, 'sawtooth', 0.1); break;
    case 'orb': blip(660, 1320, 0.1, 'sine', 0.09); break;
    case 'nearmiss': blip(990, 1560, 0.09, 'triangle', 0.09); break;
    case 'dash': blip(240, 720, 0.12, 'triangle', 0.07); break;
    case 'hurt': blip(200, 50, 0.3, 'sawtooth', 0.14); break;
    case 'wave': blip(440, 880, 0.22, 'triangle', 0.1); break;
    case 'gameover': blip(392, 65, 0.7, 'sawtooth', 0.12); break;
    default: break;
  }
}
