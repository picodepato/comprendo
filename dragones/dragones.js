/* COMPRENDO · «Dragones contra esqueletos»: juego de defensa por filas para practicar mates (diseño propio).
   Ruta: #dragones. Tablero de 5 filas × 9 casillas: los esqueletos vienen por la derecha y en la izquierda de cada fila hay un huevo 🥚.
   Si un esqueleto llega al final de la fila se lleva un huevo; con 3 huevos perdidos se acaba la partida.
   6 dragones (fuego, cristal, solar, hielo, tormenta y volcán) que se pagan con fuego 🔥. 5 esqueletos (normal, escudo, rápido, arquero y jefe).
   Antes de jugar: tema de las preguntas (dragones/preguntas.js), curso (1.º–4.º ESO) y nivel (se desbloquean en orden).
   Ronda de 3 preguntas al empezar (cada acierto da fuego) y «🔥 Más fuego» durante la partida (una pregunta; si fallas, hay que esperar un poco).
   Calculadora y pizarrita (dibujo + cuadro de texto) en cada pregunta. Pausa, velocidad ×1/×2, sonido (apagado al empezar), teclado y táctil.
   Simulación con paso fijo (DT), separada del dibujo (requestAnimationFrame). Para las pruebas: window.LYADragones._ (qa/prueba-dragones.mjs).
   Progreso en S.g.dr = {lv: nivel desbloqueado, best: {nivel: puntos}, n: partidas, ok, tot, hx: [[segundos, puntos, nivel, ganada]…]}.
   XP: evento lya:xp (src "dragones") por cada acierto. */
(() => {
const L = () => window.LYA, st = () => { try { return L().get(); } catch (e) { return {}; } };
const PQ = () => window.LYADragonesPreg;
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
const COLS = 9, FILAS = 5, DT = 1 / 30, PREP = 12, DESCANSO = 8, PERDER = 3;
const FUEGO0 = 100, F_RONDA = 50, F_MAS = 75, CD_MAL = 12;

const TR = {
  es: {tab: "Dragones", title: "Dragones contra esqueletos", sub: "Protege los huevos de dragón: coloca dragones con fuego 🔥 y consigue más fuego resolviendo mates.",
    tile_p: "Defiende los huevos con 6 dragones y gana fuego con preguntas de mates.", play: "Jugar",
    s_tema: "¿Sobre qué quieres las preguntas?", s_curso: "Curso", s_nivel: "Nivel", start: "🐲 Empezar", locked: "Gana el nivel anterior para abrirlo.", best: "Récord: {n}",
    t_ops: "Operaciones con enteros", t_frac: "Fracciones", t_pct: "Porcentajes", t_pot: "Potencias y raíces", t_ecu: "Ecuaciones", t_geo: "Geometría", t_mix: "De todo un poco",
    c1: "1.º ESO", c2: "2.º ESO", c3: "3.º ESO", c4: "4.º ESO",
    l1: "El prado", l2: "El bosque", l3: "Las cuevas", l4: "El volcán", lvn: "Nivel {n}", waves: "{n} oleadas",
    how: "Cómo se juega", how1: "Elige un dragón abajo y toca una casilla del tablero para ponerlo. Cada dragón cuesta fuego 🔥.",
    how2: "Los esqueletos vienen por la derecha. Si llegan a la izquierda, se llevan un huevo 🥚. Si pierdes 3 huevos, se acaba.",
    how3: "¿Te falta fuego? Pulsa «🔥 Más fuego» y contesta una pregunta.",
    keys: "Teclado: 1–6 eligen dragón · flechas mueven · Enter pone · P pausa · F más fuego · V velocidad",
    ronda: "Ronda de calentamiento", ronda_p: "3 preguntas: cada acierto te da +{n} 🔥 para empezar.", qn: "Pregunta {n} de {t}", mas_t: "🔥 Más fuego", mas_p: "Acierta y ganas +{n} 🔥.",
    calc: "🧮 Calculadora", piz: "✏️ Pizarra", borrar: "Borrar", nota_ph: "Escribe aquí tus cuentas…",
    bien: "¡Bien! +{n} 🔥", mal: "Era: {a}", mal_cd: "Era: {a}. Podrás pedir fuego otra vez dentro de {n} s.", seguir: "Seguir",
    ronda_fin: "Empiezas con {n} 🔥 ({a} de 3 aciertos).", jugar: "¡A jugar!",
    fuego: "Fuego", huevos: "Huevos", ola: "Oleada {n} de {t}", prep: "Prepárate: llegan en {n} s", next: "Siguiente oleada en {n} s", jefe: "¡Llega el jefe!",
    pausa: "⏸ Pausa", seguir_j: "▶ Seguir", vel: "Velocidad", son_on: "🔊 Sonido", son_off: "🔇 Sonido", espera: "🔥 Espera {n} s", pausado: "En pausa",
    elige: "Elige un dragón y toca una casilla.", caro: "No tienes fuego suficiente.", ocupada: "Esa casilla ya está ocupada.", puesto: "¡Dragón colocado!",
    huevo_p: "¡Un esqueleto se ha llevado un huevo!", tablero: "Tablero: 5 filas y 9 casillas. Los esqueletos vienen por la derecha.",
    d_fuego: "Fuego", d_cristal: "Cristal", d_solar: "Solar", d_hielo: "Hielo", d_tormenta: "Tormenta", d_volcan: "Volcán",
    dd_fuego: "Escupe bolas de fuego por su fila.", dd_cristal: "Un muro muy duro que frena a los esqueletos.", dd_solar: "No ataca: da fuego cada cierto tiempo.",
    dd_hielo: "Dispara hielo que ralentiza.", dd_tormenta: "Un rayo que salta entre varios esqueletos.", dd_volcan: "Explota una vez y quema todo lo que hay cerca.",
    k_normal: "Esqueleto", k_escudo: "Con escudo", k_rapido: "Rápido", k_arquero: "Arquero", k_jefe: "Jefe",
    win: "¡Huevos a salvo!", win_p: "Has superado «{l}».", lose: "¡Oh, no! Se han llevado los huevos", lose_p: "Prueba otra vez: pon más dragones de fuego y pide más fuego.",
    pts: "Puntos: {n}", record: "¡Nuevo récord!", rec: "Tu récord en este nivel: {n}", aciertos: "Aciertos: {a} de {t}", kills: "Esqueletos vencidos: {n}", eggs_left: "Huevos salvados: {n}",
    unlocked: "🔓 Has abierto el nivel {n}", again: "Jugar otra vez", sig: "Siguiente nivel →", cambiar: "Cambiar las preguntas", salir: "← Salir"},
  en: {tab: "Dragons", title: "Dragons vs Skeletons", sub: "Protect the dragon eggs: place dragons with fire 🔥 and earn more fire by solving maths.",
    tile_p: "Defend the eggs with 6 dragons and earn fire with maths questions.", play: "Play",
    s_tema: "What should the questions be about?", s_curso: "Year", s_nivel: "Level", start: "🐲 Start", locked: "Win the previous level to open it.", best: "Best: {n}",
    t_ops: "Integer operations", t_frac: "Fractions", t_pct: "Percentages", t_pot: "Powers and roots", t_ecu: "Equations", t_geo: "Geometry", t_mix: "A bit of everything",
    c1: "1st ESO", c2: "2nd ESO", c3: "3rd ESO", c4: "4th ESO",
    l1: "The meadow", l2: "The forest", l3: "The caves", l4: "The volcano", lvn: "Level {n}", waves: "{n} waves",
    how: "How to play", how1: "Pick a dragon below and tap a square on the board to place it. Each dragon costs fire 🔥.",
    how2: "Skeletons come from the right. If they reach the left, they take an egg 🥚. Lose 3 eggs and the game is over.",
    how3: "Need fire? Press «🔥 More fire» and answer a question.",
    keys: "Keyboard: 1–6 pick a dragon · arrows move · Enter places · P pause · F more fire · V speed",
    ronda: "Warm-up round", ronda_p: "3 questions: each right answer gives you +{n} 🔥 to start.", qn: "Question {n} of {t}", mas_t: "🔥 More fire", mas_p: "Get it right and win +{n} 🔥.",
    calc: "🧮 Calculator", piz: "✏️ Whiteboard", borrar: "Clear", nota_ph: "Write your working here…",
    bien: "Well done! +{n} 🔥", mal: "It was: {a}", mal_cd: "It was: {a}. You can ask for fire again in {n} s.", seguir: "Continue",
    ronda_fin: "You start with {n} 🔥 ({a} of 3 right).", jugar: "Let's play!",
    fuego: "Fire", huevos: "Eggs", ola: "Wave {n} of {t}", prep: "Get ready: they arrive in {n} s", next: "Next wave in {n} s", jefe: "The boss is coming!",
    pausa: "⏸ Pause", seguir_j: "▶ Resume", vel: "Speed", son_on: "🔊 Sound", son_off: "🔇 Sound", espera: "🔥 Wait {n} s", pausado: "Paused",
    elige: "Pick a dragon and tap a square.", caro: "You don't have enough fire.", ocupada: "That square is already taken.", puesto: "Dragon placed!",
    huevo_p: "A skeleton has taken an egg!", tablero: "Board: 5 lanes and 9 squares. Skeletons come from the right.",
    d_fuego: "Fire", d_cristal: "Crystal", d_solar: "Sun", d_hielo: "Ice", d_tormenta: "Storm", d_volcan: "Volcano",
    dd_fuego: "Shoots fireballs along its lane.", dd_cristal: "A very tough wall that holds skeletons back.", dd_solar: "Doesn't attack: makes fire every few seconds.",
    dd_hielo: "Shoots ice that slows skeletons down.", dd_tormenta: "Lightning that jumps between several skeletons.", dd_volcan: "Explodes once and burns everything nearby.",
    k_normal: "Skeleton", k_escudo: "Shielded", k_rapido: "Fast", k_arquero: "Archer", k_jefe: "Boss",
    win: "The eggs are safe!", win_p: "You have beaten «{l}».", lose: "Oh no! They took the eggs", lose_p: "Try again: place more fire dragons and ask for more fire.",
    pts: "Points: {n}", record: "New record!", rec: "Your best on this level: {n}", aciertos: "Right answers: {a} of {t}", kills: "Skeletons defeated: {n}", eggs_left: "Eggs saved: {n}",
    unlocked: "🔓 You have opened level {n}", again: "Play again", sig: "Next level →", cambiar: "Change the questions", salir: "← Exit"},
  ca: {tab: "Dracs", title: "Dracs contra esquelets", sub: "Protegeix els ous de drac: col·loca dracs amb foc 🔥 i aconsegueix més foc resolent mates.",
    tile_p: "Defensa els ous amb 6 dracs i guanya foc amb preguntes de mates.", play: "Jugar",
    s_tema: "Sobre què vols les preguntes?", s_curso: "Curs", s_nivel: "Nivell", start: "🐲 Començar", locked: "Guanya el nivell anterior per obrir-lo.", best: "Rècord: {n}",
    t_ops: "Operacions amb enters", t_frac: "Fraccions", t_pct: "Percentatges", t_pot: "Potències i arrels", t_ecu: "Equacions", t_geo: "Geometria", t_mix: "Una mica de tot",
    c1: "1r ESO", c2: "2n ESO", c3: "3r ESO", c4: "4t ESO",
    l1: "El prat", l2: "El bosc", l3: "Les coves", l4: "El volcà", lvn: "Nivell {n}", waves: "{n} onades",
    how: "Com es juga", how1: "Tria un drac a baix i toca una casella del tauler per posar-lo. Cada drac costa foc 🔥.",
    how2: "Els esquelets vénen per la dreta. Si arriben a l’esquerra, s’enduen un ou 🥚. Si perds 3 ous, s’acaba.",
    how3: "Et falta foc? Prem «🔥 Més foc» i contesta una pregunta.",
    keys: "Teclat: 1–6 trien drac · fletxes mouen · Enter posa · P pausa · F més foc · V velocitat",
    ronda: "Ronda d’escalfament", ronda_p: "3 preguntes: cada encert et dona +{n} 🔥 per començar.", qn: "Pregunta {n} de {t}", mas_t: "🔥 Més foc", mas_p: "Encerta-la i guanyes +{n} 🔥.",
    calc: "🧮 Calculadora", piz: "✏️ Pissarra", borrar: "Esborrar", nota_ph: "Escriu ací els teus comptes…",
    bien: "Molt bé! +{n} 🔥", mal: "Era: {a}", mal_cd: "Era: {a}. Podràs demanar foc una altra vegada d’ací a {n} s.", seguir: "Continuar",
    ronda_fin: "Comences amb {n} 🔥 ({a} de 3 encerts).", jugar: "A jugar!",
    fuego: "Foc", huevos: "Ous", ola: "Onada {n} de {t}", prep: "Prepara’t: arriben d’ací a {n} s", next: "Següent onada d’ací a {n} s", jefe: "Arriba el cap!",
    pausa: "⏸ Pausa", seguir_j: "▶ Continuar", vel: "Velocitat", son_on: "🔊 So", son_off: "🔇 So", espera: "🔥 Espera {n} s", pausado: "En pausa",
    elige: "Tria un drac i toca una casella.", caro: "No tens prou foc.", ocupada: "Aquesta casella ja està ocupada.", puesto: "Drac col·locat!",
    huevo_p: "Un esquelet s’ha endut un ou!", tablero: "Tauler: 5 files i 9 caselles. Els esquelets vénen per la dreta.",
    d_fuego: "Foc", d_cristal: "Cristall", d_solar: "Solar", d_hielo: "Gel", d_tormenta: "Tempesta", d_volcan: "Volcà",
    dd_fuego: "Escup boles de foc per la seua fila.", dd_cristal: "Un mur molt dur que frena els esquelets.", dd_solar: "No ataca: dona foc cada cert temps.",
    dd_hielo: "Dispara gel que alenteix.", dd_tormenta: "Un llamp que salta entre diversos esquelets.", dd_volcan: "Explota una vegada i crema tot el que hi ha a prop.",
    k_normal: "Esquelet", k_escudo: "Amb escut", k_rapido: "Ràpid", k_arquero: "Arquer", k_jefe: "Cap",
    win: "Ous a salvament!", win_p: "Has superat «{l}».", lose: "Oh, no! S’han endut els ous", lose_p: "Torna-ho a provar: posa més dracs de foc i demana més foc.",
    pts: "Punts: {n}", record: "Nou rècord!", rec: "El teu rècord en aquest nivell: {n}", aciertos: "Encerts: {a} de {t}", kills: "Esquelets vençuts: {n}", eggs_left: "Ous salvats: {n}",
    unlocked: "🔓 Has obert el nivell {n}", again: "Tornar a jugar", sig: "Següent nivell →", cambiar: "Canviar les preguntes", salir: "← Eixir"}
};
const lg = () => { const S = st().S; return S && TR[S.learn] ? S.learn : "es"; };
const kn = () => { const S = st().S; return S && TR[S.know] ? S.know : null; };
const dos = () => { try { return !!L().both?.() && !!kn() && kn() !== lg(); } catch (e) { return false; } };
const t = (k, v, l = lg()) => { let s = TR[l]?.[k] ?? TR.es[k] ?? k; for (const x in v || {}) s = s.split(`{${x}}`).join(v[x]); return s; };
const T = (k, v) => esc(t(k, v));
const TB = (k, v) => { const a = t(k, v); if (!dos()) return esc(a); const b = t(k, v, kn()); return esc(a) + (b !== a ? `<span class="dr-en">${esc(b)}</span>` : ""); };

/* ---------- dragones y esqueletos ---------- */
const DR = {
  fuego:    {ic: "🔥", col: "#ff7a2f", coste: 100, hp: 300},
  cristal:  {ic: "💎", col: "#6fd3ff", coste: 50,  hp: 1600},
  solar:    {ic: "☀️", col: "#ffd23f", coste: 50,  hp: 250},
  hielo:    {ic: "❄️", col: "#9fe8ff", coste: 150, hp: 300},
  tormenta: {ic: "⚡", col: "#b78cff", coste: 175, hp: 300},
  volcan:   {ic: "🌋", col: "#ff4f4f", coste: 250, hp: 9999}
};
const TIPOS = Object.keys(DR);
const SK = {
  normal:  {hp: 120, v: .28, mord: 40, pts: 10},
  escudo:  {hp: 120, esc: 200, v: .26, mord: 40, pts: 15},
  rapido:  {hp: 80, v: .6, mord: 30, pts: 12},
  arquero: {hp: 100, v: .24, mord: 25, pts: 15, dist: 3.2},
  jefe:    {hp: 700, v: .16, mord: 120, pts: 60}
};
const NIVELES = [
  {olas: 2, mezcla: ["normal", "normal", "rapido"], fondo: ["#2f6b3a", "#367a42"]},
  {olas: 3, mezcla: ["normal", "normal", "rapido", "escudo"], fondo: ["#1f4f35", "#245c3d"]},
  {olas: 3, mezcla: ["normal", "escudo", "rapido", "arquero"], fondo: ["#3b3552", "#443d5e"]},
  {olas: 4, mezcla: ["normal", "escudo", "rapido", "arquero", "arquero"], fondo: ["#5a2c22", "#683328"]}
];

/* azar con semilla (mismo método que mates/banco.js) */
const semilla = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let x = a; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; };

/* ---------- progreso ---------- */
const prog = () => { const {S} = st(); if (!S) return {lv: 1, best: {}, n: 0, ok: 0, tot: 0, hx: []}; S.g ||= {}; const g = S.g.dr ||= {}; g.lv ||= 1; g.best ||= {}; g.n ||= 0; g.ok ||= 0; g.tot ||= 0; g.hx ||= []; return g; };
const guardar = () => { try { L().save?.(); } catch (e) {} };
const xp = (n, ok) => { try { dispatchEvent(new CustomEvent("lya:xp", {detail: {xp: n, src: "dragones", ok}})); } catch (e) {} };
const store = {get(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }};
const ELEC = "lyaDragonesElec";  /* lo último elegido (tema, curso, nivel): solo comodidad de este aparato */

/* ---------- estado ---------- */
let G = null, el = null, raf = 0, ultimo = 0, acc = 0, nid = 0;
let elec = Object.assign({tema: "mix", curso: 1, nivel: 1}, store.get(ELEC) || {});
let PIZ = null, NOTA = "", CALC = "", calcAbierta = false, pizAbierta = false;

function nuevo(tema, curso, nivel, seed) {
  const N = NIVELES[nivel - 1];
  return {fase: "ronda", tema, curso, nivel, rnd: semilla(seed ?? Math.floor(Math.random() * 2 ** 31)), t: 0,
    fuego: FUEGO0, huevos: [1, 1, 1, 1, 1], perdidos: 0, dr: [], sk: [], pr: [], fx: [],
    olas: N.olas, ola: 0, plan: [], tola: 0, descanso: PREP, goteo: 8,
    sel: null, cur: {r: 2, c: 0}, pausa: false, vel: 1, sonido: false, cdMas: 0, preg: null,
    ronda: {i: 0, ok: 0}, st: {ok: 0, tot: 0, kills: 0}, puntos: 0, msg: "", tmsg: 0, res: null};
}
function oleada(n) {  /* n: 0.. ; los esqueletos de la oleada y el jefe al final */
  const N = NIVELES[G.nivel - 1], R = G.rnd, cuantos = 4 + 2 * n + 2 * G.nivel, sep = Math.max(1.8, 5.5 - G.nivel * .6 - n * .4), plan = [];
  let tt = 2;
  for (let i = 0; i < cuantos; i++) {
    plan.push({t: tt, tipo: N.mezcla[Math.floor(R() * N.mezcla.length)], r: Math.floor(R() * FILAS)});
    tt += sep * (.6 + R() * .8);
    if (i > 3 && R() < .2 + .05 * G.nivel) { plan.push({t: tt, tipo: "normal", r: Math.floor(R() * FILAS)}); }
  }
  plan.push({t: tt + 4, tipo: "jefe", r: Math.floor(R() * FILAS), jefe: true});
  return plan;
}
function crearSk(tipo, r, x = 9.3) {
  const k = SK[tipo], hp = tipo === "jefe" ? k.hp + 250 * (G.nivel - 1) + 150 * G.ola : k.hp;
  const s = {id: ++nid, tipo, r, x, hp, max: hp, esc: k.esc || 0, lento: 0, cd: 1, muerde: false, golpe: 0};
  G.sk.push(s); return s;
}
const aviso = (k, v) => { G.msg = t(k, v); G.tmsg = 3; };
function colocar(tipo, r, c) {
  if (!G || (G.fase !== "juego") || G.preg) return "no";
  if (!DR[tipo]) return "no";
  if (r < 0 || r >= FILAS || c < 0 || c >= COLS) return "fuera";
  if (G.dr.some(d => d.r === r && d.c === c)) { aviso("ocupada"); return "ocupada"; }
  if (G.fuego < DR[tipo].coste) { aviso("caro"); return "caro"; }
  G.fuego -= DR[tipo].coste;
  G.dr.push({id: ++nid, tipo, r, c, hp: DR[tipo].hp, max: DR[tipo].hp, cd: tipo === "solar" ? 5 : tipo === "volcan" ? .8 : .3, golpe: 0});
  G.sel = null; aviso("puesto"); sonar(520, .08);
  return "ok";
}

/* ---------- simulación (paso fijo) ---------- */
function herir(s, n) {
  if (s.esc > 0) { const a = Math.min(s.esc, n); s.esc -= a; n -= a; }
  s.hp -= n; s.golpe = .15;
}
const delante = (d, rango = 10) => G.sk.filter(s => s.r === d.r && s.x > d.c + .2 && s.x < 9.2 && s.x - d.c <= rango).sort((a, b) => a.x - b.x)[0];
function paso() {
  const dt = DT; G.t += dt;
  G.tmsg = Math.max(0, G.tmsg - dt); G.cdMas = Math.max(0, G.cdMas - dt);
  if ((G.goteo -= dt) <= 0) { G.fuego += 10; G.goteo = 8; }
  /* oleadas */
  if (G.descanso > 0) {
    G.descanso -= dt;
    if (G.descanso <= 0) { G.plan = oleada(G.ola); G.tola = 0; }
  } else {
    G.tola += dt;
    while (G.plan.length && G.plan[0].t <= G.tola) { const e = G.plan.shift(); crearSk(e.tipo, e.r); if (e.jefe) { aviso("jefe"); sonar(140, .4, "sawtooth"); } }
    if (!G.plan.length && !G.sk.length) {
      if (G.ola + 1 >= G.olas) return fin(true);
      G.ola++; G.descanso = DESCANSO;
    }
  }
  /* dragones */
  for (const d of [...G.dr]) {
    d.golpe = Math.max(0, d.golpe - dt); d.cd -= dt;
    if (d.cd > 0) continue;
    if (d.tipo === "fuego" || d.tipo === "hielo") {
      if (delante(d)) { G.pr.push({r: d.r, x: d.c + .8, v: 5, dmg: d.tipo === "fuego" ? 25 : 12, hielo: d.tipo === "hielo"}); d.cd = d.tipo === "fuego" ? 1.5 : 1.8; sonar(d.tipo === "fuego" ? 330 : 880, .04); }
      else d.cd = .1;
    } else if (d.tipo === "tormenta") {
      const a = delante(d, 6);
      if (!a) { d.cd = .1; continue; }
      const hit = [a], dmg = [32, 24, 18, 12];
      while (hit.length < 4) {
        const u = hit[hit.length - 1], n = G.sk.filter(s => !hit.includes(s) && s.x < 9.2 && Math.hypot(s.x - u.x, s.r - u.r) <= 1.8).sort((m, q) => Math.hypot(m.x - u.x, m.r - u.r) - Math.hypot(q.x - u.x, q.r - u.r))[0];
        if (!n) break; hit.push(n);
      }
      hit.forEach((s, i) => herir(s, dmg[i]));
      G.fx.push({k: "rayo", pts: [[d.c + .6, d.r], ...hit.map(s => [s.x, s.r])], t: .3});
      d.cd = 2.4; sonar(1200, .06, "square");
    } else if (d.tipo === "solar") {
      G.fuego += 25; G.fx.push({k: "txt", x: d.c + .5, r: d.r, s: "+25🔥", t: 1.2}); d.cd = 9; sonar(660, .06);
    } else if (d.tipo === "volcan") {
      for (const s of G.sk) if (Math.abs(s.r - d.r) <= 1 && Math.abs(s.x - (d.c + .5)) <= 1.6) herir(s, 450);
      G.fx.push({k: "boom", x: d.c + .5, r: d.r, t: .6}); G.dr.splice(G.dr.indexOf(d), 1); sonar(90, .35, "sawtooth");
    } else d.cd = 99;
  }
  /* bolas de fuego y de hielo */
  for (const b of [...G.pr]) {
    b.x += b.v * dt;
    const s = G.sk.find(s => s.r === b.r && Math.abs(s.x - b.x) < .35);
    if (s) { herir(s, b.dmg); if (b.hielo) s.lento = 3; G.pr.splice(G.pr.indexOf(b), 1); }
    else if (b.x > 9.6) G.pr.splice(G.pr.indexOf(b), 1);
  }
  /* esqueletos */
  for (const s of [...G.sk]) {
    const k = SK[s.tipo]; s.golpe = Math.max(0, s.golpe - dt); s.lento = Math.max(0, s.lento - dt);
    if (s.hp <= 0) continue;
    const v = k.v * (s.lento > 0 ? .5 : 1);
    s.muerde = false;
    if (s.tipo === "arquero" && s.x < 9) {
      const obj = G.dr.filter(d => d.r === s.r && d.c + .5 < s.x && s.x - (d.c + .5) <= k.dist).sort((a, b) => b.c - a.c)[0];
      if (obj) { s.cd -= dt; if (s.cd <= 0) { obj.hp -= 18; obj.golpe = .15; G.fx.push({k: "flecha", x1: s.x, x2: obj.c + .7, r: s.r, t: .25}); s.cd = 2; if (obj.hp <= 0) G.dr.splice(G.dr.indexOf(obj), 1); } continue; }
    }
    const d = G.dr.find(d => d.r === s.r && s.x - .35 <= d.c + 1 && s.x >= d.c + .3);
    if (d) { s.muerde = true; d.hp -= k.mord * dt; d.golpe = .1; if (d.hp <= 0) G.dr.splice(G.dr.indexOf(d), 1); continue; }
    s.x -= v * dt;
    if (s.x < -.1) {
      G.sk.splice(G.sk.indexOf(s), 1);
      const i = G.huevos[s.r] ? s.r : G.huevos.findIndex(h => h);
      if (i >= 0) G.huevos[i] = 0;
      G.perdidos++; aviso("huevo_p"); sonar(110, .3, "triangle");
      G.fx.push({k: "txt", x: -.5, r: s.r, s: "💔", t: 1.2});
      if (G.perdidos >= PERDER || !G.huevos.some(h => h)) return fin(false);
    }
  }
  for (const s of [...G.sk]) if (s.hp <= 0) {
    G.sk.splice(G.sk.indexOf(s), 1); G.st.kills++; G.puntos += SK[s.tipo].pts; G.fuego += s.tipo === "jefe" ? 50 : 5;
    G.fx.push({k: "puf", x: s.x, r: s.r, t: .4}); sonar(240, .05);
  }
  for (const f of [...G.fx]) if ((f.t -= dt) <= 0) G.fx.splice(G.fx.indexOf(f), 1);
}
function fin(gana) {
  G.fase = "fin"; G.preg = null;
  const p = prog(), salvados = G.huevos.filter(Boolean).length;
  const puntos = G.puntos + G.st.ok * 20 + (gana ? salvados * 50 + 100 * G.nivel : 0);
  const antes = p.best[G.nivel] || 0, nuevoNivel = gana && G.nivel < NIVELES.length && p.lv <= G.nivel ? G.nivel + 1 : 0;
  p.best[G.nivel] = Math.max(antes, puntos); p.n++; p.ok += G.st.ok; p.tot += G.st.tot;
  if (nuevoNivel) p.lv = nuevoNivel;
  p.hx = [...p.hx, [Math.floor(Date.now() / 1000), puntos, G.nivel, gana ? 1 : 0]].slice(-8);
  G.res = {gana, puntos, record: puntos > antes, antes, salvados, nuevoNivel};
  if (gana) xp(5 + 5 * G.nivel);
  guardar(); sonar(gana ? 784 : 160, .5, gana ? "sine" : "triangle");
  G.repintar = true;
}

/* ---------- preguntas ---------- */
function pedir(tipo) {  /* tipo: "ronda" | "mas" */
  const q = PQ().gen(G.tema, G.curso, G.rnd, lg());
  G.preg = {tipo, q, resp: null};
  pintarPreg();
}
function masFuego() {
  if (!G || G.fase !== "juego" || G.preg || G.cdMas > 0) return false;
  pedir("mas"); return true;
}
function responder(i) {
  const P = G?.preg; if (!P || P.resp !== null) return;
  P.resp = i; const ok = i === P.q.k;
  G.st.tot++; if (ok) G.st.ok++;
  xp(ok ? 2 : 0, ok);
  if (P.tipo === "ronda") { G.ronda.i++; if (ok) { G.ronda.ok++; G.fuego += F_RONDA; } }
  else if (ok) G.fuego += F_MAS; else G.cdMas = CD_MAL;
  sonar(ok ? 700 : 200, .15);
  pintarPreg();
}
function seguirPreg() {
  const P = G?.preg; if (!P || P.resp === null) return;
  if (P.tipo === "ronda") {
    if (G.ronda.i < 3) return pedir("ronda");
    G.preg = {tipo: "ronda_fin"}; return pintarPreg();
  }
  G.preg = null; pintarPreg();
}
function aJugar() { if (G?.preg?.tipo !== "ronda_fin") return; G.preg = null; G.fase = "juego"; pintarPreg(); }

/* ---------- sonido (apagado al empezar) ---------- */
let AC = null;
function sonar(f, d, tipo = "sine") {
  if (!G?.sonido) return;
  try { AC ||= new (window.AudioContext || window.webkitAudioContext)(); const o = AC.createOscillator(), g = AC.createGain(); o.type = tipo; o.frequency.value = f; g.gain.setValueAtTime(.08, AC.currentTime); g.gain.exponentialRampToValueAtTime(.0001, AC.currentTime + d); o.connect(g).connect(AC.destination); o.start(); o.stop(AC.currentTime + d); } catch (e) {}
}

/* ---------- calculadora (sin eval) ---------- */
function calcular(txt) {
  const s = txt.replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-").replace(/,/g, "."); let i = 0;
  const ver = () => s[i], com = c => { if (s[i] === c) { i++; return true; } return false; };
  function prim() {
    if (com("(")) { const v = suma(); if (!com(")")) throw 0; return v; }
    if (com("-")) return -prim();
    if (com("√")) return Math.sqrt(prim());
    const m = s.slice(i).match(/^\d+(\.\d+)?/); if (!m) throw 0; i += m[0].length; return parseFloat(m[0]);
  }
  function potencia() { const b = prim(); return com("^") ? Math.pow(b, potencia()) : b; }
  function prod() { let v = potencia(); for (;;) { if (com("*")) v *= potencia(); else if (com("/")) v /= potencia(); else return v; } }
  function suma() { let v = prod(); for (;;) { if (com("+")) v += prod(); else if (com("-")) v -= prod(); else return v; } }
  try { const v = suma(); if (i !== s.length || !Number.isFinite(v)) return null; return +v.toPrecision(10); } catch (e) { return null; }
}
const CALC_TECLAS = ["7", "8", "9", "÷", "4", "5", "6", "×", "1", "2", "3", "−", "0", ",", "^", "+", "(", ")", "√", "←", "C", "="];

/* ---------- pantallas ---------- */
const isDragones = h => (h ?? location.hash.slice(1)).replace(/^#/, "") === "dragones";
function render(app) {
  el = app || document.getElementById("app");
  try { L().setAcc?.("#ff7a2f"); } catch (e) {}
  if (!PQ()) { el.innerHTML = `<p class="msg">…</p>`; return; }
  if (G && G.fase !== "fin") G.pausa = G.pausa || G.fase === "juego";  /* al volver a la página, en pausa */
  pantalla();
}
function pantalla() {
  cancelAnimationFrame(raf); raf = 0;
  if (!G) return setup();
  if (G.fase === "fin") return final();
  juego();
}
function setup() {
  const p = prog(); if (elec.nivel > p.lv) elec.nivel = p.lv;
  const chip = (grupo, v, txt, on, dis) => `<button type="button" class="dr-chip" data-dr-${grupo}="${v}" aria-pressed="${on}"${dis ? " disabled" : ""}>${txt}</button>`;
  el.innerHTML = `<section class="wrap dr">
    <h1 class="dr-h1">🐲 ${TB("title")}</h1><p class="dr-lead">${TB("sub")}</p>
    <div class="dr-box"><h2>${T("s_tema")}</h2><div class="dr-chips" role="group" aria-label="${T("s_tema")}">${PQ().TEMAS.map(k => chip("tema", k, T("t_" + k), elec.tema === k)).join("")}</div>
      <h2>${T("s_curso")}</h2><div class="dr-chips" role="group" aria-label="${T("s_curso")}">${[1, 2, 3, 4].map(c => chip("curso", c, T("c" + c), +elec.curso === c)).join("")}</div>
      <h2>${T("s_nivel")}</h2><div class="dr-niveles">${NIVELES.map((N, i) => { const n = i + 1, ab = n <= p.lv, b = p.best[n];
        return `<button type="button" class="dr-nivel" data-dr-nivel="${n}" aria-pressed="${+elec.nivel === n}"${ab ? "" : ` disabled title="${T("locked")}"`}><b>${ab ? "" : "🔒 "}${T("lvn", {n})}</b><span>${T("l" + n)}</span><small>${T("waves", {n: N.olas})}${b ? " · " + T("best", {n: b}) : ""}</small></button>`; }).join("")}</div>
      <p class="dr-go"><button type="button" class="btn main dr-start" data-dr="empezar">${T("start")}</button></p></div>
    <details class="dr-box dr-how"><summary>${T("how")}</summary><ul><li>${T("how1")}</li><li>${T("how2")}</li><li>${T("how3")}</li></ul>
      <ul class="dr-leyenda">${TIPOS.map(k => `<li><span aria-hidden="true">🐲${DR[k].ic}</span> <b>${T("d_" + k)}</b> · ${DR[k].coste} 🔥 — ${T("dd_" + k)}</li>`).join("")}</ul>
      <p class="dr-small">${["normal", "escudo", "rapido", "arquero", "jefe"].map(k => "💀 " + T("k_" + k)).join(" · ")}</p><p class="dr-small">${T("keys")}</p></details></section>`;
}
function juego() {
  el.innerHTML = `<section class="wrap wide dr dr-juego">
    <div class="dr-top"><a class="dr-salir" href="#practicar">${T("salir")}</a><b class="dr-tit">🐲 ${T("l" + G.nivel)}</b></div>
    <div class="dr-hud" aria-live="polite"><span class="dr-stat" title="${T("fuego")}">🔥 <b id="drFuego">${G.fuego}</b></span><span class="dr-stat" title="${T("huevos")}" id="drHuevos"></span><span class="dr-stat dr-ola" id="drOla"></span></div>
    <div class="dr-ctrl"><button type="button" class="btn dr-mas" data-dr="mas" id="drMas">${T("mas_t")}</button><button type="button" class="btn" data-dr="pausa" id="drPausa">${T("pausa")}</button>
      <button type="button" class="btn" data-dr="vel" id="drVel" aria-label="${T("vel")}">×1</button><button type="button" class="btn" data-dr="son" id="drSon" aria-pressed="false">${T("son_off")}</button></div>
    <div class="dr-tab"><canvas id="drCanvas" tabindex="0" role="img" aria-label="${T("tablero")}"></canvas></div>
    <p class="dr-msg" id="drMsg" role="status"></p>
    <div class="dr-tienda" role="group">${TIPOS.map((k, i) => `<button type="button" class="dr-d" data-dr-t="${k}" style="--c:${DR[k].col}" aria-pressed="false"><span class="dr-dic" aria-hidden="true">🐲<i>${DR[k].ic}</i></span><b>${i + 1} · ${T("d_" + k)}</b><span class="dr-cost">${DR[k].coste} 🔥</span></button>`).join("")}</div>
    <p class="dr-small dr-keys">${T("keys")}</p>
    <div class="dr-q" id="drQ" hidden></div></section>`;
  const cv = el.querySelector("#drCanvas");
  cv.addEventListener("pointerdown", e => {
    if (!G || G.fase !== "juego" || G.preg) return;
    const r = cv.getBoundingClientRect(), cw = r.width / (COLS + 1), ch = r.height / FILAS;
    const c = Math.floor((e.clientX - r.left) / cw) - 1, f = Math.floor((e.clientY - r.top) / ch);
    if (c < 0 || c >= COLS || f < 0 || f >= FILAS) return;
    G.cur = {r: f, c};
    if (!G.sel) return aviso("elige");
    colocar(G.sel, f, c); hud(true);
  });
  pintarPreg(); hud(true); dibujar();
  if (G.fase === "ronda" && !G.preg) pedir("ronda");
  ultimo = 0; acc = 0; raf = requestAnimationFrame(bucle);
}
function final() {
  const R = G.res, p = prog(), N = G.nivel;
  el.innerHTML = `<section class="wrap dr dr-fin ${R.gana ? "dr-gana" : "dr-pierde"}">
    <div class="dr-box dr-res"><p class="dr-big" aria-hidden="true">${R.gana ? "🥚🐲🎉" : "💀🥚💔"}</p>
      <h1 class="dr-h1" id="drFinT">${T(R.gana ? "win" : "lose")}</h1><p class="dr-lead">${R.gana ? T("win_p", {l: t("l" + N)}) : T("lose_p")}</p>
      <p class="dr-pts">${T("pts", {n: R.puntos})}${R.record ? ` <span class="dr-rec">⭐ ${T("record")}</span>` : ""}</p>
      <ul class="dr-st"><li>${T("aciertos", {a: G.st.ok, t: G.st.tot})}</li><li>${T("kills", {n: G.st.kills})}</li><li>${T("eggs_left", {n: R.salvados})}</li><li>${T("rec", {n: p.best[N] || R.puntos})}</li></ul>
      ${R.nuevoNivel ? `<p class="dr-unl">${T("unlocked", {n: R.nuevoNivel})} · ${T("l" + R.nuevoNivel)}</p>` : ""}
      <p class="dr-acc">${R.gana && N < NIVELES.length && N + 1 <= p.lv ? `<button type="button" class="btn main" data-dr="siguiente">${T("sig")}</button>` : ""}<button type="button" class="btn ${R.gana && N < p.lv ? "" : "main"}" data-dr="otra">${T("again")}</button><button type="button" class="btn" data-dr="cambiar">${T("cambiar")}</button></p></div></section>`;
}

/* la ventana de las preguntas (encima del tablero) */
function pintarPreg() {
  const box = el?.querySelector("#drQ"); if (!box) return;
  const P = G?.preg;
  if (!P) { box.hidden = true; box.innerHTML = ""; hud(true); el.querySelector("#drCanvas")?.focus({preventScroll: true}); return; }
  box.hidden = false;
  if (P.tipo === "ronda_fin") {
    box.innerHTML = `<div class="dr-qc" role="dialog" aria-modal="true" aria-labelledby="drQT"><p class="dr-qh">${T("ronda")}</p><h2 id="drQT">${T("ronda_fin", {n: G.fuego, a: G.ronda.ok})}</h2>
      <p><button type="button" class="btn main" data-dr="jugar">${T("jugar")}</button></p></div>`;
    box.querySelector("[data-dr=jugar]").focus(); return;
  }
  const q = P.q, hecho = P.resp !== null, ok = hecho && P.resp === q.k;
  const cab = P.tipo === "ronda" ? `${T("ronda")} · ${T("qn", {n: G.ronda.i + (hecho ? 0 : 1), t: 3})}` : T("mas_t");
  const sub = P.tipo === "ronda" ? T("ronda_p", {n: F_RONDA}) : T("mas_p", {n: F_MAS});
  box.innerHTML = `<div class="dr-qc" role="dialog" aria-modal="true" aria-labelledby="drQT"><p class="dr-qh">${cab}</p><p class="dr-small">${sub}</p>
    <h2 id="drQT" class="dr-qt">${esc(q.t)}${q.e ? `<span class="dr-qe">${esc(q.e)}</span>` : ""}</h2>
    <div class="dr-ops">${q.o.map((o, i) => `<button type="button" class="dr-op${hecho && i === q.k ? " ok" : ""}${hecho && i === P.resp && !ok ? " mal" : ""}" data-dr-op="${i}"${hecho ? " disabled" : ""}><kbd>${i + 1}</kbd> ${esc(o)}</button>`).join("")}</div>
    ${hecho ? `<p class="dr-fb ${ok ? "ok" : "mal"}" role="alert">${ok ? T("bien", {n: P.tipo === "ronda" ? F_RONDA : F_MAS}) : P.tipo === "mas" ? T("mal_cd", {a: q.o[q.k], n: CD_MAL}) : T("mal", {a: q.o[q.k]})}</p><p><button type="button" class="btn main" data-dr="seguirq">${T("seguir")}</button></p>` : ""}
    <div class="dr-tools"><button type="button" class="btn" data-dr="calc" aria-expanded="${calcAbierta}">${T("calc")}</button><button type="button" class="btn" data-dr="piz" aria-expanded="${pizAbierta}">${T("piz")}</button></div>
    <div class="dr-calc" ${calcAbierta ? "" : "hidden"}><output class="dr-cd" id="drCD">${esc(CALC || "0")}</output><div class="dr-ck">${CALC_TECLAS.map(k => `<button type="button" data-dr-c="${esc(k)}"${k === "=" ? ' class="eq"' : ""}>${esc(k)}</button>`).join("")}</div></div>
    <div class="dr-piz" ${pizAbierta ? "" : "hidden"}><div class="dr-pizc"></div><p><button type="button" class="btn" data-dr="pizborrar">${T("borrar")}</button></p>
      <textarea class="dr-nota" rows="2" placeholder="${T("nota_ph")}" aria-label="${T("nota_ph")}">${esc(NOTA)}</textarea></div></div>`;
  if (!PIZ) PIZ = crearPizarra();
  box.querySelector(".dr-pizc").appendChild(PIZ.cv);
  box.querySelector(".dr-nota").addEventListener("input", e => { NOTA = e.target.value; });
  (box.querySelector(hecho ? "[data-dr=seguirq]" : ".dr-op") || box.querySelector("button"))?.focus({preventScroll: true});
}
function crearPizarra() {
  const cv = document.createElement("canvas"); cv.className = "dr-pcv"; cv.width = 600; cv.height = 260; cv.setAttribute("aria-label", "✏️");
  const cx = cv.getContext("2d"); let down = false, lx = 0, ly = 0;
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
  cv.addEventListener("pointerdown", e => { down = true; [lx, ly] = pos(e); try { cv.setPointerCapture(e.pointerId); } catch (er) {} e.preventDefault(); });
  cv.addEventListener("pointermove", e => { if (!down) return; const [x, y] = pos(e); cx.strokeStyle = "#f4f1ea"; cx.lineWidth = 4; cx.lineCap = "round"; cx.beginPath(); cx.moveTo(lx, ly); cx.lineTo(x, y); cx.stroke(); lx = x; ly = y; });
  const up = () => { down = false; }; cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
  return {cv, borrar: () => cx.clearRect(0, 0, cv.width, cv.height)};
}

/* ---------- dibujo ---------- */
let hudCache = "";
function hud(forzar) {
  if (!el || !G || G.fase === "fin") return;
  const q = id => el.querySelector("#" + id);
  const ola = G.descanso > 999 ? "" : G.descanso > 0 ? (G.ola === 0 ? t("prep", {n: Math.ceil(G.descanso)}) : t("next", {n: Math.ceil(G.descanso)})) : t("ola", {n: G.ola + 1, t: G.olas});
  const msg = G.pausa ? t("pausado") : G.tmsg > 0 ? G.msg : G.sel ? t("dd_" + G.sel) : "";
  const key = [G.fuego, G.huevos.join(""), ola, msg, G.cdMas > 0 ? Math.ceil(G.cdMas) : 0, G.pausa, G.vel, G.sonido, G.sel, G.fase].join("|");
  if (!forzar && key === hudCache) return; hudCache = key;
  if (!q("drFuego")) return;
  q("drFuego").textContent = G.fuego;
  q("drHuevos").textContent = G.huevos.map(h => h ? "🥚" : "·").join("");
  q("drHuevos").setAttribute("aria-label", `${t("huevos")}: ${G.huevos.filter(Boolean).length}`);
  q("drOla").textContent = ola; q("drMsg").textContent = msg;
  const mas = q("drMas"); mas.textContent = G.cdMas > 0 ? t("espera", {n: Math.ceil(G.cdMas)}) : t("mas_t"); mas.disabled = G.cdMas > 0 || G.fase !== "juego";
  q("drPausa").textContent = G.pausa ? t("seguir_j") : t("pausa");
  q("drVel").textContent = "×" + G.vel;
  q("drSon").textContent = G.sonido ? t("son_on") : t("son_off"); q("drSon").setAttribute("aria-pressed", G.sonido);
  el.querySelectorAll("[data-dr-t]").forEach(b => { const k = b.dataset.drT; b.disabled = G.fuego < DR[k].coste || G.fase !== "juego"; b.setAttribute("aria-pressed", G.sel === k); });
}
function dibujar() {
  const cv = el?.querySelector("#drCanvas"); if (!cv || !G) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1), W = cv.clientWidth || 300, H = cv.clientHeight || W / 2;
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const c = cv.getContext("2d"); c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const cw = W / (COLS + 1), ch = H / FILAS, X = x => (x + 1) * cw, Y = r => (r + .5) * ch, fondo = NIVELES[G.nivel - 1].fondo;
  const emo = (s, x, y, px) => { c.font = `${px}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(s, x, y); };
  /* filas y casillas */
  for (let r = 0; r < FILAS; r++) for (let k = 0; k < COLS; k++) { c.fillStyle = (r + k) % 2 ? fondo[0] : fondo[1]; c.fillRect(X(k), r * ch, cw + .5, ch + .5); }
  c.fillStyle = "#2a1d14"; c.fillRect(0, 0, cw, H);
  for (let r = 0; r < FILAS; r++) {
    c.fillStyle = "#6b4a2b"; c.beginPath(); c.ellipse(cw / 2, Y(r) + ch * .2, cw * .38, ch * .16, 0, 0, Math.PI * 2); c.fill();
    if (G.huevos[r]) { c.fillStyle = "#f6ecd2"; c.beginPath(); c.ellipse(cw / 2, Y(r), cw * .2, ch * .28, 0, 0, Math.PI * 2); c.fill(); c.fillStyle = "#e3a64a"; c.beginPath(); c.arc(cw / 2 - cw * .06, Y(r) - ch * .06, cw * .045, 0, 7); c.arc(cw / 2 + cw * .07, Y(r) + ch * .08, cw * .035, 0, 7); c.fill(); }
    else { c.strokeStyle = "#a88"; c.lineWidth = 2; c.beginPath(); c.moveTo(cw * .35, Y(r)); c.lineTo(cw * .45, Y(r) - ch * .1); c.lineTo(cw * .55, Y(r)); c.lineTo(cw * .65, Y(r) - ch * .1); c.stroke(); }
  }
  /* cursor (teclado / último toque) */
  if (G.fase === "juego" && (G.sel || document.activeElement === cv)) {
    c.strokeStyle = G.sel ? DR[G.sel].col : "#fff"; c.lineWidth = 3; c.setLineDash([6, 4]); c.strokeRect(X(G.cur.c) + 2, G.cur.r * ch + 2, cw - 4, ch - 4); c.setLineDash([]);
  }
  /* dragones */
  for (const d of G.dr) {
    const x = X(d.c), y = d.r * ch, D = DR[d.tipo], pul = d.tipo === "volcan" ? 1 + .08 * Math.sin(G.t * 20) : 1;
    c.save(); c.translate(x + cw / 2, y + ch / 2); c.scale(pul, pul);
    c.fillStyle = d.golpe > 0 ? "#fff" : D.col; c.globalAlpha = .9; c.beginPath(); c.roundRect ? c.roundRect(-cw * .42, -ch * .42, cw * .84, ch * .84, cw * .2) : c.rect(-cw * .42, -ch * .42, cw * .84, ch * .84); c.fill(); c.globalAlpha = 1;
    c.fillStyle = "rgba(0,0,0,.25)"; c.beginPath(); c.arc(0, ch * .05, cw * .3, 0, 7); c.fill();
    emo("🐲", 0, ch * .04, Math.min(cw, ch) * .55); emo(D.ic, cw * .26, -ch * .26, Math.min(cw, ch) * .3);
    c.restore();
    if (d.hp < d.max && d.tipo !== "volcan") barra(c, x + cw * .1, y + ch * .88, cw * .8, d.hp / d.max, "#5f5");
  }
  /* esqueletos */
  for (const s of G.sk) {
    const x = X(s.x), y = Y(s.r), big = s.tipo === "jefe" ? 1.35 : 1, u = Math.min(cw, ch) * big, paso = Math.sin(G.t * (s.tipo === "rapido" ? 18 : 9) + s.id) * u * .08;
    if (x > W + u) continue;
    c.save(); c.translate(x, y + (s.muerde ? Math.sin(G.t * 30) * 2 : 0));
    if (s.lento > 0) { c.fillStyle = "rgba(120,200,255,.35)"; c.beginPath(); c.arc(0, 0, u * .45, 0, 7); c.fill(); }
    c.strokeStyle = s.golpe > 0 ? "#ff8" : "#eae6dc"; c.lineWidth = Math.max(2, u * .07); c.lineCap = "round";
    c.beginPath(); c.moveTo(0, -u * .1); c.lineTo(0, u * .18); c.moveTo(-u * .16, -u * .02); c.lineTo(u * .16, -u * .02); c.moveTo(-u * .12, u * .06); c.lineTo(u * .12, u * .06);
    c.moveTo(0, u * .18); c.lineTo(-u * .1 + paso, u * .38); c.moveTo(0, u * .18); c.lineTo(u * .1 - paso, u * .38); c.stroke();
    c.fillStyle = "#eae6dc"; c.beginPath(); c.arc(0, -u * .24, u * .16, 0, 7); c.fill();
    c.fillStyle = "#222"; c.beginPath(); c.arc(-u * .06, -u * .26, u * .04, 0, 7); c.arc(u * .06, -u * .26, u * .04, 0, 7); c.fill();
    if (s.tipo === "jefe") { c.fillStyle = "#f5c518"; c.beginPath(); c.moveTo(-u * .14, -u * .38); c.lineTo(-u * .14, -u * .5); c.lineTo(-u * .05, -u * .43); c.lineTo(0, -u * .53); c.lineTo(u * .05, -u * .43); c.lineTo(u * .14, -u * .5); c.lineTo(u * .14, -u * .38); c.fill(); }
    if (s.tipo === "rapido") { c.strokeStyle = "#ff5a7a"; c.lineWidth = 3; c.beginPath(); c.moveTo(-u * .1, -u * .1); c.lineTo(u * .35, -u * .14 + paso * .5); c.stroke(); }
    if (s.tipo === "arquero") { c.strokeStyle = "#b07a3a"; c.lineWidth = 3; c.beginPath(); c.arc(-u * .2, 0, u * .2, Math.PI * .6, Math.PI * 1.4); c.stroke(); }
    if (s.esc > 0) { c.fillStyle = "#7d8fa8"; c.strokeStyle = "#c8d3e3"; c.lineWidth = 2; c.beginPath(); c.moveTo(-u * .28, -u * .2); c.lineTo(-u * .12, -u * .2); c.lineTo(-u * .12, u * .1); c.lineTo(-u * .2, u * .2); c.lineTo(-u * .28, u * .1); c.closePath(); c.fill(); c.stroke(); }
    c.restore();
    barra(c, x - u * .3, y - u * .48 - (s.tipo === "jefe" ? u * .1 : 0), u * .6, s.hp / s.max, "#f55");
    if (s.esc > 0) barra(c, x - u * .3, y - u * .48 - 6, u * .6, s.esc / (SK[s.tipo].esc || 1), "#9bd");
  }
  /* bolas */
  for (const b of G.pr) {
    const x = X(b.x), y = Y(b.r), rr = Math.min(cw, ch) * .12;
    const gr = c.createRadialGradient(x, y, 1, x, y, rr); gr.addColorStop(0, "#fff"); gr.addColorStop(.4, b.hielo ? "#9fe8ff" : "#ffd23f"); gr.addColorStop(1, b.hielo ? "#3aa0ff" : "#ff4b1f");
    c.fillStyle = gr; c.beginPath(); c.arc(x, y, rr, 0, 7); c.fill();
  }
  /* efectos */
  for (const f of G.fx) {
    c.globalAlpha = Math.min(1, f.t * 3);
    if (f.k === "rayo") { c.strokeStyle = "#f7ef6a"; c.lineWidth = 3; c.beginPath(); f.pts.forEach(([x, r], i) => { const px = X(x), py = Y(r) + (i ? 0 : -ch * .1); i ? c.lineTo(px + (Math.random() - .5) * 6, py) : c.moveTo(px, py); }); c.stroke(); }
    else if (f.k === "boom") { const rr = (1 - f.t / .6) * cw * 1.8 + 4; c.fillStyle = "rgba(255,120,40,.5)"; c.beginPath(); c.arc(X(f.x), Y(f.r), rr, 0, 7); c.fill(); }
    else if (f.k === "flecha") { c.strokeStyle = "#d9b27a"; c.lineWidth = 2; c.beginPath(); c.moveTo(X(f.x1), Y(f.r)); c.lineTo(X(f.x2), Y(f.r)); c.stroke(); }
    else if (f.k === "puf") { c.fillStyle = "rgba(230,230,230,.6)"; c.beginPath(); c.arc(X(f.x), Y(f.r), (1 - f.t / .4) * cw * .5 + 2, 0, 7); c.fill(); }
    else if (f.k === "txt") { c.fillStyle = "#fff"; c.font = `bold ${Math.max(11, ch * .26)}px system-ui,sans-serif`; c.textAlign = "center"; c.fillText(f.s, X(f.x), Y(f.r) - (1.2 - f.t) * ch * .5); }
    c.globalAlpha = 1;
  }
  if (G.pausa && G.fase === "juego") { c.fillStyle = "rgba(0,0,0,.45)"; c.fillRect(0, 0, W, H); c.fillStyle = "#fff"; c.font = `bold ${Math.max(16, ch * .5)}px system-ui,sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("⏸ " + t("pausado"), W / 2, H / 2); }
}
function barra(c, x, y, w, f, col) { c.fillStyle = "rgba(0,0,0,.5)"; c.fillRect(x, y, w, 4); c.fillStyle = col; c.fillRect(x, y, w * Math.max(0, Math.min(1, f)), 4); }

/* requestAnimationFrame: el tiempo real se reparte en pasos fijos de DT (×2 = el doble de pasos) */
function bucle(ts) {
  raf = 0;
  if (!G || !isDragones() || !el?.querySelector("#drCanvas")) return;
  const dt = ultimo ? Math.min(.25, (ts - ultimo) / 1000) : 0; ultimo = ts;
  if (G.fase === "juego" && !G.pausa && !G.preg) { acc += dt * G.vel; while (acc >= DT) { acc -= DT; paso(); if (G.fase !== "juego") break; } }
  if (G.repintar) { G.repintar = false; return pantalla(); }
  dibujar(); hud();
  raf = requestAnimationFrame(bucle);
}

/* ---------- eventos ---------- */
document.addEventListener("click", e => {
  if (!isDragones() || !el) return;
  const b = e.target.closest("[data-dr],[data-dr-tema],[data-dr-curso],[data-dr-nivel],[data-dr-t],[data-dr-op],[data-dr-c]"); if (!b || !el.contains(b)) return;
  const d = b.dataset;
  if (d.drTema) { elec.tema = d.drTema; store.set(ELEC, elec); return setup(); }
  if (d.drCurso) { elec.curso = +d.drCurso; store.set(ELEC, elec); return setup(); }
  if (d.drNivel) { elec.nivel = +d.drNivel; store.set(ELEC, elec); return setup(); }
  if (d.drT) { if (G && G.fase === "juego") { G.sel = G.sel === d.drT ? null : d.drT; if (G.fuego < DR[d.drT].coste) aviso("caro"); hud(true); el.querySelector("#drCanvas")?.focus({preventScroll: true}); } return; }
  if (d.drOp) return responder(+d.drOp);
  if (d.drC) return teclaCalc(d.drC);
  const a = d.dr;
  if (a === "empezar") { G = nuevo(elec.tema, elec.curso, Math.min(elec.nivel, prog().lv)); return pantalla(); }
  if (a === "seguirq") return seguirPreg();
  if (a === "jugar") return aJugar();
  if (a === "mas") { masFuego(); return; }
  if (a === "pausa") { if (G && G.fase === "juego") { G.pausa = !G.pausa; hud(true); dibujar(); } return; }
  if (a === "vel") { if (G) { G.vel = G.vel === 1 ? 2 : 1; hud(true); } return; }
  if (a === "son") { if (G) { G.sonido = !G.sonido; hud(true); sonar(600, .08); } return; }
  if (a === "calc") { calcAbierta = !calcAbierta; return pintarPreg(); }
  if (a === "piz") { pizAbierta = !pizAbierta; return pintarPreg(); }
  if (a === "pizborrar") { PIZ?.borrar(); return; }
  if (a === "otra") { G = nuevo(G.tema, G.curso, G.nivel); return pantalla(); }
  if (a === "siguiente") { elec.nivel = G.nivel + 1; store.set(ELEC, elec); G = nuevo(G.tema, G.curso, G.nivel + 1); return pantalla(); }
  if (a === "cambiar") { G = null; return pantalla(); }
});
function teclaCalc(k) {
  if (k === "C") CALC = "";
  else if (k === "←") CALC = CALC.slice(0, -1);
  else if (k === "=") { const v = calcular(CALC); CALC = v == null ? "Error" : String(v).replace("-", "−").replace(".", ","); }
  else { if (CALC === "Error") CALC = ""; CALC = (CALC + k).slice(0, 40); }
  const o = el?.querySelector("#drCD"); if (o) o.textContent = CALC || "0";
}
addEventListener("keydown", e => {
  if (!isDragones() || !G || G.fase === "fin" || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target.closest?.("input,textarea,select")) return;
  const P = G.preg;
  if (P) {
    if (P.tipo === "ronda_fin") { if (e.key === "Enter") { e.preventDefault(); aJugar(); } return; }
    if (P.resp === null && /^[1-4]$/.test(e.key)) { e.preventDefault(); responder(+e.key - 1); }
    else if (P.resp !== null && e.key === "Enter" && !e.target.closest?.("button")) { e.preventDefault(); seguirPreg(); }
    return;
  }
  if (G.fase !== "juego") return;
  const k = e.key.toLowerCase(), mov = {arrowup: [-1, 0], arrowdown: [1, 0], arrowleft: [0, -1], arrowright: [0, 1]}[k];
  if (/^[1-6]$/.test(k)) { e.preventDefault(); const tp = TIPOS[+k - 1]; G.sel = G.sel === tp ? null : tp; }
  else if (mov && (e.target.id === "drCanvas" || G.sel)) { e.preventDefault(); G.cur.r = Math.max(0, Math.min(FILAS - 1, G.cur.r + mov[0])); G.cur.c = Math.max(0, Math.min(COLS - 1, G.cur.c + mov[1])); }
  else if ((k === "enter" || k === " ") && (e.target.id === "drCanvas" || !e.target.closest?.("button,a,summary"))) { e.preventDefault(); if (G.sel) colocar(G.sel, G.cur.r, G.cur.c); else aviso("elige"); }
  else if (k === "p") { e.preventDefault(); G.pausa = !G.pausa; }
  else if (k === "f") { e.preventDefault(); masFuego(); }
  else if (k === "v") { e.preventDefault(); G.vel = G.vel === 1 ? 2 : 1; }
  else if (k === "escape") G.sel = null;
  else return;
  hud(true); dibujar();
});
document.addEventListener("visibilitychange", () => { if (document.hidden && G && G.fase === "juego") G.pausa = true; });

/* tarjeta para la sala de juegos (juegos/juegos.js) y la portada de mates (mates/mates.js) */
const tile = () => { const p = prog(), b = Math.max(0, ...Object.values(p.best)); return `<a class="dr-tile" href="#dragones"><span class="dr-ti" aria-hidden="true">🐲</span><span class="dr-tt"><b>${TB("title")}</b><span>${T("tile_p")}</span>${b ? `<small>${T("best", {n: b})} · ${T("lvn", {n: p.lv})}</small>` : ""}</span><span class="btn main">${T("play")}</span></a>`; };

/* para las pruebas: avanzar la simulación, colocar, crear esqueletos y leer el estado */
const _ = {
  G: () => G, DT, DR, SK, NIVELES,
  paso: (seg = 1) => { if (!G) return; const n = Math.round(seg / DT); for (let i = 0; i < n && G.fase === "juego"; i++) paso(); if (G.repintar) { G.repintar = false; pantalla(); } else { dibujar(); hud(true); } return G.fase; },
  colocar: (tipo, r, c) => { const v = colocar(tipo, r, c); hud(true); return v; },
  esqueleto: (tipo, r, x) => crearSk(tipo, r, x).id,
  sinOleadas: () => { if (G) { G.descanso = 1e9; G.plan = []; } },
  fuego: n => { if (G) { G.fuego = n; hud(true); } return G?.fuego; },
  pregunta: () => G?.preg ? {tipo: G.preg.tipo, k: G.preg.q?.k, o: G.preg.q?.o} : null,
  responder, masFuego, calcular, ganar: () => { if (G) { fin(true); pantalla(); } }, perder: () => { if (G) { fin(false); pantalla(); } },
  stop: () => { cancelAnimationFrame(raf); raf = 0; }, start: () => { if (!raf && G && G.fase !== "fin") { ultimo = 0; raf = requestAnimationFrame(bucle); } }
};
window.LYADragones = {isDragones, render, tile, tab: () => t("tab"), _};
})();
