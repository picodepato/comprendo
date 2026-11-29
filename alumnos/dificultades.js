/* Dificultades del alumnado: la lista del departamento de orientación (resumida) para «Mis alumnos», el botón
   «Recomendaciones», el plano de clase (dónde sentarlo) y los ajustes de las actividades sin IA.
   Las claves facil, nee, tdah, dislexia, tea, idioma, dibujos, muchos y normal son las de siempre
   (LYATemasProfe.DIFICULTADES y perfil:<alumno>.dif); las demás son nuevas.
   Cada una: {k, ic, n (nombre), d (qué es, una frase), rec (recomendaciones para el aula), plano, ajustes}
   - plano: {fila: 1 | 2 (sentarlo en las primeras filas), junto: "ayudante" | "amigo" (con quién), lejos: ["ventana", "puerta"], grupo: "pequeno"}
   - ajustes (para las actividades, sin IA): masTiempo, sinTiempo, menosPreguntas, letraGrande, leerEnVoz, pasoAPaso,
     calculadora, sinOrtografia, pictos, traductor, pistas */
(() => {
const L = [
  {k: "tdah", ic: "⚡", n: "TDAH", d: "Le cuesta mantener la atención y puede ser inquieto o impulsivo.",
    rec: ["Siéntalo cerca de ti y delante de la pizarra.", "Divide las tareas largas en partes cortas.", "Da instrucciones simples, de una en una, y comprueba que las ha entendido.",
      "Enséñale la agenda de la sesión: qué se va a hacer y qué se espera de él.", "Evita las actividades con límite de tiempo y respeta su tiempo para responder.",
      "Destaca las palabras clave y acostúmbralo a revisar lo que entrega.", "Déjale moverse de vez en cuando (repartir material, borrar la pizarra).",
      "Supervisa y da feedback a menudo; déjale elegir alguna tarea.", "Conducta: tono bajo y tranquilo, sin enfrentamientos; di las normas mirándole a los ojos y explica las consecuencias."],
    plano: {fila: 1, lejos: ["ventana", "puerta"], junto: "ayudante"}, ajustes: {sinTiempo: true, menosPreguntas: true, pasoAPaso: true, pistas: true}},
  {k: "dislexia", ic: "🔤", n: "Dislexia (DEA-L)", d: "Le cuesta leer: lee más lento, se cansa y puede no entender lo que lee aunque sepa el contenido.",
    rec: ["Siéntalo cerca de la pizarra y de ti.", "Comprueba siempre que ha entendido lo escrito: explícaselo también en voz alta.",
      "Usa imágenes, esquemas, vídeos y audio además del texto.", "Si lee en voz alta, que sean frases cortas que pueda leer bien; reduce la cantidad, no le des más tiempo.",
      "Evalúa también de forma oral; en los exámenes escritos usa test, verdadero/falso o completar con una palabra.", "Lee los enunciados en voz alta antes del examen y avisa con antelación de las fechas.",
      "No le bajes nota por ortografía, puntuación o letra.", "Dale apuntes escritos («texto seguro»): no le hagas estudiar de sus propios apuntes ni copiar enunciados.",
      "Dicta más despacio y deja que use el ordenador cuando se pueda."],
    plano: {fila: 2}, ajustes: {leerEnVoz: true, letraGrande: true, sinOrtografia: true, menosPreguntas: true}},
  {k: "disgrafia", ic: "✍️", n: "Disgrafía / disortografía (DEA-E)", d: "Le cuesta escribir: letra, ortografía y escribir al dictado.",
    rec: ["Siéntalo cerca de la pizarra y de ti.", "Evalúa también de forma oral; si es por escrito, repasa las respuestas con él a solas.",
      "Usa preguntas de verdadero/falso o completar con una o dos palabras en vez de redactar.", "No le bajes nota por ortografía, puntuación o mala letra.",
      "Dicta más despacio, dale más tiempo y apuntes escritos para estudiar.", "No le hagas copiar enunciados y no le dejes corregir solo sus dictados.",
      "Ayúdale a hacer un cuaderno de ortografía con las reglas que más le cuestan.", "Controla la cantidad de deberes, no la dificultad.",
      "Comenta las correcciones en privado y corrige solo lo que estáis trabajando.", "Déjale entregar trabajos hechos con ordenador."],
    plano: {fila: 2}, ajustes: {sinOrtografia: true, masTiempo: true, menosPreguntas: true}},
  {k: "discalculia", ic: "🔢", n: "Discalculia (DEA-C)", d: "Le cuestan los números, el cálculo y el razonamiento matemático.",
    rec: ["Dale más tiempo para los conceptos básicos y prioriza que los entienda antes que mecanizar.", "Usa ejemplos de la vida real y material visual o manipulativo.",
      "Da las instrucciones paso a paso y por escrito; léele los problemas para asegurarte de que los entiende.", "Déjale contar con los dedos, tener las tablas, las fórmulas y usar calculadora cuando no se trabaja el cálculo.",
      "En los exámenes: más tiempo o menos ejercicios.", "Ponle un compañero que le ayude a apuntar lo importante.",
      "No lo dejes en evidencia: no le hagas calcular en voz alta ni salir a la pizarra, y no le devuelvas ejercicios llenos de correcciones en rojo.",
      "Cuida su ánimo: es muy sensible al fracaso."],
    plano: {junto: "ayudante"}, ajustes: {calculadora: true, pasoAPaso: true, masTiempo: true, menosPreguntas: true, pistas: true}},
  {k: "nee", ic: "🧩", n: "Discapacidad intelectual", d: "Aprende a un ritmo más lento y necesita más apoyo para razonar, recordar y organizarse.",
    rec: ["Trabaja en periodos cortos y alárgalos poco a poco.", "Repite muchas veces las tareas ya hechas para que las recuerde.",
      "Guíale en las actividades hasta que las pueda hacer solo.", "Dale muchas oportunidades de éxito y sube la dificultad poco a poco.",
      "Relaciona lo que aprende con su vida diaria.", "Motívale con materiales llamativos y variados.", "Espera con paciencia su respuesta y ayúdale a responder cada vez más rápido."],
    plano: {fila: 2, junto: "ayudante"}, ajustes: {menosPreguntas: true, letraGrande: true, pasoAPaso: true, pistas: true, sinTiempo: true}},
  {k: "tea", ic: "🧠", n: "TEA (trastorno del espectro autista)", d: "Le cuesta la comunicación y la relación social, y necesita rutinas; puede ser muy sensible al ruido o la luz.",
    rec: ["Habla sin dobles sentidos ni ironías.", "Ayúdale a entender las intenciones de los demás y a volver al tema de la conversación.",
      "Organiza las tareas paso a paso y dale las pautas por escrito.", "Mantén rutinas previsibles y anticipa los cambios (de aula, de actividad).",
      "No le fuerces a relacionarse ni a exponer en grupo si le causa mucho estrés.", "Incluye sus intereses en las actividades.",
      "Si le molesta el ruido o la luz, déjale ir a un sitio tranquilo o quita lo que le molesta.", "Usa pictogramas y apoyos visuales."],
    plano: {lejos: ["puerta", "ventana"], junto: "amigo"}, ajustes: {pictos: true, pasoAPaso: true, sinTiempo: true}},
  {k: "tel", ic: "💬", n: "TEL (trastorno específico del lenguaje)", d: "Le cuesta entender y usar el lenguaje: vocabulario, gramática y conversar.",
    rec: ["Usa frases sencillas y habla un poco más despacio, con naturalidad.", "Acompaña lo que dices con gestos, imágenes y vídeos.",
      "Dirígete a él por su nombre y da una sola instrucción cada vez.", "Haz preguntas de elegir entre dos («¿es un coche o un avión?») en vez de preguntas abiertas.",
      "No le corrijas de forma directa ni le exijas hablar.", "Evita las actividades con tiempo: mejor cortas y escalonadas.",
      "Hazle un diccionario visual personal.", "Supervisa y dale feedback; cuida su autoestima."],
    plano: {fila: 1}, ajustes: {pictos: true, letraGrande: true, sinTiempo: true, menosPreguntas: true}},
  {k: "tnd", ic: "🌩️", n: "TND (trastorno negativista desafiante)", d: "Muestra a menudo una conducta desafiante, irritable o poco cooperativa con los adultos y compañeros.",
    rec: ["Refuerza mucho lo que hace bien: elogios, atención y pequeñas recompensas.", "Siéntalo junto a un compañero que sea buen modelo.",
      "Usa contratos y autorregistros de conducta pactados con él.", "Trabaja el autocontrol, la espera y la resolución de problemas.",
      "Ante la conducta no deseada: ignora lo menor, tiempo fuera y control de lo que la provoca, de forma coherente.",
      "Vigila el patio y apunta las incidencias.", "Habla a menudo con la familia (agenda escolar).", "Haz actividades cooperativas para mantener su interés."],
    plano: {fila: 1, junto: "ayudante"}, ajustes: {}},
  {k: "mutismo", ic: "🤐", n: "Mutismo selectivo", d: "Es un trastorno de ansiedad: habla en casa, pero no en clase o con personas poco conocidas.",
    rec: ["Acepta que participe sin hablar: gestos, señales, señalar o escribir.", "Siéntalo junto a un amigo con quien ya habla.",
      "Trabaja en grupos pequeños.", "Evalúa de otras formas: por escrito o con audios grabados en casa.",
      "Ten un plan B («señala el trabajo que quieres») y una señal pactada para ir al baño.", "Hazle preguntas sencillas cada día: primero con un gesto, luego una palabra.",
      "Dale pequeñas responsabilidades y elógialo a menudo; evita la sobreprotección.", "Aprovecha sus intereses y sus puntos fuertes."],
    plano: {junto: "amigo", grupo: "pequeno"}, ajustes: {sinTiempo: true}},
  {k: "idioma", ic: "🌍", n: "Recién llegado (poco castellano)", d: "Acaba de llegar y aún no domina el idioma de clase.",
    rec: ["Deja que use el traductor en clase.", "Habla despacio, con frases simples, gestos e imágenes.",
      "Dale el vocabulario importante del tema y adelántale lo que se verá en la siguiente sesión.", "Da todas las instrucciones por escrito (trabajos, fechas) para que las pueda traducir.",
      "Ponle un compañero tutor o traductor.", "Evalúa de otras formas: más tiempo, preguntas traducidas o responder en su idioma.",
      "Respeta su «tiempo de silencio»: es normal al aprender una lengua.", "Haz que se sienta parte del grupo con actividades donde pueda participar."],
    plano: {junto: "ayudante"}, ajustes: {traductor: true, pictos: true, letraGrande: true, masTiempo: true}},
  {k: "facil", ic: "📖", n: "Lectura fácil", d: "Necesita textos más cortos y sencillos.",
    rec: ["Usa textos cortos con frases simples.", "Destaca las ideas importantes.", "Acompaña el texto con imágenes."],
    plano: {}, ajustes: {letraGrande: true, menosPreguntas: true}},
  {k: "dibujos", ic: "🖼️", n: "Más dibujos, menos texto", d: "Aprende mejor con apoyo visual.", rec: ["Usa imágenes, esquemas y pictogramas.", "Reduce el texto al mínimo."], plano: {}, ajustes: {pictos: true}},
  {k: "muchos", ic: "🔁", n: "Muchos ejercicios de repaso", d: "Necesita repetir para afianzar.", rec: ["Dale más ejercicios de repaso del mismo tipo.", "Repasa al empezar cada sesión."], plano: {}, ajustes: {}},
  {k: "normal", ic: "🎓", n: "Nivel normal del curso", d: "Sin adaptación.", rec: [], plano: {}, ajustes: {}}];

/* recomendaciones juntas de varias dificultades, sin repetir */
const recomendaciones = ks => { const v = new Set(); return L.filter(x => ks.includes(x.k)).map(x => ({...x, rec: x.rec.filter(r => !v.has(r) && v.add(r))})); };
/* lo que pide cada dificultad al sentarlo (para las normas del plano) */
const plano = ks => L.filter(x => ks.includes(x.k) && Object.keys(x.plano).length).map(x => ({k: x.k, n: x.n, ...x.plano}));
const ajustes = ks => Object.assign({}, ...L.filter(x => ks.includes(x.k)).map(x => x.ajustes));
window.LYADificultades = {LISTA: L, de: k => L.find(x => x.k === k), recomendaciones, plano, ajustes};
})();
