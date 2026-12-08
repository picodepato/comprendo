// «Detective de oraciones» (#detective): el banco de casos es coherente (cada marca usa una etiqueta del curso, el veredicto está entre las opciones
// y un análisis perfecto da 3 estrellas), tarjeta en Practicar, el juego carga en su marco, se marca un grupo a mano (tocando sus palabras una a una →
// tipo → función → Anotar), «Interrogar» da una pista, al resolver sale la corrección y «Siguiente caso» sigue; al acabar la ronda sale el informe,
// se da XP y se guarda el progreso (S.g.de); un mensaje falso no da XP; en el móvil cabe sin scroll horizontal y el ✕ vuelve. Sin errores en la consola.
// Uso: node qa/prueba-detective.mjs http://localhost:8805 [carpeta-capturas]
import { createRequire } from "module"; import fs from "node:fs"; import vm from "node:vm";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const B = (process.argv[2] || "http://localhost:8805").replace(/\/index\.html$/, ""), CAP = process.argv[3];
const fallos = [], ok = (c, m) => { console.log((c ? "✅ " : "❌ ") + m); if (!c) fallos.push(m); };

/* banco de casos */
const ctx = { window: {} }; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(new URL("../detective/juego/casos.js", import.meta.url), "utf8"), ctx);
const C = ctx.window.CASOS; let malos = [];
C.LEVELS.forEach((L, l) => L.cases.forEach((c, i) => {
  try {
    const cs = C.caseOf(l, i);
    for (const m of cs.marks) if (!L.funcs.includes(m.f) || (C.needsTipo(l, m.f) && !m.t) || m.b < m.a || !C.WHY[m.f]) malos.push(`${L.name}#${i} ${m.f}`);
    if (!cs.ver.opts.includes(cs.ver.a) || !cs.ver.why) malos.push(`${L.name}#${i} veredicto`);
    if (C.grade(cs, cs.marks.map(m => ({...m})), cs.ver.a).stars !== 3) malos.push(`${L.name}#${i} nota`);
  } catch (e) { malos.push(`${L.name}#${i} ${e.message}`); }
}));
ok(!malos.length, `banco de casos coherente (${C.LEVELS.map(L => L.cases.length).join("+")} casos)${malos.length ? ": " + malos.join(", ") : ""}`);
ok(C.LEVELS.every(L => L.cases.length >= C.CASES_PER_RUN), "cada curso tiene casos para una ronda entera");

const b = await chromium.launch(), errs = [];
const pagina = async (w = 1280, h = 900) => { const c = await b.newContext({ viewport: { width: w, height: h } }); const p = await c.newPage();
  p.on("pageerror", e => errs.push(e.message)); p.on("console", m => m.type() === "error" && !/Failed to load resource/.test(m.text()) && errs.push(m.text())); return p; };
const marco = async p => { await p.waitForSelector(".de-frame"); for (let i = 0; i < 100; i++) { const f = p.frames().find(f => /detective\/juego/.test(f.url())); if (f && await f.evaluate(() => window.__DET_READY__).catch(() => false)) return [p.frameLocator(".de-frame"), f]; await p.waitForTimeout(100); } throw new Error("el juego no arranca"); };

const P = await pagina();
await P.goto(B + "/index.html#practicar", { waitUntil: "networkidle" }); await P.waitForSelector(".ggrid");
ok(await P.locator('.de-tile[href="#detective"]').count() === 1, "Practicar: tarjeta «Detective de oraciones»");
await P.click('.de-tile[href="#detective"]');
let [F, fr] = await marco(P);
ok(/detective de oraciones/i.test(await F.locator(".logo").textContent()) && await F.locator(".curso").count() === 4, "#detective abre el juego con los 4 cursos");
await F.locator('[data-curso="1"]').click();
const m = await fr.evaluate(() => window.__DET__.state().cs.marks.find(x => x.f === "SUJ") || window.__DET__.state().cs.marks.find(x => x.t));
for (let i = m.a; i <= m.b; i++) await F.locator(`[data-word="${i}"]`).click();  // toques uno a uno, como un rotulador
await F.locator(`#tipos .chip[title="${C.TIPOS[m.t]}"]`).click();
await F.locator(`#funcs .chip[title="${C.F[m.f][1]}"]`).click();
await F.locator("#b-anotar").click();
ok(await fr.evaluate(() => window.__DET__.state().user.length === 1) && await F.locator("#sheet .mark").count() === 1, "marcar un grupo a mano lo anota en el cuaderno");
await F.locator("#b-pista").click();
ok(await fr.evaluate(() => window.__DET__.state().user.length === 2) && /—/.test(await F.locator("#balloon").textContent()), "«Interrogar» da una pista en el bocadillo");
await fr.evaluate(() => window.__DET__.solve());
await F.locator("#b-resolver").click();
ok(await F.locator("#review").isVisible() && await F.locator("#rv-rows li").count() >= 3 && /★/.test(await F.locator("#rv-stars").textContent()), "al resolver sale la corrección con estrellas y explicaciones");
if (CAP) await P.screenshot({ path: CAP + "/detective.png" });
await F.locator("#rv-ok").click();
ok(await F.locator("#review").isHidden() && await fr.evaluate(() => window.__DET__.state().run.at === 1), "«Siguiente caso» cierra la corrección y pasa al caso 2");

const xp0 = await P.evaluate(() => LYA.S.g.xp);
await P.evaluate(() => postMessage({ tipo: "detective:fin", curso: 1, estrellas: 24, max: 24, resueltos: 8 }, "*"));
await P.waitForTimeout(150);
ok(await P.evaluate(() => LYA.S.g.xp) === xp0 && !(await P.evaluate(() => LYA.S.g.de?.n)), "un mensaje falso (fuera del marco) no da XP");
for (let i = 1; i < 8; i++) { await fr.evaluate(() => window.__DET__.solve()); await F.locator("#b-resolver").click(); await F.locator("#rv-ok").click(); }
await F.locator("#report").waitFor();
ok(/Comisario/.test(await F.locator("#rp-title").textContent()) && await F.locator(".rp-case").count() === 8, "al acabar la ronda sale el informe final");
await P.waitForFunction(() => LYA.S.g.de?.n === 1);
const de = await P.evaluate(() => LYA.S.g.de), xp = await P.evaluate(() => LYA.S.g.xp) - xp0;
ok(de.best[1] >= 22 && xp === de.best[1] * 2, `progreso guardado (S.g.de: ${de.best[1]}★) y XP = 2 por estrella (+${xp})`);
ok(/estrellas/.test(await P.textContent(".de-msg")) && /1\.º/.test(await P.textContent(".de-stats")), "aviso de XP y récord del curso en la cabecera");

const M = await pagina(390, 844);
await M.goto(B + "/index.html#detective", { waitUntil: "networkidle" }); const [FM] = await marco(M);
await FM.locator('[data-curso="2"]').click(); await FM.locator('[data-word="0"]').click();
ok(await M.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "móvil: sin scroll horizontal en la página");
ok(await FM.locator("#b-anotar").isVisible(), "móvil: el botón Anotar se ve con el cuaderno");
if (CAP) await M.screenshot({ path: CAP + "/detective-movil.png" });
await FM.locator(".salir").click(); await M.waitForFunction(() => location.hash === "#practicar" && !document.querySelector(".de-frame"));
ok(true, "móvil: el ✕ vuelve a Practicar");
await b.close();
console.log(fallos.length ? "FALLOS: " + fallos.join(" | ") : "FALLOS: ninguno"); console.log(errs.length ? "ERRORES: " + errs.join(" | ") : "ERRORES: ninguno");
process.exit(fallos.length || errs.length ? 1 : 0);
