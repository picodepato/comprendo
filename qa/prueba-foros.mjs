// Foros de clase (con moderación) y «Panel de clase» del alumno que configura su profe.
// Uso: node qa/prueba-foros.mjs http://localhost:8790 [carpeta-capturas]   (con qa/servidor-prueba.mjs)
import { createRequire } from "module"; const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const B = (process.argv[2] || "http://localhost:8790").replace(/\/index\.html$/, ""), CAP = process.argv[3], id = Date.now().toString(36).slice(-5);
const api = async (p, tok, m = "GET", body) => { const r = await fetch(`${B}/api/${p}`, { method: m, headers: { "Content-Type": "application/json", ...(tok ? { Authorization: "Bearer " + tok } : {}) }, body: body && JSON.stringify(body) }); return { ok: r.ok, code: r.status, j: await r.json().catch(() => ({})) }; };
const fallos = [], ok = (c, m) => { console.log((c ? "✅ " : "❌ ") + m); if (!c) fallos.push(m); };
const espera = ms => new Promise(r => setTimeout(r, ms));
const sinScroll = p => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);

/* profe con dos clases, dos alumnos en la 1.ª y uno en la 2.ª; otro profe */
const prof = await api("registro", null, "POST", { usuario: "fp" + id, clave: "clave1234", rol: "profe" });
const g = await api("admin", prof.j.token, "POST", { accion: "grupo_crear", nombre: "1A " + id, codigo: "fa" + id });
const g2 = await api("admin", prof.j.token, "POST", { accion: "grupo_crear", nombre: "2B " + id, codigo: "fb" + id });
const ana = await api("registro", null, "POST", { usuario: "fana" + id, clave: "clave1234", codigo: g.j.codigo, progreso: { learn: "es", know: "en" } });
const leo = await api("registro", null, "POST", { usuario: "fleo" + id, clave: "clave1234", codigo: g.j.codigo, progreso: { learn: "en", know: "es" } });
const otro = await api("registro", null, "POST", { usuario: "fotr" + id, clave: "clave1234", codigo: g2.j.codigo, progreso: { learn: "es", know: "en" } });
const eva = await api("registro", null, "POST", { usuario: "feva" + id, clave: "clave1234", codigo: g.j.codigo, progreso: { learn: "es", know: "en" } });
const prof2 = await api("registro", null, "POST", { usuario: "fq" + id, clave: "clave1234", rol: "profe" });
ok(prof.ok && g.ok && g2.ok && ana.ok && leo.ok && otro.ok && prof2.ok, "profes, 2 clases y 3 alumnos");
const G = g.j.id, PT = prof.j.token, AT = ana.j.token, LT = leo.j.token, OT = otro.j.token;

/* ---------- API ---------- */
const f1 = await api("foros", PT, "POST", { accion: "foro_crear", grupo: G, titulo: "Libros que nos gustan", texto: "Abrid un tema por libro.", tipo: "libre" });
const f2 = await api("foros", PT, "POST", { accion: "foro_crear", grupo: G, titulo: "¿Qué harías tú?", texto: "Responde a la pregunta del final de la lectura.", tipo: "tema" });
ok(f1.ok && f2.ok && f1.j.foro.tipo === "libre" && f2.j.foro.tipo === "tema", "el profe crea los dos tipos de foro");
const F1 = f1.j.foro.id, F2 = f2.j.foro.id;
ok((await api("foros", AT, "POST", { accion: "foro_crear", grupo: G, titulo: "x", tipo: "libre" })).code === 403, "un alumno no puede crear foros");
ok((await api("foros", prof2.j.token, "POST", { accion: "foro_crear", grupo: G, titulo: "x" })).code === 403, "otro profe no puede crear foros en esa clase");
const lst = await api("foros", AT);
ok(lst.ok && lst.j.grupo === G && lst.j.foros.length === 2, "el alumno ve los 2 foros de su clase");
ok((await api("foros", OT)).j.foros.length === 0, "el alumno de otra clase no ve esos foros");
ok((await api(`foros?grupo=${G}&foro=${F2}`, OT)).code === 403, "alumno de otra clase: 403 al leer");
ok((await api("foros", OT, "POST", { accion: "escribir", grupo: G, foro: F2, texto: "hola" })).code === 403, "alumno de otra clase: 403 al escribir");
ok((await api(`foros?grupo=${G}&foro=${F2}`, prof2.j.token)).code === 403, "otro profe: 403 al leer");
ok((await api(`foros?grupo=${G}&foro=${F2}`)).code === 401, "sin cuenta: 401");
const adm = await api("entrar", null, "POST", { usuario: "admin", clave: "admin" });
if (adm.ok) { const ra = await api(`foros?grupo=${G}&foro=${F2}`, adm.j.token); ok(ra.ok && !ra.j.puedo.escribir, "el admin puede leer (sin escribir)"); }
/* tema del profe: responden */
const m1 = await api("foros", AT, "POST", { accion: "escribir", grupo: G, foro: F2, texto: "Yo hablaría con él 😀" });
ok(m1.ok && m1.j.mensaje.texto === "Yo hablaría con él 😀", "la alumna responde con emoji");
ok((await api("foros", AT, "POST", { accion: "escribir", grupo: G, foro: F2, texto: "Eso es una mierda, gilipollas" })).j.mensaje?.texto === "Eso es una m*****, g*********", "filtro: las palabrotas se tapan");
ok((await api("foros", AT, "POST", { accion: "escribir", grupo: G, foro: F2, texto: "what the fuuuck" })).j.tapado === true, "filtro en inglés (con letras repetidas)");
ok((await api("foros", LT, "POST", { accion: "escribir", grupo: G, foro: F2, texto: "quina merda" })).j.mensaje?.texto === "quina m****", "filtro en catalán");
ok((await api("foros", LT, "POST", { accion: "escribir", grupo: G, foro: F2, texto: "te voy a matar" })).j.error === "palabras_no", "filtro: amenazas bloqueadas");
ok((await api("foros", LT, "POST", { accion: "escribir", grupo: G, foro: F2, texto: "eres un m4ricón" })).code === 400, "filtro: insultos graves bloqueados (aunque se disfracen)");
const xss = await api("foros", LT, "POST", { accion: "escribir", grupo: G, foro: F2, texto: '<img src=x onerror="window.__xss=1"><b>negrita</b> https://ejemplo.com' });
ok(xss.ok, "mensaje con HTML y enlace (se guarda como texto)");
ok((await api("foros", LT, "POST", { accion: "escribir", grupo: G, foro: F2, texto: "x".repeat(900) })).j.mensaje?.texto.length === 500, "máximo 500 caracteres");
/* temas en el foro libre */
const h1 = await api("foros", LT, "POST", { accion: "escribir", grupo: G, foro: F1, titulo: "Harry Potter", texto: "¿Quién lo ha leído?" });
ok(h1.ok && h1.j.mensaje.titulo === "Harry Potter", "en el foro libre un alumno abre un tema");
ok((await api("foros", AT, "POST", { accion: "escribir", grupo: G, foro: F1, texto: "sin título" })).j.error === "falta_titulo", "un tema necesita título");
ok((await api("foros", AT, "POST", { accion: "escribir", grupo: G, foro: F1, hilo: h1.j.mensaje.id, texto: "¡Yo!" })).ok, "y otra responde en ese tema");
/* límite de mensajes */
let lim = 0; for (let i = 0; i < 11; i++) if ((await api("foros", eva.j.token, "POST", { accion: "escribir", grupo: G, foro: F1, hilo: h1.j.mensaje.id, texto: "rápido " + i })).code === 429) lim++;
ok(lim > 0, "freno: muchos mensajes seguidos → 429");
/* avisar al profe */
ok((await api("foros", AT, "POST", { accion: "avisar", grupo: G, foro: F2, id: xss.j.mensaje.id })).ok, "la alumna avisa al profe de un mensaje");
const vp = await api(`foros?grupo=${G}&foro=${F2}`, PT);
ok(vp.j.mensajes.find(m => m.id === xss.j.mensaje.id)?.avisos === 1 && vp.j.puedo.moderar, "el profe ve el mensaje marcado");
ok((await api("foros", PT)).j.foros[G].find(f => f.id === F2)?.avisos === 1, "en la lista del profe el foro sale con aviso");
ok((await api(`foros?grupo=${G}&foro=${F2}`, LT)).j.mensajes.every(m => m.avisos === undefined), "los alumnos no ven los avisos");
ok((await api("foros", AT, "POST", { accion: "borrar", grupo: G, foro: F2, id: m1.j.mensaje.id })).code === 403, "un alumno no puede borrar");

/* ---------- web: alumna en el móvil ---------- */
const b = await chromium.launch(), errs = [];
const pagina = async (tok, u, w = 1280, h = 900) => {
  const ctx = await b.newContext({ viewport: { width: w, height: h } });
  await ctx.addInitScript(([tok, u]) => { if (!sessionStorage.getItem("hecho")) { sessionStorage.setItem("hecho", 1); localStorage.setItem("lyaCuenta", JSON.stringify({ token: tok, usuario: u })); } }, [tok, u]);
  const p = await ctx.newPage(); p.on("pageerror", e => errs.push(e.message)); p.on("console", m => m.type() === "error" && !/Failed to load resource/.test(m.text()) && errs.push(m.text())); p.on("dialog", d => d.accept()); return p;
};
const A = await pagina(AT, "fana" + id, 390, 800);
await A.goto(B + "/index.html#grupo", { waitUntil: "networkidle" }); await A.waitForSelector('a[href="#foros"]');
ok(true, "En grupo tiene la tarjeta «Foros de clase»");
await A.click('a[href="#foros"]'); await A.waitForSelector(".fo-foro");
ok(await A.locator(".fo-foro").count() === 2, "#foros: los 2 foros de la clase");
await A.click(`a[href="#foro-${G}-${F2}"]`); await A.waitForSelector(".fo-m");
const html = await A.innerHTML(".fo-lista");
ok(!(await A.evaluate(() => window.__xss)) && html.includes("&lt;img") && html.includes("&lt;b&gt;negrita") && !(await A.locator(".fo-lista img, .fo-lista a").count()), "el HTML y los enlaces se ven como texto (escapados)");
ok(await sinScroll(A), "foro en el móvil: sin scroll horizontal");
await A.click('[data-fo-emo="👍"]'); await A.fill(".fo-resp textarea", "Me gusta 👍 <script>alert(1)</script>");
await A.click(".fo-resp [type=submit]"); await A.waitForFunction(() => [...document.querySelectorAll(".fo-tx")].some(p => /Me gusta 👍 <script>/.test(p.textContent)));
ok(true, "la alumna escribe desde la web y sale al momento");
await A.fill(".fo-resp textarea", "eres un maricón"); await A.click(".fo-resp [type=submit]"); await A.waitForFunction(() => /palabras/.test(document.querySelector(".fo-resp .fo-msg").textContent));
ok(true, "la web explica que el mensaje se ha bloqueado");
const n0 = await A.locator(".fo-m").count();
await api("foros", LT, "POST", { accion: "escribir", grupo: G, foro: F2, texto: "Mensaje nuevo de Leo" });
await A.evaluate(() => document.activeElement?.blur());
await A.waitForFunction(n => document.querySelectorAll(".fo-m").length > n, n0, { timeout: 15000 }).then(() => ok(true, "se actualiza solo (cada 10 s)"), () => ok(false, "se actualiza solo (cada 10 s)"));
await A.click(`.fo-m:has-text("Mensaje nuevo de Leo") [data-fo=avisar]`); await A.waitForSelector('.fo-m:has-text("Mensaje nuevo de Leo") .fo-ok');
ok(true, "«🚩 Avisar al profe» desde la web");
if (CAP) await A.screenshot({ path: CAP + "/foro-alumno.png", fullPage: true });
/* foro libre: abrir un tema */
await A.goto(B + `/index.html#foro-${G}-${F1}`, { waitUntil: "networkidle" }); await A.waitForSelector(".fo-nuevo");
await A.click(".fo-nuevo summary"); await A.fill(".fo-hilo [name=titulo]", "El Principito"); await A.fill(".fo-hilo textarea", "Mi libro favorito");
await A.click(".fo-hilo [type=submit]"); await A.waitForSelector('.fo-ht:has-text("El Principito")');
ok(/^#foro-[a-f0-9]{12}-[a-f0-9]{12}-[a-f0-9]{12}$/.test(await A.evaluate(() => location.hash)), "abrir un tema lleva a su página");

/* ---------- web: profe ---------- */
const P = await pagina(PT, "fp" + id);
await P.goto(B + "/index.html#profe", { waitUntil: "networkidle" }); await P.waitForSelector('.pf-acc a[href="#profe-foros"]');
ok(await P.locator('.pf-acc a[href="#profe-panel-alumno"]').count() === 1, "la portada del profe tiene «💬 Foros de clase» y «🧭 Panel de mis alumnos»");
await P.evaluate(g => localStorage.setItem("lyaProfeClase", g), G);
await P.click('.pf-acc a[href="#profe-foros"]'); await P.waitForSelector(".fo-pfila");
ok(await P.locator(".fo-pfila").count() === 2 && await P.locator(".fo-alerta").count() === 1, "#profe-foros: los foros y el aviso de mensajes marcados");
await P.click(".fo-nuevo summary").catch(() => {}); await P.fill(".fo-crear [name=titulo]", "Foro <i>web</i>"); await P.check(".fo-crear [name=tipo][value=tema]"); await P.click(".fo-crear [type=submit]");
await P.waitForFunction(() => document.querySelectorAll(".fo-pfila").length === 3);
ok((await P.innerHTML(".fo-foros")).includes("Foro &lt;i&gt;web&lt;/i&gt;"), "el profe crea un foro desde la web (título escapado)");
await P.click(`a.fo-foro[href="#foro-${G}-${F2}"]`); await P.waitForSelector(".fo-m.fo-avisado"); await espera(300);
ok(await P.locator(".fo-m.fo-avisado").count() === 2, "el profe ve los mensajes avisados marcados");
const antes = await P.locator(".fo-m").count();
await P.click(`.fo-m[data-mid="${xss.j.mensaje.id}"] [data-fo=borrar]`); await P.waitForFunction(n => document.querySelectorAll(".fo-m").length === n - 1, antes);
ok(!(await api(`foros?grupo=${G}&foro=${F2}`, AT)).j.mensajes.some(m => m.id === xss.j.mensaje.id), "el profe borra un mensaje");
/* borrar un tema del foro libre (con sus respuestas) */
ok((await api("foros", PT, "POST", { accion: "borrar", grupo: G, foro: F1, id: h1.j.mensaje.id })).j.n >= 2, "borrar un tema borra también sus respuestas");
/* cerrar */
await P.goto(B + "/index.html#profe-foros", { waitUntil: "networkidle" }); await P.waitForSelector(`[data-fop=cerrar][data-id="${F2}"]`);
await P.click(`[data-fop=cerrar][data-id="${F2}"]`); await P.waitForSelector(`[data-fop=cerrar][data-id="${F2}"][data-c="0"]`);
const cer = await api(`foros?grupo=${G}&foro=${F2}`, AT);
ok(cer.j.foro.cerrado && !cer.j.puedo.escribir && (await api("foros", AT, "POST", { accion: "escribir", grupo: G, foro: F2, texto: "hola" })).j.error === "cerrado", "foro cerrado: solo lectura");
await A.goto(B + `/index.html#foro-${G}-${F2}`, { waitUntil: "networkidle" }); await A.waitForSelector(".fo-cerrado");
ok(await A.locator(".fo-resp").count() === 0 && await A.locator(".fo-m").count() > 0, "la alumna lo lee, sin caja para escribir");
/* borrar un foro */
await P.click(`[data-fop=borrar][data-id="${F1}"]`); await P.waitForFunction(() => document.querySelectorAll(".fo-pfila").length === 2);
ok((await api(`foros?grupo=${G}&foro=${F1}`, AT)).code === 404, "el profe borra un foro");
if (CAP) await P.screenshot({ path: CAP + "/foros-profe.png", fullPage: true });

/* ---------- panel del alumno ---------- */
await P.goto(B + "/index.html#profe-panel-alumno", { waitUntil: "networkidle" }); await P.waitForSelector(".fo-oi");
const pos = async k => P.evaluate(k => [...document.querySelectorAll("[data-fopp-chk]")].findIndex(c => c.closest("li").textContent.includes(k)), k);
/* marcar: mates, foro y entrar con código; y poner mates el primero */
const chk = async txt => { const i = await pos(txt); await P.check(`[data-fopp-chk="${i}"]`); };
await chk("Matemáticas"); await chk("Foros de clase"); await chk("Entrar con código");
for (let i = 0; i < 10 && await pos("Matemáticas") > 0; i++) await P.click(`[data-fopp=up][data-i="${await pos("Matemáticas")}"]`);
ok(await pos("Matemáticas") === 0, "↑ sube una sección hasta arriba");
const prev = await P.locator("[data-fo-prev] .fo-tile").evaluateAll(as => as.map(a => a.dataset.foSec));
ok(JSON.stringify(prev) === JSON.stringify(["mates", "foro", "codigo"]), "la vista previa sale en orden: " + prev.join(", "));
await P.click("[data-fopp=guardar]"); await P.waitForFunction(() => /Guardado/.test(document.querySelector("[data-fopp-msg]").textContent));
ok(JSON.stringify((await api("foros?panel=" + G, PT)).j.panel?.items) === JSON.stringify(["mates", "foro", "codigo"]), "panel guardado para la clase");
ok((await api("foros", AT, "POST", { accion: "panel", grupo: G, items: ["mates"] })).code === 403, "un alumno no puede cambiar el panel");
ok((await api("foros", OT)).j.panel === null, "la otra clase no tiene panel");
if (CAP) await P.screenshot({ path: CAP + "/panel-profe.png", fullPage: true });

/* la alumna entra: panel de clase en ese orden */
const A2 = await pagina(AT, "fana" + id, 390, 800);
await A2.goto(B + "/index.html#inicio", { waitUntil: "networkidle" }); await A2.waitForSelector(".fo-panel .fo-tile");
const sec = await A2.locator(".fo-panel .fo-tile").evaluateAll(as => as.map(a => a.dataset.foSec));
ok(JSON.stringify(sec) === JSON.stringify(["mates", "foro", "codigo"]), "la alumna ve el panel de clase en orden: " + sec.join(", "));
ok(await A2.locator(".nvmapa").count() === 0, "solo lo que ha elegido el profe (sin «Todo COMPRENDO»)");
ok(await sinScroll(A2), "panel de clase en el móvil: sin scroll horizontal");
if (CAP) await A2.screenshot({ path: CAP + "/panel-alumna.png", fullPage: true });
await A2.click("[data-fo-modo=libre]"); await A2.waitForSelector(".nvmapa");
ok(await A2.locator(".fo-banda [data-fo-modo=clase]").count() === 1, "«Panel libre»: la web normal con botón para volver al panel de clase");
await A2.reload({ waitUntil: "networkidle" }); await A2.waitForSelector(".nvmapa"); await espera(800);
ok(await A2.locator(".fo-panel").count() === 0, "se recuerda la elección (panel libre) al volver a entrar");
await A2.click(".fo-banda [data-fo-modo=clase]"); await A2.waitForSelector(".fo-panel .fo-tile");
ok(true, "y vuelve al panel de clase");
await A2.click('.fo-panel a[href="#foros"]'); await A2.waitForSelector(".fo-foro");
ok(true, "desde el panel de clase se llega a los foros");
/* el alumno sin panel: nada cambia */
const O = await pagina(OT, "fotr" + id, 390, 800);
await O.goto(B + "/index.html#inicio", { waitUntil: "networkidle" }); await O.waitForSelector(".nvmapa"); await espera(800);
ok(await O.locator(".fo-panel, .fo-banda").count() === 0, "sin panel configurado, la portada no cambia");

/* ---------- inglés ---------- */
const E = await pagina(LT, "fleo" + id, 390, 800);
await E.goto(B + "/index.html#inicio", { waitUntil: "networkidle" }); await E.waitForSelector(".fo-panel");
ok(/Class panel/.test(await E.textContent(".fo-panel h1")) && /Free panel/.test(await E.textContent("[data-fo-modo=libre]")) && /Maths/.test(await E.textContent(".fo-panel")), "en inglés: «Class panel», «Free panel», «Maths»");
await E.goto(B + `/index.html#foro-${G}-${F2}`, { waitUntil: "networkidle" }); await E.waitForSelector(".fo-m");
ok(/closed/.test(await E.textContent(".fo-cerrado")) && /Tell the teacher/.test(await E.textContent(".fo-lista")), "en inglés: el foro (cerrado, «Tell the teacher»)");
await P.evaluate(() => { LYA.S.learn = "en"; LYA.S.know = "es"; location.hash = "profe-foros"; }); await P.waitForSelector(".fo-pfila"); await espera(300);
ok(/Class forums/.test(await P.textContent(".fo-prof h1")) && !/Foros de clase/.test(await P.textContent(".fo-prof")), "el profe en inglés: «Class forums»");
const Pm = await pagina(PT, "fp" + id, 390, 800);
await Pm.goto(B + "/index.html#profe-panel-alumno", { waitUntil: "networkidle" }); await Pm.waitForSelector(".fo-oi");
ok(await sinScroll(Pm), "panel de mis alumnos en el móvil: sin scroll horizontal");
await Pm.goto(B + "/index.html#profe-foros", { waitUntil: "networkidle" }); await Pm.waitForSelector(".fo-pfila");
ok(await sinScroll(Pm), "foros del profe en el móvil: sin scroll horizontal");
await b.close();
console.log(fallos.length ? "FALLOS: " + fallos.join(" | ") : "FALLOS: ninguno"); console.log(errs.length ? "ERRORES: " + errs.join(" | ") : "ERRORES: ninguno");
process.exit(fallos.length || errs.length ? 1 : 0);
