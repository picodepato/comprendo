// La expedición de las formas — reglas puras (sin DOM). Las usan el navegador, las pruebas y el entorno sin pantalla.
// Una expedición = 3 niveles de 6 salas: 1 «La llanura» (2D: triángulos, ángulos, cuadriláteros y polígonos),
// 2 «Las terrazas» (áreas) y 3 «El templo» (volúmenes y elementos de los cuerpos). Entre sala y sala se elige
// puerta (reto, élite, tesoro o descanso); la última sala de cada nivel es el guardián.
// Reglas de mates: K1 triángulos y ángulos, K2 cuadriláteros, polígonos y cuerpos, K3 área (no es el perímetro;
// triángulos y rombos se dividen entre 2), K4 volumen (largo × ancho × alto: no es solo la base ni la suma).
(() => {
  const config = {
    family: 'room-roguelite',
    levels: ['llanura', 'terrazas', 'templo'],
    rooms: 6,
    tiers: [
      { hearts: 5, torch: 14 },
      { hearts: 4, torch: 12 },
      { hearts: 3, torch: 10 },
    ],
    browserTier: 1,
    maxHearts: 7,
    maxDigits: 4,
    burnEvery: 4, // toques que consumen una llama de la antorcha
    doorKinds: ['reto', 'reto', 'elite', 'tesoro', 'descanso'],
    tools: ['escudo', 'lupa', 'cuadricula', 'cubitos', 'formula', 'corazon'],
    need: { practica: 1, reto: 1, elite: 2, jefe: 3 },
    gems: { practica: 0, reto: 1, elite: 3, jefe: 5 },
  };
  const tiers = [0, 1, 2];
  const clone = (v) => JSON.parse(JSON.stringify(v));
  const r1 = (x) => Math.round(x * 1000) / 1000;
  const deg = (r) => r * 180 / Math.PI;

  // ---------- figuras ----------
  // Centra la figura y la escala para que quepa (los números de los lados son los del reto, no los del dibujo).
  function fit(pts, size) {
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys);
    const k = size / Math.max(w, h * 1.35), cx = (Math.max(...xs) + Math.min(...xs)) / 2, cy = (Math.max(...ys) + Math.min(...ys)) / 2;
    return pts.map(([x, y]) => [r1((x - cx) * k), r1((y - cy) * k)]);
  }
  function triFromSides(a, b, c) { // a = BC, b = CA, c = AB; A en el origen, B sobre el eje x
    const x = (b * b + c * c - a * a) / (2 * c);
    return [[0, 0], [c, 0], [x, Math.sqrt(Math.max(0, b * b - x * x))]];
  }
  function triFromAngles(A, B) {
    const C = 180 - A - B, rad = Math.PI / 180, c = 6;
    const b = c * Math.sin(B * rad) / Math.sin(C * rad);
    return [[0, 0], [c, 0], [b * Math.cos(A * rad), b * Math.sin(A * rad)]];
  }
  const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  function angleAt(p, q, r) { // ángulo en q
    const a = [p[0] - q[0], p[1] - q[1]], b = [r[0] - q[0], r[1] - q[1]];
    return deg(Math.acos(Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1]) / (Math.hypot(...a) * Math.hypot(...b))))));
  }
  // Rayitas de los lados iguales (1 en los iguales; en el equilátero, todos).
  function tickMarks(P) {
    const s = P.map((p, i) => dist(p, P[(i + 1) % P.length]));
    const same = (x, y) => Math.abs(x - y) < 1e-6;
    return s.map((v, i) => s.some((w, j) => j !== i && same(v, w)) ? 1 : null);
  }
  // Clase de un triángulo por sus lados y por sus ángulos (cuadrados de enteros: exacto en la rejilla).
  function triClass(P) {
    const d2 = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
    const s = [d2(P[1], P[2]), d2(P[2], P[0]), d2(P[0], P[1])].sort((x, y) => x - y);
    const eq = (x, y) => Math.abs(x - y) < 1e-9;
    const lados = eq(s[0], s[2]) ? 'equilatero' : (eq(s[0], s[1]) || eq(s[1], s[2])) ? 'isosceles' : 'escaleno';
    const diff = s[0] + s[1] - s[2];
    const angulos = Math.abs(diff) < 1e-9 ? 'rectangulo' : diff < 0 ? 'obtusangulo' : 'acutangulo';
    const area2 = Math.abs((P[1][0] - P[0][0]) * (P[2][1] - P[0][1]) - (P[2][0] - P[0][0]) * (P[1][1] - P[0][1]));
    return { lados, angulos, flat: area2 === 0 };
  }

  // ---------- generadores de retos ----------
  // Cada reto: {t, k: choice|num|build, rule, q (clave de la pregunta), qv, fig, ...}
  //  choice: groups [[ids]], ans [id por grupo], trap {id: regla del error típico}
  //  num: ans (entero), unit, miss [{v, why}] (valores de errores típicos), calc (operación para la pista)
  //  build: b {x,y[,z]} actual, lim, goal
  const R = (rand) => ({
    int: (lo, hi) => lo + Math.floor(rand() * (hi - lo + 1)),
    pick: (arr) => arr[Math.floor(rand() * arr.length)],
    shuffle: (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
  });
  const choice = (t, rule, q, groups, ans, fig, extra = {}) => ({ t, k: 'choice', rule, q, qv: {}, groups, ans, fig, trap: {}, ...extra });
  const num = (t, rule, q, ans, unit, fig, miss, calc, extra = {}) => ({ t, k: 'num', rule, q, qv: {}, ans, unit, fig, miss: miss.filter((m) => m.v !== ans), calc, ...extra });
  const square = (x0, y0, w, h) => [[x0, y0], [x0 + w, y0], [x0 + w, y0 + h], [x0, y0 + h]];

  const G = {
    // ---- Nivel 1: La llanura (2D) ----
    triLados(r) {
      const kind = r.pick(['equilatero', 'isosceles', 'escaleno']);
      let s;
      if (kind === 'equilatero') { const a = r.int(4, 8); s = [a, a, a]; }
      else if (kind === 'isosceles') { const a = r.int(5, 8); let b; do b = r.int(3, 9); while (b === a); s = r.shuffle([a, a, b]); }
      else { do s = [r.int(3, 9), r.int(3, 9), r.int(3, 9)]; while (new Set(s).size < 3 || 2 * Math.max(...s) >= s[0] + s[1] + s[2] - 1); }
      const pts = fit(triFromSides(s[0], s[1], s[2]), 7);
      return choice('triLados', 'K1', 'qTriLados', [['equilatero', 'isosceles', 'escaleno']], [kind],
        { kind: 'poly', pts, sides: [`${s[2]} cm`, `${s[0]} cm`, `${s[1]} cm`] },
        { trap: kind === 'equilatero' ? { isosceles: 'K1' } : kind === 'isosceles' ? { equilatero: 'K1', escaleno: 'K1' } : { isosceles: 'K1' } });
    },
    triAngulos(r) {
      const kind = r.pick(['acutangulo', 'rectangulo', 'obtusangulo']);
      let A, B;
      if (kind === 'rectangulo') { A = 90; B = 5 * r.int(5, 12); }
      else if (kind === 'obtusangulo') { A = 5 * r.int(21, 26); B = 5 * r.int(4, Math.min(10, (175 - A) / 5 - 2)); }
      else { do { A = 5 * r.int(9, 16); B = 5 * r.int(9, 16); } while (180 - A - B >= 90 || 180 - A - B < 35); }
      const ang = [A, B, 180 - A - B], o = r.int(0, 2);
      const a0 = ang[o], a1 = ang[(o + 1) % 3], a2 = 180 - a0 - a1;
      const pts = fit(triFromAngles(a0, a1), 7);
      return choice('triAngulos', 'K1', 'qTriAngulos', [['acutangulo', 'rectangulo', 'obtusangulo']], [kind],
        { kind: 'poly', pts, angles: [`${a0}°`, `${a1}°`, `${a2}°`] },
        { trap: kind === 'acutangulo' ? {} : { acutangulo: 'K1' } });
    },
    triDoble(r) { // élite: por sus lados y por sus ángulos a la vez
      const combos = [['isosceles', 'rectangulo', [[0, 0], [4, 0], [0, 4]]], ['escaleno', 'rectangulo', [[0, 0], [6, 0], [0, 3]]],
        ['isosceles', 'obtusangulo', [[0, 0], [8, 0], [4, 1.6]]], ['escaleno', 'obtusangulo', [[0, 0], [7, 0], [-2, 3]]],
        ['equilatero', 'acutangulo', triFromSides(6, 6, 6)], ['isosceles', 'acutangulo', [[0, 0], [4, 0], [2, 5]]], ['escaleno', 'acutangulo', [[0, 0], [7, 0], [2.5, 4.5]]]];
      const [l, a, raw] = r.pick(combos);
      const angs = [angleAt(raw[2], raw[0], raw[1]), angleAt(raw[0], raw[1], raw[2]), angleAt(raw[1], raw[2], raw[0])].map((x) => `${Math.round(x)}°`);
      return choice('triDoble', 'K1', 'qTriDoble', [['equilatero', 'isosceles', 'escaleno'], ['acutangulo', 'rectangulo', 'obtusangulo']], [l, a],
        { kind: 'poly', pts: fit(raw, 7), sides: tickMarks(raw), angles: angs },
        { trap: a === 'acutangulo' ? (l === 'equilatero' ? { isosceles: 'K1' } : {}) : { acutangulo: 'K1' } });
    },
    anguloTipo(r) {
      const kind = r.pick(['agudo', 'recto', 'obtuso', 'llano']);
      const v = { agudo: 10 * r.int(2, 7), recto: 90, obtuso: 10 * r.int(11, 16), llano: 180 }[kind];
      return choice('anguloTipo', 'K1', 'qAnguloTipo', [['agudo', 'recto', 'obtuso', 'llano']], [kind],
        { kind: 'angle', deg: v, turn: r.int(0, 3) * 15 },
        { trap: kind === 'obtuso' ? { agudo: 'K1' } : kind === 'llano' ? { recto: 'K1' } : {} });
    },
    anguloFalta(r) {
      let A, B; do { A = 5 * r.int(5, 22); B = 5 * r.int(5, 22); } while (A + B > 155);
      const C = 180 - A - B;
      return num('anguloFalta', 'K1', 'qAnguloFalta', C, '°', { kind: 'poly', pts: fit(triFromAngles(A, B), 7), angles: [`${A}°`, `${B}°`, '?'] },
        [{ v: 360 - A - B, why: 'w360' }, { v: A + B, why: 'wSuma' }], `180 − ${A} − ${B}`);
    },
    cuadrilatero(r) {
      const kind = r.pick(['cuadrado', 'rectangulo', 'rombo', 'romboide', 'trapecio', 'trapezoide']);
      let pts, sides = [null, null, null, null], angles = [null, null, null, null];
      if (kind === 'cuadrado') { pts = square(0, 0, 4, 4); sides = [1, 1, 1, 1]; angles = [true, true, true, true]; }
      else if (kind === 'rectangulo') { pts = square(0, 0, 6, 3.4); sides = [1, 2, 1, 2]; angles = [true, true, true, true]; }
      else if (kind === 'rombo') { pts = [[0, -2.4], [3.6, 0], [0, 2.4], [-3.6, 0]]; sides = [1, 1, 1, 1]; }
      else if (kind === 'romboide') { pts = [[0, 0], [5.5, 0], [7.3, 3.2], [1.8, 3.2]]; sides = [1, 2, 1, 2]; }
      else if (kind === 'trapecio') { pts = [[0, 0], [7, 0], [5, 3.4], [1.4, 3.4]]; }
      else pts = [[0, 0], [6.4, .6], [5, 3.8], [1, 2.6]];
      const trap = { rombo: { cuadrado: 'K2' }, romboide: { rectangulo: 'K2', rombo: 'K2' }, trapecio: { trapezoide: 'K2' }, rectangulo: { cuadrado: 'K2' } }[kind] || {};
      return choice('cuadrilatero', 'K2', 'qCuadrilatero', [['cuadrado', 'rectangulo', 'rombo', 'romboide', 'trapecio', 'trapezoide']], [kind],
        { kind: 'poly', pts: fit(pts, 7), sides, angles }, { trap });
    },
    poligono(r) {
      const names = { 4: 'cuadrilatero', 5: 'pentagono', 6: 'hexagono', 7: 'heptagono', 8: 'octogono' };
      const n = r.int(5, 8), rot = r.int(0, 30) / 30 * Math.PI;
      const pts = Array.from({ length: n }, (_, i) => [r1(3.2 * Math.cos(rot + i * 2 * Math.PI / n)), r1(3.2 * Math.sin(rot + i * 2 * Math.PI / n))]);
      const opts = [names[n - 1], names[n], names[n + 1] || names[n - 2]];
      return choice('poligono', 'K2', 'qPoligono', [r.shuffle(opts)], [names[n]], { kind: 'poly', pts, sides: pts.map(() => 1) });
    },
    construirTri(r, elite) {
      const goal = r.pick(elite ? [['isosceles', 'rectangulo'], ['isosceles', 'obtusangulo'], ['escaleno', 'rectangulo']]
        : [[null, 'rectangulo'], [null, 'obtusangulo'], ['isosceles', null]]);
      let b; do b = { x: r.int(-4, 4), y: r.int(1, 5) }; while (okTri(b, goal));
      return { t: 'construirTri', k: 'build', rule: 'K1', q: 'qConstruirTri', qv: { lados: goal[0], angulos: goal[1] }, goal, b, lim: { x: [-5, 5], y: [1, 5] }, fig: null };
    },
    // ---- Nivel 2: Las terrazas (áreas) ----
    rect(r) {
      const b = r.int(3, 9), h = r.int(2, 6), u = r.pick(['cm', 'm']), x0 = -b / 2, y0 = -h / 2;
      return num('rect', 'K3', 'qArea', b * h, u + '²', { kind: 'poly', depth: .3, pts: square(x0, y0, b, h), sides: [`${b} ${u}`, `${h} ${u}`, null, null], angles: [true, null, null, null], grid: [x0, y0, x0 + b, y0 + h], shape: 'rect' },
        [{ v: 2 * (b + h), why: 'wPerimetro' }, { v: b + h, why: 'wSumaLados' }], `${b} × ${h}`);
    },
    cuadradoA(r) {
      const l = r.int(2, 6), u = r.pick(['cm', 'm']), x0 = -l / 2;
      return num('cuadradoA', 'K3', 'qArea', l * l, u + '²', { kind: 'poly', depth: .3, pts: square(x0, x0, l, l), sides: [`${l} ${u}`, 1, 1, 1], angles: [true, null, null, null], grid: [x0, x0, x0 + l, x0 + l], shape: 'cuadrado' },
        [{ v: 4 * l, why: 'wPerimetro' }, { v: 2 * l, why: 'wSumaLados' }], `${l} × ${l}`);
    },
    trianguloA(r) {
      let b, h; do { b = r.int(3, 9); h = r.int(2, 6); } while ((b * h) % 2);
      const u = r.pick(['cm', 'm']), off = r.int(1, b - 1), x0 = -b / 2, y0 = -h / 2;
      return num('trianguloA', 'K3', 'qArea', b * h / 2, u + '²', { kind: 'poly', depth: .3, pts: [[x0, y0], [x0 + b, y0], [x0 + off, y0 + h]], sides: [`${b} ${u}`, null, null], heights: [[[x0 + off, y0], [x0 + off, y0 + h], `${h} ${u}`]], grid: [x0, y0, x0 + b, y0 + h], shape: 'triangulo' },
        [{ v: b * h, why: 'wMitad' }, { v: b + h, why: 'wSumaLados' }], `${b} × ${h} : 2`);
    },
    romboideA(r) {
      const [dx, h, s] = r.pick([[3, 4, 5], [4, 3, 5]]), b = r.int(3, 6), u = r.pick(['cm', 'm']);
      const x0 = -(b + dx) / 2, y0 = -h / 2;
      return num('romboideA', 'K3', 'qArea', b * h, u + '²', { kind: 'poly', depth: .3, pts: [[x0, y0], [x0 + b, y0], [x0 + b + dx, y0 + h], [x0 + dx, y0 + h]], sides: [`${b} ${u}`, `${s} ${u}`, null, null], heights: [[[x0 + dx, y0], [x0 + dx, y0 + h], `${h} ${u}`]], grid: [x0, y0, x0 + b + dx, y0 + h], shape: 'romboide' },
        [{ v: b * s, why: 'wLadoInclinado' }, { v: 2 * (b + s), why: 'wPerimetro' }], `${b} × ${h}`);
    },
    romboA(r) {
      // diagonales de 4 a 8 (la menor, de 4 a 6) para que el rombo no salga aplastado; las dos se rotulan D y d
      let D, d; do { D = 2 * r.int(2, 4); d = 2 * r.int(2, 3); } while (D <= d);
      const u = r.pick(['cm', 'm']);
      return num('romboA', 'K3', 'qAreaRombo', D * d / 2, u + '²', { kind: 'poly', depth: .3, pts: [[0, -d / 2], [D / 2, 0], [0, d / 2], [-D / 2, 0]], heights: [[[-D / 2, 0], [D / 2, 0], `D = ${D} ${u}`], [[0, -d / 2], [0, d / 2], `d = ${d} ${u}`]], grid: [-D / 2, -d / 2, D / 2, d / 2], shape: 'rombo' },
        [{ v: D * d, why: 'wMitad' }, { v: D + d, why: 'wSumaLados' }], `${D} × ${d} : 2`);
    },
    trapecioA(r) {
      let B, b, h; do { B = r.int(5, 9); b = r.int(2, B - 2); h = r.int(2, 5); } while (((B + b) * h) % 2);
      const u = r.pick(['cm', 'm']), x0 = -B / 2, y0 = -h / 2, left = r.int(0, B - b);
      return num('trapecioA', 'K3', 'qArea', (B + b) * h / 2, u + '²', { kind: 'poly', depth: .3, pts: [[x0, y0], [x0 + B, y0], [x0 + left + b, y0 + h], [x0 + left, y0 + h]], sides: [`${B} ${u}`, null, `${b} ${u}`, null], heights: [[[x0 + left, y0], [x0 + left, y0 + h], `${h} ${u}`]], grid: [x0, y0, x0 + B, y0 + h], shape: 'trapecio' },
        [{ v: (B + b) * h, why: 'wMitad' }, { v: B * h, why: 'wBaseMayor' }], `(${B} + ${b}) × ${h} : 2`);
    },
    compuesta(r) {
      const W = r.int(5, 9), H = r.int(4, 6), w = r.int(2, W - 2), h = r.int(1, H - 2), u = r.pick(['cm', 'm']);
      const x0 = -W / 2, y0 = -H / 2;
      const pts = [[x0, y0], [x0 + W, y0], [x0 + W, y0 + H - h], [x0 + W - w, y0 + H - h], [x0 + W - w, y0 + H], [x0, y0 + H]];
      return num('compuesta', 'K3', 'qArea', W * H - w * h, u + '²', { kind: 'poly', depth: .3, pts, sides: [`${W} ${u}`, `${H - h} ${u}`, `${w} ${u}`, `${h} ${u}`, `${W - w} ${u}`, `${H} ${u}`], grid: [x0, y0, x0 + W, y0 + H], shape: 'compuesta' },
        [{ v: W * H, why: 'wHueco' }, { v: 2 * (W + H), why: 'wPerimetro' }], `${W} × ${H} − ${w} × ${h}`);
    },
    perimetro(r) {
      const b = r.int(3, 9), h = r.int(2, 6), u = r.pick(['cm', 'm']), x0 = -b / 2, y0 = -h / 2;
      return num('perimetro', 'K3', 'qPerimetro', 2 * (b + h), u, { kind: 'poly', depth: .3, pts: square(x0, y0, b, h), sides: [`${b} ${u}`, `${h} ${u}`, null, null], angles: [true, null, null, null], shape: 'perimetro' },
        [{ v: b * h, why: 'wArea' }, { v: b + h, why: 'wDosLados' }], `${b} + ${h} + ${b} + ${h}`);
    },
    construirArea(r, elite) {
      let N, P = null;
      if (elite) { const w = r.int(2, 8), h = r.int(2, 5); N = w * h; P = 2 * (w + h); }
      else N = r.pick([6, 8, 10, 12, 15, 18, 20, 24]);
      let b; do b = { x: r.int(1, 4), y: r.int(1, 3) }; while (b.x * b.y === N);
      return { t: 'construirArea', k: 'build', rule: 'K3', q: P ? 'qConstruirAreaP' : 'qConstruirArea', qv: { n: N, p: P }, goal: { area: N, per: P }, b, lim: { x: [1, 9], y: [1, 6] }, fig: null };
    },
    // ---- Nivel 3: El templo (volúmenes y cuerpos) ----
    cubitos(r) {
      const a = r.int(2, 5), b = r.int(2, 4), c = r.int(1, 3);
      return num('cubitos', 'K4', 'qCubitos', a * b * c, 'u³', { kind: 'solid', solid: 'ortoedro', dims: [a, b, c], cubes: true, labels: dimLabels(a, b, c, '') },
        [{ v: a * b, why: 'wUnaCapa' }, { v: a + b + c, why: 'wSumaAristas' }], `${a} × ${b} × ${c}`);
    },
    ortoedro(r) {
      const a = r.int(2, 8), b = r.int(2, 6), c = r.int(2, 5), u = r.pick(['cm', 'm']);
      return num('ortoedro', 'K4', 'qVolumen', a * b * c, u + '³', { kind: 'solid', solid: 'ortoedro', dims: [a, b, c], labels: dimLabels(a, b, c, ' ' + u), shape: 'ortoedro' },
        [{ v: a * b, why: 'wBase' }, { v: a + b + c, why: 'wSumaAristas' }, { v: 2 * (a * b + b * c + a * c), why: 'wSuperficie' }], `${a} × ${b} × ${c}`);
    },
    cubo(r) {
      const l = r.int(2, 6), u = r.pick(['cm', 'm']);
      return num('cubo', 'K4', 'qVolumen', l ** 3, u + '³', { kind: 'solid', solid: 'cubo', dims: [l, l, l], labels: [[`${l} ${u}`, [0, -1.12, 1.12]]], shape: 'cubo' },
        [{ v: l * l, why: 'wBase' }, { v: 3 * l, why: 'wSumaAristas' }, { v: 6 * l * l, why: 'wSuperficie' }], `${l} × ${l} × ${l}`);
    },
    prismaTri(r) {
      let p, q; do { p = r.int(2, 6); q = r.int(2, 5); } while ((p * q) % 2);
      const h = r.int(2, 6), u = r.pick(['cm', 'm']);
      return num('prismaTri', 'K4', 'qVolumen', p * q / 2 * h, u + '³', { kind: 'solid', solid: 'prisma_tri', dims: [p, q, h],
        labels: [[`${p} ${u}`, [0, -1.12, 1.12]], [`${q} ${u}`, [-1.15, -1.12, 0]], [`${h} ${u}`, [-1.15, 0, 1.15]]], shape: 'prisma_tri' },
        [{ v: p * q * h, why: 'wMitadBase' }, { v: p * q / 2, why: 'wBase' }], `${p} × ${q} : 2 × ${h}`);
    },
    elementos(r) {
      const solids = { cubo: [6, 12, 8], prisma_tri: [5, 9, 6], prisma_hex: [8, 18, 12], piramide: [5, 8, 5] };
      const solid = r.pick(Object.keys(solids)), which = r.int(0, 2), what = ['caras', 'aristas', 'vertices'][which];
      return num('elementos', 'K2', 'qElementos', solids[solid][which], '', { kind: 'solid', solid, dims: [2, 2, 2] }, [], null, { qv: { what, solid } });
    },
    cuerpo(r) {
      const solid = r.pick(['cubo', 'prisma_tri', 'prisma_hex', 'piramide', 'cilindro', 'cono', 'esfera']);
      const redondo = ['cilindro', 'cono', 'esfera'].includes(solid);
      return choice('cuerpo', 'K2', 'qCuerpo', [['poliedro', 'redondo']], [redondo ? 'redondo' : 'poliedro'], { kind: 'solid', solid, dims: [2, 2, 2] },
        { trap: solid === 'cono' || solid === 'cilindro' ? { poliedro: 'K2' } : {} });
    },
    construirVol(r) {
      const N = r.pick([8, 12, 18, 20, 24, 30, 36]);
      let b; do b = { x: r.int(1, 3), y: r.int(1, 3), z: r.int(1, 2) }; while (b.x * b.y * b.z === N);
      return { t: 'construirVol', k: 'build', rule: 'K4', q: 'qConstruirVol', qv: { n: N }, goal: { vol: N }, b, lim: { x: [1, 6], y: [1, 5], z: [1, 4] }, fig: null };
    },
  };
  function dimLabels(a, b, c, u) {
    return [[`${a}${u}`, [0, -1.12, 1.12]], [`${b}${u}`, [1.15, -1.12, 0]], [`${c}${u}`, [1.15, 0, 1.15]]];
  }
  // Triángulo que se construye: base fija de (−3,0) a (3,0) y el tercer vértice en (x, y).
  const TRI_BASE = [[-3, 0], [3, 0]];
  function okTri(b, goal) {
    const c = triClass([...TRI_BASE, [b.x, b.y]]);
    return !c.flat && (!goal[0] || c.lados === goal[0]) && (!goal[1] || c.angulos === goal[1]);
  }
  function buildOk(ch, b) {
    if (ch.t === 'construirTri') return okTri(b, ch.goal);
    if (ch.t === 'construirArea') return b.x * b.y === ch.goal.area && (!ch.goal.per || 2 * (b.x + b.y) === ch.goal.per);
    return b.x * b.y * b.z === ch.goal.vol;
  }
  // El error típico al construir: rectángulo con perímetro N en vez de área N; ortoedro con base N.
  function buildTrap(ch, b) {
    if (ch.t === 'construirArea') return !ch.goal.per && 2 * (b.x + b.y) === ch.goal.area && b.x * b.y !== ch.goal.area;
    if (ch.t === 'construirVol') return b.x * b.y === ch.goal.vol && b.z > 1;
    return false;
  }

  // Qué retos salen en cada nivel y tipo de sala («+»: la versión difícil del generador).
  const POOLS = {
    0: { practica: ['triLados'], reto: ['triLados', 'triAngulos', 'anguloTipo', 'cuadrilatero', 'poligono', 'anguloFalta', 'construirTri'], elite: ['triDoble', 'anguloFalta', 'cuadrilatero', 'construirTri+'] },
    1: { reto: ['rect', 'cuadradoA', 'trianguloA', 'perimetro', 'construirArea'], elite: ['romboideA', 'romboA', 'trapecioA', 'compuesta', 'construirArea+'] },
    2: { reto: ['cubitos', 'ortoedro', 'cubo', 'cuerpo', 'elementos', 'construirVol'], elite: ['prismaTri', 'ortoedro', 'elementos', 'construirVol'] },
  };
  function makeChallenge(S, rand) {
    const r = R(rand), pools = POOLS[S.level];
    const kind = S.kind === 'jefe' ? (S.got % 2 ? 'reto' : 'elite') : S.kind;
    const all = pools[kind] || pools.reto;
    let pool = all.filter((g) => g.replace('+', '') !== S.lastT);
    if (!pool.length) pool = all;
    const name = r.pick(pool);
    const ch = G[name.replace('+', '')](r, name.endsWith('+'));
    if (ch.k === 'choice') ch.sel = ch.groups.map(() => null);
    S.lastT = ch.t;
    return ch;
  }

  // ---------- estado ----------
  function start(seed, tier, rand) {
    const T = config.tiers[tier] ?? config.tiers[1];
    const S = {
      tier, level: 0, room: 0, kind: 'practica', path: ['practica'], doors: [], offers: [],
      hearts: T.hearts, maxHearts: T.hearts, torch: T.torch, torchMax: T.torch, gems: 0,
      tools: { escudo: 0, lupa: 1, cuadricula: false, cubitos: false, formula: false }, hadShield: false, shieldUsed: false,
      mode: 'solve', ch: null, got: 0, need: 1, entry: '', hinted: false,
      solved: 0, missed: 0, practiceMiss: 0, fid: 0, startLevel: 0, lastT: null,
      last: null, notice: 'start', nv: {}, ok: null, reward: 0,
    };
    S.ch = makeChallenge(S, rand);
    return S;
  }
  // Empezar en otro nivel (la web lo permite cuando ya lo has alcanzado): las herramientas básicas de regalo.
  function jumpTo(S, level, rand) {
    S.level = level; S.room = 0; S.kind = 'reto'; S.path = ['reto']; S.startLevel = level;
    if (level >= 1) S.tools.cuadricula = true;
    if (level >= 2) S.tools.cubitos = true;
    S.tools.escudo = 1; S.hadShield = true;
    enterSolve(S, rand);
    note(S, null, 'jump', true, { level });
  }
  function enterSolve(S, rand) {
    S.mode = 'solve'; S.got = 0; S.need = config.need[S.kind] || 1;
    S.ch = makeChallenge(S, rand); S.entry = ''; S.hinted = false; S.torch = S.torchMax; S.fid = 0;
  }
  function status(S) {
    if (S.hearts <= 0) return 'lost';
    if (S.mode === 'done') return 'won';
    return 'playing';
  }

  const KEYS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
  const AXES = (S) => (S.level === 2 ? ['x', 'y', 'z'] : ['x', 'y']);
  function actions(S) {
    if (status(S) !== 'playing') return [];
    if (S.mode === 'map') return S.doors.map((k, i) => ({ id: 'door-' + i, type: 'door', room: k, ...(i === 0 ? { idle: true } : {}) }));
    if (S.mode === 'draft') return S.offers.map((t, i) => ({ id: 'pick-' + i, type: 'pick', tool: t, ...(i === 0 ? { idle: true } : {}) }));
    const ch = S.ch, out = [];
    if (ch.k === 'choice') {
      ch.groups.forEach((g, gi) => g.forEach((id, i) => {
        if (!ch.hidden?.includes(id)) out.push({ id: `opt-${gi}-${i}`, type: 'opt', g: gi, opt: id });
      }));
      if (ch.sel.every((x) => x)) out.push({ id: 'check', type: 'check' });
    } else if (ch.k === 'num') {
      if (S.entry.length < config.maxDigits) KEYS.forEach((k) => { if (!(k === '0' && S.entry === '')) out.push({ id: 'key-' + k, type: 'key', key: k }); });
      if (S.entry) out.push({ id: 'key-del', type: 'del' }, { id: 'check', type: 'check' });
    } else {
      for (const ax of AXES(S)) {
        const [lo, hi] = ch.lim[ax];
        if (ch.b[ax] < hi) out.push({ id: `adj-${ax}-up`, type: 'adj', ax, d: 1 });
        if (ch.b[ax] > lo) out.push({ id: `adj-${ax}-down`, type: 'adj', ax, d: -1 });
      }
      out.push({ id: 'check', type: 'check' });
    }
    if (S.tools.lupa > 0 && !S.hinted && S.kind !== 'practica') out.push({ id: 'hint', type: 'hint' });
    out.push({ id: 'wait', type: 'wait', idle: true });
    return out;
  }

  function note(S, id, notice, ok, nv = {}) { S.last = id; S.notice = notice; S.ok = ok; S.nv = nv; }
  function answerOf(ch) {
    if (ch.k === 'num') return { n: ch.ans, unit: ch.unit };
    if (ch.k === 'choice') return { ids: ch.ans.slice() };
    return { goal: ch.goal, t: ch.t };
  }
  function correct(S) {
    const ch = S.ch;
    if (ch.k === 'choice') return ch.sel.every((x, i) => x === ch.ans[i]);
    if (ch.k === 'num') return Number(S.entry) === ch.ans;
    return buildOk(ch, ch.b);
  }
  // Por qué ha fallado (clave del texto que lo explica), si es un error típico.
  function wrongWhy(S) {
    const ch = S.ch;
    if (ch.k === 'num') return ch.miss.find((m) => m.v === Number(S.entry))?.why || null;
    if (ch.k === 'choice') { const bad = ch.sel.find((x, i) => x !== ch.ans[i]); return bad && ch.trap[bad] ? 'trap' : null; }
    return buildTrap(ch, ch.b) ? 'trap' : null;
  }

  function roomDone(S, rand) {
    S.gems += config.gems[S.kind] || 0;
    if (S.room >= config.rooms - 1) {
      // guardián vencido: siguiente nivel o fin de la expedición
      if (S.level >= config.levels.length - 1) { S.mode = 'done'; return 'won'; }
      S.level += 1; S.room = 0; S.kind = 'reto'; S.path = ['reto']; S.shieldUsed = false;
      if (S.hadShield) S.tools.escudo = 1;
      enterSolve(S, rand);
      return 'level';
    }
    S.mode = 'map';
    S.doors = nextDoors(S, rand);
    return 'room';
  }
  function nextDoors(S, rand) {
    if (S.room + 1 >= config.rooms - 1) return ['jefe'];
    const r = R(rand), a = r.pick(config.doorKinds);
    let b; do b = r.pick(config.doorKinds); while (b === a);
    return [a, b];
  }
  function offerTools(S, rand) {
    const pool = config.tools.filter((t) => {
      if (t === 'escudo') return !S.hadShield;
      if (t === 'cuadricula' || t === 'cubitos' || t === 'formula') return !S.tools[t];
      if (t === 'corazon') return S.maxHearts < config.maxHearts;
      return true;
    });
    return R(rand).shuffle(pool).slice(0, 3);
  }

  function apply(S, a, tools) {
    const rand = tools.rand;
    S.reward = 0;
    if (a.type === 'door') {
      S.room += 1; S.kind = a.room; S.path.push(a.room); S.doors = [];
      if (a.room === 'tesoro') { S.mode = 'draft'; S.offers = offerTools(S, rand); note(S, a.id, 'tesoro', true); return; }
      if (a.room === 'descanso') {
        if (S.hearts < S.maxHearts) { S.hearts += 1; note(S, a.id, 'descanso', true); }
        else { S.gems += 2; note(S, a.id, 'descansoLleno', true); }
        S.mode = 'map'; S.doors = nextDoors(S, rand);
        return;
      }
      enterSolve(S, rand);
      note(S, a.id, a.room === 'jefe' ? 'jefe' : a.room === 'elite' ? 'elite' : 'sala', true, { need: S.need });
      return;
    }
    if (a.type === 'pick') {
      const t = a.tool;
      if (t === 'lupa') S.tools.lupa += 2;
      else if (t === 'corazon') { S.maxHearts = Math.min(config.maxHearts, S.maxHearts + 1); S.hearts = Math.min(S.maxHearts, S.hearts + 1); }
      else if (t === 'escudo') { S.tools.escudo = 1; S.hadShield = true; }
      else S.tools[t] = true;
      S.offers = []; S.mode = 'map'; S.doors = nextDoors(S, rand);
      note(S, a.id, 'tool', true, { tool: t });
      return;
    }
    const ch = S.ch;
    // Cada 4 toques sin comprobar, la antorcha se consume un poco: ningún reto dura para siempre.
    if (['opt', 'key', 'del', 'adj'].includes(a.type)) {
      S.fid = (S.fid || 0) + 1;
      if (S.fid % config.burnEvery === 0) {
        S.torch -= 1;
        if (S.torch <= 0) { miss(S, rand, true); return; }
      }
    }
    if (a.type === 'opt') {
      ch.sel[a.g] = ch.sel[a.g] === a.opt ? null : a.opt;
      note(S, a.id, 'picked', true, { opt: a.opt, on: ch.sel[a.g] === a.opt });
      return;
    }
    if (a.type === 'key') { S.entry += a.key; note(S, a.id, 'typed', true, { entry: S.entry, unit: ch.unit }); return; }
    if (a.type === 'del') { S.entry = S.entry.slice(0, -1); note(S, a.id, 'typed', true, { entry: S.entry, unit: ch.unit }); return; }
    if (a.type === 'adj') {
      ch.b[a.ax] += a.d;
      note(S, a.id, 'moved', true, { ...ch.b });
      return;
    }
    if (a.type === 'hint') {
      S.tools.lupa -= 1; S.hinted = true;
      if (ch.k === 'choice') {
        // deja la buena y una mala en cada grupo
        ch.hidden = [];
        ch.groups.forEach((g, gi) => {
          g.filter((id) => id !== ch.ans[gi]).slice(1).forEach((id) => ch.hidden.push(id));
          if (ch.hidden.includes(ch.sel[gi])) ch.sel[gi] = null;
        });
      }
      note(S, a.id, 'hint', true, { calc: ch.calc || '' });
      return;
    }
    if (a.type === 'wait') {
      S.torch -= 1;
      if (S.torch > 0) { note(S, a.id, 'waiting', true, { torch: S.torch }); return; }
      miss(S, rand, true);
      return;
    }
    if (a.type === 'check') {
      if (correct(S)) {
        S.solved += 1; S.got += 1;
        const nv = { ans: answerOf(ch), t: ch.t, kind: S.kind };
        if (S.got >= S.need) {
          const gems = config.gems[S.kind] || 0, what = roomDone(S, rand);
          S.reward = what === 'won' ? 1 : 0.3;
          note(S, 'check', what === 'won' ? 'won' : what === 'level' ? 'levelUp' : nv.kind === 'jefe' ? 'bossDown' : 'right', true, { ...nv, level: S.level, gems });
        } else {
          S.reward = 0.15;
          S.ch = makeChallenge(S, rand); S.entry = ''; S.hinted = false; S.torch = S.torchMax; S.fid = 0;
          note(S, 'check', 'rightMore', true, { ...nv, left: S.need - S.got });
        }
        return;
      }
      miss(S, rand, false);
    }
  }

  // Fallo (o antorcha apagada): corazón menos (salvo en la práctica o con escudo) y otro reto parecido.
  function miss(S, rand, timeout) {
    const ch = S.ch, id = timeout ? 'wait' : 'check';
    const nv = { ans: answerOf(ch), t: ch.t, why: timeout ? '' : (wrongWhy(S) || ''), got: S.entry, calc: ch.calc || '', sel: ch.sel ? ch.sel.slice() : null };
    if (S.kind === 'practica') {
      S.practiceMiss += 1;
      if (S.practiceMiss >= 2) { roomDone(S, rand); note(S, id, 'practiceDone', false, nv); return; } // nadie se queda atascado
      S.ch = makeChallenge(S, rand); S.entry = ''; S.hinted = false; S.torch = S.torchMax; S.fid = 0;
      note(S, id, timeout ? 'practiceTime' : 'practiceWrong', false, nv);
      return;
    }
    let notice = timeout ? 'timeout' : 'wrong';
    if (S.tools.escudo > 0 && !S.shieldUsed) { S.shieldUsed = true; S.tools.escudo = 0; notice += 'Shield'; }
    else { S.hearts -= 1; S.missed += 1; S.reward = -0.3; }
    if (S.hearts <= 0) { note(S, id, 'lost', false, nv); return; }
    S.ch = makeChallenge(S, rand); S.entry = ''; S.hinted = false; S.torch = S.torchMax; S.fid = 0;
    note(S, id, notice, false, nv);
  }

  function phase(S) {
    if (S.kind === 'practica') return 'practica';
    return config.levels[S.level];
  }

  // ---------- observación (entorno) ----------
  function observe(S) {
    const ch = S.mode === 'solve' && S.ch ? S.ch : null;
    return {
      level: S.level, room: S.room, kind: S.kind, mode: S.mode, hearts: S.hearts, gems: S.gems, torch: S.torch,
      doors: S.doors.slice(), offers: S.offers.slice(),
      tools: Object.keys(S.tools).filter((t) => S.tools[t]).sort(),
      challenge: {
        t: ch?.t || '', k: ch?.k || '', groups: ch?.groups || [], sel: (ch?.sel || []).map((x) => x || ''), unit: ch?.unit || '', entry: ch ? S.entry : '',
        fig: ch?.fig ? JSON.stringify(ch.fig) : '', goal: ch?.goal ? JSON.stringify(ch.goal) : '', b: ch?.b ? [ch.b.x, ch.b.y, ch.b.z || 0] : [], q: ch?.q || '', qv: ch ? JSON.stringify(ch.qv) : '',
      },
      solved: S.solved, missed: S.missed,
    };
  }

  // ---------- etiquetas de reglas (K:follow / K:violate) ----------
  function tagsFor(S, a) {
    if (S.mode !== 'solve' || !S.ch) return [];
    const ch = S.ch, K = ch.rule;
    if (a.type === 'opt') {
      // quitar una marca buena va contra la regla; quitar una mala, no
      if (ch.sel[a.g] === a.opt) return a.opt === ch.ans[a.g] ? [K + ':violate'] : [];
      if (ch.ans[a.g] === a.opt) return [K + ':follow'];
      return [(ch.trap[a.opt] || K) + ':violate'];
    }
    if (a.type === 'key') {
      const next = S.entry + a.key;
      if (String(ch.ans).startsWith(next)) return [K + ':follow'];
      return [K + ':violate'];
    }
    if (a.type === 'del') return String(ch.ans).startsWith(S.entry) ? [K + ':violate'] : [];
    if (a.type === 'check') {
      return [K + (correct(S) ? ':follow' : ':violate')];
    }
    if (a.type === 'adj') {
      const b = { ...ch.b, [a.ax]: ch.b[a.ax] + a.d };
      if (buildOk(ch, b) || buildDist(ch, b) < buildDist(ch, ch.b)) return [K + ':follow'];
      return [K + ':violate'];
    }
    return [];
  }
  // Pasos (+/−) hasta la construcción válida más cercana.
  function buildDist(ch, b) {
    let best = Infinity;
    const vol = ch.t === 'construirVol', zs = vol ? range(ch.lim.z) : [0];
    for (const x of range(ch.lim.x)) for (const y of range(ch.lim.y)) for (const z of zs) {
      if (buildOk(ch, vol ? { x, y, z } : { x, y })) best = Math.min(best, Math.abs(x - b.x) + Math.abs(y - b.y) + (vol ? Math.abs(z - b.z) : 0));
    }
    return best;
  }
  function range([lo, hi]) { const o = []; for (let i = lo; i <= hi; i++) o.push(i); return o; }

  function progress(S) {
    // Salas superadas desde el nivel de salida + lo bien encaminado que va el reto actual + corazones − fallos.
    const rooms = (config.levels.length - S.startLevel) * config.rooms;
    let part = 0;
    if (S.mode === 'solve' && S.ch) {
      const ch = S.ch;
      let step = 0;
      if (ch.k === 'choice') step = ch.sel.filter((x, i) => x === ch.ans[i]).length / ch.sel.length * 0.8;
      else if (ch.k === 'num') { const ans = String(ch.ans); step = S.entry && ans.startsWith(S.entry) ? S.entry.length / ans.length * 0.8 : 0; }
      else { const d = buildDist(ch, ch.b); step = d === 0 ? 0.9 : Math.max(0, 0.8 - d * 0.1); }
      part = (S.got + step) / S.need;
    }
    const done = S.mode === 'done' ? rooms : (S.level - S.startLevel) * config.rooms + S.room + part * 0.9;
    const v = (done + 0.15 * S.hearts - 0.3 * S.missed) / (rooms + 1);
    return Math.max(0, Math.min(1, v));
  }

  window.GAME_RULES = {
    config, POOLS, G, actions, apply, status, phase, observe, progress, triClass, okTri, buildOk, buildDist, jumpTo, TRI_BASE,
    init(seed, tools) { return start(seed, config.browserTier, tools.rand); },
    tags(S, a) { return tagsFor(S, a); },
    env: {
      observe,
      reward: (S) => S.reward,
      task({ difficulty }) { return { tier: tiers[difficulty] ?? 1 }; },
      setup(S, task) {
        let word = (S.seed ^ 0x9e3779b9) >>> 0;
        const random = () => { word = (Math.imul(word, 1664525) + 1013904223) >>> 0; return word / 4294967296; };
        const fresh = start(S.seed, task.spec.tier, random);
        for (const k of Object.keys(S)) if (!['_rng', 'seed', 'turn', 'log'].includes(k)) delete S[k];
        Object.assign(S, fresh);
      },
      verify(S) {
        const outcome = status(S);
        return { success: outcome === 'won', outcome, score: S.solved,
          metrics: { solved: S.solved, missed: S.missed, hearts: S.hearts, gems: S.gems, level: S.level + 1 } };
      },
      counterfactual(S) { return [{ ...clone(S), _rng: (S._rng ^ 311) >>> 0 }]; },
    },
  };
})();
