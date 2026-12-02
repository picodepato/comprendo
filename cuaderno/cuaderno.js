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
let rubModoAntes = null, rubI = -1, rubVuelta = "cat", borrCol = null, rubEd = null, rubModo = store.get("lyaCqRubModo") === "uno" ? "uno" : "tabla", rubAl = 0, iaQue = "", infModo = "alumno";
let diaL = hoyS(), modoPlano = "lista", elegido = "", popSitio = "", formNotas = "", infU = "", infDe = inicioCurso(), infA = hoyS();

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
/* col.rub: la rúbrica elegida al crear la columna ("" = con número). Las columnas antiguas usan la de su categoría. */
const rubCol = col => !col || col.auto ? null : col.rub !== undefined ? rubDe(col.rub) : rubDe(rubIdCat(catDe(col.cat)));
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
  else if (r.code === 409) { CU = {...NUEVO(), ...r.j.cuaderno}; migrarPlano(CU); V = r.j.cuaderno.v || 0; marca("⚠️ Se había cambiado en otro aparato: ya tienes la versión nueva."); pintar(); return; }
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
  CU = {...NUEVO(), ...c}; migrarPlano(CU); V = c.v || 0; cargadoDe = g; estado = c.t ? "✓ Guardado" : ""; infU = ""; elegido = ""; usadosAzar = new Set();
  selArr = ""; tipK = ""; autoMsg = null; plN = 0; PF = {g: "", p: {}};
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
  appEl.innerHTML = `<section class="wrap pf cq${tab === "plano" ? " cq-ancho" : ""}">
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
      <button class="btn" type="button" data-cq="rubs">📐 Rúbricas</button>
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
          const al = c.auto ? (c.d.alumnos || []).find(y => y.usuario === u.usuario) : null, tp = c.auto && tardePend(c.d, al), rc = rubCol(c);
          return `<td${tp ? ' class="cq-tiene-tarde"' : ""}>${tp ? `<span class="cq-tardeb" title="${esc(`Nota nueva fuera de plazo: ${n1(al.tarde)}`)}">⏰</span>` : ""}<input class="cq-n ${color(x !== null ? x : au)}${no ? " cq-nolotiene" : ""}${rc ? " cq-conrub" : ""}" inputmode="decimal" autocomplete="off" aria-label="${esc(c.n)} de ${esc(nom(u.usuario))}" data-c="${esc(c.id)}" value="${x !== null ? n1(x) : ""}" placeholder="${au !== null ? n1(au) : rc ? "📐" : "—"}"${no ? ' title="No tenía este deber: no cuenta"' : ""}${rc ? ` readonly data-cq="rub-uno" data-id="${esc(c.id)}" title="${esc(`Toca para completar la rúbrica «${rc.n}»`)}"` : ""}></td>`; }).join("")}
        ${filaMedias(u.usuario, cols)}</tr>`).join("")}</tbody></table></div>
    ${!cols.length ? `<p class="pf-vacio">Todavía no hay columnas. Manda deberes desde la web o pulsa «➕ Nueva columna» (un examen, un trabajo, el cuaderno…).</p>` : ""}
    ${quitadas.length ? `<details class="cq-quit"><summary>Deberes que has quitado del cuaderno (${quitadas.length})</summary><ul>${quitadas.map(c => `<li>${esc(c.n)} <button type="button" class="btn" data-cq="auto-volver" data-id="${esc(c.d.id)}">Volver a ponerlo</button></li>`).join("")}</ul></details>` : ""}`;
};
const formDeNotas = () => formNotas === "cats" ? formCats() : formNotas === "rubs" ? formRubs() : formNotas === "rub" ? formRub() : formNotas === "rubed" ? formRubEd() : formNotas === "rubia" ? formRubIA()
  : formNotas.startsWith("llenar:") ? formLlenar(formNotas.slice(7)) : formNotas ? formCol(formNotas) : "";
const filaMedias = (u, cols) => CU.cats.map(c => { const m = mediaCat(c, u, cols); return `<td class="cq-med ${color(m)}" data-m="${esc(c.id)}">${m === null ? "—" : n1(m)}</td>`; }).join("")
  + (m => `<td class="cq-med cq-fin ${color(m)}" data-m="fin">${m === null ? "—" : n1(m)}</td>`)(media(u, cols));
function formCol(idc) {
  const nueva = idc === "nueva", base = nueva ? {n: "", cat: (CU.cats.find(x => x.id === "examenes") || CU.cats.find(x => !x.puntos) || {}).id, fecha: hoyS()} : CU.cols.find(x => x.id === idc) || {};
  const c = borrCol && borrCol.idc === idc ? borrCol : {...base, rub: base.rub !== undefined ? base.rub : rubIdCat(catDe(base.cat))};
  const conRub = c.tipo ? c.tipo === "rub" : !!c.rub;
  return `<form class="cq-form" data-cqf="col" data-id="${esc(idc)}"><h3>${nueva ? "➕ Nueva columna" : "✏️ Cambiar la columna"}</h3>
    <label>Nombre <input name="n" required maxlength="40" value="${esc(c.n)}" placeholder="Examen tema 3"></label>
    <label>Categoría <select name="cat">${CU.cats.filter(x => !x.puntos).map(x => `<option value="${esc(x.id)}"${x.id === c.cat ? " selected" : ""}>${esc(x.n)}</option>`).join("")}</select></label>
    <label>Fecha <input type="date" name="fecha" value="${esc(c.fecha || "")}"></label>
    <fieldset class="cq-tipo"><legend>¿Cómo se pone la nota?</legend>
      <label><input type="radio" name="tipo" value="num"${conRub ? "" : " checked"}> 🔢 Con un número (de 0 a 10)</label>
      <label><input type="radio" name="tipo" value="rub"${conRub ? " checked" : ""}> 📐 Completando una rúbrica</label></fieldset>
    <div class="cq-rubsel"${conRub ? "" : " hidden"}>
      ${RB() ? `<label>Rúbrica <select name="rub">${opcionesRub(c.rub)}</select></label>
      <div class="cq-fbt"><button class="btn" type="button" data-cq="col-rub-ver">👀 Ver y cambiar la rúbrica</button> <button class="btn" type="button" data-cq="col-rub-nueva">➕ Crear una rúbrica nueva</button> <button class="btn" type="button" data-cq="col-rub-ia">🤖 Crear con IA</button></div>
      <p class="cq-ayuda">📐 La nota de cada alumno en esta columna se pone completando la rúbrica: tocas el nivel de cada criterio (en una tabla o alumno por alumno) y la nota sale sola.</p>` : `<p class="cq-ayuda">Cargando las rúbricas…</p>`}</div>
    <div class="cq-fbt"><button class="btn main" type="submit">💾 Guardar</button> <button class="btn" type="button" data-cq="form-cerrar">Cancelar</button>${nueva ? "" : ` <button class="btn cq-borrar" type="button" data-cq="col-borrar" data-id="${esc(idc)}">🗑️ Borrar la columna y sus notas</button>`}</div></form>`;
}
/* la lista de rúbricas para elegir: las del profe y las hechas, por tipo de actividad */
function opcionesRub(sel) {
  const R = RB(); if (!R) return "";
  const T = R.TIPOS || [], mias = Object.keys(CU.rub || {}).map(rubDe).filter(Boolean), sinT = R.LISTAS.filter(r => !T.some(t => t.id === r.t));
  const op = r => `<option value="${esc(r.id)}"${r.id === sel ? " selected" : ""}>${esc(r.n)}</option>`;
  return `<option value="">— Elige una rúbrica —</option>${mias.length ? `<optgroup label="Tus rúbricas">${mias.map(op).join("")}</optgroup>` : ""}
    ${T.map(t => { const L = R.LISTAS.filter(r => r.t === t.id); return L.length ? `<optgroup label="${esc(`${t.e || ""} ${t.n}`.trim())}">${L.map(op).join("")}</optgroup>` : ""; }).join("")}
    ${sinT.length ? `<optgroup label="Otras">${sinT.map(op).join("")}</optgroup>` : ""}`;
}
/* lo escrito en el formulario de la columna, para volver a él después de crear o cambiar una rúbrica */
const leeColForm = f => ({idc: f.dataset.id, n: f.n.value, cat: f.cat.value, fecha: f.fecha.value, tipo: (f.querySelector("[name=tipo]:checked") || {}).value || "num", rub: f.rub ? f.rub.value : ""});
/* 📐 Rúbricas: todas, por tipo de actividad; se ven, se cambian, se crean y se crean con IA */
function formRubs() {
  const R = RB();
  if (!R) return `<div class="cq-form"><p>Cargando las rúbricas…</p></div>`;
  const T = R.TIPOS || [], mias = Object.keys(CU.rub || {}).map(rubDe).filter(Boolean), usos = id => CU.cols.filter(c => c.rub === id).length;
  const li = (r, mia) => `<li class="cq-rub-op"><b>${esc(r.n)}</b><small>${r.crit.map(k => `${esc(k.n)} (${+k.p || 0} %)`).join(" · ")}</small>
    <span class="cq-fbt"><button class="btn" type="button" data-cq="rub-editar" data-r="${esc(r.id)}">👀 Ver y cambiar</button>${usos(r.id) ? ` <span class="cq-usa">✓ En ${usos(r.id)} columna${usos(r.id) > 1 ? "s" : ""}</span>` : ""}${mia && !rubEnUso(r.id) ? ` <button class="cq-mini" type="button" data-cq="rub-borrar" data-r="${esc(r.id)}" title="Borrar esta rúbrica">🗑️</button>` : ""}</span></li>`;
  return `<div class="cq-form cq-rub cq-rubs"><h3>📐 Rúbricas</h3>
    <p class="cq-ayuda">Al crear una columna eliges «📐 Completando una rúbrica» y cuál: la nota de cada alumno se pone completando la rúbrica. Aquí puedes ver las rúbricas hechas, cambiarlas (se guarda una copia tuya) o crear las tuyas.</p>
    <div class="cq-fbt"><button class="btn main" type="button" data-cq="rub-nueva">➕ Crear una rúbrica</button> <button class="btn" type="button" data-cq="rub-ia">🤖 Crear con IA</button> <button class="btn" type="button" data-cq="form-cerrar">Cerrar</button></div>
    ${mias.length ? `<h4>Tus rúbricas</h4><ul class="cq-rub-ops">${mias.map(r => li(r, true)).join("")}</ul>` : ""}
    ${T.map(t => { const L = R.LISTAS.filter(r => r.t === t.id); return L.length ? `<details class="cq-rubt"><summary>${esc(t.e || "")} ${esc(t.n)} <small>(${L.length})</small></summary><ul class="cq-rub-ops">${L.map(r => li(r)).join("")}</ul></details>` : ""; }).join("")}
    ${(l => l.length ? `<details class="cq-rubt"><summary>Otras (${l.length})</summary><ul class="cq-rub-ops">${l.map(r => li(r)).join("")}</ul></details>` : "")(R.LISTAS.filter(r => !T.some(t => t.id === r.t)))}</div>`;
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
const rubEnUso = id => [...CU.cats, ...(borrC || []), ...CU.cols, ...(borrCol ? [borrCol] : [])].some(c => c.rub === id);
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
  if (migra && antes && id && antes !== id) for (const col of CU.cols) if (catDe(col.cat) === c.id) { if (CU.rn?.[col.id]?.r === antes) CU.rn[col.id].r = id; if (col.rub === antes) col.rub = id; }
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
    <div class="cq-fbt"><button class="btn" type="button" data-cq="crit-nuevo"${r.crit.length >= 10 ? " disabled" : ""}>➕ Otro criterio</button> <button class="btn main" type="submit">💾 ${rubVuelta === "lib" ? "Guardar" : "Guardar y usarla"}</button> <button class="btn" type="button" data-cq="rub-volver-lista">Cancelar</button></div></form>`;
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
  rubEd = null;
  if (rubVuelta === "col" && borrCol) { borrCol.tipo = "rub"; if (borrCol.rub && borrCol.rub !== id) for (const col of CU.cols) if (col.id === borrCol.idc && CU.rn?.[col.id]?.r === borrCol.rub) CU.rn[col.id].r = id; borrCol.rub = id; recalcula(id); cambio(); formNotas = borrCol.idc; return pintar(); }
  if (rubVuelta === "lib") { recalcula(id); cambio(); formNotas = "rubs"; return pintar(); }
  ponRub(id, true); formNotas = "cats"; pintar();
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

/* ---------- plano de clase ----------
   CU.plano = {v: 2, act: id de la distribución que se ve, L: [distribución], normas: [norma], roles: {alumno: [rol]}}
   - distribución = {id, n (nombre: Normal, Examen…), tipo, t (lado de un sitio, en % del ancho del aula),
       m: [mesa {id, x, y (su centro, en % del ancho y del alto del aula), k (sitios), f: "fila" | "grupo", r: 0 | 90}],
       e: [fijo {id, t: "pizarra" | "mesa" | "puerta" | "ventana", x, y, w, h (w y h en % del ancho), r: 0 | 90}],
       s: {alumno: "<mesa>:<sitio>"}}. Las normas y los roles son de la clase (valen para todas las distribuciones).
   - norma = {id, t: "no" | "junto" | "fila1" | "fila2", a, b}: si no se cumple, el sitio sale en ROJO.
   - roles: ayudante, ayuda (necesita ayuda), distrae (se distrae fácilmente), ver (necesita ver bien la pizarra).
   - Recomendaciones (AMARILLO): de las dificultades de cada alumno (perfil:<alumno>.dif, GET /api/perfiles?grupo=…, con
     LYADificultades.plano) y de sus roles.
   El aula mide 100 × 75 unidades (4:3) y las cuentas se hacen en esas unidades. «Fila» = cercanía a la pizarra: los sitios se
   ordenan por su distancia a la línea de la pizarra y se cortan en filas donde hay un salto. «Juntos» = en la misma mesa o
   grupo, o en sitios pegados (centros a menos de 1,3 sitios). «Al lado de la puerta / la ventana» = a menos de 1,2 sitios + 2.
   «🪄 Sentar automáticamente»: voraz (primero los que tienen más normas) y después recocido simulado con cambios de sitio;
   una norma rota cuesta 1000, una recomendación 10 y cada fila 0,01 (para llenar primero las de delante).
   Datos antiguos {f, c, s: {alumno: índice}} → una distribución «Normal» de f × c mesas individuales (migrarPlano). */
const AR = .75;
const PL_TIPOS = [["individual", "Individual", 1, "fila"], ["parejas", "Parejas", 2, "fila"], ["trios", "Tríos", 3, "fila"], ["g4", "Grupos de 4", 4, "grupo"],
  ["g5", "Grupos de 5", 5, "grupo"], ["g6", "Grupos de 6", 6, "grupo"], ["u", "En U", 1, "fila"], ["circulo", "En círculo", 1, "fila"]];
const ROLES = [["ayudante", "🤝", "Ayudante"], ["ayuda", "🆘", "Necesita ayuda"], ["distrae", "🦋", "Se distrae fácilmente"], ["ver", "👓", "Necesita ver bien la pizarra"]];
const ELS = {pizarra: ["🟩", "Pizarra"], mesa: ["🧑‍🏫", "Mesa del profe"], puerta: ["🚪", "Puerta"], ventana: ["🪟", "Ventana"]};
const NORMAS = [["no", "🚫 No sentar juntos"], ["junto", "🤝 Sentar juntos"], ["fila1", "1️⃣ En la primera fila"], ["fila2", "2️⃣ En las dos primeras filas"]];
const MAXDIST = 8, MAXSITIOS = 60;
const r1 = x => Math.round(x * 10) / 10, r2 = x => Math.round(x * 100) / 100, entre = (x, a, b) => Math.max(a, Math.min(b, x));
const ZONA = {x0: 4, x1: 96, y0: 13, y1: 73};
const DF = () => window.LYADificultades;
const elementosBase = () => [{id: "e1", t: "pizarra", x: 50, y: 3.4, w: 40, h: 3, r: 0}, {id: "e2", t: "mesa", x: 83, y: 10.7, w: 14, h: 6, r: 0},
  {id: "e3", t: "puerta", x: 98.4, y: 88, w: 12, h: 3, r: 90}, {id: "e4", t: "ventana", x: 1.6, y: 40, w: 16, h: 3, r: 90}, {id: "e5", t: "ventana", x: 1.6, y: 70, w: 16, h: 3, r: 90}];
/* una mesa es una rejilla de sitios: «fila» = k sitios en línea; «grupo» = 2 filas alrededor de una mesa. Girada 90°, la rejilla se traspone */
const forma = m => { const c0 = m.f === "grupo" && m.k > 1 ? Math.ceil(m.k / 2) : m.k, f0 = m.f === "grupo" && m.k > 1 ? 2 : 1; return m.r ? {gc: f0, gr: c0, c0, f0} : {gc: c0, gr: f0, c0, f0}; };
const tamMesa = (m, t) => { const {gc, gr} = forma(m); return {W: gc * t, H: gr * t * .8}; };
const tamEl = e => e.r ? {W: e.h, H: e.w} : {W: e.w, H: e.h};

/* ---- generar las mesas ---- */
function rejilla(n, k, f, nc) {
  const {gc, gr} = forma({k, f, r: 0}), dh = gr * .8, gx = k === 1 ? .2 : f === "grupo" ? 1.1 : .7, gy = f === "grupo" ? 1.1 : .6;
  const W = ZONA.x1 - ZONA.x0, H = ZONA.y1 - ZONA.y0;
  const tam = c => { const nr = Math.ceil(n / c); return Math.min(W / (c * gc + (c - 1) * gx), H / (nr * dh + (nr - 1) * gy), 12); };
  let c = nc || 1; if (!nc) for (let i = 2; i <= n; i++) if (tam(i) > tam(c) + 1e-9) c = i;
  const t = Math.floor(tam(c) * 10) / 10, m = [];
  for (let i = 0; i < n; i++) {
    const fi = Math.floor(i / c), en = Math.min(c, n - fi * c), ci = i % c, ancho = (en * gc + (en - 1) * gx) * t;
    m.push({id: "m" + (i + 1), x: r1(50 - ancho / 2 + (ci * (gc + gx) + gc / 2) * t), y: r1((ZONA.y0 + (fi * (dh + gy) + dh / 2) * t) / AR), k, f, r: 0});
  }
  return {t, m};
}
function enU(n) {
  if (n < 4) return rejilla(n, 1, "fila");
  let a = Math.max(1, Math.round(n * .3)), b = n - 2 * a; if (b < 1) { a = Math.floor((n - 1) / 2); b = n - 2 * a; }
  const sx = 1.05, sy = .95, t = Math.floor(Math.min(12, (ZONA.x1 - ZONA.x0) / ((b + 2) * sx), (ZONA.y1 - ZONA.y0) / ((a + 1) * sy)) * 10) / 10;
  const izq = 50 - (b + 1) * sx * t / 2, der = 50 + (b + 1) * sx * t / 2, m = []; let i = 0;
  const pon = (x, y, r) => m.push({id: "m" + ++i, x: r1(x), y: r1(y / AR), k: 1, f: "fila", r});
  for (let j = 0; j < a; j++) pon(izq, ZONA.y0 + (j + .5) * sy * t, 90);
  for (let j = 0; j < b; j++) pon(izq + (j + 1) * sx * t, ZONA.y0 + (a + .5) * sy * t, 0);
  for (let j = a - 1; j >= 0; j--) pon(der, ZONA.y0 + (j + .5) * sy * t, 90);
  return {t, m};
}
function enCirculo(n) {
  if (n < 3) return rejilla(n, 1, "fila");
  const cx = 50, cy = (ZONA.y0 + ZONA.y1) / 2, ex = 1.45, P = 720;
  const punto = (ry, i) => { const a = -Math.PI / 2 + 2 * Math.PI * i / P; return [cx + ex * ry * Math.cos(a), cy + ry * Math.sin(a)]; };
  let K = 0; for (let i = 1; i <= P; i++) { const [x0, y0] = punto(1, i - 1), [x1, y1] = punto(1, i); K += Math.hypot(x1 - x0, y1 - y0); }
  let t = 12, ry = 0;
  for (; t > 2; t = r1(t - .1)) { ry = n * 1.15 * t / K; if (ry + .5 * t <= (ZONA.y1 - ZONA.y0) / 2 && ex * ry + .6 * t <= 46) break; }
  const m = []; let L = 0, sig = 0;
  for (let i = 0; i < P && m.length < n; i++) {
    const [x0, y0] = punto(ry, i), [x1, y1] = punto(ry, i + 1);
    if (L >= sig) { m.push({id: "m" + (m.length + 1), x: r1(x0), y: r1(y0 / AR), k: 1, f: "fila", r: Math.abs(Math.cos(-Math.PI / 2 + 2 * Math.PI * i / P)) > .7 ? 90 : 0}); sig += K * ry / n; }
    L += Math.hypot(x1 - x0, y1 - y0);
  }
  return {t, m};
}
const generar = (tipo, n) => { const T = PL_TIPOS.find(x => x[0] === tipo) || PL_TIPOS[0]; n = entre(Math.round(n) || 1, 1, MAXSITIOS);
  return tipo === "u" ? enU(n) : tipo === "circulo" ? enCirculo(n) : rejilla(Math.ceil(n / T[2]), T[2], T[3]); };

/* ---- datos: migrar los antiguos y la distribución que se ve ---- */
function migrarPlano(cu) {
  const p = cu.plano || {};
  if (Array.isArray(p.L) && p.L.length) {
    p.v = 2; if (!Array.isArray(p.normas)) p.normas = []; if (!p.roles || typeof p.roles !== "object") p.roles = {};
    for (const d of p.L) { if (!Array.isArray(d.m)) d.m = []; if (!Array.isArray(d.e)) d.e = elementosBase(); if (!d.s || typeof d.s !== "object") d.s = {}; d.t = +d.t || 10; }
    if (!p.L.some(d => d.id === p.act)) p.act = p.L[0].id;
    return cu.plano = p;
  }
  const f = entre(+p.f || 5, 1, 10), c = entre(+p.c || 6, 1, 10), d = {id: "d1", n: "Normal", tipo: "individual", ...rejilla(f * c, 1, "fila", c), e: elementosBase(), s: {}};
  for (const [u, i] of Object.entries(p.s || {})) if (Number.isInteger(+i) && +i >= 0 && +i < f * c) d.s[u] = "m" + (+i + 1) + ":0";
  return cu.plano = {v: 2, act: "d1", L: [d], normas: [], roles: {}};
}
const planoAct = () => CU.plano.L.find(d => d.id === CU.plano.act) || CU.plano.L[0];
const rolesDe = u => (CU.plano.roles || {})[u] || [];
const itemDe = id => { const D = planoAct(); return D.m.find(x => x.id === id) || D.e.find(x => x.id === id) || null; };
const dimItem = it => it.k ? tamMesa(it, planoAct().t) : tamEl(it);
const encaja = it => { const {W, H} = dimItem(it); it.x = r1(entre(it.x, W / 2, 100 - W / 2)); it.y = r1(entre(it.y, H / AR / 2, 100 - H / AR / 2)); };
const nuevoId = (L, p) => { let i = 1; while (L.some(x => x.id === p + i)) i++; return p + i; };

/* ---- geometría: sitios, filas, juntos, cerca de la puerta y la ventana ---- */
function geo(D) {
  const t = D.t || 10, S = [], idx = {};
  for (const m of D.m) {
    const {gc, gr, c0, f0} = forma(m), x0 = m.x - gc * t / 2, y0 = m.y * AR - gr * t * .8 / 2;
    for (let j = 0; j < m.k; j++) {
      const fi = j < c0 ? 0 : 1, co = fi ? j - c0 : j, gcol = m.r ? f0 - 1 - fi : co, grow = m.r ? co : fi;
      idx[m.id + ":" + j] = S.length; S.push({key: m.id + ":" + j, m, gcol, grow, X: x0 + (gcol + .5) * t, Y: y0 + (grow + .5) * t * .8});
    }
  }
  const pz = D.e.find(e => e.t === "pizarra") || {x: 50, y: 0, w: 40, h: 1, r: 0}, {W: pw, H: ph} = tamEl(pz), px = pz.x, py = pz.y * AR, hor = pw >= ph;
  const dP = s => hor ? Math.max(0, Math.abs(s.Y - py) - ph / 2) : Math.max(0, Math.abs(s.X - px) - pw / 2);
  let fila = 0, prev = -1e9;
  for (const [d, i] of S.map((s, i) => [dP(s), i]).sort((a, b) => a[0] - b[0])) { if (d - prev > .6 * t) fila++; S[i].fila = fila; prev = d; }
  const dR = (s, e) => { const {W, H} = tamEl(e); return Math.hypot(Math.max(0, Math.abs(s.X - e.x) - W / 2), Math.max(0, Math.abs(s.Y - e.y * AR) - H / 2)); };
  const cerca = (s, q) => D.e.some(e => e.t === q && dR(s, e) < 1.2 * t + 2);
  const N = S.length, adj = new Uint8Array(N * N), lim = 1.3 * t;
  for (const s of S) { s.cerca = {puerta: cerca(s, "puerta"), ventana: cerca(s, "ventana")}; s.nb = []; }
  for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) if (S[i].m === S[j].m || Math.hypot(S[i].X - S[j].X, S[i].Y - S[j].Y) <= lim) { adj[i * N + j] = adj[j * N + i] = 1; S[i].nb.push(j); S[j].nb.push(i); }
  return {S, idx, adj, N, t};
}

/* ---- lo que pide cada alumno: sus dificultades (de «Mis alumnos») y sus roles ---- */
function recsDe(u) {
  const r = {fila: 0, filaPor: [], puerta: [], ventana: [], ayudante: [], nodis: [], peq: [], amigo: []};
  const mas = (f, por) => { r.fila = r.fila ? Math.min(r.fila, f) : f; r.filaPor.push(por); };
  for (const x of DF()?.plano?.(((PF.p[u] || {}).dif) || []) || []) {
    const d = DF().de(x.k), por = `${d.ic} ${d.n.replace(/ \(.*\)$/, "")}`;
    if (x.fila) mas(x.fila, por);
    for (const l of x.lejos || []) r[l]?.push(por);
    if (x.junto === "ayudante") r.ayudante.push(por); else if (x.junto === "amigo") r.amigo.push(por);
    if (x.grupo) r.peq.push(por);
  }
  const ro = rolesDe(u);
  if (ro.includes("ver")) mas(2, "👓 necesita ver bien la pizarra");
  if (ro.includes("ayuda")) r.ayudante.push("🆘 necesita ayuda");
  if (ro.includes("distrae")) { const por = "🦋 se distrae fácilmente"; r.puerta.push(por); r.ventana.push(por); r.nodis.push(por); }
  return r;
}
const nRecs = r => (r.fila ? 1 : 0) + (r.puerta.length ? 1 : 0) + (r.ventana.length ? 1 : 0) + (r.ayudante.length ? 1 : 0) + (r.nodis.length ? 1 : 0) + (r.peq.length ? 1 : 0);
function contexto(D, us, g = geo(D)) {
  const ix = new Map(us.map((u, i) => [u, i])), fila = t => t === "fila1" || t === "fila2";
  const normas = CU.plano.normas.map(n => ({...n, ia: ix.get(n.a), ib: ix.get(n.b)})).filter(n => n.ia !== undefined && (fila(n.t) || (n.ib !== undefined && n.ib !== n.ia)));
  const esAy = us.map(u => rolesDe(u).includes("ayudante")), esDi = us.map(u => rolesDe(u).includes("distrae"));
  return {g, us, R: us.map(recsDe), normas, esAy, esDi, hayAy: esAy.some(Boolean), occ: new Int16Array(g.N)};
}
const txtNorma = n => n.t === "no" ? `No sentar a ${nom(n.a)} con ${nom(n.b)}` : n.t === "junto" ? `${nom(n.a)} junto a ${nom(n.b)}` : `${nom(n.a)} ${n.t === "fila1" ? "en la primera fila" : "en las dos primeras filas"}`;
const filaTxt = f => f === 1 ? "en la primera fila" : "en las dos primeras filas";
/* coste de un reparto (seatOf[alumno] = sitio o -1). Con T = true, la lista de lo que no se cumple, con su explicación */
function problemas(c, seatOf, T) {
  const {g: {S, adj, N}, R, normas, esAy, esDi, occ} = c, L = T ? [] : null, nm = i => nom(c.us[i]);
  occ.fill(-1); for (let i = 0; i < seatOf.length; i++) if (seatOf[i] >= 0) occ[seatOf[i]] = i;
  let cost = 0;
  for (const n of normas) {
    const sa = seatOf[n.ia]; if (sa < 0) continue;
    if (n.t === "fila1" || n.t === "fila2") { const f = n.t === "fila1" ? 1 : 2; if (S[sa].fila > f) { cost += 1000; if (T) L.push({n: "r", us: [n.ia], txt: `Norma: ${nm(n.ia)} ${filaTxt(f)}. Está en la fila ${S[sa].fila}.`}); } continue; }
    const sb = seatOf[n.ib]; if (sb < 0) continue;
    const j = adj[sa * N + sb];
    if (n.t === "no" && j) { cost += 1000; if (T) L.push({n: "r", us: [n.ia, n.ib], txt: `Norma: no sentar a ${nm(n.ia)} con ${nm(n.ib)}. Están juntos.`}); }
    if (n.t === "junto" && !j) { cost += 1000; if (T) L.push({n: "r", us: [n.ia, n.ib], txt: `Norma: ${nm(n.ia)} junto a ${nm(n.ib)}. No están juntos.`}); }
  }
  for (let i = 0; i < seatOf.length; i++) {
    const s = seatOf[i]; if (s < 0) continue;
    const r = R[i], st = S[s];
    cost += st.fila * .01;
    if (r.fila && st.fila > r.fila) { cost += 10; if (T) L.push({n: "a", us: [i], txt: `${nm(i)} (${r.filaPor.join(", ")}): mejor ${filaTxt(r.fila)}. Está en la fila ${st.fila}.`}); }
    for (const q of ["puerta", "ventana"]) if (r[q].length && st.cerca[q]) { cost += 10; if (T) L.push({n: "a", us: [i], txt: `${nm(i)} (${r[q].join(", ")}): mejor lejos de la ${q}. Está al lado.`}); }
    if (r.ayudante.length || r.nodis.length) {
      let ay = false; const dis = [];
      for (const v of st.nb) { const o = occ[v]; if (o < 0) continue; if (esAy[o]) ay = true; if (esDi[o]) dis.push(o); }
      if (r.ayudante.length && !ay) { cost += 10; if (T) L.push({n: "a", us: [i], txt: `${nm(i)} (${r.ayudante.join(", ")}): mejor junto a un compañero ayudante. ${c.hayAy ? "No tiene ninguno al lado." : "No hay ningún alumno con el rol 🤝 Ayudante."}`}); }
      if (r.nodis.length && dis.length) { cost += 10; if (T) L.push({n: "a", us: [i], txt: `${nm(i)} (🦋 se distrae fácilmente): mejor no al lado de otro que se distrae (${dis.map(nm).join(", ")}).`}); }
    }
    if (r.peq.length && st.m.k > 4) { cost += 10; if (T) L.push({n: "a", us: [i], txt: `${nm(i)} (${r.peq.join(", ")}): mejor en un grupo pequeño. Su mesa es de ${st.m.k}.`}); }
  }
  return T ? L : cost;
}
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const azarS = a => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/* voraz + recocido simulado. Siempre sale lo mismo con la misma semilla; corta a los ~150 ms */
function resolver(c, semilla) {
  const N = c.g.N, M = c.us.length, seatOf = new Int16Array(M).fill(-1), occ = new Int16Array(N).fill(-1);
  const peso = i => 100 * c.normas.filter(n => n.ia === i || n.ib === i).length + 10 * nRecs(c.R[i]) + (c.esAy[i] ? 5 : 0) + (c.esDi[i] ? 5 : 0);
  const orden = [...Array(M).keys()].sort((a, b) => peso(b) - peso(a) || a - b);
  for (const i of orden) {
    let best = -1, bc = Infinity;
    for (let s = 0; s < N; s++) { if (occ[s] >= 0) continue; seatOf[i] = s; const x = problemas(c, seatOf); if (x < bc - 1e-9) { bc = x; best = s; } }
    seatOf[i] = best; if (best >= 0) occ[best] = i;
  }
  const sentados = orden.filter(i => seatOf[i] >= 0), rnd = azarS(semilla);
  let cur = problemas(c, seatOf), best = cur, mejor = seatOf.slice();
  const MAXIT = 30000, t0 = performance.now();
  if (sentados.length) for (let it = 0; it < MAXIT; it++) {
    if ((it & 255) === 0 && performance.now() - t0 > 150) break;
    const T = 300 * Math.pow(.02 / 300, it / MAXIT), i = sentados[(rnd() * sentados.length) | 0], s1 = seatOf[i], s2 = (rnd() * N) | 0;
    if (s2 === s1) continue;
    const j = occ[s2]; seatOf[i] = s2; occ[s2] = i; occ[s1] = j; if (j >= 0) seatOf[j] = s1;
    const x = problemas(c, seatOf);
    if (x <= cur || rnd() < Math.exp((cur - x) / T)) { cur = x; if (x < best - 1e-9) { best = x; mejor = seatOf.slice(); } }
    else { seatOf[i] = s1; occ[s1] = i; occ[s2] = j; if (j >= 0) seatOf[j] = s2; }
  }
  return {seatOf: mejor, cost: best};
}

/* ---- pintar ---- */
let PF = {g: "", p: {}}, pfCarga = "", normaT = "no", ULT = {}, tipK = "", tipFijo = false, selArr = "", autoMsg = null, autoN = 0, soloPres = true, formDist = "", plN = 0, rolesAb = false, arr = null;
async function cargaPF() {
  const g = G; if (pfCarga === g) return; pfCarga = g;
  const r = await C().api("perfiles?grupo=" + encodeURIComponent(g)).catch(() => ({ok: false}));
  pfCarga = ""; if (g !== G) return;
  PF = {g, p: (r.ok && r.j && r.j.perfiles) || {}};
  if (tabDe() === "plano" && !arr) pintar();
}
function evaluaVista(D, g, porSitio, us) {
  const c = contexto(D, us, g), seatOf = us.map(u => porSitio[D.s[u]] === u ? g.idx[D.s[u]] : -1);
  const L = problemas(c, seatOf, true), porSeat = {};
  for (const p of L) { p.k = g.S[seatOf[p.us[0]]].key; for (const i of p.us) (porSeat[g.S[seatOf[i]].key] ||= []).push(p); }
  const info = [], sinSitio = u => !us.includes(u) || seatOf[us.indexOf(u)] < 0;
  for (const n of CU.plano.normas) { const f = [n.a, ...(n.t === "fila1" || n.t === "fila2" ? [] : [n.b])].filter(sinSitio); if (f.length) info.push(`«${txtNorma(n)}» no se mira: ${f.map(nom).join(" y ")} no ${f.length > 1 ? "tienen" : "tiene"} sitio.`); }
  us.forEach((u, i) => { if (c.R[i].amigo.length && !CU.plano.normas.some(n => n.t === "junto" && (n.a === u || n.b === u))) info.push(`${nom(u)} (${c.R[i].amigo.join(", ")}): le viene bien sentarse con un amigo. Pon la norma «Sentar juntos».`); });
  return {L, porSeat, info};
}
function tipHTML(k) {
  const pr = ULT.ev && ULT.ev.porSeat[k], i = ULT.g && ULT.g.idx[k]; if (!pr || i === undefined) return "";
  const s = ULT.g.S[i], t = ULT.g.t, abajo = s.Y / AR < 32, y = abajo ? (s.Y + .45 * t) / AR : (s.Y - .45 * t) / AR;
  return `<div class="cq-tip${abajo ? " abajo" : ""}" id="cq-tip" role="tooltip" style="left:${r2(entre(s.X, 16, 84))}%;top:${r2(y)}%"><ul>${pr.map(p => `<li>${p.n === "r" ? "🟥" : "🟨"} ${esc(p.txt)}</li>`).join("")}</ul></div>`;
}
function ponTip(k) { const a = document.getElementById("cq-aula"); if (!a) return; a.querySelector(".cq-tip")?.remove(); if (k) a.insertAdjacentHTML("beforeend", tipHTML(k)); }
VISTA.plano = () => {
  if (PF.g !== G) cargaPF();
  const D = planoAct(), A = alumnos(), us = A.map(a => a.usuario), dia = hoyS(), m = CU.asis[dia] || {}, hoyP = CU.pts.filter(p => p.d === dia);
  const dis = modoPlano === "diseno", ver = modoPlano === "colocar" || dis, g = geo(D), porSitio = {};
  for (const [u, k] of Object.entries(D.s)) if (us.includes(u) && g.idx[k] !== undefined && !porSitio[k]) porSitio[k] = u;
  const sueltos = A.filter(a => porSitio[D.s[a.usuario]] !== a.usuario), ev = ver ? evaluaVista(D, g, porSitio, us) : null;
  ULT = {g, ev};
  if (selArr && !itemDe(selArr)) selArr = "";
  if (!plN) plN = Math.max(1, A.length);
  const t = g.t, sel = selArr && itemDe(selArr);
  const elHTML = e => { const {W, H} = tamEl(e), [ic, n] = ELS[e.t] || ["", e.t];
    return `<div class="cq-el cq-el-${esc(e.t)}${selArr === e.id ? " sel" : ""}" data-arr="${esc(e.id)}" style="left:${r2(e.x - W / 2)}%;top:${r2(e.y - H / AR / 2)}%;width:${r2(W)}%;height:${r2(H / AR)}%"${dis ? ` tabindex="0" role="button" aria-label="${esc(n)}: arrástrala o muévela con las flechas; R para girarla"` : ` aria-hidden="true"`}><span>${ic}${W >= H * 1.5 ? " " + esc(e.t === "mesa" ? "Profe" : n) : ""}</span></div>`; };
  const sitioHTML = s => {
    const u = porSitio[s.key], a = u ? m[u] || "p" : "", pr = ev && ev.porSeat[s.key], rojo = pr && pr.some(p => p.n === "r");
    const cls = `cq-sitio${u ? " ocupado asis-" + a : ""}${u && u === elegido ? " elegido" : ""}${pr ? (rojo ? " rojo" : " amarillo") : ""}${tipK === s.key ? " cq-tipon" : ""}`;
    const pos = `grid-column:${s.gcol + 1};grid-row:${s.grow + 1}`, idp = "cq-pr-" + g.idx[s.key];
    const dentro = `${u ? `<b>${esc(nom(u))}</b>${ver ? "" : `<small>${ASIS[a][0]} ${netoTxt(hoyP.filter(p => p.u === u))}</small>`}` : ""}${pr ? `<i class="cq-marca" aria-hidden="true">${rojo ? "!" : "?"}</i><span class="cq-vh" id="${idp}">${esc(pr.map(p => p.txt).join(" "))}</span>` : ""}`;
    return dis ? `<span class="${cls}" style="${pos}"${pr ? ` data-pr="1" data-k="${esc(s.key)}"` : ""}>${dentro}</span>`
      : `<button type="button" class="${cls}" style="${pos}" data-cq="sitio" data-k="${esc(s.key)}" aria-label="${u ? esc(nom(u)) : "Sitio vacío"}"${pr ? ` data-pr="1" aria-describedby="${idp}"` : ""}>${dentro}</button>`;
  };
  const porMesa = {}; for (const s of g.S) (porMesa[s.m.id] ||= []).push(s);
  const mesaHTML = mz => { const {gc, gr} = forma(mz), {W, H} = tamMesa(mz, t);
    return `<div class="cq-mesa${selArr === mz.id ? " sel" : ""}" data-arr="${esc(mz.id)}" style="left:${r2(mz.x - W / 2)}%;top:${r2(mz.y - H / AR / 2)}%;width:${r2(W)}%;height:${r2(H / AR)}%;--gc:${gc};--gr:${gr}"${dis ? ` tabindex="0" role="button" aria-label="Mesa de ${mz.k}: arrástrala o muévela con las flechas; R para girarla"` : ""}>${(porMesa[mz.id] || []).map(sitioHTML).join("")}</div>`; };
  const aula = `<div class="cq-plano${dis ? " diseno" : ""}${ver ? " ver" : ""}" id="cq-aula" style="--t:${t}">${D.e.map(elHTML).join("")}${D.m.map(mesaHTML).join("")}${tipK ? tipHTML(tipK) : ""}</div>`;
  const pop = popSitio && porSitio[popSitio] && modoPlano === "puntos" ? `<div class="cq-pop" role="dialog" aria-label="Dar un punto"><b>${esc(nom(porSitio[popSitio]))}</b><span>${CU.hab.map(h => `<button type="button" class="cq-hab ${h.v > 0 ? "bien" : "mal"}" data-cq="punto-plano" data-u="${esc(porSitio[popSitio])}" data-h="${esc(h.id)}" title="${esc(h.n)}">${h.ic}<small>${esc(h.n)}</small></button>`).join("")}</span><button type="button" class="btn" data-cq="pop-cerrar">Cerrar</button></div>` : "";
  const dists = `<div class="cq-bar cq-dists"><span class="cq-dia">Distribución</span><span class="seg cq-modo" role="group" aria-label="Distribuciones guardadas">${CU.plano.L.map(d => `<button type="button" class="cq-dist" data-cq="pl-dist" data-id="${esc(d.id)}" aria-pressed="${d.id === D.id}">${esc(d.n)}</button>`).join("")}</span>
      <button class="btn" type="button" data-cq="pl-nueva"${CU.plano.L.length >= MAXDIST ? " disabled" : ""}>➕ Nueva</button> <button class="cq-mini" type="button" data-cq="pl-ren" title="Cambiar el nombre" aria-label="Cambiar el nombre de «${esc(D.n)}»">✏️</button>${CU.plano.L.length > 1 ? ` <button class="cq-mini" type="button" data-cq="pl-borrar" title="Borrar esta distribución" aria-label="Borrar la distribución «${esc(D.n)}»">🗑️</button>` : ""}</div>
    ${formDist ? `<form class="cq-form" data-cqf="dist"><h3>${formDist === "ren" ? "✏️ Cambiar el nombre" : "➕ Nueva distribución"}</h3>
      <label>Nombre <input name="n" maxlength="30" required value="${formDist === "ren" ? esc(D.n) : ""}" placeholder="${["Examen", "Trabajo en grupo", "Debate"][CU.plano.L.length % 3]}"></label>
      ${formDist === "ren" ? "" : `<label>Empezar con <select name="base"><option value="copia">Una copia de «${esc(D.n)}»</option>${PL_TIPOS.map(([k, n]) => `<option value="${k}">Mesas nuevas: ${esc(n)}</option>`).join("")}</select></label>`}
      <div class="cq-fbt"><button class="btn main" type="submit">💾 Guardar</button> <button class="btn" type="button" data-cq="pl-dist-cerrar">Cancelar</button></div></form>` : ""}`;
  const modos = `<div class="cq-bar"><span class="seg cq-modo" role="group" aria-label="Qué hace un toque">${[["lista", "✅ Pasar lista"], ["puntos", "⭐ Dar puntos"], ["colocar", "🪑 Colocar"], ["diseno", "📐 Diseñar el aula"]].map(([k, n]) => `<button type="button" data-cq="modo" data-m="${k}" aria-pressed="${modoPlano === k}">${n}</button>`).join("")}</span>
      <button class="btn" type="button" data-cq="pantalla" data-t="cq-aula-caja">⛶ Pantalla completa</button></div>`;
  const barra = modoPlano === "colocar" ? `<div class="cq-bar"><button class="btn main" type="button" data-cq="pl-auto">🪄 Sentar automáticamente</button> <label class="cq-chk"><input type="checkbox" id="cq-pl-pres"${soloPres ? " checked" : ""}> Solo los presentes hoy</label>
      <button class="btn" type="button" data-cq="plano-azar">🎲 Colocar al azar</button> <button class="btn" type="button" data-cq="plano-vaciar">🧹 Vaciar</button></div>`
    : dis ? `<div class="cq-bar cq-gen"><label class="cq-dia">Mesas <select id="cq-pl-tipo">${PL_TIPOS.map(([k, n]) => `<option value="${k}"${k === D.tipo ? " selected" : ""}>${esc(n)}</option>`).join("")}</select></label>
        <label class="cq-dia">Sitios <input type="number" id="cq-pl-n" min="1" max="${MAXSITIOS}" value="${plN}"></label> <button class="btn main" type="button" data-cq="pl-gen">🏗️ Crear las mesas</button></div>
      <div class="cq-bar"><button class="btn" type="button" data-cq="pl-mesa">➕ Mesa</button> ${["ventana", ...["pizarra", "puerta", "mesa"].filter(k => !D.e.some(e => e.t === k))].map(k => `<button class="btn" type="button" data-cq="pl-el" data-t="${k}">➕ ${ELS[k][0]} ${esc(ELS[k][1])}</button>`).join(" ")}
        ${sel ? `<span class="cq-selbar"><span>Elegida: <b>${sel.k ? `mesa de ${sel.k}` : esc(ELS[sel.t][1].toLowerCase())}</b></span> <button class="btn" type="button" data-cq="pl-girar">↻ Girar 90°</button> <button class="btn cq-borrar" type="button" data-cq="pl-quitar">🗑️ Quitar</button></span>` : ""}</div>` : "";
  const ayuda = modoPlano === "lista" ? `Toca un sitio para cambiar: ✅ presente → ❌ falta → ⏰ retraso → 📄 justificada. Es la lista de hoy (${fES(dia)}).`
    : modoPlano === "puntos" ? "Toca un sitio y elige la habilidad."
    : dis ? "Arrastra las mesas, la pizarra, la puerta y las ventanas hasta donde están en tu aula (con el ratón o con el dedo). Toca una para elegirla: se mueve con las flechas del teclado (con Mayús, más rápido) y se gira con R."
    : elegido ? `Ahora toca el sitio de <b>${esc(nom(elegido))}</b>.${D.s[elegido] ? ` <button type="button" class="btn" data-cq="pl-levantar">↩️ Quitarle el sitio</button>` : ""}` : "Toca un nombre de «Sin sitio» (o un sitio ocupado) y luego el sitio donde se sienta. Rojo = no cumple una norma tuya; amarillo = no cumple una recomendación. Pasa el ratón o toca un sitio para ver por qué.";
  const a = autoMsg, auto = a && modoPlano === "colocar" ? `<div class="pf-aviso cq-auto" role="status" data-ms="${a.ms}"><p><b>🪄 He sentado a ${a.n} ${a.n === 1 ? "alumno" : "alumnos"}.</b>${a.fuera ? ` ${a.fuera} no ${a.fuera === 1 ? "está" : "están"} hoy y ${a.fuera === 1 ? "se queda" : "se quedan"} sin sitio.` : ""}</p>
      ${a.sin.length ? `<p>⚠️ No hay sitio para: ${a.sin.map(u => esc(nom(u))).join(", ")}. Añade mesas en «📐 Diseñar el aula».</p>` : ""}
      ${a.r.length ? `<p><b>🟥 No he podido cumplir ${a.r.length === 1 ? "esta norma" : "estas normas"}:</b></p><ul class="cq-auto-r">${a.r.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
      ${a.a.length ? `<p><b>🟨 Recomendaciones que no he podido cumplir:</b></p><ul class="cq-auto-a">${a.a.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
      ${!a.r.length && !a.a.length && !a.sin.length ? `<p>✅ Se cumplen todas las normas y recomendaciones.</p>` : ""}<button type="button" class="btn" data-cq="auto-cerrar">Cerrar</button></div>` : "";
  const li = p => `<li class="${p.n}"><button type="button" data-cq="pl-ver" data-k="${esc(p.k)}">${p.n === "r" ? "🟥" : "🟨"} ${esc(p.txt)}</button></li>`;
  const rs = ev ? ev.L.filter(p => p.n === "r") : [], as = ev ? ev.L.filter(p => p.n === "a") : [];
  const lado = ev ? `<aside class="cq-pl-lado pf-box" aria-label="Lo que no se cumple"><h3>⚠️ Qué no se cumple</h3>
      ${rs.length ? `<h4>🟥 Normas del profe (${rs.length})</h4><ul class="cq-pl-pr">${rs.map(li).join("")}</ul>` : ""}${as.length ? `<h4>🟨 Recomendaciones (${as.length})</h4><ul class="cq-pl-pr">${as.map(li).join("")}</ul>` : ""}
      ${rs.length || as.length ? "" : `<p class="cq-pl-ok">✅ Todo se cumple.</p>`}
      ${ev.info.length ? `<h4>ℹ️ Para tener en cuenta</h4><ul class="cq-pl-info">${ev.info.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
      <p class="cq-ayuda">🟥 No cumple una norma tuya. 🟨 No cumple una recomendación (de sus dificultades en «🎒 Mis alumnos» o de sus roles).</p></aside>` : "";
  const soloA = normaT === "fila1" || normaT === "fila2", opts = A.map(x => `<option value="${esc(x.usuario)}">${esc(nom(x.usuario))}</option>`).join("");
  const normas = modoPlano === "colocar" ? `<section class="pf-box cq-normas"><h3>📋 Normas del profe</h3><p class="cq-ayuda">Valen para todas las distribuciones. «Juntos» = en la misma mesa o grupo, o en sitios pegados. Las filas se cuentan desde la pizarra.</p>
      ${CU.plano.normas.length ? `<ul class="cq-nlist">${CU.plano.normas.map(n => `<li><span>${(NORMAS.find(x => x[0] === n.t) || [""])[1].split(" ")[0]} ${esc(txtNorma(n))}</span> <button type="button" class="cq-mini" data-cq="norma-borrar" data-id="${esc(n.id)}" aria-label="${esc("Quitar la norma: " + txtNorma(n))}" title="Quitar la norma">🗑️</button></li>`).join("")}</ul>` : `<p class="pf-vacio">Todavía no hay normas.</p>`}
      <form class="cq-nform" data-cqf="norma"><select name="t" aria-label="Tipo de norma">${NORMAS.map(([k, n]) => `<option value="${k}"${k === normaT ? " selected" : ""}>${esc(n)}</option>`).join("")}</select>
        <select name="a" aria-label="Alumno"><option value="">Alumno…</option>${opts}</select><span data-ncon${soloA ? " hidden" : ""}>con</span><select name="b" aria-label="Con quién"${soloA ? " hidden" : ""}><option value="">Con…</option>${opts}</select>
        <button class="btn main" type="submit">➕ Añadir la norma</button></form><p class="cq-ayuda mal" data-nmal aria-live="polite"></p></section>
    <details class="pf-box cq-roles" data-det="roles"${rolesAb ? " open" : ""}><summary><b>🎭 Roles y dificultades</b></summary>
      <p class="cq-ayuda">Los roles cambian las recomendaciones: 🆘 necesita ayuda → junto a un 🤝 ayudante · 🦋 se distrae → lejos de la puerta y la ventana, y no al lado de otro 🦋 · 👓 necesita ver bien → en las dos primeras filas. Las dificultades salen de su ficha en «🎒 Mis alumnos».</p>
      <ul class="cq-rlist">${A.map(x => { const u = x.usuario, ro = rolesDe(u), difs = ((PF.p[u] || {}).dif || []).filter(k => k !== "normal");
        return `<li data-u="${esc(u)}"><span class="cq-rnom"><b>${esc(nom(u))}</b> ${difs.map(k => { const d = DF()?.de(k); return d ? `<span class="cq-dif" title="${esc(d.n)}">${d.ic}</span>` : ""; }).join("")}</span>
          <span class="cq-rbtns">${ROLES.map(([k, ic, n]) => `<button type="button" class="cq-rol" data-cq="rol" data-r="${k}" aria-pressed="${ro.includes(k)}" title="${esc(n)}">${ic}<span>${esc(n)}</span></button>`).join("")}</span></li>`; }).join("")}</ul></details>` : "";
  return `${dists}${modos}${barra}<p class="cq-ayuda">${ayuda}</p>${auto}
    <div class="cq-pl-grid${ver ? "" : " solo"}"><div class="cq-aula-caja" id="cq-aula-caja">${aula}${pop}</div>${lado}</div>
    ${sueltos.length ? `<h3 class="cq-h3">Sin sitio (${sueltos.length})</h3><p class="cq-sueltos">${sueltos.map(x => `<button type="button" class="cq-chip${x.usuario === elegido ? " elegido" : ""}" data-cq="suelto" data-u="${esc(x.usuario)}">${esc(nom(x.usuario))}</button>`).join("")}</p>` : ""}
    ${normas}`;
};
function tocarSitio(k) {
  const D = planoAct(), s = D.s, A = new Set(alumnos().map(a => a.usuario)), u = Object.keys(s).find(x => s[x] === k && A.has(x));
  if (modoPlano === "lista") { if (!u) return; const orden = ["p", "f", "r", "j"], a = asisDe(hoyS(), u); ponAsis(hoyS(), u, orden[(orden.indexOf(a) + 1) % 4]); return pintar(); }
  if (modoPlano === "puntos") { popSitio = u ? k : ""; return pintar(); }
  tipK = k; tipFijo = true;
  if (elegido) { const antes = s[elegido]; if (u && u !== elegido) { if (antes !== undefined) s[u] = antes; else delete s[u]; } s[elegido] = k; elegido = ""; cambio(); }
  else if (u) elegido = u;
  pintar();
  document.querySelector(`.cq-sitio[data-k="${CSS.escape(k)}"]`)?.focus({preventScroll: true});
}
function sentarAuto() {
  const D = planoAct(), m = CU.asis[hoyS()] || {}, todos = alumnos().map(a => a.usuario), us = soloPres ? todos.filter(u => !["f", "j"].includes(m[u])) : todos;
  const t0 = performance.now(), c = contexto(D, us), {seatOf} = resolver(c, hash(us.join("|")) + autoN++), ms = Math.round(performance.now() - t0);
  D.s = {}; const sin = [];
  us.forEach((u, i) => { if (seatOf[i] >= 0) D.s[u] = c.g.S[seatOf[i]].key; else sin.push(u); });
  const L = problemas(c, seatOf, true), uno = n => [...new Set(L.filter(p => p.n === n).map(p => p.txt))];
  autoMsg = {n: us.length - sin.length, sin, fuera: todos.length - us.length, r: uno("r"), a: uno("a"), ms};
  elegido = ""; tipK = ""; cambio(); pintar();
}
function cambiaMesas(D, tipo, n) {
  Object.assign(D, generar(tipo, n), {tipo}); if (!D.e.length) D.e = elementosBase();
  const g = geo(D); for (const u in D.s) if (g.idx[D.s[u]] === undefined) delete D.s[u];
  selArr = ""; tipK = "";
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
    case "form-cerrar": formNotas = ""; borrC = borrH = borrCol = null; rubEd = null; if (rubModoAntes) { rubModo = rubModoAntes; rubModoAntes = null; } return pintar();
    case "rubs": borrCol = null; rubVuelta = "lib"; formNotas = formNotas === "rubs" ? "" : "rubs"; cargaRub().then(pintaForm); return pintar();
    case "col-rub-nueva": case "col-rub-ver": case "col-rub-ia": {
      borrCol = leeColForm(b.closest("form")); borrCol.tipo = "rub"; rubVuelta = "col"; const R = RB(); if (!R) return;
      if (a === "col-rub-ia") { formNotas = "rubia"; return pintaForm(); }
      if (a === "col-rub-ver") { const r = rubDe(borrCol.rub); if (!r) return alert("Elige primero una rúbrica."); rubEd = {id: r.id, r: copiaRub(r)}; }
      else rubEd = {id: null, r: {n: "", niv: R.NIV(), crit: [0, 1, 2].map(() => ({id: "x" + id6(), n: "", p: 0, d: ["", "", "", ""]}))}};
      formNotas = "rubed"; return pintaForm(); }
    case "rub-uno": { const A = alumnos(), i = A.findIndex(x => x.usuario === u); formNotas = "llenar:" + b.dataset.id; rubModoAntes ||= rubModo; rubModo = "uno"; rubAl = Math.max(0, i); pintar(); document.getElementById("cq-form")?.scrollIntoView({block: "start"}); return; }
    case "col-borrar": if (!confirm("¿Borrar esta columna y todas sus notas?")) return; CU.cols = CU.cols.filter(c => c.id !== b.dataset.id); delete CU.notas[b.dataset.id]; if (CU.rn) delete CU.rn[b.dataset.id]; formNotas = ""; cambio(); return pintar();
    case "rub": borrC = leerCats(b.closest("form")); rubI = +b.dataset.i; rubVuelta = "cat"; formNotas = "rub"; return pintaForm();
    case "rub-usar": ponRub(b.dataset.r); formNotas = "cats"; return pintaForm();
    case "rub-quitar": ponRub(""); formNotas = "cats"; return pintaForm();
    case "rub-volver": formNotas = "cats"; rubEd = null; return pintaForm();
    case "rub-volver-lista": formNotas = rubVuelta === "col" && borrCol ? borrCol.idc : rubVuelta === "lib" ? "rubs" : "rub"; rubEd = null; return pintaForm();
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
    case "rub-modo": rubModoAntes = null; rubModo = b.dataset.m === "uno" ? "uno" : "tabla"; store.set("lyaCqRubModo", rubModo); return pintaForm();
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
    case "modo": modoPlano = b.dataset.m; elegido = ""; popSitio = ""; tipK = ""; selArr = ""; return pintar();
    case "sitio": return tocarSitio(b.dataset.k);
    case "suelto": elegido = elegido === b.dataset.u ? "" : b.dataset.u; return pintar();
    case "punto-plano": darPunto(b.dataset.u, b.dataset.h, hoyS()); popSitio = ""; return pintar();
    case "pop-cerrar": popSitio = ""; return pintar();
    case "plano-azar": { const D = planoAct(), sitios = mezcla(geo(D).S.map(x => x.key)); D.s = {}; mezcla(alumnos()).forEach((x, i) => { if (i < sitios.length) D.s[x.usuario] = sitios[i]; }); autoMsg = null; tipK = ""; cambio(); return pintar(); }
    case "plano-vaciar": if (!confirm("¿Quitar a todos de sus sitios?")) return; planoAct().s = {}; elegido = ""; autoMsg = null; tipK = ""; cambio(); return pintar();
    case "pl-levantar": delete planoAct().s[elegido]; elegido = ""; cambio(); return pintar();
    case "pl-auto": return sentarAuto();
    case "auto-cerrar": autoMsg = null; return pintar();
    case "pl-ver": { tipK = b.dataset.k; tipFijo = true; pintar(); const s = document.querySelector(`#cq-aula .cq-sitio[data-k="${CSS.escape(tipK)}"]`); s?.scrollIntoView?.({block: "nearest"}); return; }
    case "pl-dist": if (!CU.plano.L.some(d => d.id === b.dataset.id)) return; CU.plano.act = b.dataset.id; elegido = ""; selArr = ""; tipK = ""; autoMsg = null; popSitio = ""; formDist = ""; cambio(); return pintar();
    case "pl-nueva": formDist = formDist === "nueva" ? "" : "nueva"; pintar(); document.querySelector('[data-cqf="dist"] [name=n]')?.focus(); return;
    case "pl-ren": formDist = formDist === "ren" ? "" : "ren"; pintar(); document.querySelector('[data-cqf="dist"] [name=n]')?.focus(); return;
    case "pl-dist-cerrar": formDist = ""; return pintar();
    case "pl-borrar": { const D = planoAct(); if (CU.plano.L.length < 2 || !confirm(`¿Borrar la distribución «${D.n}»?`)) return; CU.plano.L = CU.plano.L.filter(d => d !== D); CU.plano.act = CU.plano.L[0].id; selArr = ""; tipK = ""; autoMsg = null; cambio(); return pintar(); }
    case "pl-gen": { const D = planoAct(), tipo = document.getElementById("cq-pl-tipo").value, n = entre(+document.getElementById("cq-pl-n").value || 1, 1, MAXSITIOS);
      if (D.m.length && !confirm(`¿Cambiar las mesas de «${D.n}»? Las que has movido a mano vuelven a su sitio.`)) return;
      plN = n; cambiaMesas(D, tipo, n); cambio(); return pintar(); }
    case "pl-mesa": { const D = planoAct(), T = PL_TIPOS.find(x => x[0] === D.tipo) || PL_TIPOS[0], mz = {id: nuevoId(D.m, "m"), x: 50, y: 50, k: T[2], f: T[3], r: 0};
      while (D.m.some(o => Math.abs(o.x - mz.x) < 2 && Math.abs(o.y - mz.y) < 2)) { mz.x += 3; mz.y += 3; }
      encaja(mz); D.m.push(mz); selArr = mz.id; cambio(); pintar(); document.querySelector(`[data-arr="${mz.id}"]`)?.focus(); return; }
    case "pl-el": { const D = planoAct(), k = b.dataset.t; if (!ELS[k]) return; const base = elementosBase().find(e => e.t === k), e = {...base, id: nuevoId(D.e, "e")};
      if (k === "ventana") { e.y = 50; while (D.e.some(o => Math.abs(o.x - e.x) < 2 && Math.abs(o.y - e.y) < 3)) e.y += 8; }
      encaja(e); D.e.push(e); selArr = e.id; cambio(); pintar(); document.querySelector(`[data-arr="${e.id}"]`)?.focus(); return; }
    case "pl-girar": { const it = itemDe(selArr); if (!it) return; it.r = it.r ? 0 : 90; encaja(it); cambio(); pintar(); document.querySelector(`[data-arr="${CSS.escape(it.id)}"]`)?.focus(); return; }
    case "pl-quitar": { const D = planoAct(), it = itemDe(selArr); if (!it) return;
      if (it.k) { D.m = D.m.filter(x => x !== it); for (const u in D.s) if (D.s[u].split(":")[0] === it.id) delete D.s[u]; } else D.e = D.e.filter(x => x !== it);
      selArr = ""; tipK = ""; cambio(); return pintar(); }
    case "norma-borrar": CU.plano.normas = CU.plano.normas.filter(n => n.id !== b.dataset.id); cambio(); return pintar();
    case "rol": { const r = b.dataset.r, ro = rolesDe(u).filter(x => x !== r); if (!rolesDe(u).includes(r)) ro.push(r);
      if (ro.length) CU.plano.roles[u] = ro; else delete CU.plano.roles[u]; cambio(); pintar(); document.querySelector(`.cq-rlist [data-u="${CSS.escape(u)}"] [data-r="${r}"]`)?.focus(); return; }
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
  if (k === "norma") {
    const t = f.t.value, a = f.a.value, bb = f.b.value, solo = t === "fila1" || t === "fila2", mal = f.parentElement.querySelector("[data-nmal]"), us = alumnos().map(x => x.usuario);
    if (!us.includes(a)) { mal.textContent = "Elige un alumno."; return; }
    if (!solo && (!us.includes(bb) || bb === a)) { mal.textContent = "Elige con quién (otro alumno)."; return; }
    const n = {id: "n" + id6(), t, a, ...(solo ? {} : {b: bb})};
    if (CU.plano.normas.some(x => x.t === n.t && ((x.a === a && (solo || x.b === bb)) || (!solo && x.a === bb && x.b === a)))) { mal.textContent = "Esa norma ya está."; return; }
    if (CU.plano.normas.length >= 80) { mal.textContent = "Ya hay demasiadas normas."; return; }
    CU.plano.normas.push(n); cambio(); return pintar();
  }
  if (k === "dist") {
    const n = f.n.value.trim().slice(0, 30); if (!n) return;
    if (formDist === "ren") planoAct().n = n;
    else if (CU.plano.L.length < MAXDIST) {
      const D = planoAct(), base = f.base.value, d = base === "copia" ? {...JSON.parse(JSON.stringify(D)), id: "d" + id6(), n} : {id: "d" + id6(), n, tipo: base, e: JSON.parse(JSON.stringify(D.e)), s: {}, m: [], t: 10};
      if (base !== "copia") cambiaMesas(d, base, Math.max(1, alumnos().length));
      CU.plano.L.push(d); CU.plano.act = d.id; elegido = ""; tipK = ""; selArr = ""; autoMsg = null;
    }
    formDist = ""; cambio(); return pintar();
  }
  if (k === "col") {
    const n = f.n.value.trim().slice(0, 40); if (!n) return;
    const conRub = (f.querySelector("[name=tipo]:checked") || {}).value === "rub", rub = conRub && f.rub ? f.rub.value : "";
    if (conRub && !rubDe(rub)) return alert("Elige la rúbrica con la que se pone la nota (o crea una).");
    const c = {n, cat: f.cat.value, fecha: /^\d{4}-\d{2}-\d{2}$/.test(f.fecha.value) ? f.fecha.value : "", rub};
    let id = f.dataset.id, abreRub = false;
    if (id === "nueva") { id = "c" + id6(); CU.cols.push({id, ...c}); abreRub = !!rub; }
    else { const col = CU.cols.find(x => x.id === id) || {}; abreRub = !!rub && rubCol(col)?.id !== rub; Object.assign(col, c); if (rub) recalcula(rub); }
    borrCol = null;
    if (abreRub) { formNotas = "llenar:" + id; rubAl = 0; cambio(); return pintar(); }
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
  if (el.id === "cq-pl-pres") { soloPres = el.checked; return; }
  if (el.id === "cq-pl-n") { plN = entre(+el.value || 1, 1, MAXSITIOS); return; }
  if (el.name === "t" && el.closest('[data-cqf="norma"]')) { const f = el.closest("form"), solo = el.value === "fila1" || el.value === "fila2"; normaT = el.value; f.b.hidden = solo; f.querySelector("[data-ncon]").hidden = solo; return; }
  if (el.id === "cq-g-modo") { document.getElementById("cq-g-txt").textContent = el.value === "num" ? "grupos" : "alumnos"; return; }
  if (el.id === "cq-inf-u") { infU = el.value; return pintar(); }
  if (el.id === "cq-inf-de" || el.id === "cq-inf-a") { if (el.id === "cq-inf-de") infDe = el.value; else infA = el.value; document.getElementById("cq-hoja").innerHTML = infModo === "clase" ? informeClase() : informe(infU); return; }
  if (el.id === "cq-ic-que") { franjas().que = el.value; cambio(); return pintaClase(); }
  if (el.closest(".cq-fr")) { franjas().f = leerFranjas(); cambio(); return pintaClase(); }
  if (el.name === "cat" && el.closest('[data-cqf="col"]')) {  /* si la categoría tiene rúbrica, se propone esa */
    const f = el.closest("form"), rid = rubIdCat(catDe(el.value)); if (!rid || !f.rub) return;
    f.querySelector('[name=tipo][value=rub]').checked = true; f.rub.value = rid; f.querySelector(".cq-rubsel").hidden = false; return; }
  if (el.name === "tipo" && el.closest('[data-cqf="col"]')) { el.closest("form").querySelector(".cq-rubsel").hidden = el.value !== "rub"; return; }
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
addEventListener("hashchange", () => { if (!/^#profe-cuaderno/.test(location.hash)) { paraRuido(); if (pendiente) guardar(); formNotas = ""; } if (/^#profe-cuaderno-plano/.test(location.hash)) PF = {g: "", p: {}}; });
/* plano: arrastrar mesas y elementos (ratón y dedo, en «Diseñar el aula»), moverlos con el teclado, y el porqué de cada sitio */
document.addEventListener("pointerdown", e => {
  const el = e.target.closest?.(".cq-plano.diseno [data-arr]"); if (!el || e.button > 0) return;
  const it = itemDe(el.dataset.arr); if (!it) return;
  arr = {el, id: it.id, x0: e.clientX, y0: e.clientY, ix: it.x, iy: it.y, R: el.closest(".cq-plano").getBoundingClientRect(), mov: false, pid: e.pointerId};
  try { el.setPointerCapture(e.pointerId); } catch (er) {}
  e.preventDefault();
});
document.addEventListener("pointermove", e => {
  if (!arr || e.pointerId !== arr.pid) return;
  const dx = e.clientX - arr.x0, dy = e.clientY - arr.y0; if (!arr.mov && Math.hypot(dx, dy) < 4) return;
  const it = itemDe(arr.id); if (!it) return; arr.mov = true; arr.el.classList.add("cq-arrastrando");
  const {W, H} = dimItem(it);
  it.x = r1(entre(arr.ix + dx / arr.R.width * 100, W / 2, 100 - W / 2)); it.y = r1(entre(arr.iy + dy / arr.R.height * 100, H / AR / 2, 100 - H / AR / 2));
  arr.el.style.left = r2(it.x - W / 2) + "%"; arr.el.style.top = r2(it.y - H / AR / 2) + "%";
});
const finArr = e => { if (!arr || e.pointerId !== arr.pid) return; const a = arr; arr = null; if (a.mov) { selArr = a.id; cambio(); } else selArr = selArr === a.id ? "" : a.id;
  pintar(); document.querySelector(`[data-arr="${CSS.escape(a.id)}"]`)?.focus({preventScroll: true}); };
document.addEventListener("pointerup", finArr); document.addEventListener("pointercancel", finArr);
document.addEventListener("keydown", e => {
  const el = e.target.closest?.(".cq-plano.diseno [data-arr]"); if (!el || e.altKey || e.ctrlKey || e.metaKey) return;
  const it = itemDe(el.dataset.arr); if (!it) return;
  const d = e.shiftKey ? 5 : 1, mv = {ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, -d], ArrowDown: [0, d]}[e.key];
  if (mv) { it.x += mv[0]; it.y += mv[1]; encaja(it); cambio(); }
  else if (e.key === "r" || e.key === "R") { it.r = it.r ? 0 : 90; encaja(it); cambio(); }
  else if (e.key === "Enter" || e.key === " ") { selArr = selArr === it.id ? "" : it.id; e.preventDefault(); pintar(); document.querySelector(`[data-arr="${CSS.escape(it.id)}"]`)?.focus(); return; }
  else return;
  e.preventDefault(); selArr = it.id; pintar(); document.querySelector(`[data-arr="${CSS.escape(it.id)}"]`)?.focus();
});
const sitioPr = e => e.target.closest?.(".cq-plano .cq-sitio[data-pr]");
document.addEventListener("pointerover", e => { if (arr || e.pointerType === "touch") return; const s = sitioPr(e); if (s) { tipK = s.dataset.k; tipFijo = false; ponTip(tipK); } });
document.addEventListener("pointerout", e => { const s = sitioPr(e); if (s && !tipFijo && !s.contains(e.relatedTarget)) { tipK = ""; ponTip(""); } });
document.addEventListener("focusin", e => { const s = sitioPr(e); if (s && s.dataset.k !== tipK) { tipK = s.dataset.k; ponTip(tipK); } });
document.addEventListener("focusout", e => { const s = sitioPr(e); if (s && !tipFijo && s.isConnected) { tipK = ""; ponTip(""); } });
document.addEventListener("click", e => { if (tipFijo && !e.target.closest?.(".cq-sitio, [data-cq=pl-ver]")) { tipFijo = false; tipK = ""; ponTip(""); } });
document.addEventListener("toggle", e => { if (e.target.dataset?.det === "roles") rolesAb = e.target.open; }, true);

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
window.LYACuaderno = {render, isCuaderno, avisoTarde, _calc: {media, mediaCat, notaDeber, leerN, datosClase}, _plano: {migrarPlano, generar, geo, resolver, problemas, estado: () => CU && CU.plano}};
})();
