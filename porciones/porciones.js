/* COMPRENDO · «Justo la porción»: roguelite corto de fracciones (1.º–2.º ESO), hecho con el método Game-Anything.
   Ruta: #porciones. El juego vive en porciones/juego/ (HTML propio, pixel art dibujado con código, sin IA ni recursos de pago)
   y aquí se abre dentro de un iframe del mismo sitio. Idioma: el de la web (es/en/ca; si no, es).
   Monstruos piden una fracción de pizza: se corta (en 2, en 4…), se juntan porciones exactas en el plato y se sirve.
   5 oleadas (la primera es de práctica y no quita corazones) y una mejora entre oleada y oleada.
   Al terminar cada partida el juego avisa con postMessage {tipo: "porciones:fin", ganado, alimentados, fallos, oleada}.
   Progreso en S.g.po = {n: partidas, w: ganadas, best: más monstruos alimentados, last: [alimentados, fallos, oleada, ganada]}.
   XP: evento lya:xp (src "porciones"): 2 por monstruo alimentado y 15 más si ganas. */
(() => {
const L = () => window.LYA, st = () => { try { return L().get(); } catch (e) { return {}; } };
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
const XP_MONSTRUO = 2, XP_GANAR = 15;

const TR = {
  es: {title: "Justo la porción", tile_p: "Corta pizzas y sirve la fracción exacta que pide cada monstruo. 5 oleadas.", play: "Jugar",
    salir: "← Salir", best: "Récord: {n} monstruos", wins: "Ganadas: {n}", fin_w: "¡Pizzería salvada! +{xp} XP", fin_l: "Se acabó la partida: +{xp} XP. ¡Prueba otra vez!",
    frame: "Juego «Justo la porción»"},
  en: {title: "Just the Slice", tile_p: "Cut pizzas and serve each monster the exact fraction it asks for. 5 waves.", play: "Play",
    salir: "← Back", best: "Best: {n} monsters", wins: "Wins: {n}", fin_w: "Pizzeria saved! +{xp} XP", fin_l: "Game over: +{xp} XP. Try again!",
    frame: "Game “Just the Slice”"},
  ca: {title: "Just la porció", tile_p: "Talla pizzes i serveix la fracció exacta que demana cada monstre. 5 onades.", play: "Jugar",
    salir: "← Eixir", best: "Rècord: {n} monstres", wins: "Guanyades: {n}", fin_w: "Pizzeria salvada! +{xp} XP", fin_l: "S’ha acabat la partida: +{xp} XP. Torna-ho a provar!",
    frame: "Joc «Just la porció»"}
};
const lg = () => { const S = st().S; return S && TR[S.learn] ? S.learn : "es"; };
const t = (k, v) => { let s = TR[lg()][k] ?? TR.es[k] ?? k; for (const x in v || {}) s = s.split(`{${x}}`).join(v[x]); return s; };
const T = (k, v) => esc(t(k, v));

const prog = () => { const {S} = st(); if (!S) return {n: 0, w: 0, best: 0, last: null}; S.g ||= {}; const g = S.g.po ||= {}; g.n ||= 0; g.w ||= 0; g.best ||= 0; return g; };
const guardar = () => { try { L().save?.(); } catch (e) {} };

const isPorciones = h => (h ?? location.hash.slice(1)).replace(/^#/, "") === "porciones";
let el = null, frame = null;
function render(app) {
  el = app || document.getElementById("app");
  try { L().setAcc?.("#c8553d"); } catch (e) {}
  const p = prog();
  el.innerHTML = `<section class="wrap wide po">
    <div class="po-top"><a class="po-salir" href="#practicar">${T("salir")}</a><b class="po-tit">🍕 ${T("title")}</b>
      <span class="po-stats">${p.best ? T("best", {n: p.best}) : ""}${p.w ? " · " + T("wins", {n: p.w}) : ""}</span></div>
    <p class="po-msg" role="status" aria-live="polite"></p>
    <iframe class="po-frame" title="${T("frame")}" src="porciones/juego/index.html?lang=${lg()}&amp;salir=${encodeURIComponent(location.pathname + "#practicar")}"></iframe></section>`;
  frame = el.querySelector(".po-frame");
  frame.addEventListener("load", () => { try { frame.contentWindow.focus(); } catch (e) {} });
}

/* fin de partida dentro del iframe: XP y progreso */
addEventListener("message", e => {
  const d = e.data;
  if (!d || d.tipo !== "porciones:fin" || !frame || e.source !== frame.contentWindow || e.origin !== location.origin) return;
  const alim = Math.max(0, Math.min(40, Math.floor(+d.alimentados || 0))), ganado = d.ganado === true;
  const xp = alim * XP_MONSTRUO + (ganado ? XP_GANAR : 0);
  const p = prog(); p.n++; if (ganado) p.w++; p.best = Math.max(p.best, alim);
  p.last = [alim, Math.max(0, +d.fallos || 0), Math.max(0, +d.oleada || 0), ganado ? 1 : 0];
  try { dispatchEvent(new CustomEvent("lya:xp", {detail: {xp, src: "porciones"}})); } catch (er) {}
  guardar();
  const m = el?.querySelector(".po-msg"); if (m) m.textContent = t(ganado ? "fin_w" : "fin_l", {xp});
  const s = el?.querySelector(".po-stats"); if (s) s.textContent = t("best", {n: p.best}) + (p.w ? " · " + t("wins", {n: p.w}) : "");
});

/* tarjeta para la sala de juegos (juegos/juegos.js) y la portada de mates (mates/mates.js) */
const tile = () => { const p = prog(); return `<a class="po-tile" href="#porciones"><span class="po-ti" aria-hidden="true">🍕</span><span class="po-tt"><b>${T("title")}</b><span>${T("tile_p")}</span>${p.best ? `<small>${T("best", {n: p.best})}</small>` : ""}</span><span class="btn main">${T("play")}</span></a>`; };

window.LYAPorciones = {isPorciones, render, tile, tab: () => t("title")};
})();
