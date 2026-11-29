/* COMPRENDO · Cuaderno de clase del profe (#profe-cuaderno, #profe-cuaderno-<pestaña>). De momento, en castellano.
   Pestañas: notas (medias ponderadas por categorías; los deberes de la web entran solos), lista (asistencia y puntos de
   comportamiento por habilidades), plano (plano de clase para pasar lista o dar puntos tocando el sitio),
   herramientas (alumno al azar, grupos, temporizador, medidor de ruido) e informes (uno por alumno y el de la clase con el
   reparto de las notas por franjas, para imprimir o PDF). Las categorías pueden tener rúbrica (cuaderno/rubricas.js, se carga
   al abrir): sus columnas se ponen tocando el nivel de cada criterio, en tabla o alumno por alumno.
   Datos: los alumnos y los deberes salen de /api/admin (LYAProfe.datos()). Lo demás es del profe y se guarda por clase en
   /api/admin?t=cuaderno (api/_cuaderno.js), unos segundos después de cada cambio. Ver README «Cuaderno de clase». */
(() => {
const C = () => window.LYACuentas || {}, P = () => window.LYAProfe || {};
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
const store = {get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }};
const dS = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const hoyS = () => dS(new Date());
const fES = s => s ? s.split("-").reverse().join("/") : "";
const n1 = x => x === null || x === undefined || isNaN(x) ? "" : (Math.round(x * 10) / 10).toLocaleString("es-ES", {maximumFractionDigits: 1});
const leerN = s => { s = String(s ?? "").trim().replace(",", "."); if (s === "") return null; const x = +s; return isNaN(x) ? NaN : Math.max(0, Math.min(10, x)); };
const id6 = () => Math.random().toString(36).slice(2, 8);
const inicioCurso = () => { const d = new Date(); return `${d.getMonth() >= 8 ? d.getFullYear() : d.getFullYear() - 1}-09-01`; };
const mezcla = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const TABS = [["notas", "📊 Notas"], ["lista", "✅ Pasar lista"], ["plano", "🪑 Plano de clase"], ["herramientas", "🎲 Herramientas"], ["informes", "📄 Informes"]];
const ASIS = {p: ["✅", "Presente", "presentes"], f: ["❌", "Falta", "faltas"], r: ["⏰", "Retraso", "retrasos"], j: ["📄", "Justificada", "faltas justificadas"]};
const ASIS1 = {p: "presente", f: "falta", r: "retraso", j: "falta justificada"};
const NUEVO = () => ({
  cats: [{id: "deberes", n: "Deberes de la web", peso: 30}, {id: "examenes", n: "Exámenes", peso: 40}, {id: "trabajos", n: "Trabajos y cuaderno", peso: 20}, {id: "actitud", n: "Actitud (puntos)", peso: 10, puntos: true}],
  cols: [], notas: {}, auto: {}, sinHacer0: true,
  hab: [{id: "part", ic: "🙋", n: "Participa", v: 1}, {id: "ayu", ic: "🤝", n: "Ayuda a otros", v: 1}, {id: "esf", ic: "💪", n: "Se esfuerza", v: 1}, {id: "equ", ic: "🧩", n: "Trabaja en equipo", v: 1},
    {id: "int", ic: "🔇", n: "Interrumpe", v: -1}, {id: "mat", ic: "🎒", n: "Sin material", v: -1}, {id: "tar", ic: "📝", n: "Sin la tarea", v: -1}],
  pts: [], asis: {}, plano: {f: 5, c: 6, s: {}}, obs: {}, nom: {}, tarde: {}
});
const MAXPTS = 4000;

let D = null, G = "", CU = null, V = 0, cargadoDe = "", appEl = null;
let tGuardar = 0, guardando = false, pendiente = false, estado = "", fallo = false;
let rubI = -1, rubEd = null, rubModo = store.get("lyaCqRubModo") === "uno" ? "uno" : "tabla", rubAl = 0, iaQue = "", infModo = "alumno";
let diaL = hoyS(), modoPlano = "lista", elegido = "", popSitio = -1, formNotas = "", infU = "", infDe = inicioCurso(), infA = hoyS();

/* ---------- datos ---------- */
const alumnos = () => (D ? D.usuarios.filter(u => u.rol !== "profe" && u.grupo === G) : []).sort((a, b) => nom(a.usuario).localeCompare(nom(b.usuario), "es"));
const nom = u => (CU && CU.nom && CU.nom[u]) || u;
const deberes = () => {
  if (!D) return [];
  const mios = new Set(alumnos().map(a => a.usuario));
  return D.deberes.filter(d => d.grupo === G || (!d.grupo && d.alumnos.some(a => mios.has(a.usuario))));
};
const catDe = id => CU.cats.find(c => c.id === id) ? id : (CU.cats.find(c => !c.puntos) || {}).id;
/* todas las columnas: las de los deberes (salen solas) y las del profe, por fecha */
function columnas(conQuitadas) {
  const nd = P().nomDeber || (d => d.titulo || d.lectura);
  const auto = deberes().filter(d => conQuitadas || !(CU.auto[d.id] || {}).fuera)
    .map(d => ({id: "d:" + d.id, n: nd(d), cat: catDe((CU.auto[d.id] || {}).cat || "deberes"), fecha: d.limite, auto: true, d}));
  return [...auto, ...CU.cols.map(c => ({...c, cat: catDe(c.cat)}))].sort((a, b) => (a.fecha || "9999").localeCompare(b.fecha || "9999"));
}
/* Nota de un deber: la MEJOR que ha sacado el alumno EN PLAZO (hasta que acaba el día límite).
   /api/admin da por alumno enPlazo (mejor nota sobre 10 en plazo; null si no lo hizo en plazo) y tarde (la mejor después del
   plazo, solo si es más alta). La nota de fuera de plazo no cuenta sola: sale un aviso y el profe la acepta o no.
   CU.tarde[deber][alumno] = {r: "si"|"no", n: la nota que aceptó o no}. Si luego saca otra aún más alta, vuelve a avisar.
   Si el deber es solo para algunos (d.para), /api/admin solo pone en d.alumnos a esos: a los demás no se les pide nota
   (null → «—», no cuenta en las medias ni da 0).
   Sin enPlazo (datos de antes de guardar la hora de cada intento, o más de 8 intentos después del plazo) se hace como antes:
   la mejor que hay (en mates, lo más alto entre el último intento y lo mínimo que asegura su mejor número de estrellas:
   3★ = 90 %, 2★ = 70 %, 1★ = 50 %), y un deber hecho tarde también cuenta como hecho. */
const MIN_E = [0, 5, 7, 9];
const decTarde = (d, u) => ((CU.tarde || {})[d.id] || {})[u] || null;
const tardePend = (d, a) => !!a && a.hecho && typeof a.tarde === "number" && (x => !x || a.tarde > (+x.n || 0) + 0.01)(decTarde(d, a.usuario));
function notaDeber(d, u) {
  const a = (d.alumnos || []).find(x => x.usuario === u); if (!a) return null;
  if (a.hecho && a.enPlazo !== undefined) {
    const x = decTarde(d, u), acep = x && x.r === "si" && typeof x.n === "number" ? x.n : null;
    const base = typeof a.enPlazo === "number" ? a.enPlazo : CU.sinHacer0 && d.limite < hoyS() ? 0 : null;
    return acep !== null ? Math.max(base ?? 0, acep) : base;
  }
  if (a.hecho) return a.tot !== undefined ? Math.max(a.tot ? 10 * a.ok / a.tot : 0, MIN_E[Math.min(3, a.estrellas || 0)]) : 10 * (a.estrellas || 0) / 3;
  return CU.sinHacer0 && d.limite < hoyS() ? 0 : null;
}
/* notas nuevas de fuera de plazo que el profe aún no ha decidido (de los deberes que están en el cuaderno) */
const pendTarde = () => { const mios = new Set(alumnos().map(a => a.usuario)), r = [];
  for (const c of columnas()) if (c.auto) for (const a of c.d.alumnos || []) if (mios.has(a.usuario) && tardePend(c.d, a)) r.push({c, d: c.d, a});
  return r; };
const nTarde = n => n === 1 ? "⏰ 1 nota nueva hecha fuera de plazo" : `⏰ ${n} notas nuevas hechas fuera de plazo`;
function avisoTardeHTML() {
  const ps = pendTarde(); if (!ps.length) return "";
  return `<div class="pf-aviso cq-tarde" role="status"><b>${esc(nTarde(ps.length))}</b><small> · Cuenta la nota que sacó antes de acabar el plazo. Si aceptas la nueva, cuenta la nueva.</small>
    <ul>${ps.map(({c, d, a}) => { const en = typeof a.enPlazo === "number" ? a.enPlazo : null, x = decTarde(d, a.usuario);
      return `<li data-u="${esc(a.usuario)}"><span><b>${esc(nom(a.usuario))}</b> · ${esc(c.n)} · en plazo <b>${en === null ? "—" : esc(n1(en))}</b> → nueva <b>${esc(n1(a.tarde))}</b>${x ? ` <small>(antes ${x.r === "si" ? "aceptaste" : "no aceptaste"} un ${esc(n1(x.n))})</small>` : ""}</span>
        <span><button type="button" class="btn main" data-cq="tarde-si" data-d="${esc(d.id)}">✅ Aceptar nueva nota</button> <button type="button" class="btn" data-cq="tarde-no" data-d="${esc(d.id)}">❌ No aceptar</button></span></li>`; }).join("")}</ul></div>`;
}
const tieneDeber = (d, u) => (d.alumnos || []).some(x => x.usuario === u);
const puesta = (col, u) => { const x = (CU.notas[col.id] || {})[u]; return typeof x === "number" ? x : null; };
const valor = (col, u) => { const x = puesta(col, u); return x !== null ? x : col.auto ? notaDeber(col.d, u) : null; };
const enPeriodo = (f, de, a) => !f || ((!de || f >= de) && (!a || f <= a));
const puntosDe = (u, de, a) => CU.pts.filter(p => p.u === u && enPeriodo(p.d, de, a));
function mediaCat(cat, u, cols, de, a) {
  if (cat.puntos) {
    const ps = puntosDe(u, de, a), hab = Object.fromEntries(CU.hab.map(h => [h.id, h.v]));
    const pos = ps.filter(p => hab[p.h] > 0).length, neg = ps.filter(p => hab[p.h] < 0).length;
    return pos + neg ? 10 * pos / (pos + neg) : null;
  }
  const vs = cols.filter(c => c.cat === cat.id && enPeriodo(c.fecha, de, a)).map(c => valor(c, u)).filter(x => x !== null);
  return vs.length ? vs.reduce((s, x) => s + x, 0) / vs.length : null;
}
function media(u, cols, de, a) {
  let s = 0, w = 0;
  for (const cat of CU.cats) { const m = mediaCat(cat, u, cols, de, a), p = +cat.peso || 0; if (m !== null && p > 0) { s += m * p; w += p; } }
  return w ? s / w : null;
}
const asisDe = (dia, u) => ((CU.asis[dia] || {})[u]) || "p";
function resumenAsis(u, de, a) {
  const r = {f: [], r: [], j: []};
  for (const [dia, m] of Object.entries(CU.asis)) if (enPeriodo(dia, de, a) && m[u] && r[m[u]]) r[m[u]].push(dia);
  for (const k in r) r[k].sort();
  return r;
}
const color = x => x === null ? "" : x < 5 ? "cq-sus" : x < 7 ? "cq-apr" : x < 9 ? "cq-not" : "cq-sob";

/* ---------- rúbricas ----------
   CU.cats[i].rub = id de la rúbrica ("p:…" las hechas, que no se copian; "r…" las del profe, en CU.rub[id]).
   CU.rn[columna] = {r: id de la rúbrica con la que se puso, s: {alumno: {criterio: nivel 0-3}}}. La nota de la columna
   (media ponderada de los niveles, 1 decimal) se guarda también en CU.notas, así las medias funcionan igual. */
const RB = () => window.LYARubricas;
let pRub = null;
const cargaRub = () => RB() ? Promise.resolve() : (pRub ||= new Promise(ok => { const s = document.createElement("script"); s.src = "cuaderno/rubricas.js"; s.onload = s.onerror = () => ok(); document.head.appendChild(s); }));
const rubDe = id => !id ? null : (CU.rub || {})[id] ? {...CU.rub[id], id} : (RB()?.LISTAS || []).find(r => r.id === id) || null;
const rubIdCat = catId => { const c = CU.cats.find(x => x.id === catId); return c && !c.puntos && rubDe(c.rub) ? c.rub : ""; };
const rubCol = col => !col || col.auto ? null : rubDe(rubIdCat(col.cat));
const selCol = (col, rid) => { const e = (CU.rn || {})[col.id]; return e && e.r === rid ? e.s : {}; };
function recalcula(rid) {  /* después de cambiar una rúbrica: vuelve a sacar la nota de las columnas puestas con ella */
  const rub = rubDe(rid); if (!rub || !RB()) return;
  for (const [cid, e] of Object.entries(CU.rn || {})) if (e.r === rid) for (const [u, sel] of Object.entries(e.s)) {
    const x = RB().nota(rub, sel), m = CU.notas[cid] ||= {}; if (x === null) delete m[u]; else m[u] = x; if (!Object.keys(m).length) delete CU.notas[cid];
  }
}

/* ---------- guardar ---------- */
function cambio() { pendiente = true; fallo = false; marca("Guardando…"); clearTimeout(tGuardar); tGuardar = setTimeout(guardar, 800); }
async function guardar() {
  clearTimeout(tGuardar);
  if (guardando || !pendiente || !CU) return;
  guardando = true; pendiente = false;
  const {v, t, ...c} = CU, g = G;
  if (c.pts.length > MAXPTS) c.pts = CU.pts = c.pts.slice(-MAXPTS);
  const r = await C().api("admin?t=cuaderno", "POST", {g, c, v: V}).catch(() => ({ok: false, j: {}}));
  guardando = false;
  if (g !== G) return;
  if (r.ok) { V = r.j.v; marca(pendiente ? "Guardando…" : "✓ Guardado"); }
  else if (r.code === 409) { CU = {...NUEVO(), ...r.j.cuaderno}; V = r.j.cuaderno.v || 0; marca("⚠️ Se había cambiado en otro aparato: ya tienes la versión nueva."); pintar(); return; }
  else { pendiente = true; fallo = true; marca(r.j.error === "demasiado_grande" ? "⚠️ El cuaderno está demasiado lleno. Borra columnas o puntos antiguos." : "⚠️ No se ha podido guardar. Lo intento otra vez en unos segundos."); tGuardar = setTimeout(guardar, 8000); return; }
  if (pendiente) tGuardar = setTimeout(guardar, 300);
}
function marca(t) { estado = t; const e = document.getElementById("cq-estado"); if (e) { e.textContent = t; e.classList.toggle("mal", fallo || /^⚠️/.test(t)); } }
addEventListener("beforeunload", e => { if (pendiente || guardando) { guardar(); e.preventDefault(); e.returnValue = ""; } });
addEventListener("pagehide", () => { if (pendiente) guardar(); });

async function abrir(g) {
  if (g === cargadoDe && CU) return true;
  if (pendiente) await guardar();
  const r = await C().api("admin?t=cuaderno&g=" + encodeURIComponent(g)).catch(() => ({ok: false}));
  if (!r.ok) return false;
  const c = r.j.cuaderno || {};
  CU = {...NUEVO(), ...c}; V = c.v || 0; cargadoDe = g; estado = c.t ? "✓ Guardado" : ""; infU = ""; elegido = ""; usadosAzar = new Set();
  return true;
}

/* ---------- pintar ---------- */
const tabDe = () => { const m = location.hash.slice(1).match(/^profe-cuaderno-?([a-z]*)/); return TABS.some(([k]) => k === (m && m[1])) ? m[1] : "notas"; };
async function render(app) {
  appEl = app;
  app.innerHTML = `<section class="wrap pf cq"><p class="pf-migas"><a href="#profe">← Mi clase</a></p><h1 class="pf-h1">📒 Cuaderno de clase</h1><p class="pf-sub">Cargando…</p></section>`;
  D = await P().datos?.().catch(() => null);
  if (!D) { app.querySelector(".pf-sub").textContent = "No se ha podido cargar. Vuelve a entrar en tu cuenta."; return; }
  const gs = Object.keys(D.grupos);
  if (!gs.length) { app.querySelector(".pf-sub").innerHTML = `Primero crea una clase y dales el código a tus alumnos. <button class="btn main" type="button" data-cq="crear-clase">🏫 Crear una clase</button>`; return; }
  const pref = store.get("lyaProfeClase");
  G = D.grupos[pref] ? pref : D.grupos[G] ? G : gs[0];
  if (!(await abrir(G))) { app.querySelector(".pf-sub").textContent = "No se ha podido abrir el cuaderno de esta clase."; return; }
  await cargaRub();
  pintar();
}
function pintar() {
  if (!appEl || !CU) return;
  const tab = tabDe(), gs = Object.entries(D.grupos);
  paraRuido();
  appEl.innerHTML = `<section class="wrap pf cq">
    <p class="pf-migas"><a href="#profe">← Mi clase</a></p>
    <div class="pf-top"><div><h1 class="pf-h1">📒 Cuaderno de clase</h1><p class="pf-sub">${esc(D.grupos[G].nombre)} · ${alumnos().length} alumnos <span id="cq-estado" class="cq-estado">${esc(estado)}</span></p></div>
      <label class="pf-sel">Clase <select id="cqcl">${gs.map(([id, g]) => `<option value="${esc(id)}"${id === G ? " selected" : ""}>${esc(g.nombre)}</option>`).join("")}</select></label></div>
    <nav class="cq-tabs" aria-label="Partes del cuaderno">${TABS.map(([k, n]) => `<a class="btn${k === tab ? " main" : ""}" href="#profe-cuaderno-${k}"${k === tab ? ' aria-current="page"' : ""}>${n}</a>`).join("")}</nav>
    <div id="cq-cont">${!alumnos().length && tab !== "herramientas" ? `<div class="pf-aviso">Esta clase aún no tiene alumnos. Dales el código <b>${esc(D.grupos[G].codigo)}</b>: lo ponen al crear su cuenta o en «Mi cuenta».</div>` : VISTA[tab]()}</div>
  </section>`;
  marca(estado);
  if (tab === "herramientas") pintaReloj();
}
const VISTA = {};
const pintaForm = () => { const f = document.getElementById("cq-form"); if (f) f.innerHTML = formDeNotas(); };

/* ---------- notas ---------- */
VISTA.notas = () => {
  const cols = columnas(), A = alumnos(), quitadas = columnas(true).filter(c => c.auto && (CU.auto[c.d.id] || {}).fuera);
  const cats = CU.cats, sumaP = cats.reduce((s, c) => s + (+c.peso || 0), 0);
  const nomCat = id => (cats.find(c => c.id === id) || {}).n || "";
  return `<div class="cq-bar">
      <button class="btn main" type="button" data-cq="col-nueva">➕ Nueva columna</button>
      <button class="btn" type="button" data-cq="cats">⚖️ Categorías y pesos</button>
      <button class="btn" type="button" data-cq="excel">⬇️ Excel</button>
      <label class="cq-chk"><input type="checkbox" data-cqk="sinHacer0"${CU.sinHacer0 ? " checked" : ""}> Los deberes no hechos a tiempo cuentan un 0</label></div>
    <div id="cq-form">${formDeNotas()}</div>
    <div id="cq-tarde">${avisoTardeHTML()}</div>
    <p class="cq-ayuda">Los deberes que mandas desde la web salen solos (📚) con su nota sobre 10. Escribe encima para cambiarla. La media usa los pesos: ${cats.filter(c => +c.peso > 0).map(c => `${esc(c.n)} ${Math.round(100 * c.peso / (sumaP || 1))} %`).join(" · ")}.</p>
    <div class="pf-tb cq-tb"><table class="cq-notas"><thead><tr><th class="cq-fijo">Alumno</th>
      ${cols.map(c => `<th class="cq-col"><span class="cq-cn" title="${esc(c.n)}">${c.auto ? "📚 " : ""}${esc(c.n)}</span><small>${esc(nomCat(c.cat))}${c.fecha ? " · " + esc(fES(c.fecha).slice(0, 5)) : ""}</small>
        <button type="button" class="cq-mini" data-cq="${c.auto ? "auto-edit" : "col-edit"}" data-id="${esc(c.id)}" title="Cambiar">✏️</button>${rubCol(c) ? `<button type="button" class="cq-mini" data-cq="rub-llenar" data-id="${esc(c.id)}" title="Poner las notas con la rúbrica">📐</button>` : ""}</th>`).join("")}
      ${cats.map(c => `<th class="cq-med"><span>Media ${esc(c.n)}</span><small>${Math.round(100 * (+c.peso || 0) / (sumaP || 1))} %</small></th>`).join("")}<th class="cq-med cq-fin">Nota final</th></tr></thead>
      <tbody>${A.map(u => `<tr data-u="${esc(u.usuario)}"><th class="cq-fijo" scope="row">${esc(nom(u.usuario))}</th>
        ${cols.map(c => { const x = puesta(c, u.usuario), au = c.auto ? notaDeber(c.d, u.usuario) : null, no = c.auto && !tieneDeber(c.d, u.usuario);
          const al = c.auto ? (c.d.alumnos || []).find(y => y.usuario === u.usuario) : null, tp = c.auto && tardePend(c.d, al);
          return `<td${tp ? ' class="cq-tiene-tarde"' : ""}>${tp ? `<span class="cq-tardeb" title="${esc(`Nota nueva fuera de plazo: ${n1(al.tarde)}`)}">⏰</span>` : ""}<input class="cq-n ${color(x !== null ? x : au)}${no ? " cq-nolotiene" : ""}" inputmode="decimal" autocomplete="off" aria-label="${esc(c.n)} de ${esc(nom(u.usuario))}" data-c="${esc(c.id)}" value="${x !== null ? n1(x) : ""}" placeholder="${au !== null ? n1(au) : "—"}"${no ? ' title="No tenía este deber: no cuenta"' : ""}></td>`; }).join("")}
        ${filaMedias(u.usuario, cols)}</tr>`).join("")}</tbody></table></div>
    ${!cols.length ? `<p class="pf-vacio">Todavía no hay columnas. Manda deberes desde la web o pulsa «➕ Nueva columna» (un examen, un trabajo, el cuaderno…).</p>` : ""}
    ${quitadas.length ? `<details class="cq-quit"><summary>Deberes que has quitado del cuaderno (${quitadas.length})</summary><ul>${quitadas.map(c => `<li>${esc(c.n)} <button type="button" class="btn" data-cq="auto-volver" data-id="${esc(c.d.id)}">Volver a ponerlo</button></li>`).join("")}</ul></details>` : ""}`;
};
const formDeNotas = () => formNotas === "cats" ? formCats() : formNotas === "rub" ? formRub() : formNotas === "rubed" ? formRubEd() : formNotas === "rubia" ? formRubIA()
  : formNotas.startsWith("llenar:") ? formLlenar(formNotas.slice(7)) : formNotas ? formCol(formNotas) : "";
const filaMedias = (u, cols) => CU.cats.map(c => { const m = mediaCat(c, u, cols); return `<td class="cq-med ${color(m)}" data-m="${esc(c.id)}">${m === null ? "—" : n1(m)}</td>`; }).join("")
  + (m => `<td class="cq-med cq-fin ${color(m)}" data-m="fin">${m === null ? "—" : n1(m)}</td>`)(media(u, cols));
function formCol(idc) {
  const nueva = idc === "nueva", c = nueva ? {n: "", cat: (CU.cats.find(x => x.id === "examenes") || CU.cats.find(x => !x.puntos) || {}).id, fecha: hoyS()} : CU.cols.find(x => x.id === idc) || {};
  return `<form class="cq-form" data-cqf="col" data-id="${esc(idc)}"><h3>${nueva ? "➕ Nueva columna" : "✏️ Cambiar la columna"}</h3>
    <label>Nombre <input name="n" required maxlength="40" value="${esc(c.n)}" placeholder="Examen tema 3"></label>
    <label>Categoría <select name="cat">${CU.cats.filter(x => !x.puntos).map(x => `<option value="${esc(x.id)}"${x.id === c.cat ? " selected" : ""}>${esc(x.n)}</option>`).join("")}</select></label>
    <label>Fecha <input type="date" name="fecha" value="${esc(c.fecha || "")}"></label>
    ${CU.cats.some(x => !x.puntos && rubIdCat(x.id)) ? `<p class="cq-ayuda">📐 Si la categoría tiene rúbrica, al guardar se abre para poner las notas tocando el nivel de cada criterio.</p>` : ""}
    <div class="cq-fbt"><button class="btn main" type="submit">💾 Guardar</button> <button class="btn" type="button" data-cq="form-cerrar">Cancelar</button>${nueva ? "" : ` <button class="btn cq-borrar" type="button" data-cq="col-borrar" data-id="${esc(idc)}">🗑️ Borrar la columna y sus notas</button>`}</div></form>`;
}
function formAuto(id) {
  const d = deberes().find(x => x.id === id); if (!d) return "";
  const a = CU.auto[id] || {};
  return `<form class="cq-form" data-cqf="auto" data-id="${esc(id)}"><h3>📚 ${esc((P().nomDeber || (x => x.titulo))(d))}</h3><p class="cq-ayuda">Es un deber de la web: la nota sale sola. Aquí eliges en qué categoría cuenta.</p>
    <label>Categoría <select name="cat">${CU.cats.filter(x => !x.puntos).map(x => `<option value="${esc(x.id)}"${x.id === catDe(a.cat || "deberes") ? " selected" : ""}>${esc(x.n)}</option>`).join("")}</select></label>
    <div class="cq-fbt"><button class="btn main" type="submit">💾 Guardar</button> <button class="btn" type="button" data-cq="form-cerrar">Cancelar</button> <button class="btn cq-borrar" type="button" data-cq="auto-quitar" data-id="${esc(id)}">🙈 Que no cuente en el cuaderno</button></div></form>`;
}
let borrC = null, borrH = null;  /* borradores mientras se edita (no cuentan hasta pulsar Guardar) */
function formCats(L = borrC || CU.cats) {
  return `<form class="cq-form" data-cqf="cats"><h3>⚖️ Categorías y pesos</h3><p class="cq-ayuda">El peso es lo que cuenta cada categoría en la nota final. Si un alumno no tiene notas en una categoría, se reparte entre las demás.</p>
    <div class="cq-cats">${L.map((c, i) => `<div class="cq-cat" data-i="${i}"><input name="n" maxlength="30" value="${esc(c.n)}" aria-label="Nombre de la categoría"><label class="cq-peso"><input name="peso" type="number" min="0" max="100" value="${+c.peso || 0}" aria-label="Peso"> %</label>
      <label class="cq-chk"><input type="radio" name="puntos" value="${i}"${c.puntos ? " checked" : ""}> Con los puntos de comportamiento</label>
      ${c.puntos || !RB() ? "" : `<button type="button" class="btn cq-rubb" data-cq="rub" data-i="${i}" title="Rúbrica de esta categoría">📐 Rúbrica${rubDe(c.rub) ? `: <b>${esc(rubDe(c.rub).n)}</b>` : ""}</button>`}<button type="button" class="cq-mini" data-cq="cat-borrar" data-i="${i}" title="Borrar">🗑️</button></div>`).join("")}</div>
    <label class="cq-chk"><input type="radio" name="puntos" value="-1"${L.some(c => c.puntos) ? "" : " checked"}> Los puntos de comportamiento no cuentan en la nota</label>
    <div class="cq-fbt"><button class="btn" type="button" data-cq="cat-nueva">➕ Otra categoría</button> <button class="btn main" type="submit">💾 Guardar</button> <button class="btn" type="button" data-cq="form-cerrar">Cancelar</button></div></form>`;
}
function leerCats(f, L = borrC || CU.cats) {
  const marcado = +((f.querySelector("[name=puntos]:checked") || {}).value ?? -1);
  return [...f.querySelectorAll(".cq-cat")].map(el => { const i = +el.dataset.i, c = L[i] || {id: "c" + id6()}; return {id: c.id, n: el.querySelector("[name=n]").value.trim().slice(0, 30) || "Sin nombre", peso: Math.max(0, Math.min(100, +el.querySelector("[name=peso]").value || 0)), ...(marcado === i ? {puntos: true} : {}), ...(c.rub ? {rub: c.rub} : {})}; });
}
function excel() {
  const cols = columnas(), q = v => { const s = String(v ?? ""); return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const filas = [["Alumno", "Usuario", ...cols.map(c => c.n + (c.fecha ? ` (${fES(c.fecha)})` : "")), ...CU.cats.map(c => `Media ${c.n} (${c.peso} %)`), "Nota final", "Faltas", "Retrasos", "Faltas justificadas", "Puntos +", "Puntos −"]];
  const hv = Object.fromEntries(CU.hab.map(h => [h.id, h.v]));
  for (const u of alumnos()) { const x = u.usuario, as = resumenAsis(x), ps = puntosDe(x);
    filas.push([nom(x), x, ...cols.map(c => n1(valor(c, x))), ...CU.cats.map(c => n1(mediaCat(c, x, cols))), n1(media(x, cols)), as.f.length, as.r.length, as.j.length, ps.filter(p => hv[p.h] > 0).length, ps.filter(p => hv[p.h] < 0).length]); }
  const csv = "﻿" + filas.map(r => r.map(q).join(";")).join("\r\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], {type: "text/csv;charset=utf-8"}));
  a.download = `cuaderno-${D.grupos[G].nombre.replace(/[^\wñáéíóúàèòïüç-]+/gi, "-")}-${hoyS()}.csv`; document.body.appendChild(a); a.click(); a.remove();
}

/* ---------- rúbricas: elegir, crear, crear con IA y poner notas ---------- */
const rubEnUso = id => [...CU.cats, ...(borrC || [])].some(c => c.rub === id);
function formRub() {
  const L = borrC || CU.cats, c = L[rubI], R = RB();
  if (!c) { formNotas = "cats"; return formCats(); }
  if (!R) return `<div class="cq-form"><p>No se han podido cargar las rúbricas. Recarga la página.</p><div class="cq-fbt"><button class="btn" type="button" data-cq="rub-volver">← Volver a las categorías</button></div></div>`;
  const ahora = rubDe(c.rub), mias = Object.keys(CU.rub || {}).map(rubDe);
  const op = (r, mia) => `<li class="cq-rub-op${c.rub === r.id ? " usada" : ""}"><b>${esc(r.n)}</b><small>${r.crit.map(k => `${esc(k.n)} (${+k.p || 0} %)`).join(" · ")}</small>
    <span class="cq-fbt">${c.rub === r.id ? `<span class="cq-usa">✓ Es la que usa</span>` : `<button class="btn main" type="button" data-cq="rub-usar" data-r="${esc(r.id)}">Usar esta</button>`}
    <button class="btn" type="button" data-cq="rub-editar" data-r="${esc(r.id)}">👀 Ver y cambiar</button>${mia && !rubEnUso(r.id) ? ` <button class="cq-mini" type="button" data-cq="rub-borrar" data-r="${esc(r.id)}" title="Borrar esta rúbrica">🗑️</button>` : ""}</span></li>`;
  return `<div class="cq-form cq-rub"><h3>📐 Rúbrica de «${esc(c.n)}»</h3>
    <p class="cq-ayuda">Ahora: <b>${ahora ? esc(ahora.n) : "sin rúbrica"}</b>. Con una rúbrica, las notas de las columnas de esta categoría se ponen tocando el nivel de cada criterio (en una tabla o alumno por alumno, cómodo con el móvil en clase).</p>
    <div class="cq-fbt"><button class="btn" type="button" data-cq="rub-nueva">➕ Crear una nueva</button> <button class="btn" type="button" data-cq="rub-ia">🤖 Crear con IA</button>${ahora ? ` <button class="btn cq-borrar" type="button" data-cq="rub-quitar">Quitar la rúbrica</button>` : ""} <button class="btn" type="button" data-cq="rub-volver">← Volver a las categorías</button></div>
    ${mias.length ? `<h4>Tus rúbricas</h4><ul class="cq-rub-ops">${mias.map(r => op(r, true)).join("")}</ul>` : ""}
    <h4>Rúbricas hechas</h4><ul class="cq-rub-ops">${R.LISTAS.map(r => op(r)).join("")}</ul></div>`;
}
/* pone la rúbrica a la categoría que se está mirando (en el borrador y, si ya existe, en el cuaderno: se guarda ya) */
function ponRub(id, migra) {
  const L = borrC ||= CU.cats.map(c => ({...c})), c = L[rubI]; if (!c) return;
  const antes = c.rub;
  for (const x of [c, CU.cats.find(k => k.id === c.id)].filter(Boolean)) { if (id) x.rub = id; else delete x.rub; }
  /* si se ha cambiado la rúbrica que ya usaba (y se ha guardado como copia), lo que estaba puesto pasa a la copia */
  if (migra && antes && id && antes !== id) for (const col of CU.cols) if (catDe(col.cat) === c.id && CU.rn?.[col.id]?.r === antes) CU.rn[col.id].r = id;
  if (id) recalcula(id);
  cambio();
}
const copiaRub = r => ({n: r.n, niv: r.niv.map(v => ({...v})), crit: r.crit.map(k => ({id: k.id, n: k.n, p: k.p, d: [...k.d]}))});
function formRubEd() {
  const {r, id, avisos} = rubEd, suma = r.crit.reduce((s, k) => s + (+k.p || 0), 0);
  return `<form class="cq-form cq-rub" data-cqf="rub"><h3>📐 ${id ? "Ver y cambiar la rúbrica" : "Rúbrica nueva"}</h3>
    ${id && id.startsWith("p:") ? `<p class="cq-ayuda">Es una de las rúbricas hechas: si la cambias, se guarda una copia tuya (la original no cambia).</p>` : ""}
    ${avisos && avisos.length ? `<ul class="cq-avisos">${avisos.map(a => `<li>${esc(a)}</li>`).join("")}</ul>` : ""}
    <label>Nombre <input name="rn" maxlength="80" required value="${esc(r.n)}" placeholder="Exposición del tema 3"></label>
    <fieldset class="cq-niv"><legend>Niveles y la nota de cada uno</legend>${r.niv.map((v, i) => `<span><input name="nn${i}" maxlength="20" value="${esc(v.n)}" aria-label="Nombre del nivel ${i + 1}"><input name="nv${i}" type="number" min="0" max="10" step="0.1" value="${+v.v}" aria-label="Nota del nivel ${i + 1}"></span>`).join("")}</fieldset>
    <div class="cq-crits">${r.crit.map((k, j) => `<fieldset class="cq-crit" data-j="${j}"><legend>Criterio ${j + 1}</legend>
      <div class="cq-cat"><input name="kn" maxlength="60" value="${esc(k.n)}" placeholder="Nombre del criterio" aria-label="Nombre del criterio ${j + 1}"><label class="cq-peso">Peso <input name="kp" type="number" min="0" max="100" value="${+k.p || 0}" aria-label="Peso del criterio ${j + 1}"> %</label><button type="button" class="cq-mini" data-cq="crit-borrar" data-j="${j}" title="Borrar el criterio">🗑️</button></div>
      <div class="cq-descs">${r.niv.map((v, i) => `<label><span>${esc(v.n)}</span><textarea name="kd${i}" rows="2" maxlength="300" placeholder="Qué hace el alumno en este nivel">${esc(k.d[i] || "")}</textarea></label>`).join("")}</div></fieldset>`).join("")}</div>
    <p class="cq-ayuda">Los pesos suman ${suma} %${suma !== 100 ? " (no hace falta que sumen 100: se reparte en proporción)" : ""}. La nota de la columna es la media de los niveles elegidos según su peso, con un decimal.</p>
    <div class="cq-fbt"><button class="btn" type="button" data-cq="crit-nuevo"${r.crit.length >= 10 ? " disabled" : ""}>➕ Otro criterio</button> <button class="btn main" type="submit">💾 Guardar y usarla</button> <button class="btn" type="button" data-cq="rub-volver-lista">Cancelar</button></div></form>`;
}
function leerRubEd(f) {
  const r = rubEd.r, E = f.elements, num = (x, max) => { const v = +String(x).replace(",", "."); return isNaN(v) ? 0 : Math.max(0, Math.min(max, Math.round(v * 10) / 10)); };
  return {n: E.rn.value.trim().slice(0, 80) || "Rúbrica",
    niv: r.niv.map((v, i) => ({n: E["nn" + i].value.trim().slice(0, 20) || v.n, v: num(E["nv" + i].value, 10)})),
    crit: [...f.querySelectorAll(".cq-crit")].map(el => { const k = r.crit[+el.dataset.j] || {id: "x" + id6()}; return {id: k.id, n: el.querySelector("[name=kn]").value.trim().slice(0, 60), p: Math.round(num(el.querySelector("[name=kp]").value, 100)), d: [0, 1, 2, 3].map(i => el.querySelector(`[name=kd${i}]`).value.trim().slice(0, 300))}; })};
}
function guardaRubEd(f) {
  const r = leerRubEd(f); r.crit = r.crit.filter(k => k.n);
  if (!r.crit.length) return alert("La rúbrica necesita al menos un criterio con nombre.");
  if (!r.crit.some(k => k.p > 0)) return alert("Pon un peso mayor que 0 a algún criterio.");
  const pred = rubEd.id && rubEd.id.startsWith("p:") ? RB().LISTAS.find(x => x.id === rubEd.id) : null;
  let id = rubEd.id;
  if (pred && JSON.stringify(copiaRub(pred)) === JSON.stringify(r)) id = pred.id;  /* sin cambios: se queda la hecha, por su id */
  else { if (!id || pred) id = "r" + id6(); (CU.rub ||= {})[id] = r; }
  ponRub(id, true); rubEd = null; formNotas = "cats"; pintar();
}
function formRubIA() {
  return `<div class="cq-form cq-rub"><h3>🤖 Crear una rúbrica con IA</h3>
    <p class="cq-ayuda">1. Escribe qué quieres evaluar. 2. Copia el texto y pégalo en la IA que uses (ChatGPT, Gemini, Claude…). 3. Pega aquí su respuesta. Antes de guardarla la podrás revisar y cambiar.</p>
    <label>¿Qué quieres evaluar? <textarea id="cq-ia-que" rows="2" maxlength="600" placeholder="Una exposición oral en grupo sobre los volcanes, 2.º ESO, con un póster">${esc(iaQue)}</textarea></label>
    <div class="cq-fbt"><button class="btn main" type="button" data-cq="ia-pedir">✍️ Preparar el texto para la IA</button></div>
    <div id="cq-ia-pide" hidden><label>Texto para la IA <textarea id="cq-ia-prompt" rows="8" readonly></textarea></label><div class="cq-fbt"><button class="btn" type="button" data-cq="ia-copiar">📋 Copiar</button> <span id="cq-ia-ok" class="cq-ayuda" aria-live="polite"></span></div></div>
    <label>Respuesta de la IA <textarea id="cq-ia-resp" rows="8" maxlength="20000" placeholder="RÚBRICA: …&#10;CRITERIO: …&#10;PESO: …&#10;EXCELENTE: …"></textarea></label>
    <p id="cq-ia-mal" class="cq-ayuda mal" aria-live="polite"></p>
    <div class="cq-fbt"><button class="btn main" type="button" data-cq="ia-leer">🪄 Convertir en rúbrica</button> <button class="btn" type="button" data-cq="rub-volver-lista">Cancelar</button></div></div>`;
}
/* poner las notas de una columna con su rúbrica: en tabla (alumnos × criterios) o alumno por alumno */
function formLlenar(cid) {
  const col = CU.cols.find(c => c.id === cid), rub = rubCol(col && {...col, cat: catDe(col.cat)});
  if (!rub) return `<div class="cq-form"><p>Esta columna no tiene rúbrica: su categoría no tiene ninguna.</p><div class="cq-fbt"><button class="btn" type="button" data-cq="form-cerrar">Cerrar</button></div></div>`;
  const A = alumnos(), S = selCol(col, rub.id);
  rubAl = Math.max(0, Math.min(A.length - 1, rubAl));
  const notaU = u => { const x = RB().nota(rub, S[u]); return x === null ? "—" : n1(x); };
  const botones = (u, k, grande) => `<span class="${grande ? "cq-rgrande" : "cq-rniv"}" role="group" aria-label="${esc(k.n)}" data-rk="${esc(u + "|" + k.id)}">${rub.niv.map((v, i) => `<button type="button" class="cq-rl l${i}" data-cq="rub-nivel" data-col="${esc(cid)}" data-u="${esc(u)}" data-k="${esc(k.id)}" data-l="${i}" aria-pressed="${(S[u] || {})[k.id] === i}" title="${esc(v.n)} (${n1(v.v)}): ${esc(k.d[i])}">${grande ? `<b>${esc(v.n)} · ${n1(v.v)}</b><small>${esc(k.d[i])}</small>` : n1(v.v)}</button>`).join("")}</span>`;
  const cab = `<h3>📐 ${esc(col.n)} <small>· ${esc(rub.n)}</small></h3>
    <div class="cq-bar"><span class="seg cq-modo" role="group" aria-label="Cómo poner las notas">${[["tabla", "🧮 Tabla"], ["uno", "📱 Alumno por alumno"]].map(([k, n]) => `<button type="button" data-cq="rub-modo" data-m="${k}" aria-pressed="${rubModo === k}">${n}</button>`).join("")}</span>
      <button class="btn" type="button" data-cq="form-cerrar">✓ Hecho</button></div>
    <p class="cq-ayuda">Toca el nivel de cada criterio (tócalo otra vez para quitarlo). La nota es la media ponderada de los niveles elegidos y se guarda sola.</p>`;
  if (rubModo === "uno" && A.length) {
    const u = A[rubAl].usuario;
    return `<div class="cq-form cq-llenar cq-uno">${cab}
      <div class="cq-unonav"><button class="btn" type="button" data-cq="rub-al" data-d="-1"${rubAl ? "" : " disabled"}>← Anterior</button>
        <select id="cq-rub-al" aria-label="Alumno">${A.map((a, i) => `<option value="${i}"${i === rubAl ? " selected" : ""}>${esc(nom(a.usuario))}</option>`).join("")}</select>
        <button class="btn main" type="button" data-cq="rub-al" data-d="1"${rubAl < A.length - 1 ? "" : " disabled"}>Siguiente →</button></div>
      <p class="cq-unonom"><b>${esc(nom(u))}</b> <span class="cq-unonota" data-rn="${esc(u)}">${notaU(u)}</span></p>
      ${rub.crit.map(k => `<fieldset class="cq-unocrit"><legend>${esc(k.n)} <small>${+k.p || 0} %</small></legend>${botones(u, k, true)}</fieldset>`).join("")}</div>`;
  }
  return `<div class="cq-form cq-llenar">${cab}
    <div class="pf-tb cq-tb"><table class="cq-rtb"><thead><tr><th class="cq-fijo">Alumno</th>${rub.crit.map(k => `<th title="${esc(k.n)}">${esc(k.n)}<small>${+k.p || 0} %</small></th>`).join("")}<th>Nota</th></tr></thead>
      <tbody>${A.map(a => `<tr><th class="cq-fijo" scope="row">${esc(nom(a.usuario))}</th>${rub.crit.map(k => `<td>${botones(a.usuario, k)}</td>`).join("")}<td class="cq-med" data-rn="${esc(a.usuario)}">${notaU(a.usuario)}</td></tr>`).join("")}</tbody></table></div>
    <details class="cq-rdesc"><summary>Ver los descriptores de cada nivel</summary><table class="cq-inf-tb"><thead><tr><th>Criterio</th>${rub.niv.map(v => `<th>${esc(v.n)} (${n1(v.v)})</th>`).join("")}</tr></thead>
      <tbody>${rub.crit.map(k => `<tr><th>${esc(k.n)} <small>${+k.p || 0} %</small></th>${k.d.map(d => `<td>${esc(d)}</td>`).join("")}</tr>`).join("")}</tbody></table></details></div>`;
}
function ponNivel(cid, u, k, l) {
  const col = CU.cols.find(c => c.id === cid), rub = col && rubCol({...col, cat: catDe(col.cat)}); if (!rub) return;
  CU.rn ||= {}; let e = CU.rn[cid]; if (!e || e.r !== rub.id) e = CU.rn[cid] = {r: rub.id, s: {}};
  const s = e.s[u] ||= {}; if (s[k] === l) delete s[k]; else s[k] = l;
  if (!Object.keys(s).length) delete e.s[u]; if (!Object.keys(e.s).length) delete CU.rn[cid];
  const x = RB().nota(rub, e.s[u]), m = CU.notas[cid] ||= {}; if (x === null) delete m[u]; else m[u] = x; if (!Object.keys(m).length) delete CU.notas[cid];
  cambio();
  document.querySelectorAll(`[data-rk="${CSS.escape(u + "|" + k)}"] button`).forEach(b => b.setAttribute("aria-pressed", String(+b.dataset.l === s[k])));
  document.querySelectorAll(`[data-rn="${CSS.escape(u)}"]`).forEach(el => { el.textContent = x === null ? "—" : n1(x); });
  refrescaFila(u, cid);
}
/* vuelve a pintar la nota de una columna y las medias de un alumno en la tabla de notas */
function refrescaFila(u, cid) {
  const tr = document.querySelector(`.cq-notas tr[data-u="${CSS.escape(u)}"]`); if (!tr) return;
  const cols = columnas(), col = cols.find(k => k.id === cid), el = cid && tr.querySelector(`.cq-n[data-c="${CSS.escape(cid)}"]`);
  if (el && col) { const x = puesta(col, u), au = col.auto ? notaDeber(col.d, u) : null; el.value = x !== null ? n1(x) : ""; el.className = `cq-n ${color(x !== null ? x : au)}${col.auto && !tieneDeber(col.d, u) ? " cq-nolotiene" : ""}`; }
  const tmp = document.createElement("tbody"); tmp.innerHTML = `<tr>${filaMedias(u, cols)}</tr>`;
  tr.querySelectorAll("[data-m]").forEach(td => td.replaceWith(tmp.firstElementChild.children[0]));
}

/* ---------- pasar lista y puntos ---------- */
VISTA.lista = () => {
  const A = alumnos(), m = CU.asis[diaL] || {}, cuenta = {p: 0, f: 0, r: 0, j: 0};
  for (const u of A) cuenta[m[u.usuario] || "p"]++;
  const hoyP = CU.pts.filter(p => p.d === diaL);
  return `<div class="cq-bar"><label class="cq-dia">Día <input type="date" id="cqdia" value="${esc(diaL)}" max="${hoyS()}"></label>
      <button class="btn" type="button" data-cq="todos-presentes">✅ Todos presentes</button>
      <button class="btn" type="button" data-cq="deshacer"${hoyP.length ? "" : " disabled"}>↩️ Deshacer el último punto</button>
      <button class="btn" type="button" data-cq="habs">⭐ Cambiar las habilidades</button></div>
    <div id="cq-form">${formNotas === "habs" ? formHabs() : ""}</div>
    <p class="cq-resumen">${Object.entries(ASIS).map(([k, [ic, , pl]]) => `${ic} ${cuenta[k]} ${cuenta[k] === 1 ? ASIS1[k] : pl}`).join(" · ")}</p>
    <div class="cq-todos"><span>Para toda la clase (los presentes):</span>${CU.hab.map(h => `<button type="button" class="cq-hab ${h.v > 0 ? "bien" : "mal"}" data-cq="punto-todos" data-h="${esc(h.id)}" title="${esc(h.n)} a toda la clase">${h.ic}</button>`).join("")}</div>
    <ul class="cq-lista">${A.map(u => { const x = u.usuario, a = m[x] || "p", ps = hoyP.filter(p => p.u === x);
      return `<li class="cq-al asis-${a}" data-u="${esc(x)}"><b class="cq-aln">${esc(nom(x))}</b>
        <span class="cq-asis" role="group" aria-label="Asistencia">${Object.entries(ASIS).map(([k, [ic, n]]) => `<button type="button" data-cq="asis" data-a="${k}" aria-pressed="${a === k}" title="${ASIS1[k]}">${ic}<span>${n}</span></button>`).join("")}</span>
        <span class="cq-habs">${CU.hab.map(h => { const n = ps.filter(p => p.h === h.id).length; return `<button type="button" class="cq-hab ${h.v > 0 ? "bien" : "mal"}" data-cq="punto" data-h="${esc(h.id)}" title="${esc(h.n)}">${h.ic}${n ? `<i>${n}</i>` : ""}</button>`; }).join("")}</span>
        <span class="cq-net">${netoTxt(ps)}</span></li>`; }).join("")}</ul>
    <p class="cq-ayuda">${CU.hab.map(h => `${h.ic} ${esc(h.n)}`).join(" · ")}</p>`;
};
const netoTxt = ps => { const hv = Object.fromEntries(CU.hab.map(h => [h.id, h.v])), pos = ps.filter(p => hv[p.h] > 0).length, neg = ps.filter(p => hv[p.h] < 0).length; return pos || neg ? `<b class="bien">+${pos}</b> <b class="mal">−${neg}</b>` : ""; };
function formHabs(L = borrH || CU.hab) {
  return `<form class="cq-form" data-cqf="habs"><h3>⭐ Habilidades</h3><p class="cq-ayuda">Las verdes suman y las rojas restan. Pon un emoji y un nombre corto.</p>
    <div class="cq-cats">${L.map((h, i) => `<div class="cq-cat" data-i="${i}"><input name="ic" maxlength="4" value="${esc(h.ic)}" class="cq-ic" aria-label="Emoji"><input name="n" maxlength="30" value="${esc(h.n)}" aria-label="Nombre">
      <select name="v" aria-label="Suma o resta"><option value="1"${h.v > 0 ? " selected" : ""}>👍 Suma</option><option value="-1"${h.v < 0 ? " selected" : ""}>👎 Resta</option></select><button type="button" class="cq-mini" data-cq="hab-borrar" data-i="${i}" title="Borrar">🗑️</button></div>`).join("")}</div>
    <div class="cq-fbt"><button class="btn" type="button" data-cq="hab-nueva">➕ Otra habilidad</button> <button class="btn main" type="submit">💾 Guardar</button> <button class="btn" type="button" data-cq="form-cerrar">Cancelar</button></div></form>`;
}
const leerHabs = (f, L = borrH || CU.hab) => [...f.querySelectorAll(".cq-cat")].map(el => { const h = L[+el.dataset.i] || {id: "h" + id6()}; return {id: h.id, ic: el.querySelector("[name=ic]").value.trim().slice(0, 4) || "⭐", n: el.querySelector("[name=n]").value.trim().slice(0, 30) || "Sin nombre", v: +el.querySelector("[name=v]").value < 0 ? -1 : 1}; });
function ponAsis(dia, u, a) { const m = CU.asis[dia] ||= {}; if (a === "p") delete m[u]; else m[u] = a; if (!Object.keys(m).length) delete CU.asis[dia]; cambio(); }
function darPunto(u, h, dia = diaL) { CU.pts.push({u, h, d: dia, t: Date.now()}); cambio(); }

/* ---------- plano de clase ---------- */
VISTA.plano = () => {
  const {f, c, s} = CU.plano, porSitio = {}, A = alumnos(), dia = hoyS(), m = CU.asis[dia] || {};
  for (const [u, i] of Object.entries(s)) if (A.some(a => a.usuario === u)) porSitio[i] = u;
  const sueltos = A.filter(a => s[a.usuario] === undefined || porSitio[s[a.usuario]] !== a.usuario);
  const hoyP = CU.pts.filter(p => p.d === dia);
  return `<div class="cq-bar"><span class="seg cq-modo" role="group" aria-label="Qué hace un toque">${[["lista", "✅ Pasar lista"], ["puntos", "⭐ Dar puntos"], ["colocar", "🪑 Colocar"]].map(([k, n]) => `<button type="button" data-cq="modo" data-m="${k}" aria-pressed="${modoPlano === k}">${n}</button>`).join("")}</span>
      <label class="cq-dia">Filas <input type="number" id="cqf" min="1" max="10" value="${f}"></label><label class="cq-dia">Mesas por fila <input type="number" id="cqc" min="1" max="10" value="${c}"></label>
      ${modoPlano === "colocar" ? `<button class="btn" type="button" data-cq="plano-azar">🎲 Colocar al azar</button> <button class="btn" type="button" data-cq="plano-vaciar">🧹 Vaciar</button>` : ""}</div>
    <p class="cq-ayuda">${modoPlano === "lista" ? `Toca una mesa para cambiar: ✅ presente → ❌ falta → ⏰ retraso → 📄 justificada. Es la lista de hoy (${fES(dia)}).` : modoPlano === "puntos" ? "Toca una mesa y elige la habilidad." : elegido ? `Ahora toca la mesa de <b>${esc(nom(elegido))}</b>.` : "Toca un nombre de abajo (o una mesa ocupada) y luego la mesa donde se sienta."}</p>
    <div class="cq-pizarra">Pizarra</div>
    <div class="cq-plano" style="--c:${c}">${Array.from({length: f * c}, (_, i) => { const u = porSitio[i], a = u ? m[u] || "p" : "";
      return `<button type="button" class="cq-sitio${u ? " ocupado asis-" + a : ""}${u && u === elegido ? " elegido" : ""}" data-cq="sitio" data-i="${i}" aria-label="${u ? esc(nom(u)) : "Mesa vacía"}">${u ? `<b>${esc(nom(u))}</b><small>${ASIS[a][0]} ${netoTxt(hoyP.filter(p => p.u === u))}</small>` : "<small>·</small>"}</button>`; }).join("")}</div>
    ${popSitio >= 0 && porSitio[popSitio] && modoPlano === "puntos" ? `<div class="cq-pop" role="dialog" aria-label="Dar un punto"><b>${esc(nom(porSitio[popSitio]))}</b><span>${CU.hab.map(h => `<button type="button" class="cq-hab ${h.v > 0 ? "bien" : "mal"}" data-cq="punto-plano" data-u="${esc(porSitio[popSitio])}" data-h="${esc(h.id)}" title="${esc(h.n)}">${h.ic}<small>${esc(h.n)}</small></button>`).join("")}</span><button type="button" class="btn" data-cq="pop-cerrar">Cerrar</button></div>` : ""}
    ${sueltos.length ? `<h3 class="cq-h3">Sin mesa (${sueltos.length})</h3><p class="cq-sueltos">${sueltos.map(a => `<button type="button" class="cq-chip${a.usuario === elegido ? " elegido" : ""}" data-cq="suelto" data-u="${esc(a.usuario)}">${esc(nom(a.usuario))}</button>`).join("")}</p>` : ""}`;
};
function tocarSitio(i) {
  const {s} = CU.plano, A = new Set(alumnos().map(a => a.usuario)), u = Object.keys(s).find(k => s[k] === i && A.has(k));
  if (modoPlano === "lista") { if (!u) return; const orden = ["p", "f", "r", "j"], a = asisDe(hoyS(), u); ponAsis(hoyS(), u, orden[(orden.indexOf(a) + 1) % 4]); return pintar(); }
  if (modoPlano === "puntos") { popSitio = u ? i : -1; return pintar(); }
  if (elegido) { const antes = s[elegido]; if (u && u !== elegido) { if (antes !== undefined) s[u] = antes; else delete s[u]; } s[elegido] = i; elegido = ""; cambio(); }
  else if (u) elegido = u;
  pintar();
}

/* ---------- herramientas de clase ---------- */
let usadosAzar = new Set(), reloj = {fin: 0, resto: 300e3, va: false, tot: 300e3}, tReloj = 0, ruido = null;
VISTA.herramientas = () => `<div class="cq-herr">
  <section class="pf-box cq-tool" id="cq-azar"><h2>🎲 Alumno al azar</h2>
    <div class="cq-grande" id="cq-azar-n" aria-live="polite">¿Quién será?</div>
    <p><label class="cq-chk"><input type="checkbox" id="cq-az-pres" checked> Solo los presentes hoy</label> <label class="cq-chk"><input type="checkbox" id="cq-az-rep" checked> Sin repetir hasta que salgan todos</label></p>
    <p><button class="btn main" type="button" data-cq="azar">🎲 ¡Elegir!</button> <button class="btn" type="button" data-cq="pantalla" data-t="cq-azar">⛶ Pantalla completa</button></p></section>
  <section class="pf-box cq-tool" id="cq-grupos"><h2>👥 Hacer grupos</h2>
    <p class="cq-gform"><select id="cq-g-modo"><option value="tam">Grupos de</option><option value="num">Hacer</option></select> <input type="number" id="cq-g-n" min="2" max="15" value="4" aria-label="Número"> <span id="cq-g-txt">alumnos</span>
      <label class="cq-chk"><input type="checkbox" id="cq-g-pres" checked> Solo los presentes</label></p>
    <p><button class="btn main" type="button" data-cq="grupos">👥 Hacer grupos</button> <button class="btn" type="button" data-cq="pantalla" data-t="cq-grupos">⛶ Pantalla completa</button></p>
    <div id="cq-g-out" class="cq-gout"></div></section>
  <section class="pf-box cq-tool" id="cq-reloj"><h2>⏱️ Temporizador</h2>
    <div class="cq-grande cq-tiempo" id="cq-r-t">5:00</div><div class="pf-jb cq-rbar"><i id="cq-r-b"></i></div>
    <p class="cq-presets">${[1, 2, 3, 5, 10, 15].map(m => `<button class="btn" type="button" data-cq="reloj-pon" data-m="${m}">${m} min</button>`).join("")} <button class="btn" type="button" data-cq="reloj-mas">+1 min</button></p>
    <p><button class="btn main" type="button" data-cq="reloj-va" id="cq-r-va">▶️ Empezar</button> <button class="btn" type="button" data-cq="reloj-cero">↺ Reiniciar</button> <button class="btn" type="button" data-cq="pantalla" data-t="cq-reloj">⛶ Pantalla completa</button></p></section>
  <section class="pf-box cq-tool" id="cq-ruido"><h2>🔊 Medidor de ruido</h2>
    <div class="cq-grande" id="cq-ru-e">🤫</div><div class="cq-rubar"><i id="cq-ru-b"></i><span id="cq-ru-l" style="left:60%"></span></div>
    <p><label>Límite <input type="range" id="cq-ru-lim" min="10" max="95" value="60"></label> <span id="cq-ru-msg" class="cq-ayuda"></span></p>
    <p><button class="btn main" type="button" data-cq="ruido">🎤 Empezar a escuchar</button> <button class="btn" type="button" data-cq="pantalla" data-t="cq-ruido">⛶ Pantalla completa</button></p>
    <p class="cq-ayuda">Usa el micrófono del aparato. No se graba nada y el sonido no sale de aquí.</p></section>
</div>`;
function candidatos(pres) { const A = alumnos().map(a => a.usuario), m = CU.asis[hoyS()] || {}; return pres ? A.filter(u => !["f", "j"].includes(m[u])) : A; }
function azar() {
  const el = document.getElementById("cq-azar-n"); let lista = candidatos(document.getElementById("cq-az-pres").checked);
  if (!lista.length) { el.textContent = "No hay alumnos"; return; }
  const rep = document.getElementById("cq-az-rep").checked;
  if (rep) { let q = lista.filter(u => !usadosAzar.has(u)); if (!q.length) { usadosAzar = new Set(); q = lista; } lista = q; }
  const gana = lista[Math.floor(Math.random() * lista.length)]; if (rep) usadosAzar.add(gana);
  let n = 0; el.classList.add("girando");
  const t = setInterval(() => { el.textContent = nom(lista[Math.floor(Math.random() * lista.length)]); if (++n > 14) { clearInterval(t); el.textContent = "🎉 " + nom(gana); el.classList.remove("girando"); } }, 70);
}
function hacerGrupos() {
  const lista = mezcla(candidatos(document.getElementById("cq-g-pres").checked)), n = Math.max(2, +document.getElementById("cq-g-n").value || 2);
  const k = document.getElementById("cq-g-modo").value === "num" ? Math.min(n, lista.length) : Math.max(1, Math.round(lista.length / n));
  const gs = Array.from({length: k}, () => []); lista.forEach((u, i) => gs[i % k].push(u));
  document.getElementById("cq-g-out").innerHTML = lista.length ? gs.map((g, i) => `<div class="cq-grupo"><b>Grupo ${i + 1}</b>${g.map(u => `<span>${esc(nom(u))}</span>`).join("")}</div>`).join("") : `<p class="pf-vacio">No hay alumnos.</p>`;
}
const mmss = ms => { const s = Math.ceil(Math.max(0, ms) / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
function pintaReloj() {
  const t = document.getElementById("cq-r-t"); if (!t) return;
  const resto = reloj.va ? reloj.fin - Date.now() : reloj.resto;
  t.textContent = mmss(resto); t.classList.toggle("fin", resto <= 0);
  document.getElementById("cq-r-b").style.width = `${Math.max(0, 100 * resto / reloj.tot)}%`;
  document.getElementById("cq-r-va").textContent = reloj.va ? "⏸️ Pausa" : "▶️ Empezar";
}
function tic() {
  if (!reloj.va) return;
  if (reloj.fin - Date.now() <= 0) { reloj.va = false; reloj.resto = 0; clearInterval(tReloj); pita(); }
  pintaReloj();
}
function pita() { try { const ac = new (window.AudioContext || window.webkitAudioContext)(); [0, .35, .7].forEach(w => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 880; o.connect(g); g.connect(ac.destination); g.gain.setValueAtTime(.25, ac.currentTime + w); g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + w + .3); o.start(ac.currentTime + w); o.stop(ac.currentTime + w + .3); }); setTimeout(() => ac.close(), 1500); } catch (e) {} }
async function empiezaRuido(btn) {
  if (ruido) { paraRuido(); btn.textContent = "🎤 Empezar a escuchar"; return; }
  const msg = document.getElementById("cq-ru-msg");
  try {
    const st = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: false, noiseSuppression: false}});
    const ac = new (window.AudioContext || window.webkitAudioContext)(), an = ac.createAnalyser(); an.fftSize = 1024; ac.createMediaStreamSource(st).connect(an);
    const buf = new Float32Array(an.fftSize); let alto = 0, avisos = 0;
    ruido = {st, ac, raf: 0};
    const paso = () => {
      const e = document.getElementById("cq-ru-b"); if (!e || !ruido) return paraRuido();
      an.getFloatTimeDomainData(buf); let s = 0; for (const x of buf) s += x * x;
      const db = 20 * Math.log10(Math.sqrt(s / buf.length) || 1e-8), nivel = Math.max(0, Math.min(100, (db + 60) * 100 / 55));  /* −60 dB → 0, −5 dB → 100 */
      const lim = +document.getElementById("cq-ru-lim").value; document.getElementById("cq-ru-l").style.left = lim + "%";
      e.style.width = nivel + "%"; e.className = nivel > lim ? "mal" : nivel > lim * .75 ? "medio" : "";
      alto = nivel > lim ? alto + 1 : Math.max(0, alto - 2);
      if (alto === 40) { avisos++; msg.textContent = `¡Demasiado ruido! (${avisos} ${avisos === 1 ? "vez" : "veces"})`; }
      document.getElementById("cq-ru-e").textContent = nivel > lim ? "🙉" : nivel > lim * .75 ? "😬" : nivel > lim * .35 ? "🙂" : "🤫";
      ruido.raf = requestAnimationFrame(paso);
    };
    btn.textContent = "⏹️ Parar"; msg.textContent = ""; paso();
  } catch (e) { msg.textContent = "No se ha podido usar el micrófono. Dale permiso en el navegador."; }
}
function paraRuido() { if (!ruido) return; cancelAnimationFrame(ruido.raf); ruido.st.getTracks().forEach(t => t.stop()); ruido.ac.close().catch(() => {}); ruido = null; }

/* ---------- informes ---------- */
VISTA.informes = () => {
  const modo = `<div class="cq-bar"><span class="seg cq-modo" role="group" aria-label="Qué informe">${[["alumno", "👤 Informe de cada alumno"], ["clase", "📊 Informe de la clase"]].map(([k, n]) => `<button type="button" data-cq="inf-modo" data-m="${k}" aria-pressed="${infModo === k}">${n}</button>`).join("")}</span></div>`;
  if (infModo === "clase") return modo + vistaClase();
  const A = alumnos(); if (!infU || !A.some(a => a.usuario === infU)) infU = A[0]?.usuario || "";
  return `${modo}<div class="cq-bar"><label class="pf-sel">Alumno <select id="cq-inf-u">${A.map(a => `<option value="${esc(a.usuario)}"${a.usuario === infU ? " selected" : ""}>${esc(nom(a.usuario))}</option>`).join("")}</select></label>
      <label class="cq-dia">Desde <input type="date" id="cq-inf-de" value="${esc(infDe)}"></label><label class="cq-dia">Hasta <input type="date" id="cq-inf-a" value="${esc(infA)}"></label></div>
    <div class="cq-bar"><button class="btn main" type="button" data-cq="imprimir">🖨️ Imprimir o guardar en PDF</button> <button class="btn" type="button" data-cq="imprimir-todos">🖨️ Los de toda la clase (uno por hoja)</button></div>
    <div class="pf-box cq-inf-edit"><label>Nombre en los informes <input id="cq-inf-nom" maxlength="60" value="${esc((CU.nom || {})[infU] || "")}" placeholder="${esc(infU)}"></label>
      <label>Comentario para la familia <textarea id="cq-inf-obs" rows="3" maxlength="1500" placeholder="Lo que quieras contar: cómo va, en qué puede mejorar, qué le sale muy bien…">${esc((CU.obs || {})[infU] || "")}</textarea></label></div>
    <div class="cq-hoja" id="cq-hoja">${infU ? informe(infU) : ""}</div>`;
};
function informe(x) {
  const u = alumnos().find(a => a.usuario === x) || {}, cols = columnas().filter(c => enPeriodo(c.fecha, infDe, infA)), as = resumenAsis(x, infDe, infA), ps = puntosDe(x, infDe, infA);
  const fin = media(x, columnas(), infDe, infA), dbs = deberes().filter(d => enPeriodo(d.limite, infDe, infA)), mios = dbs.map(d => d.alumnos.find(a => a.usuario === x)).filter(Boolean);
  const hechos = mios.filter(a => a.hecho).length;
  const notasCat = CU.cats.map(c => ({c, m: mediaCat(c, x, columnas(), infDe, infA), cs: cols.filter(k => k.cat === c.id && valor(k, x) !== null)}));
  const obs = (CU.obs || {})[x];
  return `<article class="cq-inf">
    <header><p class="cq-inf-web">COMPRENDO · Informe para la familia</p><h2>${esc(nom(x))}</h2><p>${esc(D.grupos[G].nombre)} · del ${fES(infDe)} al ${fES(infA)}</p></header>
    <section><h3>📊 Notas</h3><table class="cq-inf-tb"><thead><tr><th>Categoría</th><th>Cuenta</th><th>Notas</th><th>Media</th></tr></thead><tbody>
      ${notasCat.filter(({c}) => +c.peso > 0).map(({c, m, cs}) => `<tr><td>${esc(c.n)}</td><td>${c.peso} %</td><td class="cq-inf-ns">${c.puntos ? `${ps.length} puntos de comportamiento` : cs.map(k => `${esc(k.n)}: <b>${n1(valor(k, x))}</b>`).join(" · ") || "—"}</td><td><b>${m === null ? "—" : n1(m)}</b></td></tr>`).join("")}
      </tbody><tfoot><tr><th colspan="3">Nota media</th><th class="${color(fin)}">${fin === null ? "—" : n1(fin)}</th></tr></tfoot></table></section>
    <div class="cq-inf-2">
    <section><h3>📚 Deberes de la web</h3><p>${mios.length ? `Ha hecho <b>${hechos} de ${mios.length}</b> deberes.` : "No ha tenido deberes en estas fechas."}</p></section>
    <section><h3>✅ Asistencia</h3><p>${as.f.length || as.r.length || as.j.length ? `${as.f.length} ${as.f.length === 1 ? "falta" : "faltas"} · ${as.r.length} ${as.r.length === 1 ? "retraso" : "retrasos"} · ${as.j.length} ${as.j.length === 1 ? "falta justificada" : "faltas justificadas"}` : "Ninguna falta ni retraso."}</p>
      ${as.f.length ? `<p class="cq-inf-peq">Faltas: ${as.f.map(fES).join(", ")}</p>` : ""}${as.r.length ? `<p class="cq-inf-peq">Retrasos: ${as.r.map(fES).join(", ")}</p>` : ""}</section>
    <section><h3>⭐ Comportamiento</h3>${ps.length ? `<ul class="cq-inf-habs">${CU.hab.map(h => ({h, n: ps.filter(p => p.h === h.id).length})).filter(y => y.n).sort((a, b) => b.h.v - a.h.v || b.n - a.n).map(({h, n}) => `<li class="${h.v > 0 ? "bien" : "mal"}">${h.ic} ${esc(h.n)}: <b>${n}</b></li>`).join("")}</ul>` : "<p>Sin puntos en estas fechas.</p>"}</section>
    <section><h3>📖 En la web</h3><p>${u.xp || 0} XP · ${u.terminadas || 0} lecturas terminadas · ${u.estrellas || 0} ⭐ · racha de ${u.racha || 0} días</p></section>
    </div>
    ${obs ? `<section><h3>💬 Comentario del profe</h3><p class="cq-inf-obs">${esc(obs).replace(/\n/g, "<br>")}</p></section>` : ""}
    <footer><span>Fecha: ${fES(hoyS())}</span><span>Firma del profe:</span><span>Firma de la familia:</span></footer>
  </article>`;
}
/* ---------- informe de la clase: reparto de las notas por franjas ----------
   CU.franjas = {f: [{n, de, a, no (true = no sale)}], que: "fin" | id de categoría}. Cada alumno va a la primera franja en
   la que cae su nota con un decimal (la que se ve en el cuaderno). Los % son sobre los alumnos con nota. */
const FR5 = () => [{n: "Insuficiente", de: 0, a: 4.99}, {n: "Suficiente", de: 5, a: 5.99}, {n: "Bien", de: 6, a: 6.99}, {n: "Notable", de: 7, a: 8.99}, {n: "Sobresaliente", de: 9, a: 10}];
const PRESETS = [["5 franjas", FR5], ["Aprobado / Suspenso", () => [{n: "Suspenso", de: 0, a: 4.99}, {n: "Aprobado", de: 5, a: 10}]],
  ["<5 / 5-7 / 7-10", () => [{n: "Menos de 5", de: 0, a: 4.99}, {n: "De 5 a 7", de: 5, a: 6.99}, {n: "De 7 a 10", de: 7, a: 10}]]];
const franjas = () => { const F = CU.franjas ||= {}; if (!Array.isArray(F.f) || !F.f.length) F.f = FR5(); if (F.que !== "fin" && !CU.cats.some(c => c.id === F.que)) F.que = "fin"; return F; };
const n2 = x => (Math.round(x * 100) / 100).toLocaleString("es-ES", {maximumFractionDigits: 2});
const pctTxt = (k, t) => t ? `${(Math.round(1000 * k / t) / 10).toLocaleString("es-ES")} %` : "—";
function datosClase() {
  const F = franjas(), cols = columnas(), cat = CU.cats.find(c => c.id === F.que);
  const vals = alumnos().map(a => ({u: a.usuario, x: cat ? mediaCat(cat, a.usuario, cols, infDe, infA) : media(a.usuario, cols, infDe, infA)}));
  const con = vals.filter(v => v.x !== null), sin = vals.filter(v => v.x === null), cuenta = F.f.map(() => 0);
  for (const v of con) { const r = Math.round(v.x * 10) / 10, i = F.f.findIndex(f => r >= f.de && r <= f.a); if (i >= 0) cuenta[i]++; }
  return {F, cat, con, sin, cuenta};
}
function grafico(vis, total) {
  if (!vis.length) return "";
  const W = 640, H = 250, arr = 30, abj = 52, lado = 10, alto = H - arr - abj, max = Math.max(1, ...vis.map(f => f.k)), bw = (W - 2 * lado) / vis.length, gap = Math.min(28, bw * .3);
  const barra = (x, y, w, h) => { if (h <= 0) return ""; const r = Math.min(4, h, w / 2); return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`; };
  const corta = (s, n) => s.length > n ? s.slice(0, n - 1) + "…" : s, cabe = Math.max(4, Math.floor(bw / 8));
  return `<svg class="cq-graf" viewBox="0 0 ${W} ${H}" role="img" aria-label="Gráfico de barras: alumnos en cada franja de notas">
    ${[.5, 1].map(t => `<line x1="${lado}" x2="${W - lado}" y1="${arr + alto * (1 - t)}" y2="${arr + alto * (1 - t)}" class="cq-g-rej"/>`).join("")}
    ${vis.map((f, i) => { const x = lado + i * bw + gap / 2, w = bw - gap, h = alto * f.k / max, y = arr + alto - h, cx = x + w / 2;
      return `<g><title>${esc(f.n)}: ${f.k} ${f.k === 1 ? "alumno" : "alumnos"} (${pctTxt(f.k, total)})</title><rect x="${x - gap / 2}" y="${arr}" width="${bw}" height="${alto + abj}" fill="transparent"/>
        <path d="${barra(x, y, w, h)}" class="cq-g-bar"/><text x="${cx}" y="${y - 8}" class="cq-g-num">${f.k}</text>
        <text x="${cx}" y="${H - abj + 20}" class="cq-g-et">${esc(corta(f.n, cabe))}</text><text x="${cx}" y="${H - abj + 38}" class="cq-g-pct">${pctTxt(f.k, total)}</text></g>`; }).join("")}
    <line x1="${lado}" x2="${W - lado}" y1="${arr + alto}" y2="${arr + alto}" class="cq-g-base"/></svg>`;
}
function informeClase() {
  const {F, cat, con, sin, cuenta} = datosClase(), vis = F.f.map((f, i) => ({...f, k: cuenta[i]})).filter(f => !f.no);
  const med = con.length ? con.reduce((s, v) => s + v.x, 0) / con.length : null, enVis = vis.reduce((s, f) => s + f.k, 0);
  const bajo = con.filter(v => Math.round(v.x * 10) / 10 < 5).sort((a, b) => a.x - b.x);
  return `<article class="cq-inf cq-infc">
    <header><p class="cq-inf-web">COMPRENDO · Informe de la clase</p><h2>${esc(D.grupos[G].nombre)}</h2><p>${cat ? `Media de «${esc(cat.n)}»` : "Nota final (media ponderada)"} · del ${fES(infDe)} al ${fES(infA)} · ${alumnos().length} alumnos</p></header>
    <section><h3>📊 Reparto de las notas</h3>
      ${con.length ? grafico(vis, con.length) : "<p>Ningún alumno tiene nota en estas fechas.</p>"}
      <table class="cq-inf-tb cq-infc-tb"><thead><tr><th>Franja</th><th>Notas</th><th>Alumnos</th><th>%</th></tr></thead><tbody>
        ${vis.map(f => `<tr><td>${esc(f.n)}</td><td>${n2(f.de)} – ${n2(f.a)}</td><td><b>${f.k}</b></td><td>${pctTxt(f.k, con.length)}</td></tr>`).join("") || `<tr><td colspan="4">No sale ninguna franja.</td></tr>`}
      </tbody><tfoot><tr><th colspan="2">Alumnos con nota</th><th>${con.length}</th><th>${con.length ? "100 %" : "—"}</th></tr></tfoot></table>
      ${con.length - enVis ? `<p class="cq-inf-peq">${con.length - enVis} ${con.length - enVis === 1 ? "alumno tiene una nota" : "alumnos tienen una nota"} en franjas que no salen o fuera de las franjas.</p>` : ""}
      ${sin.length ? `<p class="cq-inf-peq">Sin nota en estas fechas (${sin.length}): ${sin.map(v => esc(nom(v.u))).join(", ")}.</p>` : ""}</section>
    <div class="cq-inf-2">
      <section><h3>📈 Media de la clase</h3><p class="cq-infc-media ${color(med)}">${med === null ? "—" : n1(med)}</p></section>
      <section><h3>⚠️ Por debajo de 5 (${bajo.length})</h3>${bajo.length ? `<ul class="cq-infc-bajo">${bajo.map(v => `<li>${esc(nom(v.u))}: <b class="cq-sus">${n1(v.x)}</b></li>`).join("")}</ul>` : "<p>Ninguno.</p>"}</section>
    </div>
    <footer><span>Fecha: ${fES(hoyS())}</span><span>Firma del profe:</span></footer>
  </article>`;
}
const formFranjas = () => { const F = franjas(); return `<p class="cq-fbt cq-fr-pre"><span class="cq-ayuda">Empezar con:</span> ${PRESETS.map(([n], i) => `<button class="btn" type="button" data-cq="fr-pre" data-p="${i}">${esc(n)}</button>`).join("")}</p>
  <div class="cq-cats">${F.f.map((f, i) => `<div class="cq-cat cq-fr" data-i="${i}"><label class="cq-chk" title="Que salga en el informe"><input type="checkbox" name="ver"${f.no ? "" : " checked"}> Sale</label>
    <input name="n" maxlength="30" value="${esc(f.n)}" aria-label="Nombre de la franja ${i + 1}"><label class="cq-peso">de <input name="de" type="number" min="0" max="10" step="0.01" value="${f.de}" aria-label="Desde"></label><label class="cq-peso">a <input name="a" type="number" min="0" max="10" step="0.01" value="${f.a}" aria-label="Hasta"></label>
    <button type="button" class="cq-mini" data-cq="fr-borrar" data-i="${i}" title="Borrar la franja"${F.f.length > 1 ? "" : " disabled"}>🗑️</button></div>`).join("")}</div>
  <p class="cq-fbt"><button class="btn" type="button" data-cq="fr-nueva"${F.f.length >= 12 ? " disabled" : ""}>➕ Otra franja</button></p>`; };
function leerFranjas() {
  const num = v => { const x = +String(v).replace(",", "."); return isNaN(x) ? 0 : Math.max(0, Math.min(10, Math.round(x * 100) / 100)); };
  return [...document.querySelectorAll("#cq-fr .cq-fr")].map(el => { let de = num(el.querySelector("[name=de]").value), a = num(el.querySelector("[name=a]").value); if (de > a) [de, a] = [a, de];
    return {n: el.querySelector("[name=n]").value.trim().slice(0, 30) || "Sin nombre", de, a, ...(el.querySelector("[name=ver]").checked ? {} : {no: true})}; });
}
const pintaClase = (conFr) => { if (conFr) document.getElementById("cq-fr").innerHTML = formFranjas(); document.getElementById("cq-hoja").innerHTML = informeClase(); };
function vistaClase() {
  const F = franjas();
  return `<div class="cq-bar"><label class="pf-sel">Qué nota <select id="cq-ic-que"><option value="fin">Nota final (ponderada)</option>${CU.cats.map(c => `<option value="${esc(c.id)}"${F.que === c.id ? " selected" : ""}>Media de ${esc(c.n)}</option>`).join("")}</select></label>
      <label class="cq-dia">Desde <input type="date" id="cq-inf-de" value="${esc(infDe)}"></label><label class="cq-dia">Hasta <input type="date" id="cq-inf-a" value="${esc(infA)}"></label></div>
    <div class="cq-bar"><button class="btn main" type="button" data-cq="imprimir-clase">🖨️ Imprimir o guardar en PDF</button></div>
    <div class="pf-box cq-franjas"><h3>🎚️ Franjas de notas</h3><p class="cq-ayuda">Cambia los nombres y las notas de cada franja, añade o quita, y elige cuáles salen. Se guarda para la próxima vez.</p><div id="cq-fr">${formFranjas()}</div></div>
    <div class="cq-hoja" id="cq-hoja">${informeClase()}</div>`;
}
function imprimir(xs) { imprimirHTML(xs.map(informe).join("")); }
function imprimirHTML(html) {
  let caja = document.getElementById("cq-print"); if (!caja) { caja = document.createElement("div"); caja.id = "cq-print"; document.body.appendChild(caja); }
  caja.innerHTML = html;
  document.documentElement.classList.add("cq-imprimiendo");
  const fin = () => { document.documentElement.classList.remove("cq-imprimiendo"); caja.innerHTML = ""; removeEventListener("afterprint", fin); };
  addEventListener("afterprint", fin);
  setTimeout(() => { print(); setTimeout(() => { if (!matchMedia("print").matches) fin(); }, 500); }, 50);
}

/* ---------- eventos ---------- */
const dentro = e => e.target.closest?.(".cq");
document.addEventListener("click", e => {
  const b = e.target.closest("[data-cq]"); if (!b || !dentro(e)) return;
  const a = b.dataset.cq, li = b.closest("[data-u]"), u = li && li.dataset.u;
  switch (a) {
    case "crear-clase": return C().panel?.("clases");
    case "tarde-si": case "tarde-no": {
      const d = deberes().find(x => x.id === b.dataset.d), al = d && (d.alumnos || []).find(x => x.usuario === u); if (!al || typeof al.tarde !== "number") return;
      ((CU.tarde ||= {})[d.id] ||= {})[u] = {r: a === "tarde-si" ? "si" : "no", n: al.tarde}; cambio(); return pintar();
    }
    case "col-nueva": formNotas = "nueva"; return pintar();
    case "col-edit": formNotas = b.dataset.id; return pintar();
    case "auto-edit": { formNotas = ""; pintar(); document.getElementById("cq-form").innerHTML = formAuto(b.dataset.id.slice(2)); document.querySelector("#cq-form select")?.focus(); return; }
    case "cats": borrC = null; formNotas = formNotas === "cats" ? "" : "cats"; return pintar();
    case "habs": borrH = null; formNotas = formNotas === "habs" ? "" : "habs"; return pintar();
    case "form-cerrar": formNotas = ""; borrC = borrH = null; return pintar();
    case "col-borrar": if (!confirm("¿Borrar esta columna y todas sus notas?")) return; CU.cols = CU.cols.filter(c => c.id !== b.dataset.id); delete CU.notas[b.dataset.id]; if (CU.rn) delete CU.rn[b.dataset.id]; formNotas = ""; cambio(); return pintar();
    case "rub": borrC = leerCats(b.closest("form")); rubI = +b.dataset.i; formNotas = "rub"; return pintaForm();
    case "rub-usar": ponRub(b.dataset.r); formNotas = "cats"; return pintaForm();
    case "rub-quitar": ponRub(""); formNotas = "cats"; return pintaForm();
    case "rub-volver": formNotas = "cats"; rubEd = null; return pintaForm();
    case "rub-volver-lista": formNotas = "rub"; rubEd = null; return pintaForm();
    case "rub-nueva": { const R = RB(); rubEd = {id: null, r: {n: "", niv: R.NIV(), crit: [0, 1, 2].map(() => ({id: "x" + id6(), n: "", p: 0, d: ["", "", "", ""]}))}}; formNotas = "rubed"; return pintaForm(); }
    case "rub-editar": { const r = rubDe(b.dataset.r); if (!r) return; rubEd = {id: r.id, r: copiaRub(r)}; formNotas = "rubed"; return pintaForm(); }
    case "rub-borrar": if (!confirm("¿Borrar esta rúbrica?")) return; delete CU.rub[b.dataset.r]; cambio(); return pintaForm();
    case "rub-ia": formNotas = "rubia"; return pintaForm();
    case "crit-nuevo": case "crit-borrar": { const r = leerRubEd(b.closest("form")); if (a === "crit-nuevo") r.crit.push({id: "x" + id6(), n: "", p: 0, d: ["", "", "", ""]}); else r.crit.splice(+b.dataset.j, 1);
      rubEd = {...rubEd, r, avisos: null}; pintaForm(); if (a === "crit-nuevo") document.querySelector(".cq-crit:last-of-type [name=kn]")?.focus(); return; }
    case "ia-pedir": { iaQue = document.getElementById("cq-ia-que").value; const caja = document.getElementById("cq-ia-pide"); document.getElementById("cq-ia-prompt").value = RB().pedirIA(iaQue); caja.hidden = false; return; }
    case "ia-copiar": { const t = document.getElementById("cq-ia-prompt"), okc = () => { document.getElementById("cq-ia-ok").textContent = "✓ Copiado. Pégalo en la IA."; };
      return navigator.clipboard?.writeText(t.value).then(okc).catch(() => { t.select(); try { document.execCommand("copy"); okc(); } catch (er) {} }); }
    case "ia-leer": { const {rub, avisos} = RB().leer(document.getElementById("cq-ia-resp").value);
      if (!rub) { document.getElementById("cq-ia-mal").textContent = avisos.join(" "); return; }
      rubEd = {id: null, r: rub, avisos}; formNotas = "rubed"; return pintaForm(); }
    case "rub-llenar": formNotas = "llenar:" + b.dataset.id; rubAl = 0; pintar(); document.getElementById("cq-form")?.scrollIntoView({block: "start"}); return;
    case "rub-modo": rubModo = b.dataset.m === "uno" ? "uno" : "tabla"; store.set("lyaCqRubModo", rubModo); return pintaForm();
    case "rub-al": rubAl += +b.dataset.d; return pintaForm();
    case "rub-nivel": return ponNivel(b.dataset.col, b.dataset.u, b.dataset.k, +b.dataset.l);
    case "inf-modo": infModo = b.dataset.m === "clase" ? "clase" : "alumno"; return pintar();
    case "fr-pre": franjas().f = PRESETS[+b.dataset.p][1](); cambio(); return pintaClase(true);
    case "fr-nueva": case "fr-borrar": { const L = leerFranjas(); if (a === "fr-nueva") L.push({n: "Nueva", de: 0, a: 10}); else if (L.length > 1) L.splice(+b.dataset.i, 1); franjas().f = L; cambio(); return pintaClase(true); }
    case "imprimir-clase": return imprimirHTML(informeClase());
    case "auto-quitar": (CU.auto[b.dataset.id] ||= {}).fuera = true; formNotas = ""; cambio(); return pintar();
    case "auto-volver": if (CU.auto[b.dataset.id]) delete CU.auto[b.dataset.id].fuera; cambio(); return pintar();
    case "cat-nueva": case "cat-borrar": { const cs = leerCats(b.closest("form")); if (a === "cat-nueva") cs.push({id: "c" + id6(), n: "", peso: 0}); else cs.splice(+b.dataset.i, 1);
      borrC = cs; document.getElementById("cq-form").innerHTML = formCats(); if (a === "cat-nueva") document.querySelector(".cq-cat:last-of-type [name=n]")?.focus(); return; }
    case "hab-nueva": case "hab-borrar": { const hs = leerHabs(b.closest("form")); if (a === "hab-nueva") hs.push({id: "h" + id6(), ic: "⭐", n: "", v: 1}); else hs.splice(+b.dataset.i, 1);
      borrH = hs; document.getElementById("cq-form").innerHTML = formHabs(); if (a === "hab-nueva") document.querySelector(".cq-cat:last-of-type [name=n]")?.focus(); return; }
    case "excel": return excel();
    case "todos-presentes": delete CU.asis[diaL]; cambio(); return pintar();
    case "asis": ponAsis(diaL, u, b.dataset.a); return pintar();
    case "punto": darPunto(u, b.dataset.h); return pintar();
    case "punto-todos": { const m = CU.asis[diaL] || {}; for (const x of alumnos()) if (!["f", "j"].includes(m[x.usuario])) CU.pts.push({u: x.usuario, h: b.dataset.h, d: diaL, t: Date.now()}); cambio(); return pintar(); }
    case "deshacer": { for (let i = CU.pts.length - 1; i >= 0; i--) if (CU.pts[i].d === diaL) { CU.pts.splice(i, 1); break; } cambio(); return pintar(); }
    case "modo": modoPlano = b.dataset.m; elegido = ""; popSitio = -1; return pintar();
    case "sitio": return tocarSitio(+b.dataset.i);
    case "suelto": elegido = elegido === b.dataset.u ? "" : b.dataset.u; return pintar();
    case "punto-plano": darPunto(b.dataset.u, b.dataset.h, hoyS()); popSitio = -1; return pintar();
    case "pop-cerrar": popSitio = -1; return pintar();
    case "plano-azar": { const {f, c} = CU.plano, sitios = mezcla([...Array(f * c).keys()]); CU.plano.s = {}; mezcla(alumnos()).forEach((x, i) => { if (i < sitios.length) CU.plano.s[x.usuario] = sitios[i]; }); cambio(); return pintar(); }
    case "plano-vaciar": if (!confirm("¿Quitar a todos de sus mesas?")) return; CU.plano.s = {}; elegido = ""; cambio(); return pintar();
    case "azar": return azar();
    case "grupos": return hacerGrupos();
    case "pantalla": { const el = document.getElementById(b.dataset.t); if (document.fullscreenElement) document.exitFullscreen?.(); else el?.requestFullscreen?.().catch(() => {}); return; }
    case "reloj-pon": reloj = {va: false, resto: +b.dataset.m * 60e3, tot: +b.dataset.m * 60e3, fin: 0}; clearInterval(tReloj); return pintaReloj();
    case "reloj-mas": if (reloj.va) reloj.fin += 60e3; else reloj.resto += 60e3; reloj.tot += 60e3; return pintaReloj();
    case "reloj-va": if (reloj.va) { reloj.resto = reloj.fin - Date.now(); reloj.va = false; clearInterval(tReloj); } else if (reloj.resto > 0) { reloj.fin = Date.now() + reloj.resto; reloj.va = true; clearInterval(tReloj); tReloj = setInterval(tic, 250); } return pintaReloj();
    case "reloj-cero": clearInterval(tReloj); reloj = {va: false, resto: reloj.tot, tot: reloj.tot, fin: 0}; return pintaReloj();
    case "ruido": return empiezaRuido(b);
    case "imprimir": return imprimir([infU]);
    case "imprimir-todos": return imprimir(alumnos().map(x => x.usuario));
  }
});
document.addEventListener("submit", e => {
  const f = e.target.closest?.("[data-cqf]"); if (!f || !dentro(e)) return;
  e.preventDefault();
  const k = f.dataset.cqf;
  if (k === "rub") return guardaRubEd(f);
  if (k === "col") {
    const n = f.n.value.trim().slice(0, 40); if (!n) return;
    const c = {n, cat: f.cat.value, fecha: /^\d{4}-\d{2}-\d{2}$/.test(f.fecha.value) ? f.fecha.value : ""};
    if (f.dataset.id === "nueva") { const id = "c" + id6(); CU.cols.push({id, ...c}); if (rubIdCat(c.cat)) { formNotas = "llenar:" + id; rubAl = 0; cambio(); return pintar(); } }
    else Object.assign(CU.cols.find(x => x.id === f.dataset.id) || {}, c);
  } else if (k === "auto") (CU.auto[f.dataset.id] ||= {}).cat = f.cat.value;
  else if (k === "cats") { const cs = leerCats(f); if (!cs.length) return alert("Tiene que haber al menos una categoría."); CU.cats = cs; }
  else if (k === "habs") { const hs = leerHabs(f); if (!hs.length) return alert("Tiene que haber al menos una habilidad."); CU.hab = hs; }
  borrC = borrH = null; formNotas = ""; cambio(); pintar();
});
document.addEventListener("change", e => {
  const el = e.target; if (!dentro(e)) return;
  if (el.id === "cqcl") { store.set("lyaProfeClase", el.value); (async () => { G = el.value; if (await abrir(G)) pintar(); })(); return; }
  if (el.dataset.cqk === "sinHacer0") { CU.sinHacer0 = el.checked; cambio(); return pintar(); }
  if (el.id === "cqdia") { diaL = el.value || hoyS(); return pintar(); }
  if (el.id === "cqf" || el.id === "cqc") { const v = Math.max(1, Math.min(10, +el.value || 1)); CU.plano[el.id === "cqf" ? "f" : "c"] = v; const max = CU.plano.f * CU.plano.c; for (const k in CU.plano.s) if (CU.plano.s[k] >= max) delete CU.plano.s[k]; cambio(); return pintar(); }
  if (el.id === "cq-g-modo") { document.getElementById("cq-g-txt").textContent = el.value === "num" ? "grupos" : "alumnos"; return; }
  if (el.id === "cq-inf-u") { infU = el.value; return pintar(); }
  if (el.id === "cq-inf-de" || el.id === "cq-inf-a") { if (el.id === "cq-inf-de") infDe = el.value; else infA = el.value; document.getElementById("cq-hoja").innerHTML = infModo === "clase" ? informeClase() : informe(infU); return; }
  if (el.id === "cq-ic-que") { franjas().que = el.value; cambio(); return pintaClase(); }
  if (el.closest(".cq-fr")) { franjas().f = leerFranjas(); cambio(); return pintaClase(); }
  if (el.id === "cq-rub-al") { rubAl = +el.value || 0; return pintaForm(); }
  if (el.classList.contains("cq-n")) {
    const x = leerN(el.value), tr = el.closest("tr"), u = tr.dataset.u, c = el.dataset.c;
    if (Number.isNaN(x)) { el.value = ""; el.classList.add("cq-malo"); setTimeout(() => el.classList.remove("cq-malo"), 1200); return; }
    const m = CU.notas[c] ||= {}; if (x === null) delete m[u]; else m[u] = x; if (!Object.keys(m).length) delete CU.notas[c];
    const e = (CU.rn || {})[c]; if (e && e.s[u]) { delete e.s[u]; if (!Object.keys(e.s).length) delete CU.rn[c]; }  /* escrita a mano: ya no sale de la rúbrica */
    refrescaFila(u, c);
    cambio();
  }
});
document.addEventListener("input", e => {
  const el = e.target; if (!dentro(e)) return;
  if (el.id === "cq-inf-nom") { const v = el.value.trim().slice(0, 60); CU.nom ||= {}; if (v) CU.nom[infU] = v; else delete CU.nom[infU]; cambio(); document.getElementById("cq-hoja").innerHTML = informe(infU); const o = document.querySelector(`#cq-inf-u option[value="${CSS.escape(infU)}"]`); if (o) o.textContent = nom(infU); }
  if (el.id === "cq-inf-obs") { const v = el.value.slice(0, 1500); CU.obs ||= {}; if (v.trim()) CU.obs[infU] = v; else delete CU.obs[infU]; cambio(); document.getElementById("cq-hoja").innerHTML = informe(infU); }
});
/* con Intro en una nota se baja a la del alumno siguiente (como en una hoja de cálculo) */
document.addEventListener("keydown", e => {
  const el = e.target; if (e.key !== "Enter" || !el.classList?.contains("cq-n")) return;
  e.preventDefault(); const tr = el.closest("tr"), i = [...tr.querySelectorAll(".cq-n")].indexOf(el), sig = (e.shiftKey ? tr.previousElementSibling : tr.nextElementSibling)?.querySelectorAll(".cq-n")[i];
  el.blur(); (sig || el).focus(); sig?.select?.();
});
addEventListener("hashchange", () => { if (!/^#profe-cuaderno/.test(location.hash)) { paraRuido(); if (pendiente) guardar(); formNotas = ""; } });

const isCuaderno = h => /^profe-cuaderno(-[a-z]+)?$/.test(h);
/* Portada del profe (profe/profe.js): un aviso con cuántas notas nuevas de fuera de plazo faltan por decidir, con enlace al cuaderno.
   Solo pide el cuaderno de las clases que tienen alguna (casi nunca). En el idioma de la portada (es, en, ca). */
const TXT_TARDE = {es: ["⏰ 1 nota nueva hecha fuera de plazo", "⏰ {0} notas nuevas hechas fuera de plazo", "Ver en el cuaderno"],
  en: ["⏰ 1 new grade done after the deadline", "⏰ {0} new grades done after the deadline", "See in the gradebook"],
  ca: ["⏰ 1 nota nova feta fora de termini", "⏰ {0} notes noves fetes fora de termini", "Veure-ho al quadern"]};
async function avisoTarde(el, Dp, g) {
  if (!el || !Dp) return;
  const gs = (g ? [g] : Object.keys(Dp.grupos || {})).filter(x => (Dp.deberes || []).some(d => (d.alumnos || []).some(a => typeof a.tarde === "number" && Dp.usuarios.some(u => u.usuario === a.usuario && u.grupo === x))));
  let n = 0, primera = "";
  for (const x of gs.slice(0, 10)) {
    const r = x === cargadoDe && CU ? {ok: true, j: {cuaderno: CU}} : await C().api("admin?t=cuaderno&g=" + encodeURIComponent(x)).catch(() => ({ok: false}));
    if (!r.ok) continue;
    const cu = {...NUEVO(), ...(r.j.cuaderno || {})}, mios = new Set(Dp.usuarios.filter(u => u.rol !== "profe" && u.grupo === x).map(u => u.usuario));
    for (const d of Dp.deberes) { if ((cu.auto[d.id] || {}).fuera || !(d.grupo === x || (!d.grupo && d.alumnos.some(a => mios.has(a.usuario))))) continue;
      for (const a of d.alumnos) { const y = ((cu.tarde || {})[d.id] || {})[a.usuario];
        if (mios.has(a.usuario) && a.hecho && typeof a.tarde === "number" && (!y || a.tarde > (+y.n || 0) + 0.01)) { n++; primera ||= x; } } }
  }
  if (!n || !el.isConnected) return;
  let l = "es"; try { const v = window.LYA && window.LYA.S && window.LYA.S.learn; if (v === "en" || v === "ca") l = v; } catch (e) {}
  const T = TXT_TARDE[l];
  el.innerHTML = `<div class="pf-aviso cq-tarde-portada"><b>${esc(n === 1 ? T[0] : T[1].replace("{0}", n))}</b> <a class="btn main" href="#profe-cuaderno" data-cq-clase="${esc(primera)}">${esc(T[2])}</a></div>`;
}
document.addEventListener("click", e => { const a = e.target.closest?.("[data-cq-clase]"); if (a && a.dataset.cqClase) store.set("lyaProfeClase", a.dataset.cqClase); });
window.LYACuaderno = {render, isCuaderno, avisoTarde, _calc: {media, mediaCat, notaDeber, leerN, datosClase}};
})();
