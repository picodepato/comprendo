// «La forja de palabras» (#palabras): tarjeta en Practicar, el juego carga en su marco (solo en español),
// se juega la sala de práctica (poner las piezas en orden → ¡Forjar! → ventana de corrección → Continuar),
// «palabras:nivel» guarda la zona alcanzada y la pasa al juego (?hasta=), el final de partida da XP y guarda el progreso (S.g.pa),
// un mensaje falso desde fuera del marco no da XP, y en el móvil cabe sin scroll horizontal y el ✕ vuelve a Practicar. Sin errores en la consola.
// Uso: node qa/prueba-palabras.mjs http://localhost:8805 [carpeta-capturas]   (con qa/servidor-prueba.mjs o cualquier servidor estático)
import { createRequire } from "module"; const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const B = (process.argv[2] || "http://localhost:8805").replace(/\/index\.html$/, ""), CAP = process.argv[3];
const fallos = [], ok = (c, m) => { console.log((c ? "✅ " : "❌ ") + m); if (!c) fallos.push(m); };
const b = await chromium.launch(), errs = [];
const pagina = async (w = 1280, h = 900) => {
  const ctx = await b.newContext({ viewport: { width: w, height: h } });
  const p = await ctx.newPage(); p.on("pageerror", e => errs.push(e.message)); p.on("console", m => m.type() === "error" && !/Failed to load resource/.test(m.text()) && errs.push(m.text())); return p;
};
const marco = async p => { await p.waitForSelector(".pa-frame"); const f = p.frameLocator(".pa-frame"); await f.locator("#start").waitFor(); return f; };
const listo = async p => { const fr = () => p.frames().find(f => /palabras\/juego/.test(f.url())); for (let i = 0; i < 100 && !(await fr()?.evaluate(() => window.__GA_READY__).catch(() => false)); i++) await p.waitForTimeout(100); return fr(); };
// piezas de la práctica en el orden bueno, leídas del estado del juego
const piezas = fr => fr.evaluate(() => { const c = window.__GA__.state().ch; return c.ans.map(x => "card-" + c.hand.indexOf(x)); });

const P = await pagina();
await P.goto(B + "/index.html#practicar", { waitUntil: "networkidle" }); await P.waitForSelector(".ggrid");
ok(await P.locator('.pa-tile[href="#palabras"]').count() === 1, "Practicar (sala de juegos): tarjeta «La forja de palabras»");
await P.click('.pa-tile[href="#palabras"]');
let F = await marco(P); let fr = await listo(P);
ok(/palabras\/juego\/index\.html\?hasta=1/.test(await P.getAttribute(".pa-frame", "src")), "#palabras abre el juego en su marco desde la zona 1");
ok(/forja de palabras/i.test(await F.locator("h1").textContent()), "título del juego en español");
ok(await fr.evaluate(() => { const c = document.querySelector("#scene"); return c.width > 40 && c.clientWidth > 200 && c.clientHeight > 150; }), "la fragua se dibuja en su lienzo");
await F.locator("#start").click();
const orden = await piezas(fr);
await F.locator(`[data-ga-action="${orden[0]}"]`).click();
ok(/\S/.test(await F.locator("#anvil").textContent()) && await fr.evaluate(() => window.__GA__.state().ch.placed.length === 1), "tocar una pieza la pone en el yunque");
for (const id of orden.slice(1)) await F.locator(`[data-ga-action="${id}"]`).click();
await F.locator('[data-ga-action="check"]').click();
ok(await F.locator("#review").isVisible() && /\S/.test(await F.locator("#review .rows").textContent()), "al forjar sale la ventana de corrección con la respuesta");
await F.locator("#review-ok").click();
ok(await F.locator("#review").isHidden() && await fr.evaluate(() => window.__GA__.state().mode === "map"), "«Continuar» cierra la corrección y aparecen las puertas");
if (CAP) await P.screenshot({ path: CAP + "/palabras.png" });

/* un mensaje que no viene del marco no cuenta */
const xp0 = await P.evaluate(() => LYA.S.g.xp);
await P.evaluate(() => postMessage({ tipo: "palabras:fin", ganado: true, resueltos: 99, nivel: 4 }, "*"));
await P.waitForTimeout(150);
ok(await P.evaluate(() => LYA.S.g.xp) === xp0 && !(await P.evaluate(() => LYA.S.g.pa?.n)), "un mensaje falso (fuera del marco) no da XP");

/* llegar a la zona 3 lo guarda; final de partida: ganar con 25 retos → 25·2 + 20 = 70 XP */
await fr.evaluate(() => parent.postMessage({ tipo: "palabras:nivel", nivel: 3 }, location.origin));
await P.waitForFunction(() => LYA.S.g.pa?.lv === 3);
ok(await P.evaluate(() => LYA.S.g.xp) === xp0, "llegar a una zona guarda la zona (S.g.pa.lv) sin dar XP");
await fr.evaluate(() => parent.postMessage({ tipo: "palabras:fin", juego: "palabras", ganado: true, resueltos: 25, fallos: 3, chispas: 30, nivel: 4 }, location.origin));
await P.waitForFunction(() => LYA.S.g.pa?.n === 1);
ok(await P.evaluate(() => LYA.S.g.xp) - xp0 === 70, "ganar con 25 retos resueltos da 70 XP");
ok(await P.evaluate(() => { const g = LYA.S.g.pa; return g.w === 1 && g.best === 25 && g.lv === 4 && g.last.join() === "25,3,4,1"; }), "se guarda el progreso (S.g.pa)");
ok(/70 XP/.test(await P.textContent(".pa-msg")) && /25/.test(await P.textContent(".pa-stats")), "aviso de XP y récord en la cabecera");

/* con la zona 4 alcanzada, el juego deja empezar en la cumbre */
await P.evaluate(() => { location.hash = "practicar"; }); await P.waitForTimeout(300);
await P.evaluate(() => { location.hash = "#palabras"; }); F = await marco(P); fr = await listo(P);
ok(/hasta=4/.test(await P.getAttribute(".pa-frame", "src")) && await F.locator("#levels .ga-button").count() === 4, "con la zona 4 alcanzada se puede elegir zona de salida");
await F.locator("#levels .ga-button").nth(3).click(); await F.locator("#start").click();
ok(await fr.evaluate(() => window.__GA__.state().level === 3), "empezar en la cumbre (zona 4)");

/* móvil */
const M = await pagina(390, 844);
await M.goto(B + "/index.html#palabras", { waitUntil: "networkidle" }); const FM = await marco(M); const fm = await listo(M);
await FM.locator("#start").click(); await FM.locator(`[data-ga-action="${(await piezas(fm))[0]}"]`).click();
ok(await M.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "móvil: sin scroll horizontal");
ok(await FM.locator('[data-ga-action="check"]').isVisible(), "móvil: el botón ¡Forjar! se ve");
if (CAP) await M.screenshot({ path: CAP + "/palabras-movil.png" });
await FM.locator("#salir").click(); await M.waitForFunction(() => location.hash === "#practicar" && !document.querySelector(".pa-frame"));
ok(true, "móvil: el ✕ del juego vuelve a Practicar");
await b.close();
console.log(fallos.length ? "FALLOS: " + fallos.join(" | ") : "FALLOS: ninguno"); console.log(errs.length ? "ERRORES: " + errs.join(" | ") : "ERRORES: ninguno");
process.exit(fallos.length || errs.length ? 1 : 0);
