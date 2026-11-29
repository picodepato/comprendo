// Plano de clase del cuaderno (#profe-cuaderno-plano): datos antiguos {f, c, s} → distribución nueva, elegir la distribución
// (individual, parejas, tríos, grupos de 4/5/6, en U, en círculo), arrastrar mesas (ratón y dedo) y moverlas con el teclado,
// normas del profe (rojo) y recomendaciones (amarillo) de las dificultades (perfil:<alumno>.dif) y de los roles, con su porqué,
// «🪄 Sentar automáticamente» (cumple un conjunto que se puede y avisa de lo que no), varias distribuciones, móvil y 30 alumnos.
// Uso: node qa/prueba-plano.mjs http://localhost:8790 [carpeta-capturas]   (con qa/servidor-prueba.mjs)
import { createRequire } from "module"; const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const B = (process.argv[2] || "http://localhost:8790").replace(/\/index\.html$/, ""), DIR = process.argv[3], id = Date.now().toString(36).slice(-5);
const api = async (p, tok, m = "GET", body) => { const r = await fetch(`${B}/api/${p}`, { method: m, headers: { "Content-Type": "application/json", ...(tok ? { Authorization: "Bearer " + tok } : {}) }, body: body && JSON.stringify(body) }); return { ok: r.ok, code: r.status, j: await r.json().catch(() => ({})) }; };
const fallos = [], ok = (c, m) => { console.log((c ? "✅ " : "❌ ") + m); if (!c) fallos.push(m); };
const espera = ms => new Promise(r => setTimeout(r, ms));

const prof = await api("registro", null, "POST", { usuario: "pprofe" + id, clave: "clave1234", rol: "profe" });
const T = prof.j.token;
const g = await api("admin", T, "POST", { accion: "grupo_crear", nombre: "3.º B " + id, codigo: "pl" + id }), gid = g.j.id;
const N = ["ana", "bea", "carlos", "dani", "eli", "fer"], U = Object.fromEntries(N.map(n => [n, n + id]));
for (const n of N) await api("registro", null, "POST", { usuario: U[n], clave: "clave1234", codigo: g.j.codigo, progreso: { learn: "es", know: "en" } });
/* dani tiene TDAH (en «Mis alumnos»): primera fila, lejos de la puerta y la ventana, junto a un ayudante */
const pf = await api("perfiles", T, "POST", { accion: "perfil", usuario: U.dani, dif: ["tdah"] });
/* datos antiguos del plano: 2 filas × 3 mesas, ana en la 0 y bea en la 4 */
const viejo = await api("admin?t=cuaderno", T, "POST", { g: gid, v: 0, c: { plano: { f: 2, c: 3, s: { [U.ana]: 0, [U.bea]: 4 } } } });
ok(prof.ok && g.ok && pf.ok && viejo.ok, "profe, clase de 6, perfil con TDAH y un plano con el formato antiguo");

const b = await chromium.launch(), errs = [];
const pagina = async (opts = {}) => {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 1000 }, ...opts });
  await ctx.addInitScript(([t, u]) => { localStorage.setItem("lyaCuenta", JSON.stringify({ token: t, usuario: u, rol: "profe" })); }, [T, "pprofe" + id]);
  const p = await ctx.newPage(); p.on("pageerror", e => errs.push(e.message)); p.on("console", m => { if (m.type() === "error") errs.push("consola: " + m.text()); }); p.on("dialog", d => d.accept());
  return p;
};
const p = await pagina();
await p.goto(B + "/index.html#profe-cuaderno-plano", { waitUntil: "networkidle" }); await p.waitForSelector(".cq-plano"); await espera(400);
const est = () => p.evaluate(() => JSON.parse(JSON.stringify(LYACuaderno._plano.estado())));
const act = async () => { const e = await est(); return e.L.find(d => d.id === e.act); };

/* 1. migración */
let e = await est();
ok(e.v === 2 && e.L.length === 1 && e.L[0].n === "Normal" && e.L[0].m.length === 6 && e.L[0].e.some(x => x.t === "pizarra"), "datos antiguos → distribución «Normal» con 6 mesas individuales y la pizarra");
ok(await p.getAttribute(`.cq-sitio[aria-label="${U.ana}"]`, "data-k") === "m1:0" && await p.getAttribute(`.cq-sitio[aria-label="${U.bea}"]`, "data-k") === "m5:0", "cada alumno sigue en su mesa (índice 0 → m1, 4 → m5)");
ok(await p.locator(".cq-el-pizarra").count() === 1 && await p.locator(".cq-el-puerta").count() === 1 && await p.locator(".cq-el-ventana").count() === 2 && await p.locator(".cq-el-mesa").count() === 1, "pizarra, mesa del profe, puerta y 2 ventanas");

/* 2. elegir la distribución */
await p.click('[data-cq="modo"][data-m="diseno"]'); await p.waitForSelector(".cq-plano.diseno");
const esperado = { individual: [6, 6], parejas: [3, 6], trios: [2, 6], g4: [2, 8], g5: [2, 10], g6: [1, 6], u: [6, 6], circulo: [6, 6] };
for (const [tipo, [nm, ns]] of Object.entries(esperado)) {
  await p.selectOption("#cq-pl-tipo", tipo); await p.fill("#cq-pl-n", "6"); await p.click('[data-cq="pl-gen"]'); await espera(80);
  const m = await p.locator(".cq-mesa").count(), s = await p.locator(".cq-sitio").count();
  const dentro = await p.evaluate(() => { const a = document.querySelector("#cq-aula").getBoundingClientRect(); return [...document.querySelectorAll(".cq-mesa")].every(x => { const r = x.getBoundingClientRect(); return r.left >= a.left - 1 && r.right <= a.right + 1 && r.top >= a.top - 1 && r.bottom <= a.bottom + 1; }); });
  const solapa = await p.evaluate(() => { const rs = [...document.querySelectorAll(".cq-mesa")].map(x => x.getBoundingClientRect()); return rs.some((a, i) => rs.some((c, j) => j > i && a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1)); });
  ok(m === nm && s === ns && dentro && !solapa, `distribución ${tipo}: ${m} mesas y ${s} sitios, dentro del aula y sin solaparse`);
  if (DIR) await p.screenshot({ path: `${DIR}/plano-${tipo}.png` });
}
ok((await act()).tipo === "circulo", "se guarda el tipo elegido");
/* individual para lo que sigue: 2 columnas × 3 filas */
await p.selectOption("#cq-pl-tipo", "individual"); await p.fill("#cq-pl-n", "6"); await p.click('[data-cq="pl-gen"]'); await espera(80);

/* 3. arrastrar una mesa con el ratón, con el dedo y con el teclado */
const m6 = p.locator('.cq-mesa[data-arr="m6"]'), x0 = (await act()).m.find(m => m.id === "m6");
const bb = await m6.boundingBox(), aula = await p.locator("#cq-aula").boundingBox();
await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await p.mouse.down(); await p.mouse.move(bb.x + bb.width / 2 + aula.width * .1, bb.y + bb.height / 2 + aula.height * .05, { steps: 6 }); await p.mouse.up(); await espera(100);
let x1 = (await act()).m.find(m => m.id === "m6");
ok(Math.abs(x1.x - x0.x - 10) < 1.5 && Math.abs(x1.y - x0.y - 5) < 1.5, `arrastrar con el ratón mueve la mesa (${x0.x},${x0.y} → ${x1.x},${x1.y}, en %)`);
ok(await p.evaluate(() => document.activeElement?.dataset.arr) === "m6" && await p.locator('.cq-mesa.sel[data-arr="m6"]').count() === 1, "la mesa arrastrada queda elegida y con el foco");
await p.keyboard.press("ArrowLeft"); await p.keyboard.press("ArrowLeft"); await p.keyboard.press("Shift+ArrowUp");
let x2 = (await act()).m.find(m => m.id === "m6");
ok(Math.abs(x2.x - (x1.x - 2)) < .2 && Math.abs(x2.y - (x1.y - 5)) < .2, "las flechas mueven la mesa elegida (Mayús = 5 %)");
await p.keyboard.press("r"); ok((await act()).m.find(m => m.id === "m6").r === 90, "R la gira 90°");
await p.click('[data-cq="pl-girar"]'); ok((await act()).m.find(m => m.id === "m6").r === 0, "«↻ Girar 90°» la vuelve a girar");
/* con el dedo (pointer events de tipo touch) */
const m5 = await p.locator('.cq-mesa[data-arr="m5"]').boundingBox(), y5 = (await act()).m.find(m => m.id === "m5");
await p.evaluate(([x, y, w]) => { const el = document.querySelector('.cq-mesa[data-arr="m5"]'), ev = (t, cx, cy) => el.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 7, pointerType: "touch", clientX: cx, clientY: cy, isPrimary: true }));
  ev("pointerdown", x, y); for (let i = 1; i <= 5; i++) ev("pointermove", x - w * .02 * i, y); ev("pointerup", x - w * .1, y); }, [m5.x + m5.width / 2, m5.y + m5.height / 2, aula.width]);
const y5b = (await act()).m.find(m => m.id === "m5");
ok(Math.abs(y5b.x - (y5.x - 10)) < 1.5 && Math.abs(y5b.y - y5.y) < .5, `arrastrar con el dedo también (${y5.x} → ${y5b.x})`);
/* devolverlas a su sitio */
await p.selectOption("#cq-pl-tipo", "individual"); await p.click('[data-cq="pl-gen"]'); await espera(80);
/* mover la pizarra también se puede (elemento fijo) y añadir una ventana */
await p.click('[data-cq="pl-el"][data-t="ventana"]'); ok((await act()).e.filter(x => x.t === "ventana").length === 3, "➕ Ventana añade otra ventana");
await p.click('[data-cq="pl-quitar"]'); ok((await act()).e.filter(x => x.t === "ventana").length === 2, "🗑️ Quitar la quita");

/* 4. colocar a mano y normas en rojo */
await p.click('[data-cq="modo"][data-m="colocar"]'); await p.waitForSelector(".cq-normas");
await p.click('[data-cq="plano-vaciar"]');
const sienta = async (n, k) => { const ch = p.locator(`[data-cq="suelto"][data-u="${U[n]}"]`); await (await ch.count() ? ch : p.locator(`.cq-sitio[aria-label="${U[n]}"]`)).click(); await p.click(`.cq-sitio[data-k="${k}"]`); };
/* filas: m1 m2 / m3 m4 / m5 m6 (m1-m2 pegadas = juntos) */
await sienta("ana", "m1:0"); await sienta("bea", "m2:0"); await sienta("dani", "m5:0"); await sienta("carlos", "m6:0"); await sienta("eli", "m3:0"); await sienta("fer", "m4:0");
ok((await act()).s[U.ana] === "m1:0" && (await act()).s[U.dani] === "m5:0", "colocar a mano: tocar el nombre y luego el sitio");
const regla = async (t, a, c) => { await p.selectOption('[data-cqf="norma"] [name=t]', t); await p.selectOption('[data-cqf="norma"] [name=a]', U[a]); if (c) await p.selectOption('[data-cqf="norma"] [name=b]', U[c]); await p.click('[data-cqf="norma"] [type=submit]'); };
await regla("no", "ana", "bea");
const sitio = n => p.locator(`.cq-sitio[aria-label="${U[n]}"]`), clase = async (n, c) => (await sitio(n).getAttribute("class")).split(" ").includes(c);
ok(await clase("ana", "rojo") && await clase("bea", "rojo"), "«no sentar a Ana con Bea» estando juntas: las dos en ROJO");
await sitio("ana").hover(); await p.waitForSelector(".cq-tip");
let tip = await p.textContent(".cq-tip");
ok(tip.includes(`no sentar a ${U.ana} con ${U.bea}`) && /Están juntos/.test(tip), "al pasar el ratón sale por qué (la norma que no cumple)");
ok((await p.textContent(".cq-pl-lado")).includes(`no sentar a ${U.ana} con ${U.bea}`), "el panel de al lado la lista");
ok((await p.textContent("#" + await sitio("ana").getAttribute("aria-describedby"))).includes("no sentar"), "el sitio la explica también a los lectores de pantalla (aria-describedby)");
await regla("fila1", "fer"); ok(await clase("fer", "rojo") && (await p.textContent(".cq-pl-lado")).includes(`${U.fer} en la primera fila. Está en la fila 2`), "«Fer en la primera fila» estando en la 2.ª: rojo y «está en la fila 2»");
ok(await p.isHidden('[data-cqf="norma"] [name=b]'), "las normas de fila no piden un segundo alumno");

/* 5. recomendaciones de las dificultades (amarillo) y roles */
ok(await clase("dani", "amarillo") && !(await clase("dani", "rojo")), "Dani (TDAH) en la última fila: AMARILLO");
await sitio("dani").focus(); await p.waitForSelector(".cq-tip"); tip = await p.textContent(".cq-tip");
ok(/TDAH/.test(tip) && /primera fila/.test(tip) && /fila 3/.test(tip) && /ningún alumno con el rol 🤝 Ayudante/.test(tip), "con el foco sale el porqué: TDAH, primera fila, y que no hay ningún ayudante");
await p.click(".cq-roles summary");
const rol = async (n, r) => { await p.click(`.cq-rlist [data-u="${U[n]}"] [data-r="${r}"]`); };
ok((await p.textContent(`.cq-rlist [data-u="${U.dani}"]`)).includes("⚡"), "la lista de roles enseña sus dificultades (⚡ TDAH)");
await rol("eli", "ayudante"); await rol("carlos", "distrae"); await rol("bea", "distrae"); await rol("ana", "ver");
let lado = await p.textContent(".cq-pl-lado");
ok(lado.includes(`${U.dani} (⚡ TDAH): mejor junto a un compañero ayudante. No tiene ninguno al lado.`), "rol 🤝 ayudante: ahora dice que no tiene ninguno al lado");
await rol("carlos", "ayuda"); await sitio("carlos").hover(); tip = await p.textContent(".cq-tip");
ok(/🆘 necesita ayuda/.test(tip), "rol 🆘 necesita ayuda → recomendación de sentarse junto a un ayudante");
await sienta("carlos", "m4:0"); /* fer pasa al m6; carlos al lado de eli (ayudante) y lejos de bea */
lado = await p.textContent(".cq-pl-lado");
ok(!lado.includes(`${U.carlos} (🆘 necesita ayuda)`), "junto a un ayudante, la recomendación se cumple");
await sienta("bea", "m3:0"); /* bea (🦋) en m3: ahora carlos y bea pegados → «no al lado de otro que se distrae» */
lado = await p.textContent(".cq-pl-lado");
ok(lado.includes(`${U.carlos} (🦋 se distrae fácilmente): mejor no al lado de otro que se distrae (${U.bea})`), "rol 🦋: no al lado de otro que se distrae");
ok(await p.locator(".cq-sitio.rojo").count() >= 1 && await p.locator(".cq-sitio.amarillo").count() >= 1, "hay sitios en rojo y en amarillo a la vez");
if (DIR) await p.screenshot({ path: `${DIR}/plano-normas.png`, fullPage: true });
/* tocar un sitio también enseña el porqué (para el móvil) */
await p.mouse.move(0, 0); await sitio("dani").click(); ok(await p.locator(".cq-tip").count() === 1 && /TDAH/.test(await p.textContent(".cq-tip")), "tocar el sitio enseña el porqué");
await sitio("dani").click(); /* lo suelta (se queda donde estaba) */
await p.click(".cq-pl-pr li.r button"); ok(await p.locator(".cq-tip").count() === 1, "tocar un problema de la lista enseña su sitio");

/* 6. sentar automáticamente: un conjunto que se puede cumplir (sin la norma de Fer y sin «necesita ayuda» de Carlos, que solo
   podría cumplirse quitando a Dani de al lado de Eli, la única ayudante) */
await p.click(`.cq-nlist li:nth-child(2) [data-cq="norma-borrar"]`); await rol("carlos", "ayuda");
await regla("junto", "carlos", "ana"); await regla("fila2", "eli");
await p.click('[data-cq="pl-auto"]'); await p.waitForSelector(".cq-auto");
let auto = await p.textContent(".cq-auto"), ms = +await p.getAttribute(".cq-auto", "data-ms");
ok(/He sentado a 6 alumnos/.test(auto) && /Se cumplen todas las normas y recomendaciones/.test(auto), "🪄 sienta a los 6 y cumple todas las normas y recomendaciones");
ok(await p.locator(".cq-sitio.rojo").count() === 0 && await p.locator(".cq-sitio.amarillo").count() === 0 && /Todo se cumple/.test(await p.textContent(".cq-pl-lado")), "después no queda ningún sitio en rojo ni en amarillo");
const S = (await act()).s, fila = await p.evaluate(() => { const P = LYACuaderno._plano.estado(), D = P.L.find(d => d.id === P.act), g = LYACuaderno._plano.geo(D); return Object.fromEntries(g.S.map(s => [s.key, s.fila])); });
ok(fila[S[U.dani]] === 1 && fila[S[U.eli]] <= 2 && fila[S[U.ana]] <= 2 && fila[S[U.carlos]] === fila[S[U.ana]], "Dani en la 1.ª fila, Eli y Ana en las dos primeras, Carlos junto a Ana");
ok(ms < 300, `rápido (${ms} ms)`);
/* uno que no se puede: «Ana junto a Bea» y «no sentar a Ana con Bea» a la vez */
await regla("junto", "ana", "bea");
await p.click('[data-cq="pl-auto"]'); await p.waitForSelector(".cq-auto-r");
auto = await p.textContent(".cq-auto");
ok(/No he podido cumplir esta norma/.test(auto) && (auto.includes(`${U.ana} junto a ${U.bea}`) || auto.includes(`no sentar a ${U.ana} con ${U.bea}`)) && await p.locator(".cq-auto-r li").count() === 1, "con dos normas contrarias avisa de la que no ha podido cumplir (y solo de esa)");
ok(await p.locator(".cq-sitio.rojo").count() === 2, "y esa sale en rojo");
await p.click(`.cq-nlist li:last-child [data-cq="norma-borrar"]`); ok(await p.locator(".cq-sitio.rojo").count() === 0, "quitar la norma la quita del plano");
/* faltas: solo los presentes */
await p.click('[data-cq="modo"][data-m="lista"]'); await sitio("fer").click(); await p.click('[data-cq="modo"][data-m="colocar"]');
await p.click('[data-cq="pl-auto"]'); auto = await p.textContent(".cq-auto");
ok(/He sentado a 5 alumnos/.test(auto) && /1 no está hoy/.test(auto) && !(await act()).s[U.fer], "solo sienta a los presentes (Fer falta hoy)");
if (DIR) await p.screenshot({ path: `${DIR}/plano-auto.png`, fullPage: true });

/* 7. varias distribuciones */
await p.click('[data-cq="modo"][data-m="colocar"]');
const normal = JSON.stringify((await act()).s);
await p.click('[data-cq="pl-nueva"]'); await p.fill('[data-cqf="dist"] [name=n]', "Examen"); await p.selectOption('[data-cqf="dist"] [name=base]', "individual"); await p.click('[data-cqf="dist"] [type=submit]');
await p.click('[data-cq="pl-nueva"]'); await p.fill('[data-cqf="dist"] [name=n]', "Trabajo en grupo"); await p.selectOption('[data-cqf="dist"] [name=base]', "g4"); await p.click('[data-cqf="dist"] [type=submit]');
ok(await p.locator(".cq-dist").count() === 3 && (await p.textContent('.cq-dist[aria-pressed="true"]')) === "Trabajo en grupo" && await p.locator(".cq-mesa").count() === 2 && await p.locator(".cq-sitio").count() === 8, "3 distribuciones: Normal, Examen y Trabajo en grupo (2 grupos de 4)");
await p.click('[data-cq="pl-auto"]'); ok(/He sentado a 5/.test(await p.textContent(".cq-auto")), "en «Trabajo en grupo» se sienta aparte");
await p.click('.cq-dist:has-text("Normal")');
ok(JSON.stringify((await act()).s) === normal && await p.locator(".cq-mesa").count() === 6, "un toque vuelve a «Normal» con sus sitios de antes");
await p.click('.cq-dist:has-text("Examen")'); ok(await p.locator(".cq-mesa").count() === 6 && Object.keys((await act()).s).length === 0, "«Examen» tiene sus mesas y aún nadie sentado");
await p.click('[data-cq="pl-ren"]'); await p.fill('[data-cqf="dist"] [name=n]', "Examen <b>final</b>"); await p.click('[data-cqf="dist"] [type=submit]');
ok((await p.textContent('.cq-dist[aria-pressed="true"]')) === "Examen <b>final</b>", "cambiar el nombre (y se escapa el HTML)");
await p.click('[data-cq="pl-borrar"]'); ok(await p.locator(".cq-dist").count() === 2, "borrar una distribución");
await p.click('.cq-dist:has-text("Normal")');
ok(await p.locator('[data-cq="pantalla"][data-t="cq-aula-caja"]').count() === 1, "botón de pantalla completa para el proyector");
await espera(1500);

/* en el servidor */
const c = (await api("admin?t=cuaderno&g=" + gid, T)).j.cuaderno;
ok(c.plano.v === 2 && c.plano.L.length === 2 && c.plano.normas.length === 3 && c.plano.roles[U.eli].includes("ayudante") && c.plano.L.find(d => d.n === "Trabajo en grupo").m.length === 2 && !("f" in c.plano), "en el servidor: distribuciones, normas y roles (sin el formato antiguo)");

/* 8. móvil */
const pm = await pagina({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
await pm.goto(B + "/index.html#profe-cuaderno-plano", { waitUntil: "networkidle" }); await pm.waitForSelector(".cq-plano"); await espera(400);
for (const md of ["lista", "colocar", "diseno"]) {
  await pm.click(`[data-cq="modo"][data-m="${md}"]`); await espera(150);
  const w = await pm.evaluate(() => [document.documentElement.scrollWidth, document.getElementById("cq-aula").getBoundingClientRect().width]);
  ok(w[0] <= 392 && w[1] <= 362, `móvil (${md}): sin scroll de lado y el aula cabe (${w[0]} px, aula ${Math.round(w[1])} px)`);
  if (DIR) await pm.screenshot({ path: `${DIR}/plano-movil-${md}.png`, fullPage: true });
}
await pm.click('[data-cq="modo"][data-m="colocar"]');
await pm.click('[data-cq="plano-vaciar"]'); await pm.tap(`[data-cq="suelto"][data-u="${U.dani}"]`); await pm.tap('.cq-sitio[data-k="m6:0"]');
await pm.tap(`.cq-sitio[aria-label="${U.dani}"]`); await espera(100);
ok(await pm.locator(".cq-tip").count() === 1 && /TDAH/.test(await pm.textContent(".cq-tip")), "móvil: tocar un sitio en amarillo enseña el porqué");
const tb = await pm.locator(".cq-tip").boundingBox(); ok(tb.x >= 0 && tb.x + tb.width <= 390, "móvil: el porqué cabe en la pantalla");
if (DIR) await pm.screenshot({ path: `${DIR}/plano-movil-tip.png`, fullPage: true });

/* 9. 30 alumnos: sentar automáticamente en menos de 300 ms */
const g2 = await api("admin", T, "POST", { accion: "grupo_crear", nombre: "4.º C " + id, codigo: "pg" + id });
const G30 = Array.from({ length: 30 }, (_, i) => `al${String(i).padStart(2, "0")}${id}`);
for (const u of G30) await api("registro", null, "POST", { usuario: u, clave: "clave1234", codigo: g2.j.codigo, progreso: { learn: "es", know: "en" } });
await api("perfiles", T, "POST", { accion: "perfil", usuario: G30[3], dif: ["dislexia"] }); await api("perfiles", T, "POST", { accion: "perfil", usuario: G30[7], dif: ["tea"] });
const normas30 = [["no", 0, 1], ["no", 2, 3], ["no", 4, 5], ["junto", 6, 7], ["junto", 8, 9], ["fila1", 10], ["fila1", 11], ["fila2", 12], ["no", 13, 14], ["junto", 15, 16]].map(([t, a, bb], i) => ({ id: "n" + i, t, a: G30[a], ...(bb !== undefined ? { b: G30[bb] } : {}) }));
const roles30 = { [G30[20]]: ["ayudante"], [G30[21]]: ["ayudante"], [G30[22]]: ["ayudante"], [G30[23]]: ["ayuda"], [G30[24]]: ["ayuda"], [G30[25]]: ["distrae"], [G30[26]]: ["distrae"], [G30[27]]: ["ver"] };
const D30 = await p.evaluate(() => LYACuaderno._plano.generar("parejas", 30));
await api("admin?t=cuaderno", T, "POST", { g: g2.j.id, v: 0, c: { plano: { v: 2, act: "d1", L: [{ id: "d1", n: "Normal", tipo: "parejas", ...D30, e: [{ id: "e1", t: "pizarra", x: 50, y: 3.4, w: 40, h: 3, r: 0 }, { id: "e3", t: "puerta", x: 98.4, y: 88, w: 12, h: 3, r: 90 }, { id: "e4", t: "ventana", x: 1.6, y: 40, w: 16, h: 3, r: 90 }], s: {} }], normas: normas30, roles: roles30 } } });
await p.evaluate(gg => localStorage.setItem("lyaProfeClase", gg), g2.j.id);
await p.goto(B + "/index.html#profe-cuaderno-plano"); await p.reload({ waitUntil: "networkidle" }); await p.waitForSelector(".cq-plano"); await espera(400);
await p.click('[data-cq="modo"][data-m="colocar"]'); await p.click('[data-cq="pl-auto"]'); await p.waitForSelector(".cq-auto");
ms = +await p.getAttribute(".cq-auto", "data-ms"); auto = await p.textContent(".cq-auto");
ok(/He sentado a 30 alumnos/.test(auto) && !/No he podido cumplir/.test(auto) && await p.locator(".cq-sitio.rojo").count() === 0, "30 alumnos en parejas con 10 normas: todas cumplidas" + (/He sentado a 30/.test(auto) && !/No he podido/.test(auto) ? "" : ": " + auto.replace(/\s+/g, " ").slice(0, 400)));
ok(ms < 300, `30 alumnos en ${ms} ms (< 300)`);
if (DIR) await p.screenshot({ path: `${DIR}/plano-30.png`, fullPage: true });
/* proyector: el aula crece con la pantalla */
await p.setViewportSize({ width: 1920, height: 1080 }); await espera(100);
ok((await p.locator("#cq-aula").boundingBox()).width > 1000, "en una pantalla grande el aula crece");

ok(!errs.length, "sin errores de JavaScript" + (errs.length ? ": " + errs.join(" | ") : ""));
await b.close();
console.log(fallos.length ? `\n${fallos.length} fallos` : "\nTodo bien");
process.exit(fallos.length ? 1 : 0);
