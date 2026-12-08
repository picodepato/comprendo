// Justo la porción — vista y controles. Las reglas están en rules.js (window.GAME_RULES).
const $ = (s) => document.querySelector(s);
const R = window.GAME_RULES;
const { F, config } = R;
const kernel = window.GAKernel(R);
const G = kernel.api;
const query = new URLSearchParams(location.search);
// Dentro de COMPRENDO (?salir=<ruta de la web>): un botón ✕ en los ajustes que vuelve a la web (solo rutas, nunca otro esquema).
{ const to = query.get('salir');
  if (to && /^[#./\w-]+$/.test(to)) { const a = document.createElement('a'); a.id = 'salir'; a.className = 'ga-button setting';
    a.target = '_top'; a.href = to; a.textContent = '✕'; document.getElementById('settings').append(a); } }
const LOCALES = ['es', 'en', 'ca'];
let lang = LOCALES.includes(query.get('lang')) ? query.get('lang') : 'es';
let seed = (Number(query.get('seed')) >>> 0) || 1;
const fast = query.has('fast');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const dict = {};
let flow = 'ready';
let sound = false;
let anim = null;
let prevQueue = [];
let shown = { hearts: 0, missed: 0 };
let runs = 0;

document.documentElement.dataset.gaFlow = 'off';
window.__GA__ = G;
window.__GA_READY__ = false;
let pre = null;
const rawStep = G.step;
G.step = (a) => {
  if (flow === 'paused') return false;
  const S = kernel.S;
  pre = { front: S?.queue?.[0] ? { ...S.queue[0] } : null, wave: S?.wave };
  return rawStep(a);
};
const rawReset = G.reset;
G.reset = (s) => rawReset(s);
kernel.on((ev, a) => {
  if (ev === 'step') onStep(a);
  else { anim = null; if (flow === 'ended' && G.status() === 'playing') flow = 'playing'; render(); }
});

const t = (k, v = {}) => String(dict[lang]?.[k] ?? dict.es?.[k] ?? k).replace(/\{(\w+)\}/g, (_, n) => v[n] ?? '');
const css = (name) => getComputedStyle(document.documentElement).getPropertyValue('--ga-' + name).trim();
let P;
function palette() {
  P = Object.fromEntries(['sky', 'surface', 'ink', 'accent', 'on-accent', 'danger', 'success', 'mid', 'night', 'ground']
    .map((k) => [k, css(k)]));
}

// ---------- Fracciones en HTML ----------
function fracEl([n, d], cls = '') {
  const s = document.createElement('span');
  s.className = 'frac ' + cls;
  if (d === 1) { s.classList.add('whole'); s.innerHTML = '<b></b>'; s.firstChild.textContent = n; return s; }
  s.innerHTML = '<b></b><i></i>';
  s.firstChild.textContent = n;
  s.lastChild.textContent = d;
  return s;
}
const fracText = ([n, d]) => d === 1 ? String(n) : n + '/' + d;

// ---------- Pixel art ----------
function pie(canvas, { d, left, size, empty = false, ghost = null, colors = null }) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width, c = (W - 1) / 2, r = W / 2 - 1;
  ctx.clearRect(0, 0, W, W);
  const img = ctx.createImageData(W, W);
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const col = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const dx = x - c, dy = y - c, dist = Math.hypot(dx, dy);
    if (dist > r + 0.3) continue;
    let ang = Math.atan2(dx, -dy); if (ang < 0) ang += Math.PI * 2;
    let fill;
    if (colors) {
      // Plato: cada porción ocupa su ángulo, en orden.
      let acc = 0; fill = null;
      for (const part of colors) {
        const a1 = acc + (Math.PI * 2) * part.v;
        if (ang >= acc && ang < a1) { fill = part; break; }
        acc = a1;
      }
      const edge = dist > r - 1.2;
      if (!fill) { fill = dist > r - 1.2 ? 'ink' : (x + y) % 4 === 0 ? 'night' : 'mid'; }
      else {
        let near = false;
        let a = 0;
        for (const part of colors) { a += Math.PI * 2 * part.v; if (Math.abs(ang - a) * dist < 0.7 || ang * dist < 0.7) near = true; }
        fill = edge ? 'ink' : near ? 'ink' : dist > r - 3.2 ? 'ground' : ((x * 7 + y * 13) % 23 === 0 ? 'danger' : part2(fill));
      }
    } else {
      const slice = Math.PI * 2 / d;
      const idx = Math.floor(ang / slice);
      const off = Math.min(ang % slice, slice - (ang % slice)) * dist;
      const gone = empty || idx >= left;
      if (dist > r - 1.2) fill = gone ? 'ink' : 'ink';
      else if (gone) fill = (x + y) % 4 === 0 ? 'mid' : 'night';
      else if (d > 1 && off < 0.6 && dist > 1.5) fill = 'ink';
      else if (dist > r - 3.2) fill = 'ground';
      else fill = ((x * 7 + y * 13) % 19 === 0 || (x * 5 + y * 3) % 29 === 0) ? 'accent' : (x * 3 + y) % 11 === 0 ? 'on-accent' : 'surface';
      if (ghost && !gone) fill = fill === 'ink' ? 'ink' : 'success';
    }
    const [R1, G1, B1] = col[fill] || col.ink;
    const i = (y * W + x) * 4;
    img.data[i] = R1; img.data[i + 1] = G1; img.data[i + 2] = B1; img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
}
function part2(part) { return part.tone; }

const SPRITE = [
  '....bbbb....',
  '..bbbbbbbb..',
  '.bbbbbbbbbb.',
  '.bwwbbbbwwb.',
  'bbwdbbbbwdbb',
  'bbbbbbbbbbbb',
  'bbmmmmmmmmbb',
  'bbmwmwwmwmbb',
  'bbbbbbbbbbbb',
  '.bbbbbbbbbb.',
  '.bb.bb.bb.bb',
  '.dd.dd.dd.dd',
];
const KINDS = [
  { body: 'success', extra: [] },
  { body: 'danger', extra: [[0, 1], [11, 1], [0, 0], [11, 0]] },
  { body: 'ground', extra: [[5, -1], [6, -1], [6, -2]] },
  { body: 'mid', extra: [[2, -1], [9, -1], [2, -2], [9, -2]] },
];
function sprite(ctx, kind, x, y, scale = 1, mood = 0) {
  const k = KINDS[kind % 4];
  const px = (cx, cy, color) => { ctx.fillStyle = P[color]; ctx.fillRect(Math.round(x + cx * scale), Math.round(y + cy * scale), scale, scale); };
  SPRITE.forEach((row, yy) => [...row].forEach((ch, xx) => {
    if (ch === '.') return;
    let color = ch === 'b' ? k.body : ch === 'w' ? 'on-accent' : ch === 'd' ? 'ink' : 'accent';
    if (ch === 'm' && mood > 0 && yy === 6) color = 'ink';
    px(xx, yy, color);
  }));
  for (const [ex, ey] of k.extra) px(ex, ey, 'ink');
}

// ---------- Escena ----------
const scene = $('#scene');
const sctx = scene.getContext('2d');
const FRONT = 116, GAP = 22, FEET = 52;
function drawScene(now) {
  const S = kernel.S;
  const W = 192, H = 80;
  sctx.fillStyle = P.sky; sctx.fillRect(0, 0, W, H);
  // colinas lejanas
  sctx.fillStyle = P.mid;
  for (let x = 0; x < W; x++) { const h = 8 + Math.round(4 * Math.sin(x / 14) + 2 * Math.sin(x / 5)); sctx.fillRect(x, 44 - h, 1, h); }
  // nubes cuadradas
  sctx.fillStyle = P['on-accent'];
  const still = reduced.matches;
  const drift = still ? 0 : Math.floor(now / 150) % (W + 20);
  for (const [cx, cy] of [[20, 8], [90, 14], [150, 6]]) { const x = (cx + drift) % (W + 20) - 20; sctx.fillRect(x, cy, 14, 3); sctx.fillRect(x + 3, cy - 2, 7, 2); }
  // suelo
  sctx.fillStyle = P.ground; sctx.fillRect(0, FEET, W, H - FEET);
  sctx.fillStyle = P.night; sctx.fillRect(0, FEET, W, 1);
  for (let x = 0; x < W; x += 8) sctx.fillRect(x + ((Math.floor(x / 8) % 2) * 4), FEET + 6, 1, 1);
  sctx.fillRect(0, FEET + 14, W, 1);
  // pizzería (con humo de la chimenea)
  sctx.fillStyle = P.night; sctx.fillRect(180, 4, 6, 8);
  if (!still) {
    sctx.fillStyle = P['on-accent'];
    for (let i = 0; i < 3; i++) { const k = (Math.floor(now / 120) + i * 3) % 9; sctx.fillRect(182 + ((k + i) % 3) - 1, 3 - k + i * 2, 2, 2); }
  }
  sctx.fillStyle = P.accent; sctx.fillRect(138, 16, 54, FEET - 16);
  sctx.fillStyle = P.night;
  for (let y = 18; y < FEET; y += 4) for (let x = 138 + ((y / 4) % 2) * 3; x < W; x += 6) sctx.fillRect(x, y, 1, 1);
  for (let x = 136; x < W; x += 4) { sctx.fillStyle = (x / 4) % 2 ? P.surface : P.danger; sctx.fillRect(x, 12, 4, 6); }
  sctx.fillStyle = P.ink; sctx.fillRect(136, 18, 56, 1);
  // ventana-mostrador
  sctx.fillStyle = P.surface; sctx.fillRect(141, 26, 20, 14);
  sctx.fillStyle = P.ink; sctx.fillRect(140, 25, 22, 1); sctx.fillRect(140, 40, 22, 2); sctx.fillRect(140, 25, 1, 16); sctx.fillRect(161, 25, 1, 16);
  // pala de la pizzera: sale por la ventana al actuar
  const ap = anim && anim.type === 'act' ? Math.min(1, (now - anim.t0) / anim.dur) : 0;
  const peel = Math.round(Math.sin(ap * Math.PI) * 14);
  sctx.fillStyle = P.night; sctx.fillRect(144 - peel, 35, 12, 1);
  sctx.fillStyle = P.ground; sctx.fillRect(146 - peel, 32, 10, 3);
  sctx.fillStyle = P.accent; sctx.fillRect(148 - peel, 33, 2, 1); sctx.fillRect(152 - peel, 33, 2, 1);
  if (anim && anim.type === 'act' && (anim.what === 'cut' || anim.what === 'split')) {
    sctx.fillStyle = P['on-accent'];
    const k = Math.floor(ap * 6);
    sctx.fillRect(150 - peel + (k % 3) * 2, 29 - (k % 2) * 2, 1, 3);
  }
  // puerta (con grietas por mordiscos)
  const shake = anim && anim.type === 'miss' && !still && now - anim.t0 > 250 && now - anim.t0 < 600 ? ((Math.floor(now / 40) % 2) ? 1 : -1) : 0;
  sctx.fillStyle = P.night; sctx.fillRect(168 + shake, 28, 16, FEET - 28);
  sctx.fillStyle = P.ground; sctx.fillRect(170 + shake, 30, 12, FEET - 30);
  sctx.fillStyle = P.ink; sctx.fillRect(179 + shake, 40, 2, 2);
  const cracks = S.missed;
  sctx.fillStyle = P.ink;
  for (let i = 0; i < cracks; i++) { const cx = 171 + ((i * 5) % 9), cy = 31 + ((i * 7) % 16); sctx.fillRect(cx + shake, cy, 1, 3); sctx.fillRect(cx + 1 + shake, cy + 2, 2, 1); }
  if (anim && anim.type === 'miss' && now - anim.t0 > 250 && now - anim.t0 < 600) { sctx.fillStyle = P.danger; sctx.fillRect(168, 28, 16, 2); }
  // cola de monstruos
  const p = anim ? Math.min(1, (now - anim.t0) / anim.dur) : 1;
  const ease = still ? 1 : 1 - Math.pow(1 - p, 2);
  const queue = S.mode === 'serve' ? S.queue : [];
  const lastIndex = config.waves.length - 1;
  queue.slice(0, 6).forEach((m, i) => {
    const boss = S.wave === lastIndex && i === queue.length - 1 && F.cmp(m.want, [1, 1]) > 0;
    const scale = boss ? 2 : 1;
    let x = FRONT - i * GAP - (boss ? 6 : 0);
    if (anim && anim.shift) x -= GAP * (1 - ease);
    let bob = still ? 0 : (Math.floor(now / 250 + i) % 2);
    if (i === 0 && anim && anim.type === 'act') bob += Math.round(Math.sin(ap * Math.PI * 2) * 3);
    sprite(sctx, m.kind, x, FEET - 12 * scale - bob, scale);
    if (i === 0) {
      // paciencia del monstruo
      const max = config.tiers[S.tier].patience;
      const w = Math.max(0, Math.round(14 * S.patience / max));
      const y = FEET - 12 * scale - 5;
      sctx.fillStyle = P.ink; sctx.fillRect(x - 2, y, 16, 3);
      sctx.fillStyle = S.patience <= 4 ? P.danger : P.success; sctx.fillRect(x - 1, y + 1, w, 1);
    }
  });
  if (anim && anim.type === 'perk' && p < 1) {
    sctx.fillStyle = P['on-accent'];
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const r = 6 + ease * 26; sctx.fillRect(Math.round(150 + Math.cos(a) * r), Math.round(30 + Math.sin(a) * r * 0.6), 2, 2); }
  }
  if (queue.length > 6) { sctx.fillStyle = P.ink; sctx.fillRect(2, FEET - 6, 1, 1); sctx.fillRect(5, FEET - 6, 1, 1); sctx.fillRect(8, FEET - 6, 1, 1); }
  // el que se va
  if (anim && p < 1 && anim.leaving) {
    const m = anim.leaving;
    if (anim.type === 'fed') {
      const hop = Math.round(Math.sin(p * Math.PI) * 10);
      sprite(sctx, m.kind, FRONT - ease * 40, FEET - 12 - hop, 1, 1);
      sctx.fillStyle = P.danger;
      sctx.fillRect(FRONT + 4, FEET - 20 - ease * 14, 2, 2); sctx.fillRect(FRONT + 8, FEET - 20 - ease * 14, 2, 2); sctx.fillRect(FRONT + 5, FEET - 18 - ease * 14, 4, 2);
    } else {
      const go = p < 0.5 ? p * 2 : 2 - p * 2;
      sprite(sctx, m.kind, Math.round(FRONT + go * 40), FEET - 12, 1);
    }
  }
}

// ---------- Interfaz ----------
const ui = {
  bubble: $('#bubble'), news: $('#news'), board: $('#board'), expr: $('#expr'), stats: $('#stats'),
  plate: $('#plate'), plate2: $('#plate2'), serve: $('#serve'), undo: $('#undo'), wait: $('#wait'),
  draft: $('#draft'), offers: $('#offers'), ready: $('#ready'), end: $('#end'), menu: $('#menu'),
  pause: $('#pause'), locale: $('#locale'), sound: $('#sound'), stage: $('#stage'),
};
function btn(parent, id, label, cls = '') {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'ga-button ' + cls;
  b.dataset.gaAction = id;
  b.dataset.gaWorldObject = id;
  b.append(label);
  b.addEventListener('click', () => act(id));
  parent.append(b);
  return b;
}
function smallCanvas(w) { const c = document.createElement('canvas'); c.width = w; c.height = w; return c; }

function hint(S, legal) {
  if (S.wave > 0 || S.mode !== 'serve' || !S.queue[0]) return null;
  const want = S.queue[0].want;
  const got = R.plateTotal(S);
  const c = F.cmp(got, want);
  if (c === 0) return { key: 'hintServe', id: 'serve' };
  if (c > 0) return { key: 'hintUndo', id: 'undo' };
  const open = S.open.findIndex((p) => p.left > 0 && F.cmp(F.add(got, [1, p.d]), want) <= 0);
  if (open >= 0) return { key: 'hintTake', id: 'take-' + open };
  const d = want[1];
  if (legal.has('cut-' + d)) return { key: 'hintCut', id: 'cut-' + d, d };
  return { key: 'hintFree', id: null };
}

function render() {
  const S = kernel.S;
  shownKey = [S.turn, G.status(), flow, S.mode, S.plate.length, S.seed].join('|');
  document.querySelectorAll('[data-ga-action][aria-pressed]').forEach((e) => e.removeAttribute('aria-pressed'));
  const status = G.status();
  const legal = new Set(G.legalActions().map((a) => a.id));
  document.documentElement.lang = lang;
  document.title = t('title');
  if (status !== 'playing' && flow !== 'ready') flow = 'ended';
  document.documentElement.dataset.gaState = flow;
  $('#mast h1').textContent = t('title');
  $('#goal').textContent = t('goal');
  $('#subtitle').textContent = t('subtitle');
  $('#ready-sub').textContent = t('subtitle');
  ui.locale.textContent = t('language');
  ui.sound.textContent = t(sound ? 'soundOn' : 'soundOff');
  ui.sound.setAttribute('aria-pressed', String(sound));
  ui.pause.textContent = t('pause');
  $('#salir')?.setAttribute('aria-label', t('exit'));
  $('#board-title').textContent = t('board');
  $('#plate-title').textContent = t('plate');
  ui.undo.replaceChildren(icons.undo, t('undo'));
  ui.serve.replaceChildren(icons.serve, t('serve'));

  // HUD
  ui.stats.replaceChildren();
  const stat = (label, cls, icon) => {
    const s = document.createElement('span'); s.className = 'stat ' + (cls || '');
    if (icon) s.append(icon);
    s.append(label); ui.stats.append(s); return s;
  };
  const heart = smallCanvas(8); drawHeart(heart);
  stat('×' + Math.max(0, S.hearts), S.hearts <= 1 ? 'danger' : '', heart).setAttribute('aria-label', t('heartsLabel', { n: S.hearts }));
  stat(t('wave', { n: Math.min(S.wave + 1, config.waves.length), total: config.waves.length }));
  const p = smallCanvas(12); pie(p, { d: 1, left: 1 });
  stat('×' + S.whole, '', p).setAttribute('aria-label', t('wholeLabel', { n: S.whole }));

  // Bocadillo
  ui.bubble.replaceChildren();
  const m = S.mode === 'serve' ? S.queue[0] : null;
  ui.bubble.hidden = !m;
  if (m) {
    const boss = F.cmp(m.want, [1, 1]) > 0;
    const left = (FRONT + 6) / 192 * 100;
    ui.bubble.style.left = left + '%';
    const box = document.createElement('div');
    const who = document.createElement('span'); who.className = 'who'; who.textContent = t(boss ? 'bossWants' : 'wants');
    box.append(who, fracEl(m.want));
    const c = smallCanvas(24);
    const whole = Math.floor(m.want[0] / m.want[1]);
    const rest = F.sub(m.want, [whole, 1]);
    pie(c, { d: rest[1], left: rest[0] || rest[1], empty: false });
    ui.bubble.append(box);
    if (whole) { const c1 = smallCanvas(24); pie(c1, { d: 1, left: 1 }); ui.bubble.append(c1); }
    if (rest[0]) ui.bubble.append(c);
    ui.bubble.setAttribute('aria-label', t('wantsLabel', { f: fracText(m.want) }));
  }

  // Mostrador
  const h = flow === 'playing' ? hint(S, legal) : null;
  ui.board.replaceChildren();
  const wholeCard = document.createElement('div');
  wholeCard.className = 'pizza whole';
  const wc = smallCanvas(28); pie(wc, { d: 1, left: S.whole ? 1 : 0 });
  const wb = document.createElement('button'); wb.type = 'button'; wb.className = 'pie'; wb.append(wc);
  wb.dataset.gaAction = 'whole'; wb.dataset.gaWorldObject = 'whole';
  const wl = document.createElement('span'); wl.className = 'pie-label'; wl.textContent = t('wholeBtn'); wb.append(wl);
  wb.disabled = !legal.has('whole'); wb.setAttribute('aria-label', t('takeWhole'));
  wb.addEventListener('click', () => act('whole'));
  const cap = document.createElement('span'); cap.className = 'cap'; cap.textContent = t('wholeCap', { n: S.whole });
  const tools = document.createElement('div'); tools.className = 'tools';
  for (const d of S.cutters) {
    const b = btn(tools, 'cut-' + d, '', 'cut');
    const ic = smallCanvas(12); pie(ic, { d, left: d }); ic.className = 'icon';
    b.append(ic, t('cutBtn', { d }));
    b.setAttribute('aria-label', t('cutLabel', { d }));
    b.disabled = !legal.has('cut-' + d);
  }
  const full = S.whole > 0 && S.open.length >= S.maxOpen;
  wholeCard.append(wb, cap);
  if (full) { const f = document.createElement('span'); f.className = 'cap full'; f.textContent = t('tableFull'); wholeCard.append(f); }
  else wholeCard.append(tools);
  ui.board.append(wholeCard);
  S.open.forEach((pz, i) => {
    const card = document.createElement('div'); card.className = 'pizza';
    const c = smallCanvas(28); pie(c, { d: pz.d, left: pz.left });
    const b = document.createElement('button'); b.type = 'button'; b.className = 'pie'; b.append(c);
    b.dataset.gaAction = 'take-' + i; b.dataset.gaWorldObject = 'take-' + i;
    b.disabled = !legal.has('take-' + i);
    b.setAttribute('aria-label', t('takeLabel', { d: pz.d, left: pz.left }));
    const tl2 = document.createElement('span'); tl2.className = 'pie-label'; tl2.append(t('takeBtn'), ' ', fracEl([1, pz.d])); b.append(tl2);
    b.addEventListener('click', () => act('take-' + i));
    const cap2 = document.createElement('span'); cap2.className = 'cap';
    cap2.append(t('leftCap', { left: pz.left }), ' ', fracEl([1, pz.d]));
    b.append(cap2);
    card.append(b);
    if (S.knife) {
      const tl = document.createElement('div'); tl.className = 'tools';
      const k = btn(tl, 'split-' + i, t('split'));
      const kc = smallCanvas(16); drawPerk(kc, 'knife'); kc.className = 'icon'; k.prepend(kc);
      k.disabled = !legal.has('split-' + i);
      card.append(tl);
    }
    ui.board.append(card);
  });
  ui.board.querySelectorAll('[data-hint]').forEach((e) => e.removeAttribute('data-hint'));
  if (h?.id) document.querySelectorAll(`[data-ga-action="${h.id}"]`).forEach((e) => e.setAttribute('data-hint', ''));
  if (h?.id !== 'serve') ui.serve.removeAttribute('data-hint');
  if (h?.id !== 'undo') ui.undo.removeAttribute('data-hint');

  // Plato
  const tones = ['surface', 'on-accent', 'success', 'danger', 'sky', 'ground'];
  const dens = [...new Set(S.plate.map((x) => x.d))];
  const parts = S.plate.map((x) => ({ v: 1 / x.d, tone: tones[dens.indexOf(x.d) % tones.length] }));
  let acc = 0; const first = [], second = [];
  for (const part of parts) {
    if (acc + part.v <= 1 + 1e-9) first.push(part); else second.push(part);
    acc += part.v;
  }
  pie(ui.plate, { colors: first });
  ui.plate2.hidden = !second.length;
  if (second.length) pie(ui.plate2, { colors: second });
  ui.expr.replaceChildren();
  if (!S.plate.length) ui.expr.textContent = t('plateEmpty');
  else {
    dens.forEach((d, i) => {
      if (i) ui.expr.append(' + ');
      const n = S.plate.filter((x) => x.d === d).length;
      ui.expr.append(fracEl([n, d]));
    });
    if (S.scale) { ui.expr.append(' = '); ui.expr.append(fracEl(R.plateTotal(S))); }
  }
  ui.wait.replaceChildren(icons.wait, t('wait'));
  ui.wait.disabled = !legal.has('wait');
  ui.undo.disabled = !legal.has('undo');
  ui.serve.disabled = !legal.has('serve');
  if (h?.id === 'serve') ui.serve.setAttribute('data-hint', '');
  if (h?.id === 'undo') ui.undo.setAttribute('data-hint', '');

  // Mensaje: confirma la última acción; la pista va junto al botón que toca.
  const v = { want: m ? fracText(m.want) : '', diff: S.diff ? fracText(S.diff) : '', wave: S.wave + 1,
    perk: S.gift ? t('perk.' + S.gift) : '', d: '', left: '', p: S.patience };
  const ls = S.lastServe;
  if (ls && /fed|tooMuch|tooLittle|empty|waveClear|practice|won|lost/.test(S.notice)) {
    v.want = fracText(ls.want); v.got = fracText(ls.got);
    const ds = [...new Set(ls.plate)];
    v.expr = ds.map((d) => fracText([ls.plate.filter((x) => x === d).length, d])).join(' + ') || '0';
  }
  const lastI = Number(String(S.last).split('-')[1]);
  if (S.notice === 'cut') { v.d = S.open.at(-1)?.d; }
  if (S.notice === 'took' || S.notice === 'split') { v.d = S.open[lastI]?.d; v.left = S.open[lastI]?.left; }
  v.count = S.plate.length;
  const msg = S.turn === 0 ? t('n.start') : t('n.' + S.notice, v);
  ui.news.textContent = msg;
  ui.news.dataset.tone = S.turn && !S.ok ? 'danger' : /fed|waveClear|won/.test(S.notice) ? 'success' : '';
  if (S.turn > 0 && S.last) ui.news.dataset.gaConfirmed = S.last; else delete ui.news.dataset.gaConfirmed;
  document.querySelectorAll('[data-ga-prompt]').forEach((e) => e.remove());
  if (h?.id && flow === 'playing') {
    const target = document.querySelector(`[data-ga-action="${h.id}"]`);
    if (target) {
      const tag = document.createElement('span');
      tag.className = 'prompt ga-tooltip';
      tag.dataset.gaPrompt = h.id;
      tag.textContent = t(h.key, { want: v.want || (m ? fracText(m.want) : ''), d: h.d });
      const host = target.closest('.tools, .row') || target;
      host.insertAdjacentElement('afterend', tag);
    }
  }

  // Mejoras
  ui.draft.hidden = !(S.mode === 'draft' && flow === 'playing');
  if (!ui.draft.hidden) {
    $('#draft-title').textContent = t(S.notice === 'waveClearHurt' ? 'draftTitleHurt' : 'draftTitle', { n: S.wave + 1 });
    $('#draft-sub').textContent = t('draftSub');
    ui.offers.replaceChildren();
    S.offers.forEach((perk, i) => {
      const b = btn(ui.offers, 'pick-' + i, '', 'offer');
      const c = smallCanvas(16); drawPerk(c, perk);
      const txt = document.createElement('div');
      const name = document.createElement('b'); name.textContent = t('perk.' + perk);
      const desc = document.createElement('span'); desc.textContent = t('perkDesc.' + perk);
      txt.append(name, desc);
      b.append(c, txt);
    });
  }

  // Paneles
  ui.ready.hidden = flow !== 'ready';
  ui.menu.hidden = flow !== 'paused';
  ui.end.hidden = status === 'playing' || flow === 'ready';
  ui.pause.hidden = flow !== 'playing';
  const modal = !ui.ready.hidden || !ui.menu.hidden || !ui.end.hidden || !ui.draft.hidden;
  ui.stage.classList.toggle('modal', modal);
  // Behind an open menu the table is out of play: inert for input, hidden from assistive tech.
  for (const el of ui.stage.children) {
    if (el.classList.contains('ga-menu')) continue;
    el.inert = modal;
    if (modal) el.setAttribute('aria-hidden', 'true'); else el.removeAttribute('aria-hidden');
  }
  $('#ready-title').textContent = t('title');
  $('#ready .goal').textContent = t('goal');
  $('#rules').textContent = t('rules');
  $('#start').textContent = t('start');
  $('#menu-title').textContent = t('paused');
  $('#resume').textContent = t('resume');
  $('#reset').textContent = t('restart');
  $('#restart').textContent = t('again');
  if (status !== 'playing') {
    const won = status === 'won';
    ui.end.dataset.result = won ? 'won' : 'lost';
    drawEnd($('#end-art'), won);
    $('#end-title').textContent = t(won ? 'win' : 'loss');
    const cause = $('#end [data-ga-cause]');
    cause.dataset.gaCause = won ? '' : 'hearts';
    cause.textContent = t(won ? 'winCause' : 'lossCause', { wave: S.wave + 1, total: config.waves.length });
    const tally = $('#tally'); tally.replaceChildren();
    for (const [k, val] of [['fedCount', S.fed], ['missCount', S.missed], ['heartsLeft', Math.max(0, S.hearts)]]) {
      const s = document.createElement('span'); s.textContent = t(k, { n: val }); tally.append(s);
    }
  }
  for (const el of [ui.board, $('#plate-box')]) el.inert = flow !== 'playing' || status !== 'playing' || S.mode !== 'serve';
}

function drawEnd(c, won) {
  const ctx = c.getContext('2d');
  ctx.fillStyle = won ? P.success : P.night; ctx.fillRect(0, 0, 48, 32);
  if (won) {
    for (let i = 0; i < 3; i++) sprite(ctx, i, 4 + i * 14, 14, 1, 1);
    ctx.fillStyle = P['on-accent']; for (const [x, y] of [[6, 4], [20, 2], [34, 5], [42, 3]]) ctx.fillRect(x, y, 2, 2);
    ctx.fillStyle = P.danger; ctx.fillRect(22, 6, 2, 2); ctx.fillRect(26, 6, 2, 2); ctx.fillRect(23, 8, 4, 2);
  } else {
    ctx.fillStyle = P.ground; ctx.fillRect(30, 6, 12, 22);
    ctx.fillStyle = P.ink; for (const [x, y, w, h] of [[33, 8, 1, 6], [34, 13, 3, 1], [37, 14, 1, 6], [31, 20, 4, 1], [38, 22, 3, 1]]) ctx.fillRect(x, y, w, h);
    ctx.fillStyle = P.danger; ctx.fillRect(28, 26, 16, 2);
    sprite(ctx, 1, 10, 16, 1);
    sprite(ctx, 3, 2, 18, 1);
  }
}
function drawHeart(c) {
  const ctx = c.getContext('2d');
  const rows = ['.dd.dd..', 'daaddaad', 'daaaaaad', 'daaaaaad', '.daaaad.', '..daad..', '...dd...', '........'];
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch === '.') return; ctx.fillStyle = ch === 'd' ? P.ink : P.danger; ctx.fillRect(x, y, 1, 1); }));
}
function drawPerk(c, perk) {
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 16, 16);
  if (perk.startsWith('cut')) { pie(c, { d: Number(perk.slice(3)), left: Number(perk.slice(3)) }); return; }
  const px = (x, y, w, h, col) => { ctx.fillStyle = P[col]; ctx.fillRect(x, y, w, h); };
  if (perk === 'knife') { px(2, 9, 8, 3, 'on-accent'); px(2, 9, 8, 1, 'ink'); px(10, 8, 4, 4, 'accent'); px(2, 12, 8, 1, 'ink'); }
  if (perk === 'table') { px(1, 6, 14, 3, 'ground'); px(1, 6, 14, 1, 'ink'); px(2, 9, 2, 6, 'ink'); px(12, 9, 2, 6, 'ink'); }
  if (perk === 'door') { const h = smallCanvas(8); drawHeart(h); ctx.drawImage(h, 0, 0, 16, 16); }
  if (perk === 'oven') { px(1, 3, 14, 11, 'night'); px(3, 6, 10, 6, 'danger'); px(5, 8, 6, 2, 'accent'); px(1, 3, 14, 1, 'ink'); }
  if (perk === 'scale') { px(7, 2, 2, 11, 'ink'); px(2, 4, 12, 1, 'ink'); px(1, 7, 5, 2, 'success'); px(10, 7, 5, 2, 'success'); px(4, 13, 8, 2, 'ink'); }
}

const icons = {};
function makeIcons() {
  icons.undo = smallCanvas(12); icons.undo.className = 'icon';
  let c = icons.undo.getContext('2d'); c.fillStyle = P.ink;
  for (const [x, y, w, h] of [[3, 2, 2, 2], [1, 4, 8, 2], [3, 6, 2, 2], [9, 5, 2, 5], [5, 9, 5, 2]]) c.fillRect(x, y, w, h);
  icons.wait = smallCanvas(12); icons.wait.className = 'icon';
  c = icons.wait.getContext('2d'); c.fillStyle = P.ink;
  for (const [x, y, w, h] of [[2, 1, 8, 1], [2, 10, 8, 1], [3, 2, 1, 2], [8, 2, 1, 2], [4, 4, 4, 1], [5, 5, 2, 2], [4, 7, 4, 1], [3, 8, 1, 2], [8, 8, 1, 2]]) c.fillRect(x, y, w, h);
  c.fillStyle = P.ground; c.fillRect(4, 8, 4, 2);
  icons.serve = smallCanvas(12); icons.serve.className = 'icon';
  c = icons.serve.getContext('2d');
  c.fillStyle = P['on-accent']; c.fillRect(1, 8, 10, 2); c.fillRect(3, 10, 6, 1);
  c.fillStyle = P.surface; c.fillRect(3, 4, 6, 4); c.fillStyle = P.danger; c.fillRect(4, 5, 1, 1); c.fillRect(7, 6, 1, 1);
}
// ---------- Acciones y flujo ----------
let audio;
function cue(type) {
  if (!sound) return;
  try {
    audio ??= new AudioContext();
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = 'square';
    const notes = { take: [660], cut: [440, 550], good: [523, 659, 784], bad: [220, 160], perk: [392, 523, 784] }[type] || [440];
    const t0 = audio.currentTime;
    notes.forEach((f, i) => o.frequency.setValueAtTime(f, t0 + i * 0.08));
    g.gain.setValueAtTime(0.06, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.1 + notes.length * 0.08);
    o.connect(g).connect(audio.destination); o.start(t0); o.stop(t0 + 0.12 + notes.length * 0.08);
  } catch { /* sin audio */ }
}
function act(id) {
  if (flow !== 'playing' || G.status() !== 'playing') return;
  acted = true;
  idleSince = 0;
  G.step(id);
}
function onStep(a) {
  const S = kernel.S;
  if (flow === 'ready') flow = 'playing';
  const now = performance.now();
  const still = reduced.matches || fast;
  if (a.type === 'serve' || S.timedOut) {
    const good = S.lastServe && F.cmp(S.lastServe.got, S.lastServe.want) === 0;
    anim = still ? null : { type: good ? 'fed' : 'miss', t0: now, dur: 700, leaving: pre?.front,
      shift: S.mode === 'serve' && S.wave === pre?.wave };
    cue(good ? 'good' : 'bad');
  } else if (a.type === 'pick') {
    anim = still ? null : { type: 'perk', t0: now, dur: 600 };
    cue('perk');
  } else {
    anim = still ? null : { type: 'act', t0: now, dur: 420, what: a.type };
    cue(a.type === 'cut' || a.type === 'split' ? 'cut' : 'take');
  }
  if (G.status() !== 'playing') finish();
  render();
}
function finish() {
  flow = 'ended';
  const S = kernel.S;
  const detail = { juego: 'porciones', ganado: G.status() === 'won', alimentados: S.fed, fallos: S.missed, oleada: S.wave + 1 };
  window.dispatchEvent(new CustomEvent('porciones:fin', { detail }));
  try { if (window.parent !== window) window.parent.postMessage({ tipo: 'porciones:fin', ...detail }, '*'); } catch { /* */ }
}
function setFlow(next) { flow = next; render(); }

$('#start').addEventListener('click', () => setFlow('playing'));
ui.serve.addEventListener('click', () => act('serve'));
ui.undo.addEventListener('click', () => act('undo'));
ui.wait.addEventListener('click', () => act('wait'));
ui.pause.addEventListener('click', () => setFlow('paused'));
$('#resume').addEventListener('click', () => setFlow('playing'));
$('#reset').addEventListener('click', () => { flow = 'ready'; G.reset(seed); setFlow('ready'); });
$('#restart').addEventListener('click', () => { runs += 1; flow = 'playing'; G.reset(seed + runs); });
ui.locale.addEventListener('click', () => { lang = LOCALES[(LOCALES.indexOf(lang) + 1) % LOCALES.length]; render(); });
ui.sound.addEventListener('click', () => { sound = !sound; render(); cue('take'); });
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && flow === 'playing') setFlow('paused');
  else if (e.key === 'Escape' && flow === 'paused') setFlow('playing');
  else if ((e.key === 'Enter' || e.key === ' ') && flow === 'ready' && !e.target.closest?.('button')) { e.preventDefault(); setFlow('playing'); }
  else if (flow === 'playing' && e.key.toLowerCase() === 's' && !e.repeat) act('serve');
  else if (flow === 'playing' && (e.key === 'Backspace' || e.key.toLowerCase() === 'z')) act('undo');
});
addEventListener('resize', () => render());
document.addEventListener('pointerdown', (e) => {
  const el = e.target.closest?.('[data-ga-action]');
  if (el && !el.disabled && flow === 'playing') el.setAttribute('aria-pressed', 'true');
}, true);
let acted = false;
let idleSince = 0;
const IDLE_MS = 6000;

let shownKey = '';
function frame(now) {
  if (anim && now - anim.t0 > anim.dur) anim = null;
  const key = kernel.S ? [kernel.S.turn, G.status(), flow, kernel.S.mode, kernel.S.plate.length, kernel.S.seed].join('|') : '';
  if (key !== shownKey) render();
  // Si no haces nada, el monstruo pierde paciencia (acción de espera).
  if (flow === 'playing' && acted && !fast && !document.hidden && kernel.S.mode === 'serve' && G.status() === 'playing') {
    if (!idleSince) idleSince = now;
    if (now - idleSince > IDLE_MS) { idleSince = now; G.step('wait'); }
  } else idleSince = 0;
  drawScene(now);
  requestAnimationFrame(frame);
}

try {
  for (const l of LOCALES) {
    const r = await fetch('./i18n/' + l + '.json');
    if (!r.ok) throw new Error('No se pudo cargar el idioma ' + l);
    dict[l] = await r.json();
  }
  palette();
  makeIcons();
  const seal = $('#ready .seal'); pie(seal, { d: 6, left: 5 });
  G.reset(seed);
  render();
  if (query.has('autostart')) setFlow('playing');
  window.__GA_READY__ = true;
  requestAnimationFrame(frame);
} catch (err) {
  ui.news.textContent = err.message;
  throw err;
}
