// Cuaderno → Notas: «📐 Rúbricas» (todas, por tipo de actividad, 5 de cada), y al crear una columna elegir cómo se pone la nota:
// con un número o completando una rúbrica (elegida en ese momento o creada desde ahí). En las columnas con rúbrica, la nota de cada
// alumno se pone completando la rúbrica (al tocar su casilla se abre la rúbrica de ese alumno).
// Uso: node qa/prueba-rubrica-columna.mjs http://localhost:8790   (con qa/servidor-prueba.mjs)
import { createRequire } from "module"; const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const B = (process.argv[2] || "http://localhost:8790").replace(/\/index\.html$/, ""), id = Date.now().toString(36).slice(-5);
const api = async (p, tok, m = "GET", body) => { const r = await fetch(`${B}/api/${p}`, { method: m, headers: { "Content-Type": "application/json", ...(tok ? { Authorization: "Bearer " + tok } : {}) }, body: body && JSON.stringify(body) }); return { ok: r.ok, code: r.status, j: await r.json().catch(() => ({})) }; };
const fallos = [], ok = (c, m) => { console.log((c ? "✅ " : "❌ ") + m); if (!c) fallos.push(m); };
const espera = ms => new Promise(r => setTimeout(r, ms));
const prof = await api("registro", null, "POST", { usuario: "rc" + id, clave: "clave1234", rol: "profe" });
const g = await api("admin", prof.j.token, "POST", { accion: "grupo_crear", nombre: "3B " + id, codigo: "rc" + id });
for (const n of ["ana", "leo"]) await api("registro", null, "POST", { usuario: n + id, clave: "clave1234", codigo: g.j.codigo, progreso: { learn: "es", know: "en" } });
ok(prof.ok && g.ok, "profe, clase y 2 alumnos");
const b = await chromium.launch(), errs = [];
const ctx = await b.newContext({ viewport: { width: 1280, height: 1000 } });
await ctx.addInitScript(([t, u]) => { if (!sessionStorage.getItem("hecho")) { sessionStorage.setItem("hecho", 1); localStorage.setItem("lyaCuenta", JSON.stringify({ token: t, usuario: u, rol: "profe" })); } }, [prof.j.token, "rc" + id]);
const p = await ctx.newPage(); p.on("pageerror", e => errs.push(e.message)); p.on("console", m => m.type() === "error" && !/Failed to load resource/.test(m.text()) && errs.push(m.text())); p.on("dialog", d => d.accept());
await p.goto(B + "/index.html#profe-cuaderno", { waitUntil: "networkidle" }); await p.waitForSelector(".cq-notas");
const fila = n => p.locator(`.cq-notas tr[data-u="${n + id}"]`);

/* 📐 Rúbricas: 8 tipos × 5 */
await p.click('[data-cq="rubs"]'); await p.waitForSelector(".cq-rubs");
const tipos = await p.evaluate(() => LYARubricas.TIPOS.map(t => [t.id, LYARubricas.LISTAS.filter(r => r.t === t.id).length]));
ok(tipos.length >= 6 && tipos.every(([, n]) => n === 5), "5 rúbricas tipo por cada tipo de actividad: " + JSON.stringify(tipos));
ok(await p.locator(".cq-rubs details.cq-rubt").count() === tipos.length && /Expresión oral/.test(await p.textContent(".cq-rubs")) && /Expresión escrita/.test(await p.textContent(".cq-rubs")), "«📐 Rúbricas» las enseña por tipo (oral, escrita…)");
await p.click('[data-cq="form-cerrar"]');

/* nueva columna con número: como siempre */
await p.click('[data-cq="col-nueva"]');
ok(await p.isChecked('[data-cqf="col"] [name=tipo][value=num]') && await p.isHidden('[data-cqf="col"] .cq-rubsel'), "nueva columna: por defecto con número (la rúbrica no sale)");
/* con rúbrica: se elige en ese momento */
await p.fill('[data-cqf="col"] [name=n]', "Debate tema 2");
await p.check('[data-cqf="col"] [name=tipo][value=rub]');
ok(await p.isVisible('[data-cqf="col"] [name=rub]'), "al marcar «Completando una rúbrica» sale para elegirla");
const grupos = await p.evaluate(() => [...document.querySelectorAll('[data-cqf="col"] [name=rub] optgroup')].map(o => o.label));
ok(grupos.some(x => /Expresión oral/.test(x)) && grupos.some(x => /Expresión escrita/.test(x)), "las rúbricas salen agrupadas por tipo de actividad: " + grupos.join(" | "));
await p.click('[data-cqf="col"] button[type=submit]'); await espera(200);
ok(await p.isVisible('[data-cqf="col"]'), "sin elegir la rúbrica no deja guardar");
const oral = await p.evaluate(() => LYARubricas.LISTAS.find(r => r.t === "oral" && r.id !== "p:expo") || LYARubricas.LISTAS.find(r => r.t === "oral"));
await p.selectOption('[data-cqf="col"] [name=rub]', oral.id);
await p.click('[data-cqf="col"] button[type=submit]'); await p.waitForSelector(".cq-llenar .cq-rtb");
ok(await p.locator(".cq-rtb tbody tr").count() === 2 && await p.locator(".cq-rtb thead th").count() === oral.crit.length + 2, `al guardar se abre «${oral.n}» para completarla (2 alumnos × ${oral.crit.length} criterios)`);
await p.click('.cq-llenar [data-cq="form-cerrar"]'); await espera(200);
const celda = n => fila(n).locator(".cq-n").first();
ok(await celda("leo").getAttribute("readonly") !== null && await celda("leo").getAttribute("placeholder") === "📐", "en la tabla, la casilla de la columna con rúbrica no se escribe: se completa la rúbrica");
/* tocar la casilla de Leo abre la rúbrica de Leo */
await celda("leo").click(); await p.waitForSelector(".cq-uno");
ok(/leo/i.test(await p.textContent(".cq-unonom")), "tocar la casilla de Leo abre su rúbrica (alumno por alumno)");
for (const k of oral.crit) { await p.locator(`[data-rk="leo${id}|${k.id}"] [data-l="0"]`).click(); await espera(50); }
ok((await p.textContent(".cq-unonota")).trim() === "10", "todo «Excelente» = 10");
await p.click('.cq-llenar [data-cq="form-cerrar"]'); await espera(200);
ok(await celda("leo").inputValue() === "10" && /10/.test(await fila("leo").locator('[data-m="fin"]').textContent()), "la nota pasa a la tabla y a la media");

/* crear una rúbrica desde la columna nueva y volver a ella */
await p.click('[data-cq="col-nueva"]'); await p.fill('[data-cqf="col"] [name=n]', "Mural del agua"); await p.check('[data-cqf="col"] [name=tipo][value=rub]');
await p.click('[data-cq="col-rub-nueva"]'); await p.waitForSelector('[data-cqf="rub"]');
await p.fill('[data-cqf="rub"] [name=rn]', "Mural <b>propio</b>");
const cr = p.locator(".cq-crit");
await cr.nth(0).locator("[name=kn]").fill("Contenido"); await cr.nth(0).locator("[name=kp]").fill("60");
await cr.nth(1).locator("[name=kn]").fill("Presentación"); await cr.nth(1).locator("[name=kp]").fill("40");
await p.click('[data-cqf="rub"] button[type=submit]'); await p.waitForSelector('[data-cqf="col"]');
ok(await p.inputValue('[data-cqf="col"] [name=n]') === "Mural del agua" && await p.isChecked('[data-cqf="col"] [name=tipo][value=rub]') && /Mural/.test(await p.locator('[data-cqf="col"] [name=rub] option:checked').textContent()), "al guardar la rúbrica vuelve a la columna, con lo escrito y la rúbrica nueva elegida");
await p.click('[data-cqf="col"] button[type=submit]'); await p.waitForSelector(".cq-llenar .cq-rtb");
ok(await p.locator(".cq-rtb thead th").count() === 4 && !(await p.innerHTML(".cq-llenar")).includes("<b>propio"), "se completa con la rúbrica nueva (2 criterios) y el nombre se escapa");
await p.locator(`[data-rk="ana${id}|${await p.evaluate(() => document.querySelector(".cq-rtb [data-rk]").dataset.rk.split("|")[1])}"] [data-l="2"]`).click(); await espera(100);
await p.click('.cq-llenar [data-cq="form-cerrar"]'); await espera(200);
/* cambiar una columna con número a rúbrica */
await p.click('[data-cq="col-nueva"]'); await p.fill('[data-cqf="col"] [name=n]', "Examen"); await p.click('[data-cqf="col"] button[type=submit]'); await espera(200);
await p.waitForSelector('.cq-cn:has-text("Examen")');
ok(await p.isHidden(".cq-llenar"), "una columna con número no abre ninguna rúbrica");
await espera(1800);
const cu = (await api("admin?t=cuaderno&g=" + g.j.id, prof.j.token)).j.cuaderno;
const c1 = cu.cols.find(c => c.n === "Debate tema 2"), c2 = cu.cols.find(c => c.n === "Mural del agua"), c3 = cu.cols.find(c => c.n === "Examen");
ok(c1?.rub === oral.id && /^r/.test(c2?.rub || "") && cu.rub[c2.rub]?.n.includes("Mural") && c3 && !c3.rub && cu.notas[c1.id]["leo" + id] === 10 && cu.notas[c2.id]["ana" + id] === 5, "se guarda: cada columna con su rúbrica (o ninguna) y las notas");
/* 📐 Rúbricas enseña la propia y en cuántas columnas se usa */
await p.click('[data-cq="rubs"]'); await p.waitForSelector(".cq-rubs");
ok(/Tus rúbricas/.test(await p.textContent(".cq-rubs")) && /En 1 columna/.test(await p.textContent(".cq-rubs")), "en «📐 Rúbricas» sale la tuya y dónde se usa");
await p.click('[data-cq="form-cerrar"]');
/* móvil */
await p.setViewportSize({ width: 390, height: 800 }); await espera(300);
await p.click('[data-cq="col-nueva"]'); await p.check('[data-cqf="col"] [name=tipo][value=rub]'); await espera(100);
ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "móvil: sin scroll horizontal con el formulario de la columna");
await b.close();
console.log(fallos.length ? "FALLOS: " + fallos.join(" | ") : "FALLOS: ninguno"); console.log(errs.length ? "ERRORES: " + errs.join(" | ") : "ERRORES: ninguno");
process.exit(fallos.length || errs.length ? 1 : 0);
