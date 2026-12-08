/* COMPRENDO · «La forja de palabras»: roguelite de cartas de lengua castellana (1.º de ESO, formación de palabras), hecho con el método Game-Anything.
   Ruta: #palabras. El juego vive en palabras/juego/ (pixel art en un lienzo; sin IA ni recursos de pago) y aquí se abre dentro de un iframe
   del mismo sitio. Solo en español.
   Cuatro zonas de 5 salas: el taller (lexema y morfemas), la mina (derivadas y compuestas), el horno (parasintéticas) y la cumbre
   (familia léxica, apreciativos, siglas, acrónimos y acortamientos). Cada palabra bien forjada es un golpe al monstruo de las faltas;
   después de cada respuesta sale la ventana de corrección con la explicación.
   El juego avisa con postMessage: {tipo: "palabras:nivel", nivel} al llegar a una zona nueva y
   {tipo: "palabras:fin", ganado, resueltos, fallos, chispas, nivel} al terminar la partida.
   Progreso en S.g.pa = {n: partidas, w: ganadas, best: más retos resueltos, lv: zona más alta alcanzada (1–4), last: [resueltos, fallos, zona, ganada]}.
   Con lv ≥ 2 el juego deja empezar directamente en esa zona (?hasta=lv).
   XP: evento lya:xp (src "palabras"): 2 por reto resuelto y 20 más si llegas a la cima. */
(() => {
const L = () => window.LYA, st = () => { try { return L().get(); } catch (e) { return {}; } };
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
const XP_RETO = 2, XP_GANAR = 20, ZONAS = 4;

const TR = {title: "La forja de palabras", tile_p: "Lexema y morfemas, derivadas, compuestas, parasintéticas, siglas y acrónimos (1.º ESO).", play: "Jugar",
  salir: "← Salir", best: "Récord: {n} palabras", wins: "Forjas completas: {n}", lv: "Has llegado a la zona {n}",
  fin_w: "¡Has vencido al Barbarismo rey! +{xp} XP", fin_l: "Se apagó la fragua: +{xp} XP. ¡Prueba otra vez!", frame: "Juego «La forja de palabras»"};
const t = (k, v) => { let s = TR[k] ?? k; for (const x in v || {}) s = s.split(`{${x}}`).join(v[x]); return s; };
const T = (k, v) => esc(t(k, v));

const prog = () => { const {S} = st(); if (!S) return {n: 0, w: 0, best: 0, lv: 1, last: null}; S.g ||= {}; const g = S.g.pa ||= {}; g.n ||= 0; g.w ||= 0; g.best ||= 0; g.lv ||= 1; return g; };
const guardar = () => { try { L().save?.(); } catch (e) {} };
const resumen = p => [p.best ? t("best", {n: p.best}) : "", p.w ? t("wins", {n: p.w}) : "", p.lv > 1 ? t("lv", {n: p.lv}) : ""].filter(Boolean).join(" · ");

const isPalabras = h => (h ?? location.hash.slice(1)).replace(/^#/, "") === "palabras";
let el = null, frame = null;
function render(app) {
  el = app || document.getElementById("app");
  try { L().setAcc?.("#9b3546"); } catch (e) {}
  const p = prog();
  el.innerHTML = `<section class="wrap wide pa">
    <div class="pa-top"><a class="pa-salir" href="#practicar">${T("salir")}</a><b class="pa-tit">🔨 ${T("title")}</b>
      <span class="pa-stats">${esc(resumen(p))}</span></div>
    <p class="pa-msg" role="status" aria-live="polite"></p>
    <iframe class="pa-frame" title="${T("frame")}" src="palabras/juego/index.html?hasta=${Math.min(ZONAS, Math.max(1, p.lv | 0))}&amp;salir=${encodeURIComponent(location.pathname + "#practicar")}"></iframe></section>`;
  frame = el.querySelector(".pa-frame");
  frame.addEventListener("load", () => { try { frame.contentWindow.focus(); } catch (e) {} });
}

/* mensajes del juego (solo del propio marco y del mismo sitio): zona alcanzada y fin de partida */
addEventListener("message", e => {
  const d = e.data;
  if (!d || !/^palabras:(nivel|fin)$/.test(d.tipo) || !frame || e.source !== frame.contentWindow || e.origin !== location.origin) return;
  const p = prog(), nivel = Math.max(1, Math.min(ZONAS, Math.floor(+d.nivel || 1)));
  p.lv = Math.max(p.lv, nivel);
  if (d.tipo === "palabras:nivel") { guardar(); const s = el?.querySelector(".pa-stats"); if (s) s.textContent = resumen(p); return; }
  const res = Math.max(0, Math.min(80, Math.floor(+d.resueltos || 0))), ganado = d.ganado === true;
  const xp = res * XP_RETO + (ganado ? XP_GANAR : 0);
  p.n++; if (ganado) p.w++; p.best = Math.max(p.best, res);
  p.last = [res, Math.max(0, Math.floor(+d.fallos || 0)), nivel, ganado ? 1 : 0];
  try { dispatchEvent(new CustomEvent("lya:xp", {detail: {xp, src: "palabras"}})); } catch (er) {}
  guardar();
  const m = el?.querySelector(".pa-msg"); if (m) m.textContent = t(ganado ? "fin_w" : "fin_l", {xp});
  const s = el?.querySelector(".pa-stats"); if (s) s.textContent = resumen(p);
});

/* tarjeta para la sala de juegos (juegos/juegos.js) */
const tile = () => { const p = prog(); return `<a class="pa-tile" href="#palabras"><span class="pa-ti" aria-hidden="true">🔨</span><span class="pa-tt"><b>${T("title")}</b><span>${T("tile_p")}</span>${p.best || p.lv > 1 ? `<small>${esc(resumen(p))}</small>` : ""}</span><span class="btn main">${T("play")}</span></a>`; };

window.LYAPalabras = {isPalabras, render, tile, tab: () => t("title")};
})();
