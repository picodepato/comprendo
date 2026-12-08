/* COMPRENDO · «Detective de oraciones»: juego de análisis sintáctico de 1.º a 4.º de ESO, en estilo cómic. Solo en español.
   Ruta: #detective. El juego vive en detective/juego/ (HTML, CSS y SVG; sin IA ni recursos de pago) y aquí se abre en un iframe del mismo sitio.
   Cada oración es un caso: se rodean los grupos en el cuaderno y se etiquetan como en clase (1.º oración simple con sintagmas y complementos;
   2.º coordinadas, yuxtapuestas y sustantivas; 3.º relativo y adverbiales; 4.º nivel bachillerato: adverbiales impropias, construcciones no personales,
   valores de «se» y «que»). Rondas de 8 casos con hasta 3 estrellas cada uno; tras cada caso, la corrección explicada.
   El juego avisa con postMessage {tipo: "detective:fin", curso, estrellas, max, resueltos, casos} al terminar la ronda.
   Progreso en S.g.de = {n: rondas, best: {curso: mejores estrellas}, last: [curso, estrellas, resueltos]}.
   XP: evento lya:xp (src "detective"): 2 por estrella. */
(() => {
const L = () => window.LYA, st = () => { try { return L().get(); } catch (e) { return {}; } };
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
const XP_ESTRELLA = 2;
const TR = {title: "Detective de oraciones", tile_p: "Análisis sintáctico de 1.º a 4.º de ESO: rodea, etiqueta y resuelve cada caso.", play: "Jugar",
  salir: "← Salir", best: "{c}.º: {n}★", fin: "Ronda de {c}.º terminada: {e} de {m} estrellas, +{xp} XP.", frame: "Juego «Detective de oraciones»"};
const t = (k, v) => { let s = TR[k] ?? k; for (const x in v || {}) s = s.split(`{${x}}`).join(v[x]); return s; };
const T = (k, v) => esc(t(k, v));
const prog = () => { const {S} = st(); if (!S) return {n: 0, best: {}}; S.g ||= {}; const g = S.g.de ||= {}; g.n ||= 0; g.best ||= {}; return g; };
const guardar = () => { try { L().save?.(); } catch (e) {} };
const resumen = p => Object.keys(p.best).sort().map(c => t("best", {c, n: p.best[c]})).join(" · ");

const isDetective = h => (h ?? location.hash.slice(1)).replace(/^#/, "") === "detective";
let el = null, frame = null;
function render(app) {
  el = app || document.getElementById("app");
  try { L().setAcc?.("#e63946"); } catch (e) {}
  const p = prog();
  el.innerHTML = `<section class="wrap wide de">
    <div class="de-top"><a class="de-salir" href="#practicar">${T("salir")}</a><b class="de-tit">🕵️ ${T("title")}</b>
      <span class="de-stats">${esc(resumen(p))}</span></div>
    <p class="de-msg" role="status" aria-live="polite"></p>
    <iframe class="de-frame" title="${T("frame")}" src="detective/juego/index.html?salir=${encodeURIComponent(location.pathname + "#practicar")}"></iframe></section>`;
  frame = el.querySelector(".de-frame");
  frame.addEventListener("load", () => { try { frame.contentWindow.focus(); } catch (e) {} });
}

/* fin de ronda (solo del propio marco y del mismo sitio) */
addEventListener("message", e => {
  const d = e.data;
  if (!d || d.tipo !== "detective:fin" || !frame || e.source !== frame.contentWindow || e.origin !== location.origin) return;
  const p = prog(), c = Math.max(1, Math.min(4, Math.floor(+d.curso || 1))), max = Math.max(3, Math.min(30, Math.floor(+d.max || 24)));
  const e2 = Math.max(0, Math.min(max, Math.floor(+d.estrellas || 0))), res = Math.max(0, Math.min(10, Math.floor(+d.resueltos || 0)));
  const xp = e2 * XP_ESTRELLA;
  p.n++; p.best[c] = Math.max(p.best[c] || 0, e2); p.last = [c, e2, res];
  try { dispatchEvent(new CustomEvent("lya:xp", {detail: {xp, src: "detective"}})); } catch (er) {}
  guardar();
  const m = el?.querySelector(".de-msg"); if (m) m.textContent = t("fin", {c, e: e2, m: max, xp});
  const s = el?.querySelector(".de-stats"); if (s) s.textContent = resumen(p);
});

/* tarjeta para la sala de juegos (juegos/juegos.js) */
const tile = () => { const p = prog(), r = resumen(p); return `<a class="de-tile" href="#detective"><span class="de-ti" aria-hidden="true">🕵️</span><span class="de-tt"><b>${T("title")}</b><span>${T("tile_p")}</span>${r ? `<small>${esc(r)}</small>` : ""}</span><span class="btn main">${T("play")}</span></a>`; };

window.LYADetective = {isDetective, render, tile, tab: () => t("title")};
})();
