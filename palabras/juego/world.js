// La forja de palabras — el mundo en pixel art (lienzo 2D a baja resolución, sin suavizado).
// Dibuja la zona (taller, mina, horno, cumbre), la fragua, el herrero con su martillo, el yunque y el enemigo.
// No guarda estado del juego: cada fotograma se pinta con lo que le pasa la vista (scene()).
export const P = {
  k: '#38243a', n: '#302033', s: '#f9ce9e', a: '#ae4f43', d: '#9b3546', g: '#35614e', m: '#8b4860', y: '#4c2b44', o: '#d48764',
  w: '#ffffff', e: '#f0b44c', c: '#6b5a6e',
};

// Sprites: una letra por píxel (ver P); el punto es transparente.
const SPR = {
  smith: [
    '......kkkk......',
    '.....kaaaak.....',
    '....kaaaaaak....',
    '....kssssssk....',
    '....ksssskskk...',
    '....kssssssssk..',
    '....knnssssk....',
    '.....knnnnk.....',
    '....kmmmmmmk....',
    '...kmmoooommk...',
    '...kmmoooommk...',
    '...kmmoooommk...',
    '...kkkoooommk...',
    '.....koooookk...',
    '.....kmmkmmk....',
    '.....kmmkmmk....',
    '.....kmmkmmk....',
    '.....kkkkkkk....',
    '....knnk.knnk...',
    '....kkkk.kkkk...',
  ],
  anvil: [
    'kkkkkkkkkkkkkkkkkk',
    'kccccccccccccccckk',
    'kkccccccccccccck..',
    '...kkcccccccck....',
    '.....kcccccck.....',
    '.....kcccccck.....',
    '....kccccccccк....'.replace('к', 'k'),
    '...kkkkkkkkkkkk...',
  ],
  gazapo: [
    '...kk......kk...',
    '..kmmk....kmmk..',
    '..kmak....kamk..',
    '..kmak....kamk..',
    '..kmmk....kmmk..',
    '...kmmkkkkmmk...',
    '..kmmmmmmmmmmk..',
    '.kmmwkmmmmwkmmk.',
    '.kmmkkmmmmkkmmk.',
    '.kmmmmmaammmmmk.',
    '.kmmmmkkkkmmmmk.',
    '..kmmmmwwmmmmk..',
    '..kmmssssssmmk..',
    '...kmmssssmmk...',
    '...kmmk..kmmk...',
    '...kkkk..kkkk...',
  ],
  erraton: [
    '.kkk........kkk.',
    'kmmmk......kmmmk',
    'kmaamk....kmaamk',
    'kmaamkkkkkkmaamk',
    '.kmmccccccccmmk.',
    '..kccccccccccck.',
    '.kccwkccccwkcck.',
    '.kcckkcccckkcck.',
    '.kcccccaacccccck',
    '..kccckkkkccck.k',
    '..kcccccccccck.k',
    '...kccssssccck.k',
    '...kccssssccckk.',
    '...kcccccccck...',
    '...kcck..kcck...',
    '...kkkk..kkkk...',
  ],
  lapsus: [
    '................',
    '..k..........k..',
    '.kyk...kk...kyk.',
    '.kyyk.kmmk.kyyk.',
    'kyyyykmmmmkyyyyk',
    'kyyyykmmmmkyyyyk',
    'kyyyyyddddyyyyyk',
    'kyyykwdmmdwkyyyk',
    'kyykkkmmmmkkkyyk',
    'kyk.kmmwwmmk.kyk',
    'kk..kmmmmmmk..kk',
    'k....kmmmmk....k',
    '......kmmk......',
    '.......kk.......',
    '................',
    '................',
  ],
  barbarismo: [
    '....kkkkkkkk....',
    '...kggggggggk...',
    '..kggggggggggk..',
    '..kgwkggggwkgk..',
    '..kgkkggggkkgk..',
    '..kggggggggggk..',
    '..kgkwkwkwkwgk..',
    '...kggggggggk...',
    '.kkggggggggggkk.',
    'kggkggoooogkggk.',
    'kggkggoooogkggk.',
    'kggkggoooogkgk..',
    '.kkkggggggggk...',
    '...kgggkgggk....',
    '...kgggkgggk....',
    '..kkkkkkkkkkk...',
  ],
  crown: ['k.k.k.k.k', 'kekekekek', 'keeeeeeek', 'kkkkkkkkk'],
  horns: ['kk......kk', 'kdk....kdk', '.kdk..kdk.'],
  heart: ['.k.k.', 'kdkdk', 'kdddk', '.kdk.', '..k..'],
  heartOff: ['.k.k.', 'k.k.k', 'k...k', '.k.k.', '..k..'],
  chest: [
    '.kkkkkkkkkkkk.',
    'kooooooooooook',
    'koaaaaaaaaaaok',
    'kkkkkkekkkkkkk',
    'koaaaaeeaaaaok',
    'koaaaaaaaaaaok',
    'koooooooooooook'.slice(0, 14),
    'kkkkkkkkkkkkkk',
  ],
  sword: ['....k', '...ks', '..ksk', 'kksk.', '.ok..', 'k.k..'],
  skull: ['.kkkk.', 'ksssk.', 'kksksk', 'ksssk.', '.kkk..'].map((r) => r.padEnd(6, '.')),
  drop: ['..k..', '.kgk.', 'kgggk', 'kgwgk', '.kkk.'],
  gem: ['.kkk.', 'keeek', 'kewek', '.kek.', '..k..'],
};

function sprite(g, name, x, y, scale = 1, flip = false, tint = null) {
  const rows = SPR[name];
  for (let j = 0; j < rows.length; j++) {
    const row = rows[j];
    for (let i = 0; i < row.length; i++) {
      const ch = row[i];
      if (ch === '.') continue;
      g.fillStyle = tint && ch !== 'k' ? tint : P[ch] || P.k;
      const xi = flip ? row.length - 1 - i : i;
      g.fillRect(x + xi * scale, y + j * scale, scale, scale);
    }
  }
}
const W = (name) => SPR[name][0].length, H = (name) => SPR[name].length;
// Línea de píxeles (Bresenham) de grosor 1.
function line(g, x0, y0, x1, y1, col) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  g.fillStyle = col;
  for (let n = 0; n < 200; n++) {
    g.fillRect(x0, y0, 1, 1);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}
// Ruido determinista para decorados (no usa Math.random: el decorado no parpadea).
const hash = (x, y) => { let h = Math.imul(x * 374761393 + y * 668265263, 1274126177); h ^= h >>> 13; return ((h >>> 0) % 1000) / 1000; };

export function createWorld(canvas) {
  const g = canvas.getContext('2d');
  let Wl = 200, Hl = 120, scale = 4, frozen = false;
  const fx = []; // efectos: chispas, sacudidas, destellos
  let strikeAt = -1e9, hurtAt = -1e9, enemyHitAt = -1e9, lungeAt = -1e9;

  function resize() {
    const r = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    scale = Math.max(2, Math.round(h / 88));
    Wl = Math.ceil(w / scale); Hl = Math.ceil(h / scale);
    canvas.width = Wl; canvas.height = Hl;
    g.imageSmoothingEnabled = false;
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  function backdrop(zone, now) {
    const fy = Hl - 18;
    if (zone === 3) { // cumbre: cielo abierto y montañas
      for (let y = 0; y < fy; y++) { g.fillStyle = y < fy * 0.45 ? P.n : y < fy * 0.75 ? P.y : P.m; g.fillRect(0, y, Wl, 1); }
      for (let i = 0; i < 40; i++) { const x = Math.floor(hash(i, 3) * Wl), y = Math.floor(hash(i, 7) * fy * 0.5); g.fillStyle = (Math.floor(now / 700 + i) % 5) ? P.s : P.w; g.fillRect(x, y, 1, 1); }
      const peaks = [[0.12, 0.42], [0.34, 0.3], [0.58, 0.38], [0.82, 0.26], [1.02, 0.4]];
      for (const [px, ph] of peaks) {
        const cx = Math.floor(px * Wl), top = Math.floor(fy * ph);
        for (let y = top; y < fy; y++) {
          const half = Math.floor((y - top) * 1.3);
          g.fillStyle = y - top < 5 ? P.s : P.k;
          g.fillRect(cx - half, y, half * 2 + 1, 1);
        }
      }
      g.fillStyle = P.s; g.fillRect(0, fy, Wl, Hl - fy);
      g.fillStyle = P.o; for (let x = 0; x < Wl; x += 7) g.fillRect(x + (hash(x, 1) * 4 | 0), fy + 3 + (hash(x, 2) * 10 | 0), 2, 1);
      return;
    }
    const wall = [P.y, P.n, P.n][zone], line1 = [P.n, P.k, P.d][zone];
    g.fillStyle = wall; g.fillRect(0, 0, Wl, fy);
    if (zone === 1) { // mina: roca con vetas y vigas
      for (let i = 0; i < Wl * fy / 30; i++) { const x = Math.floor(hash(i, 11) * Wl), y = Math.floor(hash(i, 13) * fy); g.fillStyle = hash(i, 17) < 0.08 ? P.e : hash(i, 17) < 0.5 ? P.y : P.k; g.fillRect(x, y, 2, 1); }
      g.fillStyle = P.o;
      for (const bx of [0.18, 0.82]) { const x = Math.floor(bx * Wl); g.fillRect(x - 2, 6, 4, fy - 6); }
      g.fillRect(0, 6, Wl, 4); g.fillStyle = P.a; g.fillRect(0, 9, Wl, 1);
    } else { // taller y horno: ladrillo
      for (let y = 0; y < fy; y += 6) {
        g.fillStyle = line1; g.fillRect(0, y, Wl, 1);
        for (let x = (y / 6) % 2 ? 0 : 6; x < Wl; x += 12) g.fillRect(x, y, 1, 6);
      }
      if (zone === 2) { // horno: brillo de lava en la pared
        for (let i = 0; i < 14; i++) { const x = Math.floor(hash(i, 5) * Wl), y = Math.floor(hash(i, 9) * fy); g.fillStyle = (Math.floor(now / 300 + i) % 3) ? P.a : P.e; g.fillRect(x, y, 3, 1); }
      } else { // taller: estante con herramientas
        const sx = Math.floor(Wl * 0.62), sy = Math.floor(fy * 0.28);
        g.fillStyle = P.o; g.fillRect(sx, sy, 34, 2); g.fillStyle = P.k; g.fillRect(sx, sy + 2, 34, 1);
        g.fillStyle = P.c; g.fillRect(sx + 3, sy - 6, 2, 6); g.fillRect(sx + 9, sy - 4, 6, 4); g.fillStyle = P.a; g.fillRect(sx + 19, sy - 7, 4, 7); g.fillStyle = P.e; g.fillRect(sx + 27, sy - 3, 3, 3);
      }
    }
    g.fillStyle = [P.o, P.m, P.k][zone]; g.fillRect(0, fy, Wl, Hl - fy);
    g.fillStyle = [P.a, P.y, P.d][zone];
    for (let x = 0; x < Wl; x += 10) g.fillRect(x, fy + 4 + ((x / 10) % 3) * 4, 6, 1);
    if (zone === 2) for (let x = 3; x < Wl; x += 23) { g.fillStyle = (Math.floor(now / 250 + x) % 2) ? P.a : P.e; g.fillRect(x, fy + 2, 1, 3); g.fillRect(x + 1, fy + 5, 3, 1); }
  }

  function forge(x, fy, now, big) {
    const w = big ? 26 : 16, h = big ? 30 : 16;
    g.fillStyle = P.k; g.fillRect(x - 1, fy - h - 1, w + 2, h + 1);
    g.fillStyle = P.m; g.fillRect(x, fy - h, w, h);
    g.fillStyle = P.y; for (let y = fy - h + 3; y < fy; y += 4) g.fillRect(x, y, w, 1);
    const ow = big ? 14 : 10, oh = big ? 12 : 7, ox = x + Math.floor((w - ow) / 2), oy = fy - oh - (big ? 4 : 2);
    g.fillStyle = P.k; g.fillRect(ox, oy, ow, oh);
    for (let i = 0; i < ow; i++) {
      const fl = Math.floor(oh * (0.45 + 0.45 * Math.abs(Math.sin(now / 160 + i * 1.7))));
      g.fillStyle = P.a; g.fillRect(ox + i, oy + oh - fl, 1, fl);
      g.fillStyle = P.e; g.fillRect(ox + i, oy + oh - Math.floor(fl * 0.55), 1, Math.floor(fl * 0.55));
      if (i % 3 === 1) { g.fillStyle = P.s; g.fillRect(ox + i, oy + oh - 2, 1, 2); }
    }
    if (big) { g.fillStyle = P.k; g.fillRect(x + 8, fy - h - 14, 10, 14); g.fillStyle = P.c; g.fillRect(x + 9, fy - h - 14, 8, 13); }
    // humo
    for (let i = 0; i < 3; i++) {
      const t = ((now / 900 + i / 3) % 1), sy = fy - h - (big ? 14 : 0) - t * 30;
      g.fillStyle = P.y; g.fillRect(x + w / 2 - 2 + Math.sin(t * 6 + i) * 3, sy, 3 + Math.floor(t * 3), 2);
    }
  }

  function smith(x, fy, now) {
    const y = fy - H('smith');
    const bob = frozen ? 0 : Math.round(Math.sin(now / 500)) * 0;
    const hurt = now - hurtAt < 350;
    sprite(g, 'smith', x, y + bob, 1, false, hurt && Math.floor(now / 60) % 2 ? P.w : null);
    // brazo y martillo: arriba en reposo, abajo al golpear
    const t = Math.min(1, (now - strikeAt) / 360);
    const down = t < 1 ? Math.sin(t * Math.PI) : 0;
    const ang = -2.2 + down * 2.6 + (frozen ? 0 : Math.sin(now / 700) * 0.05);
    const sx = x + 11, sy = y + 9, hx = sx + Math.cos(ang) * 6, hy = sy + Math.sin(ang) * 6;
    line(g, sx, sy, hx, hy, P.s); line(g, sx, sy + 1, hx, hy + 1, P.k);
    const ex = hx + Math.cos(ang) * 7, ey = hy + Math.sin(ang) * 7;
    line(g, hx, hy, ex, ey, P.o);
    const px = -Math.sin(ang), py = Math.cos(ang);
    g.fillStyle = P.k;
    for (let k = -3; k <= 3; k++) g.fillRect(Math.round(ex + px * k) - 1, Math.round(ey + py * k) - 1, 3, 3);
    g.fillStyle = P.c;
    for (let k = -2; k <= 2; k++) g.fillRect(Math.round(ex + px * k), Math.round(ey + py * k), 1, 1);
  }

  function enemy(e, x, fy, now) {
    const big = e.kind === 'jefe' ? 2 : 1, name = e.sp;
    const w = W(name) * big, h = H(name) * big;
    const hit = now - enemyHitAt < 420, lunge = now - lungeAt < 400;
    let dx = 0;
    if (hit && !frozen) dx = Math.round(Math.sin((now - enemyHitAt) / 25) * 2);
    if (lunge && !frozen) dx = -Math.round(Math.sin((now - lungeAt) / 400 * Math.PI) * 12);
    const fly = name === 'lapsus' ? (frozen ? 6 : 6 + Math.round(Math.sin(now / 260) * 3)) : 0;
    const bx = x + dx - Math.floor(w / 2), by = fy - h - fly * big;
    if (!fly) { g.fillStyle = P.k; g.fillRect(bx + 2, fy - 1, w - 4, 1); }
    sprite(g, name, bx, by, big, true, hit && Math.floor(now / 70) % 2 ? P.w : null);
    if (e.kind === 'elite') sprite(g, 'horns', bx + Math.floor(w / 2) - 5, by - 3, 1);
    if (e.kind === 'jefe') sprite(g, 'crown', bx + Math.floor(w / 2) - 9, by - 7, 2);
    // vida: un corazón por golpe que le falta
    const n = e.need, gap = 6, hx0 = x - Math.floor((n * gap - 1) / 2), hy = by - (e.kind === 'jefe' ? 16 : e.kind === 'elite' ? 10 : 8);
    for (let i = 0; i < n; i++) sprite(g, i < n - e.got ? 'heart' : 'heartOff', hx0 + i * gap, hy);
  }

  function door(x, fy, kind, n) {
    const w = 18, h = 26, y = fy - h;
    g.fillStyle = P.k; g.fillRect(x - 1, y - 1, w + 2, h + 1);
    g.fillStyle = kind === 'jefe' ? P.d : kind === 'elite' ? P.a : P.o; g.fillRect(x, y, w, h);
    g.fillStyle = P.k; g.fillRect(x + 2, y + 2, w - 4, h - 2);
    g.fillStyle = P.y; g.fillRect(x + 3, y + 3, w - 6, h - 3);
    const icon = { combate: 'sword', elite: 'skull', cofre: 'gem', fuente: 'drop', jefe: 'crown' }[kind];
    sprite(g, icon, x + Math.floor((w - W(icon)) / 2), y + 8, 1);
    // número de la puerta (1, 2) con puntitos
    g.fillStyle = P.s; for (let i = 0; i <= n; i++) g.fillRect(x + w / 2 - n * 2 + i * 4 - 1, y - 5, 2, 2);
  }

  function particles(now) {
    for (let i = fx.length - 1; i >= 0; i--) {
      const p = fx[i], t = (now - p.t0) / p.life;
      if (t >= 1) { fx.splice(i, 1); continue; }
      const x = p.x + p.vx * t * 30, y = p.y + p.vy * t * 30 + t * t * 18;
      g.fillStyle = t < 0.4 ? P.w : t < 0.7 ? P.e : P.a;
      g.fillRect(Math.round(x), Math.round(y), 1, 1);
    }
  }

  let last = null;
  function draw(sc, now) {
    last = sc;
    if (!sc) return;
    const fy = Hl - 18, cx = Math.floor(Wl / 2);
    g.save();
    const shake = !frozen && now - hurtAt < 300 ? Math.round(Math.sin(now / 20) * 2) : 0;
    g.translate(shake, 0);
    backdrop(sc.zone, frozen ? 0 : now);
    const span = Math.min(Wl * 0.9, 120), left = cx - Math.floor(span / 2);
    forge(left - 4, fy, frozen ? 0 : now, sc.zone === 0);
    if (sc.mode === 'map') {
      sc.doors.forEach((k, i) => door(cx - 8 + i * 34 + (sc.doors.length === 1 ? 17 : 0), fy, k, i));
      smith(left + 26, fy, now);
    } else if (sc.mode === 'draft') {
      smith(left + 26, fy, now);
      const chx = cx + 10, chy = fy - H('chest');
      sprite(g, 'chest', chx, chy, 1);
      for (let i = 0; i < 3; i++) { const t = (now / 600 + i / 3) % 1; g.fillStyle = i % 2 ? P.e : P.w; g.fillRect(chx + 3 + i * 4, chy - 3 - Math.floor(t * 8), 1, 1); }
    } else {
      const ax = cx - 9 - Math.floor(span * 0.06);
      smith(ax - 17, fy, now);
      sprite(g, 'anvil', ax, fy - H('anvil'), 1);
      if (sc.enemy) enemy(sc.enemy, Math.min(Wl - 14, ax + 18 + Math.floor(span * 0.32)), fy, now);
      if (sc.done) { // fin de partida: trofeo o fragua apagada
        g.fillStyle = sc.done === 'won' ? P.e : P.k;
        for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + now / 900; g.fillRect(Math.round(cx + Math.cos(a) * 20), Math.round(fy - 50 + Math.sin(a) * 12), 2, 2); }
      }
    }
    particles(now);
    g.restore();
    if (!frozen && now - hurtAt < 260) { g.fillStyle = 'rgba(155,53,70,.25)'; g.fillRect(0, 0, Wl, Hl); }
  }

  return {
    draw,
    // Golpe: chispas en el yunque y el enemigo parpadea (acierto) o el enemigo ataca (fallo).
    strike(good) {
      const now = performance.now();
      if (good) {
        strikeAt = now; enemyHitAt = now + 140;
        const fy = Hl - 18, cx = Math.floor(Wl / 2), span = Math.min(Wl * 0.9, 120), ax = cx - 9 - Math.floor(span * 0.06);
        if (!frozen) for (let i = 0; i < 18; i++) fx.push({ x: ax + 9, y: fy - 9, vx: Math.cos(i * 2.4) * (0.4 + (i % 3) * 0.3), vy: -Math.abs(Math.sin(i * 1.3)) * 0.9 - 0.2, t0: now + 120, life: 520 });
      } else { lungeAt = now; hurtAt = now + 160; }
    },
    tap() { strikeAt = performance.now() - 180; },
    freeze(v) { frozen = v; },
    get last() { return last; },
  };
}
