// Idioma de las pantallas del profe: un solo idioma (el del 🌐, S.learn: es, en o ca), nunca «texto · text».
// Los alumnos siguen igual: en A1, con el idioma que ya saben al lado.
// Uso: node qa/servidor-prueba.mjs <carpeta-web> 8790 &  →  node qa/prueba-idioma-profe.mjs http://localhost:8790 [carpeta-capturas]
import { createRequire } from "module"; const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const B = (process.argv[2] || "http://localhost:8790").replace(/\/index\.html$/, ""), DIR = process.argv[3], id = Date.now().toString(36).slice(-5);
const api = async (p, tok, m = "GET", body) => { const r = await fetch(`${B}/api/${p}`, { method: m, headers: { "Content-Type": "application/json", ...(tok ? { Authorization: "Bearer " + tok } : {}) }, body: body && JSON.stringify(body) }); return { ok: r.ok, j: await r.json().catch(() => ({})) }; };
const fallos = [], errs = [], ok = (c, m) => { console.log((c ? "✅ " : "❌ ") + m); if (!c) fallos.push(m); };
const espera = ms => new Promise(r => setTimeout(r, ms));

/* textos que NO deben salir en cada idioma (son de los otros dos) */
const AJENO = {
  es: ["Create with AI", "My quizzes", "My class", "Students", "Homework", "Crear amb IA", "Els meus concursos", "La meva classe", "Alumnes", "Deures"],
  en: ["Crear con IA", "Mis concursos", "Mi clase", "Alumnos", "Deberes", "Crear amb IA", "Els meus concursos", "La meva classe", "Alumnes", "Deures", "Copia este prompt", "Eres un profesor"],
  ca: ["Crear con IA", "Mis concursos", "Mi clase", "Alumnos", "Deberes", "Create with AI", "My quizzes", "My class", "Students", "Homework", "Copia este prompt", "Eres un profesor"]
};
const PROPIO = { es: ["Crear con IA", "Mi clase"], en: ["Create with AI", "My class"], ca: ["Crear amb IA", "La meva classe"] };
const KNOW = { es: "en", en: "es", ca: "es" };
/* pantallas del profe que se revisan: [ruta, selector que espera, qué textos propios deben salir] */
const PANTALLAS = [["profe", ".pf-cards", ["Mi clase"]], ["concursos-crear", "#cc-prompt", ["Crear con IA"]], ["videos-editar", ".wrap", []], ["concursos", ".cc-unir", []], ["grupo", ".nvhub", []], ["mizona", ".nvhub", []]];

const b = await chromium.launch();
const entra = async (tok, u, rol, w = 1280) => {
  const ctx = await b.newContext({ viewport: { width: w, height: 900 } });
  await ctx.addInitScript(([tok, u, rol]) => { if (!sessionStorage.getItem("hecho")) { sessionStorage.setItem("hecho", 1); localStorage.setItem("lyaCuenta", JSON.stringify({ token: tok, usuario: u, rol })); } }, [tok, u, rol]);
  const p = await ctx.newPage(); p.on("pageerror", e => errs.push(u + ": " + e.message)); p.on("console", m => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errs.push(u + " (consola): " + m.text()); });
  return p;
};
/* elementos de «segunda lengua» visibles: .nven (nav), .en / .tk (resto de la web) con texto */
const segunda = p => p.evaluate(() => [...document.querySelectorAll("#app .nven, #app .tk, #app span.en, #app p.en, .tabs .tk, .nvbar .nven")].filter(e => e.offsetParent && e.textContent.trim()).map(e => e.textContent.trim()).slice(0, 5));

for (const ui of ["es", "en", "ca"]) {
  const r = await api("registro", null, "POST", { usuario: `pi${ui}${id}`, clave: "clave1234", rol: "profe", progreso: { learn: ui, know: KNOW[ui], level: "A1" } });
  await api("admin", r.j.token, "POST", { accion: "grupo_crear", nombre: "Clase " + ui, codigo: "pi" + ui + id });
  ok(r.ok, `profe con la web en ${ui} (sabe ${KNOW[ui]}, nivel A1)`);
  const p = await entra(r.j.token, `pi${ui}${id}`, "profe");
  await p.goto(B + "/index.html#inicio", { waitUntil: "networkidle" }); await espera(1200);
  ok(await p.evaluate(() => LYA.S.learn) === ui && await p.evaluate(() => LYA.both()) === false, `${ui}: LYA.both() es false para el profe`);
  for (const [ruta, sel, propios] of PANTALLAS) {
    await p.goto(B + "/index.html#" + ruta); await p.waitForSelector(sel, { timeout: 8000 }).catch(() => {}); await espera(700);
    const txt = (await p.evaluate(() => document.body.innerText)) + (ruta === "concursos-crear" ? await p.inputValue("#cc-prompt").catch(() => "") : "");
    const malos = AJENO[ui].filter(x => txt.includes(x)), dos = await segunda(p);
    ok(!malos.length && !dos.length, `${ui} #${ruta}: un solo idioma${malos.length ? " — sale: " + malos.join(", ") : ""}${dos.length ? " — segunda lengua: " + dos.join(" | ") : ""}`);
    if (propios.length) ok(PROPIO[ui].some(x => txt.includes(x)), `${ui} #${ruta}: sale en ${ui}`);
    if (DIR) await p.screenshot({ path: `${DIR}/${ui}-${ruta}.png`, fullPage: true });
  }
  /* el prompt de «Crear con IA» sigue funcionando: lo que responde la IA con las palabras del formato de su idioma se lee */
  await p.goto(B + "/index.html#concursos-crear"); await p.waitForSelector("#cc-prompt");
  const fmt = await p.evaluate(() => document.querySelector(".cc-fmt pre").textContent);
  await p.fill("#cc-pega", fmt); await p.click("[data-cc=leer]"); await espera(800);
  ok(/concursos-editar/.test(await p.evaluate(() => location.hash)) && await p.locator(".cc-ed-q, .cc-q, [data-q]").count() >= 0, `${ui}: el ejemplo del formato (${fmt.split(":")[0]}) se lee y abre el editor`);
  await p.context().close();
}

/* alumno A1 (aprende es, sabe en): sigue viendo las dos lenguas */
const al = await api("registro", null, "POST", { usuario: `alu${id}`, clave: "clave1234", progreso: { learn: "es", know: "en", level: "A1" } });
const q = await entra(al.j.token, `alu${id}`, "alumno");
await q.goto(B + "/index.html#grupo", { waitUntil: "networkidle" }); await espera(1000);
ok(await q.evaluate(() => LYA.both()) === true && (await segunda(q)).length > 0, "alumno A1: «En grupo» con el inglés al lado, como antes");
await q.goto(B + "/index.html#concursos"); await q.waitForSelector(".cc-unir"); await espera(400);
ok(/Concursos · Quizzes|Mis concursos · My quizzes|Unirse a una partida · Join a game/.test(await q.evaluate(() => document.body.innerText)), "alumno A1: concursos en las dos lenguas, como antes");

/* el profe que pide «Ver la web como un alumno» ve lo mismo que un alumno */
const r2 = await api("registro", null, "POST", { usuario: `pv${id}`, clave: "clave1234", rol: "profe", progreso: { learn: "es", know: "en", level: "A1" } });
const v = await entra(r2.j.token, `pv${id}`, "profe");
await v.goto(B + "/index.html#profe", { waitUntil: "networkidle" }); await v.waitForSelector("[data-pf=alumno-vista]"); await v.click("[data-pf=alumno-vista]"); await espera(1000);
ok(await v.evaluate(() => LYA.both()) === true, "profe en «Ver la web como un alumno»: dos lenguas, como el alumno");
await v.click("[data-pfb=volver]"); await espera(800);
ok(await v.evaluate(() => LYA.both()) === false, "y al volver a su clase, otra vez un solo idioma");

await b.close();
console.log("FALLOS:", fallos.length ? "\n - " + fallos.join("\n - ") : "ninguno"); console.log("ERRORES:", errs.length ? errs.join("\n") : "ninguno");
process.exit(fallos.length || errs.length ? 1 : 0);
