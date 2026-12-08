// «La expedición de las formas» (#formas): tarjetas en Mates y Practicar, el juego carga en su marco (es/en/ca) con WebGL,
// se juega el primer paso (marcar un tipo de triángulo → Comprobar → ventana de corrección → Continuar), «formas:nivel» guarda el nivel alcanzado y lo pasa al juego (?hasta=),
// el final de partida da XP y guarda el progreso (S.g.fo), un mensaje falso desde fuera del marco no da XP,
// y en el móvil cabe sin scroll horizontal y el ✕ vuelve a Practicar. Sin errores en la consola.
// Uso: node qa/prueba-formas.mjs http://localhost:8805 [carpeta-capturas]   (con qa/servidor-prueba.mjs o cualquier servidor estático)
import { createRequire } from "module"; const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const B = (process.argv[2] || "http://localhost:8805").replace(/\/index\.html$/, ""), CAP = process.argv[3];
const fallos = [], ok = (c, m) => { console.log((c ? "✅ " : "❌ ") + m); if (!c) fallos.push(m); };
// WebGL por software en máquinas sin GPU (el juego necesita WebGL 2)
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), errs = [];
const pagina = async (w = 1280, h = 900) => {
  const ctx = await b.newContext({ viewport: { width: w, height: h } });
  const p = await ctx.newPage(); p.on("pageerror", e => errs.push(e.message)); p.on("console", m => m.type() === "error" && !/Failed to load resource|GPU stall|WebGL/.test(m.text()) && errs.push(m.text())); return p;
};
const marco = async p => { await p.waitForSelector(".fo-frame"); const f = p.frameLocator(".fo-frame"); await f.locator("#start").waitFor(); return f; };
const listo = async p => { const fr = () => p.frames().find(f => /formas\/juego/.test(f.url())); await p.waitForFunction(() => true); for (let i = 0; i < 100 && !(await fr()?.evaluate(() => window.__GA_READY__).catch(() => false)); i++) await p.waitForTimeout(100); return fr(); };

const P = await pagina();
await P.goto(B + "/index.html#mates", { waitUntil: "networkidle" }); await P.waitForSelector(".mt-cursos");
ok(await P.locator('.fo-tile[href="#formas"]').count() === 1, "Mates: tarjeta «La expedición de las formas»");
await P.goto(B + "/index.html#practicar", { waitUntil: "networkidle" }); await P.waitForSelector(".ggrid");
ok(await P.locator('.fo-tile[href="#formas"]').count() === 1, "Practicar (sala de juegos): tarjeta del juego");
await P.click('.fo-tile[href="#formas"]');
let F = await marco(P); let fr = await listo(P);
ok(/formas\/juego\/index\.html\?lang=es&hasta=1/.test(await P.getAttribute(".fo-frame", "src")), "#formas abre el juego en su marco, en español, desde el nivel 1");
ok(/expedición de las formas/i.test(await F.locator("h1").textContent()), "título del juego en español");
ok(await fr.evaluate(() => { const c = document.querySelector("#scene"); return c.width > 100 && c.height > 100; }), "el mundo 3D se dibuja en su lienzo");
await F.locator("#start").click();
await F.locator('[data-ga-action="opt-0-0"]').click();
ok(/Equilátero/.test(await F.locator("#news").textContent()), "marcar «Equilátero» lo confirma en el juego");
await F.locator('[data-ga-action="check"]').click();
ok(/\S/.test(await F.locator("#news").textContent()) && await fr.evaluate(() => window.__GA__.state().turn === 2), "Comprobar responde");
ok(await F.locator("#review").isVisible() && /Equilátero/.test(await F.locator("#review .rows").textContent()) && /lados iguales/.test(await F.locator("#review .why").textContent()),
  "al comprobar sale la ventana de corrección: tu respuesta, la correcta y por qué");
await F.locator("#review-ok").click();
ok(await F.locator("#review").isHidden(), "«Continuar» cierra la corrección y deja seguir");
if (CAP) await P.screenshot({ path: CAP + "/formas.png" });

/* un mensaje que no viene del marco no cuenta */
const xp0 = await P.evaluate(() => LYA.S.g.xp);
await P.evaluate(() => postMessage({ tipo: "formas:fin", ganado: true, resueltos: 99, nivel: 3 }, "*"));
await P.waitForTimeout(150);
ok(await P.evaluate(() => LYA.S.g.xp) === xp0 && !(await P.evaluate(() => LYA.S.g.fo?.n)), "un mensaje falso (fuera del marco) no da XP");

/* llegar al nivel 2 lo guarda; final de partida: ganar con 20 retos → 20·2 + 20 = 60 XP */
await fr.evaluate(() => parent.postMessage({ tipo: "formas:nivel", nivel: 2 }, location.origin));
await P.waitForFunction(() => LYA.S.g.fo?.lv === 2);
ok(await P.evaluate(() => LYA.S.g.xp) === xp0, "llegar a un nivel guarda el nivel (S.g.fo.lv) sin dar XP");
await fr.evaluate(() => parent.postMessage({ tipo: "formas:fin", juego: "formas", ganado: true, resueltos: 20, fallos: 2, gemas: 30, nivel: 3 }, location.origin));
await P.waitForFunction(() => LYA.S.g.fo?.n === 1);
ok(await P.evaluate(() => LYA.S.g.xp) - xp0 === 60, "ganar con 20 retos resueltos da 60 XP");
ok(await P.evaluate(() => { const g = LYA.S.g.fo; return g.w === 1 && g.best === 20 && g.lv === 3 && g.last.join() === "20,2,3,1"; }), "se guarda el progreso (S.g.fo)");
ok(/60 XP/.test(await P.textContent(".fo-msg")) && /20/.test(await P.textContent(".fo-stats")), "aviso de XP y récord en la cabecera");

/* con el nivel 3 alcanzado, el juego deja empezar en las terrazas o el templo */
await P.evaluate(() => { location.hash = "mates"; }); await P.waitForTimeout(300);
await P.evaluate(() => { location.hash = "#formas"; }); F = await marco(P); fr = await listo(P);
ok(/hasta=3/.test(await P.getAttribute(".fo-frame", "src")) && await F.locator("#levels .ga-button").count() === 3, "con el nivel 3 alcanzado se puede elegir nivel de salida");
await F.locator("#levels .ga-button").nth(2).click(); await F.locator("#start").click();
ok(await fr.evaluate(() => window.__GA__.state().level === 2), "empezar en el templo (nivel 3)");

/* idioma de la web → idioma del juego */
for (const [l, re] of [["en", /Shape Expedition/i], ["ca", /expedició de les formes/i]]) {
  await P.evaluate(l => { LYA.S.learn = l; LYA.S.know = "es"; location.hash = "mates"; }, l); await P.waitForTimeout(300);
  await P.evaluate(() => { location.hash = "#formas"; }); await P.waitForFunction(l => document.querySelector(".fo-frame")?.src.includes("lang=" + l), l); F = await marco(P);
  ok(new RegExp("lang=" + l).test(await P.getAttribute(".fo-frame", "src")) && re.test(await F.locator("h1").textContent()), `juego en ${l}`);
}

/* móvil */
const M = await pagina(390, 844);
await M.goto(B + "/index.html#formas", { waitUntil: "networkidle" }); const FM = await marco(M); await listo(M);
await FM.locator("#start").click(); await FM.locator('[data-ga-action="opt-0-1"]').click();
ok(await M.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "móvil: sin scroll horizontal");
ok(await FM.locator('[data-ga-action="check"]').isVisible(), "móvil: el botón Comprobar se ve");
if (CAP) await M.screenshot({ path: CAP + "/formas-movil.png" });
await FM.locator("#salir").click(); await M.waitForFunction(() => location.hash === "#practicar" && !document.querySelector(".fo-frame"));
ok(true, "móvil: el ✕ del juego vuelve a Practicar");
await b.close();
console.log(fallos.length ? "FALLOS: " + fallos.join(" | ") : "FALLOS: ninguno"); console.log(errs.length ? "ERRORES: " + errs.join(" | ") : "ERRORES: ninguno");
process.exit(fallos.length || errs.length ? 1 : 0);
