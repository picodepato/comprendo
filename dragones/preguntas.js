/* COMPRENDO · Dragones contra esqueletos: preguntas de mates cortas y con respuesta exacta (sin IA).
   gen(tema, curso, rnd, lang) → {t: enunciado, e: operación (o ""), o: [4 opciones], k: la buena}
   Temas: ops (enteros), frac (fracciones), pct (porcentajes), pot (potencias y raíces), ecu (ecuaciones), geo (geometría), mix (de todo).
   Curso 1..4 (1.º a 4.º ESO): sube la dificultad. rnd: función 0..1 (con semilla en las pruebas).
   Las opciones malas son errores típicos (y nunca valen lo mismo que la buena). */
(() => {
const M = "−";
const s = n => n < 0 ? M + (-n) : String(n);
const p = n => n < 0 ? "(" + s(n) + ")" : String(n);
const SUP = {"0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "-": "⁻"};
const sup = e => String(e).split("").map(c => SUP[c] || c).join("");
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
const fr = (n, d) => { if (d < 0) { n = -n; d = -d; } const g = gcd(n, d); return {n: n / g, d: d / g}; };
const fadd = (a, b) => fr(a.n * b.d + b.n * a.d, a.d * b.d), fsub = (a, b) => fr(a.n * b.d - b.n * a.d, a.d * b.d);
const fmul = (a, b) => fr(a.n * b.n, a.d * b.d), fdiv = (a, b) => fr(a.n * b.d, a.d * b.n);
const fs = f => f.d === 1 ? s(f.n) : s(f.n) + "/" + f.d;
const fraw = (n, d) => n + "/" + d;

const TQ = {
  es: {calc: "Calcula:", simp: "Calcula y simplifica:", una: "Escríbelo como una sola potencia:", sci: "Calcula (notación científica):", rad: "Simplifica la raíz:", ecu: "Resuelve la ecuación:",
    pct_of: "¿Cuánto es el {p} % de {n}?", pct_down: "Una camiseta cuesta {n} € y la rebajan un {p} %. ¿Cuánto cuesta ahora?", pct_up: "Una entrada cuesta {n} € y sube un {p} %. ¿Cuánto cuesta ahora?",
    pct_back: "Después de subir un {p} %, un precio es {f} €. ¿Cuánto costaba antes?", pct_which: "¿Qué porcentaje de {n} es {a}?",
    rect_p: "Un rectángulo mide {l} cm de largo y {w} cm de ancho. ¿Cuál es su perímetro?", rect_a: "Un rectángulo mide {l} cm de largo y {w} cm de ancho. ¿Cuál es su área?",
    ang: "Dos ángulos de un triángulo miden {a}° y {b}°. ¿Cuánto mide el tercero?", tri_a: "Un triángulo tiene {b} cm de base y {h} cm de altura. ¿Cuál es su área?",
    circ_a: "Un círculo tiene {r} cm de radio. ¿Cuál es su área?", circ_p: "Un círculo tiene {r} cm de radio. ¿Cuánto mide su circunferencia?",
    pit_h: "Los catetos de un triángulo rectángulo miden {a} cm y {b} cm. ¿Cuánto mide la hipotenusa?", pit_c: "Un triángulo rectángulo tiene una hipotenusa de {c} cm y un cateto de {a} cm. ¿Cuánto mide el otro cateto?",
    vol_p: "Una caja mide {l} cm × {w} cm × {h} cm. ¿Cuál es su volumen?", vol_c: "Un cubo tiene {a} cm de arista. ¿Cuál es su volumen?", vol_cil: "Un cilindro tiene {r} cm de radio y {h} cm de altura. ¿Cuál es su volumen?"},
  en: {calc: "Work out:", simp: "Work out and simplify:", una: "Write it as a single power:", sci: "Work out (scientific notation):", rad: "Simplify the root:", ecu: "Solve the equation:",
    pct_of: "What is {p}% of {n}?", pct_down: "A T-shirt costs €{n} and is reduced by {p}%. How much does it cost now?", pct_up: "A ticket costs €{n} and goes up by {p}%. How much does it cost now?",
    pct_back: "After going up by {p}%, a price is €{f}. How much was it before?", pct_which: "What percentage of {n} is {a}?",
    rect_p: "A rectangle is {l} cm long and {w} cm wide. What is its perimeter?", rect_a: "A rectangle is {l} cm long and {w} cm wide. What is its area?",
    ang: "Two angles of a triangle are {a}° and {b}°. How big is the third one?", tri_a: "A triangle has a base of {b} cm and a height of {h} cm. What is its area?",
    circ_a: "A circle has a radius of {r} cm. What is its area?", circ_p: "A circle has a radius of {r} cm. What is its circumference?",
    pit_h: "The legs of a right triangle are {a} cm and {b} cm. How long is the hypotenuse?", pit_c: "A right triangle has a hypotenuse of {c} cm and one leg of {a} cm. How long is the other leg?",
    vol_p: "A box is {l} cm × {w} cm × {h} cm. What is its volume?", vol_c: "A cube has edges of {a} cm. What is its volume?", vol_cil: "A cylinder has a radius of {r} cm and a height of {h} cm. What is its volume?"},
  ca: {calc: "Calcula:", simp: "Calcula i simplifica:", una: "Escriu-ho com una sola potència:", sci: "Calcula (notació científica):", rad: "Simplifica l’arrel:", ecu: "Resol l’equació:",
    pct_of: "Quant és el {p} % de {n}?", pct_down: "Una samarreta costa {n} € i la rebaixen un {p} %. Quant costa ara?", pct_up: "Una entrada costa {n} € i puja un {p} %. Quant costa ara?",
    pct_back: "Després de pujar un {p} %, un preu és {f} €. Quant costava abans?", pct_which: "Quin percentatge de {n} és {a}?",
    rect_p: "Un rectangle fa {l} cm de llarg i {w} cm d’ample. Quin és el seu perímetre?", rect_a: "Un rectangle fa {l} cm de llarg i {w} cm d’ample. Quina és la seua àrea?",
    ang: "Dos angles d’un triangle mesuren {a}° i {b}°. Quant mesura el tercer?", tri_a: "Un triangle té {b} cm de base i {h} cm d’altura. Quina és la seua àrea?",
    circ_a: "Un cercle té {r} cm de radi. Quina és la seua àrea?", circ_p: "Un cercle té {r} cm de radi. Quant mesura la seua circumferència?",
    pit_h: "Els catets d’un triangle rectangle mesuren {a} cm i {b} cm. Quant mesura la hipotenusa?", pit_c: "Un triangle rectangle té una hipotenusa de {c} cm i un catet de {a} cm. Quant mesura l’altre catet?",
    vol_p: "Una caixa fa {l} cm × {w} cm × {h} cm. Quin és el seu volum?", vol_c: "Un cub té {a} cm d’aresta. Quin és el seu volum?", vol_cil: "Un cilindre té {r} cm de radi i {h} cm d’altura. Quin és el seu volum?"}
};

function Rn(f) {
  const int = (a, b) => a + Math.floor(f() * (b - a + 1));
  return {f, int, nz: (a, b) => { let v = 0, n = 0; while (!v && n++ < 50) v = int(a, b); return v || 1; }, pick: a => a[Math.floor(f() * a.length)],
    mez: a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }};
}
/* 4 opciones distintas: la buena y 3 malas (de la lista; si faltan, las de relleno) */
function opciones(R, ok, malas, relleno) {
  const o = [ok];
  for (const m of [...malas, ...(relleno || [])]) { if (o.length >= 4) break; if (m != null && m !== "" && !o.includes(m) && !/NaN|Infinity|undefined/.test(m)) o.push(m); }
  let i = 1; while (o.length < 4 && i < 40) { const m = ok + " (" + i++ + ")"; if (!o.includes(m)) o.push(m); } /* no debería pasar */
  const mez = R.mez(o);
  return {o: mez, k: mez.indexOf(ok)};
}
const num = (R, ok, malas, u = "") => opciones(R, s(ok) + u, malas.filter(x => Number.isFinite(x)).map(x => s(x) + u), [ok + 1, ok - 1, ok + 2, ok - 2, ok + 10, ok - 10].map(x => s(x) + u));

/* ---------- operaciones con enteros ---------- */
function ops(R, c) {
  if (c === 1) {
    const a = R.nz(-12, 12), b = R.nz(-12, 12), op = R.pick(["+", M, "·"]);
    const v = op === "+" ? a + b : op === M ? a - b : a * b;
    return {tk: "calc", e: `${s(a)} ${op} ${p(b)}`, ...num(R, v, [-v, op === "·" ? a + b : a * b, op === M ? a + b : a - b, op === "+" ? Math.abs(a) + Math.abs(b) : -a + b])};
  }
  if (c === 2) {
    const a = R.nz(-10, 10), b = R.nz(-6, 6), d = R.nz(-6, 6), v = a + b * d;
    return {tk: "calc", e: `${s(a)} + ${p(b)} · ${p(d)}`, ...num(R, v, [(a + b) * d, a - b * d, -v, a + b + d])};
  }
  if (c === 3) {
    const a = R.nz(-7, 7), b = R.nz(-7, 7), d = R.nz(2, 6) * R.pick([1, -1]), q = R.nz(-6, 6), cc = d * q, v = a * b - cc / d;
    return {tk: "calc", e: `${s(a)} · ${p(b)} ${M} ${p(cc)} : ${p(d)}`, ...num(R, v, [(a * b - cc) / d, a * b + q, -v, a * (b - q)].filter(Number.isInteger))};
  }
  const a = R.nz(-6, 6), b = R.nz(-8, 8), d = R.nz(-8, 8), e = R.nz(2, 5), v = a * (b - d) + e * e;
  return {tk: "calc", e: `${s(a)} · (${s(b)} ${M} ${p(d)}) + ${e}²`, ...num(R, v, [a * b - d + e * e, a * (b - d) + 2 * e, a * (b + d) + e * e, -v])};
}

/* ---------- fracciones ---------- */
function frac(R, c) {
  const fo = (ok, malas) => opciones(R, fs(ok), malas.filter(f => f && Number.isFinite(f.n) && f.d).map(fs), [fadd(ok, fr(1, 2)), fadd(ok, fr(1, ok.d === 1 ? 3 : ok.d)), fsub(ok, fr(1, 3)), fmul(ok, fr(2, 1))].map(fs));
  if (c === 1) {
    const n = R.int(3, 9), a = R.int(1, n - 1), b = R.int(1, n - 1), ok = fr(a + b, n);
    return {tk: "simp", e: `${fraw(a, n)} + ${fraw(b, n)}`, ...fo(ok, [fr(a + b, 2 * n), fr(a * b, n), fr(a + b + 1, n), fr(Math.abs(a - b) || 1, n)])};
  }
  if (c === 2) {
    let b = R.int(2, 8), d = R.int(2, 8); if (d === b) d = b === 8 ? 3 : b + 1;
    const a = R.int(1, b * 2 - 1), cc = R.int(1, d - 1), sum = R.f() < .5, A = fr(a, b), C = fr(cc, d), ok = sum ? fadd(A, C) : fsub(A, C);
    return {tk: "simp", e: `${fraw(a, b)} ${sum ? "+" : M} ${fraw(cc, d)}`, ...fo(ok, [fr(sum ? a + cc : a - cc, b + d), fr(sum ? a + cc : a - cc, b * d), sum ? fsub(A, C) : fadd(A, C)])};
  }
  if (c === 3) {
    const a = R.int(1, 9), b = R.int(2, 9), cc = R.int(1, 9), d = R.int(2, 9), A = fr(a, b), C = fr(cc, d), mul = R.f() < .5, ok = mul ? fmul(A, C) : fdiv(A, C);
    return {tk: "simp", e: `${fraw(a, b)} ${mul ? "·" : ":"} ${fraw(cc, d)}`, ...fo(ok, [mul ? fdiv(A, C) : fmul(A, C), fr(a + cc, b + d), fr(a * d, b * d), fr(b * cc, a * d)])};
  }
  const a = R.int(1, 5), b = R.int(2, 6), cc = R.int(1, 5), d = R.int(2, 6), e = R.int(1, 5), f = R.int(2, 6), A = fr(a, b), C = fr(cc, d), E = fr(e, f);
  const ok = fsub(A, fmul(C, E));
  return {tk: "simp", e: `${fraw(a, b)} ${M} ${fraw(cc, d)} · ${fraw(e, f)}`, ...fo(ok, [fmul(fsub(A, C), E), fadd(A, fmul(C, E)), fsub(A, fdiv(C, E))])};
}

/* ---------- porcentajes ---------- */
function pct(R, c, T) {
  const tx = (k, v) => { let t = T[k]; for (const x in v) t = t.split(`{${x}}`).join(v[x]); return t; };
  if (c === 1) {
    const pp = R.pick([10, 20, 25, 50, 75]), n = 20 * R.int(1, 15), v = n * pp / 100;
    return {t: tx("pct_of", {p: pp, n}), e: "", ...num(R, v, [n * pp / 10, n - v, v + n / 10, pp + n / 10 | 0])};
  }
  if (c === 2) {
    const pp = 5 * R.int(1, 19), n = 20 * R.int(2, 20), v = n * pp / 100;
    return {t: tx("pct_of", {p: pp, n}), e: "", ...num(R, v, [n * pp / 10, n - v, Math.round(n / pp), v + 5])};
  }
  if (c === 3) {
    const pp = R.pick([5, 10, 15, 20, 25, 30, 40, 50]), n = 20 * R.int(2, 15), d = n * pp / 100, down = R.f() < .5, v = down ? n - d : n + d;
    return {t: tx(down ? "pct_down" : "pct_up", {p: pp, n}), e: "", ...num(R, v, [d, down ? n + d : n - d, down ? n - pp : n + pp, n], " €")};
  }
  if (R.f() < .5) {
    const pp = R.pick([10, 20, 25, 50]), o = 20 * R.int(2, 15), f = o * (100 + pp) / 100;
    return {t: tx("pct_back", {p: pp, f}), e: "", ...num(R, o, [Math.round(f * (100 - pp) / 100), f - pp, o + 10, Math.round(f * pp / 100)], " €")};
  }
  const pp = R.pick([5, 10, 20, 25, 40, 50, 60, 75, 80]), n = 20 * R.int(2, 15), a = n * pp / 100;
  return {t: tx("pct_which", {n, a}), e: "", ...num(R, pp, [Math.round(100 * n / a) === pp ? pp + 5 : Math.round(100 * n / a), a, 100 - pp, pp / 5 | 0], " %")};
}

/* ---------- potencias y raíces ---------- */
function pot(R, c) {
  if (c === 1) {
    const t = R.int(0, 2);
    if (t === 0) { const a = R.int(2, 15); return {tk: "calc", e: `${a}²`, ...num(R, a * a, [2 * a, a + 2, a * a + a, (a - 1) * (a - 1)])}; }
    if (t === 1) { const a = R.int(2, 6); return {tk: "calc", e: `${a}³`, ...num(R, a ** 3, [3 * a, a * a, a ** 3 + a, a * 3 + 3])}; }
    const a = R.int(2, 15); return {tk: "calc", e: `√${a * a}`, ...num(R, a, [a * a / 2, 2 * a, a + 1, a - 1].filter(Number.isInteger))};
  }
  if (c === 2) {
    const a = R.int(2, 9), m = R.int(2, 7), n = R.int(2, 5), t = R.int(0, 2), P = k => a + sup(k);
    if (t === 0) return {tk: "una", e: `${P(m)} · ${P(n)}`, ...opciones(R, P(m + n), [P(m * n), (a * a) + sup(m + n), P(Math.abs(m - n))], [P(m + n + 1), P(m + n - 1)])};
    if (t === 1) return {tk: "una", e: `(${P(m)})${sup(n)}`, ...opciones(R, P(m * n), [P(m + n), P(m ** n), (a * n) + sup(m)], [P(m * n + 1), P(m * n - 1)])};
    const mm = m + n; return {tk: "una", e: `${P(mm)} : ${P(n)}`, ...opciones(R, P(mm - n), [P(mm + n), mm % n ? P(mm * n) : P(mm / n), "1" + sup(mm - n)], [P(mm - n + 1), P(mm - n - 1)])};
  }
  if (c === 3) {
    const t = R.int(0, 2);
    if (t === 0) { const a = R.pick([2, 3, 5, 10]), n = R.int(1, 3), ok = fr(1, a ** n); return {tk: "calc", e: `${a}${sup(-n)}`, ...opciones(R, fs(ok), [s(-(a ** n)), fs(fr(-1, a ** n)), s(-a * n)], [fs(fr(1, a * n)), s(a ** n)])}; }
    if (t === 1) { const a = R.int(2, 12); return {tk: "calc", e: `${a}⁰`, ...opciones(R, "1", ["0", s(a), s(-1)], ["10"])}; }
    let a = R.int(1, 5), b = R.int(2, 7); if (a === b) b++;
    const ok = fr(a * a, b * b);
    return {tk: "calc", e: `(${fraw(a, b)})²`, ...opciones(R, fs(ok), [fs(fr(2 * a, 2 * b)), fs(fr(a * a, b)), fs(fr(a, b * b)), fs(fr(2 * a, b))], [fs(fr(a * a + 1, b * b)), fs(fr(a * a, b * b + 1)), fs(fr(a * a + 2, b * b + 1))])};
  }
  if (R.f() < .5) {
    let a = R.int(1, 4), b = R.int(2, 4); while (a * b >= 10) a--;
    const m = R.int(2, 9), n = R.int(2, 9), X = (k, e) => `${k} · 10${sup(e)}`;
    return {tk: "sci", e: `(${X(a, m)}) · (${X(b, n)})`, ...opciones(R, X(a * b, m + n), [X(a * b, m * n), X(a + b, m + n), X(a * b, m + n - 1)], [X(a * b, m + n + 1)])};
  }
  const k = R.int(2, 6), m = R.pick([2, 3, 5, 6, 7]), ok = `${k}√${m}`;
  return {tk: "rad", e: `√${k * k * m}`, ...opciones(R, ok, [`${m}√${k}`, `${k * k}√${m}`, `${k + 1}√${m}`, `${k}√${m + 1}`], [`${k - 1}√${m}`])};
}

/* ---------- ecuaciones ---------- */
const lin = (a, b) => (a === 1 ? "" : a === -1 ? M : s(a)) + "x" + (b ? (b > 0 ? " + " + b : " " + M + " " + (-b)) : "");
function ecu(R, c) {
  const X = v => "x = " + s(v), xo = (x, malas) => opciones(R, X(x), malas.filter(Number.isInteger).map(X), [x + 1, x - 1, -x, x + 2, x - 2].map(X));
  if (c === 1) {
    const x = R.nz(-10, 12);
    if (R.f() < .5) { const a = R.nz(-9, 9), b = x + a; return {tk: "ecu", e: `${lin(1, a)} = ${s(b)}`, ...xo(x, [b + a, -x, a - b])}; }
    const a = R.int(2, 9), b = a * x; return {tk: "ecu", e: `${a}x = ${s(b)}`, ...xo(x, [b - a, b + a, a * b])};
  }
  if (c === 2) {
    const x = R.nz(-9, 9), a = R.int(2, 7) * R.pick([1, 1, -1]), b = R.nz(-12, 12), cc = a * x + b;
    return {tk: "ecu", e: `${lin(a, b)} = ${s(cc)}`, ...xo(x, [(cc + b) / a, cc - b, (cc - b) * a, -x])};
  }
  if (c === 3) {
    const x = R.nz(-8, 8), a = R.int(2, 5), b = R.nz(-6, 6); let cc = R.nz(-4, 4); if (cc === a) cc = a + 1;
    const d = a * (x + b) - cc * x;
    return {tk: "ecu", e: `${a}(x ${b > 0 ? "+" : M} ${Math.abs(b)}) = ${lin(cc, d)}`, ...xo(x, [(d - b) / (a - cc), (d - a * b) / (a + cc), -x])};
  }
  let r1 = R.int(-6, 7), r2 = R.int(-6, 8); if (r2 === r1) r2 = r1 + 2; if (r1 === -r2) r2++;
  const S = r1 + r2, P = r1 * r2, two = (u, v) => { const [x, y] = [u, v].sort((m, n) => m - n); return `x = ${s(x)}, x = ${s(y)}`; };
  const co = v => v === 1 ? "" : String(v);
  const e = "x²" + (S ? (S > 0 ? " " + M + " " : " + ") + co(Math.abs(S)) + "x" : "") + (P ? (P > 0 ? " + " : " " + M + " ") + Math.abs(P) : "") + " = 0";
  return {tk: "ecu", e, ...opciones(R, two(r1, r2), [two(-r1, -r2), two(r1 + 1, r2 + 1), two(r1, -r2), two(-r1, r2)], [two(r1 - 1, r2), two(r1 + 2, r2 + 2)])};
}

/* ---------- geometría ---------- */
function geo(R, c, T) {
  const tx = (k, v) => { let t = T[k]; for (const x in v) t = t.split(`{${x}}`).join(v[x]); return t; };
  if (c === 1) {
    const t = R.int(0, 2);
    if (t === 2) { const a = R.int(25, 95), b = R.int(20, 160 - a), v = 180 - a - b; return {t: tx("ang", {a, b}), e: "", ...num(R, v, [360 - a - b, a + b, 90 - a > 0 ? 90 - a : v + 20], "°")}; }
    const l = R.int(3, 15), w = R.int(2, l - 1);
    if (t === 0) return {t: tx("rect_p", {l, w}), e: "", ...num(R, 2 * (l + w), [l * w, l + w, 2 * l + w], " cm")};
    return {t: tx("rect_a", {l, w}), e: "", ...num(R, l * w, [2 * (l + w), l + w, l * w * 2], " cm²")};
  }
  if (c === 2) {
    const t = R.int(0, 2);
    if (t === 0) { const b = 2 * R.int(2, 9), h = R.int(3, 12); return {t: tx("tri_a", {b, h}), e: "", ...num(R, b * h / 2, [b * h, b + h, b * h / 4].filter(Number.isInteger), " cm²")}; }
    const r = R.int(2, 10), P = v => `${v}π`;
    if (t === 1) return {t: tx("circ_a", {r}), e: "", ...opciones(R, P(r * r) + " cm²", [P(2 * r) + " cm²", P(4 * r * r) + " cm²", P(r * r / 2 | 0 || 1) + " cm²"], [P(r * r + 1) + " cm²"])};
    return {t: tx("circ_p", {r}), e: "", ...opciones(R, P(2 * r) + " cm", [P(r * r) + " cm", P(r) + " cm", P(4 * r) + " cm"], [P(2 * r + 2) + " cm"])};
  }
  if (c === 3) {
    const [a0, b0, c0] = R.pick([[3, 4, 5], [5, 12, 13], [8, 15, 17], [6, 8, 10], [7, 24, 25]]), k = a0 > 5 ? 1 : R.int(1, 3), a = a0 * k, b = b0 * k, h = c0 * k;
    if (R.f() < .5) return {t: tx("pit_h", {a, b}), e: "", ...num(R, h, [a + b, a * a + b * b, h + 1, b - a + h], " cm")};
    return {t: tx("pit_c", {c: h, a}), e: "", ...num(R, b, [h - a, h + a, h * h - a * a, b + 2], " cm")};
  }
  const t = R.int(0, 2);
  if (t === 0) { const a = R.int(2, 9); return {t: tx("vol_c", {a}), e: "", ...num(R, a ** 3, [3 * a, a * a, 6 * a * a], " cm³")}; }
  if (t === 1) { const l = R.int(2, 12), w = R.int(2, 9), h = R.int(2, 9); return {t: tx("vol_p", {l, w, h}), e: "", ...num(R, l * w * h, [l + w + h, 2 * (l * w + l * h + w * h), l * w], " cm³")}; }
  const r = R.int(1, 6), h = R.int(2, 10), P = v => `${v}π cm³`;
  return {t: tx("vol_cil", {r, h}), e: "", ...opciones(R, P(r * r * h), [P(2 * r * h), P(r * h), P(r * r * h * 2)], [P(r * r + h), P(r * r * h + 1), P(r * r * h + 2), P(r * r * h + h), P(r * r * h + 3), P(r * r * h + 5)])};
}

const TEMAS = ["ops", "frac", "pct", "pot", "ecu", "geo", "mix"];
const GEN = {ops, frac, pct, pot, ecu, geo};
function gen(tema, curso, rnd, lang) {
  const R = Rn(rnd || Math.random), T = TQ[lang] || TQ.es;
  if (!GEN[tema]) tema = R.pick(Object.keys(GEN));
  const c = Math.min(4, Math.max(1, +curso || 1));
  const q = GEN[tema](R, c, T);
  return {tema, t: q.t || T[q.tk] || "", e: q.e || "", o: q.o, k: q.k};
}
window.LYADragonesPreg = {gen, TEMAS, fr, fs};
})();
