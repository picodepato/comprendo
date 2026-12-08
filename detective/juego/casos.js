/* «Detective de oraciones»: banco de casos (oraciones ya analizadas) y reglas puras (sin DOM).
   Cada oración va escrita con corchetes: [FUNCIÓN:TIPO palabras] (el tipo de sintagma solo en 1.º).
   Las marcas que lleva una oración son exactamente las que el alumno tiene que poner en su cuaderno. */
(() => {
const F = {  // funciones: [nombre en la etiqueta del cuaderno, nombre largo]
  NV: ['N', 'Núcleo del predicado'], SUJ: ['Suj', 'Sujeto'], PV: ['PV', 'Predicado verbal'], PN: ['PN', 'Predicado nominal'],
  CD: ['CD', 'Complemento directo'], CI: ['CI', 'Complemento indirecto'], ATR: ['Atrib', 'Atributo'], CPRED: ['CPred', 'Complemento predicativo'],
  CREG: ['CRég', 'Complemento de régimen'], CAG: ['CAg', 'Complemento agente'], CCL: ['CCL', 'CC de lugar'], CCT: ['CCT', 'CC de tiempo'],
  CCM: ['CCM', 'CC de modo'], CCCANT: ['CCCant', 'CC de cantidad'], CCCOMP: ['CCComp', 'CC de compañía'], CCINS: ['CCInstr', 'CC de instrumento'],
  CCCAU: ['CCCausa', 'CC de causa'], CCFIN: ['CCFin', 'CC de finalidad'],
  PROP: ['Prop', 'Proposición'], NX: ['Nexo', 'Nexo'],
  PSS_SUJ: ['PSS-Suj', 'Prop. sub. sustantiva de sujeto'], PSS_CD: ['PSS-CD', 'Prop. sub. sustantiva de CD'],
  PSS_ATR: ['PSS-Atrib', 'Prop. sub. sustantiva de atributo'], PSS_CREG: ['PSS-CRég', 'Prop. sub. sustantiva de C. de régimen'],
  PSS_CN: ['PSS-CN', 'Prop. sub. sustantiva de C. del nombre'], PSS_CADJ: ['PSS-CAdj', 'Prop. sub. sustantiva de C. del adjetivo'],
  ANT: ['Antec', 'Antecedente'], REL: ['Rel', 'Relativo (nexo)'], PSADJ: ['PSRel-CN', 'Prop. sub. de relativo (CN del antecedente)'],
  PSSUST_SUJ: ['PSSust-Suj', 'Prop. sub. sustantivada de sujeto'], PSSUST_CD: ['PSSust-CD', 'Prop. sub. sustantivada de CD'],
  PSADV_CCL: ['PSAdv-CCL', 'Prop. sub. adverbial de lugar'], PSADV_CCT: ['PSAdv-CCT', 'Prop. sub. adverbial de tiempo'],
  PSADV_CCM: ['PSAdv-CCM', 'Prop. sub. adverbial de modo'],
  PS_CAU: ['PS-Causal', 'Prop. sub. causal'], PS_FIN: ['PS-Final', 'Prop. sub. final'], PS_CONS: ['PS-Consec', 'Prop. sub. consecutiva'],
  PS_CONC: ['PS-Conces', 'Prop. sub. concesiva'], PS_COND: ['PS-Cond', 'Prop. sub. condicional'], PS_COMP: ['PS-Compar', 'Prop. sub. comparativa'],
  CNP_CCT: ['CNP-CCT', 'Construcción no personal de CCT'],
};
const TIPOS = { SN: 'Sintagma nominal', SAdj: 'Sintagma adjetival', SAdv: 'Sintagma adverbial', SPrep: 'Sintagma preposicional', SV: 'Sintagma verbal' };

/* por qué: la prueba que confirma cada función (sale en la ventana de corrección y en las pistas) */
const WHY = {
  NV: 'El núcleo del predicado es el verbo conjugado: es la palabra que cambia si dices la oración en otro tiempo.',
  SUJ: 'El sujeto concuerda con el verbo en número y persona: si lo pasas a plural (o a singular), el verbo cambia también.',
  PV: 'Es predicado verbal porque el verbo no es copulativo: dice lo que hace el sujeto. Abarca el verbo y todos sus complementos.',
  PN: 'Es predicado nominal porque el verbo es copulativo (ser, estar, parecer) y lleva atributo. Abarca el verbo y el atributo.',
  CD: 'El complemento directo se puede sustituir por lo, la, los, las, y en la versión pasiva pasa a ser el sujeto.',
  CI: 'El complemento indirecto se puede sustituir por le o les: indica a quién o para quién es la acción.',
  ATR: 'El atributo va con ser, estar o parecer, concuerda con el sujeto y se puede sustituir por «lo».',
  CPRED: 'El complemento predicativo va con un verbo no copulativo y concuerda con el sujeto o con el CD: dice cómo están mientras ocurre la acción.',
  CREG: 'El complemento de régimen lleva una preposición que pide el propio verbo (confiar en, acordarse de, hablar de…); si cambias la preposición, la oración no funciona.',
  CAG: 'El complemento agente aparece en las oraciones pasivas, va con «por» y dice quién hace realmente la acción.',
  CCL: 'Responde a «¿dónde?».', CCT: 'Responde a «¿cuándo?».', CCM: 'Responde a «¿cómo?».', CCCANT: 'Responde a «¿cuánto?».',
  CCCOMP: 'Responde a «¿con quién?».', CCINS: 'Responde a «¿con qué?» (el instrumento).', CCCAU: 'Responde a «¿por qué?» (la causa).',
  CCFIN: 'Responde a «¿para qué?» (la finalidad).',
  PROP: 'Cada proposición tiene su propio verbo conjugado y su propio sujeto (aunque esté omitido).',
  NX: 'El nexo es la palabra (o grupo de palabras) que une las proposiciones.',
  PSS_SUJ: 'La proposición hace de sujeto: se puede sustituir por «eso» y el verbo principal concuerda con ella en singular.',
  PSS_CD: 'La proposición hace de CD: se puede sustituir por «eso» o por «lo» («lo dice», «no lo sé»).',
  PSS_ATR: 'La proposición hace de atributo del verbo copulativo: se puede sustituir por «lo» («lo es»).',
  PSS_CREG: 'La proposición va con la preposición que pide el verbo y hace de complemento de régimen («me acuerdo de eso»).',
  PSS_CN: 'La proposición complementa a un nombre, unida con una preposición («miedo de eso»).',
  PSS_CADJ: 'La proposición complementa a un adjetivo, unida con una preposición («seguro de eso»).',
  ANT: 'El antecedente es el nombre al que se refiere el relativo y al que complementa la proposición.',
  REL: 'El relativo (que, quien, donde, cuando…) une la proposición con su antecedente y además tiene una función dentro de ella.',
  PSADJ: 'La proposición de relativo funciona como un adjetivo: complementa al antecedente (es su CN).',
  PSSUST_SUJ: 'Es una relativa sin antecedente que funciona como un sustantivo: hace de sujeto («esa persona»).',
  PSSUST_CD: 'Es una relativa sin antecedente que funciona como un sustantivo: hace de CD («eso», «lo»).',
  PSADV_CCL: 'Funciona como un adverbio de lugar: se puede sustituir por «allí» o «aquí».',
  PSADV_CCT: 'Funciona como un adverbio de tiempo: se puede sustituir por «entonces».',
  PSADV_CCM: 'Funciona como un adverbio de modo: se puede sustituir por «así».',
  PS_CAU: 'Expresa la causa de lo que dice la principal (porque, ya que, como, puesto que…).',
  PS_FIN: 'Expresa la finalidad, para qué ocurre (para que, a fin de que…).',
  PS_CONS: 'Expresa la consecuencia de algo que se intensifica en la principal (tanto… que, tan… que).',
  PS_CONC: 'Expresa una dificultad que no impide lo que dice la principal (aunque, a pesar de que…).',
  PS_COND: 'Expresa la condición para que se cumpla la principal (si, siempre que, con tal de que…).',
  PS_COMP: 'Compara con lo que dice la principal (más… que, menos… que, tan… como).',
  CNP_CCT: 'Es una construcción con infinitivo, gerundio o participio que hace de complemento circunstancial de tiempo («entonces»).',
};
/* pistas del interrogatorio: la pregunta del detective; {v} = el verbo del caso */
const ASK = {
  NV: '¿Cuál es el verbo conjugado?', SUJ: '¿Quién o qué {v}?', PV: '¿Qué se dice del sujeto?', PN: '¿Qué se dice del sujeto?',
  CD: '¿Qué {v}?', CI: '¿A quién o para quién?', ATR: '¿Cómo es o cómo está?', CPRED: '¿Cómo estaba mientras tanto?', CREG: '¿Qué preposición pide el verbo?',
  CAG: '¿Por quién?', CCL: '¿Dónde?', CCT: '¿Cuándo?', CCM: '¿Cómo?', CCCANT: '¿Cuánto?', CCCOMP: '¿Con quién?', CCINS: '¿Con qué?', CCCAU: '¿Por qué?', CCFIN: '¿Para qué?',
  PROP: '¿Cuántos verbos conjugados hay?', NX: '¿Qué palabra une las proposiciones?',
  ANT: '¿A qué nombre se refiere el relativo?', REL: '¿Qué relativo abre la proposición?',
};

const L1 = ['NV', 'SUJ', 'PV', 'PN', 'CD', 'CI', 'ATR', 'CPRED', 'CREG', 'CAG', 'CCL', 'CCT', 'CCM', 'CCCANT', 'CCCOMP', 'CCINS', 'CCCAU', 'CCFIN'];
const LEVELS = [
  { id: 1, name: '1.º ESO', zone: 'El barrio', blurb: 'Oración simple: sujeto y predicado, tipos de sintagma y todos los complementos del verbo.',
    funcs: L1, tipos: Object.keys(TIPOS), noTipo: ['NV'],
    ver: { q: '¿Qué tipo de oración es?', opts: ['Copulativa', 'Predicativa transitiva', 'Predicativa intransitiva', 'Pasiva', 'Impersonal'],
      why: { 'Copulativa': 'Lleva verbo copulativo (ser, estar, parecer) con atributo.', 'Predicativa transitiva': 'El verbo no es copulativo y lleva complemento directo.',
        'Predicativa intransitiva': 'El verbo no es copulativo y no lleva complemento directo.', 'Pasiva': 'El sujeto recibe la acción: verbo ser + participio (y a menudo complemento agente).',
        'Impersonal': 'No tiene sujeto: verbos de fenómenos de la naturaleza o «haber» en el sentido de existir.' } },
    cases: [
      { s: '[SUJ:SN Mi hermana mayor] [PV:SV [NV compró] [CD:SN un libro] [CI:SPrep a su amigo] [CCT:SAdv ayer]]', a: 'Predicativa transitiva' },
      { s: '[SUJ:SN Los niños] [PN:SV [NV están] [ATR:SAdj muy cansados]]', a: 'Copulativa' },
      { s: '[SUJ:SN El tren] [PV:SV [NV llegó] [CCT:SAdv tarde] [CCL:SPrep a la estación]]', a: 'Predicativa intransitiva' },
      { s: '[SUJ:SN La carta] [PV:SV [NV fue escrita] [CAG:SPrep por mi abuela]]', a: 'Pasiva' },
      { s: '[PV:SV [NV Llovió] [CCCANT:SAdv mucho] [CCL:SPrep en Sevilla]]', a: 'Impersonal' },
      { s: '[SUJ:SN Mi padre] [PV:SV [NV pasea] [CCCOMP:SPrep con sus perros] [CCL:SPrep por el parque]]', a: 'Predicativa intransitiva' },
      { s: '[SUJ:SN Ana] [PV:SV [NV confía] [CREG:SPrep en sus amigos]]', a: 'Predicativa intransitiva' },
      { s: '[SUJ:SN Los alumnos] [PV:SV [NV llegaron] [CPRED:SAdj contentos] [CCL:SPrep a clase]]', a: 'Predicativa intransitiva' },
      { s: '[SUJ:SN Mi madre] [PV:SV [NV encontró] [CD:SN la puerta] [CPRED:SAdj abierta]]', a: 'Predicativa transitiva' },
      { s: '[SUJ:SN Pedro] [PV:SV [NV cortó] [CD:SN el pan] [CCINS:SPrep con un cuchillo]]', a: 'Predicativa transitiva' },
      { s: '[SUJ:SN Esa casa] [PN:SV [NV parece] [ATR:SAdj muy antigua]]', a: 'Copulativa' },
      { s: '[PV:SV [NV Hay] [CD:SN muchos coches] [CCL:SAdv aquí]]', a: 'Impersonal' },
      { s: '[SUJ:SN El puente] [PV:SV [NV fue destruido] [CAG:SPrep por la riada] [CCT:SPrep en invierno]]', a: 'Pasiva' },
      { s: '[SUJ:SN Mis primos] [PV:SV [NV enviaron] [CD:SN una postal] [CI:SPrep a mi abuelo] [CCL:SPrep desde París]]', a: 'Predicativa transitiva' },
      { s: '[SUJ:SN Los niños] [PV:SV [NV lloraban] [CCCAU:SPrep de miedo]]', a: 'Predicativa intransitiva' },
      { s: '[SUJ:SN Carmen] [PV:SV [NV estudia] [CCFIN:SPrep para el examen] [CCL:SPrep en la biblioteca]]', a: 'Predicativa intransitiva' },
      { s: '[SUJ:SN Mi tío] [PN:SV [NV es] [ATR:SN médico]]', a: 'Copulativa' },
      { s: '[PV:SV [NV Llegaron]] [SUJ:SN tus primos]', a: 'Predicativa intransitiva' },
      { s: '[SUJ:SN Lucía] [PV:SV [NV escribe] [CD:SN poemas] [CCM:SAdv muy bien]]', a: 'Predicativa transitiva' },
      { s: '[SUJ:SN El abuelo] [PV:SV [NV habla] [CREG:SPrep de su juventud] [CCM:SAdv con cariño]]', a: 'Predicativa intransitiva' },
    ] },
  { id: 2, name: '2.º ESO', zone: 'El puerto', blurb: 'Oración compuesta: coordinadas, yuxtapuestas y subordinadas sustantivas.',
    funcs: ['NV', 'SUJ', 'PROP', 'NX', 'PSS_SUJ', 'PSS_CD', 'PSS_ATR', 'PSS_CREG', 'PSS_CN', 'PSS_CADJ'], tipos: [], noTipo: [],
    ver: { q: '¿Qué tipo de oración compuesta es?', opts: ['Coordinada copulativa', 'Coordinada adversativa', 'Coordinada disyuntiva', 'Yuxtapuesta', 'Con subordinada sustantiva'],
      why: { 'Coordinada copulativa': 'Suma las dos ideas con y, e, ni.', 'Coordinada adversativa': 'Opone las dos ideas con pero, sino (que), mas.',
        'Coordinada disyuntiva': 'Presenta opciones con o, u.', 'Yuxtapuesta': 'Une las proposiciones sin nexo, solo con una coma, punto y coma o dos puntos.',
        'Con subordinada sustantiva': 'Una proposición hace una función de sustantivo (sujeto, CD, atributo…) dentro de la otra.' } },
    cases: [
      { s: '[PROP Luis estudia] [NX y] [PROP su hermana trabaja]', a: 'Coordinada copulativa' },
      { s: '[PROP Quería ir al cine,] [NX pero] [PROP no tenía dinero]', a: 'Coordinada adversativa' },
      { s: '[PROP Puedes venir conmigo] [NX o] [PROP puedes quedarte en casa]', a: 'Coordinada disyuntiva' },
      { s: '[PROP Unos cantaban,] [PROP otros bailaban]', a: 'Yuxtapuesta' },
      { s: '[PROP No vino a clase,] [NX sino que] [PROP se quedó en casa]', a: 'Coordinada adversativa' },
      { s: '[NX Ni] [PROP come] [NX ni] [PROP deja comer]', a: 'Coordinada copulativa' },
      { s: '[PROP Hacía frío;] [PROP nos quedamos en casa]', a: 'Yuxtapuesta' },
      { s: '[PROP Llegó tarde:] [PROP había perdido el autobús]', a: 'Yuxtapuesta' },
      { s: 'Me [NV alegra] [PSS_SUJ [NX que] vengas]', a: 'Con subordinada sustantiva' },
      { s: '[SUJ Mi madre] [NV dice] [PSS_CD [NX que] llegará tarde]', a: 'Con subordinada sustantiva' },
      { s: 'No [NV sé] [PSS_CD [NX si] vendrá Juan]', a: 'Con subordinada sustantiva' },
      { s: '[SUJ Mi deseo] [NV es] [PSS_ATR [NX que] apruebes]', a: 'Con subordinada sustantiva' },
      { s: 'Me [NV acuerdo] [PSS_CREG de [NX que] era tu cumpleaños]', a: 'Con subordinada sustantiva' },
      { s: '[NV Tengo] miedo [PSS_CN de [NX que] llueva]', a: 'Con subordinada sustantiva' },
      { s: '[NV Estoy] seguro [PSS_CADJ de [NX que] ganaremos]', a: 'Con subordinada sustantiva' },
      { s: 'Me [NV preguntó] [PSS_CD [NX quién] había llamado]', a: 'Con subordinada sustantiva' },
      { s: '[NV Es] importante [PSS_SUJ [NX que] leas cada día]', a: 'Con subordinada sustantiva' },
    ] },
  { id: 3, name: '3.º ESO', zone: 'Los muelles', blurb: 'Subordinadas de relativo y adverbiales; análisis completo de la oración.',
    funcs: ['NV', 'SUJ', 'CD', 'CI', 'ATR', 'CCL', 'CCT', 'ANT', 'REL', 'NX', 'PSADJ', 'PSSUST_SUJ', 'PSSUST_CD', 'PSADV_CCL', 'PSADV_CCT', 'PSADV_CCM'], tipos: [], noTipo: [],
    ver: { q: '¿Qué clase de proposición subordinada contiene?', opts: ['De relativo (adjetiva)', 'Sustantivada (relativa sin antecedente)', 'Adverbial de lugar', 'Adverbial de tiempo', 'Adverbial de modo'],
      why: { 'De relativo (adjetiva)': 'Complementa a un nombre (su antecedente), como haría un adjetivo.', 'Sustantivada (relativa sin antecedente)': 'Empieza por un relativo sin antecedente y funciona como un sustantivo.',
        'Adverbial de lugar': 'Se puede cambiar por «allí».', 'Adverbial de tiempo': 'Se puede cambiar por «entonces».', 'Adverbial de modo': 'Se puede cambiar por «así».' } },
    cases: [
      { s: '[SUJ El [ANT chico] [PSADJ [REL que] vive aquí]] [NV es] [ATR mi primo]', q: '¿Qué función tiene «que» dentro de su proposición?', o: ['Sujeto', 'Complemento directo', 'CC de lugar', 'Atributo'], a: 'Sujeto', w: '«Que» equivale a «el chico»: «el chico vive aquí», así que es el sujeto de «vive».' },
      { s: '[NV Leí] [CD el [ANT libro] [PSADJ [REL que] me prestaste]]', q: '¿Qué función tiene «que» dentro de su proposición?', o: ['Sujeto', 'Complemento directo', 'Complemento indirecto', 'CC de tiempo'], a: 'Complemento directo', w: '«Que» equivale a «el libro»: «me prestaste el libro» → «me lo prestaste», así que es el CD.' },
      { s: '[SUJ La [ANT casa] [PSADJ [REL donde] nací]] [NV está] [CCL en el pueblo]', q: '¿Qué función tiene «donde» dentro de su proposición?', o: ['Sujeto', 'Complemento directo', 'CC de lugar', 'CC de tiempo'], a: 'CC de lugar', w: '«Donde» equivale a «en la casa»: «nací en la casa», así que es CC de lugar.' },
      { s: '[CI Te] [CD lo] [NV contaré] [PSADV_CCT [NX cuando] llegues]', a: 'Adverbial de tiempo' },
      { s: '[NV Vivo] [PSADV_CCL [NX donde] vivía mi abuela]', a: 'Adverbial de lugar' },
      { s: '[CD Lo] [NV hice] [PSADV_CCM [NX como] me explicaste]', a: 'Adverbial de modo' },
      { s: '[PSSUST_SUJ Quien llegue primero] [NV ganará] [CD el premio]', a: 'Sustantivada (relativa sin antecedente)' },
      { s: '[NV Compraré] [PSSUST_CD lo que necesites]', a: 'Sustantivada (relativa sin antecedente)' },
      { s: '[SUJ Los [ANT alumnos] [PSADJ [REL que] estudian]] [NV aprueban]', q: '¿Es especificativa o explicativa?', o: ['Especificativa', 'Explicativa'], a: 'Especificativa', w: 'Va sin comas y elige a una parte: solo aprueban los alumnos que estudian, no todos.' },
      { s: '[SUJ Mi [ANT hermano,] [PSADJ [REL que] vive en Londres,]] [NV vendrá] [CCT en Navidad]', q: '¿Es especificativa o explicativa?', o: ['Especificativa', 'Explicativa'], a: 'Explicativa', w: 'Va entre comas y solo añade información: se puede quitar y seguimos sabiendo de quién hablamos.' },
      { s: '[NV Saldremos] [PSADV_CCT [NX cuando] deje de llover]', a: 'Adverbial de tiempo' },
      { s: '[NV Pon] [CD las llaves] [PSADV_CCL [NX donde] las encuentres]', a: 'Adverbial de lugar' },
      { s: '[SUJ La [ANT película] [PSADJ [REL que] vimos ayer]] [CI me] [NV encantó]', q: '¿Qué función tiene «que» dentro de su proposición?', o: ['Sujeto', 'Complemento directo', 'CC de tiempo', 'Atributo'], a: 'Complemento directo', w: '«Que» equivale a «la película»: «vimos la película ayer» → «la vimos», así que es el CD.' },
      { s: '[SUJ Mi [ANT amiga] [PSADJ [REL que] canta en un coro]] [NV ganó] [CD el concurso]', q: '¿Qué función tiene «que» dentro de su proposición?', o: ['Sujeto', 'Complemento directo', 'CC de lugar', 'Atributo'], a: 'Sujeto', w: '«Que» equivale a «mi amiga»: «mi amiga canta en un coro», así que es el sujeto de «canta».' },
      { s: '[NV Recuerdo] [CD el [ANT día] [PSADJ [REL en que] nos conocimos]]', q: '¿Qué función tiene «en que» dentro de su proposición?', o: ['Sujeto', 'Complemento directo', 'CC de tiempo', 'CC de lugar'], a: 'CC de tiempo', w: '«En que» equivale a «en el día»: «nos conocimos en ese día», así que es CC de tiempo.' },
    ] },
  { id: 4, name: '4.º ESO', zone: 'La comisaría central', blurb: 'Nivel bachillerato: adverbiales impropias (causales, finales, consecutivas, concesivas, condicionales, comparativas), construcciones no personales y valores de «se» y «que».',
    funcs: ['NV', 'SUJ', 'CD', 'CI', 'CCL', 'CCM', 'NX', 'PSS_CD', 'PS_CAU', 'PS_FIN', 'PS_CONS', 'PS_CONC', 'PS_COND', 'PS_COMP', 'CNP_CCT'], tipos: [], noTipo: [],
    ver: null,
    cases: [
      { s: 'No [NV salimos] [PS_CAU [NX porque] llovía mucho]', q: '¿Qué nexo podría sustituir a «porque» sin cambiar el sentido?', o: ['ya que', 'para que', 'aunque', 'si'], a: 'ya que', w: '«Ya que» también introduce una causa: «No salimos ya que llovía mucho».' },
      { s: '[NV Estudia] [PS_FIN [NX para que] te den la beca]', q: '¿Qué función tiene «te» en la proposición subordinada?', o: ['Complemento directo', 'Complemento indirecto', 'Sujeto', 'Parte de un verbo pronominal'], a: 'Complemento indirecto', w: 'Lo que «dan» es la beca (CD); «te» dice a quién: se puede cambiar por «le» («le den la beca»).' },
      { s: '[NV Hacía] tanto frío [PS_CONS [NX que] nos quedamos en casa]', q: '¿Qué valor tiene el «que»?', o: ['Pronombre relativo', 'Conjunción completiva', 'Conjunción consecutiva', 'Conjunción comparativa'], a: 'Conjunción consecutiva', w: 'Va unido a «tanto»: «tanto frío que…» presenta la consecuencia.' },
      { s: '[PS_CONC [NX Aunque] estaba cansado,] [NV terminó] [CD el trabajo]', q: '¿Qué nexo podría sustituir a «aunque» sin cambiar el sentido?', o: ['a pesar de que', 'porque', 'para que', 'cuando'], a: 'a pesar de que', w: '«A pesar de que» también introduce una dificultad que no impide la acción.' },
      { s: '[PS_COND [NX Si] llueve,] [NV nos quedaremos] [CCL en casa]', q: '¿Qué valor tiene «nos» en «nos quedaremos»?', o: ['Complemento directo', 'Complemento indirecto', 'Parte de un verbo pronominal', 'Recíproco'], a: 'Parte de un verbo pronominal', w: 'El verbo es «quedarse»: el pronombre forma parte del verbo y no tiene función propia.' },
      { s: '[SUJ Juan] [NV es] más alto [PS_COMP [NX que] su hermano]', q: '¿Qué valor tiene el «que»?', o: ['Pronombre relativo', 'Conjunción completiva', 'Conjunción consecutiva', 'Conjunción comparativa'], a: 'Conjunción comparativa', w: 'Va unido a «más»: compara la altura de Juan con la de su hermano (el verbo «es alto» se sobrentiende).' },
      { s: '[NV Se venden] [SUJ pisos]', q: '¿Qué valor tiene «se»?', o: ['Pasiva refleja', 'Impersonal', 'Reflexivo', 'Recíproco'], a: 'Pasiva refleja', w: '«Pisos» es el sujeto: si lo pones en singular, el verbo cambia («se vende un piso»). Equivale a «pisos son vendidos».' },
      { s: '[NV Se vive] [CCM bien] [CCL aquí]', q: '¿Qué valor tiene «se»?', o: ['Pasiva refleja', 'Impersonal', 'Reflexivo', 'Recíproco'], a: 'Impersonal', w: 'No hay sujeto posible ni nada que concuerde con el verbo: la oración es impersonal con «se».' },
      { s: '[SUJ Luis] [CI se] [NV lava] [CD las manos]', q: '¿Qué valor tiene «se»?', o: ['Pasiva refleja', 'Impersonal', 'Reflexivo', 'Recíproco'], a: 'Reflexivo', w: 'Luis hace la acción sobre sí mismo: «se» es CI (lo que lava son las manos, el CD).' },
      { s: '[SUJ Ana y Marta] [CI se] [NV escriben] [CD cartas]', q: '¿Qué valor tiene «se»?', o: ['Pasiva refleja', 'Impersonal', 'Reflexivo', 'Recíproco'], a: 'Recíproco', w: 'Cada una escribe a la otra («la una a la otra»): «se» es recíproco y hace de CI.' },
      { s: '[CNP_CCT Terminada la clase,] [NV salimos] [CCL al patio]', q: '¿Qué forma no personal lleva la construcción?', o: ['Infinitivo', 'Gerundio', 'Participio'], a: 'Participio', w: '«Terminada» es un participio: «terminada la clase» = «cuando terminó la clase».' },
      { s: '[CNP_CCT Al salir de casa,] [NV vi] [CD a tu hermano]', q: '¿Qué forma no personal lleva la construcción?', o: ['Infinitivo', 'Gerundio', 'Participio'], a: 'Infinitivo', w: '«Al» + infinitivo («salir») equivale a «cuando salí».' },
      { s: '[CI Me] [NV dijo] [PSS_CD [NX que] vendría]', q: '¿Qué valor tiene el «que»?', o: ['Pronombre relativo', 'Conjunción completiva', 'Conjunción consecutiva', 'Conjunción comparativa'], a: 'Conjunción completiva', w: 'Introduce una proposición sustantiva de CD («me lo dijo») y no tiene función dentro de ella.' },
      { s: '[PS_CAU [NX Como] no llegabas,] [NV me fui]', q: '¿Qué valor tiene «como» aquí?', o: ['Causal', 'Modal', 'Comparativo', 'Condicional'], a: 'Causal', w: 'Equivale a «ya que no llegabas»: presenta la causa de que me fuera.' },
      { s: '[NV Llévate] [CD el paraguas] [PS_FIN [NX para] no mojarte]', q: '¿Qué forma tiene el verbo de la proposición final?', o: ['Infinitivo', 'Gerundio', 'Participio', 'Forma personal'], a: 'Infinitivo', w: 'Cuando el sujeto es el mismo en las dos partes, la final va con «para» + infinitivo («mojarte»).' },
    ] },
];

/* ---------- lectura de las oraciones ---------- */
function parse(src) {
  const words = [], marks = [], stack = [];
  const re = /\[([A-Z_]+)(?::([A-Za-z]+))?\s|\]|[^\s\[\]]+/g;
  let m;
  while ((m = re.exec(src))) {
    if (m[0] === ']') { const o = stack.pop(); marks.push({ f: o.f, t: o.t || null, a: o.a, b: words.length - 1 }); }
    else if (m[1]) stack.push({ f: m[1], t: m[2], a: words.length });
    else words.push(m[0]);
  }
  if (stack.length) throw new Error('corchete sin cerrar: ' + src);
  return { words, marks };
}

/* ---------- partidas ---------- */
const CASES_PER_RUN = 8, PISTAS = 3;
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function caseOf(level, idx) {
  const L = LEVELS[level], c = L.cases[idx], p = parse(c.s);
  const ver = c.q ? { q: c.q, opts: c.o, a: c.a, why: c.w } : { q: L.ver.q, opts: L.ver.opts, a: c.a, why: L.ver.why[c.a] };
  return { level, idx, words: p.words, marks: p.marks, ver };
}
function newRun(level, seed) {
  const r = rng(seed), order = LEVELS[level].cases.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  return { level, seed, order: order.slice(0, CASES_PER_RUN), at: 0, results: [], pistas: PISTAS };
}
const same = (x, y) => x.a === y.a && x.b === y.b && x.f === y.f && (x.t || null) === (y.t || null);
const needsTipo = (level, f) => LEVELS[level].tipos.length > 0 && !LEVELS[level].noTipo.includes(f);

/* nota de un caso: cada marca esperada y el veredicto cuentan 1; las marcas de más restan */
function grade(cs, user, verdict) {
  const rows = cs.marks.map((m) => {
    const hit = user.find((u) => same(u, m));
    const spanOnly = !hit && user.find((u) => u.a === m.a && u.b === m.b);
    const funcOnly = !hit && user.find((u) => u.f === m.f);
    return { m, ok: !!hit, pista: !!hit?.pista, spanOnly: spanOnly || null, funcOnly: funcOnly || null };
  });
  const extras = user.filter((u) => !cs.marks.some((m) => same(u, m)));
  const verOk = verdict === cs.ver.a;
  const right = rows.filter((r) => r.ok).length + (verOk ? 1 : 0), total = cs.marks.length + 1;
  const score = right / (total + extras.length);
  const pistas = user.filter((u) => u.pista).length;
  let stars = score >= 0.999 ? 3 : score >= 0.75 ? 2 : score >= 0.5 ? 1 : 0;
  if (pistas && stars > 2) stars = 2;
  return { rows, extras, verOk, right, total, score, stars, solved: stars > 0, pistas };
}
/* la siguiente pista: la primera marca que falta, por orden de importancia */
const ORDER = ['NV', 'SUJ', 'PV', 'PN', 'PROP', 'NX', 'REL', 'ANT'];
function nextClue(cs, user) {
  const left = cs.marks.filter((m) => !user.some((u) => same(u, m)));
  left.sort((x, y) => (ORDER.indexOf(x.f) + 1 || 99) - (ORDER.indexOf(y.f) + 1 || 99) || (x.b - x.a) - (y.b - y.a));
  return left[0] || null;
}
const text = (cs, m) => cs.words.slice(m.a, m.b + 1).join(' ').replace(/[,;:]$/, '');
const label = (m) => (m.t ? m.t + '-' : '') + F[m.f][0];

window.CASOS = { F, TIPOS, WHY, ASK, LEVELS, parse, caseOf, newRun, grade, nextClue, same, needsTipo, text, label, CASES_PER_RUN, PISTAS };
})();
