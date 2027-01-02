// Short sounds of wood, iron, water and fire made from filtered noise and struck tones. No files.
import { save } from './save.js';
let ac = null, out = null, noise = null; const last = {};
export function wake() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
  ac = new A(); out = ac.createGain(); const c = ac.createDynamicsCompressor(); out.connect(c); c.connect(ac.destination); level();
  noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
export function level() { if (out) out.gain.value = save.mute ? 0 : save.sound * 0.8; }
export function sleep() { if (ac && ac.state === 'running') ac.suspend(); }
function puff(f, q, len, vol, type = 'bandpass', to = f, at = 0) {
  const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noise; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random() * 0.8); s.stop(t + len + 0.02);
}
function knock(f, to, len, vol, at = 0, type = 'sine') {
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type;
  o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g); g.connect(out); o.start(t); o.stop(t + len + 0.02);
}
const S = {
  step: e => { for (let i = 0; i < Math.min(6, e.n || 1); i++) { knock(190 + Math.random() * 40, 90, 0.05, 0.16, i * 0.13); puff(1200, 1, 0.03, 0.08, 'bandpass', 500, i * 0.13); } },
  swing: () => puff(500, 1.2, 0.13, 0.25, 'bandpass', 1900), throw: () => puff(900, 1, 0.2, 0.2, 'bandpass', 2300),
  harm: e => { const n = e.n || 1; puff(700, 0.8, 0.1, 0.5, 'lowpass', 140); knock(170 - Math.min(80, n * 15), 50, 0.15 + n * 0.02, 0.6); },
  guard: () => { for (const [f, v] of [[640, 0.2], [1010, 0.12], [1630, 0.06]]) knock(f, f * 0.99, 0.22, v); },
  bump: () => { knock(120, 55, 0.12, 0.6); puff(420, 1, 0.08, 0.4, 'lowpass', 150); }, die: () => { for (let i = 0; i < 5; i++) knock(260 + Math.random() * 300, 120, 0.06, 0.25, i * 0.035); knock(90, 40, 0.3, 0.5); },
  pit: () => puff(1000, 1, 0.6, 0.35, 'bandpass', 120), burst: () => { puff(1100, 0.5, 0.5, 0.8, 'lowpass', 60); knock(80, 30, 0.4, 0.8); },
  fire: () => { puff(600, 0.7, 0.4, 0.35, 'bandpass', 1500); for (let i = 0; i < 5; i++) puff(2600, 3, 0.02, 0.2, 'bandpass', 1500, Math.random() * 0.3); },
  water: () => { puff(900, 0.6, 0.35, 0.3, 'lowpass', 300); for (let i = 0; i < 4; i++) knock(400 + Math.random() * 500, 900, 0.05, 0.06, i * 0.05); },
  shock: () => { for (let i = 0; i < 6; i++) puff(3000 + Math.random() * 2000, 3, 0.03, 0.35, 'highpass', 1500, i * 0.028); knock(110, 60, 0.15, 0.3); },
  cold: () => { for (let i = 0; i < 6; i++) knock(2400 + Math.random() * 1500, 2300, 0.09, 0.05, i * 0.03); puff(4000, 1, 0.3, 0.15, 'highpass', 6000); },
  heal: () => { knock(392, 390, 0.35, 0.12); knock(588, 586, 0.4, 0.09, 0.07); }, bell: () => { for (const [f, v, l] of [[523, 0.16, 0.9], [1100, 0.08, 0.6], [1640, 0.05, 0.4]]) knock(f, f * 0.998, l, v); },
  stone: () => { puff(240, 0.7, 0.35, 0.6, 'lowpass', 90); for (let i = 0; i < 4; i++) knock(130 + Math.random() * 90, 70, 0.06, 0.25, i * 0.05); },
  grind: () => { puff(160, 0.8, 0.7, 0.8, 'lowpass', 70); for (let i = 0; i < 5; i++) knock(90 + i * 8, 60, 0.1, 0.4, i * 0.09); },
  gust: () => { puff(500, 0.8, 0.7, 0.4, 'bandpass', 1500); puff(1400, 1.5, 0.5, 0.14, 'bandpass', 600, 0.1); }, crack: () => { for (let i = 0; i < 4; i++) knock(1500 + Math.random() * 900, 500, 0.05, 0.16, i * 0.03); puff(2600, 1.2, 0.22, 0.3, 'bandpass', 700); },
  mill: () => { knock(62, 40, 0.8, 0.9); puff(180, 0.7, 0.8, 0.6, 'lowpass', 60); }, tap: () => knock(300, 210, 0.03, 0.13), round: () => knock(150, 90, 0.12, 0.35), coin: () => { knock(1900, 1880, 0.12, 0.08); knock(2500, 2480, 0.16, 0.06, 0.05); },
};
export function play(k, e = {}) { if (!ac || save.mute || save.sound <= 0 || !S[k]) return; const t = ac.currentTime; if (last[k] && t - last[k] < 0.04) return; last[k] = t; S[k](e); }
const EL = { fire: 'fire', water: 'water', cold: 'cold', shock: 'shock' };
export function react(e, skill) {
  if (e.k === 'walk') play('step', { n: e.path.length - 1 }); else if (e.k === 'use') play(EL[skill.el] || (skill.fx.ready || skill.id === 'toll' ? 'bell' : skill.range[1] > 1 ? 'throw' : 'swing')); else if (e.k === 'blaze') play('fire'); else if (e.k === 'ground') play(e.crack ? 'crack' : 'step', { n: 1 }); else if (e.k === 'raise') play('stone'); else if (e.k === 'give' && e.c === 'frozen') play('cold'); else if (e.k === 'nip') play('swing'); else play(e.k, e);
}
