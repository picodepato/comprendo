/* COMPRENDO · «Mis alumnos» del profe y avatar del alumno.
   Rutas (las pinta profe/profe.js dentro del apartado Profe):
   - #profe-clases: tus clases (tarjetas) y «➕ Crear una clase» (solo un botón; al pulsarlo, nombre y código).
   - #profe-clase-<id>: los alumnos de esa clase (foto o avatar, dificultades). Al tocar uno se abre su ficha rápida:
     foto (solo la ve el profe), dificultades (la lista de orientación, alumnos/dificultades.js), «💡 Recomendaciones»,
     «🪄 Adaptar actividades» (ajustes sin IA y pedir una versión con IA) y notas privadas.
   - #mi-avatar (Mi zona, alumnos): el alumno crea su avatar (S.g.av = {e: emoji, c: color, f: fondo}).
   Datos: /api/perfiles (perfil:<alumno> = {dif, adaptar, notas, ajustes}, foto:<alumno>) y /api/admin (clases y alumnos).
   El alumno solo recibe sus dif, adaptar y ajustes (nunca las notas ni la foto). LYAAlumnos.aplicarAjustes() pone en <body>
   las clases aj-<ajuste> del alumno que ha entrado (letra grande, etc.). */
(() => {
const C = () => window.LYACuentas || {};
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
const DF = () => window.LYADificultades || {LISTA: [], recomendaciones: () => [], ajustes: () => ({}), de: () => null};
const esProfe = () => ["profe", "admin"].includes(C().rol);

/* ---------- idioma (el del curso, como el panel) ---------- */
const LG = () => { const l = window.LYA?.S?.learn; return l === "en" || l === "ca" ? l : "es"; };
const TR = {
  en: {"Mis alumnos": "My students", "Mis clases": "My classes", "← Profe": "← Teacher", "Cargando…": "Loading…", "No se ha podido cargar.": "It could not be loaded.",
    "Elige una clase para ver a sus alumnos.": "Choose a class to see its students.", "{0} alumnos": "{0} students", "1 alumno": "1 student", "Código: {0}": "Code: {0}",
    "➕ Crear una clase": "➕ Create a class", "Nombre de la clase": "Class name", "Código para unirse": "Joining code", "Crear": "Create", "Cancelar": "Cancel",
    "Ej. 3ºA Inglés": "E.g. Year 9 English", "✓ Clase creada. Código para tus alumnos: {0}": "✓ Class created. Code for your students: {0}",
    "Todavía no tienes clases. Crea una y da su código a tus alumnos.": "You don't have any classes yet. Create one and give its code to your students.",
    "Todavía no hay alumnos en esta clase. Dales el código «{0}»: lo ponen al crear su cuenta o en «Mi cuenta».": "There are no students in this class yet. Give them the code “{0}”: they enter it when they create their account or in “My account”.",
    "Toca un alumno para ver su ficha: foto, dificultades, recomendaciones, adaptar actividades y notas.": "Tap a student to open their card: photo, difficulties, recommendations, adapting activities and notes.",
    "📷 Poner foto": "📷 Add photo", "📷 Cambiar foto": "📷 Change photo", "Quitar foto": "Remove photo", "La foto solo la ves tú.": "Only you can see the photo.",
    "Dificultades": "Difficulties", "Ninguna marcada": "None ticked", "💡 Recomendaciones": "💡 Recommendations", "🪄 Adaptar actividades": "🪄 Adapt activities",
    "📝 Notas privadas": "📝 Private notes", "Solo las ves tú. El alumno no las ve.": "Only you can see them. The student can't.", "💾 Guardar": "💾 Save", "✓ Guardado": "✓ Saved",
    "⚠ No se ha podido guardar.": "⚠ It could not be saved.", "📊 Ver su progreso": "📊 See their progress", "Marca primero alguna dificultad.": "Tick a difficulty first.",
    "Resumen de las orientaciones para": "Summary of the guidance for", "Cómo ayudar a {0}": "How to help {0}", "En el plano de clase:": "In the seating plan:",
    "primera fila": "front row", "primeras filas": "front rows", "lejos de la ventana y la puerta": "away from the window and the door", "junto a un compañero ayudante": "next to a helper classmate", "junto a un amigo": "next to a friend", "en grupo pequeño": "in a small group",
    "Ajustes al momento (sin IA)": "Instant adjustments (no AI)", "Se aplican a todo lo que haga en la web. Los marcados vienen de sus dificultades; puedes cambiarlos.": "They apply to everything they do on the site. The ticked ones come from their difficulties; you can change them.",
    "🤖 Pedir una versión adaptada con IA": "🤖 Ask for an AI-adapted version", "¿Qué actividad o tema?": "Which activity or topic?", "Qué necesita (opcional)": "What they need (optional)",
    "Se pide como los temas: la prepara Claude y te avisa en «Mis peticiones». Nunca se manda su nombre, solo sus dificultades.": "It is requested like topics: Claude prepares it and you'll see it in “My requests”. Their name is never sent, only their difficulties.",
    "📨 Pedir": "📨 Request", "✓ Pedido. Lo verás en «Mis peticiones».": "✓ Requested. You'll see it in “My requests”.", "⚠ No se ha podido pedir.": "⚠ It could not be requested.",
    "Escribe qué actividad o tema.": "Write which activity or topic.", "Sin clase": "No class",
    "Mi avatar": "My avatar", "Elige tu cara y tu color. Lo verá tu profe en la lista de la clase.": "Choose your face and colour. Your teacher will see it in the class list.", "Cara": "Face", "Color": "Colour", "✓ Avatar guardado": "✓ Avatar saved"},
  ca: {"Mis alumnos": "Els meus alumnes", "Mis clases": "Les meves classes", "← Profe": "← Profe", "Cargando…": "Carregant…", "No se ha podido cargar.": "No s'ha pogut carregar.",
    "Elige una clase para ver a sus alumnos.": "Tria una classe per veure els seus alumnes.", "{0} alumnos": "{0} alumnes", "1 alumno": "1 alumne", "Código: {0}": "Codi: {0}",
    "➕ Crear una clase": "➕ Crear una classe", "Nombre de la clase": "Nom de la classe", "Código para unirse": "Codi per a unir-se", "Crear": "Crear", "Cancelar": "Cancel·lar",
    "Ej. 3ºA Inglés": "Ex. 3rA Anglés", "✓ Clase creada. Código para tus alumnos: {0}": "✓ Classe creada. Codi per als teus alumnes: {0}",
    "Todavía no tienes clases. Crea una y da su código a tus alumnos.": "Encara no tens classes. Crea'n una i dona el codi als teus alumnes.",
    "Todavía no hay alumnos en esta clase. Dales el código «{0}»: lo ponen al crear su cuenta o en «Mi cuenta».": "Encara no hi ha alumnes en aquesta classe. Dona'ls el codi «{0}»: el posen en crear el compte o a «El meu compte».",
    "Toca un alumno para ver su ficha: foto, dificultades, recomendaciones, adaptar actividades y notas.": "Toca un alumne per veure la seua fitxa: foto, dificultats, recomanacions, adaptar activitats i notes.",
    "📷 Poner foto": "📷 Posar foto", "📷 Cambiar foto": "📷 Canviar foto", "Quitar foto": "Llevar foto", "La foto solo la ves tú.": "La foto només la veus tu.",
    "Dificultades": "Dificultats", "Ninguna marcada": "Cap marcada", "💡 Recomendaciones": "💡 Recomanacions", "🪄 Adaptar actividades": "🪄 Adaptar activitats",
    "📝 Notas privadas": "📝 Notes privades", "Solo las ves tú. El alumno no las ve.": "Només les veus tu. L'alumne no les veu.", "💾 Guardar": "💾 Guardar", "✓ Guardado": "✓ Guardat",
    "⚠ No se ha podido guardar.": "⚠ No s'ha pogut guardar.", "📊 Ver su progreso": "📊 Veure el seu progrés", "Marca primero alguna dificultad.": "Marca primer alguna dificultat.",
    "Resumen de las orientaciones para": "Resum de les orientacions per a", "Cómo ayudar a {0}": "Com ajudar {0}", "En el plano de clase:": "En el plànol de classe:",
    "primera fila": "primera fila", "primeras filas": "primeres files", "lejos de la ventana y la puerta": "lluny de la finestra i la porta", "junto a un compañero ayudante": "al costat d'un company ajudant", "junto a un amigo": "al costat d'un amic", "en grupo pequeño": "en grup xicotet",
    "Ajustes al momento (sin IA)": "Ajustos al moment (sense IA)", "Se aplican a todo lo que haga en la web. Los marcados vienen de sus dificultades; puedes cambiarlos.": "S'apliquen a tot el que faça a la web. Els marcats venen de les seues dificultats; els pots canviar.",
    "🤖 Pedir una versión adaptada con IA": "🤖 Demanar una versió adaptada amb IA", "¿Qué actividad o tema?": "Quina activitat o tema?", "Qué necesita (opcional)": "Què necessita (opcional)",
    "Se pide como los temas: la prepara Claude y te avisa en «Mis peticiones». Nunca se manda su nombre, solo sus dificultades.": "Es demana com els temes: la prepara Claude i la veuràs a «Les meues peticions». Mai s'envia el seu nom, només les seues dificultats.",
    "📨 Pedir": "📨 Demanar", "✓ Pedido. Lo verás en «Mis peticiones».": "✓ Demanat. Ho veuràs a «Les meues peticions».", "⚠ No se ha podido pedir.": "⚠ No s'ha pogut demanar.",
    "Escribe qué actividad o tema.": "Escriu quina activitat o tema.", "Sin clase": "Sense classe",
    "Mi avatar": "El meu avatar", "Elige tu cara y tu color. Lo verá tu profe en la lista de la clase.": "Tria la teua cara i el teu color. El veurà el teu profe en la llista de la classe.", "Cara": "Cara", "Color": "Color", "✓ Avatar guardado": "✓ Avatar guardat"}};
const t = (s, ...v) => String((TR[LG()] || {})[s] ?? s).replace(/\{(\d)\}/g, (_, i) => v[+i] ?? "");

const AJ = [["letraGrande", "🔠 Letra grande y más espacio"], ["leerEnVoz", "🔊 Leerle los textos en voz alta"], ["menosPreguntas", "✂️ Menos preguntas"], ["sinTiempo", "⏳ Sin límite de tiempo"],
  ["masTiempo", "⏱️ Más tiempo"], ["pasoAPaso", "🪜 Paso a paso"], ["pistas", "💡 Más pistas"], ["calculadora", "🧮 Calculadora"], ["sinOrtografia", "🔤 Sin contar la ortografía"],
  ["pictos", "🖼️ Pictogramas y dibujos"], ["traductor", "🌍 Traductor"]];
const AJ_EN = {letraGrande: "🔠 Large text and more spacing", leerEnVoz: "🔊 Read texts aloud", menosPreguntas: "✂️ Fewer questions", sinTiempo: "⏳ No time limit", masTiempo: "⏱️ More time",
  pasoAPaso: "🪜 Step by step", pistas: "💡 More hints", calculadora: "🧮 Calculator", sinOrtografia: "🔤 Spelling doesn't count", pictos: "🖼️ Pictograms and pictures", traductor: "🌍 Translator"};
const AJ_CA = {letraGrande: "🔠 Lletra gran i més espai", leerEnVoz: "🔊 Llegir-li els textos en veu alta", menosPreguntas: "✂️ Menys preguntes", sinTiempo: "⏳ Sense límit de temps", masTiempo: "⏱️ Més temps",
  pasoAPaso: "🪜 Pas a pas", pistas: "💡 Més pistes", calculadora: "🧮 Calculadora", sinOrtografia: "🔤 Sense comptar l'ortografia", pictos: "🖼️ Pictogrames i dibuixos", traductor: "🌍 Traductor"};
const nomAj = ([k, n]) => (LG() === "en" ? AJ_EN : LG() === "ca" ? AJ_CA : {})[k] || n;

/* ---------- avatar ---------- */
const CARAS = ["🦊", "🐼", "🐯", "🐸", "🐵", "🐨", "🦁", "🐶", "🐱", "🐰", "🐻", "🐧", "🦄", "🐲", "🐙", "🦖", "👽", "🤖", "👻", "🎃", "😎", "🥷", "🧙", "🦸"];
const COLORES = ["#ff7a59", "#ffb020", "#3ecf8e", "#2bb3c0", "#4f8cff", "#7c5cff", "#e05297", "#8a8f98"];
const avatarHTML = (av, foto, nombre, tam = 56) => foto ? `<img class="al-av" src="${esc(foto)}" alt="" width="${tam}" height="${tam}" style="width:${tam}px;height:${tam}px">`
  : `<span class="al-av" aria-hidden="true" style="width:${tam}px;height:${tam}px;font-size:${Math.round(tam * .55)}px;background:${COLORES.includes(av?.c) ? av.c : "var(--panel2)"}">${av && CARAS.includes(av.e) ? av.e : esc(String(nombre || "?").slice(0, 1).toUpperCase())}</span>`;

/* ---------- datos ---------- */
let P = null, US = [], appEl = null;  /* perfiles de la clase abierta ({perfiles, fotos…}), los alumnos (de /api/admin) y dónde se pinta */
const cargarPerfiles = async g => { const r = await C().api("perfiles?fotos=1&grupo=" + encodeURIComponent(g)).catch(() => ({ok: false})); return r.ok ? r.j : null; };
const datos = async f => { const D = await window.LYAProfe?.datos?.(f); if (D) US = D.usuarios || []; return D; };

/* ---------- #profe-clases ---------- */
const isAl = h => /^profe-clases$/.test(h) || /^profe-clase-.+$/.test(h) || h === "mi-avatar";
async function clases(app) {
  app.innerHTML = `<section class="wrap pf al"><p class="pf-migas"><a href="#profe">${t("← Profe")}</a></p><h1 class="pf-h1">🎒 ${t("Mis alumnos")}</h1><p class="pf-sub">${t("Cargando…")}</p></section>`;
  const D = await datos(true); if (location.hash.slice(1) !== "profe-clases") return;
  if (!D) { app.querySelector(".pf-sub").textContent = t("No se ha podido cargar."); return; }
  const gs = Object.entries(D.grupos || {}), n = id => (D.usuarios || []).filter(u => u.rol !== "profe" && u.grupo === id).length;
  app.innerHTML = `<section class="wrap pf al"><p class="pf-migas"><a href="#profe">${t("← Profe")}</a></p><h1 class="pf-h1">🎒 ${t("Mis alumnos")}</h1>
    <p class="pf-sub">${gs.length ? t("Elige una clase para ver a sus alumnos.") : t("Todavía no tienes clases. Crea una y da su código a tus alumnos.")}</p>
    <div class="al-clases">${gs.map(([id, g]) => { const k = n(id); return `<a class="al-clase" href="#profe-clase-${esc(encodeURIComponent(id))}"><b>🏫 ${esc(g.nombre)}</b><span>${k === 1 ? t("1 alumno") : t("{0} alumnos", k)}</span><small>${t("Código: {0}", esc(g.codigo || "—"))}</small></a>`; }).join("")}</div>
    <p><button class="btn${gs.length ? "" : " main"}" type="button" data-al="nueva">${t("➕ Crear una clase")}</button></p>
    <form class="al-nueva" data-al-form="clase" hidden><label>${t("Nombre de la clase")}<input name="nombre" maxlength="40" required placeholder="${esc(t("Ej. 3ºA Inglés"))}"></label>
      <label>${t("Código para unirse")}<input name="codigo" maxlength="20" required autocapitalize="none" spellcheck="false"></label>
      <p><button class="btn main" type="submit">${t("Crear")}</button> <button class="btn" type="button" data-al="nueva-no">${t("Cancelar")}</button></p></form>
    <p class="ctam" role="status" id="alm"></p></section>`;
}

/* ---------- #profe-clase-<id> ---------- */
async function clase(app, g) {
  app.innerHTML = `<section class="wrap pf al"><p class="pf-migas"><a href="#profe-clases">← ${t("Mis clases")}</a></p><h1 class="pf-h1">🎒 …</h1><p class="pf-sub">${t("Cargando…")}</p></section>`;
  const [D, Pf] = await Promise.all([datos(true), cargarPerfiles(g)]); if (location.hash.slice(1) !== "profe-clase-" + encodeURIComponent(g) && location.hash.slice(1) !== "profe-clase-" + g) return;
  if (!D || !Pf) { app.querySelector(".pf-sub").textContent = t("No se ha podido cargar."); return; }
  P = {...Pf, grupo: g};
  const G = (D.grupos || {})[g] || {nombre: (Pf.clases || {})[g] || g};
  const us = (D.usuarios || []).filter(u => u.rol !== "profe" && u.grupo === g).sort((a, b) => a.usuario.localeCompare(b.usuario));
  app.innerHTML = `<section class="wrap pf al"><p class="pf-migas"><a href="#profe-clases">← ${t("Mis clases")}</a></p><h1 class="pf-h1">🎒 ${esc(G.nombre)}</h1>
    <p class="pf-sub">${us.length ? t("Toca un alumno para ver su ficha: foto, dificultades, recomendaciones, adaptar actividades y notas.") : t("Todavía no hay alumnos en esta clase. Dales el código «{0}»: lo ponen al crear su cuenta o en «Mi cuenta».", esc(G.codigo || ""))}</p>
    <div class="al-lista">${us.map(u => tarjeta(u)).join("")}</div></section>`;
}
const tarjeta = u => { const p = P.perfiles[u.usuario] || {}, difs = (p.dif || []).filter(k => k !== "normal");
  return `<button type="button" class="al-al" data-al-ficha="${esc(u.usuario)}">${avatarHTML(u.av, P.fotos?.[u.usuario], u.usuario)}<span class="al-nom"><b>${esc(u.usuario)}</b>
    <span class="al-tags">${difs.map(k => { const d = DF().de(k); return `<span class="al-tag" title="${esc(d?.n || k)}">${d ? d.ic + " " + esc(d.n.replace(/ \(.*\)$/, "")) : esc(k)}</span>`; }).join("")}${p.notas ? `<span class="al-tag">📝</span>` : ""}</span></span></button>`; };

/* ---------- ficha rápida de un alumno (ventana) ---------- */
async function ficha(u) {
  const ui = C().ui; if (!ui) return;
  if (!P || !(P.alumnos || []).includes(u)) { ui.ventana(`<h2>👤 ${esc(u)}</h2><p class="ctas">${t("Cargando…")}</p>`); const g = (await datos())?.usuarios?.find(x => x.usuario === u)?.grupo; P = {...(await cargarPerfiles(g || "") || {perfiles: {}}), grupo: g}; }
  const p = (P.perfiles || {})[u] || {}, foto = P.fotos?.[u], av = ((await datos())?.usuarios || []).find(x => x.usuario === u)?.av;
  const dif = new Set(p.dif || []);
  ui.ventana(`<div class="al-f" data-al-u="${esc(u)}"><div class="al-fcab">${avatarHTML(av, foto, u, 72)}<div><h2>👤 ${esc(u)}</h2>
      <p class="al-fbt"><label class="btn">${foto ? t("📷 Cambiar foto") : t("📷 Poner foto")}<input type="file" accept="image/*" data-al-foto hidden></label>${foto ? ` <button type="button" class="ctal" data-al="foto-no">${t("Quitar foto")}</button>` : ""}</p>
      <small class="ctas">${t("La foto solo la ves tú.")}</small></div></div>
    <details class="al-dd" open><summary><b>🧩 ${t("Dificultades")}</b> <span class="al-dsum">${dif.size ? [...dif].map(k => DF().de(k)?.ic || "").join(" ") : t("Ninguna marcada")}</span></summary>
      <div class="al-chk">${DF().LISTA.filter(d => d.k !== "normal").map(d => `<label title="${esc(d.d)}"><input type="checkbox" name="dif" value="${d.k}"${dif.has(d.k) ? " checked" : ""}> ${d.ic} ${esc(d.n)}</label>`).join("")}</div></details>
    <p class="al-fbt"><button type="button" class="btn" data-al="rec">${t("💡 Recomendaciones")}</button> <button type="button" class="btn" data-al="adaptar">${t("🪄 Adaptar actividades")}</button> <a class="btn" href="#profe-alumno-${esc(encodeURIComponent(u))}" data-al="progreso">${t("📊 Ver su progreso")}</a></p>
    <div data-al-zona></div>
    <label class="al-notas"><b>${t("📝 Notas privadas")}</b> <small class="ctas">${t("Solo las ves tú. El alumno no las ve.")}</small><textarea name="notas" rows="3" maxlength="600">${esc(p.notas || "")}</textarea></label>
    <p><button type="button" class="btn main" data-al="guardar">${t("💾 Guardar")}</button> <span class="ctam" role="status" data-al-msg></span></p></div>`);
  C().ui.dlg?.classList.add("ancha");
}
const fichaEl = () => C().ui?.dlg?.querySelector("[data-al-u]");
const difsMarcadas = f => [...f.querySelectorAll("[name=dif]:checked")].map(x => x.value);
function recomendaciones(f) {
  const ks = difsMarcadas(f), z = f.querySelector("[data-al-zona]");
  if (!ks.length) { z.innerHTML = `<p class="ctam">${t("Marca primero alguna dificultad.")}</p>`; return; }
  const sitio = DF().LISTA.filter(d => ks.includes(d.k)).map(d => d.plano).filter(x => x && Object.keys(x).length).map(x => [x.fila === 1 ? t("primera fila") : x.fila ? t("primeras filas") : "", (x.lejos || []).length ? t("lejos de la ventana y la puerta") : "", x.junto === "ayudante" ? t("junto a un compañero ayudante") : x.junto === "amigo" ? t("junto a un amigo") : "", x.grupo ? t("en grupo pequeño") : ""].filter(Boolean)).flat();
  z.innerHTML = `<section class="al-rec"><h3>💡 ${t("Cómo ayudar a {0}", esc(f.dataset.alU))}</h3><p class="ctas">${t("Resumen de las orientaciones para")}: ${DF().recomendaciones(ks).map(d => d.ic + " " + esc(d.n)).join(", ")}</p>
    ${DF().recomendaciones(ks).filter(d => d.rec.length).map(d => `<h4>${d.ic} ${esc(d.n)}</h4><ul>${d.rec.map(r => `<li>${esc(r)}</li>`).join("")}</ul>`).join("")}
    ${sitio.length ? `<p><b>🪑 ${t("En el plano de clase:")}</b> ${esc([...new Set(sitio)].join(", "))}.</p>` : ""}</section>`;
}
function adaptar(f) {
  const ks = difsMarcadas(f), u = f.dataset.alU, p = (P.perfiles || {})[u] || {}, sug = DF().ajustes(ks), tiene = Object.keys(p.ajustes || {}).length ? p.ajustes : sug;
  f.querySelector("[data-al-zona]").innerHTML = `<section class="al-rec"><h3>🪄 ${t("Ajustes al momento (sin IA)")}</h3><p class="ctas">${t("Se aplican a todo lo que haga en la web. Los marcados vienen de sus dificultades; puedes cambiarlos.")}</p>
    <div class="al-chk">${AJ.map(a => `<label><input type="checkbox" name="aj" value="${a[0]}"${tiene[a[0]] ? " checked" : ""}> ${esc(nomAj(a))}</label>`).join("")}</div>
    <h3>${t("🤖 Pedir una versión adaptada con IA")}</h3><p class="ctas">${t("Se pide como los temas: la prepara Claude y te avisa en «Mis peticiones». Nunca se manda su nombre, solo sus dificultades.")}</p>
    <label class="al-notas">${t("¿Qué actividad o tema?")}<input name="ia-act" maxlength="80" placeholder="Lectura «El juego» A1 · Mates 1.º ESO tema 2…"></label>
    <label class="al-notas">${t("Qué necesita (opcional)")}<textarea name="ia-notas" rows="2" maxlength="600"></textarea></label>
    <p><button type="button" class="btn" data-al="pedir-ia">${t("📨 Pedir")}</button> <span class="ctam" role="status" data-al-ia></span></p></section>`;
}
async function guardar(f) {
  const u = f.dataset.alU, p = (P.perfiles || {})[u] || {}, m = f.querySelector("[data-al-msg]");
  const ajs = f.querySelectorAll("[name=aj]"), ajustes = ajs.length ? Object.fromEntries([...ajs].filter(x => x.checked).map(x => [x.value, true])) : (p.ajustes || {});
  const datosP = {dif: difsMarcadas(f), adaptar: p.adaptar || {temas: true}, notas: f.querySelector("[name=notas]").value, ajustes};
  m.textContent = t("Cargando…");
  const r = await C().api("perfiles", "POST", {accion: "perfil", usuario: u, ...datosP}).catch(() => ({ok: false}));
  m.textContent = r.ok ? t("✓ Guardado") : t("⚠ No se ha podido guardar.");
  if (r.ok) { P.perfiles[u] = {...p, ...datosP}; refrescarTarjeta(u); }
}
async function pedirIA(f) {
  const u = f.dataset.alU, act = f.querySelector("[name=ia-act]").value.trim(), m = f.querySelector("[data-al-ia]"), ks = difsMarcadas(f);
  if (!act) { m.textContent = t("Escribe qué actividad o tema."); return; }
  const nombres = ks.map(k => DF().de(k)?.n || k), notas = f.querySelector("[name=ia-notas]").value.trim();
  const texto = `Adaptar «${act}» para un alumno con: ${nombres.join(", ") || "sin dificultades marcadas"}.\nRecomendaciones de orientación: ${DF().recomendaciones(ks).flatMap(d => d.rec).slice(0, 12).join(" ")}\n${notas ? "Lo que pide el profe: " + notas : ""}`;
  m.textContent = t("Cargando…");
  const r = await C().api("temas", "POST", {accion: "pedir", tipo: "adaptacion", curso: "Adaptación", asignatura: act.slice(0, 50), titulo: ("Adaptar: " + act).slice(0, 80), alumnado: nombres, notas, texto}).catch(() => ({ok: false}));
  const r2 = r.ok ? await C().api("temas", "POST", {accion: "enviar", id: r.j.id}).catch(() => ({ok: false})) : r;
  m.textContent = r2.ok ? t("✓ Pedido. Lo verás en «Mis peticiones».") : t("⚠ No se ha podido pedir.");
}
function refrescarTarjeta(u) { const b = document.querySelector(`[data-al-ficha="${CSS.escape(u)}"]`); if (b) b.outerHTML = tarjeta(US.find(z => z.usuario === u) || {usuario: u}); }

/* foto: se recorta en cuadrado y se reduce a 128 px (JPEG) en el navegador; solo se sube la miniatura */
const miniatura = file => new Promise((ok, mal) => { const img = new Image(), url = URL.createObjectURL(file);
  img.onload = () => { const c = document.createElement("canvas"), n = 128, s = Math.min(img.width, img.height); c.width = c.height = n;
    c.getContext("2d").drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, n, n); URL.revokeObjectURL(url);
    let q = .8, d = c.toDataURL("image/jpeg", q); while (d.length > 23000 && q > .3) { q -= .15; d = c.toDataURL("image/jpeg", q); } ok(d); };
  img.onerror = () => { URL.revokeObjectURL(url); mal(); }; img.src = url; });
async function ponerFoto(f, file) {
  const u = f.dataset.alU, m = f.querySelector("[data-al-msg]");
  let d = ""; if (file) { try { d = await miniatura(file); } catch (e) { m.textContent = t("⚠ No se ha podido guardar."); return; } }
  const r = await C().api("perfiles", "POST", {accion: "foto", usuario: u, foto: d}).catch(() => ({ok: false}));
  if (!r.ok) { m.textContent = t("⚠ No se ha podido guardar."); return; }
  P.fotos ||= {}; if (d) P.fotos[u] = d; else delete P.fotos[u];
  refrescarTarjeta(u); await ficha(u); fichaEl()?.querySelector("[data-al-msg]") && (fichaEl().querySelector("[data-al-msg]").textContent = t("✓ Guardado"));
}

/* ---------- #mi-avatar (alumno) ---------- */
function miAvatar(el) {
  const S = window.LYA?.S; const av = (S && S.g && S.g.av) || {e: CARAS[0], c: COLORES[4]};
  el.innerHTML = `<section class="wrap nvhub al"><h1>🙂 ${t("Mi avatar")}</h1><p class="nvsub">${t("Elige tu cara y tu color. Lo verá tu profe en la lista de la clase.")}</p>
    <p class="al-avgr" data-al-prev>${avatarHTML(av, null, "", 120)}</p>
    <h3>${t("Cara")}</h3><div class="al-caras">${CARAS.map(e => `<button type="button" class="al-cara" data-al-cara="${e}" aria-pressed="${av.e === e}">${e}</button>`).join("")}</div>
    <h3>${t("Color")}</h3><div class="al-caras">${COLORES.map(c => `<button type="button" class="al-color" data-al-color="${c}" aria-pressed="${av.c === c}" style="background:${c}" aria-label="${c}"></button>`).join("")}</div>
    <p class="ctam" role="status" data-al-avm></p></section>`;
}
function guardarAvatar(cambio) {
  const L = window.LYA, S = L?.S; if (!S) return;
  S.g ||= {}; S.g.av = {...(S.g.av || {e: CARAS[0], c: COLORES[4]}), ...cambio};
  try { L.save?.(); } catch (e) {}
  const el = document.querySelector(".al"); if (!el) return;
  el.querySelector("[data-al-prev]").innerHTML = avatarHTML(S.g.av, null, "", 120);
  el.querySelectorAll("[data-al-cara]").forEach(b => b.setAttribute("aria-pressed", b.dataset.alCara === S.g.av.e));
  el.querySelectorAll("[data-al-color]").forEach(b => b.setAttribute("aria-pressed", b.dataset.alColor === S.g.av.c));
  el.querySelector("[data-al-avm]").textContent = t("✓ Avatar guardado");
}

/* ---------- ajustes del alumno que ha entrado: clases en <body> ---------- */
async function aplicarAjustes() {
  if (C().rol !== "alumno" || !window.LYAPerfiles?.mio) return;
  const p = await LYAPerfiles.mio().catch(() => null), aj = (p && p.ajustes) || {};
  for (const [k] of AJ) document.body.classList.toggle("aj-" + k, !!aj[k]);
}

/* ---------- eventos ---------- */
document.addEventListener("click", e => {
  const a = e.target.closest("[data-al]"), fc = e.target.closest("[data-al-ficha]"), cara = e.target.closest("[data-al-cara]"), col = e.target.closest("[data-al-color]");
  if (fc) return ficha(fc.dataset.alFicha);
  if (cara) return guardarAvatar({e: cara.dataset.alCara});
  if (col) return guardarAvatar({c: col.dataset.alColor});
  if (!a) return;
  const k = a.dataset.al, f = fichaEl();
  if (k === "nueva") { a.hidden = true; const fm = document.querySelector("[data-al-form=clase]"); fm.hidden = false; fm.nombre.focus(); }
  else if (k === "nueva-no") { document.querySelector("[data-al-form=clase]").hidden = true; document.querySelector("[data-al=nueva]").hidden = false; }
  else if (k === "progreso") C().ui?.cerrar?.();
  else if (!f) return;
  else if (k === "rec") recomendaciones(f);
  else if (k === "adaptar") adaptar(f);
  else if (k === "guardar") guardar(f);
  else if (k === "pedir-ia") pedirIA(f);
  else if (k === "foto-no") ponerFoto(f, null);
});
document.addEventListener("change", e => {
  if (e.target.matches?.("[data-al-foto]") && e.target.files[0]) ponerFoto(fichaEl(), e.target.files[0]);
  if (e.target.matches?.("[name=dif]") && fichaEl()) { const s = fichaEl().querySelector(".al-dsum"), ks = difsMarcadas(fichaEl()); s.textContent = ks.length ? ks.map(k => DF().de(k)?.ic || "").join(" ") : t("Ninguna marcada"); }
});
document.addEventListener("input", e => {
  const fm = e.target.closest?.("[data-al-form=clase]"); if (!fm) return;
  if (e.target.name === "codigo") e.target.dataset.tocado = "1";
  if (e.target.name === "nombre" && !fm.codigo.dataset.tocado) fm.codigo.value = e.target.value.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9ñ]+/g, "-").replace(/^-|-$/g, "").slice(0, 20);
});
document.addEventListener("submit", async e => {
  const fm = e.target.closest?.("[data-al-form=clase]"); if (!fm) return;
  e.preventDefault(); const m = document.getElementById("alm"), b = fm.querySelector("[type=submit]"); b.disabled = true;
  const r = await C().api("admin", "POST", {accion: "grupo_crear", nombre: fm.nombre.value, codigo: fm.codigo.value}).catch(() => ({ok: false, j: {}}));
  b.disabled = false;
  if (!r.ok) { m.textContent = r.j?.error === "codigo_ocupado" ? "⚠ " + (LG() === "en" ? "Another class already uses that code." : LG() === "ca" ? "Aquest codi ja l'usa una altra classe." : "Ese código ya lo usa otra clase.") : t("⚠ No se ha podido guardar."); return; }
  window.LYAProfe?.recargar?.(); await clases(appEl);
  const m2 = document.getElementById("alm"); if (m2) m2.textContent = t("✓ Clase creada. Código para tus alumnos: {0}", r.j.codigo);
});

function render(app) {
  appEl = app; const h = location.hash.slice(1);
  if (h === "mi-avatar") return miAvatar(app);
  if (!esProfe()) { app.innerHTML = `<section class="wrap pf"><h1 class="pf-h1">🎒 ${t("Mis alumnos")}</h1></section>`; return; }
  const m = h.match(/^profe-clase-(.+)$/);
  return m ? clase(app, decodeURIComponent(m[1])) : clases(app);
}
window.LYAAlumnos = {isAl, render, ficha, avatarHTML, aplicarAjustes, miAvatar, t};
/* el alumno que ha entrado: sus ajustes (cuentas.js carga la sesión al abrir la web) */
setTimeout(aplicarAjustes, 1500); setTimeout(aplicarAjustes, 5000);
})();
