/* COMPRENDO · Rúbricas del cuaderno de clase (cuaderno/cuaderno.js la carga al abrir el cuaderno).
   - LISTAS: 10 rúbricas hechas para ESO. En el cuaderno se guardan solo por su id ("p:expo"…); si el profe cambia una,
     se guarda su copia en el cuaderno (CU.rub) con otro id.
   - Rúbrica = {id, n, niv: [{n, v}] ×4, crit: [{id, n, p (peso), d: [descriptor por nivel] ×4}]}.
     Niveles por defecto: Excelente 10 · Bien 7,5 · Suficiente 5 · Insuficiente 2,5 (el profe puede cambiar nombres y valores).
   - pedirIA(qué quiere el profe) → el texto para pegar en cualquier IA; leer(texto) → rúbrica (tolera markdown, números,
     «Excelente (10):», «Peso 30 %»…). Lo que se pega es solo texto: el cuaderno lo escapa siempre al pintarlo.
   En el navegador y en node (pruebas): globalThis.LYARubricas (o module.exports si se carga como CommonJS). */
(function (raiz) {
const NIV = () => [{n: "Excelente", v: 10}, {n: "Bien", v: 7.5}, {n: "Suficiente", v: 5}, {n: "Insuficiente", v: 2.5}];
const LIM = {crit: 10, nombre: 80, critN: 60, desc: 300, nivN: 20};
const r = (id, n, crit) => ({id: "p:" + id, n, niv: NIV(), crit: crit.map(([cn, p, ...d], i) => ({id: "k" + (i + 1), n: cn, p, d}))});

const LISTAS = [
  r("expo", "Exposición oral", [
    ["Contenido y dominio del tema", 35, "Explica el tema con datos correctos y bien elegidos, sin leer, y responde con seguridad a las preguntas.", "Explica el tema con datos correctos; consulta las notas a veces y responde a casi todas las preguntas.", "Explica lo básico del tema con algún error o lagunas; depende bastante de las notas.", "Información escasa o con errores importantes; lee casi todo y no sabe responder."],
    ["Organización", 20, "Presentación, desarrollo y conclusión claros; las ideas siguen un orden lógico y se enlazan bien.", "Tiene presentación, desarrollo y conclusión, con algún salto en el orden de las ideas.", "Se entiende la idea general, pero falta la introducción o la conclusión y el orden es irregular.", "Sin estructura: las ideas aparecen sueltas y cuesta seguir la exposición."],
    ["Expresión oral (voz, ritmo y vocabulario)", 25, "Voz clara y audible, ritmo adecuado, vocabulario preciso y propio del tema, sin muletillas.", "Se le oye y entiende bien; usa vocabulario adecuado con alguna muletilla o repetición.", "Se le entiende, pero habla muy deprisa o muy bajo, con vocabulario pobre o muchas muletillas.", "Cuesta oírle o entenderle; vocabulario muy pobre o inadecuado."],
    ["Lenguaje no verbal", 10, "Mira al público, postura abierta y gestos que acompañan lo que dice.", "Mira al público casi siempre y mantiene una postura correcta.", "Mira poco al público; postura rígida o algún gesto que distrae.", "No mira al público, da la espalda o se distrae y distrae a los demás."],
    ["Apoyo visual y tiempo", 10, "El apoyo visual es claro, con poco texto, y ayuda a entender; se ajusta al tiempo.", "Apoyo visual correcto, con algo de texto de más; se pasa o se queda corto por poco.", "Apoyo visual con mucho texto o poco cuidado; no se ajusta bien al tiempo.", "Sin apoyo visual o confuso; muy lejos del tiempo previsto."]]),
  r("leer", "Lectura en voz alta", [
    ["Pronunciación y vocalización", 30, "Pronuncia todas las palabras con claridad, también las difíciles.", "Pronuncia bien casi todas las palabras; algún error que corrige solo.", "Comete varios errores de pronunciación o se le entiende con esfuerzo en algunos momentos.", "Muchos errores; cambia, omite o inventa palabras y cuesta entenderle."],
    ["Entonación y expresividad", 30, "Entona según los signos (preguntas, exclamaciones) y da vida al texto y a los diálogos.", "Respeta los signos de entonación casi siempre; lectura algo plana en algunos momentos.", "Lectura monótona; respeta solo a veces la entonación de preguntas y exclamaciones.", "No tiene en cuenta los signos; lectura sin entonación que dificulta el sentido."],
    ["Pausas y puntuación", 20, "Hace las pausas de comas y puntos y agrupa bien las palabras.", "Respeta casi todas las pausas; alguna vez se salta una o para donde no toca.", "Se salta bastantes pausas o hace cortes que rompen las frases.", "Lee de corrido sin pausas o palabra por palabra."],
    ["Volumen y postura", 20, "Volumen adecuado para toda la clase, postura correcta y levanta la vista del texto.", "Se le oye bien; levanta poco la vista.", "Volumen bajo o irregular; a veces hay que pedirle que hable más alto.", "Casi no se le oye o tapa el texto y la cara."]]),
  r("fluidez", "Velocidad y fluidez lectora", [
    ["Velocidad (palabras por minuto)", 35, "Lee a la velocidad esperada para su curso o más rápido, sin perder exactitud.", "Lee algo por debajo de la velocidad esperada, pero con un ritmo constante.", "Lee bastante por debajo de lo esperado; ritmo lento.", "Lectura muy lenta, silabeando muchas palabras."],
    ["Exactitud", 30, "Casi ningún error: no omite, cambia ni añade palabras.", "Pocos errores y no cambian el sentido del texto.", "Varios errores que a veces cambian el sentido.", "Muchos errores que impiden entender el texto."],
    ["Fluidez (sin bloqueos ni repeticiones)", 20, "Lee de forma continua, sin bloqueos ni vueltas atrás.", "Alguna duda o repetición puntual.", "Bloqueos o repeticiones frecuentes.", "Se bloquea constantemente o vuelve atrás muchas veces."],
    ["Comprensión de lo leído", 15, "Resume el texto y responde bien a las preguntas, también a las de deducir.", "Responde bien a las preguntas de lo que dice el texto; le cuesta deducir.", "Recuerda solo algunas ideas sueltas del texto.", "No sabe explicar de qué trata el texto."]]),
  r("redac", "Redacción", [
    ["Adecuación a la tarea", 20, "Cumple todo lo que se pide (tema, tipo de texto, destinatario y extensión).", "Cumple casi todo lo que se pide, con algún aspecto menor sin tratar.", "Cumple solo en parte: se desvía del tema o no respeta el tipo de texto o la extensión.", "No responde a lo que se pide."],
    ["Coherencia y estructura", 25, "Ideas claras y ordenadas; introducción, desarrollo y cierre; párrafos bien definidos.", "Ideas ordenadas, con párrafos; algún salto o repetición.", "Ideas algo desordenadas; párrafos poco claros o sin cierre.", "Ideas sin orden ni párrafos; cuesta entender qué quiere decir."],
    ["Cohesión (conectores y puntuación)", 20, "Usa conectores variados y adecuados y puntúa correctamente.", "Usa conectores correctos aunque repetidos; algún error de puntuación.", "Pocos conectores (siempre «y», «pero») y bastantes errores de puntuación.", "Sin conectores; frases largas sin puntuar o frases sueltas."],
    ["Riqueza de vocabulario", 15, "Vocabulario variado y preciso, sin repeticiones ni coloquialismos.", "Vocabulario adecuado con alguna repetición.", "Vocabulario pobre y repetitivo, con algún coloquialismo.", "Vocabulario muy pobre o inadecuado para el texto."],
    ["Corrección gramatical y ortográfica", 20, "Sin errores o con alguno muy aislado.", "Pocos errores (tildes, alguna concordancia).", "Errores frecuentes de ortografía o gramática que no impiden entender el texto.", "Muchos errores que dificultan la lectura."]]),
  r("orto", "Ortografía y presentación", [
    ["Ortografía de letras", 30, "Ninguna falta de letras (b/v, g/j, h, ll/y…).", "1 o 2 faltas de letras.", "De 3 a 5 faltas de letras.", "Más de 5 faltas de letras."],
    ["Tildes", 20, "Pone bien todas las tildes.", "Olvida 1 o 2 tildes.", "Olvida o pone mal de 3 a 6 tildes.", "Casi no pone tildes o las pone al azar."],
    ["Puntuación y mayúsculas", 20, "Usa bien puntos, comas y mayúsculas.", "Algún error de puntuación o de mayúsculas.", "Errores frecuentes de puntuación o mayúsculas.", "No puntúa o usa las mayúsculas sin criterio."],
    ["Presentación y limpieza", 15, "Márgenes, título, sin tachones; muy limpio y ordenado.", "Limpio y ordenado, con algún tachón o margen irregular.", "Varios tachones o sin márgenes; cuesta un poco leerlo.", "Sucio, desordenado o arrugado."],
    ["Caligrafía (letra legible)", 15, "Letra clara y regular; se lee sin esfuerzo.", "Letra legible con alguna palabra poco clara.", "Letra irregular; hay que esforzarse para leer partes.", "Letra ilegible en gran parte."]]),
  r("grupo", "Trabajo en grupo", [
    ["Participación y responsabilidad", 30, "Hace su parte a tiempo y con calidad, y ayuda en lo que hace falta.", "Hace su parte a tiempo.", "Hace su parte con retraso o hay que recordárselo.", "No hace su parte o la hacen otros por él o ella."],
    ["Colaboración y respeto", 25, "Escucha, respeta las opiniones y anima al grupo; resuelve los desacuerdos dialogando.", "Escucha y respeta a los demás casi siempre.", "Le cuesta escuchar o aceptar otras ideas; algún conflicto.", "No respeta a los compañeros o genera conflictos que frenan al grupo."],
    ["Aportación de ideas", 20, "Propone ideas útiles y ayuda a mejorar las de los demás.", "Propone alguna idea útil.", "Aporta poco; casi siempre sigue lo que dicen otros.", "No aporta ideas."],
    ["Organización y uso del tiempo", 15, "Ayuda a repartir las tareas y a cumplir los plazos; aprovecha todo el tiempo.", "Cumple con la organización acordada y aprovecha casi todo el tiempo.", "Pierde tiempo a menudo o no sigue lo acordado.", "Pierde el tiempo y hace perderlo al grupo."],
    ["Resultado final", 10, "El producto del grupo es completo, cuidado y supera lo pedido.", "El producto es completo y correcto.", "El producto está incompleto o poco cuidado.", "No hay producto o es muy pobre."]]),
  r("cuaderno", "Cuaderno de clase", [
    ["Contenido completo", 35, "Están todas las actividades, apuntes y correcciones, con fecha.", "Faltan pocas actividades o algún apunte.", "Faltan bastantes actividades o apuntes.", "El cuaderno está casi vacío."],
    ["Corrección de errores", 25, "Corrige todas las actividades en otro color y anota las explicaciones.", "Corrige casi todas las actividades.", "Corrige solo algunas actividades.", "No corrige las actividades."],
    ["Orden y organización", 20, "Fechas, títulos y enunciados copiados; todo en su orden.", "Ordenado, con algún título o enunciado sin poner.", "Bastante desorden: hojas sueltas, sin fechas ni títulos.", "Totalmente desordenado."],
    ["Presentación y limpieza", 20, "Limpio, letra clara, márgenes y sin tachones.", "Limpio, con algún tachón.", "Varios tachones o letra poco cuidada.", "Sucio y difícil de leer."]]),
  r("proyecto", "Proyecto / investigación", [
    ["Búsqueda y uso de fuentes", 20, "Usa varias fuentes fiables, las contrasta y las cita bien.", "Usa varias fuentes fiables y las cita.", "Usa pocas fuentes, alguna poco fiable, o no las cita bien.", "Copia de una sola fuente o no cita."],
    ["Contenido y comprensión", 30, "Información correcta, completa y explicada con sus propias palabras; saca conclusiones.", "Información correcta y bastante completa, con sus palabras casi siempre.", "Información incompleta o con errores; partes copiadas.", "Información muy escasa, con errores graves o copiada entera."],
    ["Organización del trabajo", 20, "Índice, apartados claros, introducción y conclusión; todo bien relacionado.", "Apartados claros, con introducción y conclusión.", "Apartados poco claros o falta la introducción o la conclusión.", "Sin estructura."],
    ["Presentación y creatividad", 15, "Cuidado, original, con imágenes o esquemas que ayudan a entenderlo.", "Cuidado, con algún apoyo visual.", "Presentación poco cuidada o sin apoyos visuales.", "Descuidado y difícil de leer."],
    ["Plazos y proceso", 15, "Entrega a tiempo y cumple cada paso del proceso (borrador, revisión…).", "Entrega a tiempo, con algún paso del proceso sin cumplir.", "Entrega con retraso o se salta pasos del proceso.", "No entrega o entrega mucho más tarde."]]),
  r("problemas", "Resolución de problemas (mates)", [
    ["Comprensión del problema", 20, "Identifica los datos, lo que se pregunta y la información que sobra.", "Identifica los datos y lo que se pregunta.", "Identifica solo algunos datos o confunde lo que se pregunta.", "No entiende el problema."],
    ["Planteamiento y estrategia", 30, "Elige una estrategia adecuada y la explica (esquema, dibujo, operaciones o ecuación).", "Elige una estrategia adecuada, aunque no la explica del todo.", "Estrategia parcialmente correcta o incompleta.", "Sin estrategia o una que no sirve."],
    ["Cálculos", 25, "Todos los cálculos son correctos.", "Algún error de cálculo que no cambia el razonamiento.", "Varios errores de cálculo.", "Cálculos mayoritariamente incorrectos o sin hacer."],
    ["Solución y unidades", 15, "Da la solución con unidades, en una frase que responde a la pregunta.", "Da la solución con unidades, sin frase de respuesta.", "Da el número sin unidades o sin relacionarlo con la pregunta.", "No da solución."],
    ["Comprobación", 10, "Comprueba que la solución tiene sentido y lo explica.", "Comprueba la solución.", "Intenta comprobarla sin éxito.", "No la comprueba."]]),
  r("actitud", "Actitud, participación y esfuerzo", [
    ["Participación en clase", 30, "Participa a menudo, por iniciativa propia, con aportaciones que ayudan a la clase.", "Participa cuando se le pide y a veces por iniciativa propia.", "Participa poco, solo si se le pregunta.", "No participa aunque se le pregunte."],
    ["Esfuerzo y constancia", 30, "Trabaja todos los días, termina las tareas y busca mejorar.", "Trabaja casi todos los días y termina casi todas las tareas.", "Trabaja de forma irregular; deja tareas a medias.", "No trabaja ni termina las tareas."],
    ["Respeto y convivencia", 25, "Respeta siempre a compañeros, profes y normas; ayuda a los demás.", "Respeta a los demás y las normas casi siempre.", "A veces interrumpe o no respeta las normas.", "Falta al respeto o incumple las normas a menudo."],
    ["Material y puntualidad", 15, "Trae siempre el material y llega puntual.", "Casi siempre trae el material y llega puntual.", "Olvida el material o llega tarde a menudo.", "No trae el material casi nunca o llega tarde casi siempre."]]),
];

const limpia = s => String(s || "").replace(/\*\*|__|`/g, "").replace(/[ \t ]+/g, " ").trim();
const corta = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);
const sinT = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
/* nivel: nombre de los 4 (en español, inglés o valenciano), con su valor opcional entre paréntesis */
const NOMBRES = [["excelente", "excellent", "sobresaliente", "experto", "muy bien"], ["bien", "notable", "good", "be", "avanzado"], ["suficiente", "aceptable", "sufficient", "adequate", "basico", "en proceso"], ["insuficiente", "insufficient", "poor", "inicial", "mejorable", "no conseguido"]];
const numES = s => +String(s).replace(",", ".");

function pedirIA(que) {
  const q = limpia(que).slice(0, 600) || "una rúbrica para evaluar un trabajo de clase";
  return `Eres profe de Secundaria (ESO) en España. Crea una rúbrica de evaluación para: ${q}

Reglas:
- Entre 3 y 6 criterios. Cada criterio con un PESO (números enteros que sumen 100).
- Cada criterio con 4 niveles: EXCELENTE, BIEN, SUFICIENTE e INSUFICIENTE, con una frase concreta y observable para cada uno (máximo 30 palabras), adecuada a alumnos de ESO.
- Responde SOLO con este formato de texto, sin tablas, sin markdown y sin nada antes ni después:

RÚBRICA: (nombre corto de la rúbrica)
CRITERIO: (nombre del criterio)
PESO: (número)
EXCELENTE: (descriptor)
BIEN: (descriptor)
SUFICIENTE: (descriptor)
INSUFICIENTE: (descriptor)

(y así con cada criterio, empezando cada uno por CRITERIO:)`;
}

/* texto → {rub: {n, niv, crit}, avisos: [..]} (rub null si no sale ningún criterio) */
function leer(texto) {
  const lineas = String(texto || "").replace(/\r/g, "").split("\n").map(l => limpia(l).replace(/^(?:#+|>|[-*•·]|\d{1,2}[.)])\s*/, "").replace(/^\|\s*|\s*\|$/g, "").trim());
  let n = "", nEt = false, act = null; const crit = [], avisos = [], niv = NIV();
  const cierra = () => {
    if (!act) return;
    const d = act.d.map(x => corta(x || "", LIM.desc));
    if (!act.n) {} else if (d.filter(Boolean).length < 2) { if (!act.suelto || d.some(Boolean)) avisos.push(`El criterio «${corta(act.n, 40)}» no tiene niveles y no se ha añadido.`); }
    else crit.push({id: "k" + (crit.length + 1), n: corta(act.n, LIM.critN), p: act.p, d});
    act = null;
  };
  for (const l of lineas) {
    if (!l || /^(-{3,}|={3,}|_{3,}|```.*|\(.*\))$/.test(l)) continue;
    const s = sinT(l); let m;
    if ((m = s.match(/^(?:rubrica|rubric|titulo|title|nombre)\s*[:：-]\s*/))) { if (!nEt) { n = corta(l.slice(m[0].length).trim(), LIM.nombre); nEt = true; } continue; }
    if ((m = s.match(/^(?:criterio|criteri|criterion|criteria)\s*\d*\s*[:：.)-]\s*/))) {
      cierra(); let cn = l.slice(m[0].length).trim(), p = null;
      const pm = cn.match(/[(\[,;|–-]?\s*(?:peso|pes|weight)?\s*[:：]?\s*(\d{1,3}(?:[.,]\d+)?)\s*%?\s*[)\]]?\s*$/i);
      if (pm && (/%|peso|pes|weight|\(/i.test(pm[0]))) { p = numES(pm[1]); cn = cn.slice(0, pm.index).replace(/[\s(\[,;|–-]+$/, "").trim(); }
      act = {n: cn, p, d: ["", "", "", ""]}; continue;
    }
    if ((m = s.match(/^(?:peso|pes|weight|ponderacion)\s*[:：-]?\s*(\d{1,3}(?:[.,]\d+)?)/))) { if (act) act.p = numES(m[1]); continue; }
    let hecho = false;
    for (let i = 0; i < 4 && !hecho; i++) for (const nm of NOMBRES[i]) {
      const re = new RegExp(`^(?:nivel\\s*\\d\\s*[:：-]?\\s*)?${nm}\\s*(?:\\((\\d{1,2}(?:[.,]\\d+)?)\\s*(?:puntos|pts|p)?\\))?\\s*[:：–-]\\s*`);
      if ((m = s.match(re))) {
        if (act && !act.d[i]) act.d[i] = l.slice(m[0].length).trim();
        if (m[1] !== undefined) { const v = numES(m[1]); if (v >= 0 && v <= 10) niv[i].v = v; }
        hecho = true; break;
      }
    }
    if (hecho) continue;
    /* línea sin etiqueta: el título (si es la primera), un criterio nuevo («Contenido (40 %)», o tras los 4 niveles del
       anterior) o la continuación del último descriptor */
    const pm = l.match(/^(.{2,}?)\s*[(\[]\s*(\d{1,3}(?:[.,]\d+)?)\s*%?\s*[)\]]\s*:?$/);
    if (pm || (act && act.d.every(Boolean)) || (!act && (nEt || crit.length))) { cierra(); act = {n: (pm ? pm[1] : l).replace(/[:：]\s*$/, "").trim(), p: pm ? numES(pm[2]) : null, d: ["", "", "", ""], suelto: !pm}; }
    else if (act) { const k = act.d.map(Boolean).lastIndexOf(true); if (k >= 0) act.d[k] += " " + l; else if (!act.d.some(Boolean)) act.n = act.n || l; }
    else n = corta(l, LIM.nombre);
  }
  cierra();
  if (crit.length > LIM.crit) { avisos.push(`Había ${crit.length} criterios: se quedan los ${LIM.crit} primeros.`); crit.length = LIM.crit; }
  if (!crit.length) return {rub: null, avisos: avisos.length ? avisos : ["No se ha encontrado ningún criterio. Comprueba que el texto empieza cada criterio con «CRITERIO:»."]};
  const sinPeso = crit.filter(c => !(c.p > 0)).length;
  if (sinPeso) { if (sinPeso === crit.length) crit.forEach(c => c.p = Math.round(100 / crit.length)); else crit.forEach(c => { if (!(c.p > 0)) c.p = 10; }); avisos.push("Algún criterio no tenía peso: revísalo."); }
  crit.forEach(c => c.p = Math.max(0, Math.min(100, Math.round(c.p))));
  crit.forEach(c => { if (c.d.some(x => !x)) avisos.push(`Al criterio «${corta(c.n, 40)}» le falta algún nivel.`); });
  return {rub: {n: n || "Rúbrica nueva", niv, crit}, avisos};
}

/* nota = media ponderada de los niveles elegidos (solo los criterios con nivel). sel = {idCriterio: nivel 0-3} */
function nota(rub, sel) {
  if (!rub || !sel) return null;
  let s = 0, w = 0;
  for (const c of rub.crit) { const k = sel[c.id]; if (k === undefined || k === null || !rub.niv[k]) continue; const p = +c.p || 0; s += rub.niv[k].v * p; w += p; }
  return w ? Math.round(10 * s / w) / 10 : null;
}

const API = {LISTAS, NIV, LIM, pedirIA, leer, nota};
if (typeof module !== "undefined" && module.exports) module.exports = API; else raiz.LYARubricas = API;
})(typeof window !== "undefined" ? window : globalThis);
