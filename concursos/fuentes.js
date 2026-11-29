/* Concursos: crear un concurso SIN IA con las preguntas que ya tiene la web (#concursos-web, en concursos/concursos.js).
   Cada sección dice sus desplegables (pasos), qué hay en cada uno (lista) y saca preguntas de test (pool):
     lecturas  idioma → nivel → lectura → comprensión / gramática de la lectura   (content/catalogo.json y la lectura)
     mates     curso → tema → apartado o todo el tema, por dificultad              (mates/temas.js + mates/banco.js o pdc.js: se generan)
     fpb       módulo → tema → apartado o todo el tema, por dificultad             (fpb/fpb.js: gen de cada banco)
     temas     tema de los profes → apartado o todo                                (temas-profe/<id>.json, ya limpios; se tratan como datos)
     gram      idioma → nivel → conjugar / completar la frase / ¿qué tiempo?      (content/gramatica-<idioma>.json)
   Una pregunta: {p, o: [2-4 opciones], c: la buena, d?: 1|2|3 (fácil, medio, difícil), et?: el apartado}.
   Todo es texto plano: lo que viene con HTML se queda sin etiquetas, y concursos.js lo escapa al pintarlo.
   window.LYAConcursosWeb = {SECCIONES, pasos, niveles, disponibles, lista, pool, deLectura} */
(() => {
const L = () => window.LYA, CAT = () => L().get().CAT;
const LIM = {p: 200, o: 90};
const ENT = {"&amp;": "&", "&lt;": "‹", "&gt;": "›", "&quot;": "”", "&#39;": "’", "&nbsp;": " "};
const plano = s => String(s ?? "").replace(/<br\s*\/?>/gi, " ").replace(/<[^>]*>?/g, "").replace(/&(?:amp|lt|gt|quot|#39|nbsp);/g, m => ENT[m]).replace(/\s+/g, " ").trim();
/* azar con semilla (mulberry32) */
function Rn(seed) {
  let a = seed >>> 0 || 1;
  const f = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return {f, pick: x => x[Math.floor(f() * x.length)], mez: x => { x = [...x]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; }};
}
/* una pregunta lista para el concurso, o null si no cabe (pregunta de más de 200 o respuesta de más de 90 caracteres) */
function preg(p, o, c, extra = {}) {
  p = plano(p); o = (o || []).map(plano);
  if (!p || p.length > LIM.p || o.length < 2 || o.length > 4 || o.some(x => !x || x.length > LIM.o) || !(c >= 0 && c < o.length) || new Set(o).size !== o.length) return null;
  return {p, o, c, ...extra};
}
/* reparte: de cada grupo (apartado × dificultad) uno por vuelta, con los grupos en otro orden cada vez */
function repartir(grupos, n, r) {
  const gs = r.mez(grupos.filter(g => g.length)).map(g => [...g]), out = [];
  while (out.length < n && gs.some(g => g.length)) for (const g of gs) if (g.length && out.length < n) out.push(g.shift());
  return out;
}

/* ---------- lecturas ---------- */
const lecturas = () => (CAT()?.topics || []).flatMap(t => Object.entries(t.readings || {}).flatMap(([l, rs]) => rs.map(r => ({...r, l, t, id: r.id || `${t.id}-${r.level.toLowerCase()}`}))));
const titLec = (r, ui) => { const tt = r.title || {}, nom = (r.t.name || {})[r.l] || (r.t.name || {})[ui] || r.t.id; const x = tt[r.l] || tt[ui] || Object.values(tt)[0] || ""; return x && x !== nom ? `${nom} · ${x}` : nom; };
/* las preguntas de una lectura ya cargada (R): comprensión (R.q) y/o la gramática de la lectura (R.grammar.items), con [p, opciones, buena] */
function deLectura(R, parte = "q") {
  const qs = [];
  if (parte !== "g") for (const q of R.q || []) { const x = preg(q[0], (q[1] || []).slice(0, 4), q[2], {et: "q"}); if (x) qs.push(x); }
  if (parte !== "q") for (const q of R.grammar?.items || []) { const x = preg(q[0], (q[1] || []).slice(0, 4), q[2], {et: "g"}); if (x) qs.push(x); }
  return qs;
}

/* ---------- mates ---------- */
const MT = () => window.LYAMatesTemas;
function poolMates(path, op) {
  const [cid, tid, apv] = path, T = MT()?.tema(tid), B = MT()?.banco(tid);
  if (!T || !B || !MT().curso(cid)) return null;
  const aps = apv === "*" ? T.aps.map(a => a.n) : [+apv].filter(n => T.aps.some(a => a.n === n));
  if (!aps.length) return null;
  const r = B.Rn(op.seed), difs = op.difs, combos = aps.flatMap(ap => difs.map(d => ({ap, d}))), k = Math.max(2, Math.ceil(Math.max(op.n, 30) / combos.length));
  const vistos = new Set(), grupos = combos.map(({ap, d}) => {
    const g = [];
    for (let i = 0; g.length < k && i < k * 8; i++) {
      const q = B.gen(ap, d, r, {texto: true}); if (!q) continue;
      const t = B.test(q, r), x = t && preg(t[0], t[1], t[2], {d, et: (B.NOMBRES || {})[ap] || String(ap)});
      if (x && !vistos.has(x.p)) { vistos.add(x.p); g.push(x); }
    }
    return g;
  });
  const ap1 = aps.length === 1 ? T.aps.find(a => a.n === aps[0]) : null;
  return {titulo: `Mates · ${ap1 ? ap1.titulo : T.titulo}`, grupos};
}

/* ---------- FP Básica y temas de los profes (el mismo motor: fpb/fpb.js) ---------- */
const FP = () => window.LYAFpb;
const asigs = profe => (FP()?.asignaturas() || []).filter(a => !!a.profe === profe && a.temas.length);
function poolFpb(temaId, apv, op) {
  const F = FP(), T = F?.tema(temaId); if (!T) return null;
  const aps = apv === "*" ? T.aps.map(a => a.n) : [+apv].filter(n => T.aps.some(a => a.n === n));
  if (!aps.length) return null;
  const r = F.H.Rn(op.seed), combos = aps.flatMap(ap => op.difs.map(d => ({ap, d}))), k = Math.max(2, Math.ceil(Math.max(op.n, 30) / combos.length));
  const vistos = new Set(), grupos = combos.map(({ap, d}) => {
    const g = [];
    for (let i = 0; g.length < k && i < k * 10; i++) {
      let q; try { q = F.gen(temaId, ap, d, r); } catch (e) { continue; }
      if (!q || q.tipo !== "opc" || !Array.isArray(q.ops) || q.img || /^Aún no hay actividades/.test(q.e || "")) continue;
      const ctx = q.t ? `«${plano(q.t)}» ` : "";
      const x = preg(ctx + (q.e || ""), q.ops.map(o => o.t), q.ops.findIndex(o => o.ok), {d: q.d || d, et: plano(F.nombreAp(temaId, ap)) || String(ap)});
      if (x && !vistos.has(x.p)) { vistos.add(x.p); g.push(x); }
    }
    return g;
  });
  const ap1 = aps.length === 1 ? T.aps.find(a => a.n === aps[0]) : null;
  return {titulo: plano(ap1 ? `${T.titulo} · ${ap1.titulo}` : T.titulo).slice(0, 80), grupos};
}
const listaAps = T => T ? [{v: "*", k: "w_todo"}, ...T.aps.map(a => ({v: String(a.n), n: plano(`${a.n}. ${a.titulo}`)}))] : [];

/* ---------- gramática ---------- */
const GDAT = {}, gdat = l => GDAT[l] ||= fetch(`content/gramatica-${l}.json`).then(r => r.ok ? r.json() : null).catch(() => null);
let GTX = null; const gtx = () => GTX ||= fetch("content/textos-gramatica.json").then(r => r.ok ? r.json() : {}).catch(() => ({}));
const LVS = ["A1", "A2", "B1", "B2"], lvN = lv => LVS.indexOf(lv);
const TENSES = {es: {A1: ["pres"], A2: ["pres", "pret"], B1: ["pret", "imp", "fut", "pres"], B2: ["pret", "imp", "fut", "pres"]}, en: {A1: ["pres"], A2: ["pres", "past"], B1: ["past", "fut", "perf"], B2: ["past", "fut", "perf"]}};
async function poolGram(path, op) {
  const [l, lv, ej] = path, D = await gdat(l), X = (await gtx())[l] || {}; if (!D || lvN(lv) < 0) return null;
  const r = Rn(op.seed), hasta = a => (a || []).filter(x => lvN(x.lv) <= lvN(lv)), delNivel = a => { const x = (a || []).filter(y => y.lv === lv); return x.length >= 6 ? x : hasta(a); };
  const tx = k => X[k] || k, grupos = [], quiero = Math.max(op.n, 30);
  if (ej === "*" || ej === "error") grupos.push(r.mez(delNivel(D.error)).slice(0, quiero).map(x => { const o = r.mez([x.good, ...(x.bad || [])].slice(0, 4)); return preg(`${x.pre || ""}___${x.post || ""}`, o, o.indexOf(x.good), {et: tx("g_error")}); }).filter(Boolean));
  if (ej === "*" || ej === "conj") {
    const ts = TENSES[l === "en" ? "en" : "es"][lv] || ["pres"], g = [], vistos = new Set();
    for (const v of r.mez(hasta(D.verbs))) {
      if (g.length >= quiero) break;
      const t = r.pick(ts.filter(x => v.f[x])); if (!t) continue;
      const pi = Math.floor(r.f() * 5), buena = v.f[t][pi], malas = r.mez([...new Set(Object.values(v.f).flat())].filter(x => x && x !== buena)).slice(0, 3);
      const tn = tx(t === "pret" && (lv === "B1" || lv === "B2") ? "t_pret_b1" : "t_" + t), o = r.mez([buena, ...malas]);
      const x = preg(`${v.v} (${tn}): ${(D.persons || [])[pi] || ""} ___`, o, o.indexOf(buena), {et: tx("g_conj")});
      if (x && !vistos.has(x.p)) { vistos.add(x.p); g.push(x); }
    }
    grupos.push(g);
  }
  if (ej === "*" || ej === "tense") {
    const o = [tx("b_past"), tx("b_pres"), tx("b_fut")], k = {past: 0, pres: 1, fut: 2};
    grupos.push(r.mez(delNivel(D.tense)).filter(x => x.t in k).slice(0, quiero).map(x => preg(`«${x.s}» ${tx("g_tiempos")}`, o, k[x.t], {et: tx("g_tiempos")})).filter(Boolean));
  }
  const nom = ((CAT()?.languages || {})[l]?.name || {})[l] || l;
  return {titulo: `${X.sec_title || "Gramática"} · ${nom} ${lv}`.slice(0, 80), grupos};
}

/* ---------- las secciones ---------- */
const SECCIONES = ["lecturas", "mates", "fpb", "temas", "gram"];
const PASOS = {lecturas: ["w_idioma", "w_nivel", "w_lectura", "w_parte"], mates: ["w_curso", "w_tema", "w_apartado"], fpb: ["w_modulo", "w_tema", "w_apartado"], temas: ["w_tema", "w_apartado"], gram: ["w_idioma", "w_nivel", "w_ejercicio"]};
const pasos = s => PASOS[s] || [];
const niveles = s => s === "mates" || s === "fpb" || s === "temas";  /* tienen Fácil / Medio / Difícil */
/* las secciones que hay ahora (los temas de los profes solo si hay alguno visible para esta cuenta) */
async function disponibles() {
  const out = [];
  if (lecturas().length) out.push("lecturas");
  if (MT()?.cursos?.length) out.push("mates");
  if (asigs(false).length) out.push("fpb");
  try { if (window.LYATemasProfe && window.LYACuentas?.usuario && (await window.LYATemasProfe.cargarTemas()).length && asigs(true).length) out.push("temas"); } catch (e) {}
  out.push("gram");
  return out;
}
const nombreIdioma = (l, ui) => { const n = (CAT()?.languages || {})[l]?.name || {}; return n[ui] || n[l] || l; };
/* lo que sale en el desplegable número path.length: [{v, n}] o [{v, k}] (k = clave de texto de concursos.js) */
async function lista(sec, path, ui) {
  const i = path.length;
  if (sec === "lecturas") {
    const Ls = lecturas();
    if (i === 0) return [...new Set(Ls.map(r => r.l))].map(l => ({v: l, n: nombreIdioma(l, ui)}));
    if (i === 1) return (CAT().levels || []).filter(lv => Ls.some(r => r.l === path[0] && r.level === lv)).map(lv => ({v: lv, n: lv}));
    if (i === 2) return Ls.filter(r => r.l === path[0] && r.level === path[1] && r.file).map(r => ({v: r.id, n: titLec(r, ui)}));
    if (i === 3) {
      const m = Ls.find(r => r.l === path[0] && r.id === path[2]); if (!m) return [];
      const R = await L().loadReading(m.file).catch(() => null); if (!R) return [];
      const a = deLectura(R, "q").length, b = deLectura(R, "g").length;
      return [a && {v: "q", k: "w_comprension"}, b && {v: "g", k: "w_gramlec"}, a && b && {v: "*", k: "w_todas"}].filter(Boolean);
    }
  }
  if (sec === "mates") {
    if (i === 0) return (MT()?.cursos || []).filter(c => c.temas.length).map(c => ({v: c.id, n: c.n}));
    if (i === 1) return (MT().curso(path[0])?.temas || []).map(t => ({v: t.id, n: `${t.n}. ${t.titulo}`}));
    if (i === 2) return listaAps(MT().tema(path[1]));
  }
  if (sec === "fpb") {
    if (i === 0) return asigs(false).map(a => ({v: a.id, n: plano(a.n)}));
    if (i === 1) return (asigs(false).find(a => a.id === path[0])?.temas || []).map(t => ({v: t.id, n: plano(`${t.n}. ${t.titulo}`)}));
    if (i === 2) return listaAps(FP().tema(path[1]));
  }
  if (sec === "temas") {
    if (i === 0) return asigs(true).flatMap(a => a.temas.map(t => ({v: t.id, n: plano(`${a.n} · ${t.titulo}${a.curso ? ` (${a.curso})` : ""}`).slice(0, 120)})));
    if (i === 1) return asigs(true).some(a => a.temas.some(t => t.id === path[0])) ? listaAps(FP().tema(path[0])) : [];
  }
  if (sec === "gram") {
    if (i === 0) return ["es", "en", "ca"].map(l => ({v: l, n: nombreIdioma(l, ui)}));
    if (i === 1) return LVS.map(lv => ({v: lv, n: lv}));
    if (i === 2) return [{v: "*", k: "w_mezcla"}, {v: "conj", k: "w_conj"}, {v: "error", k: "w_error"}, {v: "tense", k: "w_tense"}];
  }
  return [];
}
/* todas las preguntas que se pueden elegir con lo elegido: {titulo, qs: [...]} en el orden para «Crear» (repartidas por apartado y dificultad).
   op = {difs: [1, 2, 3], n, seed} */
async function pool(sec, path, op) {
  op = {difs: [1, 2, 3], n: 10, seed: Math.floor(Math.random() * 2 ** 31), ...op};
  if (path.length < pasos(sec).length || path.some(x => x == null || x === "")) return null;
  let X = null;
  if (sec === "lecturas") {
    const m = lecturas().find(r => r.l === path[0] && r.id === path[2]); if (!m) return null;
    const R = await L().loadReading(m.file);
    return {titulo: plano(R.title || titLec(m, path[0])).slice(0, 80), qs: deLectura(R, path[3])};
  }
  if (sec === "mates") X = poolMates(path, op);
  else if (sec === "fpb") X = asigs(false).some(a => a.id === path[0] && a.temas.some(t => t.id === path[1])) ? poolFpb(path[1], path[2], op) : null;
  else if (sec === "temas") X = asigs(true).some(a => a.temas.some(t => t.id === path[0])) ? poolFpb(path[0], path[1], op) : null;
  else if (sec === "gram") X = await poolGram(path, op);
  if (!X) return null;
  const r = Rn(op.seed + 7), tot = X.grupos.reduce((a, g) => a + g.length, 0);
  return {titulo: X.titulo, qs: repartir(X.grupos, tot, r)};
}
window.LYAConcursosWeb = {SECCIONES, pasos, niveles, disponibles, lista, pool, deLectura, plano};
})();
