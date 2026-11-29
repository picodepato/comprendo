// Herramientas de clase (#profe-herramientas): portada, ruleta, turno de palabra, pizarra y rutinas con pictogramas.
// ARASAAC se simula (sin internet): primero «sin conexión» (sale el emoji) y luego con respuestas falsas.
// Uso: node qa/prueba-herramientas.mjs http://localhost:8803 [carpeta-capturas]   (con qa/servidor-prueba.mjs)
import { createRequire } from "module"; const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const B = (process.argv[2] || "http://localhost:8803").replace(/\/index\.html$/, ""), CAP = process.argv[3], id = Date.now().toString(36).slice(-5);
const api = async (p, tok, m = "GET", body) => { const r = await fetch(`${B}/api/${p}`, { method: m, headers: { "Content-Type": "application/json", ...(tok ? { Authorization: "Bearer " + tok } : {}) }, body: body && JSON.stringify(body) }); return { ok: r.ok, code: r.status, j: await r.json().catch(() => ({})) }; };
const fallos = [], ok = (c, m) => { console.log((c ? "✅ " : "❌ ") + m); if (!c) fallos.push(m); };
const espera = ms => new Promise(r => setTimeout(r, ms));

const prof = await api("registro", null, "POST", { usuario: "hr" + id, clave: "clave1234", rol: "profe", progreso: { learn: "en", know: "es" } });
const g = await api("admin", prof.j.token, "POST", { accion: "grupo_crear", nombre: "3B " + id, codigo: "hr" + id });
const al = [];
for (const n of ["ana", "leo", "max"]) al.push(await api("registro", null, "POST", { usuario: n + id, clave: "clave1234", codigo: g.j.codigo, progreso: { learn: "es", know: "en" } }));
/* el profe le ha puesto a leo su nombre de verdad en el cuaderno */
const cu = await api("admin?t=cuaderno", prof.j.token, "POST", { g: g.j.id, c: { nom: { ["leo" + id]: "Leonor <b>G</b>" } }, v: 0 });
ok(prof.ok && g.ok && al.every(x => x.ok) && cu.ok, "profe, clase, 3 alumnos y un nombre en el cuaderno");
const NOMS = ["ana" + id, "Leonor <b>G</b>", "max" + id];

const b = await chromium.launch(), errs = [];
let ara = "fuera"; const araURLs = [];
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFElEQVR4nGP8z8Dwn4GBgYGJAQoAHxcCAp2jJmkAAAAASUVORK5CYII=", "base64");
const pagina = async (w = 1280, h = 900) => {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: "reduce", acceptDownloads: true });
  await ctx.addInitScript(([tok, u]) => { if (!sessionStorage.getItem("hecho")) { sessionStorage.setItem("hecho", 1); localStorage.setItem("lyaCuenta", JSON.stringify({ token: tok, usuario: u })); } }, [prof.j.token, "hr" + id]);
  /* nada sale a internet: ARASAAC simulado */
  await ctx.route(/arasaac\.org/, route => {
    const u = route.request().url(); araURLs.push(u);
    if (ara === "fuera") return route.abort("internetdisconnected");
    if (/api\.arasaac\.org/.test(u)) { const w = decodeURIComponent(u.split("/search/")[1] || ""); return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([{ _id: 1000 + w.length }, { _id: 2000 + w.length }]) }); }
    return route.fulfill({ status: 200, contentType: "image/png", body: PNG });
  });
  const p = await ctx.newPage(); p.on("pageerror", e => errs.push(e.message)); p.on("console", m => m.type() === "error" && !/Failed to load resource/.test(m.text()) && errs.push(m.text())); return p;
};
const P = await pagina();
const txt = async s => (await P.textContent(s)) || "";

/* portada del profe → herramientas */
await P.goto(B + "/index.html#profe", { waitUntil: "networkidle" }); await P.waitForSelector('.pf-acc a[href="#profe-herramientas"]');
ok(/Classroom tools/.test(await txt('.pf-acc a[href="#profe-herramientas"]')), "portada del profe: botón «🧰 Classroom tools» (en inglés)");
ok(await P.locator('.pf-herr a[href="#profe-herramientas"]').count() === 1, "también una tarjeta entre las herramientas del profe");
await P.click('.pf-acc a[href="#profe-herramientas"]'); await P.waitForSelector(".hr-tile");
ok(await P.locator(".hr-tile").count() === 4, "portada de herramientas: 4 herramientas");
const hub = await txt(".hr");
ok(/Wheel/.test(hub) && /Speaking turns/.test(hub) && /Whiteboard/.test(hub) && /Routines with pictograms/.test(hub) && !/Ruleta|Pizarra|Turno de palabra/.test(hub), "portada en inglés (sin castellano)");
ok(await P.locator('.hr-otras a[href="#profe-cuaderno-herramientas"]').count() === 4, "enlaza a las herramientas que ya hay en el cuaderno (azar, grupos, temporizador, ruido)");

/* 1. ruleta */
await P.click('[data-hr-tile=ruleta]'); await P.waitForSelector("#hr-rueda");
let E = await P.evaluate(() => LYAHerramientas._estado().R);
ok(E.items.length === 3 && NOMS.every(n => E.items.some(x => x.n === n)), "ruleta: los alumnos de la clase (con el nombre del cuaderno)");
ok(/3 left/.test(await txt("#hr-quedan")), "ruleta: «3 left»");
const salen = [];
for (let i = 0; i < 3; i++) {
  await P.click("[data-hr=girar]"); await P.waitForFunction(() => !LYAHerramientas._estado().R.girando && document.querySelector("#hr-res").dataset.id);
  await P.waitForFunction(n => LYAHerramientas._estado().R.fuera.length === n, i + 1);
  salen.push(await txt("#hr-res"));
}
ok(salen.every(s => NOMS.includes(s)) && new Set(salen).size === 3, "ruleta: cada giro da uno de la lista y el que sale se quita (3 distintos)");
ok(/0 left/.test(await txt("#hr-quedan")) && /Already out/.test(await txt("#hr-quedan")), "ruleta: «0 left» y la lista de los que han salido");
ok(!(await P.innerHTML("#hr-quedan")).includes("<b>G</b>"), "ruleta: los nombres se escapan");
await P.click("[data-hr=girar]");
ok(/nobody left/.test(await txt("#hr-res")), "ruleta vacía: lo avisa");
await P.click("[data-hr=reponer]");
ok(/3 left/.test(await txt("#hr-quedan")), "ruleta: «Put them all back»");
const pix = sel => P.evaluate(s => { const c = document.querySelector(s), d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) n += d[i] > 0; return n; }, sel);
ok(await pix("#hr-rueda") > 1000, "ruleta: la rueda se dibuja en el lienzo");
/* lista propia, sin quitar */
await P.selectOption("[data-hr-g=ruleta]", ""); await P.waitForSelector("[data-hr-lista=ruleta]:not([hidden])");
await P.fill("[data-hr-lista=ruleta]", "Apple\nBanana\nCherry\n\nApple");
ok(/3 left/.test(await txt("#hr-quedan")), "lista propia: 3 (sin vacías ni repetidas)");
await P.uncheck("#hr-quitar");
await P.click("[data-hr=girar]"); await P.waitForFunction(() => !LYAHerramientas._estado().R.girando && /^(Apple|Banana|Cherry)$/.test(document.querySelector("#hr-res").textContent));
ok(/3 left/.test(await txt("#hr-quedan")), "lista propia: sale uno de la lista y, sin «quitar», siguen 3");
if (CAP) await P.screenshot({ path: CAP + "/ruleta.png" });

/* 2. turno de palabra */
await P.goto(B + "/index.html#profe-herramientas-turno", { waitUntil: "networkidle" }); await P.waitForSelector(".hr-nom");
ok(await P.locator(".hr-nom").count() === 3 && /Nobody/.test(await txt("#hr-ahora")), "turno: los 3 nombres y «Nobody» habla");
const [A1, A2, A3] = ["ana" + id, "leo" + id, "max" + id];
for (const u of [A2, A1, A3]) await P.click(`.hr-nom[data-id="${u}"]`);
const cola = () => P.$$eval("#hr-cola li[data-id]", ls => ls.map(l => l.dataset.id));
ok(JSON.stringify(await cola()) === JSON.stringify([A2, A1, A3]), "turno: la cola va en el orden en que se tocan");
await P.selectOption("#hr-seg", "30");
await P.click("[data-hr=sig]");
ok(/Leonor/.test(await txt("#hr-ahora")) && JSON.stringify(await cola()) === JSON.stringify([A1, A3]), "turno: «Next turn» → habla el primero y la cola avanza");
ok(/^0:(30|29)$/.test(await txt("#hr-reloj")), "turno: el tiempo del turno (0:30)");
await P.click(`.hr-nom[data-id="${A1}"]`);
ok(JSON.stringify(await cola()) === JSON.stringify([A3]), "turno: tocar otra vez un nombre lo saca de la cola");
await P.click("[data-hr=sig]");
ok(/^max/.test(await txt("#hr-ahora")) && (await cola()).length === 0, "turno: el siguiente");
await P.click(`.hr-nom[data-id="${A2}"]`); await P.click("[data-hr=sig]");
const cnt = u => P.textContent(`.hr-nom[data-id="${u}"] .hr-cnt`);
ok(await cnt(A2) === "2" && await cnt(A3) === "1" && await cnt(A1) === "0", "turno: cuenta los turnos de cada uno en la sesión");
ok(await P.locator(`.hr-nom.pocos[data-id="${A1}"]`).count() === 1 && await P.locator(".hr-nom.pocos").count() === 1, "turno: marca a quien menos ha hablado");
await P.click("[data-hr=acabar]");
ok(/Nobody/.test(await txt("#hr-ahora")) && (await txt("#hr-reloj")) === "", "turno: «End turn»");
if (CAP) await P.screenshot({ path: CAP + "/turno.png" });

/* 3. pizarra */
await P.goto(B + "/index.html#profe-herramientas-pizarra", { waitUntil: "networkidle" }); await P.waitForSelector("#hr-cv");
ok(await pix("#hr-cv") === 0, "pizarra: empieza en blanco");
const bx = await P.locator("#hr-cv").boundingBox();
const raya = async (x0, y0, x1, y1) => { await P.mouse.move(bx.x + x0, bx.y + y0); await P.mouse.down(); for (let k = 1; k <= 10; k++) await P.mouse.move(bx.x + x0 + (x1 - x0) * k / 10, bx.y + y0 + (y1 - y0) * k / 10); await P.mouse.up(); };
await raya(50, 50, 300, 200);
const p1 = await pix("#hr-cv");
ok(p1 > 200, "pizarra: dibujar cambia los píxeles del lienzo");
await P.click('[data-hr=color][data-c="#e02424"]'); await P.fill("#hr-gros", "12"); await P.dispatchEvent("#hr-gros", "change");
await raya(60, 250, 400, 260);
const p2 = await pix("#hr-cv");
ok(p2 > p1, "pizarra: otra raya (rojo, más gruesa)");
await P.click("[data-hr=deshacer]");
const p1b = await pix("#hr-cv"); ok(Math.abs(p1b - p1) < p1 * .15 && p1b < p2, "pizarra: deshacer quita la última raya");
await P.click("[data-hr=tool][data-k=goma]"); await raya(40, 40, 320, 210);
ok(await pix("#hr-cv") < p1, "pizarra: la goma borra");
await P.click("[data-hr=deshacer]");
await P.click("[data-hr=tool][data-k=texto]"); await P.mouse.click(bx.x + 500, bx.y + 100); await P.waitForFunction(() => document.activeElement?.classList.contains("hr-txt"));
await P.keyboard.type("Hello"); await P.keyboard.press("Enter");
const p3 = await pix("#hr-cv");
ok(p3 > p1b && await P.evaluate(() => LYAHerramientas._estado().PZ.ops.some(o => o.t === "x" && o.txt === "Hello")), "pizarra: cuadro de texto");
await P.click("[data-hr=borrar]");
ok(await pix("#hr-cv") === 0, "pizarra: borrar todo");
await P.click("[data-hr=deshacer]");
ok(await pix("#hr-cv") === p3, "pizarra: deshacer el «borrar todo»");
await P.selectOption("#hr-fondo", "cuadros");
ok(await P.locator("#hr-lienzo.f-cuadros").count() === 1, "pizarra: fondo de cuadros");
const [dl] = await Promise.all([P.waitForEvent("download"), P.click("[data-hr=png]")]);
ok(/^pizarra-\d{4}-\d\d-\d\d\.png$/.test(dl.suggestedFilename()), "pizarra: «Save PNG» descarga un PNG");
/* con el dedo (pointer events táctiles) */
await P.click("[data-hr=tool][data-k=lapiz]");
const tactil = await P.evaluate(() => { const c = document.querySelector("#hr-cv"), r = c.getBoundingClientRect(), ev = (t, x, y) => c.dispatchEvent(new PointerEvent(t, {bubbles: true, pointerId: 7, pointerType: "touch", clientX: r.left + x, clientY: r.top + y, isPrimary: true}));
  const n0 = LYAHerramientas._estado().PZ.ops.length; ev("pointerdown", 20, 400); ev("pointermove", 80, 420); ev("pointermove", 160, 440); ev("pointerup", 160, 440); return LYAHerramientas._estado().PZ.ops.length - n0; });
ok(tactil === 1, "pizarra: acepta trazos táctiles (pointer events)");
if (CAP) await P.screenshot({ path: CAP + "/pizarra.png" });

/* 4. rutinas: sin internet → emojis */
await P.goto(B + "/index.html#profe-herramientas-rutinas", { waitUntil: "networkidle" }); await P.waitForSelector("#hr-pasos");
await espera(500);
ok(await P.locator("#hr-pasos .hr-paso").count() === 7 && /come in/.test(await txt("#hr-pasos")) && /break time/.test(await txt("#hr-pasos")), "rutinas: una rutina de la mañana lista (en inglés)");
ok(await P.locator("#hr-pasos .hr-emo").count() === 7 && await P.locator("#hr-pasos img").count() === 0, "rutinas: sin internet salen los emojis");
ok(/Sergio Palao\. ARASAAC \(arasaac\.org\)\. Licence CC BY-NC-SA/.test(await txt(".hr-rut")), "rutinas: el crédito de ARASAAC");
ok(/Step 1 of 7/.test(await txt(".hr-rut-n")) && /come in/.test(await txt("#hr-rut-ahora")), "rutinas: el paso actual en grande");
/* con ARASAAC (simulado) */
ara = "ok";
await P.reload({ waitUntil: "networkidle" }); await P.waitForSelector("#hr-pasos");
await P.waitForFunction(() => document.querySelectorAll("#hr-pasos img.hr-pic").length === 7);
ok(true, "rutinas: con ARASAAC salen los pictogramas");
await P.click("[data-hr=rut-nueva]"); await P.waitForSelector("#hr-ed");
await P.fill("#hr-ed-n", "Science day");
await P.click('[data-hr=p-listo][data-j="4"]');
await P.waitForFunction(() => document.querySelectorAll(".hr-ed-pasos img.hr-pic").length === 1);
ok(/read/.test(await P.inputValue('[data-hr-pt="0"]')), "editor: añade un paso listo («read») con su pictograma");
await P.fill("#hr-ed-otro", "Experiment"); await P.click("[data-hr=p-otro]");
await P.waitForFunction(() => document.querySelectorAll(".hr-ed-pasos li").length === 2);
await P.click('[data-hr=p-sube][data-i="1"]');
ok(await P.inputValue('[data-hr-pt="0"]') === "Experiment", "editor: reordenar (subir un paso)");
await P.click('[data-hr=pic-buscar][data-i="0"]'); await P.waitForSelector(".hr-picb");
ok(await P.locator(".hr-picb").count() === 2, "editor: buscar pictograma da varias opciones");
await P.click('.hr-picb[data-id="2010"]');
await P.fill('[data-hr-pe="0"]', "🧪");
await P.click("[data-hr=p-listo][data-j=\"7\"]"); await P.waitForFunction(() => document.querySelectorAll(".hr-ed-pasos li").length === 3);
await P.click('[data-hr=p-quita][data-i="2"]');
await P.click("[data-hr=ed-guardar]"); await P.waitForSelector("#hr-pasos");
ok(/Saved on this device and in your account/.test(await txt(".hr")), "rutina guardada (aparato y cuenta)");
ok(/Science day/.test(await txt(".hr-rut-n")) && await P.locator("#hr-pasos .hr-paso").count() === 2 && /Experiment/.test(await txt("#hr-pasos .hr-paso:first-child")), "la rutina nueva: 2 pasos en su orden");
ok((await P.getAttribute("#hr-pasos .hr-paso:first-child img", "src")).endsWith("/2010/2010_300.png"), "el pictograma elegido");
await P.click("[data-hr=r-hecho]");
ok(await P.locator("#hr-pasos .hr-paso.hecho").count() === 1 && await P.locator('#hr-pasos .hr-paso.actual[data-i="1"]').count() === 1 && /Step 2 of 2/.test(await txt(".hr-rut-n")), "«Done»: marca el paso y pasa al siguiente");
await P.click("[data-hr=r-ant]"); await P.click("[data-hr=r-sig]");
ok(await P.locator('#hr-pasos .hr-paso.actual[data-i="1"]').count() === 1, "anterior / siguiente");
await espera(3000);  /* el progreso se sube a la cuenta unos segundos después */
await P.reload({ waitUntil: "networkidle" }); await P.waitForSelector("#hr-pasos");
ok(/Science day/.test(await txt(".hr-rut-n")) && /Step 2 of 2/.test(await txt(".hr-rut-n")) && await P.locator("#hr-pasos .hr-paso.hecho").count() === 1, "al recargar sigue la rutina, en el mismo paso");
ok(await P.locator(".hr-ruts [data-hr=rut]").count() === 2, "dos rutinas guardadas");
const sv = (await api("progreso", prof.j.token)).j.s || {};
ok(sv.herrRut && sv.herrRut.rut.some(r => r.n === "Science day" && r.cur === 1), "las rutinas también están en la cuenta");
await P.click("[data-hr=r-sig]");
ok(/Routine finished/.test(await txt("#hr-rut-caja")), "al acabar: «Routine finished!»");
/* en otro aparato (sin localStorage) salen de la cuenta */
const P2 = await pagina(390, 800);
await P2.goto(B + "/index.html#profe-herramientas-rutinas", { waitUntil: "networkidle" }); await P2.waitForSelector("#hr-pasos"); await espera(800);
await P2.evaluate(() => location.reload()); await P2.waitForSelector("#hr-pasos");
ok(await P2.locator(".hr-ruts [data-hr=rut]").count() === 2, "otro aparato: las rutinas llegan de la cuenta");
/* borrar una rutina (dos toques) */
await P.click("[data-hr=r-editar]"); await P.click("[data-hr=ed-borrar]");
ok(/Sure\? Tap again/.test(await txt("[data-hr=ed-borrar]")), "borrar: pide confirmar");
await P.click("[data-hr=ed-borrar]"); await P.waitForSelector("#hr-pasos");
ok(await P.locator(".hr-ruts [data-hr=rut]").count() === 1, "borrar: queda una rutina");
if (CAP) await P.screenshot({ path: CAP + "/rutinas.png" });

/* nada de alumnos sale a ARASAAC */
ok(araURLs.length > 0 && araURLs.every(u => !/(ana|leo|max)[0-9a-z]{5}|Leonor/.test(decodeURIComponent(u))), "a ARASAAC solo van las palabras de los pasos (ningún nombre)");

/* móvil: sin scroll horizontal */
for (const h of ["profe-herramientas", "profe-herramientas-ruleta", "profe-herramientas-turno", "profe-herramientas-pizarra", "profe-herramientas-rutinas"]) {
  await P2.goto(B + "/index.html#" + h, { waitUntil: "networkidle" }); await espera(700);
  ok(await P2.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `móvil 390 px sin scroll horizontal: #${h}`);
  if (CAP) await P2.screenshot({ path: `${CAP}/movil-${h}.png`, fullPage: true });
}
await P2.click("[data-hr=r-editar]"); await P2.waitForSelector("#hr-ed");
ok(await P2.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "móvil: el editor de rutinas sin scroll horizontal");

/* un alumno no puede usarlas */
const ctxA = await b.newContext({ viewport: { width: 1000, height: 800 } });
await ctxA.addInitScript(([tok, u]) => localStorage.setItem("lyaCuenta", JSON.stringify({ token: tok, usuario: u })), [al[0].j.token, "ana" + id]);
const PA = await ctxA.newPage(); await PA.goto(B + "/index.html#profe-herramientas-ruleta", { waitUntil: "networkidle" }); await espera(800);
ok(await PA.locator("#hr-rueda").count() === 0, "un alumno no ve las herramientas del profe");
await b.close();
console.log(fallos.length ? "FALLOS: " + fallos.join(" | ") : "FALLOS: ninguno"); console.log(errs.length ? "ERRORES: " + errs.join(" | ") : "ERRORES: ninguno");
process.exit(fallos.length || errs.length ? 1 : 0);
