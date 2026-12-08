// Política informada: resuelve cada reto con lo que el jugador ve (la figura, sus medidas y la pregunta).
// No mira la respuesta guardada en el estado: calcula áreas con la fórmula de Gauss sobre los vértices dibujados,
// volúmenes con las medidas del cuerpo y clasifica triángulos y cuadriláteros por sus lados y ángulos.
const EPS = 1e-3;
const near = (a, b, e = EPS) => Math.abs(a - b) < e * Math.max(1, Math.abs(a), Math.abs(b));
const d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
function angles(P) {
  return P.map((p, i) => {
    const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length];
    const u = [a[0] - p[0], a[1] - p[1]], v = [b[0] - p[0], b[1] - p[1]];
    return Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1]) / Math.hypot(...u) / Math.hypot(...v)))) * 180 / Math.PI;
  });
}
const num = (s) => Number(String(s).replace(/[^\d.]/g, ''));
const sides = (P) => P.map((p, i) => d(p, P[(i + 1) % P.length]));
function triKinds(P) {
  const s = sides(P).sort((a, b) => a - b), A = angles(P);
  const lados = near(s[0], s[2], 1e-2) ? 'equilatero' : near(s[0], s[1], 1e-2) || near(s[1], s[2], 1e-2) ? 'isosceles' : 'escaleno';
  const big = Math.max(...A);
  const ang = Math.abs(big - 90) < 0.5 ? 'rectangulo' : big > 90 ? 'obtusangulo' : 'acutangulo';
  return { lados, ang };
}
function quadKind(P) {
  const s = sides(P), A = angles(P);
  const par = (i, j) => { const u = [P[(i + 1) % 4][0] - P[i][0], P[(i + 1) % 4][1] - P[i][1]], v = [P[(j + 1) % 4][0] - P[j][0], P[(j + 1) % 4][1] - P[j][1]];
    return Math.abs(u[0] * v[1] - u[1] * v[0]) < 1e-2 * Math.hypot(...u) * Math.hypot(...v); };
  const right = A.every((a) => Math.abs(a - 90) < 0.5), eq4 = s.every((x) => near(x, s[0], 1e-2));
  if (right && eq4) return 'cuadrado';
  if (right) return 'rectangulo';
  if (eq4) return 'rombo';
  if (par(0, 2) && par(1, 3)) return 'romboide';
  if (par(0, 2) || par(1, 3)) return 'trapecio';
  return 'trapezoide';
}
const shoelace = (P) => Math.abs(P.reduce((t, p, i) => t + p[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * p[1], 0)) / 2;
const POLY = { 4: 'cuadrilatero', 5: 'pentagono', 6: 'hexagono', 7: 'heptagono', 8: 'octogono' };
const ELEM = { cubo: [6, 12, 8], prisma_tri: [5, 9, 6], prisma_hex: [8, 18, 12], piramide: [5, 8, 5] };

// Respuesta de un reto a partir de lo visible: {choice:[ids]} o {num} o {build:{x,y,z}}.
export function answer(c) {
  const fig = c.fig ? JSON.parse(c.fig) : null, qv = c.qv ? JSON.parse(c.qv) : {};
  switch (c.t) {
    case 'triLados': { const s = fig.sides.map(num); return { choice: [s[0] === s[1] && s[1] === s[2] ? 'equilatero' : new Set(s).size === 2 ? 'isosceles' : 'escaleno'] }; }
    case 'triAngulos': { const a = fig.angles.map(num), m = Math.max(...a); return { choice: [m === 90 ? 'rectangulo' : m > 90 ? 'obtusangulo' : 'acutangulo'] }; }
    case 'triDoble': { const k = triKinds(fig.pts); return { choice: [k.lados, k.ang] }; }
    case 'anguloTipo': return { choice: [fig.deg < 90 ? 'agudo' : fig.deg === 90 ? 'recto' : fig.deg < 180 ? 'obtuso' : 'llano'] };
    case 'anguloFalta': { const a = fig.angles.filter((x) => x !== '?').map(num); return { num: 180 - a[0] - a[1] }; }
    case 'cuadrilatero': return { choice: [quadKind(fig.pts)] };
    case 'poligono': return { choice: [POLY[fig.pts.length]] };
    case 'perimetro': return { num: Math.round(sides(fig.pts).reduce((a, b) => a + b, 0)) };
    case 'rect': case 'cuadradoA': case 'trianguloA': case 'romboideA': case 'romboA': case 'trapecioA': case 'compuesta':
      return { num: Math.round(shoelace(fig.pts)) };
    case 'cubitos': case 'ortoedro': case 'cubo': return { num: fig.dims[0] * fig.dims[1] * fig.dims[2] };
    case 'prismaTri': return { num: fig.dims[0] * fig.dims[1] / 2 * fig.dims[2] };
    case 'elementos': return { num: ELEM[qv.solid][['caras', 'aristas', 'vertices'].indexOf(qv.what)] };
    case 'cuerpo': return { choice: [['cilindro', 'cono', 'esfera'].includes(fig.solid) ? 'redondo' : 'poliedro'] };
    default: return { build: c.goal ? JSON.parse(c.goal) : null };
  }
}

// ¿La construcción cumple el objetivo? (triángulo con base fija de (−3,0) a (3,0) y vértice (x,y)).
function buildOk(t, goal, b) {
  if (t === 'construirTri') {
    if (b.y === 0) return false;
    const k = triKinds([[-3, 0], [3, 0], [b.x, b.y]]);
    return (!goal[0] || k.lados === goal[0]) && (!goal[1] || k.ang === goal[1]);
  }
  if (t === 'construirArea') return b.x * b.y === goal.area && (!goal.per || 2 * (b.x + b.y) === goal.per);
  return b.x * b.y * b.z === goal.vol;
}
// Siguiente ajuste hacia la construcción válida más cercana.
function buildStep(c, legal) {
  const goal = JSON.parse(c.goal), [x, y, z] = c.b, b = { x, y, z };
  if (buildOk(c.t, goal, b)) return 'check';
  const vol = c.t === 'construirVol';
  let best = null;
  // Límites de los botones +/− (los que se ven desactivados en la pantalla).
  const [x0, x1, y1] = c.t === 'construirTri' ? [-5, 5, 5] : c.t === 'construirArea' ? [1, 9, 6] : [1, 6, 5];
  for (let X = x0; X <= x1; X++) for (let Y = 1; Y <= y1; Y++) for (let Z = vol ? 1 : 0; Z <= (vol ? 4 : 0); Z++) {
    if (!buildOk(c.t, goal, { x: X, y: Y, z: Z })) continue;
    const dist = Math.abs(X - x) + Math.abs(Y - y) + Math.abs(Z - z);
    if (!best || dist < best.dist) best = { dist, X, Y, Z };
  }
  if (!best) return 'check';
  const tries = [['x', best.X - x], ['y', best.Y - y], ['z', best.Z - z]];
  for (const [ax, delta] of tries) if (delta) { const id = `adj-${ax}-${delta > 0 ? 'up' : 'down'}`; if (legal.includes(id)) return id; }
  return 'check';
}

const TOOL_PREF = ['escudo', 'corazon', 'formula', 'cuadricula', 'cubitos', 'lupa'];
export function chooseAction({ observation: o, legal }) {
  const ids = legal.map((a) => (typeof a === 'string' ? a : a.id));
  if (o.mode === 'map') {
    // Con pocos corazones, mejor hoguera o tesoro; si no, reto normal antes que élite.
    const pref = o.hearts <= 2 ? ['descanso', 'tesoro', 'reto', 'elite', 'jefe'] : ['tesoro', 'reto', 'elite', 'descanso', 'jefe'];
    const i = o.doors.map((k) => pref.indexOf(k)).reduce((b, v, j, a) => (v < a[b] ? j : b), 0);
    return 'door-' + i;
  }
  if (o.mode === 'draft') {
    const best = [...o.offers].sort((a, b) => TOOL_PREF.indexOf(a) - TOOL_PREF.indexOf(b))[0];
    return 'pick-' + o.offers.indexOf(best);
  }
  const c = o.challenge;
  if (c.k === 'build') return buildStep(c, ids);
  const ans = answer(c);
  if (c.k === 'choice') {
    for (let g = 0; g < c.groups.length; g++) {
      if (c.sel[g] === ans.choice[g]) continue;
      const id = `opt-${g}-${c.groups[g].indexOf(ans.choice[g])}`;
      if (ids.includes(id)) return id;
    }
    return ids.includes('check') ? 'check' : ids[0];
  }
  const want = String(ans.num);
  if (c.entry === want) return 'check';
  if (!want.startsWith(c.entry)) return 'key-del';
  const id = 'key-' + want[c.entry.length];
  return ids.includes(id) ? id : ids[0];
}
