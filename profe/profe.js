/* COMPRENDO · Portada del profe (#profe) y ficha de cada alumno (#profe-alumno-<usuario>).
   Lo que ve un profe al entrar: su clase en números, actividad de los últimos 14 días, a qué juegan, deberes,
   lo que más les cuesta (mates por tipo de ejercicio, lecturas y palabras) y la lista de alumnos con su ficha.
   Datos: GET /api/admin (el mismo del panel) y /api/admin?usuario=<u> para la ficha. Todo sale de la ficha de progreso
   de cada alumno, que se sobrescribe al guardar: contadores pequeños, no un historial (ver README «Portada del profe»).
   nav/nav.js la llama desde renderProfe(el) y le pasa sus tarjetas de herramientas.
   Idioma: el del 🌐 (S.learn) si es inglés o valenciano/catalán; si no, castellano. Un solo idioma, nunca dos a la vez.
   Textos: t("texto en castellano") con su traducción en TR.en y TR.ca (como panel-admin.js); {0}, {1}… son huecos. */
(() => {
const C = () => window.LYACuentas || {};
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
const store = {get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }};
/* traducciones (la clave es el texto en castellano) */
const TR = {
  en: {"nunca": "never", "hoy": "today", "ayer": "yesterday", "hace {0} días": "{0} days ago", "hasta el {0}": "due {0}", "🧠 Repasar palabras": "🧠 Word review", "Tipo {0}": "Type {0}", "Apartado {0}": "Section {0}",
    "Bien": "Right", "Bien, con pistas": "Right, with hints", "Mal": "Wrong", "✍️ Dictado: ": "✍️ Dictation: ", "Actividad": "Activity", "Repaso del tema": "Unit review", "Mates": "Maths", "DLMXJVS": "SMTWTFS",
    "total {0} XP": "total {0} XP", "Todavía no han jugado a nada.": "They haven't played anything yet.", "{0} % bien": "{0} % right", "Mi clase": "My class", "Cargando…": "Loading…",
    "No se ha podido cargar. Vuelve a entrar en tu cuenta.": "It couldn't be loaded. Sign in to your account again.", "Toda la web": "The whole website",
    "Hola, {0}. Esto es lo que está pasando en {1}.": "Hi, {0}. This is what's happening in {1}.", "Hola, {0}. Esto es lo que está pasando en la web.": "Hi, {0}. This is what's happening on the website.", "Hola, {0}. Esto es lo que está pasando en tus clases.": "Hi, {0}. This is what's happening in your classes.",
    "Clase": "Class", "Todos": "Everyone", "Todas mis clases": "All my classes",
    "Empieza creando una clase. Da su código a tus alumnos: lo ponen al crear su cuenta o en «Mi cuenta».": "Start by creating a class. Give its code to your students: they type it when they create their account or in “My account”.",
    "Crear una clase": "Create a class", "Código de la clase:": "Class code:", "(tus alumnos lo ponen en «Mi cuenta»)": "(your students type it in “My account”)",
    "📒 Cuaderno de clase": "📒 Class notebook", "➕ Crear un tema con IA": "➕ Create a unit with AI", "🧰 Herramientas de clase": "🧰 Classroom tools", "🎒 Mis alumnos": "🎒 My students", "Ficha y dificultades": "Card and difficulties", "📚 Mandar deberes": "📚 Set homework", "🏆 Crear un concurso": "🏆 Create a quiz", "🏫 Jugar en clase": "🏫 Play in class", "➗ Mates en grupo": "➗ Maths together", "✉️ Mensaje a la clase": "✉️ Message the class", "👀 Ver la web como un alumno": "👀 See the website as a student",
    "{0} han entrado esta semana": "{0} have logged in this week", "XP esta semana": "XP this week", "{0} por alumno": "{0} per student", "deberes hechos": "homework done", "ninguno en plazo": "none open", "{0} deber en plazo": "{0} task open", "{0} deberes en plazo": "{0} tasks open",
    "lecturas terminadas": "readings finished", "{0} ⭐ en total": "{0} ⭐ in total", "Actividad de la clase": "Class activity", "XP de la clase en los últimos 14 días": "Class XP in the last 14 days", "¿A qué juegan?": "What do they play?", "Deberes": "Homework",
    "{0} de {1}": "{0} of {1}", "(acabado)": "(closed)", "faltan: {0}": "missing: {0}", "faltan {0}": "{0} missing", "No has mandado deberes.": "You haven't set any homework.", "Ver y mandar deberes": "See and set homework",
    "Lo que más les cuesta": "What they find hardest", "Mates (últimos intentos)": "Maths (latest attempts)", "{0} con pistas": "{0} with hints", "flojos:": "struggling:", "Lecturas (último intento)": "Readings (latest attempt)", "{0} % de media": "{0} % on average",
    "{0} preguntas falladas entre {1} alumno": "{0} questions wrong from {1} student", "{0} preguntas falladas entre {1} alumnos": "{0} questions wrong among {1} students",
    "Palabras que se les olvidan": "Words they forget", "Aún no hay datos: saldrán cuando practiquen.": "No data yet: it will show up when they practise.", "Ver todas las preguntas falladas": "See all the wrong questions",
    "Alumnos": "Students", "(toca uno para ver su ficha)": "(tap one to see their profile)", "Todavía no tienes alumnos.": "You don't have any students yet.", "Dales el código {0}.": "Give them the code {0}.", "Crea una clase y dales su código.": "Create a class and give them its code.", "Herramientas": "Tools",
    "No se ha podido cargar.": "It couldn't be loaded.", "Repaso": "Review", "Última vez:": "Last seen:", "aprende {0}": "learns {0}", "Contraseña y mensajes": "Password and messages", "Dificultades": "Needs",
    "XP en total": "XP in total", "{0} esta semana": "{0} this week", "días seguidos": "days in a row", "mejor racha: {0}": "best streak: {0}", "{0} por hacer": "{0} to do", "{0} sin hacer a tiempo": "{0} not done on time", "al día": "up to date", "{0} con 3": "{0} with 3",
    "Le cuesta ahora:": "Finding it hard now:", "Su actividad": "Their activity", "XP en los últimos 14 días": "XP in the last 14 days", "A qué juega": "What they play", "No lo hizo a tiempo": "Not done on time", "Por hacer": "To do", "Falló:": "Got wrong:", "No tiene deberes.": "No homework.",
    "Practicado en grupo o en otros apartados": "Practised in groups or in other sections", "bien": "right", "bien con pistas": "right with hints", "mal (los 10 últimos de cada tipo; los antiguos se borran solos)": "wrong (the last 10 of each type; older ones are deleted automatically)",
    "Todavía no ha practicado mates.": "They haven't practised maths yet.", "Lecturas": "Readings", "última: {0} %": "latest: {0} %", "sin fallos": "no mistakes", "{0} de vocabulario": "{0} vocabulary", "Ver qué falló": "See what they got wrong",
    "Todavía no ha terminado ninguna lectura.": "They haven't finished any readings yet.", "Palabras que se le olvidan": "Words they forget", "Ninguna marcada.": "None marked.", "Comprensión:": "Comprehension:", "Gramática:": "Grammar:", "la respuesta buena": "the right answer",
    "No se ha podido cargar la lectura.": "The reading couldn't be loaded.", "Estás viendo la web como un alumno.": "You are seeing the website as a student.", "Volver a mi clase": "Back to my class",
    "vez": "time", "veces": "times", "alumno": "student", "alumnos": "students", "pregunta fallada": "question wrong", "preguntas falladas": "questions wrong",
    "📖 Lecturas": "📖 Readings", "➗ Mates · práctica": "➗ Maths · practice", "⚔️ Duelos": "⚔️ Duels", "🏆 Concursos": "🏆 Quizzes", "📺 Vídeos con preguntas": "📺 Videos with questions", "🔐 Escape room": "🔐 Escape room", "✍️ Dictados": "✍️ Dictation",
    "🎨 Garabatos": "🎨 Scribbles", "📷 Cámara": "📷 Camera", "🎵 Canciones": "🎵 Songs", "🎬 Doblaje": "🎬 Dubbing", "🃏 Parejas": "🃏 Pairs", "⏱️ Contrarreloj": "⏱️ Time attack", "🪢 Ahorcado": "🪢 Hangman", "📒 Guardar palabras": "📒 Saving words",
    "🔤 Conjugar": "🔤 Conjugate", "🔤 Ordenar frases": "🔤 Order sentences", "🔤 Busca el error": "🔤 Find the mistake", "🔤 Tiempos verbales": "🔤 Verb tenses", "🔤 Memoria de gramática": "🔤 Grammar memory",
    "🔎 La prueba (en grupo)": "🔎 The proof (group)", "🎲 Apuesta (en grupo)": "🎲 Bet (group)", "🤐 Tabú (en grupo)": "🤐 Taboo (group)", "🧭 Piloto (en grupo)": "🧭 Pilot (group)",
    "Fácil": "Easy", "Medio": "Medium", "Difícil": "Hard", "Alumno": "Student", "Última vez": "Last seen", "XP semana": "XP this week", "Le cuesta": "Finds hard"},
  ca: {"nunca": "mai", "hoy": "avui", "ayer": "ahir", "hace {0} días": "fa {0} dies", "hasta el {0}": "fins al {0}", "🧠 Repasar palabras": "🧠 Repassar paraules", "Tipo {0}": "Tipus {0}", "Apartado {0}": "Apartat {0}",
    "Bien": "Bé", "Bien, con pistas": "Bé, amb pistes", "Mal": "Malament", "✍️ Dictado: ": "✍️ Dictat: ", "Actividad": "Activitat", "Repaso del tema": "Repàs del tema", "Mates": "Mates", "DLMXJVS": "DLTCJVS",
    "total {0} XP": "total {0} XP", "Todavía no han jugado a nada.": "Encara no han jugat a res.", "{0} % bien": "{0} % bé", "Mi clase": "La meva classe", "Cargando…": "Carregant…",
    "No se ha podido cargar. Vuelve a entrar en tu cuenta.": "No s'ha pogut carregar. Torna a entrar al teu compte.", "Toda la web": "Tota la web",
    "Hola, {0}. Esto es lo que está pasando en {1}.": "Hola, {0}. Això és el que està passant a {1}.", "Hola, {0}. Esto es lo que está pasando en la web.": "Hola, {0}. Això és el que està passant a la web.", "Hola, {0}. Esto es lo que está pasando en tus clases.": "Hola, {0}. Això és el que està passant a les teves classes.",
    "Clase": "Classe", "Todos": "Tots", "Todas mis clases": "Totes les meves classes",
    "Empieza creando una clase. Da su código a tus alumnos: lo ponen al crear su cuenta o en «Mi cuenta».": "Comença creant una classe. Dona'n el codi als teus alumnes: el posen en crear el compte o a «El meu compte».",
    "Crear una clase": "Crear una classe", "Código de la clase:": "Codi de la classe:", "(tus alumnos lo ponen en «Mi cuenta»)": "(els teus alumnes el posen a «El meu compte»)",
    "📒 Cuaderno de clase": "📒 Quadern de classe", "➕ Crear un tema con IA": "➕ Crear un tema amb IA", "🧰 Herramientas de clase": "🧰 Eines de classe", "🎒 Mis alumnos": "🎒 Els meus alumnes", "Ficha y dificultades": "Fitxa i dificultats", "📚 Mandar deberes": "📚 Enviar deures", "🏆 Crear un concurso": "🏆 Crear un concurs", "🏫 Jugar en clase": "🏫 Jugar a classe", "➗ Mates en grupo": "➗ Mates en grup", "✉️ Mensaje a la clase": "✉️ Missatge a la classe", "👀 Ver la web como un alumno": "👀 Veure la web com un alumne",
    "{0} han entrado esta semana": "{0} han entrat aquesta setmana", "XP esta semana": "XP aquesta setmana", "{0} por alumno": "{0} per alumne", "deberes hechos": "deures fets", "ninguno en plazo": "cap en termini", "{0} deber en plazo": "{0} deure en termini", "{0} deberes en plazo": "{0} deures en termini",
    "lecturas terminadas": "lectures acabades", "{0} ⭐ en total": "{0} ⭐ en total", "Actividad de la clase": "Activitat de la classe", "XP de la clase en los últimos 14 días": "XP de la classe en els últims 14 dies", "¿A qué juegan?": "A què juguen?", "Deberes": "Deures",
    "{0} de {1}": "{0} de {1}", "(acabado)": "(acabat)", "faltan: {0}": "falten: {0}", "faltan {0}": "en falten {0}", "No has mandado deberes.": "No has enviat deures.", "Ver y mandar deberes": "Veure i enviar deures",
    "Lo que más les cuesta": "El que més els costa", "Mates (últimos intentos)": "Mates (últims intents)", "{0} con pistas": "{0} amb pistes", "flojos:": "fluixos:", "Lecturas (último intento)": "Lectures (últim intent)", "{0} % de media": "{0} % de mitjana",
    "{0} preguntas falladas entre {1} alumno": "{0} preguntes fallades entre {1} alumne", "{0} preguntas falladas entre {1} alumnos": "{0} preguntes fallades entre {1} alumnes",
    "Palabras que se les olvidan": "Paraules que se'ls obliden", "Aún no hay datos: saldrán cuando practiquen.": "Encara no hi ha dades: sortiran quan practiquin.", "Ver todas las preguntas falladas": "Veure totes les preguntes fallades",
    "Alumnos": "Alumnes", "(toca uno para ver su ficha)": "(toca'n un per veure'n la fitxa)", "Todavía no tienes alumnos.": "Encara no tens alumnes.", "Dales el código {0}.": "Dona'ls el codi {0}.", "Crea una clase y dales su código.": "Crea una classe i dona'ls-en el codi.", "Herramientas": "Eines",
    "No se ha podido cargar.": "No s'ha pogut carregar.", "Repaso": "Repàs", "Última vez:": "Última vegada:", "aprende {0}": "aprèn {0}", "Contraseña y mensajes": "Contrasenya i missatges", "Dificultades": "Dificultats",
    "XP en total": "XP en total", "{0} esta semana": "{0} aquesta setmana", "días seguidos": "dies seguits", "mejor racha: {0}": "millor ratxa: {0}", "{0} por hacer": "{0} per fer", "{0} sin hacer a tiempo": "{0} sense fer a temps", "al día": "al dia", "{0} con 3": "{0} amb 3",
    "Le cuesta ahora:": "Li costa ara:", "Su actividad": "La seva activitat", "XP en los últimos 14 días": "XP en els últims 14 dies", "A qué juega": "A què juga", "No lo hizo a tiempo": "No el va fer a temps", "Por hacer": "Per fer", "Falló:": "Va fallar:", "No tiene deberes.": "No té deures.",
    "Practicado en grupo o en otros apartados": "Practicat en grup o en altres apartats", "bien": "bé", "bien con pistas": "bé amb pistes", "mal (los 10 últimos de cada tipo; los antiguos se borran solos)": "malament (els 10 últims de cada tipus; els antics s'esborren sols)",
    "Todavía no ha practicado mates.": "Encara no ha practicat mates.", "Lecturas": "Lectures", "última: {0} %": "última: {0} %", "sin fallos": "sense errades", "{0} de vocabulario": "{0} de vocabulari", "Ver qué falló": "Veure què va fallar",
    "Todavía no ha terminado ninguna lectura.": "Encara no ha acabat cap lectura.", "Palabras que se le olvidan": "Paraules que se li obliden", "Ninguna marcada.": "Cap de marcada.", "Comprensión:": "Comprensió:", "Gramática:": "Gramàtica:", "la respuesta buena": "la resposta bona",
    "No se ha podido cargar la lectura.": "No s'ha pogut carregar la lectura.", "Estás viendo la web como un alumno.": "Estàs veient la web com un alumne.", "Volver a mi clase": "Tornar a la meva classe",
    "vez": "vegada", "veces": "vegades", "alumno": "alumne", "alumnos": "alumnes", "pregunta fallada": "pregunta fallada", "preguntas falladas": "preguntes fallades",
    "📖 Lecturas": "📖 Lectures", "➗ Mates · práctica": "➗ Mates · pràctica", "⚔️ Duelos": "⚔️ Duels", "🏆 Concursos": "🏆 Concursos", "📺 Vídeos con preguntas": "📺 Vídeos amb preguntes", "🔐 Escape room": "🔐 Escape room", "✍️ Dictados": "✍️ Dictats",
    "🎨 Garabatos": "🎨 Gargots", "📷 Cámara": "📷 Càmera", "🎵 Canciones": "🎵 Cançons", "🎬 Doblaje": "🎬 Doblatge", "🃏 Parejas": "🃏 Parelles", "⏱️ Contrarreloj": "⏱️ Contrarellotge", "🪢 Ahorcado": "🪢 Penjat", "📒 Guardar palabras": "📒 Desar paraules",
    "🔤 Conjugar": "🔤 Conjugar", "🔤 Ordenar frases": "🔤 Ordenar frases", "🔤 Busca el error": "🔤 Busca l'errada", "🔤 Tiempos verbales": "🔤 Temps verbals", "🔤 Memoria de gramática": "🔤 Memòria de gramàtica",
    "🔎 La prueba (en grupo)": "🔎 La prova (en grup)", "🎲 Apuesta (en grupo)": "🎲 Aposta (en grup)", "🤐 Tabú (en grupo)": "🤐 Tabú (en grup)", "🧭 Piloto (en grupo)": "🧭 Pilot (en grup)",
    "Fácil": "Fàcil", "Medio": "Mitjà", "Difícil": "Difícil", "Alumno": "Alumne", "Última vez": "Última vegada", "XP semana": "XP setmana", "Le cuesta": "Li costa"}
};
const LG = () => { try { const l = window.LYA && window.LYA.S && window.LYA.S.learn; return l === "en" || l === "ca" ? l : "es"; } catch (e) { return "es"; } };
const t = (s, ...v) => String((TR[LG()] || {})[s] ?? s).replace(/\{(\d)\}/g, (_, i) => v[+i] ?? "");
const nn = (n, uno, varios) => t(n === 1 ? uno : varios);  /* singular o plural */
const DIA = 864e5, hoyS = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const diaS = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const hace = x => { if (!x) return t("nunca"); const d = Math.floor((Date.now() - x) / DIA); return d <= 0 ? t("hoy") : d === 1 ? t("ayer") : t("hace {0} días", d); };
const hasta = d => t("hasta el {0}", esc(d.split("-").reverse().join("/")));
const pct = (a, b) => b ? Math.round(100 * a / b) : 0;
const B = () => window.LYAMatesBanco;

let D = null, T = {}, carga = null, cuando = 0, appEl = null, herr = "";

/* nombres de los juegos (S.g.act[clave]) */
const JUEGO = {"lecturas": "📖 Lecturas", mates: "➗ Mates · práctica", "mates-grupo": "➗ Mates en grupo", duelo: "⚔️ Duelos", concurso: "🏆 Concursos", video: "📺 Vídeos con preguntas", escape: "🔐 Escape room", dictado: "✍️ Dictados",
  garabatos: "🎨 Garabatos", "garabatos-fin": "🎨 Garabatos", camara: "📷 Cámara", "camara-fin": "📷 Cámara", cancion: "🎵 Canciones", doblaje: "🎬 Doblaje", cartas: "🃏 Parejas", reloj: "⏱️ Contrarreloj", ahorcado: "🪢 Ahorcado",
  "dict-save": "📒 Guardar palabras", "gram-conj": "🔤 Conjugar", "gram-orden": "🔤 Ordenar frases", "gram-error": "🔤 Busca el error", "gram-tiempos": "🔤 Tiempos verbales", "gram-memoria": "🔤 Memoria de gramática",
  prueba: "🔎 La prueba (en grupo)", apuesta: "🎲 Apuesta (en grupo)", tabu: "🤐 Tabú (en grupo)", piloto: "🧭 Piloto (en grupo)"};
const nomJuego = k => { if (JUEGO[k]) return t(JUEGO[k]); const m = /^m-(\w+)/.exec(k), J = window.LYAMatesGrupo?.J; if (m && J && J[m[1]]) return `${J[m[1]].ic} ${J[m[1]].n}`; if (/^quiz-/.test(k)) return t("🧠 Repasar palabras"); return "🎮 " + k.replace(/[-_]/g, " ").replace(/^./, c => c.toUpperCase()); };
/* una habilidad de mates: "t2.3.1" → apartado 3, tipo 1 */
/* el banco de cada tema: t2 (1.º ESO) en mates/banco.js, p2 (4.º ESO PDC) en mates/pdc.js */
const BT = tema => (window.LYAMatesTemas?.banco ? LYAMatesTemas.banco(tema) : null) || B();
const nomHab = k => { const [tema, ap, g] = k.split("."), b = BT(tema), pdc = tema !== "t2"; return {ap: +ap, tema, n: ((b?.HAB?.[ap] || [])[+g] || t("Tipo {0}", g)) + (pdc ? " (4.º PDC)" : ""), apN: (b?.NOMBRES || {})[ap] || t("Apartado {0}", ap)}; };
const tira = s => [...String(s || "")].map(c => c === "1" ? `<i class="pf-b" title="${t("Bien")}">✓</i>` : c === "p" ? `<i class="pf-p" title="${t("Bien, con pistas")}">💡</i>` : `<i class="pf-m" title="${t("Mal")}">✗</i>`).join("");
const bienDe = s => { s = String(s || ""); return {n: s.length, bien: (s.match(/[1p]/g) || []).length, pistas: (s.match(/p/g) || []).length, mal: (s.match(/0/g) || []).length}; };

async function cargar(forzar) {
  if (!forzar && D && Date.now() - cuando < 15e3) return D;
  carga ||= (async () => {
    try {
      await C().cargarPanel?.();
      const [r, cat] = await Promise.all([C().api("admin"), window.LYAPanelAdmin?.catalogo?.().catch(() => ({})) || {}]);
      T = cat || {}; D = r.ok ? r.j : null; cuando = Date.now();
    } finally { carga = null; }
    return D;
  })();
  return carga;
}
const clase = () => { const c = store.get("lyaProfeClase") || ""; return D && D.grupos[c] ? c : ""; };
const alumnosDe = () => D.usuarios.filter(u => u.rol !== "profe" && (!clase() || u.grupo === clase()));
const deberesDe = () => D.deberes.filter(d => !clase() || !d.grupo || d.grupo === clase());
const nomLectura = id => { const dic = /^dictado-/.test(id), x = T[dic ? id.slice(8) : id]; return x ? `${dic ? t("✍️ Dictado: ") : "📖 "}${x.titulo} (${x.nivel})` : id; };
const nomDeber = d => d.actividad ? `${{quiz: "🏆", video: "📺", doblaje: "🎬"}[d.tipo] || "🧩"} ${d.titulo || t("Actividad")}` : d.cancion ? `${d.doblaje ? "🎬" : "🎵"} ${d.titulo || ""}` : /^mates-/.test(d.lectura) ? nomMates(d.lectura) : nomLectura(d.lectura);
const nomMates = id => { const m = /^mates-([tp]\d+)-([1-8]|repaso)-([123])$/.exec(id); if (!m) return id; const a = m[2] === "repaso" ? t("Repaso del tema") : `${m[2]}. ${(BT(m[1])?.NOMBRES || {})[m[2]] || ""}`; return `➗ ${t("Mates")}${m[1] === "p2" ? " 4.º PDC" : ""} · ${a} · ${t(NIV[m[3]])}`; };
const NIV = ["", "Fácil", "Medio", "Difícil"];

/* ---------- piezas ---------- */
const tarjeta = (ic, n, t, sub = "") => `<div class="pf-card"><span class="pf-ic">${ic}</span><b>${n}</b><span>${t}</span>${sub ? `<small>${sub}</small>` : ""}</div>`;
function barrasDias(dias, titulo) {
  const ds = []; for (let i = 13; i >= 0; i--) ds.push(diaS(Date.now() - i * DIA));
  const v = ds.map(d => dias[d] || 0), max = Math.max(1, ...v), W = 400, H = 120, bw = W / 14;
  const L = [...t("DLMXJVS")];
  const bars = v.map((x, i) => { const h = Math.round((H - 34) * x / max), y = H - 20 - h; return `<rect x="${i * bw + 3}" y="${y}" width="${bw - 6}" height="${Math.max(h, x ? 2 : 0)}" rx="3" class="pf-bar${i === 13 ? " hoy" : ""}"><title>${ds[i]}: ${x} XP</title></rect>${x ? `<text x="${i * bw + bw / 2}" y="${y - 4}" class="pf-bt">${x}</text>` : ""}<text x="${i * bw + bw / 2}" y="${H - 4}" class="pf-bl">${L[new Date(ds[i] + "T12:00").getDay()]}</text>`; }).join("");
  return `<figure class="pf-fig"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(titulo)}">${bars}</svg><figcaption>${esc(titulo)} · ${t("total {0} XP", v.reduce((a, b) => a + b, 0))}</figcaption></figure>`;
}
function barrasJuegos(act, conAlumnos) {
  const xs = Object.entries(act).sort((a, b) => b[1].n - a[1].n).slice(0, 10); if (!xs.length) return `<p class="pf-vacio">${t("Todavía no han jugado a nada.")}</p>`;
  const max = xs[0][1].n;
  return `<ul class="pf-juegos">${xs.map(([k, x]) => { const res = x.ok + x.mal; return `<li><span class="pf-jn">${esc(nomJuego(k))}</span><span class="pf-jb"><i style="width:${Math.max(4, 100 * x.n / max)}%"></i></span><span class="pf-jd">${x.n} ${nn(x.n, "vez", "veces")}${res ? ` · ${t("{0} % bien", pct(x.ok, res))}` : ""}${conAlumnos ? ` · ${x.al} ${nn(x.al, "alumno", "alumnos")}` : ""}${!conAlumnos && x.t ? ` · ${hace(x.t)}` : ""}</span></li>`; }).join("")}</ul>`;
}
/* habilidades de mates ordenadas de peor a mejor (mínimo 3 intentos) */
function cuestan(mhs, min = 3) {
  const m = {};
  for (const mh of mhs) for (const [k, s] of Object.entries(mh || {})) { const b = bienDe(s), x = m[k] ||= {n: 0, bien: 0, pistas: 0, al: 0, flojos: 0}; x.n += b.n; x.bien += b.bien; x.pistas += b.pistas; x.al++; if (b.n >= 3 && b.bien / b.n < .6) x.flojos++; }
  return Object.entries(m).filter(([, x]) => x.n >= min).map(([k, x]) => ({k, ...x, p: pct(x.bien, x.n), ...nomHab(k)})).sort((a, b) => a.p - b.p || b.n - a.n);
}

/* ---------- portada ---------- */
async function portada(app) {
  app.innerHTML = `<section class="wrap pf"><h1 class="pf-h1">🧑‍🏫 ${t("Mi clase")}</h1><p class="pf-sub">${t("Cargando…")}</p></section>`;
  await cargar();
  if (!D) { app.innerHTML = `<section class="wrap pf"><h1 class="pf-h1">🧑‍🏫 ${t("Mi clase")}</h1><p class="pf-sub">${t("No se ha podido cargar. Vuelve a entrar en tu cuenta.")}</p>${herr}</section>`; return; }
  const A = alumnosDe(), Ds = deberesDe(), gs = Object.entries(D.grupos), adm = D.soy && D.soy.admin, h = hoyS();
  const semana = Date.now() - 7 * DIA, activos = A.filter(u => u.ultimo > semana).length;
  const dias = {}; for (const u of A) for (const [d, x] of Object.entries(u.dias || {})) dias[d] = (dias[d] || 0) + x;
  const xpSemana = Object.entries(dias).filter(([d]) => d > diaS(semana)).reduce((a, [, x]) => a + x, 0);
  const act = {}; for (const u of A) for (const [k, x] of Object.entries(u.act || {})) { const kk = /^(garabatos|camara)-fin$/.test(k) ? k.slice(0, -4) : k, y = act[kk] ||= {n: 0, ok: 0, mal: 0, al: 0}; y.n += x.n || 0; y.ok += x.ok || 0; y.mal += x.mal || 0; y.al++; }
  const lect = A.reduce((n, u) => n + (u.veces || 0), 0); if (lect) act.lecturas = {n: lect, ok: 0, mal: 0, al: A.filter(u => u.veces).length};
  const vivos = Ds.filter(d => d.limite >= h), hechosV = vivos.reduce((n, d) => n + d.alumnos.filter(a => a.hecho).length, 0), totV = vivos.reduce((n, d) => n + d.alumnos.length, 0);
  const cuesta = cuestan(A.map(u => u.mh)).filter(x => x.p < 85).slice(0, 5);
  const lecturasFl = {}; for (const u of A) for (const [id, [p, nf]] of Object.entries(u.ult || {})) { const x = lecturasFl[id] ||= {n: 0, p: 0, nf: 0}; x.n++; x.p += p; x.nf += nf; }
  const malL = Object.entries(lecturasFl).map(([id, x]) => ({id, n: x.n, p: Math.round(x.p / x.n), nf: x.nf})).filter(x => x.p < 80).sort((a, b) => a.p - b.p).slice(0, 4);
  const palabras = (D.fallos?.palabras || []).slice(0, 10);
  const filas = A.map(u => { const c = cuestan([u.mh], 3)[0], dh = Ds.filter(d => d.alumnos.some(a => a.usuario === u.usuario)), dok = dh.filter(d => d.alumnos.find(a => a.usuario === u.usuario)?.hecho).length;
    const xs = Object.entries(u.dias || {}).filter(([d]) => d > diaS(semana)).reduce((a, [, x]) => a + x, 0), mt = bienDe(Object.values(u.mh || {}).join(""));
    return {u, c, dh: dh.length, dok, xs, mt}; }).sort((a, b) => b.u.ultimo - a.u.ultimo);
  const cod = clase() ? D.grupos[clase()].codigo : "";

  app.innerHTML = `<section class="wrap pf">
    <div class="pf-top"><div><h1 class="pf-h1">${adm ? "🛠 " + t("Toda la web") : "🧑‍🏫 " + t("Mi clase")}</h1><p class="pf-sub">${clase() ? t("Hola, {0}. Esto es lo que está pasando en {1}.", esc(D.soy.usuario), esc(D.grupos[clase()].nombre)) : t(adm ? "Hola, {0}. Esto es lo que está pasando en la web." : "Hola, {0}. Esto es lo que está pasando en tus clases.", esc(D.soy.usuario))}</p></div>
      ${gs.length ? `<label class="pf-sel">${t("Clase")} <select id="pfcl"><option value="">${t(adm ? "Todos" : "Todas mis clases")}</option>${gs.map(([id, g]) => `<option value="${esc(id)}"${id === clase() ? " selected" : ""}>${esc(g.nombre)}</option>`).join("")}</select></label>` : ""}</div>
    ${!gs.length ? `<div class="pf-aviso">👋 ${t("Empieza creando una clase. Da su código a tus alumnos: lo ponen al crear su cuenta o en «Mi cuenta».")} <a class="btn main" href="#profe-clases">🏫 ${t("Crear una clase")}</a></div>` : ""}
    ${cod ? `<p class="pf-cod">${t("Código de la clase:")} <b>${esc(cod)}</b> <small>${t("(tus alumnos lo ponen en «Mi cuenta»)")}</small></p>` : ""}
    <div class="pf-acc">
      ${window.LYATemasProfe ? `<a class="btn main tp-top" href="#profe-tema-nuevo">${t("➕ Crear un tema con IA")}</a>` : ""}
      <a class="btn main" href="#profe-clases">${t("🎒 Mis alumnos")}</a>
      <a class="btn main" href="#profe-cuaderno">${t("📒 Cuaderno de clase")}</a>
      ${window.LYAForos ? LYAForos.botonesProfe() : ""}
      <a class="btn main" href="#profe-herramientas">${t("🧰 Herramientas de clase")}</a>
      <button class="btn main" type="button" data-pf="panel" data-tab="deberes">${t("📚 Mandar deberes")}</button>
      <a class="btn" href="#concursos-crear">${t("🏆 Crear un concurso")}</a>
      <a class="btn" href="#grupo">${t("🏫 Jugar en clase")}</a>
      <a class="btn" href="#mates-grupo">${t("➗ Mates en grupo")}</a>
      <button class="btn" type="button" data-pf="panel" data-tab="mensajes">${t("✉️ Mensaje a la clase")}</button>
      <button class="btn" type="button" data-pf="alumno-vista">${t("👀 Ver la web como un alumno")}</button>
      ${window.LYAReportes ? `<button class="btn" type="button" data-rp="${adm ? "admin" : "abrir"}">${adm ? LYAReportes.t("🐞 Fallos y sugerencias") : LYAReportes.t("🐞 Reportar un fallo o sugerir algo")}</button>` : ""}
    </div>
    <div id="pf-tarde"></div>
    <div class="pf-cards">
      ${tarjeta("🎒", A.length, nn(A.length, "alumno", "alumnos"), t("{0} han entrado esta semana", activos))}
      ${tarjeta("⚡", xpSemana, t("XP esta semana"), A.length ? t("{0} por alumno", Math.round(xpSemana / A.length)) : "")}
      ${tarjeta("📚", totV ? pct(hechosV, totV) + " %" : "—", t("deberes hechos"), vivos.length ? t(vivos.length === 1 ? "{0} deber en plazo" : "{0} deberes en plazo", vivos.length) : t("ninguno en plazo"))}
      ${tarjeta("📖", A.reduce((n, u) => n + (u.terminadas || 0), 0), t("lecturas terminadas"), t("{0} ⭐ en total", A.reduce((n, u) => n + (u.estrellas || 0), 0)))}
    </div>
    <div class="pf-grid">
      <section class="pf-box"><h2>📈 ${t("Actividad de la clase")}</h2>${barrasDias(dias, t("XP de la clase en los últimos 14 días"))}</section>
      <section class="pf-box"><h2>🎮 ${t("¿A qué juegan?")}</h2>${barrasJuegos(act, true)}</section>
      <section class="pf-box"><h2>📚 ${t("Deberes")}</h2>${Ds.length ? `<ul class="pf-deb">${[...Ds].sort((a, b) => b.limite.localeCompare(a.limite)).slice(0, 6).map(d => { const ok = d.alumnos.filter(a => a.hecho).length, falta = d.alumnos.filter(a => !a.hecho).map(a => a.usuario);
          return `<li><b>${esc(nomDeber(d))}</b><span class="pf-jb"><i style="width:${pct(ok, d.alumnos.length)}%"></i></span><small>${t("{0} de {1}", ok, d.alumnos.length)} · ${hasta(d.limite)}${d.limite < h ? " " + t("(acabado)") : ""}${falta.length && falta.length <= 6 ? ` · ${t("faltan: {0}", falta.map(esc).join(", "))}` : falta.length ? ` · ${t("faltan {0}", falta.length)}` : ""}</small></li>`; }).join("")}</ul>` : `<p class="pf-vacio">${t("No has mandado deberes.")}</p>`}
        <p><button class="btn" type="button" data-pf="panel" data-tab="deberes">📚 ${t("Ver y mandar deberes")}</button></p></section>
      <section class="pf-box"><h2>🧩 ${t("Lo que más les cuesta")}</h2>
        ${cuesta.length ? `<h3>➗ ${t("Mates (últimos intentos)")}</h3><ul class="pf-cuesta">${cuesta.map(x => `<li><b>${esc(x.n)}</b> <small>${esc(x.apN)}</small><span class="pf-jb mal"><i style="width:${x.p}%"></i></span><small>${t("{0} % bien", x.p)}${x.pistas ? ` · ${t("{0} con pistas", x.pistas)}` : ""}${x.flojos ? ` · ${t("flojos:")} ${x.flojos} ${nn(x.flojos, "alumno", "alumnos")}` : ""}</small></li>`).join("")}</ul>` : ""}
        ${malL.length ? `<h3>📖 ${t("Lecturas (último intento)")}</h3><ul class="pf-cuesta">${malL.map(x => `<li><b>${esc(nomLectura(x.id))}</b><span class="pf-jb mal"><i style="width:${x.p}%"></i></span><small>${t("{0} % de media", x.p)} · ${t(x.n === 1 ? "{0} preguntas falladas entre {1} alumno" : "{0} preguntas falladas entre {1} alumnos", x.nf, x.n)}</small></li>`).join("")}</ul>` : ""}
        ${palabras.length ? `<h3>🔤 ${t("Palabras que se les olvidan")}</h3><p class="pf-pal">${palabras.map(p => `<span>${esc(p.palabra)} <small>×${p.n}</small></span>`).join("")}</p>` : ""}
        ${!cuesta.length && !malL.length && !palabras.length ? `<p class="pf-vacio">${t("Aún no hay datos: saldrán cuando practiquen.")}</p>` : ""}
        <p><button class="btn" type="button" data-pf="panel" data-tab="fallos">❌ ${t("Ver todas las preguntas falladas")}</button></p></section>
    </div>
    <section class="pf-box"><h2>🎒 ${t("Alumnos")} <small>${t("(toca uno para ver su ficha)")}</small></h2>
      ${filas.length ? `<div class="pf-tb"><table><thead><tr>${["Alumno", "Última vez", "XP semana", "Deberes", "Lecturas", "Mates", "Le cuesta"].map(x => `<th>${t(x)}</th>`).join("")}</tr></thead><tbody>${filas.map(({u, c, dh, dok, xs, mt}) => `<tr class="${u.ultimo < semana ? "pf-dormido" : ""}" data-pf="ficha" data-u="${esc(u.usuario)}" tabindex="0">
        <td><b>${esc(u.usuario)}</b>${!clase() && u.grupo && D.grupos[u.grupo] ? `<small>${esc(D.grupos[u.grupo].nombre)}</small>` : ""}</td><td>${hace(u.ultimo)}</td><td>${xs}</td><td>${dh ? `${dok}/${dh}` : "—"}</td><td>${u.terminadas} · ${u.estrellas} ⭐</td><td>${mt.n ? `${pct(mt.bien, mt.n)} %` : "—"}</td><td>${c && c.p < 70 ? esc(c.n) : "—"}</td></tr>`).join("")}</tbody></table></div>`
        : `<p class="pf-vacio">${t("Todavía no tienes alumnos.")} ${cod ? t("Dales el código {0}.", `<b>${esc(cod)}</b>`) : t("Crea una clase y dales su código.")}</p>`}
    </section>
    <h2 class="pf-h2">🧰 ${t("Herramientas")}</h2>
    <div class="pf-herr">${herr}</div>
  </section>`;
  window.LYACuaderno?.avisoTarde?.(app.querySelector("#pf-tarde"), D, clase());  /* notas nuevas fuera de plazo: cuaderno/cuaderno.js */
}

/* ---------- ficha de un alumno ---------- */
async function ficha(app, u) {
  app.innerHTML = `<section class="wrap pf"><p class="pf-migas"><a href="#profe">← ${t("Mi clase")}</a></p><h1 class="pf-h1">👤 ${esc(u)}</h1><p class="pf-sub">${t("Cargando…")}</p></section>`;
  await cargar();
  const r = await C().api("admin?usuario=" + encodeURIComponent(u)).catch(() => ({ok: false}));
  if (!r.ok || !D) { app.querySelector(".pf-sub").textContent = t("No se ha podido cargar."); return; }
  const {resumen: R, lecturas, palabras} = r.j, h = hoyS();
  const Ds = D.deberes.filter(d => d.alumnos.some(a => a.usuario === u)).map(d => ({d, a: d.alumnos.find(a => a.usuario === u)})).sort((a, b) => b.d.limite.localeCompare(a.d.limite));
  const pend = Ds.filter(x => !x.a.hecho && x.d.limite >= h), tarde = Ds.filter(x => !x.a.hecho && x.d.limite < h);
  const habs = cuestan([R.mh], 1), flojas = habs.filter(x => x.p < 70).slice(0, 5);
  const xs = Object.entries(R.dias || {}).filter(([d]) => d > diaS(Date.now() - 7 * DIA)).reduce((a, [, x]) => a + x, 0);
  /* mates por apartado: estrellas por dificultad (R.mates: "mates-t2-3-2" → {...}) y % de los últimos intentos */
  const porAp = {}; for (const [k, v] of Object.entries(R.mates || {})) { const m = /^mates-([tp]\d+)-([1-8]|repaso)-([123])$/.exec(k); if (m) (porAp[`${m[1]}-${m[2]}`] ||= {})[m[3]] = v; }
  for (const x of habs) (porAp[`${x.tema}-${x.ap}`] ||= {});
  const apNom = k => { const [tema, ap] = k.split("-"), pdc = tema !== "t2" ? "4.º PDC · " : ""; return ap === "repaso" ? `🔁 ${pdc}${t("Repaso")}` : `${pdc}${ap}. ${(BT(tema)?.NOMBRES || {})[ap] || ""}`; };
  const L = lecturas.filter(l => l.terminada).map(l => ({...l, m: T[l.id] || {titulo: l.id, nivel: ""}})).sort((a, b) => (b.cuando || 0) - (a.cuando || 0));
  const pal = palabras.filter(p => p.fallo);
  app.innerHTML = `<section class="wrap pf">
    <p class="pf-migas"><a href="#profe">← ${t("Mi clase")}</a></p>
    <div class="pf-top"><div><h1 class="pf-h1">${window.LYAAlumnos ? LYAAlumnos.avatarHTML(R.av, null, u, 44) + " " : "👤 "}${esc(u)}</h1><p class="pf-sub">${R.grupo && D.grupos[R.grupo] ? esc(D.grupos[R.grupo].nombre) + " · " : ""}${t("Última vez:")} ${hace(R.ultimo)}${R.idioma ? ` · ${t("aprende {0}", esc(R.idioma.toUpperCase()))}` : ""}</p></div>
      <button class="btn" type="button" data-pf="usuario" data-u="${esc(u)}">⚙️ ${t("Contraseña y mensajes")}</button>${window.LYAAlumnos ? ` <button class="btn main" type="button" data-al-ficha="${esc(u)}">🧩 ${t("Ficha y dificultades")}</button>` : window.LYAPerfiles ? ` <button class="btn" type="button" data-perfil="${esc(u)}">🧩 ${t("Dificultades")}</button>` : ""}</div>
    <div class="pf-cards">
      ${tarjeta("⚡", R.xp, t("XP en total"), t("{0} esta semana", xs))}
      ${tarjeta("🔥", R.racha, t("días seguidos"), t("mejor racha: {0}", R.mejorRacha))}
      ${tarjeta("📚", Ds.length ? `${Ds.length - pend.length - tarde.length}/${Ds.length}` : "—", t("deberes hechos"), pend.length ? t("{0} por hacer", pend.length) : tarde.length ? t("{0} sin hacer a tiempo", tarde.length) : t("al día"))}
      ${tarjeta("📖", R.terminadas, t("lecturas terminadas"), `${R.estrellas} ⭐ · ${t("{0} con 3", R.tres)}`)}
    </div>
    ${flojas.length ? `<div class="pf-aviso">🧩 <b>${t("Le cuesta ahora:")}</b> ${flojas.map(x => `${esc(x.n)} (${x.p} %)`).join(", ")}.</div>` : ""}
    <div class="pf-grid">
      <section class="pf-box"><h2>📈 ${t("Su actividad")}</h2>${barrasDias(R.dias || {}, t("XP en los últimos 14 días"))}</section>
      <section class="pf-box"><h2>🎮 ${t("A qué juega")}</h2>${barrasJuegos(R.act || {}, false)}</section>
      <section class="pf-box"><h2>📚 ${t("Deberes")}</h2>${Ds.length ? `<ul class="pf-deb">${Ds.slice(0, 10).map(({d, a}) => `<li class="${a.hecho ? "ok" : d.limite < h ? "tarde" : ""}"><b>${a.hecho ? "✅" : d.limite < h ? "⏰" : "⬜"} ${esc(nomDeber(d))}</b><small>${a.hecho ? `${"★".repeat(a.estrellas)}${"☆".repeat(3 - a.estrellas)}${a.tot ? ` · ${a.ok}/${a.tot}` : ""}` : d.limite < h ? t("No lo hizo a tiempo") : t("Por hacer")} · ${hasta(d.limite)}</small>${a.mal && a.mal.length ? `<small class="pf-mal">${t("Falló:")} ${a.mal.slice(0, 4).map(esc).join(" · ")}</small>` : ""}</li>`).join("")}</ul>` : `<p class="pf-vacio">${t("No tiene deberes.")}</p>`}</section>
      <section class="pf-box"><h2>➗ ${t("Mates")}</h2>${Object.keys(porAp).length ? `<ul class="pf-mates">${Object.keys(porAp).sort().map(ap => { const e = porAp[ap], hs = habs.filter(x => `${x.tema}-${x.ap}` === ap);
          return `<li><b>${esc(apNom(ap))}</b><small>${[1, 2, 3].map(d => e[d] ? `${t(NIV[d])} ${"★".repeat(e[d].best)}${"☆".repeat(3 - e[d].best)} ${e[d].ok}/${e[d].tot}${e[d].pi ? ` · ${e[d].pi} 💡` : ""}` : "").filter(Boolean).join(" · ") || t("Practicado en grupo o en otros apartados")}</small>
            ${hs.map(x => `<div class="pf-hab"><span>${esc(x.n)}</span><span class="pf-tira">${tira((R.mh || {})[x.k])}</span></div>`).join("")}</li>`; }).join("")}</ul><p class="pf-ley"><i class="pf-b">✓</i> ${t("bien")} · <i class="pf-p">💡</i> ${t("bien con pistas")} · <i class="pf-m">✗</i> ${t("mal (los 10 últimos de cada tipo; los antiguos se borran solos)")}</p>` : `<p class="pf-vacio">${t("Todavía no ha practicado mates.")}</p>`}</section>
      <section class="pf-box"><h2>📖 ${t("Lecturas")}</h2>${L.length ? `<ul class="pf-lect">${L.slice(0, 12).map(l => { const nf = (l.fq || []).length + (l.fg || []).length;
          return `<li><b>${esc(l.m.titulo)} <small>${esc(l.m.nivel || "")}</small></b><small>${"★".repeat(l.estrellas)}${"☆".repeat(3 - l.estrellas)} · ${l.veces} ${nn(l.veces, "vez", "veces")}${l.pct !== null ? ` · ${t("última: {0} %", l.pct)}` : ""}${l.fq ? ` · ${nf ? `${nf} ${nn(nf, "pregunta fallada", "preguntas falladas")}` : t("sin fallos")}${l.fv ? ` · ${t("{0} de vocabulario", l.fv)}` : ""}` : ""}</small>
            ${nf && l.m.file ? `<details class="pf-det" data-file="${esc(l.m.file)}" data-fq="${esc((l.fq || []).join(","))}" data-fg="${esc((l.fg || []).join(","))}"><summary>${t("Ver qué falló")}</summary><div>${t("Cargando…")}</div></details>` : ""}</li>`; }).join("")}</ul>` : `<p class="pf-vacio">${t("Todavía no ha terminado ninguna lectura.")}</p>`}</section>
      <section class="pf-box"><h2>🔤 ${t("Palabras que se le olvidan")}</h2>${pal.length ? `<p class="pf-pal">${pal.slice(0, 30).map(p => `<span>${esc(p.palabra)}</span>`).join("")}</p>` : `<p class="pf-vacio">${t("Ninguna marcada.")}</p>`}</section>
    </div></section>`;
}
/* las preguntas falladas de una lectura: se leen del archivo de la lectura (no se guardan en la base de datos) */
document.addEventListener("toggle", async e => {
  const d = e.target; if (!d.matches?.(".pf-det[data-file]") || !d.open || d.dataset.ok) return;
  d.dataset.ok = 1;
  try {
    const L = await fetch("content/" + d.dataset.file).then(r => r.json()), ids = s => s ? s.split(",").map(Number) : [];
    const li = (q, tit) => q ? `<li><span>${esc(tit)}</span> ${esc(q[0])} <small>→ ${esc(q[1][q[2]])}</small></li>` : "";
    d.querySelector("div").innerHTML = `<ul>${ids(d.dataset.fq).map(i => li(L.q[i], t("Comprensión:"))).join("")}${ids(d.dataset.fg).map(i => li(L.grammar?.items?.[i], t("Gramática:"))).join("")}</ul><small>→ ${t("la respuesta buena")}</small>`;
  } catch (er) { d.querySelector("div").textContent = t("No se ha podido cargar la lectura."); }
}, true);

/* ---------- eventos ---------- */
document.addEventListener("change", e => { if (e.target.id === "pfcl") { store.set("lyaProfeClase", e.target.value); if (appEl) render(appEl, herr); } });
document.addEventListener("click", e => {
  const b = e.target.closest("[data-pf]"); if (!b || !b.closest(".pf")) return;
  const a = b.dataset.pf;
  if (a === "panel") C().panel?.(b.dataset.tab);
  else if (a === "ficha") location.hash = "profe-alumno-" + encodeURIComponent(b.dataset.u);
  else if (a === "usuario") C().cargarPanel?.().then(() => window.LYAPanelAdmin?.usuario(b.dataset.u));
  else if (a === "alumno-vista") { try { sessionStorage.setItem("lyaVerAlumno", "1"); } catch (er) {} location.hash = "inicio"; }
});
document.addEventListener("keydown", e => { const tr = e.target.closest?.("tr[data-pf=ficha]"); if (tr && e.key === "Enter") location.hash = "profe-alumno-" + encodeURIComponent(tr.dataset.u); });

/* el profe entra en Inicio → su portada (salvo si ha pedido ver la web como un alumno) */
const verComoAlumno = () => { try { return sessionStorage.getItem("lyaVerAlumno") === "1"; } catch (e) { return false; } };
const esProfe = () => { const r = C().rol; return r === "profe" || r === "admin"; };
const banda = () => esProfe() && verComoAlumno() ? `<p class="pf-banda">👀 ${t("Estás viendo la web como un alumno.")} <button type="button" class="btn" data-pfb="volver">🧑‍🏫 ${t("Volver a mi clase")}</button></p>` : "";
document.addEventListener("click", e => { if (e.target.closest("[data-pfb=volver]")) { try { sessionStorage.removeItem("lyaVerAlumno"); } catch (er) {} location.hash = "profe"; } });

function render(app, herramientas) {
  appEl = app; if (herramientas !== undefined) herr = herramientas;
  if (window.LYACuaderno?.isCuaderno(location.hash.slice(1))) return LYACuaderno.render(app);  /* cuaderno de clase: cuaderno/cuaderno.js */
  if (window.LYAAlumnos?.isAl(location.hash.slice(1))) return LYAAlumnos.render(app);
  if (window.LYAHerramientas?.isHerr(location.hash.slice(1))) return LYAHerramientas.render(app);  /* herramientas de clase: herramientas/ */  /* Mis alumnos: alumnos/alumnos.js */
  const m = location.hash.slice(1).match(/^profe-alumno-(.+)$/);
  if (m) return ficha(app, decodeURIComponent(m[1]));
  return portada(app);
}
window.LYAProfe = {render, verComoAlumno, esProfe, banda, recargar: () => { cuando = 0; }, _cuestan: cuestan, datos: cargar, nomDeber};
})();
