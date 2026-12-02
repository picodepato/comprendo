// Deberes por pasos (¿qué? → ¿a quién? → ¿para cuándo?), mandar solo a algunos alumnos, nota sobre 10,
// fallos por actividad (un desplegable por lectura) y «➕ Crear una clase» con un botón.
// Uso: node qa/prueba-deberes-pasos.mjs http://localhost:8790 [carpeta-capturas]   (con qa/servidor-prueba.mjs)
import { createRequire } from "module"; const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const B = (process.argv[2] || "http://localhost:8790").replace(/\/index\.html$/, ""), CAP = process.argv[3], id = Date.now().toString(36).slice(-5);
const api = async (p, tok, m = "GET", body) => { const r = await fetch(`${B}/api/${p}`, { method: m, headers: { "Content-Type": "application/json", ...(tok ? { Authorization: "Bearer " + tok } : {}) }, body: body && JSON.stringify(body) }); return { ok: r.ok, code: r.status, j: await r.json().catch(() => ({})) }; };
const fallos = [], ok = (c, m) => { console.log((c ? "✅ " : "❌ ") + m); if (!c) fallos.push(m); };
const prof = await api("registro", null, "POST", { usuario: "pp" + id, clave: "clave1234", rol: "profe" });
const otro = await api("registro", null, "POST", { usuario: "po" + id, clave: "clave1234", rol: "profe" });
const g = await api("admin", prof.j.token, "POST", { accion: "grupo_crear", nombre: "2B " + id, codigo: "pp" + id });
const go = await api("admin", otro.j.token, "POST", { accion: "grupo_crear", nombre: "Otra " + id, codigo: "po" + id });
const als = [];
for (const n of ["ana", "beto", "carla"]) als.push(await api("registro", null, "POST", { usuario: n + id, clave: "clave1234", codigo: g.j.codigo, progreso: { learn: "es", know: "en" } }));
const ajeno = await api("registro", null, "POST", { usuario: "zz" + id, clave: "clave1234", codigo: go.j.codigo, progreso: { learn: "es", know: "en" } });
ok(prof.ok && g.ok && als.every(a => a.ok) && ajeno.ok, "profe, clase y 3 alumnos");
ok((await api("admin", prof.j.token, "POST", { accion: "deber_crear", lectura: "bear-a1", grupo: g.j.id, para: ["zz" + id], limite: "2030-01-01" })).code === 403, "no se puede mandar a un alumno de otra clase");

const b = await chromium.launch(), errs = [];
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
await ctx.addInitScript(([tok, u]) => { if (!sessionStorage.getItem("hecho")) { sessionStorage.setItem("hecho", 1); localStorage.setItem("lyaCuenta", JSON.stringify({ token: tok, usuario: u })); } }, [prof.j.token, "pp" + id]);
const P = await ctx.newPage(); P.on("pageerror", e => errs.push(e.message)); P.on("console", m => m.type() === "error" && !/Failed to load resource/.test(m.text()) && errs.push(m.text()));
await P.goto(B + "/index.html#inicio", { waitUntil: "networkidle" }); await P.waitForFunction(() => window.LYA && document.getElementById("cta"));
await P.click("#cta"); await P.click("#ctaadm"); await P.waitForSelector("#admc");

/* clases: con una clase ya hecha, el formulario está escondido detrás de un botón */
await P.click(".ctatabs [data-tab=clases]"); await P.waitForSelector("#admgcb");
ok(await P.isVisible("#admgcb") && await P.isHidden("#admgc"), "«➕ Crear una clase» es solo un botón");
await P.click("#admgcb"); ok(await P.isVisible("#admgc"), "al pulsarlo sale el formulario (nombre y código)");

/* deberes por pasos */
await P.click(".ctatabs [data-tab=deberes]"); await P.waitForSelector("#admdc");
const sels = async () => P.evaluate(() => [...document.querySelectorAll("#admdc [data-dq]")].map(s => s.dataset.dq));
ok(JSON.stringify(await sels()) === JSON.stringify(["tipo", "lengua", "nivel", "lect"]), "lecturas: tipo → idioma → nivel → lectura");
await P.selectOption("#admdc [data-dq=lengua]", "es"); await P.selectOption("#admdc [data-dq=nivel]", "A1");
const lecturas = await P.evaluate(() => [...document.querySelectorAll("#admdc [data-dq=lect] option")].map(o => o.value));
ok(lecturas.length > 3 && lecturas.includes("bear-a1") && !lecturas.some(x => /-a2$|-b1$/.test(x)), "el desplegable de lecturas solo tiene las de ese idioma y nivel (" + lecturas.length + ")");
await P.selectOption("#admdc [data-dq=lect]", "bear-a1");
ok(await P.inputValue("#admdc [name=lectura]") === "bear-a1", "la lectura elegida va al deber");
await P.selectOption("#admdc [data-dq=tipo]", "dictado");
ok(await P.inputValue("#admdc [name=lectura]") === "dictado-bear-a1", "dictado: conserva la lectura");
await P.selectOption("#admdc [data-dq=tipo]", "mates");
ok(JSON.stringify(await sels()) === JSON.stringify(["tipo", "curso", "tema", "ap"]) && await P.locator("#admdc [data-dqd]").count() === 3, "mates: curso → tema → apartado → niveles (uno, varios o los tres)");
await P.selectOption("#admdc [data-dq=tipo]", "lectura");
ok(await P.inputValue("#admdc [name=lectura]") === "bear-a1", "al volver a lecturas sigue la misma");

/* ¿a quién?: la clase, y dentro solo dos alumnos */
await P.selectOption("#admdc [name=grupo]", g.j.id);
ok(await P.locator("#admdc [name=para]").count() === 3, "al elegir la clase salen sus 3 alumnos");
ok(/Toda la clase \(3/.test(await P.textContent("#admdq summary")), "por defecto, toda la clase");
await P.click("#admdq summary"); await P.uncheck(`#admdc [name=para][value=carla${id}]`);
ok(/2 de 3/.test(await P.textContent("#admdq summary")), "al quitar a uno: «2 de 3 alumnos»");
await P.fill("#admdc [name=limite]", "2030-01-01");
if (CAP) await P.screenshot({ path: CAP + "/deberes-pasos.png" });
await P.click("#admdc [type=submit]"); await P.waitForSelector("[data-borrad]");
ok(/Deber asignado a ana.*beto/.test(await P.textContent("#admm")), "aviso: asignado a ana y beto");
const lista = await P.textContent("#admc .ctali");
ok(/0 de 2 la han hecho/.test(lista) && /👤 ana/.test(lista), "el deber es solo para 2 (0 de 2) y lo dice: " + lista.replace(/\s+/g, " ").slice(0, 140));

/* el alumno marcado lo ve; el que no, no */
const av = async a => (await api("avisos", a.j.token)).j.deberes || [];
ok((await av(als[0])).some(d => d.lectura === "bear-a1") && !(await av(als[2])).some(d => d.lectura === "bear-a1"), "ana lo ve en sus deberes y carla no");

/* ana lo hace: 2 estrellas → 6,7 sobre 10 */
const S = (await api("progreso", als[0].j.token)).j.s || {};
ok((await api("progreso", als[0].j.token, "PUT", { s: { ...S, learn: "es", know: "en", g: { ...(S.g || {}), rd: { "bear-a1": { n: 1, best: 2, bp: 70, last: 70, t: Date.now() } } }, a: { "bear-a1:q0": 3 } } })).ok, "ana hace la lectura (2 estrellas)");
await P.click(".ctatabs [data-tab=deberes]"); await P.waitForSelector("[data-borrad]");
const l2 = await P.textContent("#admc .ctali");
ok(/1 de 2 la han hecho/.test(l2) && /6[,.]7<?\/?b?>?\/10|6[,.]7\/10/.test(l2.replace(/\s+/g, "")), "sale la nota sobre 10 y la media: " + l2.replace(/\s+/g, " ").slice(0, 200));

/* fallos: un desplegable por lectura */
await P.click(".ctatabs [data-tab=fallos]"); await P.waitForSelector("#admpq"); await P.waitForFunction(() => !/Calculando/.test(document.getElementById("admpq").textContent));
const cajas = P.locator("#admpq details.admfal");
ok(await cajas.count() >= 1, "fallos: hay un desplegable por actividad (" + await cajas.count() + ")");
ok(!(await P.locator("#admpq details.admfal[open]").count()) && /Bear|oso|bear/i.test(await P.textContent("#admpq details.admfal summary")), "empiezan cerrados y dicen de qué lectura son");
await P.click("#admpq details.admfal summary"); ok(await P.isVisible("#admpq details.admfal table"), "al abrirlo se ven sus preguntas falladas");
if (CAP) await P.screenshot({ path: CAP + "/fallos-por-actividad.png" });

/* en inglés también */
await P.evaluate(() => { LYA.S.learn = "en"; }); await P.click(".ctatabs [data-tab=deberes]"); await P.waitForSelector("#admdc");
ok(/What\?/.test(await P.textContent("#admdc")) && !/¿Qué\?/.test(await P.textContent("#admdc")), "en inglés: «1. What?»");
await b.close();
console.log(fallos.length ? "FALLOS: " + fallos.join(" | ") : "FALLOS: ninguno"); console.log(errs.length ? "ERRORES: " + errs.join(" | ") : "ERRORES: ninguno");
process.exit(fallos.length || errs.length ? 1 : 0);
