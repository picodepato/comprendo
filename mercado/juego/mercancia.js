/* «Mercado de palabras»: banco de palabras (cada una dentro de su frase, con su análisis morfológico) y reglas puras (sin DOM).
   La ficha se rellena «como en el cuaderno»: primero la categoría y luego cada rasgo. Qué rasgos se piden depende del curso. */
(() => {
const CATS = { sust: 'Sustantivo', adj: 'Adjetivo', det: 'Determinante', pron: 'Pronombre', verbo: 'Verbo', adv: 'Adverbio',
  prep: 'Preposición', conj: 'Conjunción', interj: 'Interjección', perif: 'Perífrasis verbal', loc: 'Locución' };
const T_IND = ['presente', 'pretérito perfecto simple', 'pretérito imperfecto', 'futuro simple', 'condicional simple',
  'pretérito perfecto compuesto', 'pretérito pluscuamperfecto', 'pretérito anterior', 'futuro compuesto', 'condicional compuesto'];
const T_SUB = ['presente', 'pretérito imperfecto', 'futuro simple', 'pretérito perfecto compuesto', 'pretérito pluscuamperfecto', 'futuro compuesto'];
/* rasgos: etiqueta, opciones, desde qué curso (0 = 1.º), y cuándo se muestran según lo que ya ha elegido el alumno */
const FIELDS = {
  gen: { label: 'Género', opts: ['masculino', 'femenino', 'neutro', 'no tiene'] },
  num: { label: 'Número', opts: ['singular', 'plural'], show: (v) => v.c !== 'verbo' || !v.forma || v.forma === 'personal' },
  prop: { label: 'Común o propio', opts: ['común', 'propio'], from: 1 },
  abs: { label: 'Concreto o abstracto', opts: ['concreto', 'abstracto'], from: 1 },
  col: { label: 'Individual o colectivo', opts: ['individual', 'colectivo'], from: 1 },
  grado: { label: 'Grado', opts: ['positivo', 'comparativo', 'superlativo'], from: 1 },
  dtipo: { label: 'Clase', opts: ['artículo', 'demostrativo', 'posesivo', 'numeral', 'indefinido', 'interrogativo', 'exclamativo'] },
  ptipo: { label: 'Clase', opts: ['personal', 'demostrativo', 'posesivo', 'numeral', 'indefinido', 'interrogativo', 'exclamativo', 'relativo'] },
  per: { label: 'Persona', opts: ['1.ª', '2.ª', '3.ª'], show: (v) => (v.c !== 'pron' || v.ptipo === 'personal') && (v.c !== 'verbo' || !v.forma || v.forma === 'personal') },
  forma: { label: 'Forma', opts: ['personal', 'infinitivo', 'gerundio', 'participio'], from: 2 },
  modo: { label: 'Modo', opts: ['indicativo', 'subjuntivo', 'imperativo'], show: (v) => !v.forma || v.forma === 'personal' },
  tiempo: { label: 'Tiempo', opts: (v) => v.modo === 'subjuntivo' ? T_SUB : v.modo === 'imperativo' ? ['presente'] : T_IND, show: (v) => !!v.modo && (!v.forma || v.forma === 'personal') },
  conj: { label: 'Conjugación', opts: ['1.ª (-ar)', '2.ª (-er)', '3.ª (-ir)'] },
  asp: { label: 'Aspecto', opts: ['perfectivo', 'imperfectivo'], from: 1, show: (v) => !v.forma || v.forma === 'personal' },
  voz: { label: 'Voz', opts: ['activa', 'pasiva'], from: 1, show: (v) => !v.forma || v.forma === 'personal' },
  reg: { label: 'Regular o irregular', opts: ['regular', 'irregular'], from: 2 },
  aclase: { label: 'Clase', opts: ['lugar', 'tiempo', 'modo', 'cantidad', 'afirmación', 'negación', 'duda'] },
  cclase: { label: 'Clase', opts: ['coordinante', 'subordinante'], from: 1 },
  pftipo: { label: 'Clase de perífrasis', opts: ['modal de obligación', 'modal de posibilidad o probabilidad', 'aspectual incoativa', 'aspectual durativa', 'aspectual terminativa', 'aspectual reiterativa'] },
  ltipo: { label: 'Clase de locución', opts: ['adverbial', 'preposicional', 'conjuntiva'] },
};
const BYCAT = { sust: ['gen', 'num', 'prop', 'abs', 'col'], adj: ['gen', 'num', 'grado'], det: ['dtipo', 'gen', 'num'], pron: ['ptipo', 'per', 'gen', 'num'],
  verbo: ['forma', 'per', 'num', 'modo', 'tiempo', 'conj', 'asp', 'voz', 'reg'], adv: ['aclase'], prep: [], conj: ['cclase'], interj: [], perif: ['pftipo'], loc: ['ltipo'] };
/* pistas y explicaciones de cada rasgo */
const TIP = {
  c: 'La categoría depende de lo que hace la palabra en esa frase: si nombra, si acompaña a un nombre, si lo sustituye, si es una acción…',
  gen: 'El género se ve en la concordancia: prueba con «el/la» o con un adjetivo al lado. Los pronombres «yo, tú, me, te» no tienen género; «esto, eso, lo» son neutros.',
  num: 'Singular si es uno; plural si son varios (mira la -s o -es y la concordancia).',
  prop: 'Los propios nombran a uno en concreto y van con mayúscula (Toledo, Ana); los comunes, a cualquiera de su clase.',
  abs: 'Concreto: se percibe con los sentidos. Abstracto: ideas, sentimientos o cualidades (alegría, bondad).',
  col: 'Colectivo: en singular nombra un conjunto (rebaño, ejército, arboleda).',
  grado: 'Positivo: la cualidad sin más. Comparativo: más/menos/tan… que/como. Superlativo: muy… o -ísimo.',
  dtipo: 'El determinante acompaña al nombre: artículo (el, la), demostrativo (este, ese, aquel), posesivo (mi, nuestro), numeral, indefinido (algún, mucho), interrogativo o exclamativo.',
  ptipo: 'El pronombre sustituye al nombre y va solo: personal (yo, me, lo), demostrativo (esto), posesivo (el mío), indefinido (muchos, uno), interrogativo (¿cuántos?), relativo (que, quien).',
  per: '1.ª persona: quien habla (yo, nosotros); 2.ª: a quien se habla (tú, vosotros); 3.ª: de quien se habla.',
  forma: 'Formas no personales: infinitivo (-ar, -er, -ir), gerundio (-ando, -iendo) y participio (-ado, -ido, o irregular: dicho, roto).',
  modo: 'Indicativo: hechos reales. Subjuntivo: deseos, dudas o lo que depende de otro verbo (ojalá, que…). Imperativo: órdenes.',
  tiempo: 'Fíjate en la terminación y en si lleva «haber» delante (los tiempos compuestos).',
  conj: 'Mira el infinitivo: -ar es 1.ª conjugación, -er 2.ª y -ir 3.ª.',
  asp: 'Perfectivo: la acción acabada (los tiempos compuestos y el pretérito perfecto simple). Imperfectivo: el resto.',
  voz: 'Pasiva: el sujeto recibe la acción y el verbo es ser + participio (fue escrita).',
  reg: 'Irregular: cambia la raíz o las terminaciones respecto al modelo (anduve, supe, dicho).',
  aclase: 'Pregúntale: ¿dónde? (lugar), ¿cuándo? (tiempo), ¿cómo? (modo), ¿cuánto? (cantidad); o si afirma, niega o duda.',
  cclase: 'Coordinante: une elementos del mismo nivel (y, o, pero). Subordinante: introduce una proposición que depende de otra (que, porque, si).',
  pftipo: 'Modales: obligación (tener que, haber de) o posibilidad (poder, deber de). Aspectuales: empieza (ir a, empezar a), dura (estar + gerundio), acaba (acabar de, dejar de) o se repite (volver a).',
  ltipo: 'Una locución son varias palabras que funcionan como una sola: adverbial (a menudo), preposicional (debajo de), conjuntiva (a pesar de que).',
  valor: 'Fíjate en lo que hace la palabra en esta frase concreta.',
};

/* banco: s = frase, w = la palabra o grupo subrayado (aparece en la frase), c = categoría, f = rasgos, i = infinitivo,
   x = rasgo extra propio de la palabra (valores de se, que, como, cuando…), only = solo esos rasgos, n = nota para la corrección */
const V = (per, num, modo, tiempo, conj, asp, voz = 'activa', reg = 'regular', forma = 'personal') => ({ forma, per, num, modo, tiempo, conj, asp, voz, reg });
const C1 = '1.ª (-ar)', C2 = '2.ª (-er)', C3 = '3.ª (-ir)';
const LEVELS = [
  { id: 1, name: '1.º ESO', market: 'El mercadillo del barrio', blurb: 'Categorías gramaticales: género y número, clases de determinantes, pronombres y adverbios, y el análisis completo del verbo.',
    cats: ['sust', 'adj', 'det', 'pron', 'verbo', 'adv', 'prep', 'conj', 'interj'],
    words: [
      { s: 'Antes cantábamos en el coro.', w: 'cantábamos', c: 'verbo', i: 'cantar', f: V('1.ª', 'plural', 'indicativo', 'pretérito imperfecto', C1, 'imperfectivo') },
      { s: 'Mis abuelas viven en un pueblo.', w: 'abuelas', c: 'sust', f: { gen: 'femenino', num: 'plural', prop: 'común', abs: 'concreto', col: 'individual' } },
      { s: 'Esa camiseta roja es nueva.', w: 'roja', c: 'adj', f: { gen: 'femenino', num: 'singular', grado: 'positivo' } },
      { s: 'Esa camiseta roja es nueva.', w: 'Esa', c: 'det', f: { dtipo: 'demostrativo', gen: 'femenino', num: 'singular' } },
      { s: 'Mañana comeremos paella.', w: 'comeremos', c: 'verbo', i: 'comer', f: V('1.ª', 'plural', 'indicativo', 'futuro simple', C2, 'imperfectivo') },
      { s: 'Nosotros llegamos tarde.', w: 'Nosotros', c: 'pron', f: { ptipo: 'personal', per: '1.ª', gen: 'masculino', num: 'plural' } },
      { s: 'Nosotros llegamos tarde.', w: 'tarde', c: 'adv', f: { aclase: 'tiempo' } },
      { s: 'Ayer escribiste una carta.', w: 'escribiste', c: 'verbo', i: 'escribir', f: V('2.ª', 'singular', 'indicativo', 'pretérito perfecto simple', C3, 'perfectivo') },
      { s: 'El perro ladra por las noches.', w: 'El', c: 'det', f: { dtipo: 'artículo', gen: 'masculino', num: 'singular' } },
      { s: 'Quizá llueva esta tarde.', w: 'Quizá', c: 'adv', f: { aclase: 'duda' } },
      { s: 'Quizá llueva esta tarde.', w: 'llueva', c: 'verbo', i: 'llover', f: V('3.ª', 'singular', 'subjuntivo', 'presente', C2, 'imperfectivo', 'activa', 'irregular') },
      { s: 'La biblioteca está cerca.', w: 'cerca', c: 'adv', f: { aclase: 'lugar' } },
      { s: 'El libro está sobre la mesa.', w: 'sobre', c: 'prep', f: {} },
      { s: 'Quiero pan y queso.', w: 'y', c: 'conj', f: { cclase: 'coordinante' } },
      { s: 'Nuestra casa es grande.', w: 'Nuestra', c: 'det', f: { dtipo: 'posesivo', gen: 'femenino', num: 'singular' } },
      { s: 'Habéis trabajado mucho.', w: 'Habéis trabajado', c: 'verbo', i: 'trabajar', f: V('2.ª', 'plural', 'indicativo', 'pretérito perfecto compuesto', C1, 'perfectivo') },
      { s: 'Habéis trabajado mucho.', w: 'mucho', c: 'adv', f: { aclase: 'cantidad' } },
      { s: 'Algunos alumnos faltaron hoy.', w: 'Algunos', c: 'det', f: { dtipo: 'indefinido', gen: 'masculino', num: 'plural' } },
      { s: 'Algunos alumnos faltaron hoy.', w: 'faltaron', c: 'verbo', i: 'faltar', f: V('3.ª', 'plural', 'indicativo', 'pretérito perfecto simple', C1, 'perfectivo') },
      { s: 'Ella dibuja muy bien.', w: 'Ella', c: 'pron', f: { ptipo: 'personal', per: '3.ª', gen: 'femenino', num: 'singular' } },
      { s: 'Ella dibuja muy bien.', w: 'bien', c: 'adv', f: { aclase: 'modo' } },
      { s: 'No tengo hambre.', w: 'No', c: 'adv', f: { aclase: 'negación' } },
      { s: 'Ojalá vinieras pronto.', w: 'vinieras', c: 'verbo', i: 'venir', f: V('2.ª', 'singular', 'subjuntivo', 'pretérito imperfecto', C3, 'imperfectivo', 'activa', 'irregular') },
      { s: 'Abre la ventana, por favor.', w: 'Abre', c: 'verbo', i: 'abrir', f: V('2.ª', 'singular', 'imperativo', 'presente', C3, 'imperfectivo') },
      { s: 'Esto es un secreto.', w: 'Esto', c: 'pron', f: { ptipo: 'demostrativo', gen: 'neutro', num: 'singular' } },
      { s: 'Los niños jugaban en el parque.', w: 'niños', c: 'sust', f: { gen: 'masculino', num: 'plural', prop: 'común', abs: 'concreto', col: 'individual' } },
      { s: 'Las manzanas maduras son dulces.', w: 'maduras', c: 'adj', f: { gen: 'femenino', num: 'plural', grado: 'positivo' } },
      { s: 'Te llamaré después.', w: 'Te', c: 'pron', f: { ptipo: 'personal', per: '2.ª', gen: 'no tiene', num: 'singular' } },
      { s: 'Te llamaré después.', w: 'llamaré', c: 'verbo', i: 'llamar', f: V('1.ª', 'singular', 'indicativo', 'futuro simple', C1, 'imperfectivo') },
      { s: '¡Ay, qué susto me has dado!', w: 'Ay', c: 'interj', f: {} },
    ] },
  { id: 2, name: '2.º ESO', market: 'El mercado de abastos', blurb: 'Clases de sustantivos, grados del adjetivo, más determinantes y pronombres, conjunciones, y aspecto y voz del verbo.',
    cats: ['sust', 'adj', 'det', 'pron', 'verbo', 'adv', 'prep', 'conj', 'interj'],
    words: [
      { s: 'El rebaño cruzó el río.', w: 'rebaño', c: 'sust', f: { gen: 'masculino', num: 'singular', prop: 'común', abs: 'concreto', col: 'colectivo' } },
      { s: 'Sentí una gran alegría.', w: 'alegría', c: 'sust', f: { gen: 'femenino', num: 'singular', prop: 'común', abs: 'abstracto', col: 'individual' } },
      { s: 'Visitamos Toledo en verano.', w: 'Toledo', c: 'sust', f: { gen: 'masculino', num: 'singular', prop: 'propio', abs: 'concreto', col: 'individual' } },
      { s: 'Necesito agua fresca.', w: 'agua', c: 'sust', f: { gen: 'femenino', num: 'singular', prop: 'común', abs: 'concreto', col: 'individual' }, n: 'Decimos «el agua» para que no choquen las dos aes, pero es femenino: «el agua fresca».' },
      { s: 'El ejército avanzó despacio.', w: 'ejército', c: 'sust', f: { gen: 'masculino', num: 'singular', prop: 'común', abs: 'concreto', col: 'colectivo' } },
      { s: 'Este examen es facilísimo.', w: 'facilísimo', c: 'adj', f: { gen: 'masculino', num: 'singular', grado: 'superlativo' } },
      { s: 'Tu hermano es más alto que tú.', w: 'más alto', c: 'adj', f: { gen: 'masculino', num: 'singular', grado: 'comparativo' } },
      { s: 'Esta película es tan buena como la otra.', w: 'tan buena', c: 'adj', f: { gen: 'femenino', num: 'singular', grado: 'comparativo' } },
      { s: 'Compré unos zapatos baratísimos.', w: 'baratísimos', c: 'adj', f: { gen: 'masculino', num: 'plural', grado: 'superlativo' } },
      { s: 'La casa del pueblo es antigua.', w: 'antigua', c: 'adj', f: { gen: 'femenino', num: 'singular', grado: 'positivo' } },
      { s: 'La carta fue escrita por Ana.', w: 'fue escrita', c: 'verbo', i: 'escribir', f: V('3.ª', 'singular', 'indicativo', 'pretérito perfecto simple', C3, 'perfectivo', 'pasiva') },
      { s: 'Habíamos terminado los deberes.', w: 'Habíamos terminado', c: 'verbo', i: 'terminar', f: V('1.ª', 'plural', 'indicativo', 'pretérito pluscuamperfecto', C1, 'perfectivo') },
      { s: 'Mi padre leía el periódico cada mañana.', w: 'leía', c: 'verbo', i: 'leer', f: V('3.ª', 'singular', 'indicativo', 'pretérito imperfecto', C2, 'imperfectivo') },
      { s: 'Hemos sido engañados.', w: 'Hemos sido engañados', c: 'verbo', i: 'engañar', f: V('1.ª', 'plural', 'indicativo', 'pretérito perfecto compuesto', C1, 'perfectivo', 'pasiva') },
      { s: 'Me alegra que vengas.', w: 'vengas', c: 'verbo', i: 'venir', f: V('2.ª', 'singular', 'subjuntivo', 'presente', C3, 'imperfectivo', 'activa', 'irregular') },
      { s: 'Me alegra que vengas.', w: 'que', c: 'conj', f: { cclase: 'subordinante' } },
      { s: 'Estudié mucho, pero suspendí.', w: 'pero', c: 'conj', f: { cclase: 'coordinante' } },
      { s: 'Muchos vinieron a la fiesta.', w: 'Muchos', c: 'pron', f: { ptipo: 'indefinido', gen: 'masculino', num: 'plural' } },
      { s: '¿Cuántos quieres?', w: 'Cuántos', c: 'pron', f: { ptipo: 'interrogativo', gen: 'masculino', num: 'plural' } },
      { s: 'Ese coche es el mío.', w: 'mío', c: 'pron', f: { ptipo: 'posesivo', gen: 'masculino', num: 'singular' }, n: '«El mío» va sin nombre: sustituye a «mi coche», así que es pronombre.' },
      { s: '¿Qué libro prefieres?', w: 'Qué', c: 'det', f: { dtipo: 'interrogativo', gen: 'masculino', num: 'singular' }, n: '«Qué» acompaña a «libro» y concuerda con él.' },
      { s: 'Aquellas montañas tienen nieve.', w: 'Aquellas', c: 'det', f: { dtipo: 'demostrativo', gen: 'femenino', num: 'plural' } },
      { s: 'Vosotras habréis llegado ya.', w: 'habréis llegado', c: 'verbo', i: 'llegar', f: V('2.ª', 'plural', 'indicativo', 'futuro compuesto', C1, 'perfectivo') },
      { s: 'Si tuviera tiempo, te ayudaría.', w: 'ayudaría', c: 'verbo', i: 'ayudar', f: V('1.ª', 'singular', 'indicativo', 'condicional simple', C1, 'imperfectivo') },
    ] },
  { id: 3, name: '3.º ESO', market: 'La lonja del puerto', blurb: 'Perífrasis verbales, formas no personales, locuciones, verbos irregulares y valores de «se» y «que».',
    cats: ['sust', 'adj', 'det', 'pron', 'verbo', 'adv', 'prep', 'conj', 'perif', 'loc'],
    words: [
      { s: 'Salió corriendo de casa.', w: 'corriendo', c: 'verbo', i: 'correr', f: { forma: 'gerundio', conj: C2, reg: 'regular' } },
      { s: 'Me encanta nadar.', w: 'nadar', c: 'verbo', i: 'nadar', f: { forma: 'infinitivo', conj: C1, reg: 'regular' } },
      { s: 'Dicho esto, se marchó.', w: 'Dicho', c: 'verbo', i: 'decir', f: { forma: 'participio', conj: C3, reg: 'irregular' }, n: 'El participio regular acabaría en -ido; «dicho» es irregular.' },
      { s: 'Anduvimos mucho aquel día.', w: 'Anduvimos', c: 'verbo', i: 'andar', f: V('1.ª', 'plural', 'indicativo', 'pretérito perfecto simple', C1, 'perfectivo', 'activa', 'irregular'), n: 'Lo regular sería «andamos»; «anduvimos» cambia la raíz.' },
      { s: 'Supe la verdad demasiado tarde.', w: 'Supe', c: 'verbo', i: 'saber', f: V('1.ª', 'singular', 'indicativo', 'pretérito perfecto simple', C2, 'perfectivo', 'activa', 'irregular') },
      { s: 'Tengo que estudiar más.', w: 'Tengo que estudiar', c: 'perif', f: { pftipo: 'modal de obligación' } },
      { s: 'Debe de estar en casa.', w: 'Debe de estar', c: 'perif', f: { pftipo: 'modal de posibilidad o probabilidad' } },
      { s: 'Empezó a llover de repente.', w: 'Empezó a llover', c: 'perif', f: { pftipo: 'aspectual incoativa' } },
      { s: 'Estoy leyendo un libro.', w: 'Estoy leyendo', c: 'perif', f: { pftipo: 'aspectual durativa' } },
      { s: 'Acabo de llegar a casa.', w: 'Acabo de llegar', c: 'perif', f: { pftipo: 'aspectual terminativa' } },
      { s: 'Volvió a llamar por teléfono.', w: 'Volvió a llamar', c: 'perif', f: { pftipo: 'aspectual reiterativa' } },
      { s: 'Viene a vernos a menudo.', w: 'a menudo', c: 'loc', f: { ltipo: 'adverbial' } },
      { s: 'El gato duerme debajo de la mesa.', w: 'debajo de', c: 'loc', f: { ltipo: 'preposicional' } },
      { s: 'Salió a pesar de que llovía.', w: 'a pesar de que', c: 'loc', f: { ltipo: 'conjuntiva' } },
      { s: 'Se venden pisos en esta calle.', w: 'Se', c: 'pron', only: [], x: { label: 'Valor de «se»', opts: ['reflexivo', 'recíproco', 'pronominal', 'pasiva refleja', 'impersonal', 'variante de «le»'], a: 'pasiva refleja' }, n: '«Pisos» es el sujeto (si lo pasas a singular, el verbo cambia: «se vende un piso»).' },
      { s: 'Se lo di a Juan ayer.', w: 'Se', c: 'pron', only: [], x: { label: 'Valor de «se»', opts: ['reflexivo', 'recíproco', 'pronominal', 'pasiva refleja', 'impersonal', 'variante de «le»'], a: 'variante de «le»' }, n: 'Es «le» (a Juan) que cambia a «se» delante de «lo»: «le di el libro» → «se lo di».' },
      { s: 'Juan se peina antes de salir.', w: 'se', c: 'pron', only: [], x: { label: 'Valor de «se»', opts: ['reflexivo', 'recíproco', 'pronominal', 'pasiva refleja', 'impersonal', 'variante de «le»'], a: 'reflexivo' }, n: 'Juan se peina a sí mismo.' },
      { s: 'Los dos amigos se abrazaron.', w: 'se', c: 'pron', only: [], x: { label: 'Valor de «se»', opts: ['reflexivo', 'recíproco', 'pronominal', 'pasiva refleja', 'impersonal', 'variante de «le»'], a: 'recíproco' }, n: 'Cada uno abrazó al otro («el uno al otro»).' },
      { s: 'Se arrepintió de todo.', w: 'Se', c: 'pron', only: [], x: { label: 'Valor de «se»', opts: ['reflexivo', 'recíproco', 'pronominal', 'pasiva refleja', 'impersonal', 'variante de «le»'], a: 'pronominal' }, n: 'El verbo es «arrepentirse»: no existe sin el pronombre.' },
      { s: 'Aquí se trabaja mucho.', w: 'se', c: 'pron', only: [], x: { label: 'Valor de «se»', opts: ['reflexivo', 'recíproco', 'pronominal', 'pasiva refleja', 'impersonal', 'variante de «le»'], a: 'impersonal' }, n: 'No hay sujeto ni nada que concuerde con el verbo.' },
      { s: 'El libro que leí era muy largo.', w: 'que', c: 'pron', only: [], x: { label: 'Valor de «que»', opts: ['pronombre relativo', 'conjunción completiva', 'conjunción comparativa', 'conjunción consecutiva'], a: 'pronombre relativo' }, n: 'Sustituye a «el libro» (leí el libro): es pronombre relativo.' },
      { s: 'Me dijo que vendría.', w: 'que', c: 'conj', only: [], x: { label: 'Valor de «que»', opts: ['pronombre relativo', 'conjunción completiva', 'conjunción comparativa', 'conjunción consecutiva'], a: 'conjunción completiva' }, n: 'Introduce lo que dijo («me lo dijo») y no sustituye a ningún nombre.' },
      { s: 'Corrió tanto que se cansó.', w: 'que', c: 'conj', only: [], x: { label: 'Valor de «que»', opts: ['pronombre relativo', 'conjunción completiva', 'conjunción comparativa', 'conjunción consecutiva'], a: 'conjunción consecutiva' }, n: 'Va con «tanto» y presenta la consecuencia.' },
      { s: 'Es más alto que yo.', w: 'que', c: 'conj', only: [], x: { label: 'Valor de «que»', opts: ['pronombre relativo', 'conjunción completiva', 'conjunción comparativa', 'conjunción consecutiva'], a: 'conjunción comparativa' }, n: 'Va con «más» y compara.' },
    ] },
  { id: 4, name: '4.º ESO', market: 'El gran mercado central', blurb: 'Nivel bachillerato: categorías dudosas, palabras que cambian de categoría y valores de «lo», «como» y «cuando».',
    cats: ['sust', 'adj', 'det', 'pron', 'verbo', 'adv', 'prep', 'conj', 'perif', 'loc'],
    words: [
      { s: 'No grites, habla bajo.', w: 'bajo', c: 'adv', f: { aclase: 'modo' }, n: 'Complementa al verbo «habla» y no varía (no concuerda con nada): es adverbio, aunque «bajo» también puede ser adjetivo o preposición.' },
      { s: 'Siempre hizo el bien.', w: 'bien', c: 'sust', only: ['gen', 'num', 'abs'], f: { gen: 'masculino', num: 'singular', abs: 'abstracto' }, n: 'Lleva artículo («el bien»): el adverbio se ha sustantivado.' },
      { s: 'El cantar de los pájaros me despierta.', w: 'cantar', c: 'sust', only: ['gen', 'num'], f: { gen: 'masculino', num: 'singular' }, n: 'Es un infinitivo sustantivado: lleva artículo y complemento del nombre («de los pájaros»).' },
      { s: 'Lo bueno se hace esperar.', w: 'Lo', c: 'det', only: ['dtipo', 'gen', 'num'], f: { dtipo: 'artículo', gen: 'neutro', num: 'singular' }, n: '«Lo» delante de un adjetivo es el artículo neutro: lo convierte en sustantivo («lo bueno»).' },
      { s: 'Lo vi ayer en el cine.', w: 'Lo', c: 'pron', f: { ptipo: 'personal', per: '3.ª', gen: 'masculino', num: 'singular' }, n: '«Lo» junto a un verbo sustituye a un nombre («vi a Pedro» → «lo vi»): pronombre personal átono.' },
      { s: 'Como no venías, me fui.', w: 'Como', c: 'conj', only: [], x: { label: 'Valor de «como»', opts: ['adverbio relativo de modo', 'conjunción causal', 'conjunción comparativa', 'conjunción condicional', 'forma del verbo comer'], a: 'conjunción causal' }, n: 'Equivale a «ya que no venías».' },
      { s: 'Lo hice como me dijiste.', w: 'como', c: 'adv', only: [], x: { label: 'Valor de «como»', opts: ['adverbio relativo de modo', 'conjunción causal', 'conjunción comparativa', 'conjunción condicional', 'forma del verbo comer'], a: 'adverbio relativo de modo' }, n: 'Equivale a «de la manera que me dijiste».' },
      { s: 'Es tan alto como su padre.', w: 'como', c: 'conj', only: [], x: { label: 'Valor de «como»', opts: ['adverbio relativo de modo', 'conjunción causal', 'conjunción comparativa', 'conjunción condicional', 'forma del verbo comer'], a: 'conjunción comparativa' }, n: 'Va con «tan» y compara.' },
      { s: 'Como no estudies, suspenderás.', w: 'Como', c: 'conj', only: [], x: { label: 'Valor de «como»', opts: ['adverbio relativo de modo', 'conjunción causal', 'conjunción comparativa', 'conjunción condicional', 'forma del verbo comer'], a: 'conjunción condicional' }, n: '«Como» + subjuntivo equivale a «si no estudias».' },
      { s: 'Como fruta todos los días.', w: 'Como', c: 'verbo', i: 'comer', f: V('1.ª', 'singular', 'indicativo', 'presente', C2, 'imperfectivo') },
      { s: '¿Cuándo vuelves a casa?', w: 'Cuándo', c: 'adv', only: [], x: { label: 'Valor de «cuando»', opts: ['adverbio interrogativo', 'adverbio relativo', 'preposición'], a: 'adverbio interrogativo' }, n: 'Lleva tilde y pregunta por el tiempo.' },
      { s: 'Te llamaré cuando llegue.', w: 'cuando', c: 'adv', only: [], x: { label: 'Valor de «cuando»', opts: ['adverbio interrogativo', 'adverbio relativo', 'preposición'], a: 'adverbio relativo' }, n: 'Introduce una subordinada de tiempo. La gramática académica lo considera adverbio relativo; algunos libros lo llaman conjunción temporal.' },
      { s: 'Cuando niño, vivía en el campo.', w: 'Cuando', c: 'prep', only: [], x: { label: 'Valor de «cuando»', opts: ['adverbio interrogativo', 'adverbio relativo', 'preposición'], a: 'preposición' }, n: 'Va seguido solo de un nombre, sin verbo («cuando niño» = «en la niñez»): funciona como preposición.' },
      { s: 'Estaba medio dormido.', w: 'medio', c: 'adv', f: { aclase: 'cantidad' }, n: 'Complementa al adjetivo «dormido» y no varía: es adverbio («medio dormida», no «media dormida»).' },
      { s: 'Tiene mucho dinero.', w: 'mucho', c: 'det', only: ['dtipo', 'gen', 'num'], f: { dtipo: 'indefinido', gen: 'masculino', num: 'singular' }, n: 'Acompaña al nombre «dinero» y concuerda con él.' },
      { s: 'Duerme mucho los domingos.', w: 'mucho', c: 'adv', f: { aclase: 'cantidad' }, n: 'Complementa al verbo «duerme» y no varía.' },
      { s: 'Uno nunca sabe qué pasará.', w: 'Uno', c: 'pron', only: ['ptipo', 'gen', 'num'], f: { ptipo: 'indefinido', gen: 'masculino', num: 'singular' }, n: 'Va solo, sin nombre, y se refiere a cualquier persona.' },
      { s: 'Lo que dices es verdad.', w: 'que', c: 'pron', only: [], x: { label: 'Valor de «que»', opts: ['pronombre relativo', 'conjunción completiva', 'conjunción comparativa', 'conjunción consecutiva'], a: 'pronombre relativo' }, n: '«Lo que» es una relativa sin antecedente expreso: «que» es el CD de «dices».' },
    ] },
];

/* ---------- reglas ---------- */
const DAYS = 3, PER_DAY = 5;
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/* rasgos que se piden de una palabra, en orden, según el curso, la categoría elegida y lo ya rellenado */
function fieldsFor(level, entry, v) {
  const c = v.c; if (!c) return [];
  let keys = (BYCAT[c] || []).filter((k) => (FIELDS[k].from || 0) <= level);
  if (entry.only && c === entry.c) keys = keys.filter((k) => entry.only.includes(k));
  if (level < 2 && c === 'verbo') keys = keys.filter((k) => k !== 'forma');
  const out = keys.filter((k) => !FIELDS[k].show || FIELDS[k].show(v)).map((k) => ({ k, label: FIELDS[k].label, opts: typeof FIELDS[k].opts === 'function' ? FIELDS[k].opts(v) : FIELDS[k].opts }));
  if (entry.x && c === entry.c) out.push({ k: 'valor', label: entry.x.label, opts: entry.x.opts });
  return out;
}
/* la ficha buena completa (lo que se espera) */
function answer(level, entry) {
  const v = { c: entry.c, ...entry.f };
  if (entry.x) v.valor = entry.x.a;
  const keys = fieldsFor(level, entry, v).map((f) => f.k);
  const a = { c: entry.c }; for (const k of keys) a[k] = v[k];
  return a;
}
function grade(level, entry, v) {
  const a = answer(level, entry), rows = [];
  for (const k of Object.keys(a)) rows.push({ k, want: a[k], got: v[k] ?? null, ok: v[k] === a[k] });
  const right = rows.filter((r) => r.ok).length;
  return { rows, right, total: rows.length, perfect: right === rows.length };
}
function newSeason(level, seed) {
  const r = rng(seed), all = LEVELS[level].words.map((_, i) => i);
  for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
  return { level, seed, order: all.slice(0, DAYS * PER_DAY), at: 0, coins: 0, results: [], hints: 2, bought: [] };
}
const LONG = { dtipo: 'Clase de determinante', ptipo: 'Clase de pronombre', aclase: 'Clase de adverbio', cclase: 'Clase de conjunción', valor: 'Valor' };
const labelOf = (k) => k === 'c' ? 'Categoría' : LONG[k] || FIELDS[k]?.label || k;
const valueText = (k, v) => k === 'c' ? CATS[v] : v;

window.MERCANCIA = { CATS, FIELDS, BYCAT, TIP, LEVELS, DAYS, PER_DAY, fieldsFor, answer, grade, newSeason, labelOf, valueText };
})();
