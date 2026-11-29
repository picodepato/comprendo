/* COMPRENDO · «🐞 Reportar un fallo / 💡 Sugerir algo» (solo profes).
   - Botón flotante pequeño (abajo a la izquierda) en todas las pantallas para los profes, y botón en su portada (profe/profe.js).
   - Ventana: fallo o idea, texto (máx. 1000), y se añade sola la pantalla en la que estaba (#hash) y el tamaño de pantalla.
   - «Mis envíos»: el profe ve si el admin ya lo ha visto o hecho.
   - Admin: LYAReportes.admin() abre la lista (marcar visto / hecho, borrar). Botón en su panel (panel-admin.js).
   Datos: /api/reportes (api/_reportes.js). Todo lo que escribe el profe se escapa al pintarlo. */
(() => {
const C = () => window.LYACuentas || {};
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
const esProfe = () => ["profe", "admin"].includes(C().rol);
const LG = () => { const l = window.LYA?.S?.learn; return l === "en" || l === "ca" ? l : "es"; };
const TR = {
  en: {"🐞 Reportar un fallo o sugerir algo": "🐞 Report a bug or suggest something", "Reportar un fallo o sugerir algo": "Report a bug or suggest something",
    "¿Qué quieres contarnos?": "What would you like to tell us?", "🐞 Algo no funciona": "🐞 Something doesn't work", "💡 Una idea nueva para la app": "💡 A new idea for the app",
    "Cuéntalo con detalle": "Tell us in detail", "Qué estabas haciendo, qué esperabas y qué ha pasado.": "What you were doing, what you expected and what happened.", "¿Qué te gustaría que tuviera la web?": "What would you like the site to have?",
    "Se añade sola la pantalla en la que estás: {0}": "The screen you are on is added automatically: {0}", "No escribas nombres ni datos de tus alumnos.": "Don't write your students' names or personal data.",
    "📨 Enviar": "📨 Send", "✓ ¡Gracias! Lo ha recibido el administrador.": "✓ Thank you! The administrator has received it.", "Escribe al menos 5 letras.": "Write at least 5 letters.",
    "Has enviado muchos hoy. Prueba mañana.": "You have sent many today. Try tomorrow.", "⚠ No se ha podido enviar.": "⚠ It could not be sent.",
    "Mis envíos": "My reports", "Todavía no has enviado nada.": "You haven't sent anything yet.", "Nuevo": "New", "Visto": "Seen", "Hecho": "Done",
    "🐞 Fallos y sugerencias": "🐞 Bugs and suggestions", "Todos": "All", "Fallos": "Bugs", "Ideas": "Ideas", "Pendientes": "Pending",
    "Marcar visto": "Mark seen", "Marcar hecho": "Mark done", "Borrar": "Delete", "No hay nada por aquí.": "Nothing here.", "Cargando…": "Loading…", "No se ha podido cargar.": "It could not be loaded.", "Pantalla": "Screen"},
  ca: {"🐞 Reportar un fallo o sugerir algo": "🐞 Informar d'un error o suggerir alguna cosa", "Reportar un fallo o sugerir algo": "Informar d'un error o suggerir alguna cosa",
    "¿Qué quieres contarnos?": "Què ens vols contar?", "🐞 Algo no funciona": "🐞 Alguna cosa no funciona", "💡 Una idea nueva para la app": "💡 Una idea nova per a l'app",
    "Cuéntalo con detalle": "Explica-ho amb detall", "Qué estabas haciendo, qué esperabas y qué ha pasado.": "Què estaves fent, què esperaves i què ha passat.", "¿Qué te gustaría que tuviera la web?": "Què t'agradaria que tinguera la web?",
    "Se añade sola la pantalla en la que estás: {0}": "S'afegeix sola la pantalla on estàs: {0}", "No escribas nombres ni datos de tus alumnos.": "No escrigues noms ni dades dels teus alumnes.",
    "📨 Enviar": "📨 Enviar", "✓ ¡Gracias! Lo ha recibido el administrador.": "✓ Gràcies! L'ha rebut l'administrador.", "Escribe al menos 5 letras.": "Escriu almenys 5 lletres.",
    "Has enviado muchos hoy. Prueba mañana.": "N'has enviat molts hui. Prova-ho demà.", "⚠ No se ha podido enviar.": "⚠ No s'ha pogut enviar.",
    "Mis envíos": "Els meus enviaments", "Todavía no has enviado nada.": "Encara no has enviat res.", "Nuevo": "Nou", "Visto": "Vist", "Hecho": "Fet",
    "🐞 Fallos y sugerencias": "🐞 Errors i suggeriments", "Todos": "Tots", "Fallos": "Errors", "Ideas": "Idees", "Pendientes": "Pendents",
    "Marcar visto": "Marcar vist", "Marcar hecho": "Marcar fet", "Borrar": "Esborrar", "No hay nada por aquí.": "No hi ha res per ací.", "Cargando…": "Carregant…", "No se ha podido cargar.": "No s'ha pogut carregar.", "Pantalla": "Pantalla"}
};
const t = (k, ...a) => String((TR[LG()] || {})[k] ?? k).replace(/\{(\d)\}/g, (m, i) => a[i] ?? "");
const fecha = ms => new Date(ms).toLocaleDateString(LG() === "en" ? "en-GB" : LG() === "ca" ? "ca-ES" : "es-ES", {day: "numeric", month: "short", hour: "2-digit", minute: "2-digit"});
const EST = {nuevo: "🆕 " , visto: "👀 ", hecho: "✅ "}, nEst = e => EST[e] + t({nuevo: "Nuevo", visto: "Visto", hecho: "Hecho"}[e]);
let desde = "";

/* ---------- ventana del profe ---------- */
function abrir() {
  const ui = C().ui; if (!ui) return;
  desde = location.hash || "#inicio";
  ui.ventana(`<h2>${t("🐞 Reportar un fallo o sugerir algo")}</h2>
    <form class="rp" id="rpf">
      <fieldset class="rp-tipo"><legend>${t("¿Qué quieres contarnos?")}</legend>
        <label><input type="radio" name="tipo" value="fallo" checked> ${t("🐞 Algo no funciona")}</label>
        <label><input type="radio" name="tipo" value="idea"> ${t("💡 Una idea nueva para la app")}</label></fieldset>
      <label class="rp-tx">${t("Cuéntalo con detalle")}<textarea name="texto" rows="5" maxlength="1000" required placeholder="${esc(t("Qué estabas haciendo, qué esperabas y qué ha pasado."))}"></textarea></label>
      <p class="rp-nota"><small>${t("Se añade sola la pantalla en la que estás: {0}", `<code>${esc(desde)}</code>`)} · ${t("No escribas nombres ni datos de tus alumnos.")}</small></p>
      <p><button class="btn main" type="submit">${t("📨 Enviar")}</button></p>
      <p class="ctam" id="rpm" role="status"></p>
    </form>
    <details class="rp-mios" id="rpmios"><summary>${t("Mis envíos")}</summary><div id="rplista"><p class="ctas">${t("Cargando…")}</p></div></details>`);
  const f = ui.$d("#rpf");
  f.querySelectorAll("[name=tipo]").forEach(r => r.onchange = () => f.texto.placeholder = t(f.tipo.value === "idea" ? "¿Qué te gustaría que tuviera la web?" : "Qué estabas haciendo, qué esperabas y qué ha pasado."));
  f.onsubmit = async e => {
    e.preventDefault();
    const m = ui.$d("#rpm"), b = f.querySelector("[type=submit]"), texto = f.texto.value.trim();
    if (texto.length < 5) { m.textContent = t("Escribe al menos 5 letras."); return; }
    b.disabled = true;
    let r; try { r = await C().api("reportes", "POST", {tipo: f.tipo.value, texto, donde: desde, pantalla: innerWidth + "x" + innerHeight}); } catch (e) { r = {ok: false, j: {}}; }
    b.disabled = false;
    if (r.ok) { f.texto.value = ""; m.textContent = t("✓ ¡Gracias! Lo ha recibido el administrador."); mios(); }
    else m.textContent = t(r.code === 429 ? "Has enviado muchos hoy. Prueba mañana." : r.j.error === "texto_no_valido" ? "Escribe al menos 5 letras." : "⚠ No se ha podido enviar.");
  };
  ui.$d("#rpmios").ontoggle = e => e.target.open && mios();
}
async function mios() {
  const el = C().ui?.$d("#rplista"); if (!el) return;
  let r; try { r = await C().api("reportes"); } catch (e) { r = {ok: false}; }
  if (!r.ok) { el.innerHTML = `<p class="ctam">${t("No se ha podido cargar.")}</p>`; return; }
  const L = r.j.reportes || [];
  el.innerHTML = L.length ? `<ul class="rp-l">${L.map(x => `<li><span class="rp-est rp-${esc(x.estado)}">${nEst(x.estado)}</span> ${x.tipo === "idea" ? "💡" : "🐞"} ${esc(x.texto.slice(0, 140))}${x.texto.length > 140 ? "…" : ""} <small>· ${fecha(x.t)}</small></li>`).join("")}</ul>` : `<p class="ctas">${t("Todavía no has enviado nada.")}</p>`;
}

/* ---------- lista del admin ---------- */
let filtro = "pend";
async function admin() {
  const ui = C().ui; if (!ui) return;
  ui.ventana(`<h2>${t("🐞 Fallos y sugerencias")}</h2><p class="ctas">${t("Cargando…")}</p>`); ui.dlg.classList.add("ancha");
  let r; try { r = await C().api("reportes"); } catch (e) { r = {ok: false}; }
  if (!r.ok) { ui.ventana(`<h2>${t("🐞 Fallos y sugerencias")}</h2><p class="ctam">${t("No se ha podido cargar.")}</p>`); return; }
  const L = r.j.reportes || [], F = {pend: x => x.estado !== "hecho", fallo: x => x.tipo === "fallo", idea: x => x.tipo === "idea", todos: () => true};
  const vis = L.filter(F[filtro]);
  ui.ventana(`<h2>${t("🐞 Fallos y sugerencias")}</h2>
    <div class="ctatabs rp-fil">${[["pend", "Pendientes"], ["fallo", "Fallos"], ["idea", "Ideas"], ["todos", "Todos"]].map(([k, n]) => `<button type="button" class="btn${k === filtro ? " main" : ""}" data-rpf="${k}">${t(n)} (${L.filter(F[k]).length})</button>`).join("")}</div>
    ${vis.length ? `<ul class="ctali rp-adm">${vis.map(x => `<li data-rpid="${esc(x.id)}"><p class="rp-tt">${x.tipo === "idea" ? "💡" : "🐞"} <span class="rp-est rp-${esc(x.estado)}">${nEst(x.estado)}</span></p><p class="rp-txt">${esc(x.texto)}</p>
      <small>👤 ${esc(x.usuario)} · ${fecha(x.t)}${x.donde ? ` · ${t("Pantalla")}: <code>${esc(x.donde)}</code>` : ""}${x.pantalla ? ` · ${esc(x.pantalla)}` : ""}</small>
      <p class="rp-bt">${x.estado !== "visto" && x.estado !== "hecho" ? `<button class="btn" type="button" data-rpe="visto">${t("Marcar visto")}</button>` : ""}${x.estado !== "hecho" ? `<button class="btn main" type="button" data-rpe="hecho">${t("Marcar hecho")}</button>` : ""}<button class="btn" type="button" data-rpb>${t("Borrar")}</button></p></li>`).join("")}</ul>` : `<p class="ctas">${t("No hay nada por aquí.")}</p>`}`);
  ui.dlg.classList.add("ancha");
  ui.dlg.querySelectorAll("[data-rpf]").forEach(b => b.onclick = () => { filtro = b.dataset.rpf; admin(); });
  ui.dlg.querySelectorAll("[data-rpe],[data-rpb]").forEach(b => b.onclick = async () => {
    b.disabled = true; const id = b.closest("[data-rpid]").dataset.rpid;
    await C().api("reportes", b.dataset.rpe ? "PATCH" : "DELETE", b.dataset.rpe ? {id, estado: b.dataset.rpe} : {id}).catch(() => {});
    admin();
  });
}

/* ---------- botón flotante (solo profes; el admin tiene el suyo en el panel) ---------- */
function boton() {
  let b = document.getElementById("rpflot");
  const ver = C().rol === "profe";
  if (!ver) { b?.remove(); return; }
  if (b) { b.title = b.ariaLabel = t("Reportar un fallo o sugerir algo"); return; }
  b = document.createElement("button"); b.id = "rpflot"; b.type = "button"; b.className = "rp-flot"; b.textContent = "🐞";
  b.title = t("Reportar un fallo o sugerir algo"); b.setAttribute("aria-label", b.title);
  b.onclick = abrir; document.body.appendChild(b);
}
document.addEventListener("click", e => { if (e.target.closest("[data-rp=abrir]")) abrir(); else if (e.target.closest("[data-rp=admin]")) admin(); });
addEventListener("hashchange", boton); addEventListener("load", () => { boton(); setTimeout(boton, 1500); }); setInterval(boton, 5000);
window.LYAReportes = {abrir, admin, boton, t, esProfe};
})();
