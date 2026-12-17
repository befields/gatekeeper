// Sound effects and an original synth score, made in WebAudio (no audio files).
// Each hour of the night gets its own key and tempo; the finale adds a pulse.
import { store } from './store.js';

let ac = null, sfxOn = true, musicOn = true, boothMode = false;
export const vol = (k) => Math.max(0, Math.min(100, ((store.vol || {})[k] ?? (k === 'music' ? 70 : 100)))) / 100;
export function setAudio(o) { if ('sfx' in o) sfxOn = o.sfx; if ('music' in o) musicOn = o.music; if ('booth' in o) boothMode = o.booth; if (!musicOn) music.stop(); }
export const audioState = () => ({ sfx: sfxOn, music: musicOn });
const ctx = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch { ac = null; } return ac; };

function tone(f, d, type = 'sine', v = 0.06, when = 0, slide = 0) {
  if (!sfxOn || !ctx()) return;
  const t = ac.currentTime + when, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d);
  g.gain.setValueAtTime(Math.max(0.0002, v * vol('sfx')), t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + 0.02);
}
export const sfx = {
  click: () => tone(880, 0.05, 'square', 0.03),
  place: () => { tone(330, 0.08, 'triangle', 0.08); tone(495, 0.1, 'triangle', 0.06, 0.06); },
  cable: () => tone(220, 0.18, 'sawtooth', 0.04, 0, 440),
  cut: () => tone(300, 0.25, 'square', 0.05, 0, 80),
  packet: () => tone(1320, 0.04, 'sine', 0.025),
  ok: () => { tone(660, 0.1, 'triangle', 0.07); tone(990, 0.16, 'triangle', 0.07, 0.09); },
  fail: () => { tone(220, 0.22, 'square', 0.05); tone(165, 0.3, 'square', 0.05, 0.12); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.07, i * 0.11)),
  alarm: () => { tone(880, 0.12, 'square', 0.04); tone(660, 0.12, 'square', 0.04, 0.14); },
  block: () => tone(140, 0.18, 'sawtooth', 0.06, 0, 70),
  hit: () => tone(110, 0.25, 'square', 0.06, 0, 55),
};

// The score: Dm – B♭ – F – C at 96–126 bpm, pad + bass + arpeggio + soft hat.
const N = (n) => 440 * Math.pow(2, (n - 69) / 12);
const HOUR_KEYS = { 0: [-2, 96], 1: [0, 100], 2: [2, 104], 3: [-3, 98], 4: [5, 108], 5: [3, 112], 6: [-1, 106], 7: [-5, 102], 8: [0, 126] };
export const music = (() => {
  let timer = null, gain = null, step = 0, next = 0, STEP = 0.15, TR = 0, paused = false, drive = false, hour = 0;
  const ROOTS = [38, 34, 41, 36], ARP = [0, 7, 12, 15, 12, 7, 3, 7];
  function note(f, t, d, type, v) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + Math.min(0.04, d / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(gain); o.start(t); o.stop(t + d + 0.05); }
  function hat(t, v) { const len = Math.floor(ac.sampleRate * 0.025), b = ac.createBuffer(1, len, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len); const s = ac.createBufferSource(), g = ac.createGain(); g.gain.value = v; s.buffer = b; s.connect(g).connect(gain); s.start(t); }
  function tick() {
    if (!ac || paused || !gain) return;
    while (next < ac.currentTime + 0.15) {
      const bar = Math.floor(step / 16) % 4, s = step % 16, root = ROOTS[bar] + TR;
      if (s === 0) { note(N(root + 24), next, STEP * 15, 'sine', 0.035); note(N(root + 27 + (bar === 1 || bar === 3 ? 1 : 0)), next, STEP * 15, 'sine', 0.025); note(N(root + 31), next, STEP * 15, 'sine', 0.022); }
      if (s % 4 === 0) note(N(root), next, STEP * 3.2, 'triangle', 0.1);
      if (drive && s % 4 === 2) note(N(root + 12), next, STEP * 1.2, 'triangle', 0.05);
      if (s % 2 === 1 || drive) note(N(root + 36 + ARP[(step >> (drive ? 0 : 1)) % 8]), next, STEP * 0.9, 'square', drive ? 0.014 : 0.01);
      if (s % 4 === 2 || (drive && s % 2)) hat(next, 0.03);
      next += STEP; step++;
    }
  }
  const mvol = () => (boothMode ? 0.4 : 0.85) * vol('music');
  return {
    start(h = hour) {
      hour = h; if (!musicOn || !ctx()) return;
      const [tr, bpm] = HOUR_KEYS[h] || HOUR_KEYS[0]; TR = tr; STEP = 60 / bpm / 4; drive = h === 8;
      if (timer) return;
      gain = ac.createGain(); gain.gain.value = mvol(); gain.connect(ac.destination); next = ac.currentTime + 0.05; step = 0; paused = false; timer = setInterval(tick, 30);
    },
    retune(h) { hour = h; if (timer) { const [tr, bpm] = HOUR_KEYS[h] || HOUR_KEYS[0]; TR = tr; STEP = 60 / bpm / 4; drive = h === 8; } else this.start(h); },
    stop() { if (timer) clearInterval(timer); timer = null; if (gain) { try { gain.disconnect(); } catch {} gain = null; } },
    pause(p) { paused = p; if (!p && ac) next = ac.currentTime + 0.05; if (gain) gain.gain.value = p ? 0 : mvol(); },
    setVol() { if (gain && !paused) gain.gain.value = mvol(); },
    on: () => !!timer,
  };
})();
