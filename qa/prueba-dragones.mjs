// «Dragones contra esqueletos» (#dragones): elegir preguntas, ronda de 3 (dan fuego), colocar los 6 dragones (cuestan fuego),
// el dragón de fuego vence a un esqueleto, «Más fuego», huevo perdido, pantallas de ganar y perder, calculadora y pizarra,
// teclado, inglés, móvil sin scroll horizontal y sin errores en la consola.
// Uso: node qa/prueba-dragones.mjs http://localhost:8805 [carpeta-capturas]   (con qa/servidor-prueba.mjs)
import { createRequire } from "module"; const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const B = (process.argv[2] || "http://localhost:8805").replace(/\/index\.html$/, ""), CAP = process.argv[3];
const fallos = [], ok = (c, m) => { console.log((c ? "✅ " : "❌ ") + m); if (!c) fallos.push(m); };
const espera = ms => new Promise(r => setTimeout(r, ms));
const b = await chromium.launch(), errs = [];
const pagina = async (w = 1280, h = 900) => {
  const ctx = await b.newContext({ viewport: { width: w, height: h } });
  const p = await ctx.newPage(); p.on("pageerror", e => errs.push(e.message)); p.on("console", m => m.type() === "error" && !/Failed to load resource/.test(m.text()) && errs.push(m.text())); return p;
};
const sinScroll = p => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
const G = (p, f, a) => p.evaluate(f, a);
/* contesta la pregunta abierta: bien (true) o mal (false) y pulsa «Seguir» */
const contestar = async (p, bien) => {
  const q = await G(p, () => LYADragones._.pregunta());
  await p.click(`.dr-op[data-dr-op="${bien ? q.k : (q.k + 1) % 4}"]`);
  await p.waitForSelector("[data-dr=seguirq]"); await p.click("[data-dr=seguirq]");
};
/* toca la casilla (fila r, columna c) del tablero */
const tocar = async (p, r, c) => {
  const bb = await p.locator("#drCanvas").boundingBox(), cw = bb.width / 10, ch = bb.height / 5;
  await p.mouse.click(bb.x + (c + 1.5) * cw, bb.y + (r + .5) * ch);
};

const P = await pagina();
/* las tarjetas en Mates y en Practicar */
await P.goto(B + "/index.html#mates", { waitUntil: "networkidle" }); await P.waitForSelector(".mt-cursos");
ok(await P.locator('.dr-tile[href="#dragones"]').count() === 1, "Mates: tarjeta «Dragones contra esqueletos»");
await P.goto(B + "/index.html#practicar", { waitUntil: "networkidle" }); await P.waitForSelector(".ggrid");
ok(await P.locator('.dr-tile[href="#dragones"]').count() === 1, "Practicar (sala de juegos): tarjeta del juego");
await P.click('.dr-tile[href="#dragones"]');
await P.waitForSelector(".dr-start");
ok(true, "#dragones abre la pantalla de elegir");
ok(await P.locator("[data-dr-tema]").count() === 7 && await P.locator("[data-dr-curso]").count() === 4, "7 temas y 4 cursos (1.º–4.º ESO)");
ok(await P.locator("[data-dr-nivel]").count() === 4 && await P.isDisabled('[data-dr-nivel="2"]') && !(await P.isDisabled('[data-dr-nivel="1"]')), "4 niveles: solo el 1 abierto al principio");
await P.click('[data-dr-tema="frac"]'); await P.click('[data-dr-curso="2"]');
ok(await P.getAttribute('[data-dr-tema="frac"]', "aria-pressed") === "true" && await P.getAttribute('[data-dr-curso="2"]', "aria-pressed") === "true", "se elige tema (fracciones) y curso (2.º)");
if (CAP) await P.screenshot({ path: CAP + "/dragones-elegir.png", fullPage: true });

/* ronda de 3 */
await P.click(".dr-start"); await P.waitForSelector(".dr-op");
ok(await G(P, () => LYADragones._.G().tema === "frac" && LYADragones._.G().curso === 2 && LYADragones._.G().fuego === 100), "empieza con 100 🔥 y las preguntas elegidas");
ok(/Pregunta 1 de 3/i.test(await P.textContent(".dr-qh")) && /\//.test(await P.textContent(".dr-qt")), "ronda: «Pregunta 1 de 3» con una fracción");
/* calculadora y pizarra */
await P.click("[data-dr=calc]"); for (const k of ["1", "2", "×", "3", "+", "4", "="]) await P.click(`[data-dr-c="${k}"]`);
ok((await P.textContent("#drCD")).trim() === "40", "calculadora: 12 × 3 + 4 = 40");
ok(await G(P, () => LYADragones._.calcular("2^3-(1/4)*4") === 7 && LYADragones._.calcular("2+") === null), "calculadora: potencias, paréntesis y errores");
await P.click("[data-dr=piz]"); await P.waitForSelector(".dr-pcv");
{ const bb = await P.locator(".dr-pcv").boundingBox(); await P.mouse.move(bb.x + 20, bb.y + 20); await P.mouse.down(); await P.mouse.move(bb.x + 120, bb.y + 60, { steps: 5 }); await P.mouse.up(); }
const pinta = () => G(P, () => { const c = document.querySelector(".dr-pcv"), d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; });
ok(await pinta() > 50, "pizarra: se puede dibujar");
await P.click("[data-dr=pizborrar]"); ok(await pinta() === 0, "pizarra: «Borrar» la deja limpia");
await P.fill(".dr-nota", "3/4 = 6/8"); ok(await P.inputValue(".dr-nota") === "3/4 = 6/8", "pizarra: cuadro de texto");
if (CAP) await P.screenshot({ path: CAP + "/dragones-pregunta.png" });
await contestar(P, true); await contestar(P, false); await contestar(P, true);
await P.waitForSelector("[data-dr=jugar]");
ok(await G(P, () => LYADragones._.G().fuego) === 200 && /200/.test(await P.textContent(".dr-qc")), "ronda: 2 aciertos de 3 → 100 + 2 × 50 = 200 🔥");
await P.click("[data-dr=jugar]"); await P.waitForSelector("#drQ", { state: "hidden" });
ok(await G(P, () => LYADragones._.G().fase) === "juego", "«¡A jugar!» empieza la partida");

/* colocar los 6 dragones (tocando la tienda y el tablero) */
await G(P, () => { LYADragones._.sinOleadas(); LYADragones._.fuego(2000); });
const sitios = { fuego: [0, 0], cristal: [1, 0], solar: [2, 0], hielo: [3, 0], tormenta: [4, 0], volcan: [4, 7] };
for (const [tp, [r, c]] of Object.entries(sitios)) {
  const antes = await G(P, () => LYADragones._.G().fuego), coste = await G(P, t => LYADragones._.DR[t].coste, tp);
  await P.click(`[data-dr-t="${tp}"]`); await tocar(P, r, c);
  const d = await G(P, ([r, c]) => LYADragones._.G().dr.find(d => d.r === r && d.c === c)?.tipo, [r, c]);
  ok(d === tp && await G(P, () => LYADragones._.G().fuego) === antes - coste, `dragón ${tp}: colocado en (${r}, ${c}) y cuesta ${coste} 🔥`);
}
ok(await G(P, () => LYADragones._.colocar("cristal", 0, 0)) === "ocupada", "no se puede poner en una casilla ocupada");
await G(P, () => LYADragones._.fuego(40));
ok(await G(P, () => LYADragones._.colocar("fuego", 0, 5)) === "caro" && await P.isDisabled('[data-dr-t="fuego"]'), "sin fuego suficiente no se puede (y el botón se apaga)");
/* teclado: 2 = cristal, flechas, Enter */
await G(P, () => LYADragones._.fuego(500));
await P.focus("#drCanvas"); await P.keyboard.press("2"); await P.keyboard.press("ArrowRight"); await P.keyboard.press("ArrowRight"); await P.keyboard.press("Enter");
ok(await G(P, () => { const g = LYADragones._.G(); return g.dr.some(d => d.tipo === "cristal" && d.r === g.cur.r && d.c === g.cur.c && d.c > 0); }), "teclado: 2 elige el cristal, flechas y Enter lo ponen");
await P.keyboard.press("p"); ok(await G(P, () => LYADragones._.G().pausa) && /Seguir/.test(await P.textContent("#drPausa")), "P pausa el juego");
await P.click("#drPausa"); ok(!(await G(P, () => LYADragones._.G().pausa)), "«▶ Seguir» lo reanuda");
await P.click("#drVel"); ok(await G(P, () => LYADragones._.G().vel) === 2 && (await P.textContent("#drVel")).trim() === "×2", "velocidad ×2");
ok(await G(P, () => LYADragones._.G().sonido === false), "el sonido empieza apagado");
await G(P, () => LYADragones._.stop());  /* desde aquí, la simulación avanza solo con el gancho de pruebas */

/* el volcán explota y el dragón de fuego vence a un esqueleto */
await G(P, () => LYADragones._.paso(1));
ok(!(await G(P, () => LYADragones._.G().dr.some(d => d.tipo === "volcan"))), "el volcán es de un solo uso (explota y desaparece)");
const f0 = await G(P, () => LYADragones._.G().fuego);
await G(P, () => LYADragones._.esqueleto("normal", 0, 6));
const k0 = await G(P, () => LYADragones._.G().st.kills);
await G(P, () => LYADragones._.paso(12));
ok(await G(P, () => LYADragones._.G().st.kills) === k0 + 1 && !(await G(P, () => LYADragones._.G().sk.some(s => s.r === 0))), "el dragón de fuego vence a un esqueleto de su fila");
ok(await G(P, () => LYADragones._.G().fuego) > f0, "el dragón solar (y el esqueleto vencido) dan fuego");
/* hielo ralentiza y la tormenta salta */
await G(P, () => LYADragones._.esqueleto("escudo", 3, 7)); await G(P, () => LYADragones._.paso(2.5));
ok(await G(P, () => LYADragones._.G().sk.some(s => s.r === 3 && s.lento > 0)), "el dragón de hielo ralentiza");
await G(P, () => { LYADragones._.esqueleto("normal", 4, 5); LYADragones._.esqueleto("normal", 4, 5.8); }); await G(P, () => LYADragones._.paso(2.5));
ok(await G(P, () => LYADragones._.G().sk.filter(s => s.r === 4).every(s => s.hp < s.max)), "el rayo de la tormenta salta entre varios esqueletos");
await G(P, () => LYADragones._.paso(30));

/* «🔥 Más fuego» */
const fm = await G(P, () => LYADragones._.G().fuego);
await P.click("#drMas"); await P.waitForSelector(".dr-op");
ok(/Más fuego/.test(await P.textContent(".dr-qh")) && await G(P, () => LYADragones._.pregunta()?.tipo) === "mas", "«Más fuego» para el juego y hace una pregunta");
await contestar(P, true);
ok(await G(P, () => LYADragones._.G().fuego) === fm + 75, "acierto: +75 🔥");
await P.click("#drMas"); await P.waitForSelector(".dr-op"); await contestar(P, false);
ok(await P.isDisabled("#drMas") && /Espera/.test(await P.textContent("#drMas")) && await G(P, () => LYADragones._.G().cdMas) > 0, "fallo: hay que esperar un poco para pedir más fuego");
await G(P, () => LYADragones._.paso(13)); ok(!(await P.isDisabled("#drMas")), "después de la espera se puede pedir otra vez");

/* huevo perdido y perder */
await G(P, () => LYADragones._.esqueleto("rapido", 2, .1)); await G(P, () => LYADragones._.paso(1));
ok(await G(P, () => { const g = LYADragones._.G(); return g.huevos[2] === 0 && g.perdidos === 1; }) && (await P.textContent("#drHuevos")).split("🥚").length - 1 === 4, "un esqueleto llega al final de la fila: se pierde el huevo");
if (CAP) await P.screenshot({ path: CAP + "/dragones-juego.png" });
await G(P, () => { LYADragones._.esqueleto("normal", 2, .1); LYADragones._.esqueleto("normal", 1, .1); }); await G(P, () => LYADragones._.paso(1));
await P.waitForSelector(".dr-fin");
ok(/Se han llevado los huevos/i.test(await P.textContent("#drFinT")), "3 huevos perdidos: pantalla de perder");
ok(await G(P, () => LYA.S.g.dr.n === 1 && LYA.S.g.dr.hx.length === 1 && LYA.S.g.dr.hx[0][3] === 0 && LYA.S.g.dr.lv === 1), "se guarda la partida (S.g.dr) y no se abre nivel");
if (CAP) await P.screenshot({ path: CAP + "/dragones-perder.png" });

/* ganar de verdad: nivel 1 entero, con muchos dragones */
await P.click("[data-dr=otra]"); await P.waitForSelector(".dr-op");
for (let i = 0; i < 3; i++) await contestar(P, true);
await P.click("[data-dr=jugar]");
await G(P, () => { const _ = LYADragones._; _.stop(); _.fuego(99999); for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) _.colocar("fuego", r, c); for (let r = 0; r < 5; r++) _.colocar("cristal", r, 5); });
let fase = "juego"; for (let i = 0; i < 30 && fase === "juego"; i++) fase = await G(P, () => LYADragones._.paso(10));
await P.waitForSelector(".dr-fin");
ok(fase === "fin" && /Huevos a salvo/i.test(await P.textContent("#drFinT")), "se superan las oleadas (con jefe): pantalla de ganar");
ok(await G(P, () => LYA.S.g.dr.lv === 2 && LYA.S.g.dr.best[1] > 0) && /nivel 2/i.test(await P.textContent(".dr-unl")), "ganar abre el nivel 2 y guarda el récord");
ok(await P.locator("[data-dr=siguiente]").count() === 1, "botón «Siguiente nivel»");
if (CAP) await P.screenshot({ path: CAP + "/dragones-ganar.png" });
await P.click("[data-dr=siguiente]"); await P.waitForSelector(".dr-op");
ok(await G(P, () => LYADragones._.G().nivel === 2 && LYADragones._.G().olas === 3), "el nivel 2 tiene 3 oleadas");
await P.goto(B + "/index.html#mates", { waitUntil: "networkidle" }); await P.waitForSelector(".mt-cursos");
await G(P, () => { LYADragones._.G() && (location.hash = "dragones"); });
await P.waitForSelector("#drCanvas"); ok(await G(P, () => LYADragones._.G().nivel === 2), "al volver a #dragones sigue la partida");

/* inglés */
await G(P, () => { LYA.S.learn = "en"; LYA.S.know = "es"; location.hash = "mates"; }); await espera(300);
await P.click('.dr-tile[href="#dragones"]'); await P.waitForSelector("#drCanvas");
ok(/More fire/.test(await P.textContent("#drMas")) && /Fire/.test(await P.textContent(".dr-tienda")), "en inglés: «More fire» y los dragones en inglés");
await G(P, () => LYADragones._.perder()); await P.waitForSelector(".dr-fin");
ok(/They took the eggs/i.test(await P.textContent("#drFinT")), "en inglés: pantalla de perder");
await P.click("[data-dr=cambiar]"); await P.waitForSelector(".dr-start");
const txt = await P.textContent(".dr");
ok(/Dragons vs Skeletons/.test(txt) && /Fractions/.test(txt) && /Start/.test(txt) && !/Empezar/.test(txt), "en inglés: pantalla de elegir");
await P.click(".dr-start"); await P.waitForSelector(".dr-op");
ok(/Warm-up round/.test(await P.textContent(".dr-qh")) && /Work out|Calculate|simplify/i.test(await P.textContent(".dr-qt")), "en inglés: la pregunta");

/* móvil */
const M = await pagina(390, 800);
await M.goto(B + "/index.html#dragones", { waitUntil: "networkidle" }); await M.waitForSelector(".dr-start");
ok(await sinScroll(M), "móvil: elegir sin scroll horizontal");
if (CAP) await M.screenshot({ path: CAP + "/dragones-movil-elegir.png", fullPage: true });
await M.click(".dr-start"); await M.waitForSelector(".dr-op");
await M.click("[data-dr=calc]"); await M.click("[data-dr=piz]");
ok(await sinScroll(M), "móvil: pregunta con calculadora y pizarra sin scroll horizontal");
for (let i = 0; i < 3; i++) await contestar(M, i > 0);
await M.click("[data-dr=jugar]");
await M.click('[data-dr-t="fuego"]'); await tocar(M, 2, 3);
ok(await G(M, () => LYADragones._.G().dr.some(d => d.r === 2 && d.c === 3)), "móvil: tocar la tienda y el tablero pone un dragón");
ok(await sinScroll(M), "móvil: partida sin scroll horizontal");
if (CAP) await M.screenshot({ path: CAP + "/dragones-movil.png" });
await G(M, () => LYADragones._.ganar()); await M.waitForSelector(".dr-fin");
ok(await sinScroll(M), "móvil: final sin scroll horizontal");
await b.close();
console.log(fallos.length ? "FALLOS: " + fallos.join(" | ") : "FALLOS: ninguno"); console.log(errs.length ? "ERRORES: " + errs.join(" | ") : "ERRORES: ninguno");
process.exit(fallos.length || errs.length ? 1 : 0);
