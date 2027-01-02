// Everything kept in this browser. One key, versioned. Nothing leaves the device.
const KEY = 'dungeon-tactics:v1';
const fresh = () => ({ sound: 0.7, mute: false, fast: false, confirm: matchMedia('(pointer: coarse)').matches, seen: {}, trip: null, best: null, wins: 0, runs: 0, endings: [], met: [], before: {}, length: '', where: 'mill', depth: null, keepsake: '', done: {} });
export let save = fresh();
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && typeof s === 'object') save = { ...fresh(), ...s }; } catch { /* storage blocked: play without saving */ }
export function keep() { try { localStorage.setItem(KEY, JSON.stringify(save)); return true; } catch { return false; } }
export function wipe() { Object.assign(save, fresh()); keep(); }
