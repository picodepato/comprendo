// Deberes en plazo y fuera de plazo: cuenta la mejor nota hecha ANTES de acabar el día límite; si luego saca más, el profe
// recibe un aviso (cuaderno y portada) y la acepta o no. Panel: «Ver quién» enseña la nota en plazo y «⏰ x fuera de plazo».
// Uso: node qa/prueba-notas-tarde.mjs http://localhost:8790 [carpeta-capturas]   (con qa/servidor-prueba.mjs)
// Para simular «después del plazo» se mueve la fecha de un intento (S.g…hx = [[segundos, nota/10], …]) a pasado mañana.
import { createRequire } from "module"; const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const B = (process.argv[2] || "http://localhost:8790").replace(/\/index\.html$/, ""), DIR = process.argv[3], id = Date.now().toString(36).slice(-5);
const api = async (p, tok, m = "GET", body) => { const r = await fetch(`${B}/api/${p}`, { method: m, headers: { "Content-Type": "application/json", ...(tok ? { Authorization: "Bearer " + tok } : {}) }, body: body && JSON.stringify(body) }); return { ok: r.ok, code: r.status, j: await r.json().catch(() => ({})) }; };
const fallos = [], ok = (c, m) => { console.log((c ? "✅ " : "❌ ") + m); if (!c) fallos.push(m); };
const espera = ms => new Promise(r => setTimeout(r, ms));
const dia = n => { const d = new Date(Date.now() + n * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const ahora = () => Math.floor(Date.now() / 1000), luego = () => ahora() + 2 * 86400;  /* pasado mañana: fuera de plazo */

const prof = await api("registro", null, "POST", { usuario: "tprofe" + id, clave: "clave1234", rol: "profe" });
const g = await api("admin", prof.j.token, "POST", { accion: "grupo_crear", nombre: "3.º B " + id, codigo: "tt" + id }), gid = g.j.id;
const nombres = ["ana", "leo", "eva", "max"], tok = {};
for (const n of nombres) { const r = await api("registro", null, "POST", { usuario: n + id, clave: "clave1234", codigo: g.j.codigo, progreso: { learn: "es", know: "en" } }); tok[n] = r.j.token; }
ok(prof.ok && g.ok && Object.keys(tok).length === 4, "crear profe, clase y 4 alumnos");
const ACT = "p-prueba-tarde", MT = "mates-t2-3-2", hoy = dia(0);
await api("admin", prof.j.token, "POST", { accion: "deber_crear", actividad: ACT, tipo: "quiz", titulo: "Concurso de prueba", grupo: gid, limite: hoy });
await api("admin", prof.j.token, "POST", { accion: "deber_crear", lectura: MT, grupo: gid, limite: hoy });
await espera(30);

const b = await chromium.launch(), errs = [];
const pagina = async (tk, u, rol) => {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 1000 } });
  await ctx.addInitScript(([t, u, rol]) => { if (!sessionStorage.getItem("hecho")) { sessionStorage.setItem("hecho", 1); localStorage.setItem("lyaCuenta", JSON.stringify({ token: t, usuario: u, ...(rol ? { rol } : {}) })); } }, [tk, u, rol]);
  const p = await ctx.newPage(); p.on("pageerror", e => errs.push(e.message)); p.on("console", m => { if (m.type() === "error") errs.push("consola: " + m.text()); }); p.on("dialog", d => d.accept());
  return p;
};

/* 1. Ana hace el concurso en plazo (6 de 10 → 2★ → 6,7) y otra vez (10 de 10 → 10) con el código de la web (actividades.js marcar) */
const A = await pagina(tok.ana, "ana" + id);
await A.goto(B + "/index.html#deberes", { waitUntil: "networkidle" }); await A.waitForFunction(() => window.LYAActividades && window.LYA); await espera(800);
await A.evaluate(id => LYAActividades.marcar(id, 6, 10), ACT); await espera(1100);
await A.evaluate(id => LYAActividades.marcar(id, 10, 10), ACT); await espera(3000);
await A.context().close();
let pr = (await api("progreso", tok.ana)).j.s, hx = pr && pr.g && pr.g.ac && pr.g.ac[ACT] && pr.g.ac[ACT].hx;
ok(Array.isArray(hx) && hx.length === 2 && hx[0][1] === 6.7 && hx[1][1] === 10 && hx[0][0] > 1.7e9, "la web guarda los intentos con su hora: " + JSON.stringify(hx));
hx[1][0] = luego(); await api("progreso", tok.ana, "PUT", { s: pr });  /* el 10 pasa a ser fuera de plazo */

/* 2. mates: Leo 5/10 en plazo y 9/10 fuera; Max solo fuera de plazo (8/10); Eva con datos viejos sin historial (7/10) */
const mt = (h) => ({ learn: "es", know: "en", g: { mt: { "t2-3": { e: [0, 2, 0], n: h.n, ok: 0, h: [null, h, null] } } } });
await api("progreso", tok.leo, "PUT", { s: mt({ n: 2, best: 2, ok: 9, tot: 10, last: Date.now() + 2 * 864e5, mal: ["a → b"], hx: [[ahora(), 5], [luego(), 9]] }) });
await api("progreso", tok.max, "PUT", { s: mt({ n: 1, best: 1, ok: 8, tot: 10, last: Date.now() + 2 * 864e5, mal: [], hx: [[luego(), 8]] }) });
await api("progreso", tok.eva, "PUT", { s: mt({ n: 1, best: 2, ok: 7, tot: 10, last: Date.now(), mal: [] }) });

/* API */
let R = await api("admin", prof.j.token);
const deb = k => (R.j.deberes || []).find(d => (d.actividad || d.lectura) === k), al = (k, n) => (deb(k).alumnos || []).find(a => a.usuario === n + id);
const dAct = deb(ACT).id, dMt = deb(MT).id;
ok(al(ACT, "ana").hecho && al(ACT, "ana").enPlazo === 6.7 && al(ACT, "ana").tarde === 10 && al(ACT, "ana").estrellas === 3, "API: Ana en plazo 6,7 y fuera de plazo 10 (y las estrellas de siempre): " + JSON.stringify(al(ACT, "ana")));
ok(al(MT, "leo").enPlazo === 5 && al(MT, "leo").tarde === 9 && al(MT, "leo").ok === 9, "API: Leo en plazo 5 y fuera de plazo 9: " + JSON.stringify(al(MT, "leo")));
ok(al(MT, "max").hecho && al(MT, "max").enPlazo === null && al(MT, "max").tarde === 8, "API: Max no lo hizo en plazo (null) y fuera de plazo 8");
ok(al(MT, "eva").hecho && !("enPlazo" in al(MT, "eva")) && !("tarde" in al(MT, "eva")), "API: sin historial (datos viejos) no hay enPlazo: como antes");
ok(!al(ACT, "leo").hecho && !("enPlazo" in al(ACT, "leo")), "API: quien no lo ha hecho sigue igual");

/* 3. panel: «Ver quién» con la nota en plazo y «⏰ fuera de plazo» */
const P = await pagina(prof.j.token, "tprofe" + id, "profe");
await P.goto(B + "/index.html#inicio", { waitUntil: "networkidle" }); await P.waitForFunction(() => window.LYA && document.getElementById("cta"));
await P.click("#cta"); await P.click("#ctaadm"); await P.waitForSelector("#admc");
await P.click(".ctatabs [data-tab=deberes]"); await P.waitForSelector("#admc .ctali");
const txt = await P.textContent("#admc .ctali");
ok(/ana\S* ★★★ · 6,7\/10 · ⏰ 10 fuera de plazo/.test(txt), "panel: Ana sale con 6,7 en plazo y «⏰ 10 fuera de plazo»");
ok(/leo\S* ★★ \(9\/10\) · 5\/10 · ⏰ 9 fuera de plazo/.test(txt) && /max\S* ★ \(8\/10\) · no lo hizo en plazo · ⏰ 8 fuera de plazo/.test(txt) && /eva\S* ★★ \(7\/10\) · 7\/10/.test(txt), "panel: Leo 5 (⏰ 9), Max no en plazo (⏰ 8), Eva 7 como siempre");
ok(/media: 6\/10/.test(txt), "panel: la media de mates usa las notas en plazo de quien lo hizo en plazo ((5+7)/2 = 6)");

/* 4. portada del profe: el aviso con enlace al cuaderno */
await P.goto(B + "/index.html#profe", { waitUntil: "networkidle" }); await P.reload({ waitUntil: "networkidle" }); await P.waitForSelector("#pf-tarde .cq-tarde-portada", { timeout: 8000 }).catch(() => {});
ok(/⏰ 3 notas nuevas hechas fuera de plazo/.test(await P.textContent("#pf-tarde")), "portada: «⏰ 3 notas nuevas hechas fuera de plazo»");

/* 5. cuaderno: nota en plazo, marca en la celda y aviso arriba */
await P.click('#pf-tarde a[href="#profe-cuaderno"]'); await P.waitForSelector(".cq-notas"); await espera(300);
const celda = (n, d) => P.locator(`.cq-notas tr[data-u="${n + id}"] .cq-n[data-c="d:${d}"]`), ph = (n, d) => celda(n, d).getAttribute("placeholder");
const marcaT = (n, d) => P.locator(`.cq-notas tr[data-u="${n + id}"] td:has(.cq-n[data-c="d:${d}"]) .cq-tardeb`).count();
ok(await ph("ana", dAct) === "6,7" && await ph("leo", dMt) === "5" && await ph("max", dMt) === "—" && await ph("eva", dMt) === "7", `cuaderno: cuentan las notas en plazo (Ana ${await ph("ana", dAct)}, Leo ${await ph("leo", dMt)}, Max ${await ph("max", dMt)}, Eva ${await ph("eva", dMt)})`);
ok(await marcaT("ana", dAct) === 1 && await marcaT("leo", dMt) === 1 && await marcaT("eva", dMt) === 0, "cuaderno: la celda con nota nueva fuera de plazo lleva ⏰");
const aviso = () => P.textContent("#cq-tarde");
ok(/⏰ 3 notas nuevas hechas fuera de plazo/.test(await aviso()) && /ana\S* · 🏆 Concurso de prueba · en plazo 6,7 → nueva 10/.test(await aviso()) && /leo\S* · .* · en plazo 5 → nueva 9/.test(await aviso()) && /en plazo — → nueva 8/.test(await aviso()), "cuaderno: aviso arriba con alumno · deber · en plazo → nueva");
if (DIR) await P.screenshot({ path: DIR + "/notas-tarde-aviso.png", fullPage: true });
/* aceptar la de Ana */
await P.click(`#cq-tarde li[data-u="ana${id}"] [data-cq="tarde-si"]`); await espera(200);
ok(await ph("ana", dAct) === "10" && await marcaT("ana", dAct) === 0, "aceptar: a Ana le cuenta el 10 y se quita la marca");
ok(/⏰ 2 notas nuevas hechas fuera de plazo/.test(await aviso()), "quedan 2 avisos");
/* no aceptar la de Leo */
await P.click(`#cq-tarde li[data-u="leo${id}"] [data-cq="tarde-no"]`); await espera(200);
ok(await ph("leo", dMt) === "5" && await marcaT("leo", dMt) === 0, "no aceptar: a Leo le sigue contando el 5");
ok(/⏰ 1 nota nueva hecha fuera de plazo/.test(await aviso()), "queda 1 aviso (Max)");
await espera(1600);
ok(/Guardado/.test(await P.textContent("#cq-estado")), "se guarda");
const cu = (await api("admin?t=cuaderno&g=" + gid, prof.j.token)).j.cuaderno;
ok(cu.tarde && cu.tarde[dAct][`ana${id}`].r === "si" && cu.tarde[dAct][`ana${id}`].n === 10 && cu.tarde[dMt][`leo${id}`].r === "no" && cu.tarde[dMt][`leo${id}`].n === 9, "la decisión se guarda en el cuaderno: " + JSON.stringify(cu.tarde));

/* 6. Leo saca aún más fuera de plazo (10): vuelve a avisar; al recargar, lo decidido sigue */
await api("progreso", tok.leo, "PUT", { s: mt({ n: 3, best: 3, ok: 10, tot: 10, last: Date.now() + 2 * 864e5, mal: [], hx: [[ahora(), 5], [luego(), 9], [luego() + 60, 10]] }) });
await P.reload({ waitUntil: "networkidle" }); await P.waitForSelector(".cq-notas"); await espera(300);
ok(await ph("ana", dAct) === "10" && await ph("leo", dMt) === "5", "al recargar: Ana 10 (aceptada), Leo 5");
ok(/⏰ 2 notas nuevas hechas fuera de plazo/.test(await aviso()) && /en plazo 5 → nueva 10 \(antes no aceptaste un 9\)/.test(await aviso()), "si saca otra más alta, vuelve a avisar (y dice lo que se decidió antes)");
await P.click(`#cq-tarde li[data-u="leo${id}"] [data-cq="tarde-si"]`); await espera(200);
ok(await ph("leo", dMt) === "10", "aceptar la nueva de Leo: 10");
/* Max: no lo hizo en plazo; al no aceptar, después del día límite le contaría 0 (y antes «—») */
await P.click(`#cq-tarde li[data-u="max${id}"] [data-cq="tarde-no"]`); await espera(200);
ok(await ph("max", dMt) === "—" && !(await aviso()).trim(), "no aceptar la de Max: sigue sin nota en plazo y ya no hay avisos");
ok(await P.evaluate(() => LYACuaderno._calc.notaDeber({ id: "zz", limite: "2000-01-01", alumnos: [{ usuario: "a", hecho: true, estrellas: 2, enPlazo: null, tarde: 8 }] }, "a")) === 0, "un deber vencido hecho solo fuera de plazo cuenta 0 (si «no hechos a tiempo = 0»)");
await espera(1600);

/* 7. portada: ya no hay aviso */
await P.goto(B + "/index.html#profe"); await P.reload({ waitUntil: "networkidle" }); await espera(1200);
ok(!(await P.textContent("#pf-tarde")).trim(), "portada: sin avisos cuando todo está decidido");

ok(!errs.length, "sin errores de JavaScript" + (errs.length ? ": " + errs.join(" | ") : ""));
await b.close();
console.log(fallos.length ? `\n${fallos.length} fallos` : "\nTodo bien");
process.exit(fallos.length ? 1 : 0);
