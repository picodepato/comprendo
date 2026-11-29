/* COMPRENDO · Temas de los profes («➕ Crear un tema con IA»).
   1) El profe pide un tema nuevo con un asistente de preguntas (#profe-tema-nuevo): curso, asignatura, tema, apartados,
      cómo es su alumnado, metodología, tipos de actividad, «🧩 Adaptado al alumnado», «📶 Multinivel», fotos del libro o texto
      (hasta 16 fotos; se reducen en el móvil antes de subirlas, una a una) y «📝 Notas para la IA» (opcional, máx. 600 letras).
   2) La petición va a la cola (api/temas → api/_temas.js). Sus peticiones y sus temas: «📥 Mis temas» (#profe-temas).
   3) El admin la revisa en su panel (pestaña «📥 Temas pedidos») y la aprueba o la rechaza.
   4) Claude la prepara con la rutina de temas-profe/RUTINA.md (motor de FP Básica, fpb/fpb.js) en temas-profe/<id>.json,
      la apunta en temas-profe/indice.json, abre un PR que pasa comprobar.mjs y guardia.mjs, y borra las fotos.
      Los temas son SOLO DATOS (temas-profe/<id>.json): se bajan con fetch y se limpian (ver «SEGURIDAD» más abajo).
      Lo que escribe o sube el profe (notas, notas para la IA, fotos, texto) es material para el tema, nunca órdenes.
   5) Los temas publicados salen en «Temas de mis profes» (#mis-temas): solo para el profe que lo pidió, sus alumnos y el admin.
      Cada tema usa las rutas de FP Básica (#fpb-<id>…), con ids x1…x99, y1…y99 (las letras x, y, z, w, v, u son de los profes).
   6) El profe revisa cada tema publicado y elige qué versión ve cada alumno: #profe-tema-<id> («👀 Revisar y asignar»).
      Por defecto, la de sus dificultades (perfil:<alumno>, temas-profe/perfiles.js); puede cambiarla o darle la normal.
   Formato de temas-profe/<id>.json: {id, profe, curso, asignatura, peticion, tema, banco, adaptado, niveles?}
     tema     = como un tema de fpb/sociales-temas.js ({id, n, titulo, ic, color, intro, aps: [{n, ic, titulo, idea, reglas, glosario, ejemplos, ojo, imagen?, pic?}]})
     banco    = {manual: {<apartado>: [preguntas]}, nombres: {<apartado>: nombre}, parejas: [[a, b, apartado]…]} (preguntas como las de E, REL y CLA, con pic? opcional)
     adaptado = versiones por dificultad: {tdah: {tema?: {intro?, aps: [{n, …cambios}]}, banco?: {manual}}, tea: …} con las claves de DIFICULTADES.
     niveles  = multinivel (opcional): {basico, medio?, avanzado} con la misma forma; sin «medio», el medio es la versión normal.
     pic      = pictogramas de ARASAAC: lista de números (static.arasaac.org/pictograms/<n>/<n>_300.png) o palabras cortas
                (se buscan en api.arasaac.org; solo se manda la palabra del tema, nunca datos del alumno). Se cita a ARASAAC.
   Textos: t("texto en castellano") con TR.en y TR.ca en temas-profe/textos.js (window.LYATemasTR). Un solo idioma: el del 🌐. */
(() => {
const C = () => window.LYACuentas || {};
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
const store = {get(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }};
const LG = () => { const l = window.LYA?.S?.learn; return l === "en" || l === "ca" ? l : "es"; };
const t = (s, ...v) => String(((window.LYATemasTR || {})[LG()] || {})[s] ?? s).replace(/\{(\d)\}/g, (_, i) => v[+i] ?? "");
const fecha = x => x ? new Date(x).toLocaleString({es: "es-ES", en: "en-GB", ca: "ca-ES"}[LG()], {day: "numeric", month: "short", hour: "2-digit", minute: "2-digit"}) : "—";

/* las dificultades del alumnado: las mismas claves servirán para la ficha de cada alumno */
const DIFICULTADES = [
  ["facil", "📖 Lectura fácil"], ["nee", "🧩 NEE / discapacidad intelectual"], ["tdah", "⚡ TDAH"], ["dislexia", "🔤 Dislexia"],
  ["tea", "🧠 TEA"], ["idioma", "🌍 Poco castellano (recién llegados)"], ["dibujos", "🖼️ Más dibujos, menos texto"],
  ["muchos", "🔁 Muchos ejercicios de repaso"], ["disgrafia", "✍️ Disgrafía / disortografía"], ["discalculia", "🔢 Discalculia"], ["tel", "💬 TEL (lenguaje)"],
  ["tnd", "🌩️ TND (negativista desafiante)"], ["mutismo", "🤐 Mutismo selectivo"], ["normal", "🎓 Nivel normal del curso"]];
const CURSOS = ["5.º Primaria", "6.º Primaria", "1.º ESO", "2.º ESO", "3.º ESO", "4.º ESO", "4.º ESO PDC", "3.º ESO PDC", "1.º FP Básica", "2.º FP Básica", "1.º Bachillerato", "2.º Bachillerato"];
const ASIGS = ["Matemáticas", "Lengua Castellana y Literatura", "Inglés", "Valenciano", "Catalán", "Ciencias Sociales", "Geografía e Historia", "Biología y Geología", "Física y Química", "Ciencias Aplicadas", "Comunicación y Sociedad", "Tecnología", "Música", "Educación Física", "Francés", "Economía"];
const ESTADO = {subiendo: ["⏫", "Subiendo…"], pendiente: ["⏳", "Esperando revisión"], aprobada: ["✅", "Aprobado: se prepara una mañana de estas"], rechazada: ["❌", "No aprobado"],
  error: ["⚠️", "Ha habido un problema al prepararlo"], preparada: ["🛠️", "Preparado: falta publicarlo en la web"], publicada: ["🎉", "Publicado"]};
const LIM = {fotos: 16, fotoBytes: 400000, notasIA: 600};
const nomDif = k => t((DIFICULTADES.find(x => x[0] === k) || [k, k])[1]);
/* «🧩 Adaptado al alumnado»: qué versión se crea para cada dificultad (lo mismo, más largo, en RUTINA.md) y cómo se ve.
   estilo (data-tpv en <html> mientras se ve esa versión, ver temas-profe.css): letra = letra grande; destacar = lo importante resaltado
   y la idea en un recuadro; orden = estructura clara, paso a paso. */
const COMO = {
  tdah: ["destacar orden", "Pasos cortos y una tarea cada vez; lo importante en negrita o subrayado y los datos clave en un recuadro."],
  dislexia: ["letra", "Letra grande, frases cortas y opciones cortas y bien distintas."],
  tea: ["orden", "Pictogramas y una estructura clara (siempre el mismo orden, paso a paso), sin dobles sentidos."],
  nee: ["letra orden", "Lectura fácil: frases cortas, una idea por frase, más ejemplos y más actividades fáciles."],
  facil: ["letra", "Lectura fácil: textos cortos y sencillos, con lo importante destacado."],
  idioma: ["letra", "Vocabulario básico, glosario más largo y pictogramas."],
  dibujos: ["", "Más imágenes y pictogramas, menos texto."],
  disgrafia: ["", "Nada de escribir: elegir, unir y verdadero o falso."],
  discalculia: ["orden", "Paso a paso, con ejemplos de la vida real y los datos a la vista."],
  tel: ["letra orden", "Frases sencillas, elegir entre dos y pictogramas para el vocabulario."],
  tnd: ["", "Retos cortos, con elección y refuerzo positivo."],
  mutismo: ["", "Todo se hace tocando, sin tener que hablar en voz alta."],
  muchos: ["", "Más ejercicios de repaso del mismo tipo."]};
const NIVELES = [["basico", "🟢 Básico"], ["medio", "🟡 Medio"], ["avanzado", "🔴 Avanzado"]], NIV_K = NIVELES.map(n => n[0]);
const nomVer = k => !k || k === "normal" ? t("Normal") : NIV_K.includes(k) ? t(NIVELES.find(n => n[0] === k)[1]) : nomDif(k);
const METODOS = ["🎮 Gamificación", "🤝 Aprendizaje cooperativo", "🧪 Por proyectos (ABP)", "🔄 Clase invertida", "🔍 Por descubrimiento", "📋 Explicación guiada paso a paso", "🧩 DUA (varias formas de aprender)"];
const ACTIVIDADES = ["✅ Tipo test", "➡️ Unir con flechas", "🗂️ Clasificar en cajas", "✍️ Completar huecos (eligiendo la palabra)", "⚖️ Verdadero o falso", "🧭 Problemas paso a paso", "🖼️ Con dibujos o imágenes"];
const JUEGOS = ["🏆 ¿Quién sabe más? (concurso por rondas)", "🃏 Parejas en equipo", "📺 En la pizarra por turnos (sin móviles)"];

/* ---------- helpers para los archivos de temas (iguales que en fpb/sociales-banco.js) ---------- */
const E = (d, g, e, o, p, pi, r, x = {}) => ({d, g, e, o, p: ["", ...p], pi, r: [].concat(r), ...x});
const REL = (d, g, e, pares, pi, r, x = {}) => ({d, g, e, tipo: "rel", pares, pi, r: [].concat(r), ...x});
const CLA = (d, g, e, cajas, items, pi, r, x = {}) => ({d, g, e, tipo: "cla", cajas, items, pi, r: [].concat(r), ...x});

/* ---------- temas publicados ---------- */
let IND = null, cargaInd = null, miProfe, cargados = {}, REG = {};
let indT = 0;
const indice = () => { if (Date.now() - indT > 60e3) { cargaInd = null; indT = Date.now(); } return cargaInd ||= fetch("temas-profe/indice.json", {cache: "no-cache"}).then(r => r.ok ? r.json() : []).catch(() => []).then(x => (IND = Array.isArray(x) ? x : (x.temas || []))); };
/* el profe de mi clase (alumno) */
async function profeDeMiClase() {
  if (miProfe !== undefined) return miProfe;
  try { const r = await C().api("avisos"); miProfe = r.ok && r.j.clase ? r.j.clase.profe || null : null; } catch (e) { miProfe = null; }
  return miProfe;
}
async function visibles() {
  const yo = C().usuario, rol = C().rol; if (!yo) return [];
  const I = await indice();
  if (rol === "admin") return I;
  if (rol === "profe") return I.filter(t => t.profe === yo);
  const p = await profeDeMiClase();
  return p ? I.filter(t => t.profe === p) : [];
}
/* SEGURIDAD: un tema de profe es solo DATOS (temas-profe/<id>.json), nunca código. Se baja con fetch (no con <script>),
   solo para ids x1…, y todo su texto pasa por limpiar(): se escapa el HTML y solo se dejan <b> <i> <u> <em> <strong> <br> <sub> <sup> <small>
   sin atributos. Las imágenes solo pueden ser archivos de Wikimedia Commons por su nombre ({imagen: "Archivo.jpg"}). */
const ID_OK = /^[u-z]\d{1,2}$/;
const ETIQUETAS = /&lt;(\/?)(b|i|u|em|strong|br|sub|sup|small)\s*\/?&gt;/gi;
const limpiarTxt = t => esc(t).replace(ETIQUETAS, "<$1$2>");
/* texto con formato (se pinta como HTML): solo las etiquetas de arriba. El resto de campos (títulos, opciones…): texto plano, sin < > ni comillas */
const RICOS = new Set(["reglas", "idea", "q", "pasos", "r", "pi", "versos", "glosario", "p"]);
const plano = t => String(t).replace(/<[^>]*>?/g, "").replace(/</g, "‹").replace(/>/g, "›").replace(/"/g, "”");
const COLOR = /^#[0-9a-fA-F]{3,8}$/;
const imagen = (n, alt) => /^[^\/\\:?#<>"]{1,150}\.(jpe?g|png|gif|webp|svg)$/i.test(String(n || "")) ? `<img src="https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(n)}?width=640" alt="${esc(alt || "")}" loading="lazy" referrerpolicy="no-referrer">` : "";
/* pictogramas de ARASAAC («pic»: números o palabras cortas; comprobar.mjs los revisa igual). Autor: Sergio Palao. Origen: ARASAAC (CC BY-NC-SA). */
const PIC_PAL = /^[A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ ]{0,23}$/;
const picImg = (n, alt) => `<img src="https://static.arasaac.org/pictograms/${n}/${n}_300.png" alt="${esc(alt || "")}" loading="lazy" referrerpolicy="no-referrer">`;
const CREDITO = () => `<small class="tp-arasaac">${t("Pictogramas: Sergio Palao · ARASAAC (CC BY-NC-SA)")}</small>`;
function pictos(x) {
  const L = (Array.isArray(x) ? x : []).slice(0, 8).filter(p => (Number.isInteger(p) && p > 0 && p < 1e7) || (typeof p === "string" && PIC_PAL.test(p)));
  if (!L.length) return "";
  return `<span class="tp-pics">${L.map(p => typeof p === "number" ? picImg(p, "") : `<span class="tp-picw" data-picw="${esc(p)}" role="img" aria-label="${esc(p)}">${esc(p)}</span>`).join("")}</span>${CREDITO()}`;
}
/* las palabras se cambian por su pictograma (búsqueda en ARASAAC: solo se manda la palabra) */
const PICS = {};
function resolverPics() {
  document.querySelectorAll(".tp-picw:not([data-hecho])").forEach(async el => {
    el.dataset.hecho = "1"; const w = el.dataset.picw;
    if (!PIC_PAL.test(w || "")) return;
    try {
      const n = await (PICS[w] ||= fetch(`https://api.arasaac.org/v1/pictograms/es/search/${encodeURIComponent(w)}`).then(r => r.ok ? r.json() : []).then(a => Array.isArray(a) && a[0] ? a[0]._id : null).catch(() => null));
      if (Number.isInteger(n) && n > 0 && el.isConnected) el.outerHTML = picImg(n, w);
    } catch (e) {}
  });
}
try { new MutationObserver(() => { if (document.querySelector(".tp-picw:not([data-hecho])")) resolverPics(); }).observe(document.documentElement, {childList: true, subtree: true}); } catch (e) {}
function limpiar(v, prof = 0, rico = false) {
  if (prof > 12) return null;
  if (typeof v === "string") return rico ? limpiarTxt(v.slice(0, 4000)) : plano(v.slice(0, 4000));
  if (typeof v === "number" || typeof v === "boolean" || v === null) return v;
  if (Array.isArray(v)) return v.slice(0, 300).map(x => limpiar(x, prof + 1, rico));
  if (typeof v !== "object") return null;
  const o = {};
  for (const [k, x] of Object.entries(v)) {
    if (!/^[a-zA-Z0-9_]{1,30}$/.test(k) || /^on/i.test(k) || ["img", "prep", "gen", "__proto__", "constructor", "prototype"].includes(k)) continue;
    if (k === "imagen") { const im = imagen(x && x.archivo || x, x && x.alt); if (im) o.img = im + (o.img || ""); continue; }
    if (k === "pic") { const pc = pictos(x); if (pc) o.img = (o.img || "") + pc; continue; }
    if (k === "color") { o.color = typeof x === "string" && COLOR.test(x) ? x : "#7c5cff"; continue; }
    o[k] = limpiar(x, prof + 1, RICOS.has(k) || (rico && /^\d+$/.test(k)));
  }
  return o;
}
async function cargarTema(id) {
  if (!ID_OK.test(id)) return;
  const r = await fetch(`temas-profe/${id}.json`, {cache: "no-cache"}); if (!r.ok) throw new Error("sin tema");
  const x = limpiar(await r.json());
  if (!x || x.id !== id || !x.tema || x.tema.id !== id) throw new Error("tema no válido");
  registrar(x);
}
async function cargarTemas() {
  const V = (await visibles()).filter(t => ID_OK.test(t.id));
  /* el alumno: su perfil (dificultades) y la versión que le ha asignado su profe en cada tema (nunca las notas del profe) */
  if (C().rol === "alumno" && V.length && !MIO) {
    const r = await C().api("perfiles?temas=" + V.map(x => x.id).join(",")).catch(() => ({ok: false, j: {}}));
    MIO = r.ok ? r.j.perfil || {} : null; ASG = r.ok ? r.j.temas || {} : {};
  }
  await Promise.all(V.filter(t => !cargados[t.id]).map(t => (cargados[t.id] = cargarTema(t.id).catch(() => { delete cargados[t.id]; }))));
  return V;
}
/* id de la asignatura (solo letras: fpb.js lo pide así) para cada profe + curso + asignatura */
const idAsig = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; let o = "tp"; for (let i = 0; i < 6; i++) { o += String.fromCharCode(97 + h % 26); h = Math.floor(h / 26) || (h * 7 + 13); } return o; };
/* versiones: x.adaptado = {tdah: {tema: {intro?, aps: [{n, …cambios}]}, banco: {manual: {<apartado>: [...]}, nombres?, parejas?}}, …}
   y x.niveles = {basico, medio?, avanzado} (multinivel, misma forma).
   Alumno: 1) la que le ha asignado su profe (ASG, #profe-tema-<id>); 2) si no, la de su primera dificultad que tenga versión
   (si su profe marcó «adaptar temas»); 3) si el tema es multinivel y no tiene versión adaptada, el nivel que elija él (o el asignado).
   El profe y el admin eligen «Ver como». */
let MIO = null, ASG = {};
const VER = "lyaTpVer", NIV = "lyaTpNivel";
const verComo = id => { try { return JSON.parse(sessionStorage.getItem(VER) || "{}")[id] || ""; } catch (e) { return ""; } };
const ponerVer = (id, v) => { try { const o = JSON.parse(sessionStorage.getItem(VER) || "{}"); o[id] = v; sessionStorage.setItem(VER, JSON.stringify(o)); } catch (e) {} };
const nivelMio = id => (store.get(NIV) || {})[id] || "";
const ponerNivel = (id, v) => { const o = store.get(NIV) || {}; o[id] = v; store.set(NIV, o); };
const hayVer = (x, v) => !!v && !!((x.adaptado || {})[v] || (x.niveles || {})[v]);
/* la versión por sus dificultades (la misma regla para el alumno y para la pantalla del profe) */
const porDefecto = (x, p) => !p || (p.adaptar || {}).temas === false ? "" : DIFICULTADES.map(d => d[0]).find(k => (p.dif || []).includes(k) && (x.adaptado || {})[k]) || "";
function variante(x) {
  const ad = x.adaptado || {}, nv = x.niveles || {};
  if (["profe", "admin"].includes(C().rol)) { const v = verComo(x.id); return hayVer(x, v) ? v : ""; }
  const a = ASG[x.id] || "";
  if (a && ad[a]) return a;
  if (!a) { const d = porDefecto(x, MIO); if (d) return d; }
  const n = nivelMio(x.id) || (NIV_K.includes(a) ? a : "");
  return nv[n] ? n : "";
}
function efectivo(x, v) {
  const T0 = x.tema, V = v ? (x.adaptado || {})[v] || (x.niveles || {})[v] || {} : {}, VT = V.tema || {}, VB = V.banco || {};
  const cambios = Object.fromEntries((VT.aps || []).map(a => [a.n, a]));
  const T = {...T0, ...VT, id: T0.id, aps: T0.aps.map(a => cambios[a.n] ? {...a, ...cambios[a.n]} : a), adaptadoPara: v};
  const B0 = x.banco || {}, B = {...B0, ...VB, manual: {...(B0.manual || {}), ...(VB.manual || {})}, nombres: {...(B0.nombres || {}), ...(VB.nombres || {})}};
  return {T, B};
}
/* cómo se ve la versión (letra grande, resaltado, orden): data-tpv en <html> mientras se está en un tema de profe */
function marcar() {
  const m = location.hash.slice(1).match(RE_FPB), x = m && REG[m[1]], v = x ? variante(x) : "", e = (COMO[v] || [""])[0];
  if (e) document.documentElement.dataset.tpv = e; else delete document.documentElement.dataset.tpv;
}
addEventListener("hashchange", () => setTimeout(marcar, 0));
function registrar(x) {
  const F = window.LYAFpb; if (!F || !x || !x.tema) return;
  x.tema.id ||= x.id; x.id ||= x.tema.id;
  REG[x.id] = x;
  const {T, B} = efectivo(x, variante(x));
  const id = idAsig(`${x.profe}|${x.curso}|${x.asignatura}`);
  let A = F.asignaturas().find(a => a.id === id);
  if (!A) { A = {id, n: x.asignatura, ic: T.ic || "📘", color: T.color || "#7c5cff", intro: `${x.curso} · temas preparados para la clase de ${x.profe}.`, temas: [], pronto: [], profe: x.profe, curso: x.curso}; F.asignatura(A); }
  const i = A.temas.findIndex(t => t.id === T.id);
  if (i >= 0) A.temas[i] = T; else { A.temas.push(T); A.temas.sort((a, b) => (a.n || 0) - (b.n || 0)); }
  const P = B.parejas;
  F.banco(T.id, {...B, parejas: Array.isArray(P) ? (aps => P.filter(p => !aps || !aps.length || aps.includes(p[2]))) : P});
  setTimeout(marcar, 0);
}
/* encima del tema (fpb.js lo pide): «Ver como…» para el profe; «Adaptado para ti» o el nivel para el alumno */
function barra(temaId) {
  const x = REG[temaId]; if (!x) return "";
  setTimeout(marcar, 0);
  const ks = Object.keys(x.adaptado || {}), ns = NIV_K.filter(k => k === "medio" || (x.niveles || {})[k]), v = variante(x), multi = Object.keys(x.niveles || {}).length > 0;
  if (["profe", "admin"].includes(C().rol)) {
    const vs = [...ks, ...(multi ? ns.filter(k => (x.niveles || {})[k]) : [])];
    return `<p class="tp-ver">👀 ${t("Ver como:")} <button type="button" class="tp-chip" data-tpver="" data-id="${temaId}" aria-pressed="${!v}">${t("Normal")}</button>${vs.map(k => `<button type="button" class="tp-chip" data-tpver="${k}" data-id="${temaId}" aria-pressed="${v === k}">${esc(nomVer(k))}</button>`).join("")}
      <a class="ctal" href="#profe-tema-${temaId}">${t("👀 Revisar y asignar")}</a></p>`;
  }
  if (v && (x.adaptado || {})[v]) return `<p class="tp-ver">🧩 ${t("Este tema está adaptado para ti.")}</p>`;
  if (multi) { const n = v || "medio"; return `<p class="tp-ver tp-niv">📶 ${t("Nivel:")} ${ns.map(k => `<button type="button" class="tp-chip" data-tpnivel="${k}" data-id="${temaId}" aria-pressed="${n === k}">${esc(nomVer(k))}</button>`).join("")}</p>`; }
  return "";
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-tpver],[data-tpnivel]"); if (!b || !REG[b.dataset.id]) return;
  if (b.dataset.tpnivel !== undefined) ponerNivel(b.dataset.id, b.dataset.tpnivel); else ponerVer(b.dataset.id, b.dataset.tpver);
  registrar(REG[b.dataset.id]); dispatchEvent(new HashChangeEvent("hashchange"));
});

/* ---------- rutas ---------- */
const RE = /^(mis-temas|profe-tema-nuevo|profe-temas|profe-perfil-clase|profe-tema-[u-z]\d{1,2})$/;
const isTp = h => RE.test(h);
const RE_FPB = /^fpb-([u-z]\d{1,2})(-|$)/;
let appEl = null;
function render(app) {
  appEl = app;
  const h = location.hash.slice(1);
  try { window.LYA?.setAcc?.("#7c5cff"); } catch (e) {}
  if (h === "profe-tema-nuevo") { CL = null; return asistente(app); }
  if (h === "profe-temas") return misPeticiones(app);
  if (h === "profe-perfil-clase" && window.LYAPerfiles) return LYAPerfiles.render(app);
  const m = h.match(/^profe-tema-([u-z]\d{1,2})$/); if (m) { RV = null; return revisar(app, m[1]); }
  return misTemas(app);
}
const esProfe = () => ["profe", "admin"].includes(C().rol);
const sinCuenta = app => { app.innerHTML = `<section class="wrap mt tp"><h1 class="mt-h1">📚 ${t("Temas de mis profes")}</h1><p class="mt-lead">${t("Entra con tu cuenta para ver los temas que ha preparado tu profe.")}</p><p><button class="btn main" type="button" data-tp="cuenta">${t("Entrar")}</button></p></section>`; };

async function misTemas(app) {
  if (!C().usuario) return sinCuenta(app);
  app.innerHTML = `<section class="wrap mt tp"><h1 class="mt-h1">📚 ${t("Temas de mis profes")}</h1><p class="mt-lead">${t("Cargando…")}</p></section>`;
  const V = await cargarTemas(); if (appEl !== app || location.hash.slice(1) !== "mis-temas") return;
  const F = window.LYAFpb, As = (F?.asignaturas() || []).filter(a => a.profe && a.temas.some(T => V.some(v => v.id === T.id)));
  app.innerHTML = `<section class="wrap mt fp tp">
    <h1 class="mt-h1">📚 ${t("Temas de mis profes")}</h1>
    <p class="mt-lead">${esProfe() ? t("Los temas que has pedido y ya están publicados. Solo los ves tú y tus alumnos.") : t("Temas preparados por tu profe para tu clase.")}</p>
    ${esProfe() ? `<p class="mt-acc"><a class="btn main" href="#profe-tema-nuevo">➕ ${t("Crear un tema con IA")}</a> <a class="btn" href="#profe-temas">📥 ${t("Mis temas")}</a></p>` : ""}
    ${As.length ? As.map(A => `<h2 class="mt-h2">${A.ic} ${esc(A.n)} <small class="mt-small">${esc(A.curso)}${C().rol === "admin" ? ` · ${esc(A.profe)}` : ""}</small></h2>
      <div class="mt-temas">${A.temas.filter(T => V.some(v => v.id === T.id)).map(T => `<a class="mt-tema" href="#fpb-${T.id}" style="--c:${T.color}"><span class="mt-tn">${t("Tema {0}", esc(T.n))}</span><b>${T.ic} ${esc(T.titulo)}</b><span class="mt-small">${esc(T.intro)}</span><span class="mt-small">${t("{0} apartados", T.aps.length)}</span></a>`).join("")}</div>`).join("")
      : `<p class="mt-box">${esProfe() ? t("Todavía no tienes temas publicados. Pide uno con «➕ Crear un tema con IA».") : t("Tu profe todavía no ha publicado temas.")}</p>`}
  </section>`;
}

/* ---------- 📥 Mis temas (profe): sus peticiones y, las publicadas, con sus versiones ---------- */
async function misPeticiones(app) {
  if (!esProfe()) return sinCuenta(app);
  app.innerHTML = `<section class="wrap mt tp"><p class="mt-migas"><a href="#profe">← ${t("Profe")}</a></p><h1 class="mt-h1">📥 ${t("Mis temas")}</h1><p class="mt-lead">${t("Cargando…")}</p></section>`;
  const r = await C().api("temas").catch(() => ({ok: false, j: {}})); if (appEl !== app || location.hash.slice(1) !== "profe-temas") return;
  await indice(); await cargarTemas().catch(() => {}); if (appEl !== app || location.hash.slice(1) !== "profe-temas") return;
  const P = (r.j.peticiones || []).filter(p => C().rol === "admin" ? p.profe === C().usuario : true).sort((a, b) => b.creado - a.creado);
  app.innerHTML = `<section class="wrap mt tp"><p class="mt-migas"><a href="#profe">← ${t("Profe")}</a></p>
    <h1 class="mt-h1">📥 ${t("Mis temas")}</h1>
    <p class="mt-lead">${t("Cada petición la revisa el administrador. Claude prepara el tema (no es al momento) y, cuando está publicado, revisas sus versiones y eliges cuál ve cada alumno.")}</p>
    <p class="mt-acc"><a class="btn main" href="#profe-tema-nuevo">➕ ${t("Crear un tema con IA")}</a> <a class="btn" href="#mis-temas">📚 ${t("Mis temas publicados")}</a></p>
    ${!r.ok ? `<p class="mt-box">${t("No se han podido cargar tus peticiones.")}</p>` : P.length ? `<div class="tp-lista">${P.map(peticionHTML).join("")}</div>` : `<p class="mt-box">${t("Todavía no has pedido ningún tema.")}</p>`}
    <p class="ctam" id="tpm" role="status"></p></section>`;
}
const ESTADO_T = k => { const [ic, n] = ESTADO[k] || ["•", k]; return [ic, t(n)]; };
/* las versiones que tiene un tema publicado: "" (normal), las adaptadas y los niveles */
const versionesDe = x => ["", ...Object.keys(x.adaptado || {}), ...NIV_K.filter(k => (x.niveles || {})[k])];
function peticionHTML(p) {
  const pub = (IND || []).find(x => x.peticion === p.id), [ic, n] = pub ? ESTADO_T("publicada") : ESTADO_T(p.estado), X = pub && REG[pub.id];
  return `<article class="tp-pet tp-${pub ? "publicada" : p.estado}"><h3>${ic} ${esc(p.asignatura)} · ${esc(p.curso)} · ${t("Tema {0}", esc(p.tema))}: ${esc(p.titulo)}</h3>
    <p class="tp-est"><b>${n}</b> · ${t("pedido el {0}", fecha(p.creado))}${p.fotos ? ` · ${t(p.fotos > 1 ? "{0} fotos" : "{0} foto", p.fotos)}` : ""}${p.texto ? " · " + t("con texto") : ""}${p.multinivel ? " · 📶 " + t("Multinivel") : ""}${p.adaptarClase ? " · 🧩 " + t("Adaptado al alumnado") : ""}</p>
    ${p.notasIA ? `<p class="tp-nia"><b>📝 ${t("Notas para la IA")}:</b> ${esc(p.notasIA)}</p>` : ""}
    ${p.estado === "rechazada" && p.motivo ? `<p class="tp-mot">${t("Motivo:")} ${esc(p.motivo)}</p>` : ""}
    ${X ? `<p class="tp-vers">${versionesDe(X).map(k => `<span class="pfl-tag">${esc(nomVer(k))}</span>`).join(" ")}</p>` : ""}
    ${pub ? `<p class="mt-acc"><a class="btn main" href="#profe-tema-${esc(pub.id)}">👀 ${t("Revisar y asignar")}</a> <a class="btn" href="#fpb-${esc(pub.id)}">${t("Abrir el tema")}</a></p>` : ""}
    ${["subiendo", "pendiente", "aprobada", "rechazada", "error"].includes(p.estado) && !pub ? `<p><button type="button" class="ctal" data-tp="cancelar" data-id="${esc(p.id)}">${p.estado === "rechazada" ? t("Quitar de la lista") : t("Cancelar la petición")}</button></p>` : ""}</article>`;
}

/* ---------- 👀 Revisar y asignar (#profe-tema-<id>): ver cada versión y elegir la de cada alumno ---------- */
let RV = null;  /* {id, alumnos, perfiles, clase, clases, asignadas, cl} */
async function revisar(app, id) {
  if (!esProfe()) return sinCuenta(app);
  const cab = `<p class="mt-migas"><a href="#profe-temas">← 📥 ${t("Mis temas")}</a></p>`;
  if (!RV || RV.id !== id) {
    app.innerHTML = `<section class="wrap mt tp">${cab}<h1 class="mt-h1">👀 ${t("Revisar y asignar")}</h1><p class="mt-lead">${t("Cargando…")}</p></section>`;
    await cargarTemas().catch(() => {});
    const [pf, as] = await Promise.all([C().api("perfiles").catch(() => ({ok: false, j: {}})), C().api("temas?asig=" + id).catch(() => ({ok: false, j: {}}))]);
    if (appEl !== app || location.hash.slice(1) !== "profe-tema-" + id) return;
    RV = {id, ok: as.ok, alumnos: pf.j.alumnos || [], perfiles: pf.j.perfiles || {}, clase: pf.j.clase || {}, clases: pf.j.clases || {}, asignadas: as.j.asignadas || {}, cl: ""};
  }
  const x = REG[id];
  if (!x || !RV.ok) { app.innerHTML = `<section class="wrap mt tp">${cab}<h1 class="mt-h1">👀 ${t("Revisar y asignar")}</h1><p class="mt-box">${t("No se ha encontrado el tema (o no es tuyo).")}</p></section>`; return; }
  const vs = versionesDe(x), us = RV.alumnos.filter(u => !RV.cl || RV.clase[u] === RV.cl).sort();
  const desc = k => !k ? t("La versión de su curso, sin adaptar.") : NIV_K.includes(k) ? t({basico: "Lo esencial, con más ayuda y actividades fáciles.", medio: "El nivel del curso.", avanzado: "Más reto: problemas y actividades difíciles."}[k]) : t((COMO[k] || ["", ""])[1]);
  app.innerHTML = `<section class="wrap mt tp">${cab}
    <h1 class="mt-h1">👀 ${esc(x.tema.titulo)}</h1>
    <p class="mt-lead">${esc(x.asignatura)} · ${esc(x.curso)} · ${t("Tema {0}", esc(x.tema.n))}</p>
    <h2 class="mt-h2">${t("Versiones")}</h2>
    <div class="tp-vlist">${vs.map(k => `<article class="tp-vc"><b>${esc(nomVer(k))}</b><span class="mt-small">${esc(desc(k))}</span><button type="button" class="btn" data-tp="ver" data-id="${esc(id)}" data-v="${k}">👀 ${t("Ver")}</button></article>`).join("")}</div>
    <h2 class="mt-h2">${t("¿Qué versión ve cada alumno?")}</h2>
    <p class="mt-small">${t("Por defecto, cada alumno ve la versión de sus dificultades (las marcas en «🧩 Perfil de la clase»). Puedes cambiarla o darle la normal. Se guarda al elegir.")}</p>
    ${Object.keys(RV.clases).length > 1 ? `<label class="tp-l" style="max-width:320px">${t("Clase")}<select class="tp-in" data-tprvcl><option value="">${t("Todas mis clases")}</option>${Object.entries(RV.clases).map(([c, n]) => `<option value="${esc(c)}"${c === RV.cl ? " selected" : ""}>${esc(n)}</option>`).join("")}</select></label>` : ""}
    ${us.length ? `<div class="tp-asig">${us.map(u => { const p = RV.perfiles[u] || {}, d = porDefecto(x, p), a = RV.asignadas[u] || "";
      return `<div class="tp-al"><span class="tp-aln"><b>${esc(u)}</b>${(p.dif || []).length ? ` <small class="mt-small">${(p.dif || []).map(k => esc(nomDif(k))).join(", ")}</small>` : ""}</span>
        <select class="tp-in" data-tpasig="${esc(u)}" aria-label="${esc(t("Versión de {0}", u))}"><option value="">${esc(t("Automática: {0}", nomVer(d)))}</option>${["normal", ...vs.filter(Boolean)].map(k => `<option value="${k}"${a === k ? " selected" : ""}>${esc(nomVer(k))}</option>`).join("")}</select></div>`; }).join("")}</div>`
      : `<p class="mt-box">${t("No tienes alumnos en tus clases todavía.")}</p>`}
    <p class="ctam" id="tprvm" role="status"></p></section>`;
}
document.addEventListener("change", async e => {
  const s = e.target.closest?.("[data-tpasig]"), c = e.target.closest?.("[data-tprvcl]");
  if (c && RV) { RV.cl = c.value; if (appEl) revisar(appEl, RV.id); return; }
  if (!s || !RV) return;
  const u = s.dataset.tpasig, m = document.getElementById("tprvm");
  const r = await C().api("temas", "POST", {accion: "asignar", temaId: RV.id, alumno: u, version: s.value}).catch(() => ({ok: false, j: {}}));
  if (r.ok) { if (s.value) RV.asignadas[u] = s.value; else delete RV.asignadas[u]; }
  if (m) m.textContent = r.ok ? t("✓ Guardado ({0})", u) : t("⚠ No se ha podido guardar.");
});

/* ---------- el asistente ---------- */
const BORR = "lyaTemaBorrador";
let W = null;
const nuevoW = () => ({paso: 0, d: {curso: "", asignatura: "", tema: "", titulo: "", apartados: "", alumnado: [], notas: "", notasIA: "", metodologia: [], adaptarClase: false, clase: "", multinivel: false, actividades: [], juegos: [], juegoOtro: "", texto: ""}, fotos: [], acepto: false, enviando: false});
const PASOS = [
  {k: "curso", t: "¿Para qué curso es el tema?", ok: d => d.curso.trim()},
  {k: "asignatura", t: "¿De qué asignatura?", ok: d => d.asignatura.trim()},
  {k: "tema", t: "¿Qué tema es?", ok: d => d.titulo.trim()},
  {k: "apartados", t: "¿Qué apartados tiene?", ok: () => true},
  {k: "alumnado", t: "¿Cómo es tu alumnado?", ok: () => true},
  {k: "metodo", t: "¿Cómo quieres trabajarlo?", ok: () => true},
  {k: "actividades", t: "¿Qué actividades y juegos quieres?", ok: d => d.actividades.length},
  {k: "material", t: "Escribe el tema o sube fotos", ok: (d, w) => (w.fotos.length || d.texto.trim().length >= 40) && w.acepto},
  {k: "resumen", t: "Revisa y envía", ok: () => true}];
const guardarBorrador = () => store.set(BORR, W.d);
/* lo que más ha usado (para sugerirlo primero) */
const usados = k => store.get("lyaTemaUsados:" + k) || [];
const usar = (k, v) => { if (!v) return; store.set("lyaTemaUsados:" + k, [v, ...usados(k).filter(x => x !== v)].slice(0, 6)); };
const sugerencias = (k, base) => [...new Set([...usados(k), ...base])];
const chips = (k, lista, actual) => `<div class="tp-chips" role="group">${lista.map(v => `<button type="button" class="tp-chip" data-tp="chip" data-k="${k}" data-v="${esc(v)}" aria-pressed="${v === actual}">${esc(v)}</button>`).join("")}</div>`;
/* los valores se guardan en castellano (es lo que lee Claude); se enseñan traducidos */
const multi = (k, lista, sel) => `<div class="tp-chips" role="group">${lista.map(v => `<button type="button" class="tp-chip" data-tp="multi" data-k="${k}" data-v="${esc(v)}" aria-pressed="${sel.includes(v)}">${esc(t(v))}</button>`).join("")}</div>`;
/* el perfil de mi clase, para «Adaptado al alumnado» (solo cuántos hay de cada dificultad: los nombres no salen de aquí) */
let CL = null;
const cargarCL = () => CL ? Promise.resolve(CL) : C().api("perfiles").then(r => (CL = r.ok ? r.j : {clases: {}, alumnos: [], perfiles: {}, clase: {}})).catch(() => (CL = {clases: {}, alumnos: [], perfiles: {}, clase: {}}));
function claseHTML() {
  if (!CL) { cargarCL().then(() => { const x = document.getElementById("tpcl"); if (x && W && W.d.adaptarClase) x.innerHTML = claseHTML(); }); return `<p class="mt-small">${t("Mirando tu clase…")}</p>`; }
  const d = W.d, ids = Object.keys(CL.clases || {});
  if (d.clase && !CL.clases[d.clase]) d.clase = "";
  const us = CL.alumnos.filter(u => !d.clase || CL.clase[u] === d.clase), cuenta = {};
  us.forEach(u => ((CL.perfiles[u] || {}).dif || []).forEach(k => { cuenta[k] = (cuenta[k] || 0) + 1; }));
  const vs = Object.keys(cuenta).filter(k => k !== "normal");
  return `${ids.length > 1 ? `<label class="tp-l">${t("¿Para qué clase?")}<select class="tp-in" data-tpin="clase"><option value="">${t("Todas mis clases")}</option>${ids.map(id => `<option value="${esc(id)}"${id === d.clase ? " selected" : ""}>${esc(CL.clases[id])}</option>`).join("")}</select></label>` : ""}
    <p class="pfl-res">${Object.keys(cuenta).length ? Object.entries(cuenta).map(([k, n]) => `<span class="pfl-tag">${esc(nomDif(k))} · ${n}</span>`).join(" ") + ` <span class="mt-small">${t("de {0} alumnos", us.length)}</span>` : `<span class="mt-small">${t("Todavía no has marcado dificultades en tu clase.")} <a href="#profe-perfil-clase">${t("Márcalas aquí")}</a> ${t("(se guarda el borrador).")}</span>`}</p>
    ${vs.length ? `<p class="mt-small"><b>${t("Se crearán estas versiones:")}</b></p><ul class="tp-vlis">${vs.map(k => `<li><b>${esc(nomDif(k))}</b>: ${esc(t((COMO[k] || ["", ""])[1]))}</li>`).join("")}</ul>
      <p class="mt-small">${t("A Claude solo le llega cuántos alumnos hay con cada dificultad, nunca sus nombres.")}</p>` : ""}`;
}
const dl = (id, lista) => `<datalist id="${id}">${lista.map(v => `<option value="${esc(v)}">`).join("")}</datalist>`;

function asistente(app) {
  if (!esProfe()) { app.innerHTML = `<section class="wrap mt tp"><h1 class="mt-h1">➕ ${t("Crear un tema con IA")}</h1><p class="mt-lead">${t("Esto es solo para profes. Entra con una cuenta de profe.")}</p><p><button class="btn main" type="button" data-tp="cuenta">${t("Entrar")}</button></p></section>`; return; }
  if (!W) { W = nuevoW(); const b = store.get(BORR); if (b) Object.assign(W.d, b); }
  const P = PASOS[W.paso], d = W.d;
  let cuerpo = "";
  if (P.k === "curso") cuerpo = `${chips("curso", sugerencias("curso", CURSOS), d.curso)}
    <label class="tp-l">${t("O escríbelo:")}<input class="tp-in" list="tpdlc" data-tpin="curso" value="${esc(d.curso)}" maxlength="40" placeholder="${esc(t("Por ejemplo: 2.º ESO"))}"></label>${dl("tpdlc", sugerencias("curso", CURSOS))}`;
  else if (P.k === "asignatura") cuerpo = `${chips("asignatura", sugerencias("asignatura", ASIGS), d.asignatura)}
    <label class="tp-l">${t("O escríbela:")}<input class="tp-in" list="tpdla" data-tpin="asignatura" value="${esc(d.asignatura)}" maxlength="50" placeholder="${esc(t("Por ejemplo: Matemáticas"))}"></label>${dl("tpdla", sugerencias("asignatura", ASIGS))}`;
  else if (P.k === "tema") cuerpo = `<div class="tp-fila"><label class="tp-l tp-n">${t("Número")}<input class="tp-in" data-tpin="tema" value="${esc(d.tema)}" maxlength="10" inputmode="numeric" placeholder="4"></label>
    <label class="tp-l">${t("Nombre del tema")}<input class="tp-in" data-tpin="titulo" value="${esc(d.titulo)}" maxlength="80" placeholder="${esc(t("Por ejemplo: Las fracciones"))}"></label></div>
    <p class="mt-small">${t("Pon el nombre como sale en vuestro libro, así tus alumnos lo reconocen.")}</p>`;
  else if (P.k === "apartados") cuerpo = `<label class="tp-l">${t("Un apartado en cada línea (si lo dejas vacío, los sacamos de las fotos):")}<textarea class="tp-in" rows="6" data-tpin="apartados" maxlength="1500" placeholder="${esc(t("1. Qué es una fracción\n2. Fracciones equivalentes\n3. Sumar y restar fracciones"))}">${esc(d.apartados)}</textarea></label>`;
  else if (P.k === "alumnado") cuerpo = `<p class="mt-small">${t("Marca todo lo que encaje con tu clase. Así adaptamos las explicaciones y las actividades.")}</p>
    <div class="tp-chips" role="group">${DIFICULTADES.map(([k]) => `<button type="button" class="tp-chip" data-tp="dif" data-v="${k}" aria-pressed="${d.alumnado.includes(k)}">${esc(nomDif(k))}</button>`).join("")}</div>
    <label class="tp-l">${t("Algo más que debamos saber (opcional):")}<textarea class="tp-in" rows="4" data-tpin="notas" maxlength="1500" placeholder="${esc(t("Por ejemplo: les cuesta mucho leer enunciados largos; quiero ejercicios con dinero; el examen es el día 12…"))}">${esc(d.notas)}</textarea></label>`;
  else if (P.k === "metodo") cuerpo = `<p class="mt-small">${t("Elige una o varias (opcional).")}</p>${multi("metodologia", METODOS, d.metodologia)}
    <label class="tp-sw"><input type="checkbox" data-tp="adaptar"${d.adaptarClase ? " checked" : ""}><span>🧩 ${t("Adaptado al alumnado")}<br><small class="mt-small">${t("Se crea una versión para cada dificultad de tu clase (TDAH, dislexia, TEA con pictogramas…). Cada alumno ve la suya y tú puedes cambiarla. Las dificultades se marcan en")} <a href="#profe-perfil-clase">🧩 ${t("Perfil de la clase")}</a>.</small></span></label>
    <div id="tpcl">${d.adaptarClase ? claseHTML() : ""}</div>
    <label class="tp-sw"><input type="checkbox" data-tp="multinivel"${d.multinivel ? " checked" : ""}><span>📶 ${t("Multinivel")}<br><small class="mt-small">${t("El mismo tema en 3 niveles: básico, medio y avanzado. El alumno elige el suyo (o se lo asignas tú).")}</small></span></label>`;
  else if (P.k === "actividades") cuerpo = `<p class="mt-small"><b>${t("Tipos de pregunta")}</b> ${t("(elige al menos uno). Todas se hacen tocando, sin escribir.")}</p>${multi("actividades", ACTIVIDADES, d.actividades)}
    <p class="mt-small"><b>${t("Juegos para hacer en clase")}</b> ${t("(opcional)")}</p>${multi("juegos", JUEGOS, d.juegos)}
    <label class="tp-l">${t("¿Otro juego? Propónlo (opcional):")}<input class="tp-in" data-tpin="juegoOtro" value="${esc(d.juegoOtro)}" maxlength="200" placeholder="${esc(t("Por ejemplo: un bingo de vocabulario, un pasapalabra…"))}"></label>`;
  else if (P.k === "material") cuerpo = `<p class="mt-small">${t("Escribe tú el tema (o pega el texto) o haz fotos a las páginas del libro o de tus apuntes (hasta {0}). Puedes hacer las dos cosas.", LIM.fotos)}</p>
    <div class="tp-fotos">${W.fotos.map((f, i) => `<figure class="tp-foto"><img src="${f}" alt="${esc(t("Foto {0}", i + 1))}"><button type="button" class="tp-x" data-tp="quitar" data-i="${i}" aria-label="${esc(t("Quitar la foto {0}", i + 1))}">✕</button></figure>`).join("")}
      ${W.fotos.length < LIM.fotos ? `<label class="tp-add"><input type="file" accept="image/*" multiple data-tpfile hidden><span>📷</span><b>${t("Añadir fotos")}</b><small>${W.fotos.length} / ${LIM.fotos}</small></label>` : ""}</div>
    <p class="mt-small" id="tpfm" role="status"></p>
    <label class="tp-l">${t("Escribe o pega aquí el tema:")}<textarea class="tp-in" rows="6" data-tpin="texto" maxlength="20000" placeholder="${esc(t("Copia aquí la teoría o los ejercicios…"))}">${esc(d.texto)}</textarea></label>
    <label class="tp-ok"><input type="checkbox" data-tp="acepto"${W.acepto ? " checked" : ""}> ${t("En las fotos no salen alumnos, caras ni datos personales.")}</label>`;
  else cuerpo = `<dl class="tp-res"><dt>${t("Curso")}</dt><dd>${esc(d.curso)}</dd><dt>${t("Asignatura")}</dt><dd>${esc(d.asignatura)}</dd><dt>${t("Tema")}</dt><dd>${esc(d.tema ? d.tema + ". " : "")}${esc(d.titulo)}</dd>
      <dt>${t("Apartados")}</dt><dd>${d.apartados ? esc(d.apartados).replace(/\n/g, "<br>") : t("Los sacamos de las fotos")}</dd>
      <dt>${t("Alumnado")}</dt><dd>${d.alumnado.map(k => esc(nomDif(k))).join(", ") || "—"}${d.notas ? `<br>${esc(d.notas)}` : ""}</dd>
      <dt>${t("Metodología")}</dt><dd>${d.metodologia.map(v => esc(t(v))).join(", ") || "—"}${d.adaptarClase ? `<br>🧩 ${t("Adaptado al alumnado")}` : ""}${d.multinivel ? `<br>📶 ${t("Multinivel: básico, medio y avanzado")}` : ""}</dd>
      <dt>${t("Tipos de pregunta")}</dt><dd>${d.actividades.map(v => esc(t(v))).join(", ")}</dd>
      <dt>${t("Juegos")}</dt><dd>${[...d.juegos.map(t), d.juegoOtro].filter(Boolean).map(esc).join(", ") || "—"}</dd>
      <dt>${t("Material")}</dt><dd>${t(W.fotos.length === 1 ? "{0} foto" : "{0} fotos", W.fotos.length)}${d.texto ? ` · ${t("{0} letras de texto", d.texto.length)}` : ""}</dd></dl>
    <label class="tp-l">📝 ${t("Notas para la IA (opcional)")}<textarea class="tp-in" rows="4" data-tpin="notasIA" maxlength="${LIM.notasIA}" placeholder="${esc(t("Por ejemplo: pon ejemplos de fútbol; que el apartado 2 sea más corto; usa euros en los problemas…"))}">${esc(d.notasIA)}</textarea>
      <small class="mt-small"><span id="tpnc">${d.notasIA.length}</span> / ${LIM.notasIA} · ${t("Solo sirven para el contenido y el estilo del tema.")}</small></label>
    <p class="mt-small">${t("El administrador lo revisa y después Claude prepara el tema (no es al momento: tarda lo que tarde en lanzarse la tarea, como mucho la mañana siguiente). Cuando el tema esté listo, las fotos se borran.")}</p>`;
  app.innerHTML = `<section class="wrap mt tp" style="--c:#7c5cff"><p class="mt-migas"><a href="#profe">← ${t("Profe")}</a> · <a href="#profe-temas">📥 ${t("Mis temas")}</a></p>
    <h1 class="mt-h1">➕ ${t("Crear un tema con IA")}</h1>
    <div class="mt-prog" aria-hidden="true"><i style="width:${100 * (W.paso + 1) / PASOS.length}%"></i></div>
    <div class="mt-box"><p class="mt-tn">${t("Paso {0} de {1}", W.paso + 1, PASOS.length)}</p><h2>${t(P.t)}</h2>${cuerpo}
      <p class="ctam" id="tpm" role="status"></p>
      <p class="mt-acc">${W.paso ? `<button type="button" class="btn" data-tp="atras">← ${t("Atrás")}</button> ` : ""}${P.k === "resumen" ? `<button type="button" class="btn main" data-tp="enviar"${W.enviando ? " disabled" : ""}>📤 ${t("Enviar la petición")}</button>` : `<button type="button" class="btn main" data-tp="sigue"${P.ok(d, W) ? "" : " disabled"}>${t("Siguiente")} →</button>`}
      ${W.paso ? ` <button type="button" class="ctal" data-tp="empezar">${t("Empezar de nuevo")}</button>` : ""}</p></div></section>`;
  const f = app.querySelector("[data-tpin]"); if (f && !["material", "alumnado", "resumen"].includes(P.k)) try { f.focus({preventScroll: true}); } catch (e) {}
}
const pintarW = () => appEl && asistente(appEl);
const msg = (x, id = "tpm") => { const m = document.getElementById(id); if (m) m.textContent = x; };
const botonSigue = () => { const b = document.querySelector("[data-tp=sigue]"); if (b) b.disabled = !PASOS[W.paso].ok(W.d, W); };

/* reducir una foto (máx. 1400 px de lado y menos de 400 KB en JPEG: 16 fotos caben bien, y se suben de una en una) */
async function reducir(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = url; });
    for (const lado of [1400, 1200, 1000, 800]) {
      const k = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement("canvas");
      c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
      const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
      for (const q of [.72, .62, .52, .45]) { const d = c.toDataURL("image/jpeg", q); if (d.length <= LIM.fotoBytes - 1000) return d; }
    }
    return null;
  } finally { URL.revokeObjectURL(url); }
}
const ERR = {faltan_datos: "Falta el curso, la asignatura o el nombre del tema.", falta_material: "Añade al menos una foto o un texto más largo.", demasiadas_mias: "Ya tienes 3 peticiones esperando. Cuando se preparen podrás pedir más.",
  cola_llena: "Ahora mismo hay muchas peticiones en la cola. Prueba dentro de unos días.", espera: "Has enviado muchas cosas seguidas. Espera un rato.", foto_no_valida: "Una foto no se ha podido subir (es demasiado grande).",
  demasiadas_fotos: "Como mucho 16 fotos.", solo_profes: "Tu sesión ha caducado. Sal y vuelve a entrar."};
async function enviar() {
  if (W.enviando) return; W.enviando = true; pintarW();
  const d = W.d, api = C().api;
  const fallo = e => { W.enviando = false; pintarW(); msg("⚠ " + t(ERR[e] || "No se ha podido enviar. Prueba otra vez.")); };
  try {
    msg(t("Enviando los datos…"));
    const r = await api("temas", "POST", {accion: "pedir", ...d, fotos: W.fotos.length});
    if (!r.ok) return fallo(r.j.error);
    /* las fotos, de una en una (cada una muy por debajo del límite de Vercel) */
    for (let i = 0; i < W.fotos.length; i++) {
      msg(t("Subiendo la foto {0} de {1}…", i + 1, W.fotos.length));
      let f = await api("temas", "POST", {accion: "foto", id: r.j.id, i, data: W.fotos[i]});
      if (!f.ok && f.code >= 500) f = await api("temas", "POST", {accion: "foto", id: r.j.id, i, data: W.fotos[i]});
      if (!f.ok) { await api("temas", "POST", {accion: "cancelar", id: r.j.id}).catch(() => {}); return fallo(f.j.error); }
    }
    const e = await api("temas", "POST", {accion: "enviar", id: r.j.id});
    if (!e.ok) return fallo(e.j.error);
    usar("curso", d.curso); usar("asignatura", d.asignatura);
    store.set(BORR, null); W = null;
    location.hash = "profe-temas";
    setTimeout(() => msg(t("✓ Petición enviada. Te avisaremos aquí cuando esté lista.")), 400);
  } catch (er) { fallo(); }
}

document.addEventListener("input", e => {
  const k = e.target.dataset?.tpin; if (!k || !W) return;
  W.d[k] = e.target.value; guardarBorrador(); botonSigue();
  if (k === "notasIA") { const n = document.getElementById("tpnc"); if (n) n.textContent = e.target.value.length; }
  document.querySelectorAll(`[data-tp=chip][data-k=${k}]`).forEach(b => b.setAttribute("aria-pressed", b.dataset.v === e.target.value));
});
document.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.matches?.("input[data-tpin]") && W && PASOS[W.paso].ok(W.d, W)) { e.preventDefault(); W.paso++; pintarW(); } });
document.addEventListener("change", async e => {
  if (e.target.matches?.("[data-tp=acepto]") && W) { W.acepto = e.target.checked; botonSigue(); return; }
  if (e.target.matches?.("[data-tp=adaptar]") && W) { W.d.adaptarClase = e.target.checked; guardarBorrador(); const x = document.getElementById("tpcl"); if (x) x.innerHTML = W.d.adaptarClase ? claseHTML() : ""; return; }
  if (e.target.matches?.("[data-tp=multinivel]") && W) { W.d.multinivel = e.target.checked; guardarBorrador(); return; }
  if (e.target.matches?.("select[data-tpin=clase]") && W) { W.d.clase = e.target.value; guardarBorrador(); const x = document.getElementById("tpcl"); if (x) x.innerHTML = claseHTML(); return; }
  if (!e.target.matches?.("[data-tpfile]") || !W) return;
  const todas = [...e.target.files], fs = todas.slice(0, LIM.fotos - W.fotos.length);
  for (let i = 0; i < fs.length; i++) {
    msg(t("Preparando la foto {0} de {1}…", i + 1, fs.length), "tpfm");
    const d = await reducir(fs[i]).catch(() => null);
    if (d) W.fotos.push(d); else { msg("⚠ " + t("Esa foto no se ha podido leer."), "tpfm"); }
  }
  pintarW();
  if (todas.length > fs.length) msg("⚠ " + t("Como mucho {0} fotos: las demás no se han añadido.", LIM.fotos), "tpfm");
});
document.addEventListener("click", async e => {
  const b = e.target.closest("[data-tp]"); if (!b) return;
  const a = b.dataset.tp;
  if (a === "cuenta") return C().abrir?.();
  if (a === "ver") { ponerVer(b.dataset.id, b.dataset.v); if (REG[b.dataset.id]) registrar(REG[b.dataset.id]); location.hash = "fpb-" + b.dataset.id; return; }
  if (a === "cancelar") {
    if (b.dataset.ok !== "1") { b.dataset.ok = "1"; b.textContent = t("¿Seguro? Pulsa otra vez"); return; }
    b.disabled = true; await C().api("temas", "POST", {accion: "cancelar", id: b.dataset.id}).catch(() => {}); if (appEl) misPeticiones(appEl); return;
  }
  if (!W) return;
  if (a === "chip") { W.d[b.dataset.k] = b.dataset.v; guardarBorrador(); W.paso++; pintarW(); }
  else if (a === "multi") { const k = b.dataset.k, v = b.dataset.v, L = W.d[k]; W.d[k] = L.includes(v) ? L.filter(x => x !== v) : [...L, v]; b.setAttribute("aria-pressed", W.d[k].includes(v)); guardarBorrador(); botonSigue(); }
  else if (a === "dif") { const v = b.dataset.v, L = W.d.alumnado; W.d.alumnado = L.includes(v) ? L.filter(x => x !== v) : [...L, v]; b.setAttribute("aria-pressed", W.d.alumnado.includes(v)); guardarBorrador(); }
  else if (a === "sigue" && PASOS[W.paso].ok(W.d, W)) { W.paso++; pintarW(); scrollTo(0, 0); }
  else if (a === "atras") { W.paso = Math.max(0, W.paso - 1); pintarW(); }
  else if (a === "empezar") { if (b.dataset.ok !== "1") { b.dataset.ok = "1"; b.textContent = t("¿Borrar todo? Pulsa otra vez"); return; } store.set(BORR, null); W = nuevoW(); pintarW(); }
  else if (a === "quitar") { W.fotos.splice(+b.dataset.i, 1); pintarW(); }
  else if (a === "enviar") enviar();
});

/* un enlace directo a un tema de profe (#fpb-x1…): primero se cargan sus archivos */
async function antesDeFpb() {
  const h = location.hash.slice(1), m = h.match(RE_FPB);
  if (!m || window.LYAFpb?.tema(m[1]) || !C().usuario) return;
  await cargarTemas();
  if (window.LYAFpb?.tema(m[1]) && location.hash.slice(1) === h) dispatchEvent(new HashChangeEvent("hashchange"));
}
addEventListener("hashchange", antesDeFpb);
addEventListener("load", () => setTimeout(() => { antesDeFpb(); hayTemas().then(x => { API.hay = x; }).catch(() => {}); }, 300));
/* hay temas para mí (para enseñar la tarjeta en Aprender) */
const hayTemas = async () => (await visibles()).length > 0;

const API = window.LYATemasProfe = {hay: false, barra, isTp, render, registrar, cargarTemas, hayTemas, visibles, variante, porDefecto, versionesDe, nomVer, E, REL, CLA, DIFICULTADES, COMO, NIVELES, ESTADO, LIM, t, _reg: REG};
})();
