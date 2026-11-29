// «Mis alumnos»: clases → alumnos → ficha rápida (foto, dificultades, recomendaciones, adaptar, notas), crear clase con un botón,
// el avatar del alumno, los ajustes que le llegan (letra grande) y la privacidad (el alumno no ve notas ni foto).
// Uso: node qa/prueba-mis-alumnos.mjs http://localhost:8790 [carpeta-capturas]   (con qa/servidor-prueba.mjs)
import { createRequire } from "module"; const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const B = (process.argv[2] || "http://localhost:8790").replace(/\/index\.html$/, ""), CAP = process.argv[3], id = Date.now().toString(36).slice(-5);
const api = async (p, tok, m = "GET", body) => { const r = await fetch(`${B}/api/${p}`, { method: m, headers: { "Content-Type": "application/json", ...(tok ? { Authorization: "Bearer " + tok } : {}) }, body: body && JSON.stringify(body) }); return { ok: r.ok, code: r.status, j: await r.json().catch(() => ({})) }; };
const fallos = [], ok = (c, m) => { console.log((c ? "✅ " : "❌ ") + m); if (!c) fallos.push(m); };
const espera = ms => new Promise(r => setTimeout(r, ms));
const prof = await api("registro", null, "POST", { usuario: "ma" + id, clave: "clave1234", rol: "profe" });
const g = await api("admin", prof.j.token, "POST", { accion: "grupo_crear", nombre: "1A " + id, codigo: "ma" + id });
const ana = await api("registro", null, "POST", { usuario: "ana" + id, clave: "clave1234", codigo: g.j.codigo, progreso: { learn: "es", know: "en" } });
const leo = await api("registro", null, "POST", { usuario: "leo" + id, clave: "clave1234", codigo: g.j.codigo, progreso: { learn: "es", know: "en" } });
ok(prof.ok && g.ok && ana.ok && leo.ok, "profe, clase y 2 alumnos");
/* leo ya tiene avatar (lo crea él) */
const S0 = (await api("progreso", leo.j.token)).j.s || {};
await api("progreso", leo.j.token, "PUT", { s: { ...S0, learn: "es", know: "en", g: { ...(S0.g || {}), av: { e: "🐲", c: "#3ecf8e" } } } });

const b = await chromium.launch(), errs = [];
const pagina = async (tok, u, w = 1280, h = 900) => {
  const ctx = await b.newContext({ viewport: { width: w, height: h } });
  await ctx.addInitScript(([tok, u]) => { if (!sessionStorage.getItem("hecho")) { sessionStorage.setItem("hecho", 1); localStorage.setItem("lyaCuenta", JSON.stringify({ token: tok, usuario: u })); } }, [tok, u]);
  const p = await ctx.newPage(); p.on("pageerror", e => errs.push(e.message)); p.on("console", m => m.type() === "error" && !/Failed to load resource/.test(m.text()) && errs.push(m.text())); return p;
};
const P = await pagina(prof.j.token, "ma" + id);
await P.goto(B + "/index.html#profe", { waitUntil: "networkidle" }); await P.waitForSelector('a[href="#profe-clases"]');
ok(true, "la portada del profe tiene «🎒 Mis alumnos»");
await P.click('.pf-acc a[href="#profe-clases"]'); await P.waitForSelector(".al-clase");
ok(await P.locator(".al-clase").count() === 1 && /2 alumnos/.test(await P.textContent(".al-clase")), "Mis alumnos: una tarjeta por clase (2 alumnos)");
ok(await P.isHidden("[data-al-form=clase]"), "crear una clase: solo el botón");
await P.click("[data-al=nueva]"); await P.fill("[data-al-form=clase] [name=nombre]", "2B " + id);
ok((await P.inputValue("[data-al-form=clase] [name=codigo]")).startsWith("2b-"), "el código se rellena solo");
await P.fill("[data-al-form=clase] [name=codigo]", "mb" + id); await P.click("[data-al-form=clase] [type=submit]");
await P.waitForFunction(() => document.querySelectorAll(".al-clase").length === 2);
ok(/Clase creada/.test(await P.textContent("#alm")), "clase nueva creada desde la página");
if (CAP) await P.screenshot({ path: CAP + "/mis-clases.png" });

await P.click(`.al-clase[href="#profe-clase-${encodeURIComponent(g.j.id)}"]`); await P.waitForSelector(".al-al");
ok(await P.locator(".al-al").count() === 2, "al elegir la clase salen sus alumnos");
ok((await P.textContent(`[data-al-ficha="leo${id}"] .al-av`)).includes("🐲"), "leo sale con el avatar que creó");

/* ficha rápida de ana */
await P.click(`[data-al-ficha="ana${id}"]`); await P.waitForSelector("[data-al-u]");
await P.check("[data-al-u] [name=dif][value=tdah]"); await P.check("[data-al-u] [name=dif][value=dislexia]");
await P.click("[data-al=rec]");
const rec = await P.textContent("[data-al-zona]");
ok(/TDAH/.test(rec) && /Dislexia/.test(rec) && /cerca de ti/.test(rec) && /primera fila/.test(rec), "Recomendaciones: resumen de TDAH y dislexia con dónde sentarla");
await P.click("[data-al=adaptar]");
ok(await P.isChecked("[name=aj][value=letraGrande]") && await P.isChecked("[name=aj][value=sinTiempo]") && !(await P.isChecked("[name=aj][value=calculadora]")), "Adaptar: los ajustes vienen marcados según sus dificultades");
await P.fill("[data-al-u] [name=notas]", "Se sienta mejor cerca de la ventana <b>no</b>");
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFElEQVR4nGP8z8Dwn4GBgYGJAQoAHxcCAp2jJmkAAAAASUVORK5CYII=", "base64");
await P.setInputFiles("[data-al-foto]", { name: "cara.png", mimeType: "image/png", buffer: png });
await P.waitForSelector(".al-fcab img.al-av");
ok(true, "se pone la foto (miniatura)");
/* la foto vuelve a pintar la ficha: marcar otra vez y guardar */
await P.check("[data-al-u] [name=dif][value=tdah]"); await P.check("[data-al-u] [name=dif][value=dislexia]"); await P.fill("[data-al-u] [name=notas]", "Nota privada <b>no</b>");
await P.click("[data-al=adaptar]"); await P.click("[data-al=guardar]"); await P.waitForFunction(() => /Guardado/.test(document.querySelector("[data-al-msg]").textContent));
if (CAP) await P.screenshot({ path: CAP + "/ficha-alumno.png" });
const pf = (await api("perfiles?fotos=1&grupo=" + g.j.id, prof.j.token)).j;
const pa = pf.perfiles["ana" + id] || {};
ok(pa.dif?.includes("tdah") && pa.dif?.includes("dislexia") && pa.ajustes?.letraGrande && /Nota privada/.test(pa.notas) && /^data:image\/jpeg/.test(pf.fotos?.["ana" + id] || ""), "se guarda: dificultades, ajustes, notas y foto");
/* pedir versión con IA */
await P.fill("[name=ia-act]", "Lectura «El juego» A1"); await P.click("[data-al=pedir-ia]");
await P.waitForFunction(() => /Pedido|pedir/.test(document.querySelector("[data-al-ia]").textContent) && !/Cargando/.test(document.querySelector("[data-al-ia]").textContent));
const pet = ((await api("temas", prof.j.token)).j.peticiones || []).find(x => x.tipo === "adaptacion");
ok(pet && pet.estado === "pendiente" && !JSON.stringify(pet).includes("ana" + id) && /TDAH/.test(pet.texto), "pedir con IA: petición de adaptación sin el nombre del alumno");
await P.keyboard.press("Escape"); await P.evaluate(() => window.LYACuentas?.ui?.cerrar?.());
ok(/📝/.test(await P.textContent(`[data-al-ficha="ana${id}"]`)) && await P.locator(`[data-al-ficha="ana${id}"] img.al-av`).count() === 1, "la tarjeta se actualiza (foto y notas)");
ok(!(await P.innerHTML(".al-lista")).includes("<b>no</b>"), "las notas se escapan");

/* desde la ficha del alumno se abre la misma ficha rápida */
await P.goto(B + "/index.html#profe-alumno-ana" + id, { waitUntil: "networkidle" }); await P.waitForSelector(`.pf-top [data-al-ficha="ana${id}"]`);
await P.click(`.pf-top [data-al-ficha="ana${id}"]`); await P.waitForSelector("[data-al-u]");
ok(await P.isChecked("[data-al-u] [name=dif][value=tdah]"), "la ficha del alumno abre la ficha rápida con lo guardado");

/* el alumno: ve sus ajustes (no las notas ni la foto) y se le aplican; crea su avatar */
const mio = (await api("perfiles", ana.j.token)).j.perfil || {};
ok(mio.ajustes?.letraGrande && mio.notas === undefined && mio.foto === undefined, "el alumno recibe sus ajustes, nunca las notas ni la foto");
ok((await api("perfiles?fotos=1", ana.j.token)).j.fotos === undefined, "el alumno no puede pedir fotos");
ok((await api("perfiles", leo.j.token, "POST", { accion: "foto", usuario: "ana" + id, foto: "data:image/jpeg;base64,AAAA" })).code === 403, "un alumno no puede poner fotos");
ok((await api("perfiles", prof.j.token, "POST", { accion: "foto", usuario: "ana" + id, foto: "data:image/svg+xml;base64,AAAA" })).code === 400, "solo JPEG");
const A = await pagina(ana.j.token, "ana" + id, 390, 800);
await A.goto(B + "/index.html#inicio", { waitUntil: "networkidle" }); await espera(2500);
ok(await A.evaluate(() => document.body.classList.contains("aj-letraGrande")), "al alumno se le aplica la letra grande");
await A.goto(B + "/index.html#mizona", { waitUntil: "networkidle" }); await A.waitForSelector('a[href="#mi-avatar"]');
await A.click('a[href="#mi-avatar"]'); await A.waitForSelector("[data-al-cara]");
await A.click('[data-al-cara="🦊"]'); await A.click('[data-al-color="#e05297"]');
ok(await A.evaluate(() => LYA.S.g.av.e === "🦊" && LYA.S.g.av.c === "#e05297"), "el alumno elige cara y color");
ok(await A.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "avatar: sin scroll horizontal en el móvil");
if (CAP) await A.screenshot({ path: CAP + "/mi-avatar.png" });
await espera(2500);
const Pm = await pagina(prof.j.token, "ma" + id, 390, 800);
await Pm.goto(B + "/index.html#profe-clase-" + encodeURIComponent(g.j.id), { waitUntil: "networkidle" }); await Pm.waitForSelector(".al-al");
ok(await Pm.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "Mis alumnos en el móvil: sin scroll horizontal");
if (CAP) await Pm.screenshot({ path: CAP + "/mis-alumnos-movil.png" });
/* inglés */
await P.evaluate(() => { LYA.S.learn = "en"; LYA.S.know = "es"; location.hash = "profe-clases"; }); await P.waitForSelector(".al-clase"); await espera(500);
ok(/My students/.test(await P.textContent(".al")) && !/Mis alumnos/.test(await P.textContent(".al")), "en inglés: «My students»");
await b.close();
console.log(fallos.length ? "FALLOS: " + fallos.join(" | ") : "FALLOS: ninguno"); console.log(errs.length ? "ERRORES: " + errs.join(" | ") : "ERRORES: ninguno");
process.exit(fallos.length || errs.length ? 1 : 0);
