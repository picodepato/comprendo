/* COMPRENDO · «La expedición de las formas»: roguelite de geometría (5.º–6.º de Primaria y 1.º de ESO), hecho con el método Game-Anything.
   Ruta: #formas. El juego vive en formas/juego/ (three.js; templo y cuerpos geométricos modelados con Sculta; sin IA ni recursos de pago)
   y aquí se abre dentro de un iframe del mismo sitio. Idioma: el de la web (es/en/ca; si no, es).
   Tres niveles de 6 salas: la llanura (2D: ángulos, triángulos, cuadriláteros, polígonos), las terrazas (áreas) y el templo (volúmenes, 3D).
   Entre salas se elige puerta (reto, élite, tesoro, hoguera); cada nivel acaba con un guardián.
   El juego avisa con postMessage: {tipo: "formas:nivel", nivel} al llegar a un nivel nuevo y
   {tipo: "formas:fin", ganado, resueltos, fallos, gemas, nivel} al terminar la partida.
   Progreso en S.g.fo = {n: partidas, w: ganadas, best: más retos resueltos, lv: nivel más alto alcanzado (1–3), last: [resueltos, fallos, nivel, ganada]}.
   Con lv ≥ 2 el juego deja empezar directamente en ese nivel (?hasta=lv).
   XP: evento lya:xp (src "formas"): 2 por reto resuelto y 20 más si completas la expedición. */
(() => {
const L = () => window.LYA, st = () => { try { return L().get(); } catch (e) { return {}; } };
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
const XP_RETO = 2, XP_GANAR = 20;

const TR = {
  es: {title: "La expedición de las formas", tile_p: "Geometría en 3 niveles: ángulos y triángulos, áreas y volúmenes en 3D.", play: "Jugar",
    salir: "← Salir", best: "Récord: {n} retos", wins: "Expediciones: {n}", lv: "Has llegado al nivel {n}",
    fin_w: "¡Expedición completada! +{xp} XP", fin_l: "Fin de la expedición: +{xp} XP. ¡Prueba otra vez!", frame: "Juego «La expedición de las formas»"},
  en: {title: "The Shape Expedition", tile_p: "Geometry in 3 levels: angles and triangles, areas, and volumes in 3D.", play: "Play",
    salir: "← Back", best: "Best: {n} challenges", wins: "Expeditions: {n}", lv: "You reached level {n}",
    fin_w: "Expedition complete! +{xp} XP", fin_l: "Expedition over: +{xp} XP. Try again!", frame: "Game “The Shape Expedition”"},
  ca: {title: "L’expedició de les formes", tile_p: "Geometria en 3 nivells: angles i triangles, àrees i volums en 3D.", play: "Jugar",
    salir: "← Eixir", best: "Rècord: {n} reptes", wins: "Expedicions: {n}", lv: "Has arribat al nivell {n}",
    fin_w: "Expedició completada! +{xp} XP", fin_l: "Fi de l’expedició: +{xp} XP. Torna-ho a provar!", frame: "Joc «L’expedició de les formes»"}
};
const lg = () => { const S = st().S; return S && TR[S.learn] ? S.learn : "es"; };
const t = (k, v) => { let s = TR[lg()][k] ?? TR.es[k] ?? k; for (const x in v || {}) s = s.split(`{${x}}`).join(v[x]); return s; };
const T = (k, v) => esc(t(k, v));

const prog = () => { const {S} = st(); if (!S) return {n: 0, w: 0, best: 0, lv: 1, last: null}; S.g ||= {}; const g = S.g.fo ||= {}; g.n ||= 0; g.w ||= 0; g.best ||= 0; g.lv ||= 1; return g; };
const guardar = () => { try { L().save?.(); } catch (e) {} };
const resumen = p => [p.best ? t("best", {n: p.best}) : "", p.w ? t("wins", {n: p.w}) : "", p.lv > 1 ? t("lv", {n: p.lv}) : ""].filter(Boolean).join(" · ");

const isFormas = h => (h ?? location.hash.slice(1)).replace(/^#/, "") === "formas";
let el = null, frame = null;
function render(app) {
  el = app || document.getElementById("app");
  try { L().setAcc?.("#17696b"); } catch (e) {}
  const p = prog();
  el.innerHTML = `<section class="wrap wide fo">
    <div class="fo-top"><a class="fo-salir" href="#practicar">${T("salir")}</a><b class="fo-tit">📐 ${T("title")}</b>
      <span class="fo-stats">${esc(resumen(p))}</span></div>
    <p class="fo-msg" role="status" aria-live="polite"></p>
    <iframe class="fo-frame" title="${T("frame")}" src="formas/juego/index.html?lang=${lg()}&amp;hasta=${Math.min(3, Math.max(1, p.lv | 0))}&amp;salir=${encodeURIComponent(location.pathname + "#practicar")}"></iframe></section>`;
  frame = el.querySelector(".fo-frame");
  frame.addEventListener("load", () => { try { frame.contentWindow.focus(); } catch (e) {} });
}

/* mensajes del juego (solo del propio marco y del mismo sitio): nivel alcanzado y fin de partida */
addEventListener("message", e => {
  const d = e.data;
  if (!d || !/^formas:(nivel|fin)$/.test(d.tipo) || !frame || e.source !== frame.contentWindow || e.origin !== location.origin) return;
  const p = prog(), nivel = Math.max(1, Math.min(3, Math.floor(+d.nivel || 1)));
  p.lv = Math.max(p.lv, nivel);
  if (d.tipo === "formas:nivel") { guardar(); const s = el?.querySelector(".fo-stats"); if (s) s.textContent = resumen(p); return; }
  const res = Math.max(0, Math.min(60, Math.floor(+d.resueltos || 0))), ganado = d.ganado === true;
  const xp = res * XP_RETO + (ganado ? XP_GANAR : 0);
  p.n++; if (ganado) p.w++; p.best = Math.max(p.best, res);
  p.last = [res, Math.max(0, Math.floor(+d.fallos || 0)), nivel, ganado ? 1 : 0];
  try { dispatchEvent(new CustomEvent("lya:xp", {detail: {xp, src: "formas"}})); } catch (er) {}
  guardar();
  const m = el?.querySelector(".fo-msg"); if (m) m.textContent = t(ganado ? "fin_w" : "fin_l", {xp});
  const s = el?.querySelector(".fo-stats"); if (s) s.textContent = resumen(p);
});

/* tarjeta para la sala de juegos (juegos/juegos.js) y la portada de mates (mates/mates.js) */
const tile = () => { const p = prog(); return `<a class="fo-tile" href="#formas"><span class="fo-ti" aria-hidden="true">📐</span><span class="fo-tt"><b>${T("title")}</b><span>${T("tile_p")}</span>${p.best || p.lv > 1 ? `<small>${esc(resumen(p))}</small>` : ""}</span><span class="btn main">${T("play")}</span></a>`; };

window.LYAFormas = {isFormas, render, tile, tab: () => t("title")};
})();
