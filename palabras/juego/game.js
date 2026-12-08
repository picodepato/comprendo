// La forja de palabras — vista y controles. Las reglas están en rules.js (window.GAME_RULES); la escena en world.js.
import { createWorld, P } from './world.js';

const $ = (s) => document.querySelector(s);
const R = window.GAME_RULES;
const { config } = R;
const query = new URLSearchParams(location.search);
// Los juegos de COMPRENDO van solo en español.
const LOCALES = ['es'];
const lang = 'es';
let seed = (Number(query.get('seed')) >>> 0) || 1;
const fast = query.has('fast');
// Desde COMPRENDO: ?hasta=N deja empezar en cualquier zona ya alcanzada (1..4).
const unlocked = Math.min(4, Math.max(1, Number(query.get('hasta')) || 1));
let startLevel = 0;
const lcg = (s) => { let w = (s ^ 0x5bd1e995) >>> 0; return () => { w = (Math.imul(w, 1664525) + 1013904223) >>> 0; return w / 4294967296; }; };
const kernel = window.GAKernel(R, (resetState) => (s) => resetState(s, startLevel ? (S) => R.jumpTo(S, startLevel, lcg(S.seed)) : null));
const G = kernel.api;
// Dentro de COMPRENDO (?salir=<ruta de la web>): botón ✕ que vuelve a la web (solo rutas, nunca otro esquema).
{ const to = query.get('salir');
  if (to && /^[#./\w-]+$/.test(to)) { const a = document.createElement('a'); a.id = 'salir'; a.className = 'ga-button setting';
    a.target = '_top'; a.href = to; a.textContent = '✕'; document.getElementById('settings').append(a); } }

const dict = {};
let flow = 'ready';
let sound = false;
let runs = 0;
const taught = new Set();
document.documentElement.dataset.gaFlow = 'off';
window.__GA__ = G;
window.__GA_READY__ = false;
const rawStep = G.step;
G.step = (a) => (flow === 'paused' ? false : rawStep(a));
kernel.on((ev, a) => {
  if (ev === 'step') onStep(a);
  else { taught.clear(); review = null; lastReview = null; seen = null; if (flow === 'ended' && G.status() === 'playing') flow = 'playing'; render(); }
});

const t = (k, v = {}) => String(dict.es?.[k] ?? k).replace(/\{(\w+)\}/g, (_, n) => v[n] ?? '');

// ---------- iconos pixelados (SVG en rejilla de 12) ----------
const px = (rows, pal) => {
  let out = '';
  rows.forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.') out += `<rect x="${x}" y="${y}" width="1" height="1" fill="${pal[c]}"/>`; }));
  return `<svg viewBox="0 0 ${rows[0].length} ${rows.length}">${out}</svg>`;
};
const C = { k: P.k, d: P.d, a: P.a, s: P.s, e: P.e, g: P.g, m: P.m, o: P.o, w: P.w, c: P.c, y: P.y };
const ICON = {
  heart: px(['.kk.kk.', 'kddkddk', 'kdddddk', '.kdddk.', '..kdk..', '...k...'], C),
  broken: px(['.kk.kk.', 'kddkdsk', 'kdskddk', '.kdsdk.', '..kdk..', '...k...'], C),
  spark: px(['...k...', '..kek..', '.keeek.', 'keewEek'.replace('E', 'e'), '.keeek.', '..kek..', '...k...'], C),
  lupa: px(['.kkk...', 'kswsk..', 'kssskk.', 'kssskk.', '.kkkkk.', '....kkk', '.....kk'], C),
  escudo: px(['kkkkkkk', 'kssassk', 'kssassk', 'kaaaaak', '.kssak.', '..kak..', '...k...'], C),
  corazon: px(['.kk.kk.', 'kddkddk', 'kdswsdk', '.kdsdk.', '..kdk..', '...k...'], C),
  oro: px(['kkkkkkk', 'keeeeek', 'kewweek', 'keeeeek', 'keeeeek', 'kkkkkkk'], C),
  practica: px(['..kkk..', '.kmmmk.', 'kmmsmmk', 'kmsssmk', 'kmmsmmk', '.kmmmk.', '..kkk..'], C),
  combate: px(['......k', '.....ks', '....ksk', 'k..ksk.', '.kksk..', '.ook...', 'k..k...'], C),
  elite: px(['k.....k', 'kd...dk', '.kkkkk.', 'ksssssk', 'kskskk.', '.kssk..', '..kk...'], C),
  cofre: px(['.kkkkk.', 'kooooook'.slice(0, 7), 'kaaaaak', 'kkkekkk', 'kaaeaak', 'kaaaaak', 'kkkkkkk'], C),
  fuente: px(['...k...', '..kgk..', '.kgggk.', 'kggwggk', 'kgggggk', '.kgggk.', '..kkk..'], C),
  jefe: px(['k.k.k.k', 'kekekek', 'keeeeek', 'keaeaek', 'keeeeek', 'kkkkkkk'], C),
  unknown: px(['.kkkkk.', 'k.....k', 'k..k..k', 'k.....k', '.kkkkk.'], { k: P.m }),
  trophy: px(['kkkkkkk', 'keeeeek', 'kewwwek', '.keeek.', '..kek..', '..kek..', '.kkkkk.'], C),
};
const icon = (k) => { const s = document.createElement('span'); s.className = 'ic'; s.innerHTML = ICON[k] || ''; return s; };

// ---------- textos que dependen del reto ----------
function qvars(ch) {
  const v = { ...ch.qv };
  if (v.form) v.form = t('form.' + v.form);
  if (v.g) v.gloss = t('g.' + v.g);
  if (v.type) v.type = t('aprB.' + v.type);
  return v;
}
const questionText = (ch) => t(ch.q, qvars(ch));
const optName = (ch, id) => (ch.lit ? id : t('opt.' + id, ch.qv || {}));
const roleName = (r) => t('role.' + r);
const segText = (seg) => seg.map(([p, r]) => `${p} (${roleName(r)})`).join(' + ');
function exText(ex) {
  if (!ex) return '';
  const v = { ...ex.v };
  if (v.m) v.mean = t('mean.' + v.m);
  return t(ex.key, v);
}
function answerText(ch, ans) {
  if (!ans) return '';
  if (ans.pieces) return `${ans.pieces.join(' + ')} → ${R.join(ans.pieces)}`;
  if (ans.cut) return ans.cut.replace(/\|/g, ' | ');
  if (ans.ids) return ans.ids.map((id) => optName(ch, id)).join(', ');
  return '';
}
function trapText(ch, why, got) {
  if (!why) return '';
  const piece = got?.pieces?.find((p) => ch.traps?.[p]) || '';
  return t(why, { piece, base: ch.qv?.base || ch.w });
}

// ---------- interfaz ----------
const ui = {
  stage: $('#stage'), stats: $('#stats'), path: $('#path'), room: $('#room'), heat: $('#heat'), question: $('#question'), anvil: $('#anvil'),
  answer: $('#answer'), news: $('#news'), tools: $('#tools'), draft: $('#draft'), offers: $('#offers'),
  ready: $('#ready'), end: $('#end'), review: $('#review'), menu: $('#menu'), pause: $('#pause'), sound: $('#sound'),
};
function btn(parent, id, content, cls = '') {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'ga-button ' + cls;
  b.dataset.gaAction = id; b.dataset.gaWorldObject = id;
  if (Array.isArray(content)) b.append(...content); else b.append(content);
  b.addEventListener('click', () => act(id));
  parent.append(b);
  return b;
}
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const roleOf = (p) => (p.endsWith('-') ? 'pre' : p.startsWith('-') ? 'suf' : 'lex');

// Pista de los primeros pasos, junto al control que toca.
function hint(S, legal) {
  if (flow !== 'playing') return null;
  if (S.mode === 'map' && S.level === S.startLevel && S.room <= 1 && !taught.has('door')) return { id: 'door-0', key: 'hintDoor', host: '#answer .doors', where: 'beforebegin', noMark: true };
  if (S.mode !== 'solve') return null;
  const ch = S.ch;
  if (taught.has(ch.k) && S.kind !== 'practica') return null;
  if (legal.has('check') && (ch.k !== 'build' || ch.placed.length >= ch.ans.length)) return { id: 'check', key: 'hintCheck' };
  if (ch.k === 'build') {
    const next = S.kind === 'practica' ? ch.hand.indexOf(ch.ans[ch.placed.length]) : -1;
    return { id: next >= 0 && legal.has('card-' + next) ? 'card-' + next : null, key: S.kind === 'practica' ? 'hintPractice' : 'hintCards', host: '#answer .hand', where: 'beforebegin' };
  }
  if (ch.k === 'cut') return { id: null, key: 'hintCut', host: '#answer .cut-tip', where: 'afterend' };
  return { id: null, key: 'hintPick', host: '#answer .chips', where: 'beforebegin' };
}

function enemyName(S) {
  const sp = config.enemies[S.level];
  return t(S.kind === 'jefe' ? 'foeBoss' : S.kind === 'elite' ? 'foeElite' : 'foePlain', { name: t('foe.' + sp) });
}
function newsText(S) {
  const nv = S.nv || {};
  const name = t('lvl.' + S.level);
  if (S.turn === 0) return t(S.notice === 'jump' ? 'n.jump' : 'n.start', { name });
  switch (S.notice) {
    case 'placed': return t('n.placed', { piece: nv.piece, word: R.join(S.ch.placed.map((i) => S.ch.hand[i])) });
    case 'removed': return t('n.removed', { piece: nv.piece });
    case 'cut': return t('n.cut', { word: nv.word.replace(/\|/g, ' | ') });
    case 'picked': return t(nv.on ? 'n.picked' : 'n.unpicked', { opt: optName(S.ch, nv.opt) });
    case 'hint': return t('n.hint.' + nv.k, { n: nv.n });
    case 'waiting': return t('n.waiting', { n: S.heat });
    case 'sala': case 'elite': case 'jefe': return t('n.' + S.notice, { need: S.need, foe: enemyName(S) });
    case 'prize': return t('n.prize', { what: prizeName(nv.offer) });
    case 'right': return t(nv.sparks > 1 ? 'n.right' : nv.sparks ? 'n.right1' : 'n.rightPlain', { sparks: nv.sparks });
    case 'rightMore': return t((nv.hit > 1 ? 'n.rightGold' : 'n.rightMore') + (nv.left === 1 ? '1' : ''), { left: nv.left, hit: nv.hit });
    case 'bossDown': return t('n.bossDown', { sparks: nv.sparks });
    case 'levelUp': return t('n.levelUp', { name });
    default: return t('n.' + S.notice, { name, ans: nv.ans?.w || '' });
  }
}
function prizeName(o) { return o.startsWith('oro:') ? t('prize.oro', { piece: o.slice(4) }) : t('tool.' + o); }
function prizeDesc(o) { return o.startsWith('oro:') ? t('prizeDesc.oro', { piece: o.slice(4) }) : t('toolDesc.' + o); }

let seen = null, review = null, lastReview = null;
// Lo que había delante antes de la última acción: sirve para explicar la corrección.
function snapshot(S) {
  if (S.mode !== 'solve' || !S.ch) return null;
  return { ch: JSON.parse(JSON.stringify(S.ch)), question: questionText(S.ch), level: S.level };
}
// Ventana de corrección: qué se pedía, tu respuesta, la buena y por qué. No se sigue hasta pulsar Continuar.
function makeReview(S, prev) {
  if (!prev) return null;
  const ch = prev.ch, nv = S.nv || {}, n = S.notice;
  const right = S.ok === true, time = S.last === 'wait';
  const rows = [], why = [];
  const mine = answerText(ch, nv.got);
  const good = answerText(ch, nv.ans);
  if (!time && mine && !right) rows.push([t('rv.yours'), mine]);
  rows.push([t(right ? 'rv.answer' : 'rv.correct'), good]);
  if (ch.seg) rows.push([t('rv.pieces'), segText(ch.seg)]);
  if (!right && !time) why.push(trapText(ch, nv.why ? (nv.why.startsWith('trap.o') ? nv.why : nv.why) : '', nv.got));
  why.push(exText(ch.ex));
  const effect = right
    ? (n === 'won' ? t('n.won') : n === 'levelUp' ? t('n.levelUp', { name: t('lvl.' + S.level) }) : n === 'bossDown' ? t('n.bossDown', { sparks: nv.sparks })
      : n === 'rightMore' ? t((nv.hit > 1 ? 'rv.leftGold' : 'rv.left') + (nv.left === 1 ? '1' : ''), { left: nv.left, hit: nv.hit }) : nv.sparks ? t(nv.sparks === 1 ? 'rv.spark' : 'rv.sparks', { sparks: nv.sparks }) : t('rv.foeDown'))
    : t('rv.' + (n === 'lost' ? 'lost' : /Shield/.test(n) ? 'shield' : /^practice/.test(n) ? 'practice' : 'heart'));
  return { right, title: t(right ? 'rv.right' : time ? 'rv.time' : 'rv.wrong'), effect, asked: prev.question, rows, why: why.filter(Boolean).join(' '), level: prev.level, ch };
}
function closeReview() { if (!review) return; review = null; idleSince = 0; render(); }

// ---------- el yunque (sobre la escena) ----------
function renderAnvil(S, legal) {
  ui.anvil.replaceChildren();
  if (review || S.mode !== 'solve' || G.status() !== 'playing') return;
  const ch = S.ch;
  if (ch.k === 'build') {
    const slots = el('div', 'slots'); slots.setAttribute('aria-label', t('anvilLabel'));
    ch.placed.forEach((i) => { const p = ch.hand[i], s = el('span', 'piece' + (S.gold.includes(p) ? ' gold' : ''), p); s.dataset.role = roleOf(p); slots.append(s); });
    slots.append(el('span', 'piece empty', '?'));
    ui.anvil.append(slots, el('p', 'formed', ch.placed.length ? '→ ' + R.join(ch.placed.map((i) => ch.hand[i])) : ''));
  } else if (ch.k === 'cut') {
    const box = el('div', 'letters'); box.setAttribute('role', 'group'); box.setAttribute('aria-label', t('cutLabel', { w: ch.word }));
    // cada letra ocupa 52 px y cada hueco es un botón de 44 px centrado en la frontera:
    // los botones quedan separados 8 px. Si la palabra no cabe, se parte en varias filas.
    const n = ch.word.length, avail = Math.max(200, (document.getElementById('world')?.clientWidth || 360) - 16);
    const perRow = Math.max(3, Math.floor((avail - 48) / 52));
    const rows = Math.ceil(n / perRow), per = Math.ceil(n / rows);
    for (let r = 0; r < rows; r++) {
      const row = el('div', 'letters-row'), from = r * per, to = Math.min(n, from + per);
      for (let i = from; i < to; i++) row.append(el('span', 'letter', ch.word[i]));
      for (let i = Math.max(1, from + 1); i <= Math.min(to, n - 1); i++) {
        const g = btn(row, 'gap-' + i, '', 'gap');
        g.className = 'gap';
        g.style.left = (24 + (i - from) * 52 - 22) + 'px';
        g.setAttribute('aria-pressed', String(ch.cuts.includes(i)));
        g.setAttribute('aria-label', t('gapLabel', { a: ch.word[i - 1], b: ch.word[i] }));
        g.disabled = !legal.has('gap-' + i);
      }
      box.append(row);
    }
    ui.anvil.append(box);
  } else if (ch.qv?.w) ui.anvil.append(el('p', 'big-word', ch.qv.w));
  else if (ch.qv?.base) ui.anvil.append(el('p', 'big-word', ch.qv.base));
}

function render() {
  const S = kernel.S;
  if (!S || !world) return;
  const status = G.status();
  const legal = new Set(G.legalActions().map((a) => a.id));
  if (status !== 'playing' && flow !== 'ready') flow = 'ended';
  document.documentElement.lang = lang;
  document.documentElement.dataset.gaState = flow;
  document.title = t('title');
  $('#hud h1').textContent = t('title');
  $('#subtitle').textContent = t('subtitle');
  $('#goal').textContent = t('goal');
  ui.sound.textContent = '♪ ' + t(sound ? 'yes' : 'no');
  ui.sound.setAttribute('aria-label', t('sound'));
  ui.sound.setAttribute('aria-pressed', String(sound));
  ui.pause.textContent = t('pause');
  $('#salir')?.setAttribute('aria-label', t('exit'));

  // HUD
  ui.stats.replaceChildren();
  const stat = (cls, ic, text, label) => { const s = el('span', 'stat ' + cls); if (ic) s.append(icon(ic)); s.append(text); if (label) s.setAttribute('aria-label', label); ui.stats.append(s); };
  stat('lv', null, t('levelStat', { n: S.level + 1, total: config.levels.length }));
  ui.stats.lastChild.append(el('span', 'lvname', ': ' + t('lvl.' + S.level)));
  stat(S.hearts <= 1 ? 'danger' : '', 'heart', '× ' + Math.max(0, S.hearts), t('heartsLabel', { n: S.hearts }));
  stat('', 'spark', '× ' + S.sparks, t('sparksLabel', { n: S.sparks }));

  // Camino de salas
  ui.path.replaceChildren();
  for (let i = 0; i < config.rooms; i++) {
    const li = el('li'), kind = S.path[i] || (i === config.rooms - 1 ? 'jefe' : 'unknown');
    li.className = i < S.path.length - 1 ? 'done' : i === S.path.length - 1 ? 'here' : 'next';
    li.innerHTML = ICON[kind]; li.title = t('door.' + kind);
    ui.path.append(li);
  }
  ui.path.setAttribute('aria-label', t('pathLabel', { n: S.room + 1, total: config.rooms }));

  // Panel
  const solving = S.mode === 'solve' && status === 'playing';
  const kindLabel = S.mode === 'solve' ? `${t('door.' + S.kind)} · ${enemyName(S)}` : t('door.' + S.kind);
  ui.room.textContent = t('roomLine', { n: S.room + 1, total: config.rooms, kind: kindLabel });
  ui.heat.hidden = !solving;
  ui.heat.setAttribute('aria-label', t('heatLabel', { n: S.heat }));
  ui.heat.setAttribute('aria-valuemax', S.heatMax); ui.heat.setAttribute('aria-valuenow', S.heat);
  ui.heat.firstChild.style.width = (100 * Math.max(0, S.heat) / S.heatMax) + '%';
  ui.heat.classList.toggle('low', S.heat <= 3);
  ui.answer.replaceChildren();
  ui.answer.dataset.k = S.mode === 'solve' ? S.ch.k : S.mode;
  ui.stage.dataset.k = ui.answer.dataset.k;
  if (S.mode === 'map') {
    ui.question.textContent = t('chooseDoor');
    const doors = el('div', 'doors');
    S.doors.forEach((k, i) => {
      const txt = el('span', 'txt'); txt.append(el('b', null, t('door.' + k)), el('small', null, t('doorDesc.' + k)));
      btn(doors, 'door-' + i, [icon(k), txt], 'door');
    });
    ui.answer.append(doors);
  } else if (S.mode === 'solve') {
    const ch = S.ch;
    ui.question.textContent = questionText(ch);
    if (ch.k === 'build') {
      const hand = el('div', 'hand');
      ch.hand.forEach((p, i) => {
        if (ch.hidden?.includes(i)) return;
        const b = btn(hand, 'card-' + i, p, 'card' + (S.gold.includes(p) ? ' gold' : ''));
        b.dataset.role = roleOf(p);
        b.setAttribute('aria-label', t('cardLabel', { piece: p }) + (S.gold.includes(p) ? ' ★' : ''));
        b.disabled = !legal.has('card-' + i);
      });
      const row = el('div', 'row2');
      const d = btn(row, 'del', '⌫ ' + t('erase'), 'del'); d.disabled = !legal.has('del');
      const c = btn(row, 'check', t('check'), 'check'); c.dataset.primary = ''; c.disabled = !legal.has('check');
      ui.answer.append(hand, row);
    } else if (ch.k === 'cut') {
      ui.answer.append(el('p', 'cut-tip', t('cutTip')));
      const c = btn(ui.answer, 'check', t('check'), 'check'); c.dataset.primary = ''; c.disabled = !legal.has('check');
    } else {
      const chips = el('div', 'chips');
      ch.groups[0].forEach((id, i) => {
        if (ch.hidden?.includes(id)) return;
        const b = btn(chips, `opt-0-${i}`, optName(ch, id), 'chip' + (ch.lit ? ' lit' : ''));
        b.setAttribute('aria-pressed', String(ch.sel[0] === id));
      });
      ui.answer.append(chips);
      const c = btn(ui.answer, 'check', t('check'), 'check'); c.dataset.primary = ''; c.disabled = !legal.has('check');
    }
  } else ui.question.textContent = '';
  renderAnvil(S, legal);

  // Herramientas y piezas doradas
  ui.tools.replaceChildren();
  if (solving && S.tools.lupa > 0 && S.kind !== 'practica') { const h = btn(ui.tools, 'hint', [icon('lupa'), t('hintBtn', { n: S.tools.lupa })], 'tool-btn'); h.disabled = !legal.has('hint'); }
  if (S.tools.escudo) { const s = el('span', 'tool'); s.title = t('tool.escudo'); s.setAttribute('role', 'img'); s.setAttribute('aria-label', t('tool.escudo')); s.append(icon('escudo'), el('span', 'txt', t('tool.escudo'))); ui.tools.append(s); }
  if (S.gold.length) ui.tools.append(el('span', 'goldlist', t('goldList', { list: S.gold.join(' ') })));

  // Mensaje y pista
  ui.news.textContent = newsText(S);
  ui.news.dataset.tone = S.turn && S.ok === false ? 'danger' : /right|bossDown|levelUp|won|prize|fuente/.test(S.notice) ? 'success' : '';
  if (S.turn > 0 && S.last) ui.news.dataset.gaConfirmed = S.last; else delete ui.news.dataset.gaConfirmed;
  document.querySelectorAll('[data-ga-prompt]').forEach((e) => e.remove());
  document.querySelectorAll('[data-hint]').forEach((e) => e.removeAttribute('data-hint'));
  const h = status === 'playing' && !review ? hint(S, legal) : null;
  if (h) {
    const target = h.id ? document.querySelector(`[data-ga-action="${h.id}"]`) : null;
    if (target && !h.noMark) target.setAttribute('data-hint', '');
    const host = h.host ? document.querySelector(h.host) : target;
    if (host) {
      const tag = el('span', 'prompt ga-tooltip', t(h.key));
      tag.dataset.gaPrompt = h.id || ch0Action(S);
      host.insertAdjacentElement(h.where || 'afterend', tag);
    }
  }

  // Corrección
  ui.review.hidden = !review;
  if (review) {
    ui.review.dataset.result = review.right ? 'right' : 'wrong';
    $('#review .seal').innerHTML = review.right ? ICON.spark : ICON.broken;
    $('#review-title').textContent = review.title;
    $('#review .effect').textContent = review.effect; $('#review .effect').hidden = !review.effect;
    $('#review .asked').textContent = review.asked;
    const dl = $('#review .rows'); dl.replaceChildren();
    for (const [k, v] of review.rows) { const r = el('div', 'row'); r.append(el('dt', null, k), el('dd', null, v)); dl.append(r); }
    $('#review .why').textContent = review.why; $('#review .why').hidden = !review.why;
    $('#review-ok').textContent = t('rv.continue');
  }
  // Cofre: elegir premio
  ui.draft.hidden = !(S.mode === 'draft' && flow === 'playing') || !!review;
  if (!ui.draft.hidden) {
    $('#draft-title').textContent = t('draftTitle');
    $('#draft-sub').textContent = t('draftSub');
    ui.offers.replaceChildren();
    S.offers.forEach((o, i) => {
      const txt = el('span', 'txt'); txt.append(el('b', null, prizeName(o)), el('small', null, prizeDesc(o)));
      btn(ui.offers, 'pick-' + i, [icon(o.startsWith('oro:') ? 'oro' : o), txt], 'offer');
    });
  }

  // Menús
  ui.ready.hidden = flow !== 'ready';
  ui.menu.hidden = flow !== 'paused';
  ui.end.hidden = status === 'playing' || flow === 'ready' || !!review;
  ui.pause.hidden = flow !== 'playing';
  const modal = !ui.ready.hidden || !ui.menu.hidden || !ui.end.hidden || !ui.draft.hidden || !ui.review.hidden;
  ui.stage.classList.toggle('modal', modal);
  for (const e of ui.stage.children) {
    if (e.classList.contains('ga-menu')) continue;
    e.inert = modal;
    if (modal) e.setAttribute('aria-hidden', 'true'); else e.removeAttribute('aria-hidden');
  }
  $('#ready-title').textContent = t('title');
  $('#ready-sub').textContent = t('subtitle');
  $('#ready .goal').textContent = t('goal');
  $('#rules').textContent = t('rules');
  $('#ready .seal').innerHTML = ICON.jefe;
  const lv = $('#levels'); lv.replaceChildren();
  if (unlocked > 1) {
    lv.append(el('span', null, t('startAt')));
    for (let i = 0; i < unlocked; i++) {
      const b = el('button', 'ga-button chip', t('lvl.' + i)); b.type = 'button';
      b.setAttribute('aria-pressed', String(startLevel === i));
      b.addEventListener('click', () => { startLevel = i; G.reset(seed + runs); });
      lv.append(b);
    }
  }
  $('#start').textContent = t('start');
  $('#menu-title').textContent = t('paused');
  $('#resume').textContent = t('resume');
  $('#reset').textContent = t('restart');
  $('#restart').textContent = t('again');
  if (status !== 'playing') {
    const won = status === 'won';
    ui.end.dataset.result = won ? 'won' : 'lost';
    $('#end .seal').innerHTML = won ? ICON.trophy : ICON.broken;
    $('#end-title').textContent = t(won ? 'win' : 'loss');
    const cause = $('#end [data-ga-cause]');
    cause.dataset.gaCause = won ? '' : 'hearts';
    cause.textContent = t(won ? 'winCause' : 'lossCause', { name: t('lvl.' + S.level), n: S.room + 1 });
    const lr = $('#end .last');
    lr.hidden = !lastReview;
    if (lastReview) lr.textContent = [lastReview.title + ':', lastReview.asked, '→', lastReview.rows[lastReview.right ? 0 : Math.min(1, lastReview.rows.length - 1)]?.[1] || '', lastReview.why].join(' ');
    const tally = $('#tally'); tally.replaceChildren();
    for (const [k, val] of [['solvedCount', S.solved], ['missCount', S.missed], ['sparksCount', S.sparks]]) tally.append(el('span', null, t(k, { n: val })));
  }
  ui.answer.inert = flow !== 'playing' || status !== 'playing' || !!review;
  ui.anvil.inert = ui.answer.inert;
  seen = snapshot(S);
}
const ch0Action = (S) => G.legalActions().find((a) => a.type !== 'wait' && a.type !== 'hint')?.id || 'check';

// Lo que pinta la escena: zona, enemigo con su vida, puertas o cofre.
function scene() {
  const S = kernel.S;
  if (!S) return null;
  const st = G.status();
  const zone = review ? review.level : S.level;
  const sc = { zone, mode: review ? 'solve' : S.mode, doors: S.doors, done: st === 'playing' ? null : st };
  if (sc.mode === 'solve' || sc.mode === 'done') {
    sc.mode = 'solve';
    if (st !== 'won' && !(review && /levelUp|bossDown|right|won/.test(S.notice))) sc.enemy = { sp: config.enemies[zone], kind: S.kind === 'practica' ? 'combate' : S.kind, need: S.need, got: Math.min(S.got, S.need) };
  }
  return sc;
}

// ---------- sonido ----------
let audio;
function cue(type) {
  if (!sound) return;
  try {
    audio ??= new AudioContext();
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = 'square';
    const notes = { tap: [660], good: [523, 784, 1047], bad: [220, 165], door: [392, 494], tool: [523, 659, 784, 1047], level: [392, 523, 659, 784] }[type] || [440];
    const t0 = audio.currentTime;
    notes.forEach((f, i) => o.frequency.setValueAtTime(f, t0 + i * 0.08));
    g.gain.setValueAtTime(0.04, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.1 + notes.length * 0.08);
    o.connect(g).connect(audio.destination); o.start(t0); o.stop(t0 + 0.12 + notes.length * 0.08);
  } catch { /* sin audio */ }
}

// ---------- acciones y flujo ----------
let acted = false, idleSince = 0, fromUI = false;
const IDLE_MS = 12000;
function act(id) {
  if (flow !== 'playing' || G.status() !== 'playing' || review) return;
  acted = true; idleSince = 0;
  fromUI = true;
  try { G.step(id); } finally { fromUI = false; }
}
function onStep(a) {
  const S = kernel.S;
  if (flow === 'ready') flow = 'playing';
  const prev = seen;
  review = null;
  const judged = a.type === 'check' || (a.type === 'wait' && S.ok === false);
  if (judged) {
    // la ventana de corrección acompaña a las jugadas de la persona (clic, tecla o espera)
    if (fromUI) review = makeReview(S, prev);
    if (G.status() !== 'playing') { lastReview = review; review = null; }
    if (a.type === 'check' && S.ok && prev) taught.add(prev.ch.k);
    cue(S.ok ? (S.notice === 'levelUp' ? 'level' : 'good') : 'bad');
    world?.strike(S.ok !== false);
    if (S.notice === 'levelUp') post({ tipo: 'palabras:nivel', nivel: S.level + 1 });
  } else if (a.type === 'door') { taught.add('door'); cue('door'); }
  else if (a.type === 'pick') cue('tool');
  else if (a.type !== 'wait') { cue('tap'); if (a.type === 'card') world?.tap(); }
  if (G.status() !== 'playing') finish();
  render();
}
function post(msg) { try { if (window.parent !== window) window.parent.postMessage(msg, '*'); } catch { /* */ } }
function finish() {
  flow = 'ended';
  const S = kernel.S;
  const detail = { juego: 'palabras', ganado: G.status() === 'won', resueltos: S.solved, fallos: S.missed, chispas: S.sparks, nivel: S.level + 1 };
  window.dispatchEvent(new CustomEvent('palabras:fin', { detail }));
  post({ tipo: 'palabras:fin', ...detail });
}
function setFlow(next) { flow = next; render(); }

$('#start').addEventListener('click', () => setFlow('playing'));
$('#review-ok').addEventListener('click', closeReview);
ui.pause.addEventListener('click', () => setFlow('paused'));
$('#resume').addEventListener('click', () => setFlow('playing'));
$('#reset').addEventListener('click', () => { flow = 'ready'; G.reset(seed); setFlow('ready'); });
$('#restart').addEventListener('click', () => { runs += 1; flow = 'playing'; G.reset(seed + runs); });
ui.sound.addEventListener('click', () => { sound = !sound; render(); cue('tap'); });
addEventListener('keydown', (e) => {
  if (e.target.closest?.('button') && (e.key === 'Enter' || e.key === ' ')) return;
  const S = kernel.S;
  if (review && ['Enter', ' ', 'Escape'].includes(e.key)) { e.preventDefault(); closeReview(); return; }
  if (e.key === 'Escape') { if (flow === 'playing') setFlow('paused'); else if (flow === 'paused') setFlow('playing'); return; }
  if (flow === 'ready' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); setFlow('playing'); return; }
  if (flow !== 'playing' || !S) return;
  const legal = new Set(G.legalActions().map((a) => a.id));
  let id = null;
  const n = Number(e.key) - 1;
  if (S.mode === 'map' || S.mode === 'draft') { if (n >= 0) id = (S.mode === 'map' ? 'door-' : 'pick-') + n; }
  else if (e.key === 'Enter') id = 'check';
  else if (e.key === 'Backspace') id = 'del';
  else if (n >= 0 && n < 9) {
    // las teclas 1–9 eligen la carta o la opción que se ve en esa posición
    const vis = [...document.querySelectorAll('#answer .card:not(:disabled), #answer .chip')];
    id = vis[n]?.dataset.gaAction;
  }
  if (id && legal.has(id)) { e.preventDefault(); act(id); }
});
document.addEventListener('pointerdown', (e) => {
  const b = e.target.closest?.('[data-ga-action]');
  if (b && !b.disabled && flow === 'playing') b.classList.add('pressing');
}, true);
addEventListener('resize', () => render());

function frame(now) {
  // Si no haces nada, la fragua se va enfriando (acción de espera).
  const S = kernel.S;
  if (flow === 'playing' && acted && !fast && !review && !document.hidden && S.mode === 'solve' && G.status() === 'playing') {
    if (!idleSince) idleSince = now;
    if (now - idleSince > IDLE_MS) { idleSince = now; fromUI = true; try { G.step('wait'); } finally { fromUI = false; } }
  } else idleSince = 0;
  world.draw(scene(), now);
  requestAnimationFrame(frame);
}

let world = null;
try {
  for (const l of LOCALES) {
    const r = await fetch('./i18n/' + l + '.json');
    if (!r.ok) throw new Error('No se pudo cargar el idioma ' + l);
    dict[l] = await r.json();
  }
  world = createWorld($('#scene'));
  if (fast) world.freeze(true);
  G.reset(seed);
  render();
  if (query.has('autostart')) setFlow('playing');
  window.__GA_READY__ = true;
  requestAnimationFrame(frame);
} catch (err) {
  ui.news.textContent = err.message;
  throw err;
}
