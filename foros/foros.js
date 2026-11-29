/* COMPRENDO · Foros de clase (con moderación) y «Panel de clase» del alumno (lo configura su profe).
   Rutas (index.html → S.view = "foro"):
   - #foros: los foros de mi clase (alumno). Un profe va a #profe-foros.
   - #foro-<grupo>-<foro>: un foro. Tipo «tema»: todos responden al tema del profe. Tipo «libre»: lista de temas abiertos por los alumnos.
   - #foro-<grupo>-<foro>-<tema>: un tema de un foro «libre» con sus respuestas.
   - #profe-foros (Profe): crear foros para una clase, ver los avisos, cerrar (solo lectura), reabrir y borrar.
   - #profe-panel-alumno (Profe): qué secciones ven los alumnos de una clase y en qué orden (lista con ↑ ↓) y vista previa.
   - #panel-clase: el panel de clase del alumno (también sale en #inicio si su profe lo ha preparado y el alumno no ha elegido «Panel libre»).
   Datos: /api/foros (api/_foros.js). Solo texto y emojis: todo lo que escribe la gente se escapa (nunca se convierte en enlace ni en imagen).
   Mientras un foro está abierto se pide otra vez cada 10 s. La elección «Panel de clase / Panel libre» se guarda en este navegador.
   Idioma: el del curso (S.learn: es, en o ca); el alumno de A1 ve además su idioma al lado (LYA.both()), como nav/nav.js. */
(() => {
const C = () => window.LYACuentas || {};
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const ls = {get(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }};
const rol = () => C().rol;
const esProfe = () => rol() === "profe" || rol() === "admin";

/* ---------- idioma ---------- */
const S_ = () => window.LYA?.S || {};
const LG = () => { const l = S_().learn; return l === "en" || l === "ca" ? l : "es"; };
const KN = () => { const l = S_().know; return l === "en" || l === "ca" || l === "es" ? l : null; };
const TR = {
  en: {"Foros de clase": "Class forums", "Habla con tu clase sobre lo que estáis aprendiendo.": "Talk with your class about what you are learning.", "💬 Foros de clase": "💬 Class forums",
    "Cargando…": "Loading…", "No se ha podido cargar.": "It could not be loaded.", "Todavía no estás en ninguna clase. Pon el código que te dé tu profe en «Mi cuenta».": "You are not in a class yet. Enter the code your teacher gives you in “My account”.",
    "Entra con tu cuenta para ver los foros de tu clase.": "Sign in to see your class forums.", "Tu profe todavía no ha abierto ningún foro.": "Your teacher hasn't opened any forum yet.",
    "Cerrado": "Closed", "Solo lectura": "Read only", "{0} mensajes": "{0} messages", "1 mensaje": "1 message", "{0} temas": "{0} topics", "Los alumnos abren temas": "Students open topics", "Todos responden al tema": "Everyone replies to the topic",
    "← Foros": "← Forums", "← Volver al foro": "← Back to the forum", "Responder": "Reply", "Escribe tu respuesta…": "Write your reply…", "Enviar": "Send", "➕ Abrir un tema": "➕ Start a topic", "Título del tema": "Topic title", "Escribe tu mensaje…": "Write your message…",
    "Todavía no hay mensajes. ¡Escribe el primero!": "No messages yet. Write the first one!", "Todavía no hay temas. ¡Abre el primero!": "No topics yet. Start the first one!", "{0} respuestas": "{0} replies", "1 respuesta": "1 reply",
    "🚩 Avisar al profe": "🚩 Tell the teacher", "✓ Avisado": "✓ Reported", "¿Avisar a tu profe de este mensaje?": "Tell your teacher about this message?", "🗑 Borrar": "🗑 Delete", "¿Borrar este mensaje?": "Delete this message?", "¿Borrar este tema y todas sus respuestas?": "Delete this topic and all its replies?",
    "⚠️ {0} avisos": "⚠️ {0} reports", "⚠️ 1 aviso": "⚠️ 1 report", "Quitar aviso": "Dismiss report", "profe": "teacher",
    "Este foro está cerrado: se puede leer, pero no escribir.": "This forum is closed: you can read it but not write.", "Ese mensaje tiene palabras que no se pueden usar. Cámbialo, por favor.": "That message has words that are not allowed. Please change it.",
    "Algunas palabras se han tapado con asteriscos.": "Some words have been hidden with asterisks.", "Vas muy rápido. Espera un momento.": "You're going too fast. Wait a moment.", "⚠ No se ha podido enviar.": "⚠ It could not be sent.",
    "Escribe algo primero.": "Write something first.", "Ponle un título al tema.": "Give the topic a title.", "Solo texto y emojis. Sé amable: tu profe lo lee todo.": "Text and emojis only. Be kind: your teacher reads everything.",
    "Este tema ya no existe.": "This topic no longer exists.", "Este foro ya no existe.": "This forum no longer exists.", "No puedes ver este foro.": "You can't see this forum.",
    /* profe */
    "← Profe": "← Teacher", "Crea foros para una clase. Solo los ven sus alumnos y tú.": "Create forums for a class. Only its students and you can see them.", "Clase": "Class", "Todavía no tienes clases.": "You don't have any classes yet.",
    "➕ Crear un foro": "➕ Create a forum", "Título": "Title", "Tema o pregunta (opcional)": "Topic or question (optional)", "Tipo": "Type", "Los alumnos pueden abrir sus temas": "Students can open their own topics", "Los alumnos solo responden a mi tema": "Students only reply to my topic",
    "Crear": "Create", "✓ Foro creado": "✓ Forum created", "Abrir": "Open", "🔒 Cerrar": "🔒 Close", "🔓 Reabrir": "🔓 Reopen", "¿Borrar este foro y todos sus mensajes?": "Delete this forum and all its messages?", "Esta clase todavía no tiene foros.": "This class has no forums yet.",
    "⚠️ Mensajes avisados": "⚠️ Reported messages", "Los mensajes salen al momento, con filtro de palabrotas. Puedes borrar cualquier mensaje, cerrar el foro (solo lectura) o borrarlo.": "Messages appear instantly, with a bad-word filter. You can delete any message, close the forum (read only) or delete it.",
    "🧭 Panel de mis alumnos": "🧭 My students' panel", "Panel de mis alumnos": "My students' panel", "Elige qué ven los alumnos de esta clase en su «Panel de clase» y en qué orden. Siempre pueden pasar al «Panel libre».": "Choose what the students of this class see in their “Class panel” and in what order. They can always switch to the “Free panel”.",
    "Subir": "Move up", "Bajar": "Move down", "💾 Guardar": "💾 Save", "✓ Guardado": "✓ Saved", "⚠ No se ha podido guardar.": "⚠ It could not be saved.", "Vista previa": "Preview", "Marca al menos una sección.": "Tick at least one section.",
    "Sin nada marcado, tus alumnos ven la web normal.": "With nothing ticked, your students see the normal site.", "Quitar el panel": "Remove the panel", "✓ Panel quitado: tus alumnos ven la web normal.": "✓ Panel removed: your students see the normal site.",
    /* panel */
    "Panel de clase": "Class panel", "Panel libre": "Free panel", "🧭 Panel de clase": "🧭 Class panel", "🌍 Panel libre": "🌍 Free panel", "Lo ha preparado tu profe para {0}.": "Your teacher prepared it for {0}.",
    "Toda la web para aprender lo que quieras.": "The whole site to learn whatever you want.", "Tu profe ha preparado un panel de clase.": "Your teacher has prepared a class panel.", "Ir al panel de clase": "Go to the class panel", "Tu profe no ha preparado ningún panel.": "Your teacher hasn't prepared a panel.",
    "Deberes": "Homework", "Tus deberes de clase.": "Your class homework.", "Lecturas": "Readings", "Comprensiones lectoras por nivel.": "Reading comprehension by level.", "Habla con tu clase.": "Talk with your class.", "Foro": "Forum"},
  ca: {"Foros de clase": "Fòrums de classe", "Habla con tu clase sobre lo que estáis aprendiendo.": "Parla amb la teua classe sobre el que esteu aprenent.", "💬 Foros de clase": "💬 Fòrums de classe",
    "Cargando…": "Carregant…", "No se ha podido cargar.": "No s'ha pogut carregar.", "Todavía no estás en ninguna clase. Pon el código que te dé tu profe en «Mi cuenta».": "Encara no estàs en cap classe. Posa el codi que et done el teu profe a «El meu compte».",
    "Entra con tu cuenta para ver los foros de tu clase.": "Entra amb el teu compte per veure els fòrums de la classe.", "Tu profe todavía no ha abierto ningún foro.": "El teu profe encara no ha obert cap fòrum.",
    "Cerrado": "Tancat", "Solo lectura": "Només lectura", "{0} mensajes": "{0} missatges", "1 mensaje": "1 missatge", "{0} temas": "{0} temes", "Los alumnos abren temas": "Els alumnes obrin temes", "Todos responden al tema": "Tots responen al tema",
    "← Foros": "← Fòrums", "← Volver al foro": "← Tornar al fòrum", "Responder": "Respondre", "Escribe tu respuesta…": "Escriu la teua resposta…", "Enviar": "Enviar", "➕ Abrir un tema": "➕ Obrir un tema", "Título del tema": "Títol del tema", "Escribe tu mensaje…": "Escriu el teu missatge…",
    "Todavía no hay mensajes. ¡Escribe el primero!": "Encara no hi ha missatges. Escriu el primer!", "Todavía no hay temas. ¡Abre el primero!": "Encara no hi ha temes. Obri el primer!", "{0} respuestas": "{0} respostes", "1 respuesta": "1 resposta",
    "🚩 Avisar al profe": "🚩 Avisar el profe", "✓ Avisado": "✓ Avisat", "¿Avisar a tu profe de este mensaje?": "Vols avisar el teu profe d'aquest missatge?", "🗑 Borrar": "🗑 Esborrar", "¿Borrar este mensaje?": "Vols esborrar aquest missatge?", "¿Borrar este tema y todas sus respuestas?": "Vols esborrar aquest tema i totes les respostes?",
    "⚠️ {0} avisos": "⚠️ {0} avisos", "⚠️ 1 aviso": "⚠️ 1 avís", "Quitar aviso": "Llevar l'avís", "profe": "profe",
    "Este foro está cerrado: se puede leer, pero no escribir.": "Aquest fòrum està tancat: es pot llegir, però no escriure.", "Ese mensaje tiene palabras que no se pueden usar. Cámbialo, por favor.": "Aquest missatge té paraules que no es poden usar. Canvia'l, per favor.",
    "Algunas palabras se han tapado con asteriscos.": "Algunes paraules s'han tapat amb asteriscs.", "Vas muy rápido. Espera un momento.": "Vas molt ràpid. Espera un moment.", "⚠ No se ha podido enviar.": "⚠ No s'ha pogut enviar.",
    "Escribe algo primero.": "Escriu alguna cosa primer.", "Ponle un título al tema.": "Posa-li un títol al tema.", "Solo texto y emojis. Sé amable: tu profe lo lee todo.": "Només text i emojis. Sigues amable: el teu profe ho llig tot.",
    "Este tema ya no existe.": "Aquest tema ja no existeix.", "Este foro ya no existe.": "Aquest fòrum ja no existeix.", "No puedes ver este foro.": "No pots veure aquest fòrum.",
    "← Profe": "← Profe", "Crea foros para una clase. Solo los ven sus alumnos y tú.": "Crea fòrums per a una classe. Només els veuen els seus alumnes i tu.", "Clase": "Classe", "Todavía no tienes clases.": "Encara no tens classes.",
    "➕ Crear un foro": "➕ Crear un fòrum", "Título": "Títol", "Tema o pregunta (opcional)": "Tema o pregunta (opcional)", "Tipo": "Tipus", "Los alumnos pueden abrir sus temas": "Els alumnes poden obrir els seus temes", "Los alumnos solo responden a mi tema": "Els alumnes només responen al meu tema",
    "Crear": "Crear", "✓ Foro creado": "✓ Fòrum creat", "Abrir": "Obrir", "🔒 Cerrar": "🔒 Tancar", "🔓 Reabrir": "🔓 Reobrir", "¿Borrar este foro y todos sus mensajes?": "Vols esborrar aquest fòrum i tots els missatges?", "Esta clase todavía no tiene foros.": "Aquesta classe encara no té fòrums.",
    "⚠️ Mensajes avisados": "⚠️ Missatges avisats", "Los mensajes salen al momento, con filtro de palabrotas. Puedes borrar cualquier mensaje, cerrar el foro (solo lectura) o borrarlo.": "Els missatges ixen al moment, amb filtre de paraulotes. Pots esborrar qualsevol missatge, tancar el fòrum (només lectura) o esborrar-lo.",
    "🧭 Panel de mis alumnos": "🧭 Panell dels meus alumnes", "Panel de mis alumnos": "Panell dels meus alumnes", "Elige qué ven los alumnos de esta clase en su «Panel de clase» y en qué orden. Siempre pueden pasar al «Panel libre».": "Tria què veuen els alumnes d'aquesta classe al «Panell de classe» i en quin ordre. Sempre poden passar al «Panell lliure».",
    "Subir": "Pujar", "Bajar": "Baixar", "💾 Guardar": "💾 Guardar", "✓ Guardado": "✓ Guardat", "⚠ No se ha podido guardar.": "⚠ No s'ha pogut guardar.", "Vista previa": "Vista prèvia", "Marca al menos una sección.": "Marca almenys una secció.",
    "Sin nada marcado, tus alumnos ven la web normal.": "Sense res marcat, els teus alumnes veuen la web normal.", "Quitar el panel": "Llevar el panell", "✓ Panel quitado: tus alumnos ven la web normal.": "✓ Panell llevat: els teus alumnes veuen la web normal.",
    "Panel de clase": "Panell de classe", "Panel libre": "Panell lliure", "🧭 Panel de clase": "🧭 Panell de classe", "🌍 Panel libre": "🌍 Panell lliure", "Lo ha preparado tu profe para {0}.": "L'ha preparat el teu profe per a {0}.",
    "Toda la web para aprender lo que quieras.": "Tota la web per aprendre el que vulgues.", "Tu profe ha preparado un panel de clase.": "El teu profe ha preparat un panell de classe.", "Ir al panel de clase": "Anar al panell de classe", "Tu profe no ha preparado ningún panel.": "El teu profe no ha preparat cap panell.",
    "Deberes": "Deures", "Tus deberes de clase.": "Els teus deures de classe.", "Lecturas": "Lectures", "Comprensiones lectoras por nivel.": "Comprensions lectores per nivell.", "Habla con tu clase.": "Parla amb la teua classe.", "Foro": "Fòrum"}};
const tl = (l, s, v) => String((TR[l] || {})[s] ?? s).replace(/\{(\d)\}/g, (_, i) => v[+i] ?? "");
const t = (s, ...v) => tl(LG(), s, v);
const dos = () => { try { return !!window.LYA?.both?.() && KN() && KN() !== LG(); } catch (e) { return false; } };
/* el alumno de A1: también en su idioma (en pequeño) */
const t2 = (s, ...v) => { const a = esc(t(s, ...v)); if (!dos()) return a; const b = tl(KN(), s, v); return b === t(s, ...v) ? a : `${a} <span class="nven">· ${esc(b)}</span>`; };
const nn = (n, uno, varios) => n === 1 ? t(uno) : t(varios, n);
const hora = ms => { try { return new Date(ms).toLocaleString(LG() === "ca" ? "ca-ES" : LG() === "en" ? "en-GB" : "es-ES", {day: "numeric", month: "short", hour: "2-digit", minute: "2-digit"}); } catch (e) { return ""; } };
const api = (r, m, d) => C().api ? C().api(r, m, d).catch(() => ({ok: false, code: 0, j: {}})) : Promise.resolve({ok: false, code: 0, j: {}});
const ERR = {palabras_no: "Ese mensaje tiene palabras que no se pueden usar. Cámbialo, por favor.", despacio: "Vas muy rápido. Espera un momento.", cerrado: "Este foro está cerrado: se puede leer, pero no escribir.", falta_texto: "Escribe algo primero.", falta_titulo: "Ponle un título al tema."};
const error = r => t(ERR[r.j?.error] || "⚠ No se ha podido enviar.");
const EMOJIS = ["😀", "😂", "😍", "🤔", "😮", "😢", "👍", "👏", "🙌", "❤️", "🎉", "⭐", "🔥", "✅"];
const MAXT = 500;

/* ---------- secciones del panel del alumno (las que ofrece la web en nav/nav.js) ---------- */
const NV = k => window.LYANav?.t ? LYANav.t(k) : k;
const SECC = [
  ["foro", "#foros", "💬", () => t("Foros de clase"), () => t("Habla con tu clase.")],
  ["deberes", "#deberes", "🗂️", () => t("Deberes"), () => t("Tus deberes de clase.")],
  ["codigo", "#grupo", "🔑", () => NV("codigo_t"), () => NV("codigo_t_p")],
  ["lecturas", "#aprender", "📚", () => t("Lecturas"), () => t("Comprensiones lectoras por nivel.")],
  ["temas", "#mis-temas", "📚", () => NV("t_tprofes"), () => NV("t_tprofes_p")],
  ["dictados", "#dictados", "✍️", () => NV("t_dictados"), () => NV("t_dictados_p")],
  ["canciones", "#canciones", "🎵", () => NV("t_canciones"), () => NV("t_canciones_p")],
  ["videos", "#videos", "📺", () => NV("t_videos"), () => NV("t_videos_p")],
  ["doblaje", "#doblaje", "🎬", () => NV("t_doblaje"), () => NV("t_doblaje_p")],
  ["camara", "#camara", "📷", () => NV("t_camara"), () => NV("t_camara_p")],
  ["mates", "#mates", "➗", () => NV("t_mates"), () => NV("t_mates_p")],
  ["mates-grupo", "#mates-grupo", "🏫", () => NV("t_mgrupo"), () => NV("t_mgrupo_p")],
  ["fpb", "#fpb", "🛠️", () => NV("t_fpb"), () => NV("t_fpb_p")],
  ["fpb-grupo", "#fpb-grupo", "🏫", () => NV("t_fgrupo"), () => NV("t_fgrupo_p")],
  ["juegos", "#practicar", "🎲", () => NV("t_juegos"), () => NV("t_juegos_p")],
  ["gramatica", "#practicar", "✏️", () => NV("t_gram"), () => NV("t_gram_p")],
  ["vocabulario", "#diccionario", "📖", () => NV("t_dicc"), () => NV("t_dicc_p")],
  ["fichas", "#fichas", "🃏", () => NV("t_fichas"), () => NV("t_fichas_p")],
  ["concursos", "#concursos", "🏆", () => NV("t_concursos"), () => NV("t_concursos_p")],
  ["duelo", "#duelo", "⚔️", () => NV("t_duelo"), () => NV("t_duelo_p")],
  ["escape", "#escape", "🔐", () => NV("t_escape"), () => NV("t_escape_p")],
  ["garabatos", "#garabatos", "✏️", () => NV("t_garabatos"), () => NV("t_garabatos_p")],
  ["mascota", "#mascota", "🐾", () => NV("t_mascota"), () => NV("t_mascota_p")],
  ["avatar", "#mi-avatar", "🙂", () => NV("t_avatar"), () => NV("t_avatar_p")],
  ["progreso", "#progreso", "🏅", () => NV("t_logros"), () => NV("t_logros_p")]];
const SEC = Object.fromEntries(SECC.map(x => [x[0], x]));
const tileSec = k => { const x = SEC[k]; if (!x) return ""; return `<a class="nvt fo-tile" href="${x[1]}" data-fo-sec="${k}"><span class="nvti" aria-hidden="true">${x[2]}</span><span class="nvtt"><b>${esc(x[3]())}</b><span>${esc(x[4]())}</span></span></a>`; };

/* ---------- panel del alumno: datos (se guardan también en el navegador para pintar la portada al momento) ---------- */
const kPanel = () => "lyaPanelClase:" + (C().usuario || ""), kModo = () => "lyaPanelModo:" + (C().usuario || "");
let MIO = null, cargandoMio = null;  /* {grupo, nombre, foros, panel} del alumno */
const mio = () => MIO || ls.get(kPanel());
async function cargarMio() {
  if (rol() !== "alumno" || !C().usuario) return null;
  cargandoMio ||= (async () => {
    const r = await api("foros"); cargandoMio = null; if (!r.ok) return mio();
    const antes = JSON.stringify(panelDe(mio())), nombreAntes = mio()?.nombre;
    MIO = r.j; ls.set(kPanel(), {grupo: r.j.grupo, nombre: r.j.nombre, panel: r.j.panel});
    /* si ha cambiado lo que tiene que ver en la portada, se vuelve a pintar */
    if ((antes !== JSON.stringify(panelDe(MIO)) || nombreAntes !== MIO.nombre) && window.LYA?.S?.view === "home") window.LYA.renderPage?.();
    return MIO;
  })();
  return cargandoMio;
}
const panelDe = M => M && M.grupo && M.panel && Array.isArray(M.panel.items) && M.panel.items.length ? M.panel.items.filter(k => SEC[k]) : null;
const modo = () => ls.get(kModo()) === "libre" ? "libre" : "clase";
function portada(app) {  /* index.html renderHome: true si pinta el panel de clase */
  if (rol() !== "alumno" || esProfe()) return false;
  const items = panelDe(mio()); if (!items || modo() === "libre") return false;
  pintarPanel(app, items, mio().nombre);
  return true;
}
function pintarPanel(app, items, nombre, vista) {
  const html = `<section class="wrap nvhub fo fo-panel"><div class="fo-top"><div><h1>🧭 ${t2("Panel de clase")}</h1><p class="nvsub">${esc(t("Lo ha preparado tu profe para {0}.", nombre || ""))}</p></div>
    ${vista ? "" : `<button type="button" class="btn" data-fo-modo="libre">${t2("🌍 Panel libre")}</button>`}</div>
    ${!vista && items.includes("deberes") && window.LYAAvisos ? LYAAvisos.html() : ""}
    <div class="nvtiles">${items.map(tileSec).join("")}</div></section>`;
  if (vista) return html;
  app.innerHTML = html;
}
const banda = () => rol() === "alumno" && panelDe(mio()) && modo() === "libre"
  ? `<p class="fo-banda">🧭 ${esc(t("Tu profe ha preparado un panel de clase."))} <button type="button" class="btn main" data-fo-modo="clase">${t2("Ir al panel de clase")}</button></p>` : "";
document.addEventListener("click", e => {
  const b = e.target.closest("[data-fo-modo]"); if (!b) return;
  ls.set(kModo(), b.dataset.foModo);
  if (!location.hash || location.hash === "#inicio") window.LYA?.renderPage?.(); else location.hash = "inicio";
  scrollTo(0, 0);
});

/* ---------- foros: alumno ---------- */
let appEl = null, poll = null, firma = "", ULT = null;
const parar = () => { clearInterval(poll); poll = null; };
const cab = (ic, tit, sub, atras) => `${atras ? `<p class="fo-atras"><a href="${atras[0]}">${esc(atras[1])}</a></p>` : ""}<h1>${ic} ${tit}</h1>${sub ? `<p class="nvsub">${sub}</p>` : ""}`;
const tipoTxt = f => f.tipo === "tema" ? t("Todos responden al tema") : t("Los alumnos abren temas");
const filaForo = (g, f, prof) => `<a class="fo-foro${f.avisos ? " fo-avisado" : ""}" href="#foro-${esc(g)}-${esc(f.id)}"><b>${f.tipo === "tema" ? "💬" : "🗂️"} ${esc(f.titulo)}</b>
  <span class="fo-meta">${esc(tipoTxt(f))} · ${esc(f.tipo === "libre" ? t("{0} temas", f.hilos || 0) : nn(f.n, "1 mensaje", "{0} mensajes"))}${f.ult ? " · " + esc(hora(f.ult)) : ""}${f.cerrado ? ` · <span class="fo-cerr">🔒 ${esc(t("Cerrado"))}</span>` : ""}${prof && f.avisos ? ` · <span class="fo-flag">${esc(nn(f.avisos, "⚠️ 1 aviso", "⚠️ {0} avisos"))}</span>` : ""}</span></a>`;
async function lista(app) {
  if (esProfe()) { location.replace("#profe-foros"); return; }
  app.innerHTML = `<section class="wrap nvhub fo">${cab("💬", t2("Foros de clase"), esc(t("Cargando…")))}</section>`;
  if (!C().usuario) { app.querySelector(".nvsub").textContent = t("Entra con tu cuenta para ver los foros de tu clase."); return; }
  const r = await api("foros"); if (app !== appEl || location.hash !== "#foros") return;
  if (!r.ok) { app.querySelector(".nvsub").textContent = t("No se ha podido cargar."); return; }
  const M = r.j;
  if (!M.grupo) { app.querySelector(".nvsub").textContent = t("Todavía no estás en ninguna clase. Pon el código que te dé tu profe en «Mi cuenta»."); return; }
  app.innerHTML = `<section class="wrap nvhub fo">${cab("💬", t2("Foros de clase"), esc(M.nombre) + " · " + esc(t("Habla con tu clase sobre lo que estáis aprendiendo.")))}
    ${M.foros.length ? `<div class="fo-foros">${M.foros.slice().reverse().map(f => filaForo(M.grupo, f)).join("")}</div>` : `<p class="fo-vacio">${esc(t("Tu profe todavía no ha abierto ningún foro."))}</p>`}</section>`;
}
const textoHTML = s => `<p class="fo-tx">${esc(s)}</p>`;
function msgHTML(m, P, yo, opts = {}) {
  const av = m.avisos ? `<span class="fo-flag">${esc(nn(m.avisos, "⚠️ 1 aviso", "⚠️ {0} avisos"))}</span>` : "";
  const bt = [P.moderar ? `<button type="button" class="btn fo-b" data-fo="borrar" data-id="${esc(m.id)}"${opts.hilo ? ' data-hilo="1"' : ""}>${esc(t("🗑 Borrar"))}</button>` : "",
    P.moderar && m.avisos ? `<button type="button" class="btn fo-b" data-fo="aviso-quitar" data-id="${esc(m.id)}">${esc(t("Quitar aviso"))}</button>` : "",
    !P.moderar && m.de !== yo ? (m.avisado ? `<span class="fo-ok">${esc(t("✓ Avisado"))}</span>` : `<button type="button" class="btn fo-b" data-fo="avisar" data-id="${esc(m.id)}">${esc(t("🚩 Avisar al profe"))}</button>`) : ""].join("");
  return `<li class="fo-m${m.profe ? " fo-mp" : ""}${m.avisos ? " fo-avisado" : ""}" data-mid="${esc(m.id)}"><div class="fo-mh"><b>${m.profe ? "🧑‍🏫 " : ""}${esc(m.de)}</b>${m.profe ? ` <small class="fo-tag">${esc(t("profe"))}</small>` : ""} <small>${esc(hora(m.t))}</small>${av}</div>
    ${opts.titulo && m.titulo ? `<h3 class="fo-ht">${esc(m.titulo)}</h3>` : ""}${textoHTML(m.texto)}${bt ? `<div class="fo-mb">${bt}</div>` : ""}</li>`;
}
const emojiBar = () => `<div class="fo-emo" role="group" aria-label="emoji">${EMOJIS.map(e => `<button type="button" class="fo-e" data-fo-emo="${e}">${e}</button>`).join("")}</div>`;
const formHTML = (clase, conTitulo, ph) => `<form class="fo-form ${clase}" novalidate>${conTitulo ? `<label class="fo-l">${esc(t("Título del tema"))}<input name="titulo" maxlength="80" autocomplete="off"></label>` : ""}
  <label class="fo-l"><span class="fo-sr">${esc(t(ph))}</span><textarea name="texto" rows="3" maxlength="${MAXT}" placeholder="${esc(t(ph))}"></textarea></label>${emojiBar()}
  <div class="fo-fb"><small class="fo-n">0 / ${MAXT}</small><button class="btn main" type="submit">${esc(t("Enviar"))}</button></div><p class="fo-msg" role="status"></p>
  <p class="fo-nota">${esc(t("Solo texto y emojis. Sé amable: tu profe lo lee todo."))}</p></form>`;
async function foro(app, g, fid, hid, suave) {
  const h0 = location.hash;
  if (!suave) app.innerHTML = `<section class="wrap nvhub fo">${cab("💬", t2("Foro"), esc(t("Cargando…")))}</section>`;
  const r = await api(`foros?grupo=${encodeURIComponent(g)}&foro=${encodeURIComponent(fid)}`);
  if (app !== appEl || location.hash !== h0) return;
  if (!r.ok) { parar(); const atr = [esProfe() ? "#profe-foros" : "#foros", t("← Foros")];
    app.innerHTML = `<section class="wrap nvhub fo">${cab("💬", t2("Foro"), esc(t(r.code === 403 ? "No puedes ver este foro." : r.code === 404 ? "Este foro ya no existe." : "No se ha podido cargar.")), atr)}</section>`; return; }
  const D = r.j, f = D.foro, P = D.puedo, ms = D.mensajes, yo = D.yo;
  const nueva = JSON.stringify([f, P, ms]); if (suave && nueva === firma) return; firma = nueva; ULT = D;
  const atras = esProfe() ? ["#profe-foros", t("← Foros")] : ["#foros", t("← Foros")];
  const cerr = f.cerrado ? `<p class="fo-cerrado">🔒 ${esc(t("Este foro está cerrado: se puede leer, pero no escribir."))}</p>` : "";
  const intro = f.texto ? `<div class="fo-intro">${textoHTML(f.texto)}</div>` : "";
  let cuerpoH;
  if (f.tipo === "libre" && hid) {
    const h = ms.find(m => m.id === hid && !m.hilo);
    if (!h) { cuerpoH = `<p class="fo-vacio">${esc(t("Este tema ya no existe."))}</p>`; }
    else { const rs = ms.filter(m => m.hilo === hid);
      cuerpoH = `<ul class="fo-ms">${msgHTML(h, P, yo, {titulo: true, hilo: true})}${rs.map(m => msgHTML(m, P, yo)).join("")}</ul>`; }
    atras[0] = `#foro-${g}-${fid}`; atras[1] = t("← Volver al foro");
    const fm = app.querySelector(".fo-resp"), guard = fm ? fm.texto.value : "";
    app.innerHTML = `<section class="wrap nvhub fo">${cab("💬", esc(h ? h.titulo : f.titulo), esc(D.clase) + " · " + esc(f.titulo), atras)}${cerr}<div class="fo-lista">${cuerpoH}</div>
      ${h && P.escribir ? `<h2 class="nvh2">${t2("Responder")}</h2>${formHTML("fo-resp", false, "Escribe tu respuesta…")}` : ""}</section>`;
    if (guard && app.querySelector(".fo-resp")) app.querySelector(".fo-resp").texto.value = guard;
  } else if (f.tipo === "libre") {
    const hs = ms.filter(m => m.titulo && !m.hilo).reverse();
    const lst = hs.length ? `<div class="fo-foros">${hs.map(m => { const n = ms.filter(x => x.hilo === m.id), av = (m.avisos || 0) + n.reduce((a, x) => a + (x.avisos || 0), 0), ult = n.length ? n[n.length - 1].t : m.t;
      return `<a class="fo-foro${av ? " fo-avisado" : ""}" href="#foro-${esc(g)}-${esc(fid)}-${esc(m.id)}"><b>${esc(m.titulo)}</b><span class="fo-meta">${m.profe ? "🧑‍🏫 " : ""}${esc(m.de)} · ${esc(nn(n.length, "1 respuesta", "{0} respuestas"))} · ${esc(hora(ult))}${av ? ` · <span class="fo-flag">${esc(nn(av, "⚠️ 1 aviso", "⚠️ {0} avisos"))}</span>` : ""}</span></a>`; }).join("")}</div>`
      : `<p class="fo-vacio">${esc(t("Todavía no hay temas. ¡Abre el primero!"))}</p>`;
    const fm = app.querySelector(".fo-hilo"), guard = fm ? [fm.titulo.value, fm.texto.value, !!fm.closest("details")?.open] : null;
    app.innerHTML = `<section class="wrap nvhub fo">${cab("🗂️", esc(f.titulo), esc(D.clase) + " · " + esc(tipoTxt(f)), atras)}${cerr}${intro}
      ${P.hilo ? `<details class="fo-nuevo"${guard && guard[2] ? " open" : ""}><summary class="btn main">${t2("➕ Abrir un tema")}</summary>${formHTML("fo-hilo", true, "Escribe tu mensaje…")}</details>` : ""}<div class="fo-lista">${lst}</div></section>`;
    if (guard && app.querySelector(".fo-hilo")) { const n = app.querySelector(".fo-hilo"); n.titulo.value = guard[0]; n.texto.value = guard[1]; }
  } else {
    const fm = app.querySelector(".fo-resp"), guard = fm ? fm.texto.value : "";
    app.innerHTML = `<section class="wrap nvhub fo">${cab("💬", esc(f.titulo), esc(D.clase) + " · " + esc(tipoTxt(f)), atras)}${cerr}${intro}
      <div class="fo-lista">${ms.length ? `<ul class="fo-ms">${ms.map(m => msgHTML(m, P, yo)).join("")}</ul>` : `<p class="fo-vacio">${esc(t("Todavía no hay mensajes. ¡Escribe el primero!"))}</p>`}</div>
      ${P.escribir ? `<h2 class="nvh2">${t2("Responder")}</h2>${formHTML("fo-resp", false, "Escribe tu respuesta…")}` : ""}</section>`;
    if (guard && app.querySelector(".fo-resp")) app.querySelector(".fo-resp").texto.value = guard;
  }
  app.querySelector(".fo")?.setAttribute("data-g", g); app.querySelector(".fo")?.setAttribute("data-f", fid); if (hid) app.querySelector(".fo")?.setAttribute("data-h", hid);
  /* cada 10 s, mientras esté abierto (y la pestaña visible) */
  if (!poll) poll = setInterval(() => { if (location.hash !== h0 || !document.body.contains(app)) return parar(); if (!document.hidden && !document.activeElement?.closest?.(".fo-form")) foro(app, g, fid, hid, true); }, 10000);
}
const actual = () => { const s = document.querySelector(".fo[data-f]"); return s ? {g: s.dataset.g, f: s.dataset.f, h: s.dataset.h || null} : null; };
const refrescar = () => { const a = actual(); if (a && appEl) { firma = ""; return foro(appEl, a.g, a.f, a.h, true); } };
document.addEventListener("input", e => { const fm = e.target.closest?.(".fo-form"); if (fm && e.target.name === "texto") fm.querySelector(".fo-n").textContent = `${Array.from(e.target.value).length} / ${MAXT}`; });
document.addEventListener("click", async e => {
  const em = e.target.closest("[data-fo-emo]");
  if (em) { const ta = em.closest(".fo-form").texto, p = ta.selectionStart ?? ta.value.length; ta.value = (ta.value.slice(0, p) + em.dataset.foEmo + ta.value.slice(ta.selectionEnd ?? p)).slice(0, MAXT); ta.focus(); ta.dispatchEvent(new Event("input", {bubbles: true})); return; }
  const b = e.target.closest("[data-fo]"); if (!b) return;
  const a = actual(), k = b.dataset.fo; if (!a && !/^pf-/.test(k)) return;
  if (k === "borrar") { if (!confirm(t(b.dataset.hilo ? "¿Borrar este tema y todas sus respuestas?" : "¿Borrar este mensaje?"))) return;
    b.disabled = true; await api("foros", "POST", {accion: "borrar", grupo: a.g, foro: a.f, id: b.dataset.id});
    if (b.dataset.hilo && a.h) { location.hash = `foro-${a.g}-${a.f}`; return; } return refrescar(); }
  if (k === "avisar") { if (!confirm(t("¿Avisar a tu profe de este mensaje?"))) return; b.disabled = true; const r = await api("foros", "POST", {accion: "avisar", grupo: a.g, foro: a.f, id: b.dataset.id}); if (r.ok) b.outerHTML = `<span class="fo-ok">${esc(t("✓ Avisado"))}</span>`; else b.disabled = false; return; }
  if (k === "aviso-quitar") { b.disabled = true; await api("foros", "POST", {accion: "aviso_quitar", grupo: a.g, foro: a.f, id: b.dataset.id}); return refrescar(); }
});
document.addEventListener("submit", async e => {
  const fm = e.target.closest?.(".fo-form"); if (!fm || fm.closest(".fo-prof")) return;
  e.preventDefault(); const a = actual(); if (!a) return;
  const msg = fm.querySelector(".fo-msg"), tx = fm.texto.value.trim(), ti = fm.titulo ? fm.titulo.value.trim() : null;
  if (fm.titulo && !ti) { msg.textContent = t("Ponle un título al tema."); fm.titulo.focus(); return; }
  if (!tx) { msg.textContent = t("Escribe algo primero."); fm.texto.focus(); return; }
  const bt = fm.querySelector("[type=submit]"); bt.disabled = true; msg.textContent = "";
  const r = await api("foros", "POST", {accion: "escribir", grupo: a.g, foro: a.f, texto: tx, ...(fm.titulo ? {titulo: ti} : {}), ...(a.h ? {hilo: a.h} : {})});
  bt.disabled = false;
  if (!r.ok) { msg.textContent = error(r); return; }
  fm.reset(); fm.querySelector(".fo-n").textContent = `0 / ${MAXT}`;
  const aviso = r.j.tapado ? t("Algunas palabras se han tapado con asteriscos.") : "";
  if (fm.titulo && r.j.mensaje) { location.hash = `foro-${a.g}-${a.f}-${r.j.mensaje.id}`; return; }
  await refrescar(); const m2 = appEl?.querySelector(".fo-resp .fo-msg"); if (m2 && aviso) m2.textContent = aviso;
  const ul = appEl?.querySelector(".fo-ms li:last-child"); ul?.scrollIntoView?.({block: "nearest"});
});

/* ---------- foros: profe (#profe-foros) ---------- */
const kClase = "lyaProfeClase";
const claseSel = (cl, sel) => `<label class="pf-sel fo-sel">${esc(t("Clase"))} <select data-fo-clase>${Object.entries(cl).map(([id, n]) => `<option value="${esc(id)}"${id === sel ? " selected" : ""}>${esc(n)}</option>`).join("")}</select></label>`;
const claseDe = cl => { let c = null; try { c = localStorage.getItem(kClase); } catch (e) {} return cl[c] ? c : Object.keys(cl)[0] || ""; };
async function profeForos(app, msgOk) {
  if (!esProfe()) { app.innerHTML = `<section class="wrap nvhub fo">${cab("💬", esc(t("Foros de clase")), "")}</section>`; return; }
  if (!app.querySelector(".fo-prof")) app.innerHTML = `<section class="wrap nvhub fo fo-prof">${cab("💬", esc(t("Foros de clase")), esc(t("Cargando…")), ["#profe", t("← Profe")])}</section>`;
  const r = await api("foros"); if (app !== appEl || location.hash !== "#profe-foros") return;
  if (!r.ok) { app.querySelector(".nvsub").textContent = t("No se ha podido cargar."); return; }
  const cl = r.j.clases || {}, g = claseDe(cl), F = ((r.j.foros || {})[g] || []).slice().reverse(), adm = !!r.j.admin;
  if (!g) { app.innerHTML = `<section class="wrap nvhub fo fo-prof">${cab("💬", esc(t("Foros de clase")), esc(t("Todavía no tienes clases.")), ["#profe", t("← Profe")])}<p><a class="btn main" href="#profe-clases">🏫 ${esc(t("Clase"))}</a></p></section>`; return; }
  const avisados = F.filter(f => f.avisos);
  app.innerHTML = `<section class="wrap nvhub fo fo-prof">${cab("💬", esc(t("Foros de clase")), esc(t("Crea foros para una clase. Solo los ven sus alumnos y tú.")), ["#profe", t("← Profe")])}
    <div class="fo-top">${claseSel(cl, g)}</div>
    ${avisados.length ? `<div class="fo-alerta"><b>${esc(t("⚠️ Mensajes avisados"))}</b> ${avisados.map(f => `<a href="#foro-${esc(g)}-${esc(f.id)}">${esc(f.titulo)} (${f.avisos})</a>`).join(" · ")}</div>` : ""}
    ${adm ? "" : `<details class="fo-nuevo"${F.length ? "" : " open"}><summary class="btn main">${esc(t("➕ Crear un foro"))}</summary>
      <form class="fo-form fo-crear" novalidate><label class="fo-l">${esc(t("Título"))}<input name="titulo" maxlength="80" required autocomplete="off"></label>
      <label class="fo-l">${esc(t("Tema o pregunta (opcional)"))}<textarea name="texto" rows="3" maxlength="1000"></textarea></label>
      <fieldset class="fo-tipo"><legend>${esc(t("Tipo"))}</legend><label><input type="radio" name="tipo" value="libre" checked> 🗂️ ${esc(t("Los alumnos pueden abrir sus temas"))}</label><label><input type="radio" name="tipo" value="tema"> 💬 ${esc(t("Los alumnos solo responden a mi tema"))}</label></fieldset>
      <div class="fo-fb"><span></span><button class="btn main" type="submit">${esc(t("Crear"))}</button></div><p class="fo-msg" role="status"></p></form></details>`}
    <p class="fo-nota">${esc(t("Los mensajes salen al momento, con filtro de palabrotas. Puedes borrar cualquier mensaje, cerrar el foro (solo lectura) o borrarlo."))}</p>
    <p class="fo-msg" role="status" id="fo-pm">${msgOk ? esc(msgOk) : ""}</p>
    ${F.length ? `<div class="fo-foros">${F.map(f => `<div class="fo-pfila">${filaForo(g, f, true)}<div class="fo-mb">
      <a class="btn fo-b" href="#foro-${esc(g)}-${esc(f.id)}">${esc(t("Abrir"))}</a>${adm ? "" : `<button type="button" class="btn fo-b" data-fop="cerrar" data-id="${esc(f.id)}" data-c="${f.cerrado ? 0 : 1}">${esc(t(f.cerrado ? "🔓 Reabrir" : "🔒 Cerrar"))}</button>
      <button type="button" class="btn fo-b" data-fop="borrar" data-id="${esc(f.id)}">${esc(t("🗑 Borrar"))}</button>`}</div></div>`).join("")}</div>` : `<p class="fo-vacio">${esc(t("Esta clase todavía no tiene foros."))}</p>`}</section>`;
  app.querySelector(".fo-prof").dataset.g = g;
}
document.addEventListener("change", e => {
  if (!e.target.matches?.("[data-fo-clase]")) return;
  try { localStorage.setItem(kClase, e.target.value); } catch (er) {}
  if (appEl) render(appEl);
});
document.addEventListener("click", async e => {
  const b = e.target.closest("[data-fop]"); if (!b) return;
  const g = b.closest(".fo-prof")?.dataset.g; if (!g) return;
  if (b.dataset.fop === "borrar" && !confirm(t("¿Borrar este foro y todos sus mensajes?"))) return;
  b.disabled = true;
  await api("foros", "POST", b.dataset.fop === "borrar" ? {accion: "foro_borrar", grupo: g, foro: b.dataset.id} : {accion: "foro_cerrar", grupo: g, foro: b.dataset.id, cerrado: b.dataset.c === "1"});
  profeForos(appEl);
});
document.addEventListener("submit", async e => {
  const fm = e.target.closest?.(".fo-crear"); if (!fm) return;
  e.preventDefault(); const g = fm.closest(".fo-prof").dataset.g, msg = fm.querySelector(".fo-msg");
  if (!fm.titulo.value.trim()) { msg.textContent = t("Ponle un título al tema."); fm.titulo.focus(); return; }
  const bt = fm.querySelector("[type=submit]"); bt.disabled = true;
  const r = await api("foros", "POST", {accion: "foro_crear", grupo: g, titulo: fm.titulo.value, texto: fm.texto.value, tipo: fm.tipo.value});
  bt.disabled = false;
  if (!r.ok) { msg.textContent = t("⚠ No se ha podido guardar."); return; }
  profeForos(appEl, t("✓ Foro creado"));
});

/* ---------- panel del alumno: profe (#profe-panel-alumno) ---------- */
let ORDEN = null;  /* [[clave, marcada]] de la clase abierta */
const ORDEN_BASE = ["foro", "deberes", "codigo", "lecturas", "mates", "fpb", "juegos", "concursos"];
async function profePanel(app) {
  if (!esProfe()) { app.innerHTML = `<section class="wrap nvhub fo">${cab("🧭", esc(t("Panel de mis alumnos")), "")}</section>`; return; }
  app.innerHTML = `<section class="wrap nvhub fo fo-prof fo-pp">${cab("🧭", esc(t("Panel de mis alumnos")), esc(t("Cargando…")), ["#profe", t("← Profe")])}</section>`;
  const r = await api("foros"); if (app !== appEl) return;
  const cl = (r.ok && r.j.clases) || {}, g = claseDe(cl);
  if (!g) { app.querySelector(".nvsub").textContent = t(r.ok ? "Todavía no tienes clases." : "No se ha podido cargar."); return; }
  const p = await api("foros?panel=" + encodeURIComponent(g)); if (app !== appEl) return;
  const marc = (p.ok && p.j.panel && p.j.panel.items) || [];
  const resto = [...ORDEN_BASE, ...SECC.map(x => x[0])].filter((k, i, a) => a.indexOf(k) === i && !marc.includes(k));
  ORDEN = [...marc.filter(k => SEC[k]).map(k => [k, true]), ...resto.map(k => [k, false])];
  app.innerHTML = `<section class="wrap nvhub fo fo-prof fo-pp" data-g="${esc(g)}">${cab("🧭", esc(t("Panel de mis alumnos")), esc(t("Elige qué ven los alumnos de esta clase en su «Panel de clase» y en qué orden. Siempre pueden pasar al «Panel libre».")), ["#profe", t("← Profe")])}
    <div class="fo-top">${claseSel(cl, g)}</div>
    <div class="fo-ppcols"><div><ol class="fo-orden" data-fo-orden></ol>
      <div class="fo-fb"><button type="button" class="btn" data-fopp="quitar">${esc(t("Quitar el panel"))}</button><button type="button" class="btn main" data-fopp="guardar">${esc(t("💾 Guardar"))}</button></div>
      <p class="fo-msg" role="status" data-fopp-msg>${marc.length ? "" : esc(t("Sin nada marcado, tus alumnos ven la web normal."))}</p></div>
      <div class="fo-prev"><h2 class="nvh2">👀 ${esc(t("Vista previa"))}</h2><div data-fo-prev></div></div></div></section>`;
  pintarOrden();
}
function pintarOrden() {
  const ol = document.querySelector("[data-fo-orden]"); if (!ol) return;
  ol.innerHTML = ORDEN.map(([k, on], i) => { const x = SEC[k]; return `<li class="fo-oi${on ? " on" : ""}"><label><input type="checkbox" data-fopp-chk="${i}"${on ? " checked" : ""}> <span aria-hidden="true">${x[2]}</span> ${esc(x[3]())}</label>
    <span class="fo-ob"><button type="button" class="btn fo-b" data-fopp="up" data-i="${i}" aria-label="${esc(t("Subir"))}: ${esc(x[3]())}"${i ? "" : " disabled"}>↑</button><button type="button" class="btn fo-b" data-fopp="down" data-i="${i}" aria-label="${esc(t("Bajar"))}: ${esc(x[3]())}"${i < ORDEN.length - 1 ? "" : " disabled"}>↓</button></span></li>`; }).join("");
  const items = ORDEN.filter(x => x[1]).map(x => x[0]), pv = document.querySelector("[data-fo-prev]"), nom = document.querySelector("[data-fo-clase]")?.selectedOptions[0]?.textContent || "";
  pv.innerHTML = items.length ? `<div class="fo-prevcaja" aria-hidden="true" inert>${pintarPanel(null, items, nom, true)}</div>` : `<p class="fo-vacio">${esc(t("Sin nada marcado, tus alumnos ven la web normal."))}</p>`;
}
document.addEventListener("change", e => { const c = e.target.closest?.("[data-fopp-chk]"); if (!c || !ORDEN) return; ORDEN[+c.dataset.foppChk][1] = c.checked; pintarOrden(); document.querySelector(`[data-fopp-chk="${c.dataset.foppChk}"]`)?.focus(); });
document.addEventListener("click", async e => {
  const b = e.target.closest("[data-fopp]"); if (!b || !ORDEN) return;
  const k = b.dataset.fopp, i = +b.dataset.i, g = b.closest(".fo-pp")?.dataset.g, msg = document.querySelector("[data-fopp-msg]");
  if (k === "up" || k === "down") { const j = k === "up" ? i - 1 : i + 1; if (j < 0 || j >= ORDEN.length) return; [ORDEN[i], ORDEN[j]] = [ORDEN[j], ORDEN[i]]; pintarOrden();
    const nb = document.querySelector(`[data-fopp="${k}"][data-i="${j}"]`); (nb && !nb.disabled ? nb : document.querySelector(`[data-fopp-chk="${j}"]`))?.focus(); return; }
  const items = k === "quitar" ? [] : ORDEN.filter(x => x[1]).map(x => x[0]);
  if (k === "guardar" && !items.length) { msg.textContent = t("Marca al menos una sección."); return; }
  b.disabled = true; const r = await api("foros", "POST", {accion: "panel", grupo: g, items}); b.disabled = false;
  if (k === "quitar" && r.ok) { ORDEN.forEach(x => x[1] = false); pintarOrden(); }
  msg.textContent = !r.ok ? t("⚠ No se ha podido guardar.") : k === "quitar" ? t("✓ Panel quitado: tus alumnos ven la web normal.") : t("✓ Guardado");
});

/* ---------- rutas ---------- */
const ID = "[a-f0-9]{12}";
const RE_FORO = new RegExp(`^foro-(${ID})-(${ID})(?:-(${ID}))?$`);
const isForo = h => h === "foros" || h === "profe-foros" || h === "profe-panel-alumno" || h === "panel-clase" || RE_FORO.test(h);
function render(app) {
  appEl = app; parar(); firma = "";
  const h = location.hash.slice(1), m = h.match(RE_FORO);
  try { window.LYA?.setAcc?.("#ff4141"); } catch (e) {}
  if (m) return foro(app, m[1], m[2], m[3] || null);
  if (h === "profe-foros") return profeForos(app);
  if (h === "profe-panel-alumno") return profePanel(app);
  if (h === "panel-clase") { const it = panelDe(mio());
    if (it) { pintarPanel(app, it, mio().nombre); return; }
    app.innerHTML = `<section class="wrap nvhub fo">${cab("🧭", t2("Panel de clase"), esc(t("Tu profe no ha preparado ningún panel.")))}</section>`; cargarMio().then(M => panelDe(M) && location.hash === "#panel-clase" && render(app)); return; }
  return lista(app);
}
/* tarjeta para #grupo (nav/nav.js) y botones para la portada del profe (profe/profe.js) */
const tile = () => C().usuario ? `<a class="nvt" href="${esProfe() ? "#profe-foros" : "#foros"}"><span class="nvti" aria-hidden="true">💬</span><span class="nvtt"><b>${t2("Foros de clase")}</b><span>${esc(t("Habla con tu clase."))}</span></span></a>` : "";
const botonesProfe = () => `<a class="btn" href="#profe-foros">${esc(t("💬 Foros de clase"))}</a><a class="btn" href="#profe-panel-alumno">${esc(t("🧭 Panel de mis alumnos"))}</a>`;

/* al empezar: el alumno pide su panel (y lo guarda para la próxima vez) */
setTimeout(() => cargarMio(), 0);
addEventListener("storage", e => { if (e.key === "lyaCuenta") { MIO = null; setTimeout(() => cargarMio(), 300); } });
window.LYAForos = {isForo, render, portada, banda, tile, botonesProfe, cargarMio, SECC: SECC.map(x => x[0]), t};
})();
