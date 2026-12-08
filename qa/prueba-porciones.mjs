// «Justo la porción» (#porciones): tarjetas en Mates y Practicar, el juego carga en su marco (es/en/ca),
// se juega el primer paso (cortar en 2 → coger → servir), el final de partida da XP y guarda el progreso (S.g.po),
// un mensaje falso desde fuera del marco no da XP, y en el móvil cabe sin scroll horizontal. Sin errores en la consola.
// Uso: node qa/prueba-porciones.mjs http://localhost:8805 [carpeta-capturas]   (con qa/servidor-prueba.mjs o cualquier servidor estático)
import { createRequire } from "module"; const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const B = (process.argv[2] || "http://localhost:8805").replace(/\/index\.html$/, ""), CAP = process.argv[3];
const fallos = [], ok = (c, m) => { console.log((c ? "✅ " : "❌ ") + m); if (!c) fallos.push(m); };
const b = await chromium.launch(), errs = [];
const pagina = async (w = 1280, h = 900) => {
  const ctx = await b.newContext({ viewport: { width: w, height: h } });
  const p = await ctx.newPage(); p.on("pageerror", e => errs.push(e.message)); p.on("console", m => m.type() === "error" && !/Failed to load resource/.test(m.text()) && errs.push(m.text())); return p;
};
const marco = async p => { await p.waitForSelector(".po-frame"); const f = p.frameLocator(".po-frame"); await f.locator("#start").waitFor(); return f; };

const P = await pagina();
await P.goto(B + "/index.html#mates", { waitUntil: "networkidle" }); await P.waitForSelector(".mt-cursos");
ok(await P.locator('.po-tile[href="#porciones"]').count() === 1, "Mates: tarjeta «Justo la porción»");
await P.goto(B + "/index.html#practicar", { waitUntil: "networkidle" }); await P.waitForSelector(".ggrid");
ok(await P.locator('.po-tile[href="#porciones"]').count() === 1, "Practicar (sala de juegos): tarjeta del juego");
await P.click('.po-tile[href="#porciones"]');
let F = await marco(P);
ok(/porciones\/juego\/index\.html\?lang=es/.test(await P.getAttribute(".po-frame", "src")), "#porciones abre el juego en su marco, en español");
ok(/Justo la porción/i.test(await F.locator("h1").textContent()), "título del juego en español");
await F.locator("#start").click();
await F.locator('[data-ga-action="cut-2"]').click();
ok(/cortada en 2/i.test(await F.locator("#news").textContent()), "cortar en 2 avisa en el juego");
await F.locator('[data-ga-action="take-0"]').click();
await F.locator("#serve").click();
ok(/\S/.test(await F.locator("#news").textContent()), "coger una porción y servir responde");
if (CAP) await P.screenshot({ path: CAP + "/porciones.png" });

/* un mensaje que no viene del marco no cuenta */
const xp0 = await P.evaluate(() => LYA.S.g.xp);
await P.evaluate(() => postMessage({ tipo: "porciones:fin", ganado: true, alimentados: 99 }, "*"));
await P.waitForTimeout(150);
ok(await P.evaluate(() => LYA.S.g.xp) === xp0 && !(await P.evaluate(() => LYA.S.g.po?.n)), "un mensaje falso (fuera del marco) no da XP");

/* final de partida desde el juego: ganar con 12 alimentados → 12·2 + 15 = 39 XP */
const fr = P.frames().find(f => /porciones\/juego/.test(f.url()));
await fr.evaluate(() => parent.postMessage({ tipo: "porciones:fin", juego: "porciones", ganado: true, alimentados: 12, fallos: 1, oleada: 5 }, location.origin));
await P.waitForFunction(() => LYA.S.g.po?.n === 1);
ok(await P.evaluate(() => LYA.S.g.xp) - xp0 === 39, "ganar con 12 monstruos alimentados da 39 XP");
ok(await P.evaluate(() => { const g = LYA.S.g.po; return g.w === 1 && g.best === 12 && g.last.join() === "12,1,5,1"; }), "se guarda el progreso (S.g.po)");
ok(/39 XP/.test(await P.textContent(".po-msg")) && /12/.test(await P.textContent(".po-stats")), "aviso de XP y récord en la cabecera");

/* idioma de la web → idioma del juego */
for (const [l, re] of [["en", /Just the Slice/i], ["ca", /Just la porció/i]]) {
  await P.evaluate(l => { LYA.S.learn = l; LYA.S.know = "es"; location.hash = "mates"; }, l); await P.waitForTimeout(300);
  await P.evaluate(() => { location.hash = "#porciones"; }); await P.waitForFunction(l => document.querySelector(".po-frame")?.src.includes("lang=" + l), l); F = await marco(P);
  ok(new RegExp("lang=" + l).test(await P.getAttribute(".po-frame", "src")) && re.test(await F.locator("h1").textContent()), `juego en ${l}`);
}

/* móvil */
const M = await pagina(390, 844);
await M.goto(B + "/index.html#porciones", { waitUntil: "networkidle" }); const FM = await marco(M);
await FM.locator("#start").click(); await FM.locator('[data-ga-action="cut-2"]').click();
ok(await M.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "móvil: sin scroll horizontal");
ok(await FM.locator("#serve").isVisible(), "móvil: el botón Servir se ve");
if (CAP) await M.screenshot({ path: CAP + "/porciones-movil.png" });
await FM.locator("#salir").click(); await M.waitForFunction(() => location.hash === "#practicar" && !document.querySelector(".po-frame"));
ok(true, "móvil: el ✕ del juego vuelve a Practicar");
await b.close();
console.log(fallos.length ? "FALLOS: " + fallos.join(" | ") : "FALLOS: ninguno"); console.log(errs.length ? "ERRORES: " + errs.join(" | ") : "ERRORES: ninguno");
process.exit(fallos.length || errs.length ? 1 : 0);
