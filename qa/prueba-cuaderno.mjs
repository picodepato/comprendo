// Cuaderno de clase del profe (#profe-cuaderno): API (permisos, versión), notas con medias ponderadas, deberes automáticos,
// rúbricas (hechas, cambiadas, creadas con IA; poner notas en tabla y alumno por alumno), deberes solo para algunos (d.para),
// pasar lista, puntos, plano de clase, herramientas, informe imprimible e informe de la clase por franjas.
// Uso: node qa/prueba-cuaderno.mjs http://localhost:8790 [carpeta-capturas]   (con qa/servidor-prueba.mjs)
import { createRequire } from "module"; const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const B = (process.argv[2] || "http://localhost:8790").replace(/\/index\.html$/, ""), DIR = process.argv[3], id = Date.now().toString(36).slice(-5);
const api = async (p, tok, m = "GET", body) => { const r = await fetch(`${B}/api/${p}`, { method: m, headers: { "Content-Type": "application/json", ...(tok ? { Authorization: "Bearer " + tok } : {}) }, body: body && JSON.stringify(body) }); return { ok: r.ok, code: r.status, j: await r.json().catch(() => ({})) }; };
const fallos = [], ok = (c, m) => { console.log((c ? "✅ " : "❌ ") + m); if (!c) fallos.push(m); };
const espera = ms => new Promise(r => setTimeout(r, ms));
const dia = n => { const d = new Date(Date.now() + n * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

const prof = await api("registro", null, "POST", { usuario: "cprofe" + id, clave: "clave1234", rol: "profe" });
const otro = await api("registro", null, "POST", { usuario: "cotro" + id, clave: "clave1234", rol: "profe" });
const g = await api("admin", prof.j.token, "POST", { accion: "grupo_crear", nombre: "2.º A " + id, codigo: "cq" + id });
const gid = g.j.id;
const nombres = ["ana", "leo", "eva", "max"], tok = {};
for (const n of nombres) { const r = await api("registro", null, "POST", { usuario: n + id, clave: "clave1234", codigo: g.j.codigo, progreso: { learn: "es", know: "en" } }); tok[n] = r.j.token; }
ok(prof.ok && g.ok && Object.keys(tok).length === 4, "crear profe, clase y 4 alumnos");
/* un deber de lectura: Ana lo hace con 3 estrellas, Leo con 1; ya ha pasado la fecha (los demás = 0) */
await api("admin", prof.j.token, "POST", { accion: "deber_crear", lectura: "bear-a1", grupo: gid, limite: dia(-1) });
await api("progreso", tok.ana, "PUT", { s: { learn: "es", know: "en", g: { xp: 120, rd: { "bear-a1": { n: 1, best: 3, bp: 100 } } } } });
await api("progreso", tok.leo, "PUT", { s: { learn: "es", know: "en", g: { rd: { "bear-a1": { n: 1, best: 1, bp: 40 } } } } });

/* API */
let r = await api("admin?t=cuaderno&g=" + gid, prof.j.token);
ok(r.ok && r.j.cuaderno && r.j.cuaderno.v === 0, "GET de un cuaderno nuevo: vacío, versión 0");
ok((await api("admin?t=cuaderno&g=" + gid, otro.j.token)).code === 403, "otro profe no puede ver el cuaderno");
ok((await api("admin?t=cuaderno&g=" + gid, tok.ana)).code === 403, "un alumno no puede ver el cuaderno");
r = await api("admin?t=cuaderno", prof.j.token, "POST", { g: gid, v: 0, c: { cols: [] } });
ok(r.ok && r.j.v === 1, "guardar sube la versión");
ok((await api("admin?t=cuaderno", prof.j.token, "POST", { g: gid, v: 0, c: { cols: [] } })).code === 409, "guardar con una versión vieja → 409 (no pisa lo de otro aparato)");
ok((await api("admin?t=cuaderno", prof.j.token, "POST", { g: gid, v: 1, c: { x: "a".repeat(420000) } })).code === 413, "demasiado grande → 413");

const b = await chromium.launch(), errs = [];
const ctx = await b.newContext({ viewport: { width: 1280, height: 1000 } });
await ctx.addInitScript(([t, u]) => { if (!sessionStorage.getItem("hecho")) { sessionStorage.setItem("hecho", 1); localStorage.setItem("lyaCuenta", JSON.stringify({ token: t, usuario: u, rol: "profe" })); } }, [prof.j.token, "cprofe" + id]);
const p = await ctx.newPage(); p.on("pageerror", e => errs.push(e.message)); p.on("console", m => { if (m.type() === "error") errs.push("consola: " + m.text()); }); p.on("dialog", d => d.accept());
await p.goto(B + "/index.html#profe", { waitUntil: "networkidle" }); await espera(1200);
ok(await p.locator('a[href="#profe-cuaderno"]').count() >= 1, "la portada del profe tiene el botón «Cuaderno de clase»");
await p.click('a[href="#profe-cuaderno"]'); await p.waitForSelector(".cq-notas"); await espera(300);
ok(await p.locator(".cq-notas tbody tr").count() === 4, "la tabla de notas tiene los 4 alumnos");
const fila = n => p.locator(`.cq-notas tr[data-u="${n + id}"]`);
const ph = await fila("ana").locator(".cq-n").first().getAttribute("placeholder"), phL = await fila("leo").locator(".cq-n").first().getAttribute("placeholder"), phE = await fila("eva").locator(".cq-n").first().getAttribute("placeholder");
ok(ph === "10" && phL === "3,3" && phE === "0", `el deber sale solo: Ana 10, Leo 3,3, Eva 0 (sale ${ph}, ${phL}, ${phE})`);
/* nueva columna: examen */
await p.click('[data-cq="col-nueva"]'); await p.fill('[data-cqf="col"] [name=n]', "Examen tema 1"); await p.click('[data-cqf="col"] button[type=submit]');
await p.waitForSelector('.cq-cn:has-text("Examen tema 1")');
const ex = n => fila(n).locator(".cq-n").nth(1);
await ex("ana").fill("8"); await ex("ana").press("Enter"); await p.keyboard.type("6,5"); await p.keyboard.press("Enter"); await espera(200);  /* van por orden alfabético: Ana, Eva, Leo, Max */
await ex("leo").fill("6,5"); await ex("leo").press("Tab"); await espera(200);
const fin = async n => (await fila(n).locator('[data-m="fin"]').textContent()).trim();
/* Ana: deberes 10 (30) + examen 8 (40) → (300+320)/70 = 8,857 → 8,9 · Leo: 3,33·30 + 6,5·40 → (100+260)/70 = 5,1 */
ok(await fin("ana") === "8,9" && await fin("leo") === "5,1", `media ponderada: Ana 8,9 y Leo 5,1 (sale ${await fin("ana")} y ${await fin("leo")})`);
ok(await ex("eva").inputValue() === "6,5", "Intro baja a la nota del alumno siguiente y acepta la coma");
/* cambiar la nota del deber a mano */
await fila("eva").locator(".cq-n").first().fill("5"); await fila("eva").locator(".cq-n").first().press("Tab"); await espera(200);
/* Eva: deber 5 (a mano) y examen 6,5 → (150+260)/70 = 5,9 */
ok(await fin("eva") === "5,9", `una nota puesta a mano pisa la del deber (${await fin("eva")})`);
/* pesos */
await p.click('[data-cq="cats"]'); await p.locator('[data-cqf="cats"] .cq-cat').nth(0).locator("[name=peso]").fill("0"); await p.click('[data-cqf="cats"] button[type=submit]'); await espera(200);
ok(await fin("ana") === "8", `con peso 0 en deberes, la media de Ana es la del examen (${await fin("ana")})`);
await espera(1500);
ok(/Guardado/.test(await p.textContent("#cq-estado")), "se guarda solo");
if (DIR) await p.screenshot({ path: DIR + "/cuaderno-notas.png", fullPage: true });

/* rúbricas: la categoría «Trabajos y cuaderno» usa «Exposición oral» (hecha) y la columna se pone tocando niveles */
await p.click('[data-cq="cats"]'); await p.click('[data-cqf="cats"] [data-cq="rub"][data-i="2"]'); await p.waitForSelector(".cq-rub-op");
ok(await p.locator(".cq-rub-op").count() === await p.evaluate(() => LYARubricas.LISTAS.length) && await p.locator(".cq-rub-op").count() >= 40, "están todas las rúbricas hechas para elegir (5 por tipo de actividad)");
await p.click('[data-cq="rub-usar"][data-r="p:expo"]');
ok(/Exposición oral/.test(await p.textContent('[data-cqf="cats"] [data-cq="rub"][data-i="2"]')), "la categoría ya tiene la rúbrica «Exposición oral»");
await p.click('[data-cqf="cats"] button[type=submit]'); await espera(200);
await p.click('[data-cq="col-nueva"]'); await p.fill('[data-cqf="col"] [name=n]', "Exposición tema 3"); await p.selectOption('[data-cqf="col"] [name=cat]', { label: "Trabajos y cuaderno" });
await p.click('[data-cqf="col"] button[type=submit]'); await p.waitForSelector(".cq-llenar .cq-rtb");
ok(await p.locator(".cq-rtb tbody tr").count() === 4 && await p.locator(".cq-rtb thead th").count() === 7, "al crear la columna se abre la rúbrica en tabla (4 alumnos × 5 criterios)");
const nivel = async (n, k, l) => { await p.locator(`[data-rk="${n + id}|k${k}"] [data-l="${l}"]`).click(); await espera(60); };
for (let k = 1; k <= 5; k++) await nivel("ana", k, 0);
/* Leo: 7,5·35 + 5·20 + 10·25 + 2,5·10 + 7,5·10 = 712,5 / 100 → 7,1 */
for (const [k, l] of [[1, 1], [2, 2], [3, 0], [4, 3], [5, 1]]) await nivel("leo", k, l);
const rn = async n => (await p.locator(`.cq-llenar [data-rn="${n + id}"]`).first().textContent()).trim();
ok(await rn("ana") === "10" && await rn("leo") === "7,1", `nota con la rúbrica: Ana 10 y Leo 7,1 (sale ${await rn("ana")} y ${await rn("leo")})`);
await p.click('[data-cq="rub-modo"][data-m="uno"]'); await p.waitForSelector(".cq-uno");
ok(/Ana/i.test(await p.textContent(".cq-unonom")) && await p.locator(".cq-rgrande").count() === 5, "alumno por alumno: botones grandes por criterio");
await p.click('[data-cq="rub-al"][data-d="1"]');
for (let k = 1; k <= 5; k++) await nivel("eva", k, 2);
ok((await p.textContent(".cq-unonota")).trim() === "5", "Siguiente → Eva, todo «Suficiente» = 5");
await p.selectOption("#cq-rub-al", "3"); for (let k = 1; k <= 5; k++) await nivel("max", k, 3);
await p.click('[data-cq="rub-al"][data-d="-1"]'); await p.click('[data-cq="rub-al"][data-d="-1"]');
ok(/eva/i.test(await p.textContent(".cq-unonom")) && await p.locator(`[data-rk="eva${id}|k1"] [data-l="2"][aria-pressed=true]`).count() === 1, "Anterior vuelve y se ven los niveles elegidos");
await p.click('.cq-llenar [data-cq="form-cerrar"]'); await espera(200);
const colExp = n => fila(n).locator(".cq-n").nth(2);
/* Ana: examen 8 (40) + trabajos 10 (20) → 520/60 = 8,7 */
ok(await colExp("ana").inputValue() === "10" && await fin("ana") === "8,7", `la nota de la rúbrica pasa a la tabla y a la media (${await colExp("ana").inputValue()}, ${await fin("ana")})`);
/* volver a abrirla y cambiar un nivel: Ana criterio 1 → Insuficiente: 2,5·35 + 10·65 = 737,5 → 7,4 */
await p.click('.cq-notas [data-cq="rub-llenar"]'); await p.waitForSelector(".cq-llenar");
await p.click('[data-cq="rub-modo"][data-m="tabla"]');
ok(await p.locator(`[data-rk="leo${id}|k4"] [data-l="3"][aria-pressed=true]`).count() === 1, "al volver a abrirla están los niveles guardados");
await nivel("ana", 1, 3);
ok(await rn("ana") === "7,4", "cambiar un nivel recalcula la nota: " + await rn("ana"));
/* cambiar la rúbrica hecha (Excelente vale 9): se guarda una copia y se recalculan las notas ya puestas */
await p.click('[data-cq="cats"]'); await p.click('[data-cqf="cats"] [data-cq="rub"][data-i="2"]'); await p.click('[data-cq="rub-editar"][data-r="p:expo"]');
await p.fill('[data-cqf="rub"] [name=nv0]', "9"); await p.click('[data-cqf="rub"] button[type=submit]'); await p.waitForSelector('[data-cqf="cats"]');
await p.click('[data-cqf="cats"] button[type=submit]'); await espera(200);
/* Ana: 2,5·35 + 9·65 = 672,5 → 6,7 */
ok(await colExp("ana").inputValue() === "6,7", "rúbrica cambiada → copia propia y notas recalculadas: " + await colExp("ana").inputValue());
/* crear con IA: el texto de la IA (con markdown, números y HTML) se convierte en una rúbrica editable */
await p.click('[data-cq="cats"]'); await p.click('[data-cqf="cats"] [data-cq="rub"][data-i="1"]'); await p.click('[data-cq="rub-ia"]');
await p.fill("#cq-ia-que", "un debate en clase"); await p.click('[data-cq="ia-pedir"]');
ok(/un debate en clase/.test(await p.inputValue("#cq-ia-prompt")) && /CRITERIO:/.test(await p.inputValue("#cq-ia-prompt")), "el texto para la IA lleva lo que pide el profe y el formato");
await p.fill("#cq-ia-resp", "Aquí tienes la rúbrica:\n**RÚBRICA:** Debate <img src=x onerror=\"document.title='mal'\">\n1. **Criterio: Argumentos (60 %)**\n   - Excelente (10): Da argumentos sólidos.\n   - Bien: Da argumentos.\n   - Suficiente: Pocos argumentos.\n   - Insuficiente: Sin argumentos.\n2. Criterio: Respeto del turno <b>x</b>\n   Peso: 40\n   - Excelente: Siempre.\n   - Bien: Casi siempre.\n   - Suficiente: A veces.\n   - Insuficiente: Nunca.\n¿Quieres que la adapte?");
await p.click('[data-cq="ia-leer"]'); await p.waitForSelector('[data-cqf="rub"]');
ok(await p.locator(".cq-crit").count() === 2 && /<img/.test(await p.inputValue('[data-cqf="rub"] [name=rn]')) && await p.locator(".cq-rub img, .cq-rub b:has-text('x')").count() === 0, "la respuesta de la IA sale como rúbrica editable (y el HTML pegado no se ejecuta)");
await p.locator(".cq-crit").nth(1).locator("[name=kp]").fill("50"); await p.click('[data-cqf="rub"] button[type=submit]'); await p.waitForSelector('[data-cqf="cats"]');
ok(/Debate/.test(await p.textContent('[data-cqf="cats"] [data-cq="rub"][data-i="1"]')), "la rúbrica de la IA se guarda y la usa «Exámenes»");
await p.click('[data-cqf="cats"] [data-cq="form-cerrar"]'); await espera(200);
ok(await p.evaluate(() => document.title) !== "mal", "el texto pegado nunca se ejecuta");
await espera(1500);

/* pasar lista y puntos */
await p.click('a[href="#profe-cuaderno-lista"]'); await p.waitForSelector(".cq-lista");
await p.locator(`.cq-al[data-u="max${id}"] [data-a="f"]`).click();
await p.locator(`.cq-al[data-u="ana${id}"] [data-h="part"]`).click(); await p.locator(`.cq-al[data-u="ana${id}"] [data-h="part"]`).click();
await p.locator(`.cq-al[data-u="leo${id}"] [data-h="int"]`).click();
ok(/❌ 1 falta · ⏰ 0 retrasos/.test(await p.textContent(".cq-resumen")), "pasar lista: 1 falta");
ok((await p.locator(`.cq-al[data-u="ana${id}"] .cq-net`).textContent()).includes("+2"), "Ana tiene +2 hoy");
await p.click('[data-cq="punto-todos"][data-h="esf"]');
ok(await p.locator(`.cq-al[data-u="max${id}"] [data-h="esf"] i`).count() === 0 && (await p.locator(`.cq-al[data-u="eva${id}"] [data-h="esf"] i`).textContent()) === "1", "el punto a toda la clase no llega al que ha faltado");
if (DIR) await p.screenshot({ path: DIR + "/cuaderno-lista.png", fullPage: true });

/* plano */
await p.click('a[href="#profe-cuaderno-plano"]'); await p.waitForSelector(".cq-plano");
await p.click('[data-cq="modo"][data-m="colocar"]'); await p.click('[data-cq="plano-azar"]');
ok(await p.locator(".cq-sitio.ocupado").count() === 4, "colocar al azar sienta a los 4");
await p.click('[data-cq="modo"][data-m="lista"]');
const sitioMax = p.locator(`.cq-sitio[aria-label="max${id}"]`);
ok(await sitioMax.evaluate(e => e.classList.contains("asis-f")), "en el plano, Max sale con falta");
await sitioMax.click(); ok(await p.locator(`.cq-sitio[aria-label="max${id}"]`).evaluate(e => e.classList.contains("asis-r")), "tocar su mesa pasa a retraso");
await p.click('[data-cq="modo"][data-m="puntos"]'); await p.locator(`.cq-sitio[aria-label="eva${id}"]`).click();
await p.click('.cq-pop [data-h="ayu"]');
ok((await p.locator(`.cq-sitio[aria-label="eva${id}"]`).textContent()).includes("+2"), "dar un punto desde el plano");
if (DIR) await p.screenshot({ path: DIR + "/cuaderno-plano.png", fullPage: true });

/* herramientas */
await p.click('a[href="#profe-cuaderno-herramientas"]'); await p.waitForSelector("#cq-azar");
await p.click('[data-cq="azar"]'); await espera(1300);
ok(/🎉/.test(await p.textContent("#cq-azar-n")), "alumno al azar");
await p.fill("#cq-g-n", "2"); await p.click('[data-cq="grupos"]');
ok(await p.locator(".cq-grupo").count() === 2, "grupos de 2 con los 4 presentes (Max llega tarde, cuenta)");
await p.click('[data-cq="reloj-pon"][data-m="1"]'); await p.click('[data-cq="reloj-va"]'); await espera(1600);
ok(/^0:5\d$/.test(await p.textContent("#cq-r-t")), "el temporizador baja: " + await p.textContent("#cq-r-t"));
if (DIR) await p.screenshot({ path: DIR + "/cuaderno-herramientas.png", fullPage: true });

/* informes */
await p.click('a[href="#profe-cuaderno-informes"]'); await p.waitForSelector(".cq-inf");
await p.selectOption("#cq-inf-u", "ana" + id);
await p.fill("#cq-inf-nom", "Ana García"); await p.fill("#cq-inf-obs", "Trabaja muy bien en clase.");
const inf = await p.textContent(".cq-inf");
ok(/Ana García/.test(inf) && /Examen tema 1: 8/.test(inf) && /Participa: 2/.test(inf) && /Trabaja muy bien/.test(inf) && /Ha hecho 1 de 1/.test(inf), "el informe tiene nombre, notas, puntos, deberes y comentario");
await p.emulateMedia({ media: "print" });
await p.evaluate(() => { window.print = () => {}; }); await p.click('[data-cq="imprimir-todos"]'); await espera(200);
ok(await p.locator("#cq-print .cq-inf").count() === 4 && await p.locator("#cq-print").isVisible() && !(await p.locator("#app").isVisible()), "al imprimir solo sale el informe (uno por alumno)");
if (DIR) await p.screenshot({ path: DIR + "/cuaderno-informe-imprimir.png", fullPage: true });
await p.emulateMedia({ media: "screen" }); await p.evaluate(() => dispatchEvent(new Event("afterprint")));

/* informe de la clase: reparto por franjas de la media de «Trabajos y cuaderno» (Ana 6,7 · Eva 5 · Leo 6,9 · Max 2,5) */
await p.click('[data-cq="inf-modo"][data-m="clase"]'); await p.waitForSelector(".cq-infc");
ok(await p.locator(".cq-fr").count() === 5 && await p.locator(".cq-graf .cq-g-bar").count() === 5, "por defecto, 5 franjas y todas salen en el gráfico");
await p.selectOption("#cq-ic-que", { label: "Media de Trabajos y cuaderno" }); await espera(100);
const cuentas = async () => p.$$eval(".cq-infc-tb tbody tr", trs => trs.map(t => [...t.children].map(td => td.textContent.trim())));
let tb = await cuentas();
ok(JSON.stringify(tb.map(r => r[2])) === '["1","1","2","0","0"]' && tb[2][3] === "50 %" && tb[0][1] === "0 – 4,99", "franjas: Insuficiente 1, Suficiente 1, Bien 2 (50 %), Notable 0, Sobresaliente 0 · " + JSON.stringify(tb));
const infc = await p.textContent(".cq-infc");
ok(/5,3/.test(await p.textContent(".cq-infc-media")) && /max\w+: 2,5/.test(await p.textContent(".cq-infc-bajo")), "media de la clase 5,3 y la lista de los que tienen menos de 5");
ok(/Media de «Trabajos y cuaderno»/.test(infc), "el informe dice qué nota cuenta");
await p.click('[data-cq="fr-pre"][data-p="1"]'); tb = await cuentas();
ok(tb.length === 2 && tb[0][0] === "Suspenso" && tb[0][2] === "1" && tb[1][2] === "3" && tb[1][3] === "75 %", "plantilla «Aprobado / Suspenso»: 1 y 3 (75 %)");
await p.click('[data-cq="fr-pre"][data-p="0"]');
await p.locator(".cq-fr").nth(2).locator("[name=n]").fill("Bien alto"); await p.locator(".cq-fr").nth(2).locator("[name=n]").press("Tab");
await p.locator(".cq-fr").nth(1).locator("[name=a]").fill("6.9"); await p.locator(".cq-fr").nth(1).locator("[name=a]").press("Tab");
await p.locator(".cq-fr").nth(4).locator("[name=ver]").uncheck(); await espera(100);
tb = await cuentas();
/* Suficiente 5–6,9 se queda a Eva, Ana y Leo (va a la primera franja en la que cae); «Bien alto» 0; Sobresaliente no sale */
ok(tb.length === 4 && tb[1][2] === "3" && tb[2][0] === "Bien alto" && tb[2][2] === "0" && await p.locator(".cq-graf g").count() === 4, "cambiar nombres y notas de las franjas y elegir cuáles salen · " + JSON.stringify(tb));
await p.click('[data-cq="fr-nueva"]'); ok(await p.locator(".cq-fr").count() === 6, "añadir una franja");
await p.locator('.cq-fr').nth(5).locator('[data-cq="fr-borrar"]').click(); ok(await p.locator(".cq-fr").count() === 5, "quitar una franja");
await p.emulateMedia({ media: "print" });
await p.click('[data-cq="imprimir-clase"]'); await espera(200);
ok(await p.locator("#cq-print .cq-infc .cq-graf").count() === 1 && await p.locator("#cq-print").isVisible() && !(await p.locator("#app").isVisible()), "el informe de la clase se imprime solo, con su gráfico");
if (DIR) await p.screenshot({ path: DIR + "/cuaderno-informe-clase.png", fullPage: true });
await p.emulateMedia({ media: "screen" }); await p.evaluate(() => dispatchEvent(new Event("afterprint")));
await p.click('[data-cq="inf-modo"][data-m="alumno"]');
await espera(1500);

/* se ha guardado todo en el servidor */
r = await api("admin?t=cuaderno&g=" + gid, prof.j.token);
const c = r.j.cuaderno;
const cEx = c.cols.find(x => x.n === "Examen tema 1"), cEp = c.cols.find(x => x.n === "Exposición tema 3"), catT = c.cats.find(x => x.id === "trabajos");
ok(c.cols.length === 2 && c.notas[cEx.id]["ana" + id] === 8 && c.asis[dia(0)]["max" + id] === "r" && c.pts.length >= 7 && c.plano.L.find(d => d.id === c.plano.act).s["ana" + id] !== undefined && c.nom["ana" + id] === "Ana García", "en el servidor: columna, notas, asistencia, puntos, plano y nombre");
ok(/^r/.test(catT.rub) && c.rub[catT.rub].niv[0].v === 9 && c.rn[cEp.id].r === catT.rub && c.rn[cEp.id].s["leo" + id].k4 === 3 && c.notas[cEp.id]["ana" + id] === 6.7 && /^r/.test(c.cats.find(x => x.id === "examenes").rub) && Object.keys(c.rub).length === 2,
  "en el servidor: rúbricas (la copia cambiada y la de la IA; las hechas, solo por su id), niveles elegidos y notas");
ok(c.franjas.f.length === 5 && c.franjas.f[2].n === "Bien alto" && c.franjas.f[4].no === true && c.franjas.que === "trabajos", "en el servidor: las franjas del informe de la clase");

/* móvil */
const m = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
await m.addInitScript(([t, u]) => localStorage.setItem("lyaCuenta", JSON.stringify({ token: t, usuario: u, rol: "profe" })), [prof.j.token, "cprofe" + id]);
const pm = await m.newPage(); pm.on("pageerror", e => errs.push(e.message)); pm.on("console", x => { if (x.type() === "error") errs.push("consola: " + x.text()); });
for (const tb of ["notas", "lista", "plano", "herramientas", "informes"]) {
  await pm.goto(B + "/index.html#profe-cuaderno-" + tb, { waitUntil: "networkidle" }); await pm.waitForSelector("#cq-cont"); await espera(300);
  const ancho = await pm.evaluate(() => document.documentElement.scrollWidth);
  ok(ancho <= 392, `móvil (${tb}): sin scroll de lado (${ancho}px)`);
  if (DIR) await pm.screenshot({ path: `${DIR}/cuaderno-movil-${tb}.png`, fullPage: true });
}
/* móvil: la rúbrica alumno por alumno y el informe de la clase */
await pm.goto(B + "/index.html#profe-cuaderno", { waitUntil: "networkidle" }); await pm.waitForSelector(".cq-notas");
await pm.click('.cq-notas [data-cq="rub-llenar"]'); await pm.click('[data-cq="rub-modo"][data-m="uno"]'); await pm.waitForSelector(".cq-uno");
ok(await pm.evaluate(() => document.documentElement.scrollWidth) <= 392 && (await pm.locator(".cq-rgrande .cq-rl").first().boundingBox()).height >= 60, "móvil: rúbrica alumno por alumno con botones grandes y sin scroll de lado");
if (DIR) await pm.screenshot({ path: `${DIR}/cuaderno-movil-rubrica.png`, fullPage: true });
await pm.click('a[href="#profe-cuaderno-informes"]'); await pm.click('[data-cq="inf-modo"][data-m="clase"]'); await pm.waitForSelector(".cq-infc");
ok(await pm.evaluate(() => document.documentElement.scrollWidth) <= 392, "móvil: informe de la clase sin scroll de lado");
if (DIR) await pm.screenshot({ path: `${DIR}/cuaderno-movil-clase.png`, fullPage: true });

/* un deber solo para algunos (d.para): la API solo pone a esos en d.alumnos. A los demás: «—», sin 0 y sin contar */
await pm.route("**/api/admin", async rt => { const r = await rt.fetch(), j = await r.json(); for (const d of j.deberes || []) { d.para = ["ana" + id, "leo" + id]; d.alumnos = d.alumnos.filter(a => d.para.includes(a.usuario)); } await rt.fulfill({ response: r, json: j }); });
await pm.goto(B + "/index.html#profe-cuaderno"); await pm.reload({ waitUntil: "networkidle" }); await pm.waitForSelector(".cq-notas"); await espera(300);
const celdaEva = pm.locator(`.cq-notas tr[data-u="eva${id}"] .cq-n`).first(), celdaMax = pm.locator(`.cq-notas tr[data-u="max${id}"] .cq-n`).first();
const medDebMax = (await pm.locator(`.cq-notas tr[data-u="max${id}"] [data-m="deberes"]`).textContent()).trim();
ok(await celdaMax.getAttribute("placeholder") === "—" && /No tenía/.test(await celdaMax.getAttribute("title")) && medDebMax === "—", `deber solo para Ana y Leo: Max sale «—» y no tiene media de deberes (sale ${medDebMax})`);
ok(await celdaEva.inputValue() === "5", "lo puesto a mano se respeta aunque no tuviera el deber");
ok(await pm.evaluate(n => LYACuaderno._calc.notaDeber({ limite: "2000-01-01", alumnos: [{ usuario: "a", hecho: false }] }, n), "otro" + id) === null, "nunca un 0 a quien no tenía el deber");
ok(await pm.evaluate(() => LYACuaderno._calc.notaDeber({ limite: "2000-01-01", alumnos: [{ usuario: "a", hecho: true, estrellas: 3, ok: 6, tot: 10 }] }, "a")) === 9, "mates: cuenta la mejor nota que se puede saber (3★ = 9 aunque el último intento fuera un 6)");
await pm.unroute("**/api/admin");
ok(!errs.length, "sin errores de JavaScript" + (errs.length ? ": " + errs.join(" | ") : ""));
await b.close();
console.log(fallos.length ? `\n${fallos.length} fallos` : "\nTodo bien");
process.exit(fallos.length ? 1 : 0);
