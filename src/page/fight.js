// Runs one fight on screen: selecting, moving, aiming, previews, undo and the end of the turn. The rules decide everything.
import { SKILLS, KIND, CONDITION, GROUND_NAME, GROUND as T } from '../rules/data.js';
import { createBattle, clone, reach, targets, tossSpots, shape, doMove, doSkill, endTurn, forecast, foresee, living, byId, unitAt, canAct, canMove, at, planTiles, lineTiles, tell, blow, ALONE } from '../rules/battle.js';
import { V, load, push, busy, resync, pick, fit, short } from './board.js';
import { portrait } from './world.js'; import { save } from './save.js'; import { play } from './sound.js';
const $ = s => document.querySelector(s), ui = $('#ui');
export const F = { on: false, B: null, sel: 0, skill: null, first: -1, undo: [], done: null, title: '', armed: -1, ended: false };
export const hooks = { menu() {}, changed() {}, did() {}, say() {} };
export function begin(setup, { title = '', done, area = 0, B = null, hint = '' } = {}) {
  F.B = B || createBattle(setup); F.on = true; F.done = done; F.title = title; F.undo = []; F.skill = null; F.first = F.armed = -1; F.ended = false; F.hint = hint; V.area = area; V.fast = save.fast; load(F.B); F.sel = V.sel = living(F.B, 0)[0]?.id || 0; build(); let tall = 0; const first = F.sel; for (const u of living(F.B, 0)) { F.sel = u.id; bar(true); tall = Math.max(tall, ui.querySelector('.bar').offsetHeight); } F.sel = first; V.cards = tall; refresh(); fit();
}
export function leave() { F.on = false; F.B = null; V.B = null; V.queue.length = 0; ui.innerHTML = ''; }
// The panel is built once per fight and then updated in place, so taps never land on a replaced button.
function build() {
  const P = F.B.units.filter(u => u.side === 0);
  ui.innerHTML = `<div class="party">${P.map(u => `<button class="mem" data-u="${u.id}"><canvas></canvas><span><b>${KIND[u.k].name}</b><span class="hp"><i></i><u></u></span><small></small></span></button>`).join('')}</div>
  <div class="top"><span class="t"></span><button data-a="undo">Undo</button><button data-a="menu">Menu</button></div><div class="info" hidden></div><div class="bar"></div><div class="end"><button data-a="hint">Hint</button><button class="main" data-a="end">End turn</button></div>`;
  const bar = ui.querySelector('.bar'); new ResizeObserver(() => ui.style.setProperty('--bar', bar.offsetHeight + 'px')).observe(bar);   // on a phone the tip sits just above the skill cards, however tall they are
  P.forEach((u, i) => portrait(ui.querySelectorAll('.mem canvas')[i], u.k));
}
const setText = (e, t) => { if (e.textContent !== t) e.textContent = t; };
export function refresh() {
  const B = F.B; if (!B || !F.on) return; const mine = B.phase === 'party' && !B.over && !busy();
  const fc = mine ? foresee(B) : null; V.forecast = fc && new Map(living(B, 0).map(u => { const a = byId(fc, u.id); return [u.id, a.hp]; }).filter(([id, hp]) => hp < byId(B, id).hp));
  for (const b of ui.querySelectorAll('.mem')) { const u = byId(B, +b.dataset.u), v = V.u.get(u.id), hp = Math.max(0, busy() ? v?.hp ?? u.hp : u.hp), af = V.forecast?.get(u.id) ?? hp; b.classList.toggle('on', u.id === F.sel); b.classList.toggle('done', u.hp <= 0 || (u.acted && u.moved)); b.querySelector('i').style.width = 100 * Math.min(hp, af) / u.max + '%'; b.querySelector('u').style.width = 100 * Math.max(0, hp - af) / u.max + '%'; setText(b.querySelector('small'), hp <= 0 ? 'Down' : (mine && af < hp ? `${hp} → ${Math.max(0, af)} ` : `${hp}/${u.max} `) + (!mine ? '' : u.c.frozen ? 'frozen' : u.c.rooted && !u.acted ? 'rooted, can act' : u.c.rooted ? 'rooted' : u.moved && u.acted ? 'done' : u.moved ? 'can act' : u.acted ? 'can move' : 'ready')); }
  const w = B.waves.length ? `, ${B.waves.length} more coming` : B.alone ? B.alone >= ALONE ? ', the last one runs off after this round' : ', the last one runs off in 2 rounds' : ''; setText(ui.querySelector('.top .t'), `${innerWidth < 760 ? 'Round' : F.title + ' · round'} ${B.round}${(innerWidth < 760 || short()) && B.round >= B.limit ? `, mill −${B.round + 1 - B.limit} each` : B.round > B.limit ? ` (the mill is awake: ${B.round + 1 - B.limit} damage to everyone next round)` : B.round === B.limit ? ' (the mill wakes next round: 1 damage to everyone)' : B.round > B.limit - 3 ? ` (the mill wakes after round ${B.limit})` : ''}${w}`);
  ui.querySelector('[data-a=undo]').disabled = !mine || !F.undo.length; ui.querySelector('[data-a=end]').disabled = !mine; ui.querySelector('[data-a=hint]').disabled = !mine;
  const left = living(B, 0).filter(u => canAct(u)).length; ui.querySelector('[data-a=end]').classList.toggle('calm', left > 0); setText(ui.querySelector('[data-a=end]'), mine && left ? `End turn (${left} can act)` : 'End turn'); bar(mine); aim(); info();
}
// Says why a hit is stronger than usual right now
const boost = (u, s) => { if (!SKILLS[s].fx.hit) return ''; const m = u.mods, why = [m.full && u.hp >= u.max && 'full health', m.low && u.hp * 2 <= u.max && 'half health or less', u.c.driven && 'driven on'].filter(Boolean); return why.length ? ` <b class="ok">+${(m.full && u.hp >= u.max ? m.full : 0) + (m.low && u.hp * 2 <= u.max ? m.low : 0) + (u.c.driven ? 1 : 0)}: ${why.join(', ')}.</b>` : ''; };
function bar(mine) {
  const u = byId(F.B, F.sel), el = ui.querySelector('.bar'); if (!u) return;
  if (el.dataset.u !== String(u.id) + u.skills + F.B.round + u.hp + !!u.c.driven) { el.dataset.u = String(u.id) + u.skills + F.B.round + u.hp + !!u.c.driven; el.innerHTML = u.skills.map((s, i) => `<button class="sk" data-s="${s}"><b>${SKILLS[s].name}</b><em></em><span>${tell(F.B, u, s)}${boost(u, s)}</span></button>`).join(''); }
  for (const b of el.children) { const s = b.dataset.s, cd = u.cd[s] || 0; b.disabled = !mine || !canAct(u) || cd > 0; b.classList.toggle('on', F.skill === s); setText(b.querySelector('em'), (cd > 90 ? 'Used up' : cd > 0 ? `Back in round ${F.B.round + cd}` : SKILLS[s].cd > 90 ? 'Once a fight' : SKILLS[s].cd ? `Every ${SKILLS[s].cd + 1} rounds` : 'Every round') + span(SKILLS[s], u)); }
}
const span = (s, u) => { const a = s.range[0], b = s.range[1] + (s.range[1] > 1 && u.mods.reach || 0); return s.aim === 'self' ? s.area === 'one' ? ' · self' : ' · around' : s.area.startsWith('line') || s.area === 'cone' || s.area === 'sweep' ? ' · in front' : b === 1 ? ' · reach 1' : ` · reach ${a > 1 ? a + '–' : ''}${b}`; };
// What a creature's shown attack will really do to the person it is aimed at, height included
const real = (B, u, q) => { const o = q.who && byId(B, q.who), i = o ? at(B, o.x, o.y) : -1; return o?.hp > 0 && SKILLS[q.skill].fx.hit && SKILLS[q.skill].range[1] > 1 ? blow(B, u, SKILLS[q.skill].fx, i, o) : null; }, aimed = (B, u, q) => q.who && byId(B, q.who)?.hp > 0 ? ` At your ${KIND[byId(B, q.who).k].name}.` : '';
function aim() {
  const B = F.B, u = byId(B, F.sel); V.sel = F.sel; V.marks = V.preview = null; if (!u || busy() || B.over || B.phase !== 'party') return;
  if (F.skill) { const t = F.first >= 0 ? tossSpots(B, u, F.skill) : targets(B, u, F.skill); V.marks = { tiles: new Set(t), color: '#ffcf6a' }; const h = toward(u, F.armed >= 0 ? F.armed : V.hover); if (V.marks.tiles.has(h)) preview(u, h); }
  else if (canMove(u)) V.marks = { tiles: new Set([...reach(B, u)].filter(([i, r]) => !r.pass && i !== at(B, u.x, u.y)).map(([i]) => i)), color: '#7fc8ff', move: true };
}
// A skill that only needs a direction also accepts a click on anything along it
function toward(u, i) { const M = V.marks?.tiles; if (!M || M.has(i) || i < 0 || !F.skill || SKILLS[F.skill].aim !== 'dir') return i; return [...M].find(t => shape(F.B, u, F.skill, t).includes(i)) ?? i; }
function preview(u, i) {
  const B = F.B, s = SKILLS[F.skill]; if (s.area === 'toss' && F.first < 0) { V.preview = { tiles: [i] }; return; }
  const C = clone(B); if (!doSkill(C, u.id, F.skill, F.first >= 0 ? F.first : i, F.first >= 0 ? i : -1)) return;
  let freed = ''; const fell = new Set(), hp = new Map(), arrows = []; const after = C.over ? C : foresee(C);
  for (const o of B.units) { if (o.hp <= 0) continue; const c = byId(C, o.id), e = o.side === 0 ? byId(after, o.id) : c; if (e.hp !== o.hp) hp.set(o.id, e.hp); else if (o.side === 0) hp.set(o.id, o.hp); if (c.x !== o.x || c.y !== o.y || c.fell) arrows.push([o.x, o.y, c.x, c.y, c.fell]); if (c.fell) fell.add(o.id); if (o.side === 1 && o.c.frozen && !c.c.frozen && c.hp > 0 && o.plan) freed = KIND[o.k].name; }
  V.preview = { tiles: F.first >= 0 ? [i] : shape(B, u, F.skill, i), hp, arrows, freed, fell };
}
// Where a delver's coming damage is from
function why(B, u) { if (B.over || B.phase !== 'party' || busy()) return ''; const a = u.hp - byId(foresee(B), u.id).hp; if (a <= 0) return ''; const F = clone(B); F.limit = 99; const hits = u.hp - byId(forecast(F), u.id).hp, m = Math.min(a - Math.min(a, hits), Math.max(0, B.round + 1 - B.limit)), rush = a - Math.max(0, hits) - m, G = clone(B); G.ev = []; endTurn(G); const who = [...new Set(G.ev.filter(e => e.k === 'nip' && e.to === u.id).map(e => 'the ' + KIND[byId(G, e.id).k].name))].join(' and ') || 'something', L = [hits > 0 && `${hits} from what is shown now`, m > 0 && `${m} from the mill`, rush > 0 && `${rush} from ${who} rushing in at the start of the round`].filter(Boolean); return `<p class="warn">Will lose ${a} before your next turn: ${L.join(', ')}.</p>`; }
const slope = (B, u, q) => { const o = byId(B, q.who), d = o ? B.z[at(B, u.x, u.y)] - B.z[at(B, o.x, o.y)] : 0; return !d || !SKILLS[q.skill].fx.hit ? '' : d > 0 ? ' Hits 1 harder from above.' : ' Hits 1 softer from below.'; };
// Everything about to happen on one tile, by name
function coming(B, i, u) { if (B.over || B.phase !== 'party' || busy() || u?.side === 1) return []; const L = []; for (const e of B.units) if (e.side === 1 && e.hp > 0 && e.plan && !e.c.frozen && !e.c.stunned) for (const q of [e.plan, e.plan.more]) if (q && planTiles(B, e, q).includes(i)) { const f = SKILLS[q.skill].fx, n = KIND[e.k].name.replace(/^The /, 'the '); L.push(f.spawn ? `a new ${KIND[f.spawn].name} from ${n}, unless somebody stands here` : f.hit ? `${blow(B, e, f, i, u)} from ${n} (${SKILLS[q.skill].name})` : `${SKILLS[q.skill].name} from ${n}`); } if (B.line && lineTiles(B).includes(i)) L.push(`${B.grind} from the wheel`); return L; }
function info() {
  const el = ui.querySelector('.info'), B = F.B, i = V.hover; if (!el) return; const u = i >= 0 ? unitAt(B, i % B.w, (i / B.w) | 0) : null; V.focus = u?.side === 1 ? u.id : 0; let h = '';
  if (u && (u.id !== F.sel || !F.skill)) { const K = KIND[u.k], s = u.plan && SKILLS[u.plan.skill]; h = `<b>${K.name}</b><p class="dim">${u.hp}/${u.max} health${u.guard ? `, blocks ${u.guard}` : ''}${u.side === 1 ? `, moves ${u.move}` : ''}</p>`; if (u.side === 1) h += u.c.frozen || u.c.stunned ? '<p class="ok">Will lose its attack.</p>' : s ? `<p class="warn"><b>${s.name}.</b> ${tell(B, u, u.plan.skill, real(B, u, u.plan))}${aimed(B, u, u.plan)}</p><p class="dim">Acts ${ord(u)}. ${u.plan.who ? SKILLS[u.plan.skill].range[1] > 1 ? `Stays with its target. Break its line of sight, or get more than ${SKILLS[u.plan.skill].range[1]} tiles away.${slope(B, u, u.plan)}` : 'Chases its target up to 2 tiles. Shove it away, block it or stop it.' : 'Aimed at the ground: step out, or move it and the attack moves too.'}</p>${u.plan.more ? `<p class="warn">Then <b>${SKILLS[u.plan.more.skill].name}.</b> ${tell(B, u, u.plan.more.skill, real(B, u, u.plan.more))}${aimed(B, u, u.plan.more)}</p>` : ''}` : '<p class="dim">Not attacking this round.</p>'; if (u.side === 0) h += why(B, u); if (K.note) h += `<p>${K.note}</p>`; const T2 = [K.boss && 'Cannot be stunned, and ice only roots it in place.', K.fireproof && 'Fire and molten metal do nothing to it.', K.heavy && 'Heavy: pushes and pulls move it 1 less.', K.fly && !K.note && 'Flies.'].filter(Boolean).join(' '); if (T2) h += `<p>${T2}</p>`; if (K.bursts) h += `<p>Bursts for ${K.bursts} around it when broken.</p>`; for (const c in u.c) if (CONDITION[c]) h += `<p>${CONDITION[c]}</p>`; }
  else if (i >= 0) { const g = B.g[i], N = { ...Object.fromEntries([0, 1, 2, 3].map(k => [T.east + k, 'After everyone has acted, it carries whoever stands on it 1 tile along the arrows.'])), [T.wall]: 'Solid. Drawn low so you can see behind it. Shove a creature into it for 1 damage.', [T.water]: 'Slow to cross. Carries shocks, freezes to ice.', [T.oil]: 'The whole pool catches fire at once.', [T.ice]: 'Anything shoved here keeps sliding.', [T.pit]: 'Shove a creature in and it is gone. A boss takes 5 and climbs out, a delver takes 4.', [T.bramble]: 'Slow, and 1 damage to stop in. Burns away.', [T.lava]: '3 damage and burning.' }; if (g || B.fire[i] || B.z[i]) h = `<b>${B.fire[i] ? 'Fire' : GROUND_NAME[g]}</b><p class="dim">${g === T.pit ? '' : `Height ${B.z[i]}. `}${B.fire[i] ? `Burns for ${B.fire[i]} more.` : N[g] || 'Hits aimed downhill do 1 more.'}</p>`; }
  if (V.preview?.freed) h += `<p class="warn">This breaks the ice: the ${V.preview.freed} will attack after all.</p>`; if (i >= 0) { const L = coming(B, i, u); if (L.length) h = (h || '<b>Stone</b>') + `<p class="warn">Coming here: ${L.join(', ')}.</p>`; } const sk = F.skill || F.peek; if (short() && sk && (!h || !u)) h = `<b>${SKILLS[sk].name}</b><p>${tell(B, byId(B, F.sel), sk)}${boost(byId(B, F.sel), sk)}</p>` + h; if (!h && F.hint) h = `<p>${F.hint}</p>`; if (el.dataset.h !== h) { el.dataset.h = h; el.innerHTML = h; } el.hidden = !h;
}
const ord = u => { const n = F.B.units.filter(q => q.side === 1 && q.hp > 0 && q.plan).indexOf(u) + 1; return ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'][n - 1] || n + 'th'; };
function act(f) { const B = F.B; B.ev = []; const r = f(B); const ev = B.ev; B.ev = null; if (r === false) return false; push(ev, B); return true; }
export function moveTo(i) { const back = clone(F.B); if (!act(B => doMove(B, F.sel, i))) return false; const calm = !['hp', 'c'].some(k => F.B.units.some((u, q) => JSON.stringify(u[k]) !== JSON.stringify(back.units[q]?.[k]))); if (F.B.g.every((g, q) => g === back.g[q])) F.undo.push(back); hooks.did('move'); refresh(); return calm || true; }
export function useSkill(i, i2 = -1) { const id = F.skill; if (!act(B => doSkill(B, F.sel, id, i, i2))) return false; F.undo = []; F.skill = null; F.first = F.armed = -1; hooks.did('use'); refresh(); return true; }
export function undo() { if (!F.undo.length || busy()) return; F.B = V.B = F.undo.pop(); F.skill = null; F.armed = -1; resync(); refresh(); play('tap'); hooks.changed(); }
export function finishTurn() { if (busy() || F.B.over || F.B.phase !== 'party') return; F.skill = null; F.first = F.armed = -1; F.undo = []; act(B => endTurn(B)); hooks.did('end'); refresh(); }
export function choose(id) { const u = byId(F.B, id); if (!u || u.side || u.hp <= 0) return; F.sel = id; F.skill = null; F.first = F.armed = -1; play('tap'); refresh(); }
// Shows how far a skill goes, while its card is pointed at or after it finds nothing to aim at
let peeking = 0; function peek(s, ms = 0) { clearTimeout(peeking); const B = F.B, u = B && byId(B, F.sel); V.span = F.peek = null; if (!s || !u || u.hp <= 0) return; const [a, b0] = SKILLS[s].range, b = b0 + (b0 > 1 && u.mods.reach || 0); if (SKILLS[s].aim === 'self') return; const line = SKILLS[s].area === 'bolt' || SKILLS[s].area === 'charge', out = new Set(); for (let i = 0; i < B.g.length; i++) { const x = Math.abs(i % B.w - u.x), y = Math.abs(((i / B.w) | 0) - u.y), d = x + y; if (d >= a && d <= b && B.g[i] !== T.wall && (!line || !x || !y)) out.add(i); } V.span = out; F.peek = s; if (ms) peeking = setTimeout(() => { V.span = F.peek = null; info(); }, ms); }
ui.addEventListener('pointerover', e => { const b = e.pointerType === 'mouse' && e.target.closest('.sk'); if (F.on) peek(b ? b.dataset.s : null); }); ui.addEventListener('pointerleave', () => peek(null));
export function arm(s) { const u = byId(F.B, F.sel); if (!u || !canAct(u) || (u.cd[s] || 0) > 0 || busy()) return; F.skill = F.skill === s ? null : s; F.first = F.armed = -1; play('tap'); if (F.skill && SKILLS[s].aim === 'self') { const i = at(F.B, u.x, u.y); if (save.confirm) F.armed = i; } refresh(); if (F.skill && !targets(F.B, u, s).length) { hooks.say(`${SKILLS[s].name}: nothing in reach. The dotted tiles are as far as it goes.`); F.skill = null; peek(s, 3000); refresh(); } }
export function tap(mx, my, touch) {
  if (!F.on || busy() || F.B.over) return; let i = pick(mx, my); V.hover = i; const B = F.B, u = byId(B, F.sel); if (i < 0) { F.skill = null; F.first = F.armed = -1; refresh(); return; }
  const o = unitAt(B, i % B.w, (i / B.w) | 0);
  if (F.skill) {
    aim(); i = toward(u, i); if (!V.marks.tiles.has(i)) { if (o?.side === 0) { choose(o.id); return; } hooks.say(`${SKILLS[F.skill].name} cannot be aimed there. Pick a gold tile, or press Esc.`); refresh(); return; }
    if (SKILLS[F.skill].area === 'toss' && F.first < 0) { F.first = i; refresh(); return; }
    if ((touch || save.confirm) && F.armed !== i) { F.armed = i; refresh(); hooks.say('Tap again to confirm'); return; }
    useSkill(F.first >= 0 ? F.first : i, F.first >= 0 ? i : -1); return;
  }
  if (o?.side === 0) { choose(o.id); return; }
  if (u && V.marks?.tiles.has(i)) { moveTo(i); return; }
  refresh();
}
export function hover(mx, my) { if (!F.on) return; const i = pick(mx, my); if (i === V.hover) return; V.hover = i; if (!busy()) { aim(); info(); } }
let was = false;
// Called every frame: notices when playback has caught up with the rules
export function tick() {
  if (!F.on) return; const b = busy(); if (b) { const n = ui.querySelectorAll('.mem'); for (const m of n) { const u = V.u.get(+m.dataset.u); if (u) m.querySelector('i').style.width = 100 * Math.max(0, u.hp) / u.max + '%'; } }
  if (was && !b) { const u = byId(F.B, F.sel); if (F.B.over) { if (!F.ended) { F.ended = true; refresh(); setTimeout(() => F.on && F.done?.(F.B), 500); } was = b; return; } if (!u || u.hp <= 0 || (u.acted && u.moved)) { const n = living(F.B, 0).find(canAct) || living(F.B, 0).find(canMove); if (n) F.sel = n.id; } refresh(); hooks.changed(); }
  was = b;
}
ui.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; if (b.dataset.u) choose(+b.dataset.u); else if (b.dataset.s) { if (F.skill === b.dataset.s && SKILLS[F.skill].aim === 'self') useSkill(at(F.B, byId(F.B, F.sel).x, byId(F.B, F.sel).y)); else arm(b.dataset.s); } else if (b.dataset.a === 'end') finishTurn(); else if (b.dataset.a === 'undo') undo(); else hooks[b.dataset.a]?.(); });
export function key(e) {
  if (!F.on) return false; const u = byId(F.B, F.sel), k = e.key.toLowerCase(); if (k >= '1' && k <= '6' && u?.skills[k - 1]) { const s = u.skills[k - 1]; if (F.skill === s && SKILLS[s].aim === 'self') useSkill(at(F.B, u.x, u.y)); else arm(s); return true; }
  if (k === 'tab') { const L = living(F.B, 0), i = L.findIndex(q => q.id === F.sel); choose(L[(i + (e.shiftKey ? L.length - 1 : 1)) % L.length].id); return true; } if (k === 'u' || (k === 'z' && (e.ctrlKey || e.metaKey))) { undo(); return true; } if (k === 'e') { finishTurn(); return true; } if (k === 'escape') { if (F.skill) { F.skill = null; F.first = F.armed = -1; refresh(); } else if (V.span) peek(null); else hooks.menu(); return true; } return false;
}
