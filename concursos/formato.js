/* Concursos: formato de texto para crear un concurso pegando lo que escribe una IA (o a mano).
   Lo usan concursos/concursos.js (navegador, window.LYAFormatoConcurso) y las pruebas (node, module.exports).

   Formato (en español; también entiende las palabras en inglés y catalán):
     TÍTULO: Los volcanes
     ---
     PREGUNTA: ¿Qué sale de un volcán en erupción?
     A) Lava
     B) Nieve
     C) Agua
     D) Arena
     CORRECTA: A
     TIEMPO: 20
     ---
   - De 2 a 4 respuestas por pregunta (A-D). Verdadero/falso = 2 respuestas.
   - TIEMPO (segundos) es opcional: 20 si no se pone. Entre 5 y 120.
   - Tolera lo que suelen añadir las IA: ```bloques```, **negritas**, «1.» delante de la pregunta,
     «a.» o «(a)» en las respuestas, «Respuesta correcta: b)», o un * / ✅ al lado de la correcta.
   Preguntas de escribir (sin opciones): en vez de A) B) C) D) y CORRECTA,
     TIPO: ESCRIBIR UNA PALABRA   (o ESCRIBIR UN NÚMERO)
     SOLUCIÓN: Madrid | madrid de españa   (hasta 4 que valen, separadas por |)
   En el concurso: {p, w: "palabra" | "numero", r: [respuestas que valen], s}. Se corrige con coincide(), que no tiene en
   cuenta mayúsculas, tildes, espacios ni signos de puntuación; en los números da igual coma o punto (2,5 = 2.5), el signo
   − o -, los puntos de miles, las fracciones (3/4 = 0,75) y una unidad al final (12 €). */
(function (raiz) {
const LIM = {preguntas: 40, pregunta: 200, respuesta: 90, titulo: 80, tMin: 5, tMax: 120, tDef: 20};
const LETRAS = "ABCD";

const limpia = s => String(s || "").replace(/\*\*|__|`/g, "").replace(/[ \t ]+/g, " ").trim();
const corta = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);
const sinTildes = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase();

const RE_TIT = /^(?:#+\s*)?(?:t[ií]tulo|title|t[ií]tol|nombre del concurso|concurso|quiz)\s*[:：]\s*(.+)$/i;
const RE_PREG = /^(?:#+\s*)?(?:(?:pregunta|question|q|p)\s*\d*\s*[:：.)-]\s*|\d{1,2}\s*[.)：:-]\s+)(.+)$/i;
const RE_OPC = /^[(\[]?([A-Da-d])[)\].:：-]\s*(.+)$/;
const RE_COR = /^(?:respuesta\s+correcta|respuesta|correcta|correct\s+answer|correct|answer|resposta\s+correcta|resposta|correcte)\s*[:：]\s*\(?([A-Da-d])\b/i;
const RE_TIEMPO = /^(?:tiempo|time|temps|segundos|seconds|segons)\s*[:：]\s*(\d{1,3})/i;
const RE_MARCA = /\s*(?:\(\s*correcta\s*\)|\(\s*correct\s*\)|\(\s*correcte\s*\)|✅|✔️?|☑️?|\*)\s*$/i;
const RE_MARCA_INI = /^(?:✅|✔️?|\*)\s*/;
const RE_TIPO = /^(?:tipo|type|tipus)\s*[:：]\s*(.+)$/i;
const RE_SOL = /^(?:soluci[oó]n?|solution)\s*[:：]\s*(.+)$/i;
const tipoDe = x => /n[uú]mero|number|nombre/i.test(x) ? "numero" : /escrib|write|escriu|palabra|word|paraula|texto|text/i.test(x) ? "palabra" : null;

/* ---------- respuestas escritas: comparar sin ser tiquismiquis ---------- */
const TIPOS_W = ["palabra", "numero"];
/* minúsculas, sin tildes, sin signos de puntuación, espacios de uno en uno (la coma o el punto entre cifras queda como «.») */
const normaliza = s => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
  .replace(/[\u2212\u2012\u2013\u2014]/g, "-").replace(/(\d)\s*[.,]\s*(?=\d)/g, "$1\u2027")
  .replace(/[«»"“”'‘’`´.,;:!¡?¿()\[\]{}…*_]/g, " ").replace(/\s+/g, " ").trim().replace(/\u2027/g, ".");
/* los números que puede querer decir un texto: «1.000» → [1, 1000]; «2,5» → [2.5]; «3/4» → [0.75]; «12 €» → [12] */
function valores(s) {
  let x = String(s ?? "").replace(/[\u2212\u2012\u2013\u2014]/g, "-").replace(/[\u00a0\u202f]/g, " ").trim()
    .replace(/^[a-z]\s*=\s*/i, "").replace(/\s*(?:%|€|\$|£|º|°|ª|[a-zA-Zµ²³]+\.?)+$/, "").trim();
  x = x.replace(/(\d)\s+(?=\d{3}(?!\d))/g, "$1").replace(/\s+/g, "");
  const fr = x.match(/^([+-]?\d+)\/(\d+)$/);
  if (fr) return +fr[2] ? [+fr[1] / +fr[2]] : [];
  const m = x.match(/^([+-]?)(\d*(?:[.,]\d+)*)$/);
  if (!m || !/\d/.test(m[2])) return [];
  const sg = m[1] === "-" ? -1 : 1, b = m[2], seps = b.match(/[.,]/g) || [], out = [];
  const num = t => { const v = sg * Number(t); if (Number.isFinite(v)) out.push(v); };
  if (!seps.length) num(b);
  else if (new Set(seps).size === 2) { const k = Math.max(b.lastIndexOf("."), b.lastIndexOf(",")); num(b.slice(0, k).replace(/[.,]/g, "") + "." + b.slice(k + 1)); }
  else {
    const g = b.split(/[.,]/);
    if (g.length === 2) { if (g[0] || g[1]) num((g[0] || "0") + "." + g[1]); if (g[0] && g[1].length === 3) num(g[0] + g[1]); }
    else if (g[0] && g.slice(1).every(x2 => x2.length === 3)) num(g.join(""));
  }
  return out;
}
const igualN = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b));
/* ¿vale lo que ha escrito? q = {w, r} */
function coincide(q, txt) {
  if (!q || !Array.isArray(q.r) || !String(txt ?? "").trim()) return false;
  if (q.w === "numero") { const vs = valores(txt); return vs.length > 0 && q.r.some(r => valores(r).some(b => vs.some(a => igualN(a, b)))); }
  const n = normaliza(txt); if (!n) return false;
  return q.r.some(r => { const b = normaliza(r); return !!b && (b === n || b.replace(/ /g, "") === n.replace(/ /g, "")); });
}
/* el número que hay en una respuesta de opciones (para pasarla a «escribir un número»): «−12,5 €» → «-12,5» */
function numeroDe(t) {
  const m = String(t ?? "").replace(/[\u2212\u2012\u2013\u2014]/g, "-").match(/[+-]?\d+(?:[.,]\d+)*(?:\s*\/\s*\d+)?/);
  return m ? m[0].replace(/\s+/g, "") : "";
}

/* texto → {titulo, preguntas: [{p, o: [...], c, s}], avisos: [...]} */
function leer(texto) {
  const lineas = String(texto || "").replace(/\r/g, "").split("\n").map(limpia);
  let titulo = "", suelto = "", act = null; const preguntas = [], avisos = [];
  const cerrar = () => {
    if (!act) return;
    const n = preguntas.length + 1;
    if (act.w) {
      const r = act.r.map(x => corta(x, LIM.respuesta)).filter(x => x && (act.w !== "numero" || valores(x).length));
      if (!r.length) avisos.push({n, k: "sinsol", p: act.p});
      else preguntas.push({p: corta(act.p, LIM.pregunta), w: act.w, r, s: act.s});
    }
    else if (act.o.length < 2) avisos.push({n, k: "pocas", p: act.p});
    else if (act.c < 0 || act.c >= act.o.length) avisos.push({n, k: "sincorrecta", p: act.p});
    else preguntas.push({p: corta(act.p, LIM.pregunta), o: act.o.map(o => corta(o, LIM.respuesta)), c: act.c, s: act.s});
    act = null;
  };
  for (let l of lineas) {
    if (!l || /^(-{3,}|={3,}|_{3,}|```.*)$/.test(l)) continue;
    let m;
    if (!act && !preguntas.length && (m = l.match(RE_TIT))) { titulo = corta(limpia(m[1]), LIM.titulo); continue; }
    if ((m = l.match(RE_TIPO))) { if (act) act.w = tipoDe(m[1]); continue; }
    if ((m = l.match(RE_SOL))) { if (act) act.r = [...new Set(m[1].split("|").map(limpia).filter(Boolean))].slice(0, 4); continue; }
    if ((m = l.match(RE_COR))) { if (act) act.c = LETRAS.indexOf(m[1].toUpperCase()); continue; }
    if ((m = l.match(RE_TIEMPO))) { if (act) act.s = Math.min(LIM.tMax, Math.max(LIM.tMin, +m[1])); continue; }
    if ((m = l.match(RE_OPC)) && act && !act.cerrada) {
      let txt = m[2], marcada = false;
      if (RE_MARCA.test(txt)) { txt = txt.replace(RE_MARCA, ""); marcada = true; }
      const i = LETRAS.indexOf(m[1].toUpperCase());
      if (i === act.o.length && i < 4) { act.o.push(limpia(txt)); if (marcada && act.c < 0) act.c = i; }
      continue;
    }
    if (RE_MARCA_INI.test(l) && act && (m = l.replace(RE_MARCA_INI, "").match(RE_OPC))) {
      const i = LETRAS.indexOf(m[1].toUpperCase());
      if (i === act.o.length && i < 4) { act.o.push(limpia(m[2])); act.c = i; }
      continue;
    }
    if ((m = l.match(RE_PREG))) { cerrar(); act = {p: limpia(m[1]), o: [], c: -1, s: LIM.tDef, w: null, r: []}; continue; }
    /* una línea suelta: si aún no hay respuestas, es la continuación de la pregunta */
    if (act && !act.o.length) act.p = (act.p + " " + l).trim();
    else if (!act && !preguntas.length && !suelto && l.length <= LIM.titulo && !/[?¿:]$/.test(l) && !/[?¿]/.test(l)) suelto = l.replace(/^#+\s*/, "");
  }
  cerrar();
  if (!titulo) titulo = corta(suelto, LIM.titulo);
  return {titulo, preguntas: preguntas.slice(0, LIM.preguntas), avisos, demasiadas: preguntas.length > LIM.preguntas};
}

/* concurso → texto en el formato (para copiar, editar o pasar a otro aparato) */
/* las palabras del formato en cada idioma (leer() entiende las tres) */
const PAL = {es: {tit: "TÍTULO", preg: "PREGUNTA", cor: "CORRECTA", tiempo: "TIEMPO", tipo: "TIPO", sol: "SOLUCIÓN", palabra: "ESCRIBIR UNA PALABRA", numero: "ESCRIBIR UN NÚMERO"},
  en: {tit: "TITLE", preg: "QUESTION", cor: "CORRECT", tiempo: "TIME", tipo: "TYPE", sol: "SOLUTION", palabra: "WRITE A WORD", numero: "WRITE A NUMBER"},
  ca: {tit: "TÍTOL", preg: "PREGUNTA", cor: "CORRECTA", tiempo: "TEMPS", tipo: "TIPUS", sol: "SOLUCIÓ", palabra: "ESCRIURE UNA PARAULA", numero: "ESCRIURE UN NOMBRE"}};
function escribir(c, ui) {
  const W = PAL[ui] || PAL.es;
  const out = [`${W.tit}: ${c.titulo || ""}`];
  for (const q of c.preguntas || []) {
    out.push("---", `${W.preg}: ${q.p}`);
    if (q.w) { out.push(`${W.tipo}: ${W[q.w] || W.palabra}`, `${W.sol}: ${(q.r || []).join(" | ")}`, `${W.tiempo}: ${q.s || LIM.tDef}`); continue; }
    q.o.forEach((o, i) => out.push(`${LETRAS[i]}) ${o}`));
    out.push(`${W.cor}: ${LETRAS[q.c]}`, `${W.tiempo}: ${q.s || LIM.tDef}`);
  }
  out.push("---");
  return out.join("\n");
}

/* el prompt que se copia a cualquier IA (ChatGPT, Claude, Gemini, Copilot…), en el idioma de la web del profe (op.ui: es, en, ca) */
const IDIOMAS = {es: "español", en: "inglés (English)", ca: "catalán (català)", fr: "francés", de: "alemán", it: "italiano", pt: "portugués"};
const IDIOMAS_EN = {es: "Spanish (español)", en: "English", ca: "Catalan (català)", fr: "French", de: "German", it: "Italian", pt: "Portuguese"};
const IDIOMAS_CA = {es: "castellà (español)", en: "anglès (English)", ca: "català", fr: "francès", de: "alemany", it: "italià", pt: "portuguès"};
const PROMPT = {
  es: {idioma: l => `en ${IDIOMAS[l]}`, mismo: "en el mismo idioma que el texto o la foto", nivel: x => `\n- Nivel de los alumnos: ${x}. Adapta el vocabulario y la dificultad.`, tema: x => `\n- Tema o instrucciones extra: ${x}`,
    vf: "\n- Puedes incluir alguna pregunta de verdadero/falso (solo A) Verdadero y B) Falso).",
    cuerpo: (n, idioma, extra) => `Eres un profesor que prepara un concurso de preguntas para su clase.

Te voy a pasar un texto o una foto (por ejemplo, la página de un libro). Léelo con atención y crea ${n} preguntas tipo test sobre su contenido.

Reglas:
- Escribe las preguntas y las respuestas ${idioma}.
- Cada pregunta tiene 4 respuestas (A, B, C, D) y solo UNA es correcta.
- Las respuestas incorrectas deben ser creíbles, no absurdas.
- Cambia de sitio la correcta: que no sea siempre la misma letra.
- Preguntas cortas (máximo 200 caracteres) y respuestas cortas (máximo 90 caracteres), porque se leen en un móvil.
- TIEMPO son los segundos para contestar: 20 normalmente, 30 si la pregunta es larga o difícil.${extra}
- Usa SOLO la información del texto o de la foto. Si no puedes leer bien la foto, dímelo en vez de inventar.

Responde ÚNICAMENTE con el concurso dentro de un bloque de código, sin explicaciones ni negritas, con este formato EXACTO:`,
    plantilla: ["(un título corto para el concurso)", "(texto de la pregunta {i})", "(respuesta)", "(letra de la correcta: A, B, C o D)"],
    fin: n => `(y así hasta la pregunta ${n}).\n\nAquí tienes el texto o la foto:`},
  en: {idioma: l => `in ${IDIOMAS_EN[l]}`, mismo: "in the same language as the text or the photo", nivel: x => `\n- Students' level: ${x}. Adapt the vocabulary and the difficulty.`, tema: x => `\n- Topic or extra instructions: ${x}`,
    vf: "\n- You may include some true/false questions (only A) True and B) False).",
    cuerpo: (n, idioma, extra) => `You are a teacher preparing a quiz for your class.

I'm going to give you a text or a photo (for example, a page from a textbook). Read it carefully and write ${n} multiple-choice questions about its content.

Rules:
- Write the questions and the answers ${idioma}.
- Each question has 4 answers (A, B, C, D) and only ONE is correct.
- The wrong answers must be believable, not silly.
- Move the correct answer around: not always the same letter.
- Short questions (200 characters max) and short answers (90 characters max), because they are read on a phone.
- TIME is the seconds to answer: 20 normally, 30 if the question is long or hard.${extra}
- Use ONLY the information in the text or the photo. If you can't read the photo well, tell me instead of making things up.

Reply ONLY with the quiz inside a code block, with no explanations or bold text, in this EXACT format:`,
    plantilla: ["(a short title for the quiz)", "(text of question {i})", "(answer)", "(letter of the correct one: A, B, C or D)"],
    fin: n => `(and so on until question ${n}).\n\nHere is the text or the photo:`},
  ca: {idioma: l => `en ${IDIOMAS_CA[l]}`, mismo: "en la mateixa llengua que el text o la foto", nivel: x => `\n- Nivell dels alumnes: ${x}. Adapta el vocabulari i la dificultat.`, tema: x => `\n- Tema o instruccions extra: ${x}`,
    vf: "\n- Pots incloure alguna pregunta de vertader/fals (només A) Vertader i B) Fals).",
    cuerpo: (n, idioma, extra) => `Ets un professor que prepara un concurs de preguntes per a la seva classe.

Et passaré un text o una foto (per exemple, la pàgina d'un llibre). Llegeix-lo amb atenció i crea ${n} preguntes tipus test sobre el seu contingut.

Regles:
- Escriu les preguntes i les respostes ${idioma}.
- Cada pregunta té 4 respostes (A, B, C, D) i només UNA és correcta.
- Les respostes incorrectes han de ser creïbles, no absurdes.
- Canvia de lloc la correcta: que no sigui sempre la mateixa lletra.
- Preguntes curtes (màxim 200 caràcters) i respostes curtes (màxim 90 caràcters), perquè es llegeixen en un mòbil.
- TEMPS són els segons per contestar: 20 normalment, 30 si la pregunta és llarga o difícil.${extra}
- Fes servir NOMÉS la informació del text o de la foto. Si no pots llegir bé la foto, digues-m'ho en lloc d'inventar.

Respon ÚNICAMENT amb el concurs dins d'un bloc de codi, sense explicacions ni negretes, amb aquest format EXACTE:`,
    plantilla: ["(un títol curt per al concurs)", "(text de la pregunta {i})", "(resposta)", "(lletra de la correcta: A, B, C o D)"],
    fin: n => `(i així fins a la pregunta ${n}).\n\nAquí tens el text o la foto:`}
};
function prompt(op = {}) {
  const ui = PROMPT[op.ui] ? op.ui : "es", P = PROMPT[ui], W = PAL[ui];
  const n = Math.min(LIM.preguntas, Math.max(3, +op.n || 10));
  const idioma = op.idioma && IDIOMAS[op.idioma] ? P.idioma(op.idioma) : P.mismo;
  const extra = (op.nivel ? P.nivel(op.nivel) : "") + (op.tema ? P.tema(op.tema) : "") + (op.vf ? P.vf : "");
  const [pt, pp, pr, pc] = P.plantilla;
  const preg = i => [`${W.preg}: ${pp.replace("{i}", i)}`, ...(i === 1 ? ["A", "B", "C", "D"].map(l => `${l}) ${pr}`) : ["A) …", "B) …", "C) …", "D) …"]), `${W.cor}: ${i === 1 ? pc : "…"}`, `${W.tiempo}: 20`, "---"].join("\n");
  return `${P.cuerpo(n, idioma, extra)}

\`\`\`
${W.tit}: ${pt}
---
${preg(1)}
${preg(2)}
\`\`\`

${P.fin(n)}`;
}

/* comprueba un concurso que llega como objeto (servidor y editor) → objeto limpio o null */
function validar(c) {
  if (!c || typeof c !== "object") return null;
  const titulo = corta(limpia(c.titulo), LIM.titulo);
  const preguntas = (Array.isArray(c.preguntas) ? c.preguntas : []).slice(0, LIM.preguntas).map(q => {
    if (!q || typeof q !== "object") return null;
    if (q.w != null) return escrita(q, limpia, corta);
    if (!Array.isArray(q.o)) return null;
    const p = corta(limpia(q.p), LIM.pregunta), o = q.o.slice(0, 4).map(x => corta(limpia(x), LIM.respuesta));
    const c2 = Number.isInteger(q.c) ? q.c : -1, s = Math.min(LIM.tMax, Math.max(LIM.tMin, Math.round(+q.s || LIM.tDef)));
    if (!p || o.length < 2 || o.some(x => !x) || c2 < 0 || c2 >= o.length) return null;
    return {p, o, c: c2, s};
  });
  if (!titulo || !preguntas.length || preguntas.some(q => !q)) return null;
  return {titulo, preguntas};
}

/* una pregunta de escribir (la usan validar() de aquí y la de api/concursos.js) → {p, w, r, s} o null */
function escrita(q, limpiaF, cortaF) {
  if (!TIPOS_W.includes(q.w) || !Array.isArray(q.r)) return null;
  const p = cortaF(limpiaF(q.p), LIM.pregunta), s = Math.min(LIM.tMax, Math.max(LIM.tMin, Math.round(+q.s || LIM.tDef)));
  const r = [...new Set(q.r.slice(0, 4).map(x => cortaF(limpiaF(x), LIM.respuesta)))];
  if (!p || !r.length || r.some(x => !x || (q.w === "numero" && !valores(x).length))) return null;
  return {p, w: q.w, r, s};
}

/* puntos de una respuesta correcta: 500 por acertar + hasta 500 por rapidez (de 10 en 10) */
const puntos = (ms, s) => Math.round((500 + 500 * Math.max(0, 1 - ms / (s * 1000))) / 10) * 10;

const API = {leer, escribir, prompt, validar, puntos, LIM, LETRAS, sinTildes, normaliza, valores, coincide, numeroDe, escrita, TIPOS_W};
if (typeof module !== "undefined" && module.exports) module.exports = API;
else raiz.LYAFormatoConcurso = API;
})(typeof window !== "undefined" ? window : globalThis);
