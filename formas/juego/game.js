// La expedición de las formas — vista y controles. Las reglas están en rules.js (window.GAME_RULES); el mundo 3D en world.js.
import { createWorld, P } from './world.js';

const $ = (s) => document.querySelector(s);
const R = window.GAME_RULES;
const { config } = R;
const query = new URLSearchParams(location.search);
const LOCALES = ['es', 'en', 'ca'];
let lang = LOCALES.includes(query.get('lang')) ? query.get('lang') : 'es';
let seed = (Number(query.get('seed')) >>> 0) || 1;
const fast = query.has('fast');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
// Desde COMPRENDO: ?hasta=N abre la elección de nivel de salida hasta el nivel N ya alcanzado.
const unlocked = Math.min(3, Math.max(1, Number(query.get('hasta')) || 1));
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
  else { taught.clear(); review = null; seen = null; if (flow === 'ended' && G.status() === 'playing') flow = 'playing'; render(); }
});

const t = (k, v = {}) => String(dict[lang]?.[k] ?? dict.es?.[k] ?? k).replace(/\{(\w+)\}/g, (_, n) => v[n] ?? '');

// ---------- iconos ----------
const ICON = {
  heart: `<svg viewBox="0 0 24 24"><path d="M12 21 3 12a5 5 0 0 1 9-6 5 5 0 0 1 9 6z" fill="${P.danger}"/></svg>`,
  gem: `<svg viewBox="0 0 24 24"><path d="M6 3h12l4 6-10 12L2 9z" fill="${P.accent}"/><path d="M2 9h20M8 3l4 18 4-18" stroke="${P.surface}" stroke-width="1.2" fill="none"/></svg>`,
  practica: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="${P.mid}"/><path d="M7 12h10M12 7v10" stroke="${P.surface}" stroke-width="2.4"/></svg>`,
  reto: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="${P.accent}"/><path d="M6 17h12L12 6z" fill="${P.surface}"/></svg>`,
  elite: `<svg viewBox="0 0 24 24"><path d="M12 1 23 12 12 23 1 12z" fill="${P.danger}"/><path d="M7 16h10l-5-9z" fill="${P.surface}"/></svg>`,
  tesoro: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="${P.shape}"/><rect x="5" y="9" width="14" height="9" rx="1" fill="${P.danger}"/><rect x="5" y="7" width="14" height="4" rx="1" fill="${P.ink}"/></svg>`,
  descanso: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="${P.success}"/><path d="M12 5c3 4 5 6 5 9a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-8z" fill="${P.shape}"/></svg>`,
  jefe: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="${P.ink}"/><path d="M5 16 6 8l3.5 4L12 6l2.5 6L18 8l1 8z" fill="${P.shape}"/></svg>`,
  unknown: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="${P.mid}" stroke-width="2.4" stroke-dasharray="4 3"/></svg>`,
  cuadricula: `<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" fill="${P.surface}"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18" stroke="${P.ink}" stroke-width="1.3"/></svg>`,
  cubitos: `<svg viewBox="0 0 24 24"><path d="M12 2 21 7v10l-9 5-9-5V7z" fill="${P.mid}"/><path d="M3 7l9 5 9-5M12 12v10" stroke="${P.surface}" stroke-width="1.4" fill="none"/></svg>`,
  formula: `<svg viewBox="0 0 24 24"><rect x="2" y="3" width="20" height="18" rx="3" fill="${P.surface}"/><text x="12" y="17" text-anchor="middle" font-size="13" font-family="serif" font-style="italic" fill="${P.ink}">fx</text></svg>`,
  escudo: `<svg viewBox="0 0 24 24"><path d="M12 2 20 5v6c0 6-4 9-8 11-4-2-8-5-8-11V5z" fill="${P.surface}"/><path d="M12 6v12" stroke="${P.accent}" stroke-width="2"/></svg>`,
  lupa: `<svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="6.5" fill="${P.surface}" stroke="${P.ink}" stroke-width="2.4"/><path d="m15 15 6 6" stroke="${P.ink}" stroke-width="3" stroke-linecap="round"/></svg>`,
  corazon: `<svg viewBox="0 0 24 24"><path d="M12 21 3 12a5 5 0 0 1 9-6 5 5 0 0 1 9 6z" fill="${P.danger}"/><path d="M12 9v6M9 12h6" stroke="${P.surface}" stroke-width="2"/></svg>`,
  broken: `<svg viewBox="0 0 24 24"><path d="M12 21 3 12a5 5 0 0 1 9-6 5 5 0 0 1 9 6z" fill="${P.danger}"/><path d="m12 6-2 5 3 2-2 6" stroke="${P.surface}" stroke-width="1.6" fill="none"/></svg>`,
};
const icon = (k) => { const s = document.createElement('span'); s.className = 'ic'; s.innerHTML = ICON[k] || ''; return s; };

// ---------- textos que dependen del reto ----------
const TRI_T = new Set(['triLados', 'triAngulos', 'triDoble', 'construirTri']);
const optName = (ch, id) => t('opt.' + (id === 'rectangulo' && !TRI_T.has(ch?.t) ? 'rect4' : id));
function answerText(ch, ans) {
  if (!ans) return '';
  if (ans.ids) return ans.ids.map((id) => optName(ch, id)).join(t('and'));
  if (ans.n != null) return ans.n + (ans.unit ? ' ' + ans.unit : '');
  return '';
}
function goalText(ch) {
  if (ch.t === 'construirTri') return [ch.goal[0], ch.goal[1]].filter(Boolean).map((id) => optName(ch, id)).join(t('and'));
  return '';
}
function questionText(S) {
  const ch = S.ch, v = { ...ch.qv };
  if (ch.t === 'construirTri') v.what = goalText(ch);
  if (ch.t === 'elementos') return t(`qElementos.${ch.qv.what}`, { solid: t('solid.' + ch.qv.solid) });
  if (ch.k === 'num') v.unit = ch.unit;
  return t(ch.q, v);
}
function formulaKey(ch) {
  const k = { cubitos: 'ortoedro', construirArea: 'rect', construirVol: 'ortoedro', anguloFalta: 'anguloFalta', elementos: 'elementos',
    triLados: 'triangulos', triAngulos: 'triangulos', triDoble: 'triangulos', construirTri: 'triangulos', cuadrilatero: 'cuadrilateros' }[ch.t];
  return k || ch.fig?.shape || null;
}
// Definición de la respuesta buena (se enseña al fallar).
function defText(ch) {
  if (ch.k === 'choice') return ch.ans.map((id) => t('def.' + (id === 'rectangulo' && !TRI_T.has(ch.t) ? 'rect4' : id))).join(' ');
  if (ch.k === 'build') return t('defBuild.' + ch.t);
  return '';
}

// ---------- figura que se ve en el mundo ----------
function figSpec(S) {
  if (S.mode !== 'solve' || !S.ch) return null;
  const ch = S.ch;
  if (ch.t === 'construirTri') {
    const pts = [[-3, -2.5], [3, -2.5], [ch.b.x, ch.b.y - 2.5]];
    const d2 = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
    const s = pts.map((p, i) => d2(p, pts[(i + 1) % 3]));
    const ang = (i) => { const p = pts[i], a = pts[(i + 2) % 3], b = pts[(i + 1) % 3];
      const u = [a[0] - p[0], a[1] - p[1]], w = [b[0] - p[0], b[1] - p[1]];
      return Math.round(Math.acos((u[0] * w[0] + u[1] * w[1]) / Math.hypot(...u) / Math.hypot(...w)) * 180 / Math.PI) + '°'; };
    return { kind: 'poly', pts, grid: [-5, -2.5, 5, 2.5], handle: 2, sides: s.map((v, i) => s.some((w, j) => j !== i && Math.abs(v - w) < 1e-9) ? 1 : null), angles: [ang(0), ang(1), ang(2)] };
  }
  if (ch.t === 'construirArea') {
    const { x, y } = ch.b, x0 = -x / 2, y0 = -y / 2;
    return { kind: 'poly', depth: .3, pts: [[x0, y0], [x0 + x, y0], [x0 + x, y0 + y], [x0, y0 + y]], grid: [x0, y0, x0 + x, y0 + y], sides: [`${x} u`, `${y} u`, null, null] };
  }
  if (ch.t === 'construirVol') {
    const { x, y, z } = ch.b;
    return { kind: 'solid', solid: 'ortoedro', dims: [x, y, z], cubes: true, labels: [[`${x}`, [0, -1.12, 1.12]], [`${y}`, [1.15, -1.12, 0]], [`${z}`, [1.15, 0, 1.15]]] };
  }
  const f = { ...ch.fig };
  if (f.kind === 'poly' && f.grid && !S.tools.cuadricula) delete f.grid;
  if (f.kind === 'solid' && !f.cubes && (ch.t === 'ortoedro' || ch.t === 'cubo') && S.tools.cubitos) f.cubes = 'base';
  return f;
}

// ---------- interfaz ----------
const ui = {
  stage: $('#stage'), stats: $('#stats'), path: $('#path'), room: $('#room'), torch: $('#torch'), question: $('#question'),
  answer: $('#answer'), news: $('#news'), tools: $('#tools'), turn: $('#turn'), draft: $('#draft'), offers: $('#offers'),
  ready: $('#ready'), end: $('#end'), review: $('#review'), menu: $('#menu'), pause: $('#pause'), locale: $('#locale'), sound: $('#sound'),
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

// Pista de los primeros pasos: junto al control que toca (where: 'after' o 'before' del bloque host).
function hint(S, legal) {
  if (flow !== 'playing') return null;
  if (S.mode === 'map' && S.level === 0 && S.room <= 1 && !taught.has('door')) return { id: 'door-0', key: 'hintDoor', host: '#answer .doors' };
  if (S.mode !== 'solve') return null;
  const ch = S.ch;
  if (ch.k === 'choice' && (S.kind === 'practica' || !taught.has('choice'))) {
    if (legal.has('check')) return { id: 'check', key: 'hintCheck' };
    const g = Math.max(0, ch.sel.findIndex((x) => !x));
    const first = G.legalActions().find((a) => a.type === 'opt' && a.g === g);
    return first && { id: first.id, key: S.kind === 'practica' ? 'hintPractice' : 'hintPick', host: `#answer .chips[data-g="${g}"]`, noMark: true };
  }
  if (ch.k === 'num' && !taught.has('num')) return S.entry ? { id: 'check', key: 'hintCheck' } : { id: 'key-7', key: 'hintKeys', host: '#answer .keys', where: 'beforebegin', noMark: true };
  if (ch.k === 'build' && !taught.has('build')) {
    if (R.buildOk(ch, ch.b)) return { id: 'check', key: 'hintCheck' };
    const a = G.legalActions().find((x) => x.type === 'adj');
    return a && { id: a.id, key: 'hintBuild', host: '#answer .build', where: 'beforebegin', noMark: true };
  }
  return null;
}

function newsText(S) {
  const ch = S.ch, nv = S.nv || {};
  const name = t('lvl.' + S.level);
  if (S.turn === 0) return t(S.notice === 'jump' ? 'n.jump' : 'n.start', { name });
  const ans = answerText(nv.t ? { t: nv.t } : ch, nv.ans);
  const prev = nv.t ? { t: nv.t, k: nv.ans?.ids ? 'choice' : nv.ans?.n != null ? 'num' : 'build', ans: nv.ans?.ids, goal: nv.ans?.goal } : null;
  const explain = () => {
    if (!prev) return '';
    const parts = [];
    if (prev.k === 'choice') parts.push(t('n.was', { ans }), defText(prev));
    else if (prev.k === 'build') parts.push(t(nv.why === 'trap' ? 'trap.' + prev.t : 'defBuild.' + prev.t));
    else {
      if (nv.why && nv.why !== 'trap') parts.push(t('why.' + nv.why));
      parts.push(nv.calc ? t('n.calc', { calc: nv.calc, ans }) : t('n.was', { ans }));
    }
    return parts.join(' ');
  };
  switch (S.notice) {
    case 'picked': return t(nv.on ? 'n.picked' : 'n.unpicked', { opt: optName(ch, nv.opt) });
    case 'typed': return nv.entry ? t('n.typed', { entry: nv.entry, unit: nv.unit || '' }) : t('n.cleared');
    case 'moved':
      if (ch.t === 'construirTri') { const c = R.triClass([...R.TRI_BASE, [ch.b.x, ch.b.y]]); return c.flat ? t('n.flat') : t('n.movedTri', { what: optName(ch, c.lados) + t('and') + optName(ch, c.angulos) }); }
      if (ch.t === 'construirArea') return t('n.movedArea', { x: ch.b.x, y: ch.b.y, a: ch.b.x * ch.b.y, p: 2 * (ch.b.x + ch.b.y) });
      return t('n.movedVol', { x: ch.b.x, y: ch.b.y, z: ch.b.z, v: ch.b.x * ch.b.y * ch.b.z });
    case 'hint':
      if (ch.k === 'choice') return t('n.hintChoice');
      if (ch.k === 'num') return nv.calc ? t('n.hintNum', { calc: nv.calc }) : t('n.hintNumPlain');
      return t('n.hintBuild', { n: R.buildDist(ch, ch.b) });
    case 'waiting': return t('n.waiting', { n: S.torch });
    case 'sala': case 'elite': case 'jefe': return t('n.' + S.notice, { need: S.need });
    case 'tool': return t('n.tool', { tool: t('tool.' + nv.tool) });
    case 'right': return t(nv.gems ? 'n.right' : 'n.rightPlain', { ans, gems: nv.gems });
    case 'rightMore': return t('n.rightMore', { ans, left: nv.left });
    case 'bossDown': return t('n.bossDown', { gems: nv.gems });
    case 'levelUp': return t('n.levelUp', { name });
    case 'won': return t('n.won');
    case 'wrong': case 'wrongShield': case 'timeout': case 'timeoutShield': case 'lost':
    case 'practiceWrong': case 'practiceTime': case 'practiceDone':
      return [t('n.' + S.notice), /^timeout|practiceTime/.test(S.notice) ? (ans ? t('n.was', { ans }) : '') : explain()].filter(Boolean).join(' ');
    default: return t('n.' + S.notice, { name });
  }
}

let figKey = '', shownLevel = 0;
// Lo que el jugador tenía delante antes de su última acción: sirve para explicar la corrección.
let seen = null, review = null;
function snapshot(S) {
  if (S.mode !== 'solve' || !S.ch) return null;
  const ch = JSON.parse(JSON.stringify(S.ch));
  return { ch, spec: figSpec(S), question: questionText(S), entry: S.entry, level: S.level };
}
// Ventana de corrección: qué se pedía, tu respuesta, la buena y por qué. No se sigue hasta pulsar Continuar.
function makeReview(S, prev) {
  if (!prev) return null;
  const ch = prev.ch, nv = S.nv || {}, n = S.notice;
  const right = S.ok === true, time = S.last === 'wait';
  const rows = [], why = [];
  let mine = '';
  if (ch.k === 'choice') mine = ch.sel.filter(Boolean).map((id) => optName(ch, id)).join(t('and'));
  else if (ch.k === 'num') mine = prev.entry ? prev.entry + (ch.unit ? ' ' + ch.unit : '') : '';
  else if (ch.t === 'construirTri') { const c = R.triClass([...R.TRI_BASE, [ch.b.x, ch.b.y]]); mine = c.flat ? t('n.flat') : optName(ch, c.lados) + t('and') + optName(ch, c.angulos); }
  else if (ch.t === 'construirArea') mine = t('rv.rect', { x: ch.b.x, y: ch.b.y, a: ch.b.x * ch.b.y, p: 2 * (ch.b.x + ch.b.y) });
  else mine = t('rv.box', { x: ch.b.x, y: ch.b.y, z: ch.b.z, v: ch.b.x * ch.b.y * ch.b.z });
  const good = ch.k === 'build' ? (ch.t === 'construirTri' ? goalText(ch) : '') : answerText(ch, nv.ans);
  if (!time && mine && !(right && ch.k !== 'build')) rows.push([t('rv.yours'), mine]);
  if (good) rows.push([t(right ? 'rv.answer' : 'rv.correct'), good]);
  if (ch.k === 'choice') {
    if (!right) ch.sel.forEach((id, i) => { if (id && id !== ch.ans[i]) why.push(t('def.' + (id === 'rectangulo' && !TRI_T.has(ch.t) ? 'rect4' : id))); });
    why.push(defText(ch));
  } else if (ch.k === 'num') {
    if (!right && nv.why && nv.why !== 'trap') why.push(t('why.' + nv.why));
    if (nv.calc) why.push(t('n.calc', { calc: nv.calc, ans: good }));
  } else {
    if (!right && nv.why === 'trap') why.push(t('trap.' + ch.t));
    why.push(t('defBuild.' + ch.t));
  }
  const effect = right
    ? (n === 'won' ? t('n.won') : n === 'levelUp' ? t('n.levelUp', { name: t('lvl.' + S.level) }) : n === 'bossDown' ? t('n.bossDown', { gems: nv.gems })
      : n === 'rightMore' ? t('rv.left', { left: nv.left }) : nv.gems ? t(nv.gems === 1 ? 'rv.gem' : 'rv.gems', { gems: nv.gems }) : '')
    : t('rv.' + (n === 'lost' ? 'lost' : /Shield/.test(n) ? 'shield' : /^practice/.test(n) ? 'practice' : 'heart'));
  return { right, time, title: t(right ? 'rv.right' : time ? 'rv.time' : 'rv.wrong'), effect, asked: prev.question, rows, why: why.filter(Boolean).join(' '), spec: prev.spec, level: prev.level };
}
function closeReview() { if (!review) return; review = null; idleSince = 0; render(); }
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
  ui.locale.textContent = t('language');
  ui.sound.textContent = t(sound ? 'soundOn' : 'soundOff');
  ui.sound.setAttribute('aria-pressed', String(sound));
  ui.pause.textContent = t('pause');
  $('#salir')?.setAttribute('aria-label', t('exit'));
  $('#turn-l').setAttribute('aria-label', t('turnL')); $('#turn-r').setAttribute('aria-label', t('turnR'));

  // HUD
  ui.stats.replaceChildren();
  const stat = (cls, ic, text, label) => { const s = el('span', 'stat ' + cls); if (ic) s.append(icon(ic)); s.append(text); if (label) s.setAttribute('aria-label', label); ui.stats.append(s); };
  stat('lv', null, t('levelStat', { n: S.level + 1, total: config.levels.length, name: t('lvl.' + S.level) }));
  stat(S.hearts <= 1 ? 'danger' : '', 'heart', '× ' + Math.max(0, S.hearts), t('heartsLabel', { n: S.hearts }));
  stat('', 'gem', '× ' + S.gems, t('gemsLabel', { n: S.gems }));

  // Mundo: escenario del nivel y figura del reto
  const wl = review ? review.level + 1 : S.level + 1;
  if (shownLevel !== wl) { shownLevel = wl; world.buildRoom(shownLevel); figKey = ''; }
  const spec = review ? review.spec : figSpec(S), key = JSON.stringify(spec);
  if (key !== figKey) { figKey = key; world.show(spec); }
  ui.turn.hidden = !(spec && spec.kind === 'solid');
  // La respuesta en curso, escrita sobre el mundo junto a la figura
  const said = $('#said'), ch0 = S.mode === 'solve' ? S.ch : null;
  said.hidden = !ch0 || ch0.k === 'build' || !!review;
  if (ch0?.k === 'num') said.textContent = `? = ${S.entry || '…'}${ch0.unit ? ' ' + ch0.unit : ''}`;
  else if (ch0?.k === 'choice') said.textContent = ch0.sel.some(Boolean) ? ch0.sel.map((x) => (x ? optName(ch0, x) : '?')).join(' · ') : '?';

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
  const solving = S.mode === 'solve';
  const kindLabel = solving && S.need > 1 ? t('kindProgress', { kind: t('door.' + S.kind), got: S.got + 1, need: S.need }) : t('door.' + S.kind);
  ui.room.textContent = t('roomLine', { n: S.room + 1, total: config.rooms, kind: kindLabel });
  ui.torch.hidden = !solving;
  ui.torch.setAttribute('aria-label', t('torchLabel', { n: S.torch }));
  ui.torch.setAttribute('aria-valuemax', S.torchMax); ui.torch.setAttribute('aria-valuenow', S.torch);
  ui.torch.firstChild.style.width = (100 * S.torch / S.torchMax) + '%';
  ui.torch.classList.toggle('low', S.torch <= 3);
  ui.answer.replaceChildren();
  ui.answer.dataset.k = solving ? S.ch.k : S.mode;
  ui.stage.dataset.k = ui.answer.dataset.k; // en el móvil, el mundo crece cuando el panel necesita poco sitio
  if (S.mode === 'map') {
    ui.question.textContent = t('chooseDoor');
    const doors = el('div', 'doors');
    S.doors.forEach((k, i) => {
      const txt = el('span', 'txt'); txt.append(el('b', null, t('door.' + k)), el('small', null, t('doorDesc.' + k)));
      btn(doors, 'door-' + i, [icon(k), txt], 'door');
    });
    ui.answer.append(doors);
  } else if (solving) {
    const ch = S.ch;
    ui.question.textContent = questionText(S);
    if (ch.k === 'choice') {
      ch.groups.forEach((g, gi) => {
        const box = el('div', 'group');
        if (ch.groups.length > 1) box.append(el('span', null, t('grp.' + gi)));
        const chips = el('div', 'chips'); chips.dataset.g = gi;
        g.forEach((id, i) => {
          if (ch.hidden?.includes(id)) return;
          const b = btn(chips, `opt-${gi}-${i}`, optName(ch, id), 'chip');
          b.setAttribute('aria-pressed', String(ch.sel[gi] === id));
        });
        box.append(chips); ui.answer.append(box);
      });
      const c = btn(ui.answer, 'check', t('check'), 'check'); c.dataset.primary = ''; c.disabled = !legal.has('check');
    } else if (ch.k === 'num') {
      const d = el('div', 'display'); d.dataset.gaWorldObject = 'respuesta';
      d.append(S.entry || '…', el('small', null, ch.unit || ''));
      d.setAttribute('aria-label', t('entryLabel', { entry: S.entry || '—', unit: ch.unit || '' }));
      const keys = el('div', 'keys');
      for (const k of ['7', '8', '9', 'del', '4', '5', '6', '0', '1', '2', '3', 'check']) {
        const id = k === 'del' ? 'key-del' : k === 'check' ? 'check' : 'key-' + k;
        const b = btn(keys, id, k === 'del' ? '⌫' : k === 'check' ? t('check') : k, k === 'check' ? 'ok' : '');
        if (k === 'del') b.setAttribute('aria-label', t('erase'));
        if (k === 'check') b.dataset.primary = '';
        b.disabled = !legal.has(id);
      }
      ui.answer.append(d, keys);
    } else {
      const box = el('div', 'build');
      const axes = ch.t === 'construirTri' ? [['x', 'axisTriX', '←', '→'], ['y', 'axisTriY', '↓', '↑']]
        : ch.t === 'construirArea' ? [['x', 'axisBase', '−', '+'], ['y', 'axisAltura', '−', '+']]
          : [['x', 'axisLargo', '−', '+'], ['y', 'axisAncho', '−', '+'], ['z', 'axisAlto', '−', '+']];
      for (const [ax, label, down, up] of axes) {
        const row = el('div', 'row');
        row.append(el('span', 'lab', t(label, { v: ch.t === 'construirTri' ? '' : ch.b[ax] })));
        const bd = btn(row, `adj-${ax}-down`, down); bd.disabled = !legal.has(`adj-${ax}-down`); bd.setAttribute('aria-label', t(label, { v: '' }) + ' −');
        const bu = btn(row, `adj-${ax}-up`, up); bu.disabled = !legal.has(`adj-${ax}-up`); bu.setAttribute('aria-label', t(label, { v: '' }) + ' +');
        box.append(row);
      }
      const c = btn(box, 'check', t('check'), 'check'); c.dataset.primary = '';
      ui.answer.append(box);
    }
  } else ui.question.textContent = '';

  // Herramientas
  ui.tools.replaceChildren();
  if (solving && S.tools.lupa > 0 && S.kind !== 'practica') { const h = btn(ui.tools, 'hint', [icon('lupa'), t('hintBtn', { n: S.tools.lupa })], 'tool-btn'); h.disabled = !legal.has('hint'); }
  for (const k of ['escudo', 'cuadricula', 'cubitos', 'formula']) if (S.tools[k]) { const s = el('span', 'tool'); s.title = t('tool.' + k); s.setAttribute('role', 'img'); s.setAttribute('aria-label', t('tool.' + k)); s.append(icon(k), el('span', 'txt', t('tool.' + k))); ui.tools.append(s); }
  const fk = solving && S.tools.formula ? formulaKey(S.ch) : null;
  if (fk && dict.es['f.' + fk]) ui.tools.append(el('p', 'formula', t('f.' + fk)));

  // Mensaje y pista
  ui.news.textContent = newsText(S);
  ui.news.dataset.tone = S.turn && S.ok === false ? 'danger' : /right|bossDown|levelUp|won|tool|descanso/.test(S.notice) ? 'success' : '';
  if (S.turn > 0 && S.last) ui.news.dataset.gaConfirmed = S.last; else delete ui.news.dataset.gaConfirmed;
  document.querySelectorAll('[data-ga-prompt]').forEach((e) => e.remove());
  document.querySelectorAll('[data-hint]').forEach((e) => e.removeAttribute('data-hint'));
  const h = status === 'playing' ? hint(S, legal) : null;
  if (h?.id) {
    const target = document.querySelector(`[data-ga-action="${h.id}"]`);
    if (target) {
      if (!h.noMark) target.setAttribute('data-hint', '');
      const tag = el('span', 'prompt ga-tooltip', t(h.key));
      tag.dataset.gaPrompt = h.id;
      (h.host ? document.querySelector(h.host) : target)?.insertAdjacentElement(h.where || 'afterend', tag);
    }
  }

  // Tesoro: elegir herramienta
  ui.review.hidden = !review;
  if (review) {
    ui.review.dataset.result = review.right ? 'right' : 'wrong';
    $('#review .seal').innerHTML = review.right ? ICON.gem : ICON.broken;
    $('#review-title').textContent = review.title;
    $('#review .effect').textContent = review.effect; $('#review .effect').hidden = !review.effect;
    $('#review .asked').textContent = review.asked;
    const dl = $('#review .rows'); dl.replaceChildren();
    for (const [k, v] of review.rows) { const r = el('div', 'row'); r.append(el('dt', null, k), el('dd', null, v)); dl.append(r); }
    $('#review .why').textContent = review.why; $('#review .why').hidden = !review.why;
    $('#review-ok').textContent = t('rv.continue');
  }
  ui.draft.hidden = !(S.mode === 'draft' && flow === 'playing') || !!review;
  if (!ui.draft.hidden) {
    $('#draft-title').textContent = t('draftTitle');
    $('#draft-sub').textContent = t('draftSub');
    ui.offers.replaceChildren();
    S.offers.forEach((tool, i) => {
      const txt = el('span', 'txt'); txt.append(el('b', null, t('tool.' + tool)), el('small', null, t('toolDesc.' + tool)));
      btn(ui.offers, 'pick-' + i, [icon(tool), txt], 'offer');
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
    $('#end .seal').innerHTML = won ? ICON.jefe : ICON.broken;
    $('#end-title').textContent = t(won ? 'win' : 'loss');
    const cause = $('#end [data-ga-cause]');
    cause.dataset.gaCause = won ? '' : 'hearts';
    cause.textContent = t(won ? 'winCause' : 'lossCause', { name: t('lvl.' + S.level), n: S.room + 1 });
    const tally = $('#tally'); tally.replaceChildren();
    for (const [k, val] of [['solvedCount', S.solved], ['missCount', S.missed], ['gemsCount', S.gems]]) tally.append(el('span', null, t(k, { n: val })));
  }
  ui.answer.inert = flow !== 'playing' || status !== 'playing' || !!review;
  seen = snapshot(S);
}

// ---------- sonido ----------
let audio;
function cue(type) {
  if (!sound) return;
  try {
    audio ??= new AudioContext();
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = 'triangle';
    const notes = { tap: [620], good: [523, 659, 784], bad: [247, 196], door: [392, 494], tool: [523, 784, 1047], level: [392, 523, 659, 784] }[type] || [440];
    const t0 = audio.currentTime;
    notes.forEach((f, i) => o.frequency.setValueAtTime(f, t0 + i * 0.09));
    g.gain.setValueAtTime(0.08, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.12 + notes.length * 0.09);
    o.connect(g).connect(audio.destination); o.start(t0); o.stop(t0 + 0.14 + notes.length * 0.09);
  } catch { /* sin audio */ }
}

// ---------- acciones y flujo ----------
let acted = false, idleSince = 0;
const IDLE_MS = 10000;
function act(id) {
  if (flow !== 'playing' || G.status() !== 'playing' || review) return;
  acted = true; idleSince = 0;
  G.step(id);
}
function onStep(a) {
  const S = kernel.S;
  if (flow === 'ready') flow = 'playing';
  const prev = seen;
  review = null;
  if (a.type === 'check' || (a.type === 'wait' && S.ok === false)) review = makeReview(S, prev);
  if (a.type === 'check' || (a.type === 'wait' && S.ok === false)) {
    if (a.type === 'check' && S.ok) taught.add(S.nv?.ans?.ids ? 'choice' : S.nv?.ans?.n != null ? 'num' : 'build');
    cue(S.ok ? (S.notice === 'levelUp' ? 'level' : 'good') : 'bad');
    if (S.notice === 'levelUp') post({ tipo: 'formas:nivel', nivel: S.level + 1 });
  } else if (a.type === 'door') { taught.add('door'); cue('door'); }
  else if (a.type === 'pick') cue('tool');
  else if (a.type !== 'wait') cue('tap');
  if (a.type !== 'wait') world?.pulse(S.ok !== false);
  if (G.status() !== 'playing') finish();
  render();
}
function post(msg) { try { if (window.parent !== window) window.parent.postMessage(msg, '*'); } catch { /* */ } }
function finish() {
  flow = 'ended';
  const S = kernel.S;
  const detail = { juego: 'formas', ganado: G.status() === 'won', resueltos: S.solved, fallos: S.missed, gemas: S.gems, nivel: S.level + 1 };
  window.dispatchEvent(new CustomEvent('formas:fin', { detail }));
  post({ tipo: 'formas:fin', ...detail });
}
function setFlow(next) { flow = next; render(); }

$('#start').addEventListener('click', () => setFlow('playing'));
$('#review-ok').addEventListener('click', closeReview);
ui.pause.addEventListener('click', () => setFlow('paused'));
$('#resume').addEventListener('click', () => setFlow('playing'));
$('#reset').addEventListener('click', () => { flow = 'ready'; G.reset(seed); setFlow('ready'); });
$('#restart').addEventListener('click', () => { runs += 1; flow = 'playing'; G.reset(seed + runs); });
ui.locale.addEventListener('click', () => { lang = LOCALES[(LOCALES.indexOf(lang) + 1) % LOCALES.length]; render(); });
ui.sound.addEventListener('click', () => { sound = !sound; render(); cue('tap'); });
$('#turn-l').addEventListener('click', () => world.turn(-.5));
$('#turn-r').addEventListener('click', () => world.turn(.5));
addEventListener('keydown', (e) => {
  if (e.target.closest?.('button') && (e.key === 'Enter' || e.key === ' ')) return;
  const S = kernel.S;
  if (review && ['Enter', ' ', 'Escape'].includes(e.key)) { e.preventDefault(); closeReview(); return; }
  if (e.key === 'Escape') { if (flow === 'playing') setFlow('paused'); else if (flow === 'paused') setFlow('playing'); return; }
  if (flow === 'ready' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); setFlow('playing'); return; }
  if (flow !== 'playing' || !S) return;
  const legal = new Set(G.legalActions().map((a) => a.id));
  let id = null;
  if (S.mode === 'map' || S.mode === 'draft') { const n = Number(e.key) - 1; if (n >= 0) id = (S.mode === 'map' ? 'door-' : 'pick-') + n; }
  else if (/^\d$/.test(e.key)) id = 'key-' + e.key;
  else if (e.key === 'Backspace') id = 'key-del';
  else if (e.key === 'Enter') id = 'check';
  else if (S.ch?.k === 'build') id = { ArrowLeft: 'adj-x-down', ArrowRight: 'adj-x-up', ArrowUp: 'adj-y-up', ArrowDown: 'adj-y-down', PageUp: 'adj-z-up', PageDown: 'adj-z-down' }[e.key];
  if (id && legal.has(id)) { e.preventDefault(); act(id); }
});
document.addEventListener('pointerdown', (e) => {
  const b = e.target.closest?.('[data-ga-action]');
  if (b && !b.disabled && flow === 'playing') b.classList.add('pressing');
}, true);

// En pantallas bajas el mensaje va encima del mundo, para que los botones quepan sin desplazar.
const low = matchMedia('(min-width: 761px) and (max-height: 759px)');
function placeNews() {
  if (low.matches) { ui.news.classList.add('overlay'); $('#world').append(ui.news); }
  else { ui.news.classList.remove('overlay'); ui.tools.before(ui.news); }
}
low.addEventListener('change', placeNews);
placeNews();

function frame(now) {
  // Si no haces nada, la antorcha de la sala se va consumiendo (acción de espera).
  const S = kernel.S;
  if (flow === 'playing' && acted && !fast && !review && !document.hidden && S.mode === 'solve' && G.status() === 'playing') {
    if (!idleSince) idleSince = now;
    if (now - idleSince > IDLE_MS) { idleSince = now; G.step('wait'); }
  } else idleSince = 0;
  requestAnimationFrame(frame);
}

let world = null;
try {
  for (const l of LOCALES) {
    const r = await fetch('./i18n/' + l + '.json');
    if (!r.ok) throw new Error('No se pudo cargar el idioma ' + l);
    dict[l] = await r.json();
  }
  world = await createWorld($('#scene'), $('#labels'));
  if (reduced.matches || fast) world.freeze(true);
  G.reset(seed);
  render();
  if (query.has('autostart')) setFlow('playing');
  window.__GA_READY__ = true;
  requestAnimationFrame(frame);
} catch (err) {
  ui.news.textContent = err.message;
  throw err;
}
