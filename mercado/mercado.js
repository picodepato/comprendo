/* COMPRENDO · «Mercado de palabras»: juego de análisis morfológico de 1.º a 4.º de ESO en un puesto de mercado en 3D low-poly (three.js). Solo en español.
   Ruta: #mercado. El juego vive en mercado/juego/ (usa el three.js de formas/juego/assets/three; sin IA ni recursos de pago) y aquí se abre en un iframe.
   Cada cliente trae una palabra dentro de una frase y se hace su ficha como en el cuaderno: categoría (la estantería donde va) y rasgos
   (1.º categorías, género, número y análisis completo del verbo; 2.º clases de sustantivos, grados, aspecto y voz; 3.º perífrasis, formas no personales,
   locuciones, irregulares, valores de «se» y «que»; 4.º nivel bachillerato: categorías dudosas y valores de «lo», «como» y «cuando»).
   Temporadas de 3 días × 5 clientes; tras cada ficha, la corrección explicada; entre días se mejora el puesto con las monedas.
   El juego avisa con postMessage {tipo: "mercado:fin", curso, monedas, perfectas, palabras} al cerrar la temporada.
   Progreso en S.g.me = {n: temporadas, best: {curso: más fichas perfectas}, last: [curso, perfectas, monedas]}.
   XP: evento lya:xp (src "mercado"): 3 por ficha perfecta. */
(() => {
const L = () => window.LYA, st = () => { try { return L().get(); } catch (e) { return {}; } };
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
const XP_PERFECTA = 3;
const TR = {title: "Mercado de palabras", tile_p: "Análisis morfológico de 1.º a 4.º de ESO: haz la ficha de cada palabra y lleva tu puesto en 3D.", play: "Jugar",
  salir: "← Salir", best: "{c}.º: {n} perfectas", fin: "Temporada de {c}.º cerrada: {p} de {w} fichas perfectas, +{xp} XP.", frame: "Juego «Mercado de palabras»"};
const t = (k, v) => { let s = TR[k] ?? k; for (const x in v || {}) s = s.split(`{${x}}`).join(v[x]); return s; };
const T = (k, v) => esc(t(k, v));
const prog = () => { const {S} = st(); if (!S) return {n: 0, best: {}}; S.g ||= {}; const g = S.g.me ||= {}; g.n ||= 0; g.best ||= {}; return g; };
const guardar = () => { try { L().save?.(); } catch (e) {} };
const resumen = p => Object.keys(p.best).sort().map(c => t("best", {c, n: p.best[c]})).join(" · ");

const isMercado = h => (h ?? location.hash.slice(1)).replace(/^#/, "") === "mercado";
let el = null, frame = null;
function render(app) {
  el = app || document.getElementById("app");
  try { L().setAcc?.("#264653"); } catch (e) {}
  const p = prog();
  el.innerHTML = `<section class="wrap wide me">
    <div class="me-top"><a class="me-salir" href="#practicar">${T("salir")}</a><b class="me-tit">🧺 ${T("title")}</b>
      <span class="me-stats">${esc(resumen(p))}</span></div>
    <p class="me-msg" role="status" aria-live="polite"></p>
    <iframe class="me-frame" title="${T("frame")}" src="mercado/juego/index.html?salir=${encodeURIComponent(location.pathname + "#practicar")}"></iframe></section>`;
  frame = el.querySelector(".me-frame");
  frame.addEventListener("load", () => { try { frame.contentWindow.focus(); } catch (e) {} });
}

/* fin de temporada (solo del propio marco y del mismo sitio) */
addEventListener("message", e => {
  const d = e.data;
  if (!d || d.tipo !== "mercado:fin" || !frame || e.source !== frame.contentWindow || e.origin !== location.origin) return;
  const p = prog(), c = Math.max(1, Math.min(4, Math.floor(+d.curso || 1))), w = Math.max(1, Math.min(30, Math.floor(+d.palabras || 15)));
  const per = Math.max(0, Math.min(w, Math.floor(+d.perfectas || 0))), coins = Math.max(0, Math.min(999, Math.floor(+d.monedas || 0)));
  const xp = per * XP_PERFECTA;
  p.n++; p.best[c] = Math.max(p.best[c] || 0, per); p.last = [c, per, coins];
  try { dispatchEvent(new CustomEvent("lya:xp", {detail: {xp, src: "mercado"}})); } catch (er) {}
  guardar();
  const m = el?.querySelector(".me-msg"); if (m) m.textContent = t("fin", {c, p: per, w, xp});
  const s = el?.querySelector(".me-stats"); if (s) s.textContent = resumen(p);
});

const tile = () => { const p = prog(), r = resumen(p); return `<a class="me-tile" href="#mercado"><span class="me-ti" aria-hidden="true">🧺</span><span class="me-tt"><b>${T("title")}</b><span>${T("tile_p")}</span>${r ? `<small>${esc(r)}</small>` : ""}</span><span class="btn main">${T("play")}</span></a>`; };

window.LYAMercado = {isMercado, render, tile, tab: () => t("title")};
})();
