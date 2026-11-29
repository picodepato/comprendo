// «🐞 Reportar un fallo / 💡 Sugerir algo»: el profe lo manda (botón flotante y portada), le llega al admin, que lo marca visto/hecho o lo borra.
// Uso: node qa/prueba-reportes.mjs http://localhost:8790   (con qa/servidor-prueba.mjs)
import { createRequire } from "module"; const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const B = (process.argv[2] || "http://localhost:8790").replace(/\/index\.html$/, ""), id = Date.now().toString(36).slice(-5);
const api = async (p, tok, m = "GET", body) => { const r = await fetch(`${B}/api/${p}`, { method: m, headers: { "Content-Type": "application/json", ...(tok ? { Authorization: "Bearer " + tok } : {}) }, body: body && JSON.stringify(body) }); return { ok: r.ok, code: r.status, j: await r.json().catch(() => ({})) }; };
const fallos = [], ok = (c, m) => { console.log((c ? "✅ " : "❌ ") + m); if (!c) fallos.push(m); };
const prof = await api("registro", null, "POST", { usuario: "rp" + id, clave: "clave1234", rol: "profe" });
const g = await api("admin", prof.j.token, "POST", { accion: "grupo_crear", nombre: "1A " + id, codigo: "rp" + id });
const alu = await api("registro", null, "POST", { usuario: "al" + id, clave: "clave1234", codigo: g.j.codigo });
const adm = await api("entrar", null, "POST", { usuario: "admin", clave: process.env.ADMIN_CLAVE || "admin" });
ok(prof.ok && alu.ok && adm.ok, "profe, alumno y admin");
ok((await api("reportes", alu.j.token, "POST", { tipo: "fallo", texto: "hola hola" })).code === 403, "un alumno no puede reportar");
ok((await api("reportes", null, "POST", { tipo: "fallo", texto: "hola hola" })).code === 403, "sin cuenta no se puede reportar");
ok((await api("reportes", prof.j.token, "POST", { tipo: "idea", texto: "abc" })).code === 400, "texto demasiado corto");

const b = await chromium.launch(), errs = [];
const pagina = async (tok, u, w = 1280, h = 900) => {
  const ctx = await b.newContext({ viewport: { width: w, height: h } });
  await ctx.addInitScript(([tok, u]) => { if (!sessionStorage.getItem("hecho")) { sessionStorage.setItem("hecho", 1); localStorage.setItem("lyaCuenta", JSON.stringify({ token: tok, usuario: u })); } }, [tok, u]);
  const p = await ctx.newPage(); p.on("pageerror", e => errs.push(e.message)); p.on("console", m => m.type() === "error" && !/Failed to load resource/.test(m.text()) && errs.push(m.text())); return p;
};
const P = await pagina(prof.j.token, "rp" + id, 390, 800);
await P.goto(B + "/index.html#mates", { waitUntil: "networkidle" }); await P.waitForSelector("#rpflot");
ok(true, "el profe ve el botón flotante 🐞");
await P.click("#rpflot"); await P.waitForSelector("#rpf");
ok(/#mates/.test(await P.textContent("#rpf")), "se apunta la pantalla en la que estaba");
await P.fill("#rpf [name=texto]", "El botón de <b>mates</b> no va " + id); await P.click("#rpf [type=submit]");
await P.waitForFunction(() => /Gracias/.test(document.querySelector("#rpm").textContent));
ok(true, "se envía el fallo");
ok(await P.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "móvil: sin scroll horizontal");
await P.click("#rpmios summary"); await P.waitForSelector(".rp-l li");
ok(/Nuevo/.test(await P.textContent(".rp-l")) && !(await P.innerHTML(".rp-l")).includes("<b>mates"), "«Mis envíos»: sale como nuevo y escapado");
/* desde la portada del profe, una idea */
await P.keyboard.press("Escape");
await P.goto(B + "/index.html#profe", { waitUntil: "networkidle" }); await P.waitForSelector('[data-rp="abrir"]');
await P.click('[data-rp="abrir"]'); await P.waitForSelector("#rpf");
await P.check("#rpf [name=tipo][value=idea]"); await P.fill("#rpf [name=texto]", "Un modo oscuro para la pizarra " + id); await P.click("#rpf [type=submit]");
await P.waitForFunction(() => /Gracias/.test(document.querySelector("#rpm").textContent));
ok(true, "idea enviada desde la portada del profe");
const A2 = await pagina(alu.j.token, "al" + id);
await A2.goto(B + "/index.html#inicio", { waitUntil: "networkidle" }); await A2.waitForTimeout(1500);
ok(await A2.locator("#rpflot").count() === 0, "el alumno no ve el botón");
/* el admin */
const mios = (await api("reportes", prof.j.token)).j.reportes;
ok(mios.length === 2 && mios.every(r => r.usuario === "rp" + id), "el profe solo ve los suyos");
const A = await pagina(adm.j.token, "admin");
await A.goto(B + "/index.html#inicio", { waitUntil: "networkidle" });
await A.evaluate(() => LYAReportes.admin()); await A.waitForSelector(".rp-adm li");
const txt = await A.textContent(".rp-adm");
ok(/no va/.test(txt) && /modo oscuro/.test(txt) && /#mates/.test(txt) && txt.includes("rp" + id), "el admin ve fallo e idea, con quién y dónde");
ok(!(await A.innerHTML(".rp-adm")).includes("<b>mates"), "el admin lo ve escapado");
const li = A.locator(".rp-adm li", { hasText: "modo oscuro para la pizarra " + id });
await li.locator('[data-rpe="hecho"]').click(); await A.waitForFunction(ID => !document.querySelector(".ctab").textContent.includes("pizarra " + ID), id);
ok(true, "marcar hecho: sale de pendientes");
await A.click('[data-rpf="todos"]'); await A.waitForSelector(".rp-adm li");
await A.locator(".rp-adm li", { hasText: "no va " + id }).locator("[data-rpb]").click();
await A.waitForFunction(ID => !document.querySelector(".ctab").textContent.includes("no va " + ID), id);
const est = (await api("reportes", prof.j.token)).j.reportes;
ok(est.length === 1 && est[0].estado === "hecho", "borrado y el profe ve su idea como hecha");
ok((await api("reportes", prof.j.token, "PATCH", { id: est[0].id, estado: "nuevo" })).code === 403, "un profe no puede cambiar el estado");
/* inglés */
await P.keyboard.press("Escape"); await P.evaluate(() => { LYA.S.learn = "en"; LYA.S.know = "es"; }); await P.click("#rpflot"); await P.waitForSelector("#rpf");
ok(/Report a bug/.test(await P.textContent(".ctab")), "en inglés");
await b.close();
console.log(fallos.length ? "FALLOS: " + fallos.join(" | ") : "FALLOS: ninguno"); console.log(errs.length ? "ERRORES: " + errs.join(" | ") : "ERRORES: ninguno");
process.exit(fallos.length || errs.length ? 1 : 0);
