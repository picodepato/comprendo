/* Vídeos con preguntas: «✨ Proponer preguntas con IA» (sin API de IA, igual que en los concursos).
   1. La web trae los subtítulos del vídeo con sus tiempos (api/canciones?v=…&yt=1). Si YouTube no los da,
      el profe pega la transcripción (en YouTube: «…más» → «Mostrar transcripción», copiar).
   2. Arma un prompt con la transcripción para copiar en cualquier IA (ChatGPT, Claude, Gemini, Copilot…).
   3. Se pega la respuesta y cada pregunta va a su segundo (MOMENTO), ajustado al final de la frase de los subtítulos.
   Lo usa videos/videos.js (window.LYAVideosIA). Pruebas: qa/prueba-videos-ia.mjs. */
(function (raiz) {
const F = () => raiz.LYAFormatoConcurso || (typeof require !== "undefined" ? require("../concursos/formato.js") : null);
const mmss = s => { s = Math.max(0, Math.floor(+s || 0)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = String(s % 60).padStart(2, "0"); return h ? `${h}:${String(m).padStart(2, "0")}:${x}` : `${m}:${x}`; };
const aSeg = s => String(s).split(":").map(Number).reduce((a, n) => a * 60 + n, 0);
const ENT = {amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " "};
const limpiar = x => String(x || "").replace(/<[^>]+>/g, "").replace(/&(#\d+|#x[0-9a-f]+|\w+);/gi, (m, e) => e[0] === "#" ? String.fromCodePoint(e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : +e.slice(1)) : ENT[e.toLowerCase()] ?? m).replace(/\[(?:música|music|música|aplausos|applause|risas|laughter)\]/gi, "").replace(/\s+/g, " ").trim();

/* transcripción pegada → [{t, d, x}]. Entiende SRT/VTT, «[1:23] texto», «1:23 texto» y la de YouTube (el tiempo en su línea y el texto debajo) */
function transcripcion(txt) {
  const L = [], ls = String(txt || "").replace(/\r/g, "").split("\n").map(l => l.trim());
  const RE_SRT = /^(\d{1,2}:)?(\d{1,2}):(\d{2})[.,]\d{1,3}\s*-->\s*(\d{1,2}:)?(\d{1,2}):(\d{2})/;
  const RE_T = /^\[?\(?((?:\d{1,2}:)?\d{1,2}:\d{2})\)?\]?\s*[-–:]?\s*(.*)$/;
  for (let i = 0; i < ls.length; i++) {
    const l = ls[i]; let m;
    if (!l || /^WEBVTT|^\d+$/.test(l)) continue;
    if ((m = l.match(RE_SRT))) {
      const t = (+(m[1] || "0:").slice(0, -1)) * 3600 + +m[2] * 60 + +m[3], f = (+(m[4] || "0:").slice(0, -1)) * 3600 + +m[5] * 60 + +m[6];
      const x = []; while (i + 1 < ls.length && ls[i + 1]) x.push(ls[++i]);
      if (x.length) L.push({t, d: Math.max(0, f - t), x: limpiar(x.join(" "))});
      continue;
    }
    if ((m = l.match(RE_T))) {
      let x = m[2];
      if (!x) { const y = []; while (i + 1 < ls.length && ls[i + 1] && !RE_T.test(ls[i + 1])) y.push(ls[++i]); x = y.join(" "); }
      x = limpiar(x); if (x) L.push({t: aSeg(m[1]), d: 0, x});
      continue;
    }
    if (L.length) L[L.length - 1].x += " " + limpiar(l);  /* una línea sin tiempo: sigue la frase anterior */
  }
  L.sort((a, b) => a.t - b.t);
  for (let i = 0; i < L.length; i++) if (!L[i].d) L[i].d = Math.min(8, Math.max(1, ((L[i + 1] || {}).t ?? L[i].t + 4) - L[i].t));
  return L.filter(l => l.x);
}

/* subtítulos → texto corto para el prompt: frases juntas en trozos de unos 10 s, «[m:ss] texto» */
function textoPrompt(subs) {
  const out = []; let act = null;
  for (const s of subs) {
    const x = limpiar(s.x); if (!x) continue;
    if (act && s.t - act.t < 10 && act.x.length + x.length < 220) act.x += " " + x;
    else { if (act) out.push(act); act = {t: s.t, x}; }
  }
  if (act) out.push(act);
  return out.map(a => `[${mmss(a.t)}] ${a.x}`).join("\n");
}

/* el prompt, en el idioma de la web del profe (op.ui: es, en, ca); leer() entiende las palabras del formato en los tres */
const IDIOMAS = {es: "español", en: "inglés (English)", ca: "catalán (català)", fr: "francés", de: "alemán", it: "italiano", pt: "portugués"};
const IDIOMAS_EN = {es: "Spanish (español)", en: "English", ca: "Catalan (català)", fr: "French", de: "German", it: "Italian", pt: "Portuguese"};
const IDIOMAS_CA = {es: "castellà (español)", en: "anglès (English)", ca: "català", fr: "francès", de: "alemany", it: "italià", pt: "portuguès"};
const PROMPT = {
  es: {W: ["TÍTULO", "MOMENTO", "PREGUNTA", "CORRECTA"], idioma: l => `en ${IDIOMAS[l]}`, mismo: "en el mismo idioma que el vídeo", nivel: x => `\n- Nivel de los alumnos: ${x}. Adapta el vocabulario y la dificultad.`, extra: x => `\n- Instrucciones extra: ${x}`,
    plantilla: ["(un título corto)", "(texto de la pregunta)", "(respuesta)", "(letra de la correcta)"], fin: "Transcripción:",
    cuerpo: (n, tit, idioma, extra) => `Eres un profesor que prepara un vídeo con preguntas para su clase: el vídeo se para en cada pregunta y los alumnos contestan antes de seguir viéndolo.

Te paso la transcripción del vídeo${tit ? ` «${tit}»` : ""}, con el minuto de cada frase entre corchetes. Crea ${n} preguntas tipo test sobre lo que se dice en el vídeo, repartidas a lo largo de todo el vídeo y en orden.

Reglas:
- MOMENTO es el minuto en que el vídeo YA ha dicho la respuesta: copia el tiempo de la línea de la transcripción donde se dice (formato m:ss). Nunca pongas una pregunta antes de que el vídeo dé la respuesta.
- Deja al menos 20 segundos entre una pregunta y la siguiente.
- Escribe las preguntas y las respuestas ${idioma}.
- Cada pregunta tiene 3 o 4 respuestas y solo UNA es correcta. Las incorrectas deben ser creíbles. Cambia de sitio la correcta.
- Preguntas cortas (máximo 200 caracteres) y respuestas cortas (máximo 90 caracteres), porque se leen en un móvil.${extra}
- Usa SOLO lo que se dice en la transcripción. No inventes.

Responde ÚNICAMENTE con las preguntas dentro de un bloque de código, sin explicaciones ni negritas, con este formato EXACTO:`},
  en: {W: ["TITLE", "TIMESTAMP", "QUESTION", "CORRECT"], idioma: l => `in ${IDIOMAS_EN[l]}`, mismo: "in the same language as the video", nivel: x => `\n- Students' level: ${x}. Adapt the vocabulary and the difficulty.`, extra: x => `\n- Extra instructions: ${x}`,
    plantilla: ["(a short title)", "(text of the question)", "(answer)", "(letter of the correct one)"], fin: "Transcript:",
    cuerpo: (n, tit, idioma, extra) => `You are a teacher preparing a video with questions for your class: the video stops at each question and the students answer before they keep watching.

Here is the transcript of the video${tit ? ` “${tit}”` : ""}, with the minute of each sentence in square brackets. Write ${n} multiple-choice questions about what is said in the video, spread across the whole video and in order.

Rules:
- TIMESTAMP is the minute when the video HAS ALREADY said the answer: copy the time of the transcript line where it is said (m:ss format). Never put a question before the video gives the answer.
- Leave at least 20 seconds between one question and the next.
- Write the questions and the answers ${idioma}.
- Each question has 3 or 4 answers and only ONE is correct. The wrong ones must be believable. Move the correct one around.
- Short questions (200 characters max) and short answers (90 characters max), because they are read on a phone.${extra}
- Use ONLY what is said in the transcript. Don't make things up.

Reply ONLY with the questions inside a code block, with no explanations or bold text, in this EXACT format:`},
  ca: {W: ["TÍTOL", "MOMENT", "PREGUNTA", "CORRECTA"], idioma: l => `en ${IDIOMAS_CA[l]}`, mismo: "en la mateixa llengua que el vídeo", nivel: x => `\n- Nivell dels alumnes: ${x}. Adapta el vocabulari i la dificultat.`, extra: x => `\n- Instruccions extra: ${x}`,
    plantilla: ["(un títol curt)", "(text de la pregunta)", "(resposta)", "(lletra de la correcta)"], fin: "Transcripció:",
    cuerpo: (n, tit, idioma, extra) => `Ets un professor que prepara un vídeo amb preguntes per a la seva classe: el vídeo s'atura a cada pregunta i els alumnes contesten abans de continuar mirant-lo.

Et passo la transcripció del vídeo${tit ? ` «${tit}»` : ""}, amb el minut de cada frase entre claudàtors. Crea ${n} preguntes tipus test sobre el que es diu al vídeo, repartides al llarg de tot el vídeo i en ordre.

Regles:
- MOMENT és el minut en què el vídeo JA ha dit la resposta: copia el temps de la línia de la transcripció on es diu (format m:ss). No posis mai una pregunta abans que el vídeo doni la resposta.
- Deixa almenys 20 segons entre una pregunta i la següent.
- Escriu les preguntes i les respostes ${idioma}.
- Cada pregunta té 3 o 4 respostes i només UNA és correcta. Les incorrectes han de ser creïbles. Canvia de lloc la correcta.
- Preguntes curtes (màxim 200 caràcters) i respostes curtes (màxim 90 caràcters), perquè es llegeixen en un mòbil.${extra}
- Fes servir NOMÉS el que es diu a la transcripció. No t'inventis res.

Respon ÚNICAMENT amb les preguntes dins d'un bloc de codi, sense explicacions ni negretes, amb aquest format EXACTE:`}
};
function prompt(op = {}) {
  const P = PROMPT[op.ui] || PROMPT.es, [wt, wm, wp, wc] = P.W, [pt, pp, pr, pc] = P.plantilla;
  const n = Math.min(20, Math.max(3, +op.n || 8));
  const idioma = op.idioma && IDIOMAS[op.idioma] ? P.idioma(op.idioma) : P.mismo;
  const extra = (op.nivel ? P.nivel(op.nivel) : "") + (op.extra ? P.extra(op.extra) : "");
  return `${P.cuerpo(n, op.titulo, idioma, extra)}

\`\`\`
${wt}: ${pt}
---
${wm}: 1:23
${wp}: ${pp}
A) ${pr}
B) ${pr}
C) ${pr}
D) ${pr}
${wc}: ${pc}
---
${wm}: 2:05
${wp}: …
A) …
B) …
C) …
${wc}: …
---
\`\`\`

${P.fin}
${op.texto || ""}`;
}

/* respuesta de la IA → {titulo, preguntas: [{t, p, o, c, s}], sinMomento: n, avisos}. subs (opcional) ajusta cada momento al final de su frase */
const RE_MOM = /^[\s*#_`>-]*(?:momento|minuto|moment|timestamp|time ?stamp|minute|time in (?:the )?video|tiempo del v[ií]deo)[\s*_]*[:：][\s*_]*\[?\(?((?:\d{1,2}:)?\d{1,2}:\d{2})/i;
function leer(texto, subs, durac) {
  const ls = String(texto || "").replace(/\r/g, "").split("\n");
  const trozos = [{t: null, ls: []}];
  for (const l of ls) { const m = l.match(RE_MOM); if (m) trozos.push({t: aSeg(m[1]), ls: []}); else trozos[trozos.length - 1].ls.push(l); }
  const fmt = F(), todo = fmt.leer(texto), preguntas = [], avisos = [...todo.avisos];
  let sinMomento = 0;
  if (trozos.length === 1) {
    /* sin MOMENTO: se busca un «1:23» en la pregunta; si no, se reparten por el vídeo */
    todo.preguntas.forEach((q, i) => {
      const m = q.p.match(/[(\[]?\b((?:\d{1,2}:)?\d{1,2}:\d{2})\b[)\]]?/);
      let t = m ? aSeg(m[1]) : null;
      if (t == null) { sinMomento++; t = durac ? Math.round(durac * (i + 1) / (todo.preguntas.length + 1)) : (i + 1) * 30; }
      preguntas.push({...q, p: m ? q.p.replace(m[0], "").replace(/\s+/g, " ").trim() : q.p, t});
    });
  } else {
    for (const tr of trozos.slice(1)) {
      const r = fmt.leer(tr.ls.join("\n"));
      r.preguntas.forEach((q, i) => preguntas.push({...q, t: tr.t + i}));
    }
  }
  if (subs && subs.length) for (const q of preguntas) {
    /* al final de la frase que empieza en ese momento (la IA copia el inicio de la línea) */
    let k = -1; for (let i = 0; i < subs.length; i++) if (subs[i].t <= q.t + 0.5) k = i; else break;
    if (k >= 0) { const s = subs[k]; let fin = s.t + Math.min(8, s.d || 3); while (k + 1 < subs.length && subs[k + 1].t < fin && subs[k + 1].t - s.t < 8) fin = Math.max(fin, subs[++k].t + Math.min(4, subs[k].d || 2)); q.t = Math.max(q.t, Math.round(fin * 10) / 10); }
  }
  if (durac) for (const q of preguntas) q.t = Math.min(q.t, Math.max(0, durac - 1));
  preguntas.sort((a, b) => a.t - b.t);
  return {titulo: todo.titulo, preguntas: preguntas.slice(0, 40), sinMomento, avisos};
}

const API = {transcripcion, textoPrompt, prompt, leer, mmss};
if (typeof module !== "undefined" && module.exports) module.exports = API;
else raiz.LYAVideosIA = API;
})(typeof window !== "undefined" ? window : globalThis);
