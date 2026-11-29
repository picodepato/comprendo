/* COMPRENDO · Herramientas de clase del profe, para la pantalla de clase (#profe-herramientas, #profe-herramientas-<herramienta>).
   - ruleta:  gira una ruleta con los nombres de una clase (/api/admin + los nombres del cuaderno) o con una lista propia;
              puede quitar de la ruleta al que sale. Lienzo (canvas) con animación; pantalla completa.
   - turno:   turno de palabra: el profe toca los nombres de los que quieren hablar; quién habla, quién va después,
              tiempo por turno (opcional) y cuántas veces ha hablado cada uno en esta sesión (para repartir la participación).
   - pizarra: pizarra a pantalla completa (lápiz, colores, grosor, goma, deshacer, borrar todo, texto, fondo blanco/cuadros/
              líneas, ratón y dedo con pointer events) y «Guardar PNG» (se descarga; no se sube a ningún sitio).
   - rutinas: agenda visual con pictogramas (ARASAAC: api.arasaac.org para buscar, static.arasaac.org para la imagen; si no hay
              internet o no lo encuentra, un emoji). Varias rutinas; se guardan en este aparato (localStorage) y en la cuenta
              (LYA.S.herrRut, que se sube con el progreso).
   Las herramientas que ya había (alumno al azar, grupos, temporizador, ruido) están en el cuaderno (#profe-cuaderno-herramientas):
   aquí solo se enlazan. Nunca se manda ningún nombre de alumno fuera: a ARASAAC solo van las palabras de los pasos.
   Idioma: el del profe (como profe/profe.js), un solo idioma. Ver README «Herramientas de clase». */
(() => {
const C = () => window.LYACuentas || {}, P = () => window.LYAProfe || {};
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const store = {get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }};
const $ = id => document.getElementById(id);
const id6 = () => Math.random().toString(36).slice(2, 8);

/* ---------- idioma ---------- */
const TR = {
  en: {"🧰 Herramientas de clase": "🧰 Classroom tools", "← Mi clase": "← My class", "← Herramientas": "← Tools", "Para proyectar en la pantalla de clase.": "To show on the classroom screen.",
    "Ruleta": "Wheel", "Gira la ruleta con los nombres de la clase o con tu propia lista.": "Spin the wheel with your class's names or your own list.",
    "Turno de palabra": "Speaking turns", "Cola de los que quieren hablar, con tiempo y recuento de turnos.": "Queue of who wants to speak, with a timer and a turn count.",
    "Pizarra": "Whiteboard", "Dibuja y escribe en grande: lápiz, colores, goma y texto.": "Draw and write big: pen, colours, eraser and text.",
    "Rutinas con pictogramas": "Routines with pictograms", "La agenda del día en tarjetas con pictogramas, paso a paso.": "The day's agenda on picture cards, step by step.",
    "También en el cuaderno de clase": "Also in the class notebook", "🎲 Alumno al azar": "🎲 Random student", "👥 Hacer grupos": "👥 Make groups", "⏱️ Temporizador": "⏱️ Timer", "🔊 Medidor de ruido": "🔊 Noise meter",
    "⛶ Pantalla completa": "⛶ Full screen", "Cargando…": "Loading…", "Solo para profes.": "Teachers only.",
    "¿Con quién?": "Who?", "✍️ Mi propia lista": "✍️ My own list", "Uno por línea": "One per line", "Escribe un nombre o una pregunta por línea.": "Write one name or question per line.",
    "Esta clase aún no tiene alumnos.": "This class has no students yet.", "🎡 ¡Girar!": "🎡 Spin!", "Quitar de la ruleta al que salga": "Remove whoever comes up from the wheel",
    "Quedan {0}": "{0} left", "Ya han salido:": "Already out:", "↺ Volver a ponerlos todos": "↺ Put them all back", "¿Quién será?": "Who will it be?", "No queda nadie en la ruleta.": "There's nobody left on the wheel.",
    "Habla ahora": "Speaking now", "Nadie": "Nobody", "Después": "Next", "Nadie en la cola. Toca los nombres de los que levantan la mano.": "Nobody in the queue. Tap the names of those who raise their hand.",
    "▶️ Siguiente turno": "▶️ Next turn", "⏹ Terminar turno": "⏹ End turn", "🧹 Vaciar la cola": "🧹 Clear the queue", "Tiempo por turno": "Time per turn", "Sin tiempo": "No timer",
    "{0} s": "{0} s", "{0} min": "{0} min", "⏰ ¡Se acabó el tiempo!": "⏰ Time's up!", "Toca un nombre para ponerlo en la cola (otra vez para quitarlo).": "Tap a name to add it to the queue (again to take it out).",
    "Turnos en esta sesión": "Turns this session", "En verde, los que menos han hablado.": "In green, those who have spoken least.", "↺ Poner a cero": "↺ Reset to zero", "quitar": "remove",
    "✏️ Lápiz": "✏️ Pen", "🧽 Goma": "🧽 Eraser", "🔤 Texto": "🔤 Text", "Grosor": "Thickness", "Color": "Colour", "↶ Deshacer": "↶ Undo", "🗑 Borrar todo": "🗑 Clear all", "Fondo": "Background",
    "Blanco": "White", "Cuadros": "Grid", "Líneas": "Lines", "💾 Guardar PNG": "💾 Save PNG", "Escribe y pulsa Intro": "Type and press Enter", "Se descarga en este aparato; no se sube a ningún sitio.": "It downloads to this device; nothing is uploaded.",
    "Mis rutinas": "My routines", "➕ Nueva rutina": "➕ New routine", "Ahora": "Now", "◀ Anterior": "◀ Previous", "✓ Hecho": "✓ Done", "Siguiente ▶": "Next ▶", "↺ Empezar de nuevo": "↺ Start again", "✏️ Editar": "✏️ Edit",
    "¡Rutina terminada! 🎉": "Routine finished! 🎉", "Paso {0} de {1}": "Step {0} of {1}", "Nombre de la rutina": "Routine name", "Pasos": "Steps", "Añadir un paso": "Add a step", "Pasos listos:": "Ready-made steps:",
    "Otro paso…": "Another step…", "➕ Añadir": "➕ Add", "💾 Guardar": "💾 Save", "Cancelar": "Cancel", "🗑 Borrar la rutina": "🗑 Delete routine", "¿Seguro? Pulsa otra vez": "Sure? Tap again",
    "🔍 Pictograma": "🔍 Pictogram", "Buscando…": "Searching…", "No se ha encontrado (o no hay internet): se usa el emoji.": "Not found (or no internet): the emoji is used.", "😀 Usar el emoji": "😀 Use the emoji",
    "Subir": "Move up", "Bajar": "Move down", "Quitar": "Remove", "Emoji": "Emoji", "Texto del paso": "Step text", "La rutina necesita al menos un paso.": "The routine needs at least one step.",
    "✓ Guardada en este aparato y en tu cuenta.": "✓ Saved on this device and in your account.", "✓ Guardada en este aparato.": "✓ Saved on this device.", "Todavía no tienes rutinas.": "You don't have any routines yet.",
    "Mi rutina": "My routine", "Rutina de la mañana": "Morning routine", "Pictogramas: Sergio Palao. ARASAAC (arasaac.org). Licencia CC BY-NC-SA": "Pictograms: Sergio Palao. ARASAAC (arasaac.org). Licence CC BY-NC-SA",
    "entrar": "come in", "saludar": "say hello", "sentarse": "sit down", "asamblea": "circle time", "leer": "read", "escribir": "write", "matemáticas": "maths", "recreo": "break time", "almorzar": "snack",
    "lavarse las manos": "wash hands", "ir al baño": "toilet", "música": "music", "dibujar": "draw", "educación física": "PE", "ordenador": "computer", "trabajar en grupo": "group work", "silencio": "silence",
    "escuchar": "listen", "relajarse": "relax", "deberes": "homework", "recoger": "tidy up", "comer": "lunch", "examen": "test", "ir a casa": "go home", "despedirse": "say goodbye"},
  ca: {"🧰 Herramientas de clase": "🧰 Eines de classe", "← Mi clase": "← La meva classe", "← Herramientas": "← Eines", "Para proyectar en la pantalla de clase.": "Per projectar a la pantalla de classe.",
    "Ruleta": "Ruleta", "Gira la ruleta con los nombres de la clase o con tu propia lista.": "Gira la ruleta amb els noms de la classe o amb la teva llista.",
    "Turno de palabra": "Torn de paraula", "Cola de los que quieren hablar, con tiempo y recuento de turnos.": "Cua dels qui volen parlar, amb temps i recompte de torns.",
    "Pizarra": "Pissarra", "Dibuja y escribe en grande: lápiz, colores, goma y texto.": "Dibuixa i escriu en gran: llapis, colors, goma i text.",
    "Rutinas con pictogramas": "Rutines amb pictogrames", "La agenda del día en tarjetas con pictogramas, paso a paso.": "L'agenda del dia en targetes amb pictogrames, pas a pas.",
    "También en el cuaderno de clase": "També al quadern de classe", "🎲 Alumno al azar": "🎲 Alumne a l'atzar", "👥 Hacer grupos": "👥 Fer grups", "⏱️ Temporizador": "⏱️ Temporitzador", "🔊 Medidor de ruido": "🔊 Mesurador de soroll",
    "⛶ Pantalla completa": "⛶ Pantalla completa", "Cargando…": "Carregant…", "Solo para profes.": "Només per a profes.",
    "¿Con quién?": "Amb qui?", "✍️ Mi propia lista": "✍️ La meva llista", "Uno por línea": "Un per línia", "Escribe un nombre o una pregunta por línea.": "Escriu un nom o una pregunta per línia.",
    "Esta clase aún no tiene alumnos.": "Aquesta classe encara no té alumnes.", "🎡 ¡Girar!": "🎡 Gira!", "Quitar de la ruleta al que salga": "Treure de la ruleta qui surti",
    "Quedan {0}": "En queden {0}", "Ya han salido:": "Ja han sortit:", "↺ Volver a ponerlos todos": "↺ Tornar a posar-los tots", "¿Quién será?": "Qui serà?", "No queda nadie en la ruleta.": "No queda ningú a la ruleta.",
    "Habla ahora": "Ara parla", "Nadie": "Ningú", "Después": "Després", "Nadie en la cola. Toca los nombres de los que levantan la mano.": "Ningú a la cua. Toca els noms dels qui aixequen la mà.",
    "▶️ Siguiente turno": "▶️ Torn següent", "⏹ Terminar turno": "⏹ Acabar el torn", "🧹 Vaciar la cola": "🧹 Buidar la cua", "Tiempo por turno": "Temps per torn", "Sin tiempo": "Sense temps",
    "{0} s": "{0} s", "{0} min": "{0} min", "⏰ ¡Se acabó el tiempo!": "⏰ S'ha acabat el temps!", "Toca un nombre para ponerlo en la cola (otra vez para quitarlo).": "Toca un nom per posar-lo a la cua (una altra vegada per treure'l).",
    "Turnos en esta sesión": "Torns en aquesta sessió", "En verde, los que menos han hablado.": "En verd, els qui menys han parlat.", "↺ Poner a cero": "↺ Posar a zero", "quitar": "treure",
    "✏️ Lápiz": "✏️ Llapis", "🧽 Goma": "🧽 Goma", "🔤 Texto": "🔤 Text", "Grosor": "Gruix", "Color": "Color", "↶ Deshacer": "↶ Desfer", "🗑 Borrar todo": "🗑 Esborrar-ho tot", "Fondo": "Fons",
    "Blanco": "Blanc", "Cuadros": "Quadres", "Líneas": "Línies", "💾 Guardar PNG": "💾 Desar PNG", "Escribe y pulsa Intro": "Escriu i prem Retorn", "Se descarga en este aparato; no se sube a ningún sitio.": "Es descarrega en aquest aparell; no es puja enlloc.",
    "Mis rutinas": "Les meves rutines", "➕ Nueva rutina": "➕ Rutina nova", "Ahora": "Ara", "◀ Anterior": "◀ Anterior", "✓ Hecho": "✓ Fet", "Siguiente ▶": "Següent ▶", "↺ Empezar de nuevo": "↺ Tornar a començar", "✏️ Editar": "✏️ Editar",
    "¡Rutina terminada! 🎉": "Rutina acabada! 🎉", "Paso {0} de {1}": "Pas {0} de {1}", "Nombre de la rutina": "Nom de la rutina", "Pasos": "Passos", "Añadir un paso": "Afegir un pas", "Pasos listos:": "Passos preparats:",
    "Otro paso…": "Un altre pas…", "➕ Añadir": "➕ Afegir", "💾 Guardar": "💾 Desar", "Cancelar": "Cancel·lar", "🗑 Borrar la rutina": "🗑 Esborrar la rutina", "¿Seguro? Pulsa otra vez": "Segur? Prem una altra vegada",
    "🔍 Pictograma": "🔍 Pictograma", "Buscando…": "Cercant…", "No se ha encontrado (o no hay internet): se usa el emoji.": "No s'ha trobat (o no hi ha internet): s'usa l'emoji.", "😀 Usar el emoji": "😀 Usar l'emoji",
    "Subir": "Pujar", "Bajar": "Baixar", "Quitar": "Treure", "Emoji": "Emoji", "Texto del paso": "Text del pas", "La rutina necesita al menos un paso.": "La rutina necessita almenys un pas.",
    "✓ Guardada en este aparato y en tu cuenta.": "✓ Desada en aquest aparell i al teu compte.", "✓ Guardada en este aparato.": "✓ Desada en aquest aparell.", "Todavía no tienes rutinas.": "Encara no tens rutines.",
    "Mi rutina": "La meva rutina", "Rutina de la mañana": "Rutina del matí", "Pictogramas: Sergio Palao. ARASAAC (arasaac.org). Licencia CC BY-NC-SA": "Pictogrames: Sergio Palao. ARASAAC (arasaac.org). Llicència CC BY-NC-SA",
    "entrar": "entrar", "saludar": "saludar", "sentarse": "seure", "asamblea": "assemblea", "leer": "llegir", "escribir": "escriure", "matemáticas": "matemàtiques", "recreo": "pati", "almorzar": "esmorzar",
    "lavarse las manos": "rentar-se les mans", "ir al baño": "anar al lavabo", "música": "música", "dibujar": "dibuixar", "educación física": "educació física", "ordenador": "ordinador", "trabajar en grupo": "treballar en grup", "silencio": "silenci",
    "escuchar": "escoltar", "relajarse": "relaxar-se", "deberes": "deures", "recoger": "recollir", "comer": "dinar", "examen": "examen", "ir a casa": "anar a casa", "despedirse": "acomiadar-se"}
};
const LG = () => { try { const l = window.LYA && window.LYA.S && window.LYA.S.learn; return l === "en" || l === "ca" ? l : "es"; } catch (e) { return "es"; } };
const t = (s, ...v) => String((TR[LG()] || {})[s] ?? s).replace(/\{(\d)\}/g, (_, i) => v[+i] ?? "");
const esProfe = () => ["profe", "admin"].includes(C().rol);

const HERR = [["ruleta", "🎡", "Ruleta", "Gira la ruleta con los nombres de la clase o con tu propia lista."],
  ["turno", "🙋", "Turno de palabra", "Cola de los que quieren hablar, con tiempo y recuento de turnos."],
  ["pizarra", "📝", "Pizarra", "Dibuja y escribe en grande: lápiz, colores, goma y texto."],
  ["rutinas", "🔔", "Rutinas con pictogramas", "La agenda del día en tarjetas con pictogramas, paso a paso."]];
const isHerr = h => /^profe-herramientas(-(ruleta|turno|pizarra|rutinas))?$/.test(h);
let appEl = null, raf = 0, tick = 0;

/* ---------- piezas comunes ---------- */
const cab = (ic, tit, sub = "") => `<p class="pf-migas"><a href="#profe-herramientas">${t("← Herramientas")}</a></p><h1 class="pf-h1">${ic} ${t(tit)}</h1>${sub ? `<p class="pf-sub">${sub}</p>` : ""}`;
const btnPantalla = id => `<button class="btn" type="button" data-hr="pantalla" data-t="${id}">${t("⛶ Pantalla completa")}</button>`;
function pantalla(id) {
  const el = $(id); if (!el) return;
  try { if (document.fullscreenElement) document.exitFullscreen(); else el.requestFullscreen?.().catch(() => {}); } catch (e) {}
}
function parar() { cancelAnimationFrame(raf); raf = 0; clearInterval(tick); tick = 0; if (R.girando) { R.girando = false; } }

/* las clases del profe y sus alumnos (con el nombre que el profe puso en el cuaderno, si lo hay) */
let D = null; const NOMS = {};
async function clases() { try { D = await P().datos?.(); } catch (e) { D = null; } return D ? Object.entries(D.grupos || {}) : []; }
async function alumnosDe(g) {
  if (NOMS[g]) return NOMS[g];
  if (!D) await clases(); if (!D) return [];
  let nom = {}; try { const r = await C().api("admin?t=cuaderno&g=" + encodeURIComponent(g)); if (r.ok) nom = (r.j.cuaderno || {}).nom || {}; } catch (e) {}
  return NOMS[g] = D.usuarios.filter(u => u.rol !== "profe" && u.grupo === g).map(u => ({id: u.usuario, n: nom[u.usuario] || u.usuario})).sort((a, b) => a.n.localeCompare(b.n, "es"));
}
const deLista = txt => [...new Set(String(txt || "").split("\n").map(s => s.trim().slice(0, 60)).filter(Boolean))].slice(0, 80).map(n => ({id: "l:" + n, n}));
/* «¿Con quién?»: una clase o una lista propia (S = estado de la herramienta: g, lista) */
function fuenteHTML(k, S, gs) {
  return `<div class="hr-fuente"><label>${t("¿Con quién?")} <select data-hr-g="${k}"><option value="">${t("✍️ Mi propia lista")}</option>${gs.map(([id, g]) => `<option value="${esc(id)}"${id === S.g ? " selected" : ""}>${esc(g.nombre)}</option>`).join("")}</select></label>
    <textarea data-hr-lista="${k}" rows="4" placeholder="${t("Uno por línea")}" aria-label="${t("Escribe un nombre o una pregunta por línea.")}"${S.g ? " hidden" : ""}>${esc(S.lista)}</textarea></div>`;
}
async function cargarFuente(S, gs) {
  if (S.g === null) { const c = store.get("lyaProfeClase") || ""; S.g = gs.some(([id]) => id === c) ? c : gs.length ? gs[0][0] : ""; }
  if (S.g && !gs.some(([id]) => id === S.g)) S.g = "";
  S.items = S.g ? await alumnosDe(S.g) : deLista(S.lista);
}

/* ---------- portada de herramientas ---------- */
function hub() {
  appEl.innerHTML = `<section class="wrap pf hr"><p class="pf-migas"><a href="#profe">${t("← Mi clase")}</a></p><h1 class="pf-h1">${t("🧰 Herramientas de clase")}</h1><p class="pf-sub">${t("Para proyectar en la pantalla de clase.")}</p>
    <div class="hr-tiles">${HERR.map(([k, ic, n, p]) => `<a class="hr-tile" href="#profe-herramientas-${k}" data-hr-tile="${k}"><span class="hr-ti" aria-hidden="true">${ic}</span><b>${t(n)}</b><span>${t(p)}</span></a>`).join("")}</div>
    <h2 class="pf-h2">${t("También en el cuaderno de clase")}</h2>
    <p class="hr-otras">${["🎲 Alumno al azar", "👥 Hacer grupos", "⏱️ Temporizador", "🔊 Medidor de ruido"].map(x => `<a class="btn" href="#profe-cuaderno-herramientas">${t(x)}</a>`).join("")}</p></section>`;
}

/* ---------- 1. ruleta ---------- */
const R = {g: null, lista: store.get("lyaHerrRuletaLista") || "", items: [], fuera: new Set(), quitar: true, ang: 0, girando: false, res: ""};
const COL = ["#ffb238", "#ff6b6b", "#4dabf7", "#69db7c", "#da77f2", "#ffd43b", "#38d9a9", "#ff922b", "#748ffc", "#f783ac"];
const vivos = () => R.items.filter(x => !R.fuera.has(x.id));
async function ruleta() {
  appEl.innerHTML = `<section class="wrap pf hr">${cab("🎡", "Ruleta")}<p class="pf-sub">${t("Cargando…")}</p></section>`;
  const gs = await clases(); await cargarFuente(R, gs);
  if (!/ruleta$/.test(location.hash)) return;
  appEl.innerHTML = `<section class="wrap pf hr">${cab("🎡", "Ruleta")}
    ${fuenteHTML("ruleta", R, gs)}
    <label class="cq-chk hr-chk"><input type="checkbox" id="hr-quitar"${R.quitar ? " checked" : ""}> ${t("Quitar de la ruleta al que salga")}</label>
    <div class="hr-caja" id="hr-ruleta-caja">
      <div class="hr-res" id="hr-res" aria-live="polite">${esc(R.res || t("¿Quién será?"))}</div>
      <div class="hr-rueda-w"><i class="hr-flecha" aria-hidden="true"></i><canvas id="hr-rueda" role="img" aria-label="${t("Ruleta")}"></canvas></div>
      <p class="hr-bots"><button class="btn main hr-girar" type="button" data-hr="girar">${t("🎡 ¡Girar!")}</button> ${btnPantalla("hr-ruleta-caja")}</p>
      <p class="hr-quedan" id="hr-quedan"></p>
    </div></section>`;
  ruletaInfo(); rueda();
}
function ruletaInfo() {
  const q = $("hr-quedan"); if (!q) return;
  const fuera = R.items.filter(x => R.fuera.has(x.id));
  q.innerHTML = `${R.g && !R.items.length ? `<span class="pf-aviso">${t("Esta clase aún no tiene alumnos.")}</span> ` : ""}<b>${t("Quedan {0}", vivos().length)}</b>${fuera.length ? ` · ${t("Ya han salido:")} ${fuera.map(x => `<span class="hr-fuera">${esc(x.n)}</span>`).join(" ")} <button class="btn" type="button" data-hr="reponer">${t("↺ Volver a ponerlos todos")}</button>` : ""}`;
}
const corta = s => s.length > 16 ? s.slice(0, 15) + "…" : s;
function rueda() {
  const cv = $("hr-rueda"); if (!cv) return;
  const L = vivos(), s = cv.clientWidth || 300, dpr = window.devicePixelRatio || 1, W = Math.round(s * dpr);
  if (cv.width !== W) cv.width = cv.height = W;
  const x = cv.getContext("2d"); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, s, s);
  const c = s / 2, r = c - 4, n = L.length;
  x.beginPath(); x.arc(c, c, r, 0, 2 * Math.PI); x.fillStyle = "#3a3044"; x.fill();
  if (n) {
    const a = 2 * Math.PI / n, fs = Math.max(10, Math.min(s / 13, a * r * .45, 34));
    L.forEach((it, i) => {
      x.beginPath(); x.moveTo(c, c); x.arc(c, c, r, R.ang + i * a, R.ang + (i + 1) * a); x.closePath();
      x.fillStyle = COL[(n > 1 && i === n - 1 && (n - 1) % COL.length === 0) ? 3 : i % COL.length]; x.fill();
      if (n > 1) { x.strokeStyle = "rgba(255,255,255,.85)"; x.lineWidth = 2; x.stroke(); }
      x.save(); x.translate(c, c); x.rotate(R.ang + (i + .5) * a); x.textAlign = "right"; x.textBaseline = "middle"; x.fillStyle = "#1a1020";
      x.font = `700 ${fs}px system-ui,sans-serif`; x.fillText(corta(it.n), r - 12, 0); x.restore();
    });
  }
  x.beginPath(); x.arc(c, c, Math.max(14, s * .06), 0, 2 * Math.PI); x.fillStyle = "#fff"; x.fill(); x.lineWidth = 3; x.strokeStyle = "#1a1020"; x.stroke();
}
function girar() {
  const L = vivos(), res = $("hr-res"); if (R.girando || !res) return;
  if (!L.length) { res.textContent = t("No queda nadie en la ruleta."); return; }
  const n = L.length, a = 2 * Math.PI / n, i = Math.floor(Math.random() * n), T = 2 * Math.PI;
  const meta = -Math.PI / 2 - (i + .5) * a + (Math.random() - .5) * a * .7;  /* la flecha está arriba (-90°) */
  const ini = R.ang, fin = ini + 5 * T + (((meta - ini) % T) + T) % T;
  const dur = matchMedia("(prefers-reduced-motion: reduce)").matches ? 350 : 4200, t0 = performance.now();
  R.girando = true; res.classList.remove("sale"); res.classList.add("girando"); res.textContent = "…";
  const paso = ahora => {
    const p = Math.min(1, (ahora - t0) / dur), e = 1 - Math.pow(1 - p, 3);
    R.ang = ini + (fin - ini) * e; rueda();
    const rel = ((-Math.PI / 2 - R.ang) % T + T) % T, k = Math.min(n - 1, Math.floor(rel / a));
    if (p < 1) { res.textContent = L[k].n; raf = requestAnimationFrame(paso); return; }
    R.girando = false; R.ang %= T; R.res = L[k].n; res.textContent = R.res; res.dataset.id = L[k].id;
    res.classList.remove("girando"); void res.offsetWidth; res.classList.add("sale");
    if (R.quitar) { R.fuera.add(L[k].id); rueda(); }
    ruletaInfo();
  };
  raf = requestAnimationFrame(paso);
}

/* ---------- 2. turno de palabra ---------- */
const TU = {g: null, lista: store.get("lyaHerrTurnoLista") || "", items: [], cola: [], ahora: null, n: {}, seg: +(store.get("lyaHerrTurnoSeg") || 60), fin: 0};
const nomT = id => (TU.items.find(x => x.id === id) || {n: id.replace(/^l:/, "")}).n;
async function turno() {
  appEl.innerHTML = `<section class="wrap pf hr">${cab("🙋", "Turno de palabra")}<p class="pf-sub">${t("Cargando…")}</p></section>`;
  const gs = await clases(); await cargarFuente(TU, gs);
  if (!/turno$/.test(location.hash)) return;
  const SEG = [0, 30, 60, 120, 180, 300];
  appEl.innerHTML = `<section class="wrap pf hr">${cab("🙋", "Turno de palabra")}
    ${fuenteHTML("turno", TU, gs)}
    <div class="hr-caja hr-turno" id="hr-turno-caja">
      <div class="hr-habla"><small>${t("Habla ahora")}</small><div class="hr-res" id="hr-ahora" aria-live="polite"></div><div class="hr-reloj" id="hr-reloj"></div></div>
      <div class="hr-cola-w"><small>${t("Después")}</small><ol class="hr-cola" id="hr-cola"></ol></div>
      <p class="hr-bots"><button class="btn main" type="button" data-hr="sig">${t("▶️ Siguiente turno")}</button> <button class="btn" type="button" data-hr="acabar">${t("⏹ Terminar turno")}</button>
        <button class="btn" type="button" data-hr="vaciar">${t("🧹 Vaciar la cola")}</button> ${btnPantalla("hr-turno-caja")}
        <label class="hr-seg">${t("Tiempo por turno")} <select id="hr-seg">${SEG.map(s => `<option value="${s}"${s === TU.seg ? " selected" : ""}>${!s ? t("Sin tiempo") : s < 60 ? t("{0} s", s) : t("{0} min", s / 60)}</option>`).join("")}</select></label></p>
    </div>
    <section class="pf-box"><h2>${t("Turnos en esta sesión")} <small>${t("En verde, los que menos han hablado.")}</small></h2>
      <p class="cq-ayuda">${t("Toca un nombre para ponerlo en la cola (otra vez para quitarlo).")}</p>
      <div class="hr-noms" id="hr-noms"></div>
      <p><button class="btn" type="button" data-hr="cero">${t("↺ Poner a cero")}</button></p></section></section>`;
  turnoPinta();
  clearInterval(tick); tick = setInterval(reloj, 250); reloj();
}
function turnoPinta() {
  const a = $("hr-ahora"); if (!a) return;
  a.textContent = TU.ahora ? nomT(TU.ahora) : t("Nadie"); a.classList.toggle("vacio", !TU.ahora);
  $("hr-cola").innerHTML = TU.cola.length ? TU.cola.map((id, i) => `<li data-id="${esc(id)}"><span>${esc(nomT(id))}</span><button type="button" class="cq-mini" data-hr="sacar" data-id="${esc(id)}" aria-label="${t("quitar")}">✕</button></li>`).join("")
    : `<li class="hr-nadie">${t("Nadie en la cola. Toca los nombres de los que levantan la mano.")}</li>`;
  const min = TU.items.length ? Math.min(...TU.items.map(x => TU.n[x.id] || 0)) : 0;
  $("hr-noms").innerHTML = TU.items.map(x => { const k = TU.cola.indexOf(x.id), n = TU.n[x.id] || 0;
    return `<button type="button" class="hr-nom${k >= 0 ? " en-cola" : ""}${x.id === TU.ahora ? " habla" : ""}${n === min ? " pocos" : ""}" data-hr="pedir" data-id="${esc(x.id)}" aria-pressed="${k >= 0}">${k >= 0 ? `<i class="hr-pos">${k + 1}</i>` : ""}<span>${esc(x.n)}</span><b class="hr-cnt">${n}</b></button>`; }).join("")
    || (TU.g ? `<p class="pf-vacio">${t("Esta clase aún no tiene alumnos.")}</p>` : "");
}
function reloj() {
  const e = $("hr-reloj"); if (!e) { clearInterval(tick); tick = 0; return; }
  if (!TU.ahora || !TU.seg) { e.textContent = ""; e.className = "hr-reloj"; return; }
  const r = Math.max(0, Math.ceil((TU.fin - Date.now()) / 1000));
  e.textContent = r ? `${Math.floor(r / 60)}:${String(r % 60).padStart(2, "0")}` : t("⏰ ¡Se acabó el tiempo!");
  e.className = "hr-reloj" + (r ? r <= 10 ? " poco" : "" : " fin");
}
function siguiente() {
  TU.ahora = TU.cola.shift() || null;
  if (TU.ahora) { TU.n[TU.ahora] = (TU.n[TU.ahora] || 0) + 1; TU.fin = Date.now() + TU.seg * 1000; }
  turnoPinta(); reloj();
}

/* ---------- 3. pizarra ---------- */
const PZ = {ops: [], tool: "lapiz", c: "#111111", w: 4, fondo: store.get("lyaHerrFondo") || "blanco", cur: null};
const COLP = ["#111111", "#1c64f2", "#e02424", "#0e9f6e", "#ff8a00", "#7e3af2", "#ffffff"];
let pzCtx = null, pzOff = null;
function pizarra() {
  appEl.innerHTML = `<section class="wrap pf hr hr-pz-w">${cab("📝", "Pizarra")}
    <div class="hr-pz" id="hr-pz">
      <div class="hr-pzbar" role="toolbar">
        ${[["lapiz", "✏️ Lápiz"], ["goma", "🧽 Goma"], ["texto", "🔤 Texto"]].map(([k, n]) => `<button class="btn${PZ.tool === k ? " main" : ""}" type="button" data-hr="tool" data-k="${k}" aria-pressed="${PZ.tool === k}">${t(n)}</button>`).join("")}
        <span class="hr-cols" role="group" aria-label="${t("Color")}">${COLP.map(c => `<button type="button" class="hr-col${PZ.c === c ? " on" : ""}" data-hr="color" data-c="${c}" style="background:${c}" aria-label="${t("Color")} ${c}"></button>`).join("")}</span>
        <label class="hr-gros">${t("Grosor")} <input type="range" id="hr-gros" min="1" max="30" value="${PZ.w}"></label>
        <button class="btn" type="button" data-hr="deshacer">${t("↶ Deshacer")}</button> <button class="btn" type="button" data-hr="borrar">${t("🗑 Borrar todo")}</button>
        <label class="hr-fondo">${t("Fondo")} <select id="hr-fondo">${[["blanco", "Blanco"], ["cuadros", "Cuadros"], ["lineas", "Líneas"]].map(([k, n]) => `<option value="${k}"${PZ.fondo === k ? " selected" : ""}>${t(n)}</option>`).join("")}</select></label>
        <button class="btn" type="button" data-hr="png" title="${t("Se descarga en este aparato; no se sube a ningún sitio.")}">${t("💾 Guardar PNG")}</button> ${btnPantalla("hr-pz")}
      </div>
      <div class="hr-lienzo f-${PZ.fondo}" id="hr-lienzo"><canvas id="hr-cv" data-tool="${PZ.tool}"></canvas></div>
    </div></section>`;
  pzTam();
}
function pzTam() {
  const cv = $("hr-cv"); if (!cv) return;
  const w = cv.clientWidth, h = cv.clientHeight, dpr = window.devicePixelRatio || 1;
  if (!w || !h) return;
  cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
  pzCtx = cv.getContext("2d"); pzCtx.setTransform(dpr, 0, 0, dpr, 0, 0); pzRedibuja();
}
function pzOp(x, o) {
  x.globalCompositeOperation = o.er ? "destination-out" : "source-over";
  if (o.t === "x") { x.fillStyle = o.c; x.font = `600 ${o.s}px system-ui,sans-serif`; x.textBaseline = "top"; String(o.txt).split("\n").forEach((l, i) => x.fillText(l, o.x, o.y + i * o.s * 1.2)); return; }
  x.strokeStyle = x.fillStyle = o.c; x.lineWidth = o.w; x.lineCap = x.lineJoin = "round";
  if (o.p.length === 1) { x.beginPath(); x.arc(o.p[0][0], o.p[0][1], o.w / 2, 0, 2 * Math.PI); x.fill(); return; }
  x.beginPath(); x.moveTo(o.p[0][0], o.p[0][1]); for (let i = 1; i < o.p.length; i++) x.lineTo(o.p[i][0], o.p[i][1]); x.stroke();
}
function pzRedibuja(x = pzCtx) {
  if (!x) return; const cv = x.canvas; x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height); x.restore();
  let i0 = 0; PZ.ops.forEach((o, i) => { if (o.t === "c") i0 = i + 1; });
  PZ.ops.slice(i0).forEach(o => pzOp(x, o)); x.globalCompositeOperation = "source-over";
}
const pzPunto = e => { const r = e.target.getBoundingClientRect(); return [Math.round((e.clientX - r.left) * 10) / 10, Math.round((e.clientY - r.top) * 10) / 10]; };
function pzTexto(x, y) {
  const w = $("hr-lienzo"); if (!w) return; w.querySelector(".hr-txt")?.blur();
  const s = Math.max(18, PZ.w * 6), i = document.createElement("input");
  i.className = "hr-txt"; i.placeholder = t("Escribe y pulsa Intro"); i.maxLength = 120;
  i.style.cssText = `left:${x}px;top:${y}px;font-size:${s}px;color:${PZ.c}`;
  let hecho = false;
  const fin = ok => { if (hecho) return; hecho = true; const v = i.value.trim(); i.remove(); if (ok && v) { PZ.ops.push({t: "x", c: PZ.c, s, x: x + 4, y: y + 2, txt: v}); pzRedibuja(); } };
  i.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); fin(true); } else if (e.key === "Escape") fin(false); });
  i.addEventListener("blur", () => fin(true));
  w.appendChild(i); i.focus(); setTimeout(() => { if (!hecho) i.focus(); }, 0);
}
document.addEventListener("pointerdown", e => {
  if (e.target.id !== "hr-cv" || !pzCtx) return;
  e.preventDefault(); const [x, y] = pzPunto(e);
  if (PZ.tool === "texto") return pzTexto(x, y);
  try { e.target.setPointerCapture(e.pointerId); } catch (er) {}
  PZ.cur = {t: "l", c: PZ.c, w: PZ.tool === "goma" ? PZ.w * 4 : PZ.w, er: PZ.tool === "goma", p: [[x, y]], id: e.pointerId};
  pzOp(pzCtx, PZ.cur); pzCtx.globalCompositeOperation = "source-over";
});
document.addEventListener("pointermove", e => {
  const o = PZ.cur; if (!o || o.id !== e.pointerId || e.target.id !== "hr-cv") return;
  const p = pzPunto(e), q = o.p[o.p.length - 1]; if (Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) < 1) return;
  o.p.push(p); pzOp(pzCtx, {...o, p: [q, p]}); pzCtx.globalCompositeOperation = "source-over";
});
const pzSuelta = e => { const o = PZ.cur; if (!o || o.id !== e.pointerId) return; PZ.cur = null; delete o.id; PZ.ops.push(o); if (PZ.ops.length > 3000) PZ.ops.splice(0, PZ.ops.length - 3000); };
document.addEventListener("pointerup", pzSuelta); document.addEventListener("pointercancel", pzSuelta);
function pzFondo(x, w, h) {
  x.fillStyle = "#ffffff"; x.fillRect(0, 0, w, h);
  if (PZ.fondo === "blanco") return; x.strokeStyle = PZ.fondo === "cuadros" ? "#cfe0f5" : "#b9cde8"; x.lineWidth = 1;
  const p = PZ.fondo === "cuadros" ? 32 : 40;
  x.beginPath(); for (let y = p; y < h; y += p) { x.moveTo(0, y + .5); x.lineTo(w, y + .5); }
  if (PZ.fondo === "cuadros") for (let X = p; X < w; X += p) { x.moveTo(X + .5, 0); x.lineTo(X + .5, h); }
  x.stroke();
}
function pzPNG() {
  const cv = $("hr-cv"); if (!cv) return;
  const o = document.createElement("canvas"), dpr = window.devicePixelRatio || 1; o.width = cv.width; o.height = cv.height;
  const x = o.getContext("2d"); x.setTransform(dpr, 0, 0, dpr, 0, 0); pzFondo(x, cv.width / dpr, cv.height / dpr); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(cv, 0, 0);
  const d = new Date(), f = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const a = document.createElement("a"); a.download = `pizarra-${f}.png`; a.href = o.toDataURL("image/png"); document.body.appendChild(a); a.click(); a.remove();
}
addEventListener("resize", () => { if ($("hr-cv")) pzTam(); if ($("hr-rueda")) rueda(); });
document.addEventListener("fullscreenchange", () => setTimeout(() => { if ($("hr-cv")) pzTam(); if ($("hr-rueda")) rueda(); }, 60));

/* ---------- 4. rutinas con pictogramas ---------- */
/* pasos listos: texto (en castellano: se traduce con t), emoji */
const LISTOS = [["entrar", "🚪"], ["saludar", "👋"], ["sentarse", "🪑"], ["asamblea", "🗣️"], ["leer", "📖"], ["escribir", "✏️"], ["matemáticas", "🔢"], ["recreo", "⚽"], ["almorzar", "🥪"],
  ["lavarse las manos", "🧼"], ["ir al baño", "🚻"], ["música", "🎵"], ["dibujar", "🎨"], ["educación física", "🏃"], ["ordenador", "💻"], ["trabajar en grupo", "👥"], ["silencio", "🤫"],
  ["escuchar", "👂"], ["relajarse", "😌"], ["deberes", "📚"], ["recoger", "🧹"], ["comer", "🍽️"], ["examen", "📝"], ["ir a casa", "🏠"], ["despedirse", "🙋"]];
const KRUT = "lyaHerrRutinas";
const ARA = {api: (l, w) => `https://api.arasaac.org/api/pictograms/${l}/search/${encodeURIComponent(w)}`, img: id => `https://static.arasaac.org/pictograms/${id}/${id}_300.png`};
const CREDITO = () => `<p class="hr-cred">${t("Pictogramas: Sergio Palao. ARASAAC (arasaac.org). Licencia CC BY-NC-SA")}</p>`;
let araFallo = 0, RU = null, ED = null, edMsg = "", borrarSeguro = false, buscaPic = {i: -1, res: null};
const nuevoPaso = (txt, e) => ({t: String(txt).slice(0, 40), e: e || "⭐", pic: undefined});
function leerRut() {
  let L = null, A = null;
  try { L = JSON.parse(store.get(KRUT) || "null"); } catch (e) {}
  try { A = window.LYA?.S?.herrRut || null; } catch (e) {}
  const x = [L, A].filter(o => o && Array.isArray(o.rut)).sort((a, b) => (b.t || 0) - (a.t || 0))[0];
  if (x) return {t: x.t || 0, act: x.act, rut: x.rut};
  const r = {id: id6(), n: t("Rutina de la mañana"), cur: 0, hechos: [], pasos: ["entrar", "saludar", "leer", "recreo", "matemáticas", "recoger", "ir a casa"].map(k => nuevoPaso(t(k), LISTOS.find(x => x[0] === k)[1]))};
  return {t: 0, act: r.id, rut: [r]};
}
function guardarRut() {
  RU.t = Date.now(); const txt = JSON.stringify(RU); store.set(KRUT, txt);
  let cuenta = false;
  try { const S = window.LYA?.S; if (S && C().usuario) { S.herrRut = JSON.parse(txt); window.LYA.save?.(); cuenta = true; } } catch (e) {}
  return cuenta;
}
const rutAct = () => RU.rut.find(r => r.id === RU.act) || RU.rut[0];
/* ARASAAC: la palabra del paso → id del pictograma (o 0 si no hay). Se recuerda en este aparato. */
const PICS = (() => { try { return JSON.parse(store.get("lyaHerrPics") || "{}"); } catch (e) { return {}; } })();
async function buscarARA(w, todos) {
  const l = LG(), k = l + ":" + w.toLowerCase();
  if (!todos && k in PICS) return PICS[k];
  if (Date.now() - araFallo < 60e3) return todos ? [] : null;
  let ids = [];
  try {
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 7000);
    const r = await fetch(ARA.api(l, w.toLowerCase()), {signal: ctl.signal}); clearTimeout(to);
    if (r.ok) { const j = await r.json(); ids = (Array.isArray(j) ? j : []).map(x => +x._id).filter(x => x > 0).slice(0, 8); }
    else if (r.status !== 404) throw new Error("arasaac " + r.status);
  } catch (e) { araFallo = Date.now(); return todos ? [] : null; }  /* sin internet: no se recuerda; se prueba otra vez dentro de un minuto */
  PICS[k] = ids[0] || 0; store.set("lyaHerrPics", JSON.stringify(PICS));
  return todos ? ids : PICS[k];
}
/* los pasos que aún no tienen pictograma buscado: se buscan (sin bloquear) y se vuelve a pintar */
let completando = false;
async function completarPics(pasos, alAcabar) {
  if (completando) return; const f = pasos.filter(p => p.pic === undefined); if (!f.length) return;
  completando = true; let algo = false;
  for (const p of f) { const id = await buscarARA(p.t); if (id === null) break; if (p.pic === undefined) { p.pic = id; algo = true; } }
  completando = false; if (algo) alAcabar?.();
}
const dibujo = (p, cls = "") => p.pic ? `<img class="hr-pic ${cls}" src="${ARA.img(+p.pic)}" alt="" data-e="${esc(p.e)}" loading="lazy" draggable="false">` : `<span class="hr-emo ${cls}" aria-hidden="true">${esc(p.e || "⭐")}</span>`;
/* una imagen que no carga (sin internet): se cambia por su emoji */
document.addEventListener("error", e => { const i = e.target; if (i.tagName === "IMG" && i.classList?.contains("hr-pic")) { const s = document.createElement("span"); s.className = i.className.replace("hr-pic", "hr-emo"); s.textContent = i.dataset.e || "⭐"; i.replaceWith(s); } }, true);

function rutinas() {
  if (!RU) RU = leerRut();
  if (ED) return editor();
  const r = rutAct(), n = r ? r.pasos.length : 0;
  if (r) r.cur = Math.max(0, Math.min(r.cur || 0, n));
  const fin = r && r.cur >= n, ahora = r && !fin ? r.pasos[r.cur] : null, luego = r && r.pasos[r.cur + 1];
  appEl.innerHTML = `<section class="wrap pf hr">${cab("🔔", "Rutinas con pictogramas")}
    <div class="hr-ruts" role="tablist" aria-label="${t("Mis rutinas")}">${RU.rut.map(x => `<button type="button" class="btn${x === r ? " main" : ""}" data-hr="rut" data-id="${esc(x.id)}" role="tab" aria-selected="${x === r}">${esc(x.n)}</button>`).join("")}
      <button type="button" class="btn" data-hr="rut-nueva">${t("➕ Nueva rutina")}</button></div>
    ${edMsg ? `<p class="hr-msg">${esc(edMsg)}</p>` : ""}
    ${!r ? `<p class="pf-vacio">${t("Todavía no tienes rutinas.")}</p>` : `<div class="hr-caja hr-rut" id="hr-rut-caja">
      <h2 class="hr-rut-n">${esc(r.n)} <small>${fin ? "" : t("Paso {0} de {1}", r.cur + 1, n)}</small></h2>
      ${fin ? `<div class="hr-res sale" id="hr-rut-fin">${t("¡Rutina terminada! 🎉")}</div>` : `<div class="hr-ya"><div class="hr-ahora-c" id="hr-rut-ahora"><small>${t("Ahora")}</small>${dibujo(ahora, "g")}<b>${esc(ahora.t)}</b></div>
        ${luego ? `<div class="hr-luego-c"><small>${t("Después")}</small>${dibujo(luego)}<b>${esc(luego.t)}</b></div>` : ""}</div>`}
      <p class="hr-bots"><button class="btn" type="button" data-hr="r-ant"${r.cur ? "" : " disabled"}>${t("◀ Anterior")}</button>
        <button class="btn main" type="button" data-hr="r-hecho"${fin ? " disabled" : ""}>${t("✓ Hecho")}</button>
        <button class="btn" type="button" data-hr="r-sig"${fin ? " disabled" : ""}>${t("Siguiente ▶")}</button>
        <button class="btn" type="button" data-hr="r-cero">${t("↺ Empezar de nuevo")}</button> ${btnPantalla("hr-rut-caja")}
        <button class="btn" type="button" data-hr="r-editar">${t("✏️ Editar")}</button></p>
      <ol class="hr-pasos" id="hr-pasos">${r.pasos.map((p, i) => `<li class="hr-paso${i === r.cur ? " actual" : ""}${(r.hechos || []).includes(i) || i < r.cur ? " hecho" : ""}" data-hr="r-ir" data-i="${i}" tabindex="0"${i === r.cur ? ' aria-current="step"' : ""}>${dibujo(p)}<b>${esc(p.t)}</b>${(r.hechos || []).includes(i) || i < r.cur ? `<i class="hr-ok" aria-hidden="true">✓</i>` : ""}</li>`).join("")}</ol>
      ${CREDITO()}</div>`}</section>`;
  if (r) completarPics(r.pasos, () => { guardarRut(); if (/rutinas$/.test(location.hash) && !ED) rutinas(); });
}
function editor() {
  const r = ED;
  appEl.innerHTML = `<section class="wrap pf hr">${cab("🔔", "Rutinas con pictogramas")}
    <form class="cq-form hr-ed" id="hr-ed" onsubmit="return false">
      <label>${t("Nombre de la rutina")} <input id="hr-ed-n" maxlength="40" value="${esc(r.n)}"></label>
      <h3>${t("Pasos")}</h3>
      <ol class="hr-ed-pasos">${r.pasos.map((p, i) => `<li data-i="${i}"><span class="hr-ed-pic">${dibujo(p)}</span>
        <input class="hr-ed-t" data-hr-pt="${i}" maxlength="40" value="${esc(p.t)}" aria-label="${t("Texto del paso")}">
        <input class="hr-ed-e" data-hr-pe="${i}" maxlength="8" value="${esc(p.e)}" aria-label="${t("Emoji")}">
        <span class="hr-ed-b"><button type="button" class="btn" data-hr="pic-buscar" data-i="${i}">${t("🔍 Pictograma")}</button><button type="button" class="cq-mini" data-hr="p-sube" data-i="${i}" aria-label="${t("Subir")}"${i ? "" : " disabled"}>⬆️</button><button type="button" class="cq-mini" data-hr="p-baja" data-i="${i}" aria-label="${t("Bajar")}"${i < r.pasos.length - 1 ? "" : " disabled"}>⬇️</button><button type="button" class="cq-mini" data-hr="p-quita" data-i="${i}" aria-label="${t("Quitar")}">✕</button></span>
        ${buscaPic.i === i ? `<div class="hr-picres">${buscaPic.res === null ? t("Buscando…") : buscaPic.res.length ? buscaPic.res.map(id => `<button type="button" class="hr-picb" data-hr="pic-elige" data-i="${i}" data-id="${id}"><img class="hr-pic" src="${ARA.img(id)}" alt="" data-e="${esc(p.e)}"></button>`).join("") : t("No se ha encontrado (o no hay internet): se usa el emoji.")} <button type="button" class="btn" data-hr="pic-nada" data-i="${i}">${t("😀 Usar el emoji")}</button></div>` : ""}</li>`).join("")}</ol>
      <h3>${t("Añadir un paso")}</h3>
      <p class="hr-listos"><small>${t("Pasos listos:")}</small> ${LISTOS.map(([k, e], j) => `<button type="button" class="hr-listo" data-hr="p-listo" data-j="${j}">${e} ${esc(t(k))}</button>`).join("")}</p>
      <p class="hr-otro"><input id="hr-ed-otro" maxlength="40" placeholder="${t("Otro paso…")}" aria-label="${t("Otro paso…")}"> <button type="button" class="btn" data-hr="p-otro">${t("➕ Añadir")}</button></p>
      ${edMsg ? `<p class="hr-msg">${esc(edMsg)}</p>` : ""}
      <div class="cq-fbt"><button type="button" class="btn main" data-hr="ed-guardar">${t("💾 Guardar")}</button> <button type="button" class="btn" data-hr="ed-cancelar">${t("Cancelar")}</button>
        ${RU.rut.some(x => x.id === r.id) ? `<button type="button" class="btn" data-hr="ed-borrar">${borrarSeguro ? t("¿Seguro? Pulsa otra vez") : t("🗑 Borrar la rutina")}</button>` : ""}</div>
      ${CREDITO()}</form></section>`;
}
function anadePaso(txt, e) {
  const p = nuevoPaso(txt, e); ED.pasos.push(p); edMsg = ""; editor();
  buscarARA(p.t).then(id => { if (p.pic === undefined && id !== null) { p.pic = id; if (ED && ED.pasos.includes(p)) editor(); } });
}

/* ---------- eventos ---------- */
document.addEventListener("click", async e => {
  const b = e.target.closest("[data-hr]"); if (!b || !b.closest(".hr")) return;
  const a = b.dataset.hr, i = +b.dataset.i;
  switch (a) {
    case "pantalla": return pantalla(b.dataset.t);
    case "girar": return girar();
    case "reponer": R.fuera.clear(); rueda(); return ruletaInfo();
    case "pedir": { const id = b.dataset.id, k = TU.cola.indexOf(id); if (k >= 0) TU.cola.splice(k, 1); else if (id !== TU.ahora) TU.cola.push(id); return turnoPinta(); }
    case "sacar": TU.cola = TU.cola.filter(x => x !== b.dataset.id); return turnoPinta();
    case "sig": return siguiente();
    case "acabar": TU.ahora = null; turnoPinta(); return reloj();
    case "vaciar": TU.cola = []; return turnoPinta();
    case "cero": TU.n = {}; return turnoPinta();
    case "tool": PZ.tool = b.dataset.k; document.querySelectorAll("[data-hr=tool]").forEach(x => { const on = x.dataset.k === PZ.tool; x.classList.toggle("main", on); x.setAttribute("aria-pressed", on); }); $("hr-cv")?.setAttribute("data-tool", PZ.tool); return;
    case "color": PZ.c = b.dataset.c; if (PZ.tool === "goma") b.closest(".hr-pz").querySelector("[data-k=lapiz]")?.click(); document.querySelectorAll(".hr-col").forEach(x => x.classList.toggle("on", x === b)); return;
    case "deshacer": PZ.ops.pop(); return pzRedibuja();
    case "borrar": if (PZ.ops.length && PZ.ops[PZ.ops.length - 1].t !== "c") PZ.ops.push({t: "c"}); return pzRedibuja();
    case "png": return pzPNG();
    /* rutinas */
    case "rut": RU.act = b.dataset.id; edMsg = ""; guardarRut(); return rutinas();
    case "rut-nueva": ED = {id: id6(), n: t("Mi rutina"), cur: 0, hechos: [], pasos: []}; edMsg = ""; borrarSeguro = false; buscaPic = {i: -1, res: null}; return rutinas();
    case "r-editar": ED = JSON.parse(JSON.stringify(rutAct())); edMsg = ""; borrarSeguro = false; buscaPic = {i: -1, res: null}; return rutinas();
    case "r-ant": case "r-sig": case "r-hecho": case "r-cero": case "r-ir": {
      const r = rutAct(); if (!r) return; r.hechos ||= [];
      if (a === "r-ant") r.cur = Math.max(0, r.cur - 1);
      else if (a === "r-sig") r.cur = Math.min(r.pasos.length, r.cur + 1);
      else if (a === "r-hecho") { if (!r.hechos.includes(r.cur)) r.hechos.push(r.cur); r.cur = Math.min(r.pasos.length, r.cur + 1); }
      else if (a === "r-cero") { r.cur = 0; r.hechos = []; }
      else r.cur = i;
      r.hechos = r.hechos.filter(x => x < r.pasos.length); edMsg = ""; guardarRut(); return rutinas();
    }
    case "p-listo": { const [k, em] = LISTOS[+b.dataset.j]; return anadePaso(t(k), em); }
    case "p-otro": { const v = ($("hr-ed-otro")?.value || "").trim(); if (v) anadePaso(v, "⭐"); return; }
    case "p-sube": case "p-baja": { const j = a === "p-sube" ? i - 1 : i + 1; if (j < 0 || j >= ED.pasos.length) return; [ED.pasos[i], ED.pasos[j]] = [ED.pasos[j], ED.pasos[i]]; buscaPic = {i: -1, res: null}; return editor(); }
    case "p-quita": ED.pasos.splice(i, 1); buscaPic = {i: -1, res: null}; return editor();
    case "pic-buscar": { const p = ED.pasos[i]; if (!p || !p.t.trim()) return; buscaPic = {i, res: null}; editor(); const res = await buscarARA(p.t.trim(), true); if (buscaPic.i === i && ED) { buscaPic.res = res; editor(); } return; }
    case "pic-elige": ED.pasos[i].pic = +b.dataset.id; buscaPic = {i: -1, res: null}; return editor();
    case "pic-nada": ED.pasos[i].pic = 0; buscaPic = {i: -1, res: null}; return editor();
    case "ed-cancelar": ED = null; edMsg = ""; return rutinas();
    case "ed-borrar": {
      if (!borrarSeguro) { borrarSeguro = true; return editor(); }
      RU.rut = RU.rut.filter(x => x.id !== ED.id); RU.act = RU.rut[0]?.id; ED = null; edMsg = ""; guardarRut(); return rutinas();
    }
    case "ed-guardar": {
      ED.n = ($("hr-ed-n")?.value || "").trim().slice(0, 40) || t("Mi rutina");
      ED.pasos = ED.pasos.filter(p => p.t.trim());
      if (!ED.pasos.length) { edMsg = t("La rutina necesita al menos un paso."); return editor(); }
      ED.cur = Math.min(ED.cur || 0, ED.pasos.length - 1); ED.hechos = (ED.hechos || []).filter(x => x < ED.pasos.length);
      const k = RU.rut.findIndex(x => x.id === ED.id); if (k >= 0) RU.rut[k] = ED; else RU.rut.push(ED);
      RU.act = ED.id; ED = null; edMsg = guardarRut() ? t("✓ Guardada en este aparato y en tu cuenta.") : t("✓ Guardada en este aparato."); return rutinas();
    }
  }
});
document.addEventListener("keydown", e => { const li = e.target.closest?.(".hr [data-hr=r-ir]"); if (li && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); li.click(); } });
document.addEventListener("change", async e => {
  const el = e.target; if (!el.closest?.(".hr")) return;
  if (el.dataset.hrG) { const S = el.dataset.hrG === "ruleta" ? R : TU; S.g = el.value; if (el.value) store.set("lyaProfeClase", el.value); if (S === R) { R.fuera.clear(); R.res = ""; } else { TU.cola = []; TU.ahora = null; } return render(appEl); }
  if (el.id === "hr-quitar") R.quitar = el.checked;
  else if (el.id === "hr-seg") { TU.seg = +el.value; store.set("lyaHerrTurnoSeg", el.value); if (TU.ahora) TU.fin = Date.now() + TU.seg * 1000; reloj(); }
  else if (el.id === "hr-gros") PZ.w = +el.value;
  else if (el.id === "hr-fondo") { PZ.fondo = el.value; store.set("lyaHerrFondo", el.value); $("hr-lienzo").className = "hr-lienzo f-" + el.value; }
});
document.addEventListener("input", e => {
  const el = e.target; if (!el.closest?.(".hr")) return;
  if (el.dataset.hrLista) {
    const S = el.dataset.hrLista === "ruleta" ? R : TU; S.lista = el.value; S.items = deLista(el.value);
    store.set(S === R ? "lyaHerrRuletaLista" : "lyaHerrTurnoLista", el.value);
    if (S === R) { rueda(); ruletaInfo(); } else { const ids = new Set(TU.items.map(x => x.id)); TU.cola = TU.cola.filter(x => ids.has(x)); turnoPinta(); }
  } else if (el.id === "hr-gros") PZ.w = +el.value;
  else if (ED && el.id === "hr-ed-n") ED.n = el.value.slice(0, 40);
  else if (ED && el.dataset.hrPt !== undefined) { const p = ED.pasos[+el.dataset.hrPt]; if (p) p.t = el.value.slice(0, 40); }
  else if (ED && el.dataset.hrPe !== undefined) { const p = ED.pasos[+el.dataset.hrPe]; if (p) p.e = el.value.slice(0, 8) || "⭐"; }
});
document.addEventListener("keydown", e => { if (e.target.id === "hr-ed-otro" && e.key === "Enter") { e.preventDefault(); document.querySelector("[data-hr=p-otro]")?.click(); } });
addEventListener("hashchange", () => { if (!/^#profe-herramientas-(ruleta|turno)/.test(location.hash)) parar(); });

function render(app) {
  appEl = app; parar();
  if (!esProfe()) { app.innerHTML = `<section class="wrap pf hr"><h1 class="pf-h1">${t("🧰 Herramientas de clase")}</h1><p class="pf-sub">${t("Solo para profes.")}</p></section>`; return; }
  const k = (location.hash.match(/^#profe-herramientas-([a-z]+)/) || [])[1];
  if (k !== "rutinas") ED = null;
  if (k === "ruleta") return ruleta();
  if (k === "turno") return turno();
  if (k === "pizarra") return pizarra();
  if (k === "rutinas") return rutinas();
  return hub();
}
window.LYAHerramientas = {render, isHerr, _estado: () => ({R: {...R, fuera: [...R.fuera]}, TU, PZ, RU})};
})();
