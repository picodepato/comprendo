// «📚 Crear con lo que hay en la web» (sin IA) y preguntas de escribir en los concursos.
// Crea desde una lectura, desde mates (todo el tema y un apartado solo en Difícil), desde FP Básica, desde un tema de los profes
// (el admin, con datos de profe que llevan HTML: se escapa) y desde gramática; elige preguntas una a una; pasa una a «escribir una
// palabra» y otra a «escribir un número»; guarda; juega solo acertando y fallando (mayúsculas, tildes, espacios, coma/punto);
// y una partida en directo con 2 móviles que escriben la respuesta. También comprueba que el móvil no recibe la solución.
// Uso: node qa/servidor-prueba.mjs <carpeta-web> 8803 &  →  node qa/prueba-concursos-web.mjs http://localhost:8803 [capturas]
import { createRequire } from "module"; const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");
const B = (process.argv[2] || "http://localhost:8803").replace(/\/index\.html$/, ""), DIR = process.argv[3], id = Date.now().toString(36).slice(-5);
const api = async (p, tok, m = "GET", body) => { const r = await fetch(`${B}/api/${p}`, { method: m, headers: { "Content-Type": "application/json", ...(tok ? { Authorization: "Bearer " + tok } : {}) }, body: body && JSON.stringify(body) }); return { ok: r.ok, code: r.status, j: await r.json().catch(() => ({})) }; };
const fallos = [], errs = [], ok = (c, m) => { console.log((c ? "✅ " : "❌ ") + m); if (!c) fallos.push(m); };
const espera = ms => new Promise(r => setTimeout(r, ms));
if (DIR) require("fs").mkdirSync(DIR, { recursive: true });

const b = await chromium.launch();
const vigila = (p, u) => { p.on("pageerror", e => errs.push(u + ": " + e.message)); p.on("console", m => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errs.push(u + " (consola): " + m.text()); }); p.on("dialog", d => d.accept()); };
const entra = async (tok, u, rol, opts = { viewport: { width: 1280, height: 900 } }) => {
  const ctx = await b.newContext(opts);
  if (tok) await ctx.addInitScript(([tok, u, rol]) => { if (!sessionStorage.getItem("hecho")) { sessionStorage.setItem("hecho", 1); localStorage.setItem("lyaCuenta", JSON.stringify({ token: tok, usuario: u, rol })); } }, [tok, u, rol]);
  const p = await ctx.newPage(); vigila(p, u); return p;
};
const shot = async (p, n) => { if (DIR) await p.screenshot({ path: `${DIR}/${n}.png`, fullPage: true }); };

const r = await api("registro", null, "POST", { usuario: `cw${id}`, clave: "clave1234", rol: "profe", progreso: { learn: "es", know: "en", level: "A1" } });
ok(r.ok, "profe creado");
const h = await entra(r.j.token, `cw${id}`, "profe");
await h.goto(B + "/index.html#concursos", { waitUntil: "networkidle" }); await h.waitForSelector(".cc-unir");

/* el constructor: sección, desplegables y opciones */
const listo = () => h.waitForFunction(() => document.querySelector(".cc-web [data-cc=wauto]") && !document.querySelector(".cc-web .msg"), null, { timeout: 8000 });
const sec = async s => { await h.click(`[data-cc=wsec][data-s=${s}]`); await espera(250); await listo(); };
const paso = async (i, v) => { await h.selectOption(`[data-w=p][data-i="${i}"]`, v); await espera(300); await listo(); ok(await h.inputValue(`[data-w=p][data-i="${i}"]`) === v, `desplegable ${i + 1}: ${v}`); };
const difs = async ds => { for (const d of [1, 2, 3]) { const c = h.locator(`[data-w=d][value="${d}"]`); if ((await c.isChecked()) !== ds.includes(d)) { await c.click(); await espera(300); await listo(); } } };
const nuevo = async () => { await h.goto(B + "/index.html#concursos"); await h.waitForSelector(".cc-unir"); await h.click("[data-cc=nuevoweb]"); await listo(); };
const editor = async () => { await h.waitForSelector(".cc-q", { timeout: 8000 }); return h.evaluate(() => [...document.querySelectorAll(".cc-q")].map(f => ({ p: f.querySelector("textarea").value, d: f.querySelector("legend .cc-dif")?.textContent || "", o: [...f.querySelectorAll("[data-e=o]")].map(x => x.value), w: f.querySelector("[data-e=w]").value }))); };

await h.click("[data-cc=nuevoweb]"); await listo();
ok(/concursos-web/.test(await h.evaluate(() => location.hash)), "«📚 Crear con lo que hay en la web» abre el constructor");
const secs = await h.$$eval("[data-cc=wsec]", x => x.map(e => e.dataset.s));
ok(["lecturas", "mates", "fpb", "gram"].every(s => secs.includes(s)) && !secs.includes("temas"), "secciones: lecturas, mates, FP Básica y gramática (sin temas de profes: este profe no tiene) — " + secs.join(", "));

// 1) desde una lectura (idioma → nivel → lectura → comprensión)
await sec("lecturas"); await paso(0, "es"); await paso(1, "A1"); await paso(2, "bear-a1"); await paso(3, "q");
await h.selectOption("[data-w=n]", "10"); await shot(h, "01-web-lectura");
await h.click("[data-cc=wauto]"); let ed = await editor();
const R = await (await fetch(B + "/content/es/lecturas/bear-a1.json")).json();
ok(ed.length === R.q.length && ed.every((q, i) => q.p === R.q[i][0] && q.w === ""), `lectura: las ${R.q.length} preguntas de la lectura, de test`);
ok(/Solo hay 6/.test(await h.textContent(".cc-web, .cc")), "avisa de que solo había 6");
ok(await h.inputValue(".cc-tit") === R.title, "título de la lectura");
// lo de siempre sigue: #concursos-lectura-<id>
await h.goto(B + "/index.html#concursos-lectura-bear-a1"); ed = await editor();
ok(ed.length === R.q.length, "#concursos-lectura-bear-a1 sigue funcionando");

// 2) desde mates: todo el tema, 12 preguntas, las tres dificultades
await nuevo(); await sec("mates"); await paso(0, "1eso"); await paso(1, "t2"); await paso(2, "*"); await difs([1, 2, 3]);
await h.selectOption("[data-w=n]", "12"); await h.selectOption("[data-w=s]", "45");
await h.click("[data-cc=wauto]"); ed = await editor();
ok(ed.length === 12 && ed.every(q => q.o.length >= 2 && q.p), "mates, todo el tema: 12 preguntas con opciones");
ok(new Set(ed.map(q => q.d)).size >= 2, "mates: salen dificultades mezcladas (" + [...new Set(ed.map(q => q.d))].join(", ") + ")");
ok(await h.$$eval("[data-e=s]", x => x.every(e => e.value === "45")), "mates: el tiempo elegido (45 s)");
ok(/Mates · Números enteros/.test(await h.inputValue(".cc-tit")), "mates: título del tema");
await shot(h, "02-editor-mates");
// un apartado (potencias), solo Difícil
await nuevo(); ok(await h.inputValue("[data-w=p][data-i=\"1\"]") === "t2", "recuerda lo último elegido");
await sec("mates"); await paso(0, "1eso"); await paso(1, "t2"); await paso(2, "6"); await difs([3]); await h.selectOption("[data-w=n]", "8");
await h.click("[data-cc=wauto]"); ed = await editor();
ok(ed.length === 8 && ed.every(q => q.d === "Difícil"), "mates, un apartado solo en Difícil: 8 preguntas difíciles");
ok(/Potencias/.test(await h.inputValue(".cc-tit")), "mates: título del apartado");
// sin dificultad marcada avisa
await nuevo(); await sec("mates"); await difs([]); await h.click("[data-cc=wauto]"); await espera(300);
ok(/al menos una dificultad/.test(await h.textContent("#cc-msg")), "sin dificultad marcada avisa");
await difs([1, 2, 3]);
// 4.º PDC (otro banco)
await paso(0, "4pdc"); await paso(1, "p2"); await paso(2, "*"); await h.selectOption("[data-w=n]", "10");
await h.click("[data-cc=wauto]"); ed = await editor(); ok(ed.length === 10, "mates 4.º PDC: 10 preguntas");
// #concursos-mates-<spec> sigue funcionando
await h.goto(B + "/index.html#concursos-mates-t2-12-1-5-4242"); ed = await editor(); ok(ed.length === 5, "#concursos-mates-t2-… sigue funcionando");

// 3) desde FP Básica: módulo → tema → todo el tema
await nuevo(); await sec("fpb");
const mods = await h.$$eval("[data-w=p][data-i=\"0\"] option", x => x.map(o => o.value));
ok(mods.includes("lengua") && mods.includes("sociales"), "FP Básica: módulos Lengua y Sociales");
await paso(0, "sociales"); const temasS = await h.$$eval("[data-w=p][data-i=\"1\"] option", x => x.map(o => o.value)); await paso(1, temasS[0]); await paso(2, "*");
await h.selectOption("[data-w=n]", "10"); await shot(h, "03-web-fpb");
await h.click("[data-cc=wauto]"); ed = await editor();
ok(ed.length === 10 && ed.every(q => q.o.length >= 2 && q.o.every(Boolean)), "FP Básica, todo el tema: 10 preguntas de elegir");
ok(new Set(ed.map(q => q.d)).size >= 2, "FP Básica: con dificultad (" + [...new Set(ed.map(q => q.d))].join(", ") + ")");
// FP Básica, un apartado solo Fácil (2 opciones)
await nuevo(); await sec("fpb"); await paso(0, "lengua"); await paso(1, (await h.$$eval("[data-w=p][data-i=\"1\"] option", x => x.map(o => o.value)))[0]); await paso(2, "1"); await difs([1]); await h.selectOption("[data-w=n]", "5");
await h.click("[data-cc=wauto]"); ed = await editor();
ok(ed.length >= 1 && ed.every(q => q.d === "Fácil"), `FP Básica, un apartado en Fácil: ${ed.length} preguntas fáciles`);

// 4) gramática: idioma → nivel → conjugar
await nuevo(); await sec("gram"); await paso(0, "es"); await paso(1, "A2"); await paso(2, "conj"); await h.selectOption("[data-w=n]", "8");
await h.click("[data-cc=wauto]"); ed = await editor();
ok(ed.length === 8 && ed.every(q => /___/.test(q.p) && q.o.length === 4), "gramática: 8 de conjugar con 4 formas");
await nuevo(); await sec("gram"); await paso(2, "tense"); await h.click("[data-cc=wauto]"); ed = await editor();
ok(ed.length === 8 && ed.every(q => q.o.join() === "Pasado,Presente,Futuro"), "gramática: ¿pasado, presente o futuro?");

// 5) elegir una a una (mates, potencias, con dificultad a la vista)
await nuevo(); await sec("mates"); await paso(0, "1eso"); await paso(1, "t2"); await paso(2, "6"); await difs([1, 2, 3]);
await h.click("[data-cc=welegir]"); await h.waitForSelector(".cc-wl li");
const lista = await h.$$eval(".cc-wl li", x => x.map(li => ({ p: li.querySelector(".cc-wt > b").textContent, d: li.querySelector(".cc-dif")?.textContent || "", ok: li.querySelector(".cc-wo .cc-si")?.textContent.replace("✓", "").trim() })));
ok(lista.length >= 20 && lista.every(x => x.d && x.ok), `elegir: ${lista.length} preguntas con su dificultad y la buena marcada`);
ok(new Set(lista.map(x => x.d)).size === 3, "elegir: de las tres dificultades");
await h.click("[data-cc=wcrearsel]"); await espera(200); ok(/al menos una pregunta/.test(await h.textContent("#cc-msg")), "sin elegir ninguna avisa");
const elegidas = [1, 4, 7];
for (const i of elegidas) await h.locator(".cc-wl li").nth(i).locator("input").check();
ok(/\(3\)/.test(await h.textContent("[data-cc=wcrearsel]")), "el botón cuenta las elegidas (3)");
await shot(h, "04-elegir");
await h.click("[data-cc=wcrearsel]"); ed = await editor();
ok(ed.length === 3 && elegidas.every((i, k) => ed[k].p === lista[i].p), "se crea con las 3 elegidas, en orden");
// añadir más desde el editor
await h.click("[data-cc=wanadir]"); await listo();
ok(/se añadirán/i.test(await h.textContent(".cc-web")), "«Añadir preguntas de la web» avisa de que se añaden");
await sec("lecturas"); await paso(0, "es"); await paso(1, "A1"); await paso(2, "bear-a1"); await paso(3, "g");
await h.click("[data-cc=wauto]"); ed = await editor();
ok(ed.length === 3 + R.grammar.items.length && ed[3].p === R.grammar.items[0][0], "se añaden al final las de gramática de la lectura");
for (let k = ed.length - 1; k >= 3; k--) await h.locator(".cc-q").nth(k).locator("[data-cc=quitarp]").click();
ok((await editor()).length === 3, "y se pueden quitar");

// 6) convertir: la 1.ª a «escribir una palabra» y la 2.ª a «escribir un número»
const q1 = h.locator(".cc-q").nth(0), q2 = () => h.locator(".cc-q").nth(1);
await q1.locator("[data-e=w]").selectOption("palabra"); await espera(150);
ok(await h.locator(".cc-q").nth(0).locator("[data-e=r]").inputValue() === lista[elegidas[0]].ok, "a palabra: la respuesta es la que era la buena (" + lista[elegidas[0]].ok + ")");
ok(await h.locator(".cc-q").nth(0).locator(".cc-revisa").count() === 1, "avisa de revisar el texto");
await h.locator(".cc-q").nth(0).locator("textarea").fill("¿Cuál es la capital de España?");
await h.locator(".cc-q").nth(0).locator("[data-e=r]").fill("Madrid");
await h.locator(".cc-q").nth(0).locator("[data-cc=massol]").click();
await h.locator(".cc-q").nth(0).locator("[data-e=r]").nth(1).fill("Villa de Madrid");
await q2().locator("[data-e=w]").selectOption("numero"); await espera(150);
const num0 = await q2().locator("[data-e=r]").inputValue();
ok(/^[+-]?\d/.test(num0), "a número: sale el número de la respuesta buena (" + lista[elegidas[1]].ok + " → " + num0 + ")");
await q2().locator("textarea").fill("¿Cuánto es 5 : 2?"); await q2().locator("[data-e=r]").fill("abc");
await h.fill(".cc-tit", "Prueba web " + id);
await h.click("[data-cc=guardar]"); await espera(300);
ok(/tiene que ser un número/.test(await h.textContent("#cc-msg")), "un número que no es número avisa");
await q2().locator("[data-e=r]").fill("2,5");
// volver a test y otra vez a número: recupera las opciones
await q2().locator("[data-e=w]").selectOption(""); await espera(150);
ok(await q2().locator("[data-e=o]").count() >= 2, "vuelve a test con sus opciones");
await q2().locator("[data-e=w]").selectOption("numero"); await espera(150); await q2().locator("[data-e=r]").fill("2,5");
await shot(h, "05-convertir");
await h.click("[data-cc=guardar]"); await h.waitForSelector(".cc-ver");
const cid = (await h.evaluate(() => location.hash)).slice(10);
ok(/^[a-f0-9]{12}$/.test(cid), "guardado en la nube: " + cid);
const fichaTxt = await h.textContent(".cc-ver");
ok(/Escribir una palabra/.test(fichaTxt) && /Madrid · Villa de Madrid/.test(fichaTxt) && /Escribir un número/.test(fichaTxt) && /2,5/.test(fichaTxt), "la ficha enseña las de escribir con sus respuestas");
const guardado = (await api("concursos?id=" + cid)).j.concurso;
ok(guardado.preguntas[0].w === "palabra" && guardado.preguntas[0].r.join() === "Madrid,Villa de Madrid" && !guardado.preguntas[0].o && guardado.preguntas[1].w === "numero" && guardado.preguntas[2].o.length >= 2, "en el servidor: {w, r} sin opciones y la 3.ª de test");
const c3 = guardado.preguntas[2].c;
await shot(h, "06-ficha");

// 7) jugar solo
await h.click(`a[href="#concurso-solo-${cid}"]`); await h.waitForSelector(".cc-escribe input");
await h.fill(".cc-escribe input", "  madríd "); await h.click(".cc-escribe .main"); await h.waitForSelector("[data-cc=solosig]");
ok(/Correcto/.test(await h.textContent(".cc-resj")), "solo: «  madríd » vale (mayúsculas, tildes y espacios)");
await h.click("[data-cc=solosig]"); await h.waitForSelector(".cc-escribe input:not([disabled])");
ok(await h.locator(".cc-signo").count() === 1, "solo: en los números sale el botón ±");
await h.fill(".cc-escribe input", "2.6"); await h.keyboard.press("Enter"); await h.waitForSelector("[data-cc=solosig]");
const res2 = await h.textContent(".cc-resj");
ok(/Incorrecto/.test(res2) && /La respuesta era: 2,5/.test(res2), "solo: 2.6 está mal y dice la buena");
await shot(h, "07-solo-mal");
await h.click("[data-cc=solosig]"); await h.waitForSelector("[data-cc=solor]");
await h.click(`[data-cc=solor][data-j="${c3}"]`); await h.waitForSelector("[data-cc=solosig]"); await h.click("[data-cc=solosig]"); await h.waitForSelector(".cc-fin");
ok(/2 de 3/.test(await h.textContent(".cc-fin")), "solo: 2 de 3");
await h.click("[data-cc=solootra]"); await h.waitForSelector(".cc-escribe input");
await h.fill(".cc-escribe input", "Villa de Madrid"); await h.click(".cc-escribe .main"); await h.waitForSelector("[data-cc=solosig]");
ok(/Correcto/.test(await h.textContent(".cc-resj")), "solo: la otra respuesta que vale también vale");
await h.click("[data-cc=solosig]"); await h.waitForSelector(".cc-escribe input:not([disabled])");
await h.fill(".cc-escribe input", "2.5"); await h.click(".cc-escribe .main"); await h.waitForSelector("[data-cc=solosig]");
ok(/Correcto/.test(await h.textContent(".cc-resj")), "solo: 2.5 vale por 2,5 (punto o coma)");

// 8) en directo con 2 móviles
await h.goto(B + `/index.html#concurso-${cid}`); await h.waitForSelector("[data-cc=directo]");
await h.click("[data-cc=directo]"); await h.waitForSelector(".cc-codigo");
const cod = (await h.textContent(".cc-codigo")).replace(/\D/g, "");
const tels = [];
for (const n of ["Nora", "Iker"]) { const p = await entra(null, n, "", { ...devices["iPhone 13"] }); await p.goto(B + `/index.html#jugar-${cod}`); await p.waitForSelector("#cc-entrar"); await p.fill("[name=nombre]", n); await p.click("#cc-entrar button"); await p.waitForSelector(".cc-jbox"); tels.push(p); }
await h.waitForFunction(() => document.querySelectorAll(".cc-chip").length === 2, null, { timeout: 8000 });
await h.click("[data-cc=pasar]");
await h.waitForSelector(".cc-hesc", { timeout: 9000 });
ok(/Escribid la respuesta/.test(await h.textContent(".cc-hesc")), "pantalla grande: «escribid la respuesta en el móvil»");
const pub = JSON.stringify((await api("concursos?sala=" + cod)).j);
ok(/"w":"palabra"/.test(pub) && !/Madrid/i.test(pub.replace(/capital de España/, "")), "el estado público no lleva la solución");
for (const p of tels) await p.waitForSelector(".cc-escribe input", { timeout: 8000 });
await shot(tels[0], "08-movil-escribe");
await tels[0].fill(".cc-escribe input", "MADRID"); await tels[0].click(".cc-escribe .main");
await tels[0].waitForSelector(".cc-mini"); ok(/MADRID/.test(await tels[0].textContent(".cc-mini")), "el móvil enseña lo enviado");
await espera(300); await tels[1].fill(".cc-escribe input", "Barcelona"); await tels[1].keyboard.press("Enter");
await h.waitForSelector(".cc-barras", { timeout: 8000 });
const hres = await h.textContent(".cc-h");
ok(/✓ Madrid/.test(hres) && /1 bien · ✗ 1 mal/.test(hres), "pantalla grande: solución y 1 bien, 1 mal");
await shot(h, "09-grande-resultado");
await tels[0].waitForSelector(".cc-jbox.si", { timeout: 5000 }); await tels[1].waitForSelector(".cc-jbox.no", { timeout: 5000 });
ok(/Madrid/.test(await tels[1].textContent(".cc-jbox")), "el móvil que falla ve la buena");
ok(true, "Nora acierta y Iker falla");
await shot(tels[1], "10-movil-mal");
await h.click("[data-cc=verrank]"); await h.waitForSelector(".cc-rank");
ok(/Nora/.test(await h.textContent(".cc-rank li:first-child")), "ranking: Nora primera");
await h.click("[data-cc=pasar]");
// pregunta 2 (número): Nora pone 2.5 con punto; Iker pone −2,5 con el botón ±
for (const p of tels) await p.waitForSelector(".cc-escribe input", { timeout: 9000 });
await tels[0].fill(".cc-escribe input", "2.5"); await tels[0].click(".cc-escribe .main");
await tels[1].fill(".cc-escribe input", "2,5"); await tels[1].click(".cc-signo");
ok(await tels[1].inputValue(".cc-escribe input") === "-2,5", "± cambia el signo");
await tels[1].click(".cc-escribe .main");
await h.waitForSelector(".cc-barras", { timeout: 8000 });
ok(/2 bien|1 bien · ✗ 1 mal/.test(await h.textContent(".cc-h")) && /1 bien · ✗ 1 mal/.test(await h.textContent(".cc-h")), "número: 2.5 vale y −2,5 no");
await tels[0].waitForSelector(".cc-jbox.si", { timeout: 5000 }); await tels[1].waitForSelector(".cc-jbox.no", { timeout: 5000 });
await h.click("[data-cc=verrank]"); await h.waitForSelector(".cc-rank"); await h.click("[data-cc=pasar]");
// pregunta 3 (test)
for (const p of tels) await p.waitForSelector("[data-cc=resp]", { timeout: 9000 });
await tels[0].click(`[data-cc=resp][data-j="${c3}"]`); await tels[1].click(`[data-cc=resp][data-j="${c3}"]`);
await h.waitForSelector(".cc-barras", { timeout: 8000 }); await h.click("[data-cc=verrank]"); await h.waitForSelector(".cc-rank"); await h.click("[data-cc=pasar]");
await h.waitForSelector(".cc-podio", { timeout: 8000 });
await tels[0].waitForSelector(".cc-jbox.fin", { timeout: 5000 });
ok(/puesto 1 de 2/.test(await tels[0].textContent(".cc-jbox")), "fin: Nora gana");
for (const p of [tels[0], h]) ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "sin desbordar a lo ancho");
await h.click("[data-cc=cerrarp]"); await espera(400);

// 9) la API: respuestas escritas
const S = await api("concursos", null, "POST", { accion: "abrir", concurso: { titulo: "API", preguntas: [{ p: "¿Capital?", w: "palabra", r: ["Madrid"], s: 10 }] } });
ok(!!S.j.codigo, "abrir una sala con una pregunta de escribir sin guardar");
ok((await api("concursos", null, "POST", { accion: "guardar", concurso: { titulo: "x", preguntas: [{ p: "a", w: "numero", r: ["dos"] }] } })).code === 401, "guardar sin cuenta → 401");
ok((await api("concursos", r.j.token, "POST", { accion: "guardar", concurso: { titulo: "x", preguntas: [{ p: "a", w: "numero", r: ["dos"] }] } })).code === 400, "número que no es número → 400");
ok((await api("concursos", r.j.token, "POST", { accion: "guardar", concurso: { tipo: "video", v: "dQw4w9WgXcQ", titulo: "x", preguntas: [{ p: "a", w: "palabra", r: ["b"], t: 3 }] } })).code === 400, "los vídeos no llevan preguntas de escribir");
const ja = await api("concursos", null, "POST", { accion: "entrar", codigo: S.j.codigo, nombre: "Ana" });
await api("concursos", null, "POST", { accion: "pasar", codigo: S.j.codigo, clave: S.j.clave }); await espera(3100);
ok((await api("concursos", null, "POST", { accion: "responder", codigo: S.j.codigo, pid: ja.j.pid, i: 0, o: 0 })).code === 400, "en una de escribir no vale contestar con una opción");
ok((await api("concursos", null, "POST", { accion: "responder", codigo: S.j.codigo, pid: ja.j.pid, i: 0, t: " madrid. " })).j.ok, "contesta escribiendo");
const fin = await api("concursos", null, "POST", { accion: "pasar", codigo: S.j.codigo, clave: S.j.clave });
ok(fin.j.solucion === "Madrid" && fin.j.cuantos.join() === "1,0" && fin.j.ranking[0].ok === true && fin.j.ranking[0].pts >= 500, "el servidor corrige: «madrid.» vale");
await api("concursos", null, "POST", { accion: "cerrarsala", codigo: S.j.codigo, clave: S.j.clave });

// 10) temas de los profes (el admin ve el de ejemplo x1) y datos con HTML que se escapan
const adm = await api("entrar", null, "POST", { usuario: "admin", clave: process.env.ADMIN_CLAVE || "admin" });
if (adm.ok) {
  const a = await entra(adm.j.token, "admin", "admin");
  await a.goto(B + "/index.html#concursos", { waitUntil: "networkidle" }); await a.waitForSelector(".cc-unir");
  await a.evaluate(() => window.LYATemasProfe.registrar({ id: "z9", profe: "admin", curso: "1.º ESO", asignatura: "Pruebas", tema: { id: "z9", n: 1, titulo: "Tema <b>raro</b>", ic: "🧪", color: "#123456", intro: "x", aps: [{ n: 1, titulo: "Uno <img src=x onerror=alert(1)>" }] },
    banco: { manual: { 1: [1, 2, 3].map(d => ({ d, g: "a", e: `¿Hola <img src=x onerror="window.__malo=1"> ${d}?`, o: ["<script>window.__malo=1</script>Sí", "No"], p: ["", ""], pi: [], r: [] })) } } }));
  await a.click("[data-cc=nuevoweb]"); await a.waitForSelector("[data-cc=wsec][data-s=temas]", { timeout: 8000 });
  await a.click("[data-cc=wsec][data-s=temas]"); await espera(400);
  const tps = await a.$$eval("[data-w=p][data-i=\"0\"] option", x => x.map(o => o.value));
  ok(tps.includes("x1"), "admin: «Temas de los profes» con el tema de ejemplo x1");
  await a.selectOption("[data-w=p][data-i=\"0\"]", "x1"); await espera(400); await a.selectOption("[data-w=p][data-i=\"1\"]", "*"); await espera(400);
  await a.selectOption("[data-w=n]", "8"); await a.click("[data-cc=wauto]"); await a.waitForSelector(".cc-q");
  ok(await a.locator(".cc-q").count() === 8, "tema de profe x1, todo el tema: 8 preguntas");
  await a.goto(B + "/index.html#concursos-web"); await a.waitForSelector("[data-cc=wsec][data-s=temas]"); await a.click("[data-cc=wsec][data-s=temas]"); await espera(400);
  await a.selectOption("[data-w=p][data-i=\"0\"]", "z9"); await espera(400); await a.selectOption("[data-w=p][data-i=\"1\"]", "1"); await espera(400);
  await a.click("[data-cc=welegir]"); await a.waitForSelector(".cc-wl li");
  ok(await a.locator(".cc-web img, .cc-web script, .cc-wl b img").count() === 0 && !(await a.evaluate(() => window.__malo)), "datos de un tema de profe con HTML: no se pinta nada (se escapa)");
  await a.click("[data-cc=wtodas]"); await a.click("[data-cc=wcrearsel]"); await a.waitForSelector(".cc-q");
  ok(await a.locator("#app img").count() === 0 && !(await a.evaluate(() => window.__malo)), "y en el editor tampoco");
  await shot(a, "11-temas-profe");
  await a.context().close();
} else ok(false, "entrar como admin");

// 11) en inglés y en catalán (profe): el constructor sale en su idioma
for (const [ui, txt, mal] of [["en", "Create from what's on the website", "Crear con lo"], ["ca", "Crear amb el que hi ha al web", "Crear con lo"]]) {
  const u = await api("registro", null, "POST", { usuario: `cw${ui}${id}`, clave: "clave1234", rol: "profe", progreso: { learn: ui, know: "es", level: "A1" } });
  const p = await entra(u.j.token, `cw${ui}${id}`, "profe");
  await p.goto(B + "/index.html#concursos-web", { waitUntil: "networkidle" }); await p.waitForSelector("[data-cc=wauto]", { timeout: 8000 }); await espera(400);
  const t2 = await p.evaluate(() => document.body.innerText);
  ok(t2.includes(txt) && !t2.includes(mal) && !t2.includes("Sacar las preguntas"), `${ui}: el constructor en ${ui}`);
  await p.click("[data-cc=wsec][data-s=mates]"); await espera(400); await p.click("[data-cc=wauto]"); await p.waitForSelector(".cc-q");
  await p.locator(".cc-q").nth(0).locator("[data-e=w]").selectOption("numero"); await espera(150);
  const t3 = await p.evaluate(() => document.body.innerText);
  ok(!/Escribir un número|Respuesta correcta|Añadir preguntas/.test(t3), `${ui}: editor de escribir sin castellano`);
  await p.context().close();
}

ok(errs.length === 0, "sin errores en la consola " + errs.slice(0, 5).join(" | "));
await b.close();
console.log(fallos.length ? `${fallos.length} fallos` : "todo bien"); process.exit(fallos.length ? 1 : 0);
