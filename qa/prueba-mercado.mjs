// «Mercado de palabras» (#mercado): el banco es coherente (cada palabra está en su frase, cada rasgo esperado es una opción que se muestra
// y la ficha buena saca todo), tarjeta en Practicar, el juego carga en su marco con la escena 3D, se rellena una ficha a mano (categoría → rasgos →
// Entregar), sale la corrección (tabla con tu ficha y la buena) y «Siguiente cliente» sigue; al cerrar el día se puede comprar una mejora; al acabar
// la temporada sale el balance, se da XP y se guarda el progreso (S.g.me); un mensaje falso no da XP; en el móvil cabe y el ✕ vuelve. Sin errores.
// Uso: node qa/prueba-mercado.mjs http://localhost:8805 [carpeta-capturas]
import { createRequire } from "module"; import fs from "node:fs"; import vm from "node:vm";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const B = (process.argv[2] || "http://localhost:8805").replace(/\/index\.html$/, ""), CAP = process.argv[3];
const fallos = [], ok = (c, m) => { console.log((c ? "✅ " : "❌ ") + m); if (!c) fallos.push(m); };

const ctx = { window: {} }; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(new URL("../mercado/juego/mercancia.js", import.meta.url), "utf8"), ctx);
const M = ctx.window.MERCANCIA, malos = [];
M.LEVELS.forEach((L, l) => L.words.forEach((e, i) => {
  if (!e.s.includes(e.w)) malos.push(`${L.name}#${i} palabra fuera de la frase`);
  if (!L.cats.includes(e.c)) malos.push(`${L.name}#${i} categoría`);
  const a = M.answer(l, e);
  for (const k of Object.keys(a)) if (k !== "c") { const f = M.fieldsFor(l, e, a).find(x => x.k === k); if (a[k] == null || !f || !f.opts.includes(a[k])) malos.push(`${L.name}#${i} ${e.w} ${k}`); }
  if (!M.grade(l, e, a).perfect) malos.push(`${L.name}#${i} nota`);
}));
ok(!malos.length, `banco de palabras coherente (${M.LEVELS.map(L => L.words.length).join("+")} palabras)${malos.length ? ": " + malos.join(", ") : ""}`);
ok(M.LEVELS.every(L => L.words.length >= M.DAYS * M.PER_DAY), "cada curso tiene palabras para una temporada entera");

const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), errs = [];
const pagina = async (w = 1280, h = 900) => { const c = await b.newContext({ viewport: { width: w, height: h } }); const p = await c.newPage();
  p.on("pageerror", e => errs.push(e.message)); p.on("console", m => m.type() === "error" && !/Failed to load resource|GPU stall|WebGL/.test(m.text()) && errs.push(m.text())); return p; };
const marco = async p => { await p.waitForSelector(".me-frame"); for (let i = 0; i < 150; i++) { const f = p.frames().find(f => /mercado\/juego/.test(f.url())); if (f && await f.evaluate(() => window.__MER_READY__).catch(() => false)) return [p.frameLocator(".me-frame"), f]; await p.waitForTimeout(100); } throw new Error("el juego no arranca"); };
const siguiente = async (F, fr) => { await F.locator("#rv-ok").click(); await fr.waitForFunction(() => { const s = window.__MER__.state(); return !s.review && (s.day || s.report || Object.keys(s.v).length === 0); }); await fr.waitForTimeout(350); };

const P = await pagina();
await P.goto(B + "/index.html#practicar", { waitUntil: "networkidle" }); await P.waitForSelector(".ggrid");
ok(await P.locator('.me-tile[href="#mercado"]').count() === 1, "Practicar: tarjeta «Mercado de palabras»");
await P.click('.me-tile[href="#mercado"]');
let [F, fr] = await marco(P);
ok(await F.locator(".curso").count() === 4 && /Mercado/.test(await F.locator(".logo").textContent()), "#mercado abre el juego con los 4 cursos");
ok(await fr.evaluate(() => { const c = document.querySelector("#scene"); return c.width > 200 && c.height > 150; }), "la escena 3D se dibuja");
await F.locator('[data-curso="1"]').click(); await fr.waitForTimeout(400);
const a = await fr.evaluate(() => { const s = window.__MER__.state(); return window.MERCANCIA.answer(s.S.level, s.entry); });
await F.locator(`.chip[data-k="c"][data-v="${a.c}"]`).click();
for (const k of Object.keys(a)) if (k !== "c") await F.locator(`.chip[data-k="${k}"][data-v="${a[k]}"]`).click();
ok(await F.locator("#b-entregar").isEnabled(), "rellenar la ficha a mano (categoría y rasgos) deja entregarla");
await F.locator("#b-entregar").click();
ok(await F.locator("#review").isVisible() && /perfecta/i.test(await F.locator("#rv-title").textContent()) && await F.locator("#rv-rows tr").count() === Object.keys(a).length,
  "al entregar sale la corrección con cada rasgo");
if (CAP) await P.screenshot({ path: CAP + "/mercado.png" });
await siguiente(F, fr);
ok(await fr.evaluate(() => window.__MER__.state().S.at === 1), "«Siguiente cliente» cierra la corrección y llega el cliente 2");

const xp0 = await P.evaluate(() => LYA.S.g.xp);
await P.evaluate(() => postMessage({ tipo: "mercado:fin", curso: 1, monedas: 500, perfectas: 15, palabras: 15 }, "*"));
await P.waitForTimeout(150);
ok(await P.evaluate(() => LYA.S.g.xp) === xp0 && !(await P.evaluate(() => LYA.S.g.me?.n)), "un mensaje falso (fuera del marco) no da XP");
let compro = false;
for (let i = 1; i < 15; i++) {
  if (await F.locator("#day").isVisible()) {
    const u = F.locator('.upg[data-upg="plantas"]:not([disabled])');
    if (!compro && await u.count()) { await u.click(); compro = await fr.evaluate(() => window.__MER__.state().S.bought.includes("plantas")); }
    await F.locator("#day-ok").click(); await fr.waitForTimeout(350);
  }
  await fr.evaluate(() => window.__MER__.solve()); await F.locator("#b-entregar").click(); await siguiente(F, fr);
}
ok(compro, "al cerrar el día se puede comprar una mejora del puesto");
await F.locator("#report").waitFor();
ok(/15 de 15/.test(await F.locator("#rp-sum").textContent()), "al acabar la temporada sale el balance");
await P.waitForFunction(() => LYA.S.g.me?.n === 1);
const me = await P.evaluate(() => LYA.S.g.me), xp = await P.evaluate(() => LYA.S.g.xp) - xp0;
ok(me.best[1] === 15 && xp === 45, `progreso guardado (S.g.me) y XP = 3 por ficha perfecta (+${xp})`);
ok(/perfectas/.test(await P.textContent(".me-msg")) && /1\.º/.test(await P.textContent(".me-stats")), "aviso de XP y récord del curso en la cabecera");

const Mv = await pagina(390, 844);
await Mv.goto(B + "/index.html#mercado", { waitUntil: "networkidle" }); const [FM] = await marco(Mv);
await FM.locator('[data-curso="3"]').click(); await Mv.waitForTimeout(500);
ok(await Mv.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "móvil: sin scroll horizontal en la página");
ok(await FM.locator("#ficha").isVisible() && await FM.locator('.chip[data-k="c"]').count() === 10, "móvil: la ficha se ve con sus estanterías");
if (CAP) await Mv.screenshot({ path: CAP + "/mercado-movil.png" });
await FM.locator("#tools-top .btn").click(); await Mv.waitForFunction(() => location.hash === "#practicar" && !document.querySelector(".me-frame"));
ok(true, "móvil: el ✕ vuelve a Practicar");
await b.close();
console.log(fallos.length ? "FALLOS: " + fallos.join(" | ") : "FALLOS: ninguno"); console.log(errs.length ? "ERRORES: " + errs.join(" | ") : "ERRORES: ninguno");
process.exit(fallos.length || errs.length ? 1 : 0);
