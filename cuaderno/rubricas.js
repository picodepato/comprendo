/* COMPRENDO · Rúbricas del cuaderno de clase (cuaderno/cuaderno.js la carga al abrir el cuaderno).
   - TIPOS: 8 tipos de actividad (oral, escrita, lectora, proyecto, grupo, problemas, practica, actitud), con nombre en
     español (n), inglés (en) y catalán/valenciano (ca) y un emoji (e).
   - LISTAS: 40 rúbricas hechas para ESO, 5 por tipo (campo t = id del tipo). En el cuaderno se guardan solo por su id ("p:expo"…); si el profe cambia una,
     se guarda su copia en el cuaderno (CU.rub) con otro id.
   - Rúbrica = {id, t, n, niv: [{n, v}] ×4, crit: [{id, n, p (peso), d: [descriptor por nivel] ×4}]}.
     Niveles por defecto: Excelente 10 · Bien 7,5 · Suficiente 5 · Insuficiente 2,5 (el profe puede cambiar nombres y valores).
   - pedirIA(qué quiere el profe) → el texto para pegar en cualquier IA; leer(texto) → rúbrica (tolera markdown, números,
     «Excelente (10):», «Peso 30 %»…). Lo que se pega es solo texto: el cuaderno lo escapa siempre al pintarlo.
   En el navegador y en node (pruebas): globalThis.LYARubricas (o module.exports si se carga como CommonJS). */
(function (raiz) {
const NIV = () => [{n: "Excelente", v: 10}, {n: "Bien", v: 7.5}, {n: "Suficiente", v: 5}, {n: "Insuficiente", v: 2.5}];
const LIM = {crit: 10, nombre: 80, critN: 60, desc: 300, nivN: 20};
const r = (id, t, n, crit) => ({id: "p:" + id, t, n, niv: NIV(), crit: crit.map(([cn, p, ...d], i) => ({id: "k" + (i + 1), n: cn, p, d}))});

/* tipos de actividad: cada rúbrica hecha lleva t = id de su tipo (el cuaderno las agrupa así al elegir rúbrica) */
const TIPOS = [
  {id: "oral", n: "Expresión oral", en: "Speaking", ca: "Expressió oral", e: "🗣️"},
  {id: "escrita", n: "Expresión escrita", en: "Writing", ca: "Expressió escrita", e: "✍️"},
  {id: "lectora", n: "Comprensión y lectura", en: "Reading comprehension", ca: "Comprensió i lectura", e: "📖"},
  {id: "proyecto", n: "Trabajos y proyectos", en: "Assignments and projects", ca: "Treballs i projectes", e: "🗂️"},
  {id: "grupo", n: "Trabajo en grupo", en: "Group work", ca: "Treball en grup", e: "🤝"},
  {id: "problemas", n: "Resolución de problemas", en: "Problem solving", ca: "Resolució de problemes", e: "➗"},
  {id: "practica", n: "Prácticas y experimentos", en: "Practicals and experiments", ca: "Pràctiques i experiments", e: "🔬"},
  {id: "actitud", n: "Cuaderno, actitud y hábitos", en: "Notebook, attitude and habits", ca: "Quadern, actitud i hàbits", e: "📒"},
];

const LISTAS = [
  r("expo", "oral", "Exposición oral", [
    ["Contenido y dominio del tema", 35, "Explica el tema con datos correctos y bien elegidos, sin leer, y responde con seguridad a las preguntas.", "Explica el tema con datos correctos; consulta las notas a veces y responde a casi todas las preguntas.", "Explica lo básico del tema con algún error o lagunas; depende bastante de las notas.", "Información escasa o con errores importantes; lee casi todo y no sabe responder."],
    ["Organización", 20, "Presentación, desarrollo y conclusión claros; las ideas siguen un orden lógico y se enlazan bien.", "Tiene presentación, desarrollo y conclusión, con algún salto en el orden de las ideas.", "Se entiende la idea general, pero falta la introducción o la conclusión y el orden es irregular.", "Sin estructura: las ideas aparecen sueltas y cuesta seguir la exposición."],
    ["Expresión oral (voz, ritmo y vocabulario)", 25, "Voz clara y audible, ritmo adecuado, vocabulario preciso y propio del tema, sin muletillas.", "Se le oye y entiende bien; usa vocabulario adecuado con alguna muletilla o repetición.", "Se le entiende, pero habla muy deprisa o muy bajo, con vocabulario pobre o muchas muletillas.", "Cuesta oírle o entenderle; vocabulario muy pobre o inadecuado."],
    ["Lenguaje no verbal", 10, "Mira al público, postura abierta y gestos que acompañan lo que dice.", "Mira al público casi siempre y mantiene una postura correcta.", "Mira poco al público; postura rígida o algún gesto que distrae.", "No mira al público, da la espalda o se distrae y distrae a los demás."],
    ["Apoyo visual y tiempo", 10, "El apoyo visual es claro, con poco texto, y ayuda a entender; se ajusta al tiempo.", "Apoyo visual correcto, con algo de texto de más; se pasa o se queda corto por poco.", "Apoyo visual con mucho texto o poco cuidado; no se ajusta bien al tiempo.", "Sin apoyo visual o confuso; muy lejos del tiempo previsto."]]),
  r("leer", "lectora", "Lectura en voz alta", [
    ["Pronunciación y vocalización", 30, "Pronuncia todas las palabras con claridad, también las difíciles.", "Pronuncia bien casi todas las palabras; algún error que corrige solo.", "Comete varios errores de pronunciación o se le entiende con esfuerzo en algunos momentos.", "Muchos errores; cambia, omite o inventa palabras y cuesta entenderle."],
    ["Entonación y expresividad", 30, "Entona según los signos (preguntas, exclamaciones) y da vida al texto y a los diálogos.", "Respeta los signos de entonación casi siempre; lectura algo plana en algunos momentos.", "Lectura monótona; respeta solo a veces la entonación de preguntas y exclamaciones.", "No tiene en cuenta los signos; lectura sin entonación que dificulta el sentido."],
    ["Pausas y puntuación", 20, "Hace las pausas de comas y puntos y agrupa bien las palabras.", "Respeta casi todas las pausas; alguna vez se salta una o para donde no toca.", "Se salta bastantes pausas o hace cortes que rompen las frases.", "Lee de corrido sin pausas o palabra por palabra."],
    ["Volumen y postura", 20, "Volumen adecuado para toda la clase, postura correcta y levanta la vista del texto.", "Se le oye bien; levanta poco la vista.", "Volumen bajo o irregular; a veces hay que pedirle que hable más alto.", "Casi no se le oye o tapa el texto y la cara."]]),
  r("fluidez", "lectora", "Velocidad y fluidez lectora", [
    ["Velocidad (palabras por minuto)", 35, "Lee a la velocidad esperada para su curso o más rápido, sin perder exactitud.", "Lee algo por debajo de la velocidad esperada, pero con un ritmo constante.", "Lee bastante por debajo de lo esperado; ritmo lento.", "Lectura muy lenta, silabeando muchas palabras."],
    ["Exactitud", 30, "Casi ningún error: no omite, cambia ni añade palabras.", "Pocos errores y no cambian el sentido del texto.", "Varios errores que a veces cambian el sentido.", "Muchos errores que impiden entender el texto."],
    ["Fluidez (sin bloqueos ni repeticiones)", 20, "Lee de forma continua, sin bloqueos ni vueltas atrás.", "Alguna duda o repetición puntual.", "Bloqueos o repeticiones frecuentes.", "Se bloquea constantemente o vuelve atrás muchas veces."],
    ["Comprensión de lo leído", 15, "Resume el texto y responde bien a las preguntas, también a las de deducir.", "Responde bien a las preguntas de lo que dice el texto; le cuesta deducir.", "Recuerda solo algunas ideas sueltas del texto.", "No sabe explicar de qué trata el texto."]]),
  r("redac", "escrita", "Redacción", [
    ["Adecuación a la tarea", 20, "Cumple todo lo que se pide (tema, tipo de texto, destinatario y extensión).", "Cumple casi todo lo que se pide, con algún aspecto menor sin tratar.", "Cumple solo en parte: se desvía del tema o no respeta el tipo de texto o la extensión.", "No responde a lo que se pide."],
    ["Coherencia y estructura", 25, "Ideas claras y ordenadas; introducción, desarrollo y cierre; párrafos bien definidos.", "Ideas ordenadas, con párrafos; algún salto o repetición.", "Ideas algo desordenadas; párrafos poco claros o sin cierre.", "Ideas sin orden ni párrafos; cuesta entender qué quiere decir."],
    ["Cohesión (conectores y puntuación)", 20, "Usa conectores variados y adecuados y puntúa correctamente.", "Usa conectores correctos aunque repetidos; algún error de puntuación.", "Pocos conectores (siempre «y», «pero») y bastantes errores de puntuación.", "Sin conectores; frases largas sin puntuar o frases sueltas."],
    ["Riqueza de vocabulario", 15, "Vocabulario variado y preciso, sin repeticiones ni coloquialismos.", "Vocabulario adecuado con alguna repetición.", "Vocabulario pobre y repetitivo, con algún coloquialismo.", "Vocabulario muy pobre o inadecuado para el texto."],
    ["Corrección gramatical y ortográfica", 20, "Sin errores o con alguno muy aislado.", "Pocos errores (tildes, alguna concordancia).", "Errores frecuentes de ortografía o gramática que no impiden entender el texto.", "Muchos errores que dificultan la lectura."]]),
  r("orto", "escrita", "Ortografía y presentación", [
    ["Ortografía de letras", 30, "Ninguna falta de letras (b/v, g/j, h, ll/y…).", "1 o 2 faltas de letras.", "De 3 a 5 faltas de letras.", "Más de 5 faltas de letras."],
    ["Tildes", 20, "Pone bien todas las tildes.", "Olvida 1 o 2 tildes.", "Olvida o pone mal de 3 a 6 tildes.", "Casi no pone tildes o las pone al azar."],
    ["Puntuación y mayúsculas", 20, "Usa bien puntos, comas y mayúsculas.", "Algún error de puntuación o de mayúsculas.", "Errores frecuentes de puntuación o mayúsculas.", "No puntúa o usa las mayúsculas sin criterio."],
    ["Presentación y limpieza", 15, "Márgenes, título, sin tachones; muy limpio y ordenado.", "Limpio y ordenado, con algún tachón o margen irregular.", "Varios tachones o sin márgenes; cuesta un poco leerlo.", "Sucio, desordenado o arrugado."],
    ["Caligrafía (letra legible)", 15, "Letra clara y regular; se lee sin esfuerzo.", "Letra legible con alguna palabra poco clara.", "Letra irregular; hay que esforzarse para leer partes.", "Letra ilegible en gran parte."]]),
  r("grupo", "grupo", "Trabajo en grupo", [
    ["Participación y responsabilidad", 30, "Hace su parte a tiempo y con calidad, y ayuda en lo que hace falta.", "Hace su parte a tiempo.", "Hace su parte con retraso o hay que recordárselo.", "No hace su parte o la hacen otros por él o ella."],
    ["Colaboración y respeto", 25, "Escucha, respeta las opiniones y anima al grupo; resuelve los desacuerdos dialogando.", "Escucha y respeta a los demás casi siempre.", "Le cuesta escuchar o aceptar otras ideas; algún conflicto.", "No respeta a los compañeros o genera conflictos que frenan al grupo."],
    ["Aportación de ideas", 20, "Propone ideas útiles y ayuda a mejorar las de los demás.", "Propone alguna idea útil.", "Aporta poco; casi siempre sigue lo que dicen otros.", "No aporta ideas."],
    ["Organización y uso del tiempo", 15, "Ayuda a repartir las tareas y a cumplir los plazos; aprovecha todo el tiempo.", "Cumple con la organización acordada y aprovecha casi todo el tiempo.", "Pierde tiempo a menudo o no sigue lo acordado.", "Pierde el tiempo y hace perderlo al grupo."],
    ["Resultado final", 10, "El producto del grupo es completo, cuidado y supera lo pedido.", "El producto es completo y correcto.", "El producto está incompleto o poco cuidado.", "No hay producto o es muy pobre."]]),
  r("cuaderno", "actitud", "Cuaderno de clase", [
    ["Contenido completo", 35, "Están todas las actividades, apuntes y correcciones, con fecha.", "Faltan pocas actividades o algún apunte.", "Faltan bastantes actividades o apuntes.", "El cuaderno está casi vacío."],
    ["Corrección de errores", 25, "Corrige todas las actividades en otro color y anota las explicaciones.", "Corrige casi todas las actividades.", "Corrige solo algunas actividades.", "No corrige las actividades."],
    ["Orden y organización", 20, "Fechas, títulos y enunciados copiados; todo en su orden.", "Ordenado, con algún título o enunciado sin poner.", "Bastante desorden: hojas sueltas, sin fechas ni títulos.", "Totalmente desordenado."],
    ["Presentación y limpieza", 20, "Limpio, letra clara, márgenes y sin tachones.", "Limpio, con algún tachón.", "Varios tachones o letra poco cuidada.", "Sucio y difícil de leer."]]),
  r("proyecto", "proyecto", "Proyecto / investigación", [
    ["Búsqueda y uso de fuentes", 20, "Usa varias fuentes fiables, las contrasta y las cita bien.", "Usa varias fuentes fiables y las cita.", "Usa pocas fuentes, alguna poco fiable, o no las cita bien.", "Copia de una sola fuente o no cita."],
    ["Contenido y comprensión", 30, "Información correcta, completa y explicada con sus propias palabras; saca conclusiones.", "Información correcta y bastante completa, con sus palabras casi siempre.", "Información incompleta o con errores; partes copiadas.", "Información muy escasa, con errores graves o copiada entera."],
    ["Organización del trabajo", 20, "Índice, apartados claros, introducción y conclusión; todo bien relacionado.", "Apartados claros, con introducción y conclusión.", "Apartados poco claros o falta la introducción o la conclusión.", "Sin estructura."],
    ["Presentación y creatividad", 15, "Cuidado, original, con imágenes o esquemas que ayudan a entenderlo.", "Cuidado, con algún apoyo visual.", "Presentación poco cuidada o sin apoyos visuales.", "Descuidado y difícil de leer."],
    ["Plazos y proceso", 15, "Entrega a tiempo y cumple cada paso del proceso (borrador, revisión…).", "Entrega a tiempo, con algún paso del proceso sin cumplir.", "Entrega con retraso o se salta pasos del proceso.", "No entrega o entrega mucho más tarde."]]),
  r("problemas", "problemas", "Resolución de problemas (mates)", [
    ["Comprensión del problema", 20, "Identifica los datos, lo que se pregunta y la información que sobra.", "Identifica los datos y lo que se pregunta.", "Identifica solo algunos datos o confunde lo que se pregunta.", "No entiende el problema."],
    ["Planteamiento y estrategia", 30, "Elige una estrategia adecuada y la explica (esquema, dibujo, operaciones o ecuación).", "Elige una estrategia adecuada, aunque no la explica del todo.", "Estrategia parcialmente correcta o incompleta.", "Sin estrategia o una que no sirve."],
    ["Cálculos", 25, "Todos los cálculos son correctos.", "Algún error de cálculo que no cambia el razonamiento.", "Varios errores de cálculo.", "Cálculos mayoritariamente incorrectos o sin hacer."],
    ["Solución y unidades", 15, "Da la solución con unidades, en una frase que responde a la pregunta.", "Da la solución con unidades, sin frase de respuesta.", "Da el número sin unidades o sin relacionarlo con la pregunta.", "No da solución."],
    ["Comprobación", 10, "Comprueba que la solución tiene sentido y lo explica.", "Comprueba la solución.", "Intenta comprobarla sin éxito.", "No la comprueba."]]),
  r("actitud", "actitud", "Actitud, participación y esfuerzo", [
    ["Participación en clase", 30, "Participa a menudo, por iniciativa propia, con aportaciones que ayudan a la clase.", "Participa cuando se le pide y a veces por iniciativa propia.", "Participa poco, solo si se le pregunta.", "No participa aunque se le pregunte."],
    ["Esfuerzo y constancia", 30, "Trabaja todos los días, termina las tareas y busca mejorar.", "Trabaja casi todos los días y termina casi todas las tareas.", "Trabaja de forma irregular; deja tareas a medias.", "No trabaja ni termina las tareas."],
    ["Respeto y convivencia", 25, "Respeta siempre a compañeros, profes y normas; ayuda a los demás.", "Respeta a los demás y las normas casi siempre.", "A veces interrumpe o no respeta las normas.", "Falta al respeto o incumple las normas a menudo."],
    ["Material y puntualidad", 15, "Trae siempre el material y llega puntual.", "Casi siempre trae el material y llega puntual.", "Olvida el material o llega tarde a menudo.", "No trae el material casi nunca o llega tarde casi siempre."]]),
  /* ── Expresión oral ── */
  r("debate", "oral", "Debate", [
    ["Argumentos y pruebas", 35, "Defiende su postura con argumentos sólidos apoyados en datos, ejemplos o fuentes fiables.", "Da argumentos válidos con algún dato o ejemplo que los apoya.", "Da opiniones con pocos argumentos o sin pruebas que las apoyen.", "Solo repite su opinión, sin argumentos o con datos falsos."],
    ["Réplica y escucha", 25, "Escucha a la otra parte, rebate sus argumentos concretos y ajusta los suyos.", "Responde a la otra parte casi siempre con sentido, aunque a veces repite lo ya dicho.", "Responde poco a lo que dicen los demás; sigue su guion sin escuchar.", "No escucha ni responde a los argumentos contrarios."],
    ["Respeto de turnos y normas", 20, "Pide la palabra, respeta los tiempos y trata con respeto a quien piensa distinto.", "Respeta turnos y tiempos casi siempre, con alguna interrupción.", "Interrumpe a menudo o se pasa del tiempo de su turno.", "Interrumpe constantemente, eleva la voz o descalifica a otros."],
    ["Expresión y persuasión", 20, "Habla con claridad, seguridad y tono convincente; usa conectores para argumentar (además, sin embargo, por tanto).", "Habla con claridad, con algún conector y un tono adecuado.", "Se le entiende, pero con dudas, muletillas o un tono poco convincente.", "Cuesta entenderle o lee todo sin mirar a nadie."]]),
  r("dialogo", "oral", "Entrevista o diálogo", [
    ["Preparación de preguntas o guion", 25, "Prepara preguntas abiertas, variadas y ordenadas que sacan información interesante.", "Prepara preguntas adecuadas y ordenadas, algunas cerradas.", "Pocas preguntas, casi todas de sí o no o sin orden claro.", "No trae preguntas ni guion preparado."],
    ["Interacción y escucha activa", 30, "Escucha, repregunta a partir de las respuestas y mantiene viva la conversación.", "Escucha y responde con sentido; repregunta alguna vez.", "Sigue el guion sin reaccionar a lo que dice el otro.", "No escucha al otro; la conversación se corta o no avanza."],
    ["Adecuación al registro", 20, "Saluda, se presenta y se despide; usa el tratamiento adecuado (tú/usted) en todo momento.", "Usa un registro adecuado casi siempre, con algún coloquialismo.", "Mezcla registros o se olvida de saludar o despedirse.", "Registro inadecuado o falta de respeto al interlocutor."],
    ["Claridad y fluidez", 25, "Habla con claridad y naturalidad, sin leer, con vocabulario preciso.", "Habla con claridad; mira las notas a veces.", "Habla con muchas pausas y dudas o leyendo bastante.", "Lee todo o se bloquea y no se le entiende."]]),
  r("dramat", "oral", "Recitado o dramatización", [
    ["Memorización del texto", 25, "Se sabe el texto entero y lo dice sin apuntador ni dudas.", "Se sabe casi todo el texto; alguna duda que resuelve solo.", "Olvida partes y necesita ayuda o mirar el papel varias veces.", "No se sabe el texto o lo lee entero."],
    ["Entonación y expresividad", 30, "La voz transmite las emociones del texto o del personaje, con cambios de tono y pausas intencionadas.", "Entonación adecuada, con algún momento plano.", "Recita de forma monótona, sin reflejar emociones.", "Sin entonación; dice el texto como una lista."],
    ["Voz y dicción", 20, "Se le oye en toda la sala y pronuncia cada palabra con claridad.", "Se le oye y se le entiende bien casi siempre.", "Volumen bajo o dicción poco clara en algunos momentos.", "Casi no se le oye o no se le entiende."],
    ["Gesto, movimiento y presencia escénica", 25, "Gestos, mirada y movimientos acompañan al texto y se mantiene en el personaje todo el tiempo.", "Usa gestos adecuados y se mantiene en el personaje casi siempre.", "Pocos gestos o se sale del personaje (risas, miradas al público) a menudo.", "Sin gestos, de espaldas o sin meterse en el papel."]]),
  r("speak", "oral", "Speaking (lengua extranjera)", [
    ["Cumplimiento de la tarea", 20, "Trata todos los puntos pedidos y desarrolla las ideas con detalles.", "Trata todos los puntos pedidos, con poco desarrollo.", "Trata solo algunos puntos o se desvía de la tarea.", "No responde a la tarea."],
    ["Vocabulario y gramática", 30, "Usa vocabulario variado del tema y estructuras del nivel (tiempos verbales, conectores) con muy pocos errores.", "Vocabulario adecuado y estructuras sencillas, con errores que no impiden entender.", "Vocabulario limitado y errores frecuentes; a veces cuesta entenderle.", "Vocabulario muy pobre; errores que impiden entender o recurre a su lengua."],
    ["Pronunciación", 20, "Pronunciación clara y entonación natural; se le entiende sin esfuerzo.", "Pronunciación comprensible, con algunos errores de sonidos.", "Errores de pronunciación que obligan a pedirle que repita.", "La pronunciación impide entender gran parte de lo que dice."],
    ["Fluidez e interacción", 30, "Habla sin pausas largas, responde a las preguntas y mantiene la conversación sin pasarse a su lengua.", "Habla con alguna pausa y responde a preguntas sencillas.", "Muchas pausas; responde con palabras sueltas o necesita mucha ayuda.", "No consigue mantener la conversación o se queda callado."]]),
  /* ── Expresión escrita ── */
  r("argum", "escrita", "Texto argumentativo o de opinión", [
    ["Tesis clara", 20, "Expone su postura en la introducción de forma clara y la mantiene hasta el final.", "Expone su postura con claridad, aunque tarda en aparecer.", "La postura es confusa o cambia a lo largo del texto.", "No se sabe qué opina o no hay postura."],
    ["Argumentos y ejemplos", 35, "Da al menos tres argumentos distintos, bien explicados y apoyados en datos, ejemplos o citas.", "Da dos o tres argumentos válidos con algún ejemplo.", "Argumentos escasos, repetidos o sin ejemplos.", "Solo da opiniones sin argumentar."],
    ["Contraargumento y conclusión", 20, "Recoge una opinión contraria, la rebate y cierra con una conclusión que refuerza la tesis.", "Cierra con una conclusión clara; menciona la opinión contraria sin rebatirla.", "Conclusión débil o que repite la introducción; no hay contraargumento.", "Sin conclusión."],
    ["Conectores y corrección", 25, "Usa conectores argumentativos variados (en primer lugar, sin embargo, por tanto) y casi no comete errores.", "Usa algunos conectores; pocos errores de ortografía o puntuación.", "Pocos conectores y errores frecuentes.", "Sin conectores y con muchos errores que dificultan la lectura."]]),
  r("narra", "escrita", "Texto narrativo (cuento o relato)", [
    ["Estructura narrativa", 25, "Planteamiento, nudo y desenlace claros; el conflicto se presenta y se resuelve.", "Tiene las tres partes, con un desenlace algo precipitado.", "Falta alguna parte o el conflicto no queda claro.", "Hechos sueltos sin estructura ni conflicto."],
    ["Personajes, espacio y tiempo", 25, "Personajes bien caracterizados; espacio y tiempo descritos con detalles que ambientan la historia.", "Personajes y escenario reconocibles, con alguna descripción.", "Personajes planos; apenas se dice dónde o cuándo ocurre.", "No se distinguen personajes ni ambientación."],
    ["Creatividad y originalidad", 20, "Historia original, con ideas propias que sorprenden o enganchan al lector.", "Historia con alguna idea propia, aunque previsible.", "Historia muy previsible o parecida a otra conocida.", "Copia una historia conocida o no hay historia."],
    ["Narrador, diálogos y estilo", 15, "Mantiene el narrador y los tiempos verbales; diálogos bien puntuados con raya.", "Narrador coherente; algún fallo en los tiempos o en los diálogos.", "Cambia de narrador o de tiempo sin motivo; diálogos mal puntuados.", "Mezcla narradores y tiempos; no se entiende quién habla."],
    ["Corrección lingüística", 15, "Sin errores o con alguno muy aislado de ortografía o gramática.", "Pocos errores, que no dificultan la lectura.", "Errores frecuentes de ortografía, tildes o puntuación.", "Muchos errores que dificultan la lectura."]]),
  r("writing", "escrita", "Writing (lengua extranjera)", [
    ["Contenido y tarea", 25, "Responde a todos los puntos pedidos y respeta el tipo de texto (email, opinión, historia) y la extensión.", "Responde a casi todo lo pedido, con la extensión adecuada.", "Falta algún punto importante o no respeta la extensión.", "No responde a la tarea o es demasiado corto."],
    ["Organización y conectores", 20, "Párrafos claros, con saludo o introducción y cierre; conectores variados (because, however, first…).", "Párrafos y conectores básicos (and, but, then).", "Sin párrafos claros y con muy pocos conectores.", "Frases sueltas sin orden."],
    ["Gramática", 30, "Usa con corrección las estructuras del nivel (tiempos verbales, comparativos, orden de la frase).", "Estructuras sencillas correctas; errores en las más complejas.", "Errores frecuentes en estructuras básicas que a veces dificultan entender.", "Errores constantes que impiden entender el texto."],
    ["Vocabulario y ortografía", 25, "Vocabulario variado del tema, bien escrito y sin traducciones literales.", "Vocabulario adecuado, con alguna repetición o falta de ortografía.", "Vocabulario limitado o repetido; varias palabras mal escritas o traducidas literalmente.", "Vocabulario muy pobre o palabras en su lengua."]]),
  /* ── Comprensión y lectura ── */
  r("compr", "lectora", "Comprensión de un texto", [
    ["Tema e idea principal", 25, "Identifica el tema y la idea principal y los formula con sus palabras.", "Identifica el tema y la idea principal, copiando parte del texto.", "Identifica el tema, pero confunde la idea principal con una secundaria.", "No identifica el tema del texto."],
    ["Información explícita", 25, "Localiza todos los datos que se preguntan y responde con precisión.", "Localiza casi todos los datos pedidos.", "Localiza solo algunos datos o los confunde.", "No localiza la información pedida."],
    ["Inferencias", 30, "Deduce lo que no se dice (intención del autor, causas, sentido figurado) y lo justifica con el texto.", "Hace deducciones correctas, aunque las justifica poco.", "Hace alguna deducción sencilla o sin justificar.", "No hace deducciones o son incorrectas."],
    ["Vocabulario y opinión personal", 20, "Explica el significado de las palabras por el contexto y da una opinión razonada sobre el texto.", "Explica casi todas las palabras y da una opinión con alguna razón.", "Explica pocas palabras; opinión sin razonar («me ha gustado»).", "No explica el vocabulario ni opina."]]),
  r("coment", "lectora", "Comentario de texto", [
    ["Tema y resumen", 25, "Formula el tema en una frase precisa y resume el texto con sus palabras, sin opinar.", "Formula el tema y resume bien, con algún detalle innecesario.", "Tema poco preciso o resumen que copia frases del texto.", "Confunde el tema o no hace resumen."],
    ["Estructura del texto", 20, "Divide el texto en partes, indica las líneas y explica de qué trata cada una.", "Divide el texto en partes, con alguna justificación incompleta.", "Divide el texto sin explicar las partes o de forma poco lógica.", "No analiza la estructura."],
    ["Análisis de forma y contenido", 30, "Identifica el tipo de texto y los recursos, y explica para qué los usa el autor.", "Identifica el tipo de texto y algunos recursos; a veces explica su función.", "Enumera recursos sin explicar su función o con errores.", "No analiza la forma ni el contenido."],
    ["Valoración crítica", 25, "Opina con argumentos propios, relaciona el texto con su contexto o con la actualidad y concluye.", "Opina con algún argumento y relaciona el texto con la actualidad.", "Opinión superficial («es interesante») sin argumentos.", "No hay valoración o repite el resumen."]]),
  r("resena", "lectora", "Ficha de lectura o reseña de un libro", [
    ["Datos y argumento", 25, "Incluye autor, título y género y resume el argumento sin desvelar el final.", "Incluye los datos básicos y resume bien el argumento.", "Faltan datos o el resumen es confuso o cuenta solo el principio.", "Sin datos ni resumen, o copiado de la contraportada."],
    ["Personajes y temas", 25, "Describe a los personajes principales y explica los temas del libro con ejemplos.", "Describe a los personajes y menciona los temas.", "Nombra a los personajes sin describirlos; temas poco claros.", "No habla de personajes ni de temas."],
    ["Valoración personal", 30, "Da una opinión argumentada con ejemplos del libro y dice a quién se lo recomendaría y por qué.", "Opina con alguna razón y dice si lo recomienda.", "Opinión breve sin razones («me ha gustado mucho»).", "Sin valoración personal."],
    ["Expresión y presentación", 20, "Texto claro y ordenado, con pocos errores y buena presentación.", "Texto ordenado, con algunos errores.", "Texto desordenado o con bastantes errores.", "Texto ilegible o con muchos errores."]]),
  /* ── Trabajos y proyectos ── */
  r("poster", "proyecto", "Póster o mural", [
    ["Contenido", 35, "Información correcta, completa y resumida con sus palabras; se entiende el tema sin más explicaciones.", "Información correcta y bastante completa.", "Información incompleta, con algún error o copiada.", "Información escasa o con errores graves."],
    ["Diseño y legibilidad", 25, "Título visible, texto legible a distancia; colores y espacios que ordenan la información.", "Título y texto legibles; diseño algo recargado o con huecos.", "Letra pequeña o desorden que dificulta leerlo.", "No se lee o no tiene ningún orden."],
    ["Imágenes, esquemas y gráficos", 20, "Imágenes y esquemas pertinentes, con pie o explicación, que aclaran el contenido.", "Imágenes adecuadas, alguna solo decorativa.", "Pocas imágenes o poco relacionadas con el tema.", "Sin imágenes o sin relación con el tema."],
    ["Fuentes y creatividad", 20, "Cita las fuentes de textos e imágenes; el enfoque es original y llama la atención.", "Cita las fuentes; presentación cuidada.", "Cita alguna fuente; presentación poco cuidada.", "No cita fuentes y el mural está descuidado."]]),
  r("digital", "proyecto", "Presentación digital (diapositivas)", [
    ["Contenido y rigor", 35, "Información correcta, relevante y bien seleccionada; cubre todos los apartados pedidos.", "Información correcta que cubre casi todos los apartados.", "Información incompleta o con algún error.", "Información escasa, errónea o copiada."],
    ["Diseño de las diapositivas", 25, "Poco texto por diapositiva, letra legible, diseño coherente y buen contraste.", "Diseño coherente, con alguna diapositiva cargada de texto.", "Mucho texto, letra pequeña o diseño poco uniforme.", "Diapositivas ilegibles o con párrafos copiados."],
    ["Recursos multimedia", 20, "Imágenes, gráficos o vídeos de calidad que explican el contenido, con su fuente.", "Recursos adecuados, alguno sin fuente o solo decorativo.", "Pocos recursos o de baja calidad.", "Sin recursos o sin relación con el tema."],
    ["Estructura y fuentes", 20, "Portada, índice, desarrollo, conclusión y diapositiva final de fuentes.", "Portada, desarrollo y conclusión; fuentes incompletas.", "Falta la conclusión o las fuentes; el orden es irregular.", "Sin estructura ni fuentes."]]),
  r("maqueta", "proyecto", "Maqueta o modelo", [
    ["Fidelidad y rigor", 30, "Representa el objeto o fenómeno con exactitud, con proporciones y detalles correctos.", "Representa bien el objeto, con algún detalle impreciso.", "Representación aproximada, con errores en partes importantes.", "No se reconoce lo que representa."],
    ["Construcción y acabado", 25, "Sólida, limpia y bien terminada; materiales bien elegidos y bien unidos.", "Bien construida, con algún detalle de acabado mejorable.", "Poco resistente o con acabado descuidado.", "Se rompe, está sin terminar o muy descuidada."],
    ["Explicación y rótulos", 25, "Tiene las partes rotuladas y explica con seguridad cómo funciona o qué representa.", "Tiene las partes rotuladas y explica lo básico.", "Pocos rótulos; le cuesta explicar la maqueta.", "Sin rótulos ni explicación."],
    ["Creatividad y reutilización de materiales", 20, "Aporta soluciones ingeniosas y usa materiales reciclados o reutilizados.", "Alguna solución propia y algún material reciclado.", "Sigue un modelo sin aportar ideas propias.", "Copia o compra la maqueta hecha."]]),
  r("video", "proyecto", "Vídeo o pódcast", [
    ["Contenido y guion", 35, "Guion propio, con información correcta y bien ordenada (inicio, desarrollo y cierre).", "Guion claro, con información correcta.", "Guion improvisado o con información incompleta.", "Sin guion o con información incorrecta."],
    ["Calidad técnica (imagen y sonido)", 20, "Se ve y se oye bien todo el tiempo, sin ruidos ni cortes bruscos.", "Buena calidad, con algún fallo puntual de sonido o imagen.", "Fallos frecuentes que dificultan seguirlo.", "No se oye o no se ve bien."],
    ["Edición y recursos", 20, "Edición cuidada: títulos, transiciones, música o imágenes con licencia que ayudan a entender.", "Edición correcta, con algún recurso de apoyo.", "Edición mínima o recursos que distraen.", "Sin edición o con recursos inapropiados."],
    ["Expresión y duración", 25, "Habla con claridad y naturalidad, sin leer, y se ajusta a la duración pedida.", "Habla con claridad; se pasa o se queda corto por poco.", "Lee el guion de forma monótona o se aleja bastante de la duración.", "No se le entiende o está muy lejos de la duración pedida."]]),
  /* ── Trabajo en grupo ── */
  r("coop", "grupo", "Trabajo cooperativo con roles", [
    ["Cumplimiento del rol", 30, "Cumple todas las funciones de su rol (coordinador, secretario, portavoz…) y lo hace bien.", "Cumple las funciones de su rol casi siempre.", "Cumple su rol solo si se le recuerda.", "No cumple su rol o hace el de otro."],
    ["Interdependencia y ayuda", 25, "Se asegura de que todos entienden la tarea y ayuda a quien lo necesita.", "Ayuda cuando se lo piden.", "Trabaja por su cuenta sin preocuparse por el grupo.", "Se desentiende del grupo o le impide avanzar."],
    ["Comunicación en el grupo", 20, "Habla con el volumen acordado, escucha y respeta los turnos de palabra.", "Escucha y respeta los turnos casi siempre.", "Interrumpe a menudo o habla demasiado alto.", "No escucha y genera conflictos."],
    ["Aprendizaje individual", 25, "Puede explicar todo el trabajo del grupo, no solo su parte.", "Explica bien su parte y algo del resto.", "Explica solo su parte, con dificultad.", "No sabe explicar el trabajo."]]),
  r("autogr", "grupo", "Autoevaluación del grupo", [
    ["Planificación", 25, "Repartimos tareas y plazos desde el principio, los apuntamos en un plan y lo seguimos.", "Repartimos tareas y plazos y casi siempre los cumplimos.", "Repartimos las tareas tarde o sin plazos claros.", "No nos organizamos: cada uno hizo lo que quiso."],
    ["Participación equilibrada", 25, "Todos trabajamos de forma parecida y aportamos ideas.", "Casi todos trabajamos de forma parecida.", "Algunos hicieron mucho más que otros.", "Una o dos personas hicieron todo el trabajo."],
    ["Clima y resolución de conflictos", 25, "Nos escuchamos y resolvimos los desacuerdos hablando hasta llegar a acuerdos.", "Hubo algún desacuerdo que resolvimos con ayuda.", "Hubo conflictos que frenaron el trabajo.", "Los conflictos nos impidieron trabajar juntos."],
    ["Valoración del resultado y mejora", 25, "Sabemos qué hicimos bien y proponemos mejoras concretas para la próxima vez.", "Sabemos qué hicimos bien y proponemos alguna mejora general.", "Valoramos el resultado sin proponer mejoras.", "No sabemos valorar nuestro trabajo."]]),
  r("coev", "grupo", "Coevaluación de un compañero", [
    ["Trabajo y responsabilidad", 30, "Hizo su parte completa, a tiempo y bien hecha.", "Hizo su parte a tiempo, con algún detalle mejorable.", "Hizo su parte tarde o incompleta.", "No hizo su parte."],
    ["Actitud con el grupo", 25, "Fue amable, escuchó a todos y animó al grupo.", "Fue respetuoso y escuchó casi siempre.", "A veces no escuchaba o se enfadaba.", "Faltó al respeto o molestó al grupo."],
    ["Aportaciones", 25, "Sus ideas mejoraron mucho el trabajo.", "Aportó alguna idea útil.", "Aportó poco y siguió lo que decían otros.", "No aportó nada."],
    ["Asistencia y puntualidad", 20, "Vino a todas las sesiones y reuniones, puntual y con el material.", "Faltó o llegó tarde una vez.", "Faltó o llegó tarde varias veces, o vino sin material.", "Faltó casi siempre o no trajo nada."]]),
  r("pareja", "grupo", "Trabajo en pareja (tutoría entre iguales)", [
    ["Implicación en la tarea", 30, "Trabaja toda la sesión con su pareja y terminan la tarea juntos.", "Trabaja casi toda la sesión y termina la tarea.", "Se distrae a menudo y la tarea queda a medias.", "No trabaja ni deja trabajar a su pareja."],
    ["Ayuda y explicación", 30, "Explica paso a paso sin dar la respuesta y comprueba que su pareja lo ha entendido.", "Explica cuando su pareja lo necesita, a veces dándole la respuesta.", "Da las respuestas sin explicar o explica poco.", "No ayuda o se burla de los errores."],
    ["Escucha y turnos", 20, "Alterna los papeles de tutor y tutorado, escucha y deja pensar al otro.", "Alterna los papeles y escucha casi siempre.", "Acapara la tarea o no deja hablar a su pareja.", "No respeta los turnos ni escucha."],
    ["Progreso de los dos", 20, "Los dos mejoran claramente respecto a su punto de partida.", "Los dos mejoran algo.", "Solo mejora uno de los dos.", "Ninguno de los dos mejora."]]),
  /* ── Resolución de problemas ── */
  r("calculo", "problemas", "Ejercicios de cálculo", [
    ["Procedimiento", 35, "Aplica el procedimiento correcto (jerarquía de operaciones, propiedades, fracciones) y escribe todos los pasos.", "Procedimiento correcto, con algún paso sin escribir.", "Procedimiento con errores en algunos pasos o muy incompleto.", "Procedimiento incorrecto o solo pone el resultado."],
    ["Exactitud de los resultados", 35, "Todos los resultados son correctos.", "Casi todos los resultados son correctos.", "Aproximadamente la mitad de los resultados son correctos.", "Casi todos los resultados son incorrectos."],
    ["Notación y orden", 15, "Usa bien signos, paréntesis e igualdades; todo ordenado de arriba abajo.", "Notación correcta, con algún descuido.", "Igualdades mal encadenadas o signos olvidados con frecuencia.", "Desordenado; no se puede seguir."],
    ["Simplificación y resultado final", 15, "Da el resultado simplificado y destacado (fracción irreducible, unidades, redondeo pedido).", "Resultados destacados, alguno sin simplificar.", "Resultados sin simplificar o sin destacar.", "No da resultado final."]]),
  r("razona", "problemas", "Razonamiento y explicación matemática", [
    ["Justificación de los pasos", 35, "Explica con palabras por qué da cada paso y qué propiedad o regla usa.", "Explica los pasos principales.", "Explica poco; casi todo son operaciones sin justificar.", "No justifica nada."],
    ["Lenguaje matemático", 25, "Usa con precisión el vocabulario y los símbolos (variable, proporción, ≤, ≈…).", "Vocabulario y símbolos correctos casi siempre.", "Confunde algunos términos o símbolos.", "No usa lenguaje matemático o lo usa mal."],
    ["Representaciones", 20, "Apoya el razonamiento con tablas, dibujos, gráficos o esquemas útiles.", "Usa alguna representación adecuada.", "Representación poco útil o con errores.", "Sin representaciones cuando hacían falta."],
    ["Conclusión y generalización", 20, "Saca una conclusión clara y la relaciona con otros casos o la generaliza.", "Saca una conclusión clara.", "Conclusión confusa o incompleta.", "Sin conclusión."]]),
  r("examen", "problemas", "Examen o prueba escrita", [
    ["Dominio de los contenidos", 40, "Responde bien a casi todas las preguntas, también a las de aplicar y relacionar.", "Responde bien a la mayoría de preguntas de conocimiento y a algunas de aplicación.", "Responde bien solo a las preguntas básicas.", "Responde mal o deja en blanco la mayoría."],
    ["Razonamiento y procedimientos", 30, "Muestra el desarrollo completo y razonado de cada respuesta.", "Muestra el desarrollo, con algún paso sin justificar.", "Desarrollo incompleto o con errores de procedimiento.", "Solo resultados o respuestas sin desarrollo."],
    ["Expresión y vocabulario específico", 15, "Responde con frases completas y vocabulario propio de la materia.", "Responde con claridad y vocabulario adecuado casi siempre.", "Respuestas escuetas o con vocabulario impreciso.", "Respuestas confusas o que no responden a lo preguntado."],
    ["Presentación", 15, "Letra clara, respuestas numeradas, márgenes y sin tachones.", "Ordenado, con algún tachón.", "Desordenado o difícil de leer en algunas partes.", "Ilegible o muy desordenado."]]),
  r("graf", "problemas", "Gráficas, tablas y estadística", [
    ["Organización de los datos", 25, "Recoge los datos en una tabla completa, con frecuencias y totales correctos.", "Tabla correcta, con algún dato o total que falta.", "Tabla incompleta o con varios errores.", "No organiza los datos."],
    ["Elaboración de la gráfica", 30, "Elige el tipo de gráfica adecuado, con título, ejes rotulados, escala y unidades correctas.", "Gráfica adecuada, con algún rótulo o unidad que falta.", "Gráfica con escala irregular o de un tipo poco adecuado.", "Gráfica incorrecta o sin hacer."],
    ["Cálculo de parámetros", 20, "Calcula bien media, mediana, moda y rango (o lo que se pida) y sabe cuál conviene usar.", "Calcula bien casi todos los parámetros.", "Errores en varios parámetros.", "No calcula los parámetros o están todos mal."],
    ["Interpretación y conclusiones", 25, "Interpreta los datos, detecta tendencias o valores raros y saca conclusiones justificadas.", "Interpreta los datos y saca alguna conclusión.", "Describe los datos sin sacar conclusiones.", "No los interpreta o lo hace de forma errónea."]]),
  /* ── Prácticas y experimentos ── */
  r("lab", "practica", "Informe de laboratorio", [
    ["Objetivo e hipótesis", 15, "Plantea el objetivo con claridad y una hipótesis que se puede comprobar.", "Plantea el objetivo y una hipótesis algo vaga.", "Objetivo poco claro o sin hipótesis.", "No indica objetivo ni hipótesis."],
    ["Material y procedimiento", 20, "Lista todo el material y describe los pasos de forma que otra persona podría repetirlo.", "Material y pasos completos, con algún detalle que falta.", "Material incompleto o pasos desordenados.", "No describe el material ni el procedimiento."],
    ["Datos y resultados", 30, "Recoge los datos en tablas y gráficas con unidades y los describe con precisión.", "Tablas o gráficas correctas, con algún fallo en las unidades.", "Datos incompletos o mal organizados.", "Sin datos o con datos inventados."],
    ["Análisis y conclusiones", 25, "Interpreta los resultados, confirma o refuta la hipótesis y explica las posibles fuentes de error.", "Saca conclusiones relacionadas con la hipótesis.", "Conclusiones que repiten los resultados sin interpretarlos.", "Sin conclusiones o sin relación con los datos."],
    ["Presentación y vocabulario científico", 10, "Informe ordenado por apartados, con vocabulario científico preciso.", "Ordenado, con vocabulario adecuado casi siempre.", "Apartados mezclados o vocabulario impreciso.", "Desordenado y sin vocabulario científico."]]),
  r("experim", "practica", "Práctica de laboratorio (trabajo en el aula)", [
    ["Normas de seguridad", 25, "Cumple todas las normas (bata, gafas, pelo recogido, manejo de productos) sin que se le recuerden.", "Cumple las normas con algún recordatorio.", "Olvida normas importantes varias veces.", "Pone en riesgo su seguridad o la de otros."],
    ["Manejo del material e instrumentos", 25, "Usa los instrumentos con precisión (mide, enrasa, pesa) y los cuida.", "Usa bien los instrumentos, con alguna imprecisión.", "Comete errores frecuentes al medir o al manejar el material.", "No sabe usar el material o lo estropea."],
    ["Seguimiento del procedimiento", 20, "Sigue el guion paso a paso y anota las observaciones mientras trabaja.", "Sigue el guion con algún despiste; anota casi todo.", "Se salta pasos o anota poco.", "No sigue el guion ni anota nada."],
    ["Observación y explicación", 20, "Describe lo que observa y lo explica con conceptos de la materia.", "Describe lo que observa con alguna explicación.", "Describe lo observado sin explicarlo.", "No observa ni explica."],
    ["Orden y limpieza del puesto", 10, "Deja el puesto limpio y el material recogido en su sitio.", "Recoge casi todo.", "Hay que recordarle que recoja.", "Deja el puesto sucio y desordenado."]]),
  r("taller", "practica", "Práctica de taller (Tecnología / FP)", [
    ["Planificación y diseño", 20, "Hace bocetos y planos con medidas, y una lista de materiales y pasos antes de empezar.", "Hace un boceto con medidas y alguna previsión de materiales.", "Boceto sin medidas o planificación muy pobre.", "Empieza sin planificar."],
    ["Uso de herramientas y seguridad", 30, "Elige y usa bien las herramientas y cumple siempre las normas de seguridad (EPI, orden de uso).", "Usa bien las herramientas y cumple las normas con algún recordatorio.", "Usa mal alguna herramienta o se salta normas de seguridad.", "Uso peligroso de las herramientas o no cumple las normas."],
    ["Calidad y precisión del producto", 30, "El producto funciona, se ajusta a las medidas y tiene un acabado cuidado.", "Funciona y casi se ajusta a las medidas; acabado mejorable.", "Funciona a medias o con medidas poco precisas.", "No funciona o está sin terminar."],
    ["Orden, limpieza y aprovechamiento", 20, "Aprovecha los materiales, cuida el puesto y recoge todo al terminar.", "Recoge y cuida el puesto casi siempre.", "Desperdicia material o hay que recordarle que recoja.", "Desperdicia material y deja el puesto desordenado."]]),
  r("efisica", "practica", "Educación Física (práctica motriz)", [
    ["Ejecución técnica", 30, "Realiza los gestos técnicos de forma correcta, coordinada y eficaz.", "Realiza los gestos con algún fallo puntual.", "Realiza los gestos con errores frecuentes.", "No consigue realizar los gestos básicos."],
    ["Esfuerzo y superación", 25, "Se esfuerza toda la sesión y busca mejorar su propia marca o nivel.", "Se esfuerza casi toda la sesión.", "Se esfuerza solo a ratos o abandona ante la dificultad.", "No se esfuerza o se niega a participar."],
    ["Juego limpio y cooperación", 25, "Respeta reglas, compañeros y rivales, y acepta el resultado con deportividad.", "Respeta las reglas y a los demás casi siempre.", "Protesta o se salta las reglas a menudo.", "Juega de forma agresiva o falta al respeto."],
    ["Hábitos saludables y seguridad", 20, "Trae ropa adecuada, calienta, se hidrata y cuida su higiene y el material.", "Cumple casi todos los hábitos.", "Olvida a menudo la ropa o no calienta.", "No trae ropa ni respeta los hábitos ni el material."]]),
  r("campo", "practica", "Salida de campo o visita", [
    ["Preparación previa", 15, "Trae el material pedido y conoce el objetivo de la salida.", "Trae casi todo el material y sabe para qué se sale.", "Olvida material o no sabe qué se va a observar.", "No trae nada ni conoce el objetivo."],
    ["Observación y toma de datos", 35, "Anota observaciones detalladas con fecha, lugar, dibujos o fotos y datos medidos.", "Anota las observaciones principales con algún dato.", "Notas escasas o sin datos concretos.", "No toma notas."],
    ["Comportamiento y respeto del entorno", 25, "Sigue las indicaciones, respeta el entorno y a las personas y no se separa del grupo.", "Se comporta bien, con algún recordatorio.", "Se distrae o hay que llamarle la atención varias veces.", "No respeta las normas ni el entorno."],
    ["Trabajo posterior", 25, "Elabora el cuaderno o informe de campo y relaciona lo observado con lo visto en clase.", "Elabora el informe con lo observado.", "Informe incompleto o sin relación con lo trabajado.", "No entrega el informe."]]),
  /* ── Cuaderno, actitud y hábitos ── */
  r("deberes", "actitud", "Deberes y puntualidad en las entregas", [
    ["Entrega a tiempo", 35, "Entrega todas las tareas en la fecha indicada.", "Entrega casi todas las tareas a tiempo.", "Entrega a menudo con retraso.", "No entrega o entrega casi siempre fuera de plazo."],
    ["Tareas completas", 30, "Hace todas las actividades, también las que le cuestan.", "Hace casi todas las actividades.", "Deja bastantes actividades sin hacer.", "Hace muy pocas actividades o ninguna."],
    ["Trabajo propio y esfuerzo", 20, "Las tareas son suyas, con intentos razonados aunque se equivoque.", "Trabajo propio, con poco desarrollo en algunas respuestas.", "Respuestas muy breves o en parte copiadas.", "Copiado o hecho sin ningún esfuerzo."],
    ["Revisión y corrección", 15, "Corrige las tareas en clase y pregunta lo que no entiende.", "Corrige casi todas las tareas.", "Corrige solo si se le pide.", "No corrige ni pregunta."]]),
  r("material", "actitud", "Material y organización personal", [
    ["Trae el material", 30, "Trae todos los días el libro, el cuaderno y el material propio de la materia.", "Olvida el material alguna vez.", "Olvida el material a menudo.", "Casi nunca trae el material."],
    ["Agenda y planificación", 25, "Apunta tareas y exámenes en la agenda y se organiza para cumplirlos.", "Apunta casi siempre las tareas y los exámenes.", "Apunta solo a veces; se le olvidan tareas.", "No usa la agenda ni sabe qué tiene que hacer."],
    ["Cuidado del material", 20, "Cuida su material, el de los compañeros y el del centro.", "Cuida el material casi siempre.", "Descuida o pierde material con frecuencia.", "Estropea el material propio o el ajeno."],
    ["Orden del espacio de trabajo", 25, "Mesa, carpeta y archivos digitales ordenados; encuentra todo enseguida.", "Bastante ordenado; tarda un poco en encontrar las cosas.", "Desordenado; pierde hojas o archivos.", "Muy desordenado; no encuentra nada."]]),
  r("conviv", "actitud", "Convivencia y respeto", [
    ["Respeto a compañeros y profesorado", 30, "Trata a todos con respeto y amabilidad, también cuando no está de acuerdo.", "Trata a los demás con respeto casi siempre.", "Alguna falta de respeto, burla o mala contestación.", "Faltas de respeto frecuentes o graves."],
    ["Cumplimiento de las normas", 25, "Cumple siempre las normas del aula y del centro sin que se le recuerden.", "Cumple las normas con algún recordatorio.", "Incumple normas a menudo (móvil, salir sin permiso, interrumpir).", "Incumple las normas de forma constante."],
    ["Clima de aula", 20, "Ayuda a crear ambiente de trabajo: guarda silencio cuando toca y no distrae.", "Mantiene el ambiente de trabajo casi siempre.", "Distrae a los demás o habla cuando no toca.", "Impide dar clase con frecuencia."],
    ["Empatía y resolución de conflictos", 25, "Ayuda a quien lo necesita, incluye a todos y resuelve los conflictos hablando.", "Ayuda si se le pide y resuelve los conflictos con ayuda.", "Le cuesta ponerse en el lugar del otro; no resuelve los conflictos.", "Provoca conflictos o excluye a compañeros."]]),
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

const API = {TIPOS, LISTAS, NIV, LIM, pedirIA, leer, nota};
if (typeof module !== "undefined" && module.exports) module.exports = API; else raiz.LYARubricas = API;
})(typeof window !== "undefined" ? window : globalThis);
