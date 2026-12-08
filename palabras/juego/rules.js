// La forja de palabras — reglas puras (sin DOM). Las usan el navegador, las pruebas y el entorno sin pantalla.
// Una partida = 4 zonas de 5 salas: 1 «El taller» (lexema y morfemas), 2 «La mina» (derivadas y compuestas),
// 3 «El horno» (parasintéticas) y 4 «La cumbre» (familia léxica, apreciativos, siglas, acrónimos y acortamientos).
// En cada combate el enemigo tiene tantos puntos de vida como golpes necesita: cada palabra bien forjada,
// bien cortada o bien clasificada le quita uno (las piezas doradas de la bolsa quitan uno más).
// Entre sala y sala se elige camino (combate, élite, cofre con piezas nuevas o fuente); la última sala es el jefe.
// Reglas de lengua: K1 lexema y morfemas flexivos, K2 derivación, K3 composición, K4 parasíntesis,
// K5 familia léxica, K6 sufijos apreciativos, K7 siglas, acrónimos y acortamientos.
(() => {
  const config = {
    family: 'card-roguelite',
    levels: ['taller', 'mina', 'horno', 'cumbre'],
    enemies: ['gazapo', 'erraton', 'lapsus', 'barbarismo'],
    rooms: 5,
    tiers: [
      { hearts: 5, heat: 14 },
      { hearts: 4, heat: 12 },
      { hearts: 3, heat: 10 },
    ],
    browserTier: 1,
    maxHearts: 7,
    handSize: 6,
    burnEvery: 4, // toques que enfrían un grado la fragua
    doorKinds: ['combate', 'combate', 'elite', 'cofre', 'fuente'],
    tools: ['escudo', 'lupa', 'corazon'],
    need: { practica: 1, combate: 2, elite: 3, jefe: 4 },
    sparks: { practica: 0, combate: 1, elite: 3, jefe: 5 },
  };
  const tiers = [0, 1, 2];
  const clone = (v) => JSON.parse(JSON.stringify(v));
  const R = (rand) => ({
    int: (lo, hi) => lo + Math.floor(rand() * (hi - lo + 1)),
    pick: (arr) => arr[Math.floor(rand() * arr.length)],
    shuffle: (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
  });
  const bare = (p) => p.replace(/^-|-$/g, '');
  const join = (ps) => ps.map(bare).join('');

  // ---------- banco de palabras ----------
  // Piezas: prefijo «en-», sufijo «-ecer», lexema sin guion. Papeles: lex, pre, suf, gen, num, apr.
  const ROLE = (p) => (p.endsWith('-') ? 'pre' : p.startsWith('-') ? 'suf' : 'lex');

  // K1 · lexema y morfemas flexivos
  const FLEXV = [['niño', 'niñ'], ['gato', 'gat'], ['alumno', 'alumn'], ['amigo', 'amig'], ['perro', 'perr'],
    ['chico', 'chic'], ['abuelo', 'abuel'], ['lobo', 'lob'], ['alto', 'alt'], ['guapo', 'guap']];
  const FLEXC = ['flor', 'árbol', 'papel', 'reloj', 'mar', 'pared', 'ciudad', 'animal', 'color'];
  const FORMS = { mp: ['-o', '-s'], fs: ['-a'], fp: ['-a', '-s'] };
  const LEXQ = [ // palabra, lexema, opciones falsas, palabra base
    ['panadero', 'pan', ['pana', 'panad', 'panader'], 'pan'],
    ['florista', 'flor', ['flo', 'flori', 'floris'], 'flor'],
    ['zapatero', 'zapat', ['zapa', 'zapato', 'zapater'], 'zapato'],
    ['librería', 'libr', ['li', 'libre', 'librer'], 'libro'],
    ['marinero', 'mar', ['ma', 'marin', 'mari'], 'mar'],
    ['cartero', 'cart', ['car', 'carta', 'carter'], 'carta'],
    ['terreno', 'terr', ['te', 'tierra', 'terren'], 'tierra'],
    ['lechero', 'lech', ['le', 'leche', 'lecher'], 'leche'],
    ['dentista', 'dent', ['den', 'dentis', 'diente'], 'diente'],
    ['frutería', 'frut', ['fru', 'fruta', 'fruter'], 'fruta'],
  ];
  const MORFQ = [ // palabra, piezas (con papeles), índice de la pieza preguntada
    ['gatas', [['gat', 'lex'], ['-a', 'gen'], ['-s', 'num']], 2],
    ['niña', [['niñ', 'lex'], ['-a', 'gen']], 1],
    ['perros', [['perr', 'lex'], ['-o', 'gen'], ['-s', 'num']], 1],
    ['flores', [['flor', 'lex'], ['-es', 'num']], 1],
    ['florista', [['flor', 'lex'], ['-ista', 'suf']], 1],
    ['deshacer', [['des-', 'pre'], ['hacer', 'lex']], 0],
    ['releer', [['re-', 'pre'], ['leer', 'lex']], 0],
    ['zapatero', [['zapat', 'lex'], ['-ero', 'suf']], 1],
    ['gatas', [['gat', 'lex'], ['-a', 'gen'], ['-s', 'num']], 0],
    ['árboles', [['árbol', 'lex'], ['-es', 'num']], 0],
    ['alumnas', [['alumn', 'lex'], ['-a', 'gen'], ['-s', 'num']], 1],
    ['librería', [['libr', 'lex'], ['-ería', 'suf']], 1],
    ['infeliz', [['in-', 'pre'], ['feliz', 'lex']], 0],
  ];

  // K2 · derivadas (la clave de la definición es la propia palabra: g.<palabra>)
  const DERP = [ // con prefijo: palabra, piezas, significado del prefijo
    ['deshacer', ['des-', 'hacer'], 'neg'], ['desatar', ['des-', 'atar'], 'neg'], ['releer', ['re-', 'leer'], 'rep'],
    ['rehacer', ['re-', 'hacer'], 'rep'], ['inútil', ['in-', 'útil'], 'neg'], ['imposible', ['im-', 'posible'], 'neg'],
    ['infeliz', ['in-', 'feliz'], 'neg'], ['prehistoria', ['pre-', 'historia'], 'ante'], ['submarino', ['sub-', 'marino'], 'bajo'],
    ['supermercado', ['super-', 'mercado'], 'super'], ['antiniebla', ['anti-', 'niebla'], 'contra'], ['bicolor', ['bi-', 'color'], 'dos'],
  ];
  const DERS = [ // con sufijo: palabra, piezas, significado del sufijo, palabra base
    ['florista', ['flor', '-ista'], 'persona', 'flor'], ['dentista', ['dent', '-ista'], 'persona', 'diente'],
    ['zapatero', ['zapat', '-ero'], 'persona', 'zapato'], ['zapatería', ['zapat', '-ería'], 'lugar', 'zapato'],
    ['frutería', ['frut', '-ería'], 'lugar', 'fruta'], ['librería', ['libr', '-ería'], 'lugar', 'libro'],
    ['cartero', ['cart', '-ero'], 'persona', 'carta'], ['jardinero', ['jardin', '-ero'], 'persona', 'jardín'],
    ['nadador', ['nad', '-ador'], 'persona', 'nadar'], ['jugador', ['jug', '-ador'], 'persona', 'jugar'],
    ['tristeza', ['trist', '-eza'], 'cualidad', 'triste'], ['belleza', ['bell', '-eza'], 'cualidad', 'bello'],
    ['alegría', ['alegr', '-ía'], 'cualidad', 'alegre'], ['lentitud', ['lent', '-itud'], 'cualidad', 'lento'],
    ['felizmente', ['feliz', '-mente'], 'modo', 'feliz'], ['arenoso', ['aren', '-oso'], 'abund', 'arena'],
    ['lluvioso', ['lluvi', '-oso'], 'abund', 'lluvia'],
  ];
  // K3 · compuestas
  const COMP = [
    ['sacacorchos', ['saca', 'corchos']], ['abrelatas', ['abre', 'latas']], ['lavaplatos', ['lava', 'platos']],
    ['rompecabezas', ['rompe', 'cabezas']], ['girasol', ['gira', 'sol']], ['bocacalle', ['boca', 'calle']],
    ['mediodía', ['medio', 'día']], ['paracaídas', ['para', 'caídas']], ['quitamanchas', ['quita', 'manchas']],
    ['cumpleaños', ['cumple', 'años']], ['salvavidas', ['salva', 'vidas']], ['sacapuntas', ['saca', 'puntas']],
    ['agridulce', ['agri', 'dulce']], ['sordomudo', ['sordo', 'mudo']], ['bienvenida', ['bien', 'venida']],
  ];
  // compuestas: distractores que casi encajan (otra forma de la palabra)
  const COMPX = { saca: 'sacar', abre: 'abrir', lava: 'lavar', rompe: 'romper', gira: 'girar', quita: 'quitar', cumple: 'cumplir',
    salva: 'salvar', corchos: 'corcho', latas: 'lata', platos: 'plato', cabezas: 'cabeza', manchas: 'mancha', vidas: 'vida',
    puntas: 'punta', caídas: 'caer', agri: 'agrio', sordo: 'sorda', boca: 'bocas', medio: 'media', bien: 'buena' };
  const SIMPLE = ['mar', 'flor', 'sol', 'pan', 'libro', 'árbol', 'mesa', 'nube', 'río', 'papel', 'reloj', 'luz'];

  // K4 · parasintéticas: palabra, piezas, palabra base, las dos formas que no existen
  const PARA = [
    ['entristecer', ['en-', 'trist', '-ecer'], 'triste', ['entriste', 'tristecer']],
    ['enrojecer', ['en-', 'roj', '-ecer'], 'rojo', ['enrojo', 'rojecer']],
    ['envejecer', ['en-', 'vej', '-ecer'], 'viejo', ['enviejo', 'vejecer']],
    ['rejuvenecer', ['re-', 'juven', '-ecer'], 'joven', ['rejoven', 'juvenecer']],
    ['atardecer', ['a-', 'tard', '-ecer'], 'tarde', ['atarde', 'tardecer']],
    ['aterrizar', ['a-', 'terr', '-izar'], 'tierra', ['atierra', 'terrizar']],
    ['alunizar', ['a-', 'lun', '-izar'], 'luna', ['aluna', 'lunizar']],
    ['empobrecer', ['em-', 'pobr', '-ecer'], 'pobre', ['empobre', 'pobrecer']],
    ['enriquecer', ['en-', 'riqu', '-ecer'], 'rico', ['enrico', 'riquecer']],
    ['encarcelar', ['en-', 'carcel', '-ar'], 'cárcel', ['encárcel', 'carcelar']],
    ['ensordecer', ['en-', 'sord', '-ecer'], 'sordo', ['ensordo', 'sordecer']],
    ['enloquecer', ['en-', 'loqu', '-ecer'], 'loco', ['enloco', 'loquecer']],
    ['enflaquecer', ['en-', 'flaqu', '-ecer'], 'flaco', ['enflaco', 'flaquecer']],
    ['ennegrecer', ['en-', 'negr', '-ecer'], 'negro', ['ennegro', 'negrecer']],
    ['embellecer', ['em-', 'bell', '-ecer'], 'bello', ['embello', 'bellecer']],
    // compuesto + sufijo a la vez
    ['quinceañero', ['quince', 'añ', '-ero'], 'quince años', ['quinceaño', 'añero']],
    ['sietemesino', ['siete', 'mes', '-ino'], 'siete meses', ['sietemés', 'mesino']],
    ['mileurista', ['mil', 'eur', '-ista'], 'mil euros', ['mileuro', 'eurista']],
  ];
  // Derivadas con prefijo y sufijo que NO son parasintéticas: existen los dos pasos intermedios.
  const TRAP = [
    ['desordenado', ['desorden', 'ordenado']], ['deshonestidad', ['deshonesto', 'honestidad']],
    ['inmovilidad', ['inmóvil', 'movilidad']], ['irresponsabilidad', ['irresponsable', 'responsabilidad']],
    ['reutilizable', ['reutilizar', 'utilizable']], ['incapacidad', ['incapaz', 'capacidad']],
  ];
  // K5 · familias léxicas: palabra base, parientes, intrusos (empiezan igual, pero no comparten significado)
  const FAM = [
    ['pan', ['panadero', 'panadería', 'empanada', 'panecillo'], ['pantalla', 'pantano', 'pantalón']],
    ['mar', ['marino', 'marinero', 'submarino', 'marea'], ['marcar', 'martes', 'mármol']],
    ['flor', ['florista', 'florero', 'floristería', 'florecer'], ['flojo', 'flota', 'flotar']],
    ['tierra', ['terreno', 'terrestre', 'aterrizar', 'enterrar'], ['tieso', 'termómetro', 'ternero']],
    ['libro', ['librero', 'librería', 'libreta', 'librito'], ['libre', 'librar', 'libra']],
    ['sol', ['soleado', 'solar', 'girasol', 'parasol'], ['soldado', 'soledad', 'soldar']],
    ['agua', ['aguacero', 'aguado', 'desagüe', 'paraguas'], ['aguja', 'aguantar', 'águila']],
    ['casa', ['casero', 'caseta', 'casita', 'caserío'], ['cascada', 'casco', 'castaña']],
    ['diente', ['dentista', 'dentadura', 'dental', 'dentífrico'], ['dentro', 'diestro', 'dieta']],
  ];
  // K6 · apreciativos: palabra, piezas, tipo, palabra base
  const APRE = [
    ['casita', ['cas', '-ita'], 'dim', 'casa'], ['perrito', ['perr', '-ito'], 'dim', 'perro'], ['arbolito', ['arbol', '-ito'], 'dim', 'árbol'],
    ['cochecito', ['coch', '-ecito'], 'dim', 'coche'], ['pajarillo', ['pajar', '-illo'], 'dim', 'pájaro'], ['librito', ['libr', '-ito'], 'dim', 'libro'],
    ['cochazo', ['coch', '-azo'], 'aum', 'coche'], ['perrazo', ['perr', '-azo'], 'aum', 'perro'], ['librote', ['libr', '-ote'], 'aum', 'libro'],
    ['casona', ['cas', '-ona'], 'aum', 'casa'], ['grandote', ['grand', '-ote'], 'aum', 'grande'], ['manaza', ['man', '-aza'], 'aum', 'mano'],
    ['casucha', ['cas', '-ucha'], 'desp', 'casa'], ['librejo', ['libr', '-ejo'], 'desp', 'libro'], ['pajarraco', ['pajarr', '-aco'], 'desp', 'pájaro'],
    ['gentuza', ['gent', '-uza'], 'desp', 'gente'], ['cuartucho', ['cuart', '-ucho'], 'desp', 'cuarto'], ['hierbajo', ['hierb', '-ajo'], 'desp', 'hierba'],
  ];
  const APRES = { dim: ['-ito', '-ita', '-illo', '-ecito'], aum: ['-azo', '-ote', '-ona', '-aza'], desp: ['-ucha', '-ucho', '-ejo', '-aco', '-uza', '-ajo'] };
  // K7 · siglas, acrónimos y acortamientos: palabra, tipo, de dónde viene
  const ABREV = [
    ['ONU', 'sigla', 'Organización de las Naciones Unidas'], ['DNI', 'sigla', 'Documento Nacional de Identidad'],
    ['ONG', 'sigla', 'Organización No Gubernamental'], ['ESO', 'sigla', 'Educación Secundaria Obligatoria'],
    ['UE', 'sigla', 'Unión Europea'], ['IVA', 'sigla', 'Impuesto sobre el Valor Añadido'],
    ['ADN', 'sigla', 'Ácido Desoxirribonucleico'], ['OTAN', 'sigla', 'Organización del Tratado del Atlántico Norte'],
    ['informática', 'acronimo', 'información + automática'], ['ofimática', 'acronimo', 'oficina + informática'],
    ['Mercosur', 'acronimo', 'Mercado Común del Sur'], ['docudrama', 'acronimo', 'documental + drama'],
    ['cantautor', 'acronimo', 'cantante + autor'],
    ['bici', 'acort', 'bicicleta'], ['cole', 'acort', 'colegio'], ['profe', 'acort', 'profesor'], ['tele', 'acort', 'televisión'],
    ['foto', 'acort', 'fotografía'], ['moto', 'acort', 'motocicleta'], ['boli', 'acort', 'bolígrafo'], ['zoo', 'acort', 'zoológico'],
  ];
  const SIGLA = [ // sigla, de dónde viene, letras, letras de palabras que no cuentan (trampa)
    ['DNI', 'Documento Nacional de Identidad', ['D', 'N', 'I'], ['E']], ['ONU', 'Organización de las Naciones Unidas', ['O', 'N', 'U'], ['D', 'L']],
    ['ONG', 'Organización No Gubernamental', ['O', 'N', 'G'], []], ['ESO', 'Educación Secundaria Obligatoria', ['E', 'S', 'O'], []],
    ['UE', 'Unión Europea', ['U', 'E'], []], ['IVA', 'Impuesto sobre el Valor Añadido', ['I', 'V', 'A'], ['S', 'E']],
    ['OTAN', 'Organización del Tratado del Atlántico Norte', ['O', 'T', 'A', 'N'], ['D']],
  ];
  const ACRO = [ // acrónimo, palabras, piezas, distractores
    ['ofimática', 'oficina + informática', ['ofi', 'mática'], ['ofici', 'infor', 'ática', 'cina']],
    ['informática', 'información + automática', ['infor', 'mática'], ['informa', 'auto', 'ción', 'ática']],
    ['docudrama', 'documental + drama', ['docu', 'drama'], ['documen', 'tal', 'dra', 'mental']],
    ['cantautor', 'cantante + autor', ['cant', 'autor'], ['canta', 'tante', 'actor', 'can']],
  ];
  const LETTERS = 'ABCDEFGILMNOPRSTUV'.split('');
  const PREFS = ['des-', 're-', 'in-', 'im-', 'pre-', 'sub-', 'super-', 'anti-', 'bi-', 'a-', 'en-', 'em-'];
  const SUFS = ['-ista', '-ero', '-ería', '-ador', '-eza', '-ía', '-itud', '-mente', '-oso', '-ecer', '-izar', '-ar', '-ito', '-azo'];
  const PREF_MEAN = ['neg', 'rep', 'ante', 'bajo', 'super', 'contra', 'dos'];
  const SUF_MEAN = ['persona', 'lugar', 'cualidad', 'modo', 'abund'];

  // ---------- generadores de retos ----------
  // build: hand (piezas), ans (piezas en orden), placed (índices de hand), traps {pieza: clave del error}
  // cut: word, ans (huecos tras la letra n), cuts (huecos marcados)
  // choice: groups [[ids]], ans, trap {id: regla}, lit (las opciones son palabras, no claves)
  // ex: qué explicar al corregir — {key, v} (palabras en castellano; la plantilla se traduce)
  // seg: piezas con su papel, para la corrección
  function countWays(hand, target) { // de cuántas maneras se forma la palabra con piezas distintas de la mano
    let n = 0;
    const go = (rest, used) => {
      if (!rest) { n += 1; return; }
      hand.forEach((p, i) => { if (!used.has(i) && rest.startsWith(bare(p))) { used.add(i); go(rest.slice(bare(p).length), used); used.delete(i); } });
    };
    go(target, new Set());
    return n;
  }
  function mkHand(r, ans, pool, traps = [], size = config.handSize) {
    const target = join(ans);
    const hand = ans.slice();
    for (const p of r.shuffle(traps).concat(r.shuffle(pool))) {
      if (hand.length >= size) break;
      if (hand.includes(p)) continue;
      if (countWays([...hand, p], target) !== 1) continue;
      hand.push(p);
    }
    return r.shuffle(hand);
  }
  const build = (o) => ({ k: 'build', placed: [], traps: {}, ...o });
  const cut = (word, parts, o) => {
    const ans = []; let at = 0;
    parts.slice(0, -1).forEach((p) => { at += bare(p).length; ans.push(at); });
    return { k: 'cut', word, ans, cuts: [], ...o };
  };
  const choice = (opts, right, o) => ({ k: 'choice', groups: [opts], ans: [right], trap: {}, ...o });
  const seg = (ps, roles) => ps.map((p, i) => [p, roles ? roles[i] : ROLE(p)]);
  function paraRoles(p) { return p[1][0].endsWith('-') ? ['pre', 'lex', 'suf'] : ['lex', 'lex', 'suf']; }
  function paraEx(p) {
    const comp = !p[1][0].endsWith('-');
    return { key: comp ? 'ex.paraComp' : 'ex.para', v: { w: p[0], base: p[2], a: p[3][0], b: p[3][1] } };
  }

  const G = {
    // K1
    bFlexGN(r) {
      const [base, lex] = r.pick(FLEXV), form = r.pick(Object.keys(FORMS)), ans = [lex, ...FORMS[form]];
      const w = join(ans);
      return build({ t: 'bFlexGN', rule: 'K1', q: 'qFlex', qv: { base, form }, w, ans,
        hand: mkHand(r, ans, ['-es', '-ito', '-ero', '-as', '-os'], ['-o', '-a', '-s', base]),
        traps: { [base]: 'whole', '-as': 'oneByOne', '-os': 'oneByOne' },
        seg: seg(ans, ['lex', ...FORMS[form].map((m) => (m === '-s' ? 'num' : 'gen'))]), ex: { key: 'ex.flex', v: { w, lex, base } } });
    },
    bFlexNum(r, small) {
      const lex = r.pick(FLEXC), ans = [lex, '-es'], w = join(ans);
      return build({ t: 'bFlexNum', rule: 'K1', q: 'qPlural', qv: { base: lex }, w, ans,
        hand: mkHand(r, ans, ['-a', '-o', '-ero', '-ito', '-ista'], ['-s'], small ? 3 : config.handSize), traps: { '-s': 'pluralEs' },
        seg: seg(ans, ['lex', 'num']), ex: { key: 'ex.plural', v: { w, lex } } });
    },
    cFlex(r) {
      let ps, roles;
      if (r.int(0, 2)) { const [, lex] = r.pick(FLEXV), g = r.pick(['-a', '-o']); ps = [lex, g, '-s']; roles = ['lex', 'gen', 'num']; }
      else { ps = [r.pick(FLEXC), '-es']; roles = ['lex', 'num']; }
      const w = join(ps);
      return cut(w, ps, { t: 'cFlex', rule: 'K1', q: 'qCutFlex', qv: { w }, w, seg: seg(ps, roles),
        ex: { key: roles.length > 2 ? 'ex.flexCut' : 'ex.plural', v: { w, lex: ps[0] } } });
    },
    oLexema(r) {
      const [w, lex, wrong, base] = r.pick(LEXQ);
      return choice(r.shuffle([lex, ...wrong]), lex, { t: 'oLexema', rule: 'K1', q: 'qLexema', qv: { w }, w, lit: true, ex: { key: 'ex.lexema', v: { w, lex, base } } });
    },
    oMorf(r) {
      const [w, parts, i] = r.pick(MORFQ), [piece, role] = parts[i];
      return choice(['lex', 'pre', 'suf', 'gen', 'num'], role, { t: 'oMorf', rule: 'K1', q: 'qMorf', qv: { w, piece }, w,
        seg: parts, ex: { key: 'ex.morf.' + role, v: { w, piece } } });
    },
    // K2 · K3
    bDer(r) {
      if (r.int(0, 1)) {
        const [w, ans, mean] = r.pick(DERP);
        return build({ t: 'bDer', rule: 'K2', q: 'qDef', qv: { g: w }, w, ans, hand: mkHand(r, ans, PREFS.concat(SUFS.slice(0, 6))),
          seg: seg(ans), ex: { key: 'ex.derP', v: { w, p: ans[0], m: mean } } });
      }
      const [w, ans, mean, base] = r.pick(DERS);
      return build({ t: 'bDer', rule: 'K2', q: 'qDef', qv: { g: w }, w, ans, hand: mkHand(r, ans, SUFS.concat(['des-', 're-']), [base]),
        traps: { [base]: 'whole' }, seg: seg(ans), ex: { key: 'ex.derS', v: { w, p: ans[1], m: mean, base, lex: ans[0] } } });
    },
    bComp(r) {
      const [w, ans] = r.pick(COMP), near = ans.map((p) => COMPX[p]).filter(Boolean);
      return build({ t: 'bComp', rule: 'K3', q: 'qDef', qv: { g: w }, w, ans,
        hand: mkHand(r, ans, ['-ero', '-ista', 'des-', 're-', r.pick(COMP)[1][0], r.pick(COMP)[1][1]], near),
        traps: Object.fromEntries(near.map((p) => [p, 'compForm'])), seg: seg(ans, ['lex', 'lex']), ex: { key: 'ex.comp', v: { w, a: ans[0], b: ans[1] } } });
    },
    cPre(r) {
      const [w, ps, mean] = r.pick(DERP);
      return cut(w, ps, { t: 'cPre', rule: 'K2', q: 'qCutPre', qv: { w }, w, seg: seg(ps), ex: { key: 'ex.derP', v: { w, p: ps[0], m: mean } } });
    },
    cSuf(r) {
      const [w, ps, mean, base] = r.pick(DERS);
      return cut(w, ps, { t: 'cSuf', rule: 'K2', q: 'qCutSuf', qv: { w }, w, seg: seg(ps), ex: { key: 'ex.derS', v: { w, p: ps[1], m: mean, base, lex: ps[0] } } });
    },
    cComp(r) {
      const [w, ps] = r.pick(COMP);
      return cut(w, ps, { t: 'cComp', rule: 'K3', q: 'qCutComp', qv: { w }, w, seg: seg(ps, ['lex', 'lex']), ex: { key: 'ex.comp', v: { w, a: ps[0], b: ps[1] } } });
    },
    oTipo(r, deep) {
      const kind = r.pick(deep ? ['derivada', 'compuesta', 'parasintetica', 'parasintetica', 'trampa'] : ['simple', 'derivada', 'compuesta']);
      const opts = deep ? ['simple', 'derivada', 'compuesta', 'parasintetica'] : ['simple', 'derivada', 'compuesta'];
      let w, ex, s = null, trap = {};
      const right = kind === 'trampa' ? 'derivada' : kind;
      if (kind === 'simple') { w = r.pick(SIMPLE); ex = { key: 'ex.simple', v: { w } }; }
      else if (kind === 'derivada') {
        if (r.int(0, 1)) { const [x, ps, m] = r.pick(DERP); w = x; s = seg(ps); ex = { key: 'ex.derP', v: { w, p: ps[0], m } }; }
        else { const [x, ps, m, base] = r.pick(DERS); w = x; s = seg(ps); ex = { key: 'ex.derS', v: { w, p: ps[1], m, base, lex: ps[0] } }; }
        trap = { simple: 'K2' };
      } else if (kind === 'compuesta') { const [x, ps] = r.pick(COMP); w = x; s = seg(ps, ['lex', 'lex']); ex = { key: 'ex.comp', v: { w, a: ps[0], b: ps[1] } }; trap = { derivada: 'K3' }; }
      else if (kind === 'parasintetica') { const p = r.pick(PARA); w = p[0]; s = seg(p[1], paraRoles(p)); ex = paraEx(p); trap = { derivada: 'K4', compuesta: 'K4' }; }
      else { const [x, yes] = r.pick(TRAP); w = x; ex = { key: 'ex.trampa', v: { w, a: yes[0], b: yes[1] } }; trap = { parasintetica: 'K4' }; }
      const rule = { simple: 'K1', derivada: 'K2', compuesta: 'K3' }[kind] || 'K4';
      return choice(opts, right, { t: deep ? 'oTipo3' : 'oTipo', rule, q: 'qTipo', qv: { w }, w, trap, seg: s, ex });
    },
    oPref(r) {
      const [w, ps, mean] = r.pick(DERP);
      const opts = r.shuffle([mean, ...r.shuffle(PREF_MEAN.filter((m) => m !== mean)).slice(0, 3)]);
      return choice(opts, mean, { t: 'oPref', rule: 'K2', q: 'qPref', qv: { w, p: ps[0] }, w, seg: seg(ps), ex: { key: 'ex.derP', v: { w, p: ps[0], m: mean } } });
    },
    oSuf(r) {
      const [w, ps, mean, base] = r.pick(DERS);
      const opts = r.shuffle([mean, ...r.shuffle(SUF_MEAN.filter((m) => m !== mean)).slice(0, 3)]);
      return choice(opts, mean, { t: 'oSuf', rule: 'K2', q: 'qSuf', qv: { w, p: ps[1] }, w, seg: seg(ps), ex: { key: 'ex.derS', v: { w, p: ps[1], m: mean, base, lex: ps[0] } } });
    },
    // K4
    bPara(r) {
      const p = r.pick(PARA), [w, ans, base] = p, comp = !ans[0].endsWith('-');
      const pool = comp ? ['-ero', '-ista', '-ino', 'años', 'meses', 'euros', 'en-', 'a-'] : ['en-', 'a-', 'em-', 'des-', 're-', '-ecer', '-izar', '-ar', '-eza', '-oso'];
      const traps = comp ? [] : [base];
      return build({ t: 'bPara', rule: 'K4', q: 'qDef', qv: { g: w }, w, ans, hand: mkHand(r, ans, pool, traps),
        traps: Object.fromEntries(traps.map((x) => [x, 'whole'])), seg: seg(ans, paraRoles(p)), ex: paraEx(p) });
    },
    cPara(r) {
      const p = r.pick(PARA);
      return cut(p[0], p[1], { t: 'cPara', rule: 'K4', q: 'qCutPara', qv: { w: p[0] }, w: p[0], seg: seg(p[1], paraRoles(p)), ex: paraEx(p) });
    },
    oCual(r) {
      const p = r.pick(PARA), traps = r.shuffle(TRAP).slice(0, 2).map((x) => x[0]), d = r.int(0, 1) ? r.pick(DERS)[0] : r.pick(COMP)[0];
      const trap = Object.fromEntries(traps.map((x) => [x, 'K4']));
      return choice(r.shuffle([p[0], ...traps, d]), p[0], { t: 'oCual', rule: 'K4', q: 'qCual', qv: {}, w: p[0], lit: true, trap, seg: seg(p[1], paraRoles(p)), ex: paraEx(p) });
    },
    oPorque(r) {
      const p = r.pick(PARA.slice(0, 15));
      return choice(r.shuffle(['ambos', 'prefijo', 'sufijo', 'dosLex']), 'ambos', { t: 'oPorque', rule: 'K4', q: 'qPorque', qv: { w: p[0], a: p[3][0], b: p[3][1] }, w: p[0],
        trap: { prefijo: 'K4', sufijo: 'K4' }, seg: seg(p[1]), ex: paraEx(p) });
    },
    // K5 · K6 · K7
    oIntruso(r) {
      const [base, fam, out] = r.pick(FAM), x = r.pick(out), kin = r.shuffle(fam).slice(0, 3);
      return choice(r.shuffle([...kin, x]), x, { t: 'oIntruso', rule: 'K5', q: 'qIntruso', qv: { base }, w: x, lit: true,
        trap: Object.fromEntries(kin.map((o) => [o, 'K5'])), ex: { key: 'ex.intruso', v: { base, x, fam: kin.join(', ') } } });
    },
    oPariente(r) {
      const [base, fam, out] = r.pick(FAM), x = r.pick(fam);
      return choice(r.shuffle([x, ...out]), x, { t: 'oPariente', rule: 'K5', q: 'qPariente', qv: { base }, w: x, lit: true,
        trap: Object.fromEntries(out.map((o) => [o, 'K5'])), ex: { key: 'ex.pariente', v: { base, x, out: out.join(', ') } } });
    },
    oApre(r) {
      const [w, ps, type, base] = r.pick(APRE);
      return choice(['dim', 'aum', 'desp'], type, { t: 'oApre', rule: 'K6', q: 'qApre', qv: { w }, w, seg: seg(ps, ['lex', 'apr']), ex: { key: 'ex.apre.' + type, v: { w, base, p: ps[1] } } });
    },
    bApre(r) {
      const [w, ans, type, base] = r.pick(APRE);
      const others = Object.entries(APRES).filter(([k]) => k !== type).flatMap(([, v]) => v);
      const fem = /a$/.test(base), wrongGender = type === 'dim' ? [fem ? '-ito' : '-ita'] : [];
      return build({ t: 'bApre', rule: 'K6', q: 'qApreB', qv: { base, type }, w, ans, hand: mkHand(r, ans, others, [...wrongGender, base]),
        traps: { [base]: 'whole', ...Object.fromEntries(wrongGender.map((g) => [g, 'gender'])) },
        seg: seg(ans, ['lex', 'apr']), ex: { key: 'ex.apre.' + type, v: { w, base, p: ans[1] } } });
    },
    oAbrev(r) {
      const [w, type, from] = r.pick(ABREV);
      return choice(['sigla', 'acronimo', 'acort'], type, { t: 'oAbrev', rule: 'K7', q: 'qAbrev', qv: { w, from }, w, ex: { key: 'ex.abrev.' + type, v: { w, from } } });
    },
    bSigla(r) {
      const [w, from, ans, skip] = r.pick(SIGLA);
      return build({ t: 'bSigla', rule: 'K7', q: 'qSigla', qv: { from }, w, ans, hand: mkHand(r, ans, LETTERS, skip),
        traps: Object.fromEntries(skip.map((x) => [x, 'siglaSkip'])), seg: ans.map((l) => [l, 'ini']), ex: { key: 'ex.abrev.sigla', v: { w, from } } });
    },
    bAcro(r) {
      const [w, from, ans, extra] = r.pick(ACRO);
      return build({ t: 'bAcro', rule: 'K7', q: 'qAcro', qv: { from }, w, ans, hand: mkHand(r, ans, extra),
        seg: ans.map((l) => [l, 'trozo']), ex: { key: 'ex.abrev.acronimo', v: { w, from } } });
    },
  };

  // Retos de cada zona (los jefes mezclan todos los de su zona).
  const POOLS = [
    ['bFlexGN', 'bFlexNum', 'cFlex', 'oLexema', 'oMorf'],
    ['bDer', 'bComp', 'cPre', 'cSuf', 'cComp', 'oTipo', 'oPref', 'oSuf'],
    ['bPara', 'cPara', 'oTipo+', 'oCual', 'oPorque', 'bPara'],
    ['oIntruso', 'oPariente', 'oApre', 'bApre', 'oAbrev', 'bSigla', 'bAcro'],
  ];
  const PRACTICE = ['bFlexNum+']; // la práctica: un plural con solo 3 piezas

  function makeChallenge(S, rand) {
    const r = R(rand);
    const all = S.kind === 'practica' ? PRACTICE : POOLS[S.level];
    let ch = null;
    for (let i = 0; i < 12; i++) {
      let pool = all.filter((g) => g.replace('+', '') !== S.lastT);
      if (!pool.length) pool = all;
      const name = r.pick(pool);
      ch = G[name.replace('+', '')](r, name.endsWith('+'));
      if (!S.recent.includes(ch.w)) break;
    }
    if (ch.k === 'choice') ch.sel = ch.groups.map(() => null);
    S.lastT = ch.t;
    S.recent = [...S.recent, ch.w].slice(-10);
    return ch;
  }
  function start(seed, tier, rand) {
    const T = config.tiers[tier] ?? config.tiers[1];
    const S = {
      tier, level: 0, room: 0, kind: 'practica', path: ['practica'], doors: [], offers: [],
      hearts: T.hearts, maxHearts: T.hearts, heat: T.heat, heatMax: T.heat, sparks: 0, gold: [],
      tools: { escudo: 0, lupa: 1 }, hadShield: false, shieldUsed: false,
      mode: 'solve', ch: null, got: 0, need: 1, hinted: false, hit: 0,
      solved: 0, missed: 0, practiceMiss: 0, fid: 0, startLevel: 0, lastT: null, recent: [],
      last: null, notice: 'start', nv: {}, ok: null, reward: 0,
    };
    S.ch = makeChallenge(S, rand);
    return S;
  }
  function jumpTo(S, level, rand) {
    S.level = level; S.room = 0; S.kind = 'combate'; S.path = ['combate']; S.startLevel = level;
    S.tools.escudo = 1; S.hadShield = true; S.tools.lupa = 2;
    enterSolve(S, rand);
    note(S, null, 'jump', true, { level });
  }
  function fresh(S, rand) { S.ch = makeChallenge(S, rand); S.hinted = false; S.heat = S.heatMax; S.fid = 0; }
  function enterSolve(S, rand) { S.mode = 'solve'; S.got = 0; S.need = config.need[S.kind] || 1; fresh(S, rand); }
  function status(S) {
    if (S.hearts <= 0) return 'lost';
    if (S.mode === 'done') return 'won';
    return 'playing';
  }

  // ---------- acciones ----------
  function actions(S) {
    if (status(S) !== 'playing') return [];
    if (S.mode === 'map') return S.doors.map((k, i) => ({ id: 'door-' + i, type: 'door', room: k, ...(i === 0 ? { idle: true } : {}) }));
    if (S.mode === 'draft') return S.offers.map((o, i) => ({ id: 'pick-' + i, type: 'pick', offer: o, ...(i === 0 ? { idle: true } : {}) }));
    const ch = S.ch, out = [];
    if (ch.k === 'build') {
      ch.hand.forEach((p, i) => { if (!ch.placed.includes(i) && !ch.hidden?.includes(i)) out.push({ id: 'card-' + i, type: 'card', i, piece: p }); });
      if (ch.placed.length) out.push({ id: 'del', type: 'del' }, { id: 'check', type: 'check' });
    } else if (ch.k === 'cut') {
      for (let i = 1; i < ch.word.length; i++) out.push({ id: 'gap-' + i, type: 'gap', i });
      if (ch.cuts.length) out.push({ id: 'check', type: 'check' });
    } else {
      ch.groups.forEach((g, gi) => g.forEach((id, i) => {
        if (!ch.hidden?.includes(id)) out.push({ id: `opt-${gi}-${i}`, type: 'opt', g: gi, opt: id });
      }));
      if (ch.sel.every((x) => x)) out.push({ id: 'check', type: 'check' });
    }
    if (S.tools.lupa > 0 && !S.hinted && S.kind !== 'practica') out.push({ id: 'hint', type: 'hint' });
    out.push({ id: 'wait', type: 'wait', idle: true });
    return out;
  }

  function note(S, id, notice, ok, nv = {}) { S.last = id; S.notice = notice; S.ok = ok; S.nv = nv; }
  const placedPieces = (ch) => ch.placed.map((i) => ch.hand[i]);
  const cutWord = (word, cuts) => { let out = '', at = 0; for (const c of [...cuts].sort((a, b) => a - b)) { out += word.slice(at, c) + '|'; at = c; } return out + word.slice(at); };
  function answerOf(ch) {
    if (ch.k === 'build') return { pieces: ch.ans.slice(), w: ch.w };
    if (ch.k === 'cut') return { cut: cutWord(ch.word, ch.ans), w: ch.w };
    return { ids: ch.ans.slice(), w: ch.w };
  }
  function given(S) {
    const ch = S.ch;
    if (ch.k === 'build') return { pieces: placedPieces(ch) };
    if (ch.k === 'cut') return { cut: cutWord(ch.word, ch.cuts) };
    return { ids: ch.sel.slice() };
  }
  function correct(S) {
    const ch = S.ch;
    if (ch.k === 'build') { const p = placedPieces(ch); return p.length === ch.ans.length && p.every((x, i) => x === ch.ans[i]); }
    if (ch.k === 'cut') return ch.cuts.length === ch.ans.length && ch.ans.every((c) => ch.cuts.includes(c));
    return ch.sel.every((x, i) => x === ch.ans[i]);
  }
  // Por qué ha fallado (clave del texto que lo explica), si es un error típico.
  function wrongWhy(S) {
    const ch = S.ch;
    if (ch.k === 'build') {
      const p = placedPieces(ch), t = p.find((x) => ch.traps[x]);
      if (t) return 'trap.' + ch.traps[t];
      if (join(p) === join(ch.ans)) return 'trap.split';
      if (p.length < ch.ans.length && ch.ans.slice(0, p.length).every((x, i) => x === p[i])) return 'trap.short';
      if (p.length === ch.ans.length && [...p].sort().join() === [...ch.ans].sort().join()) return 'trap.order';
      return 'trap.other';
    }
    if (ch.k === 'cut') {
      if (ch.cuts.length > ch.ans.length) return 'trap.cutMore';
      if (ch.cuts.length < ch.ans.length) return 'trap.cutLess';
      return 'trap.cutPlace';
    }
    const bad = ch.sel.find((x, i) => x !== ch.ans[i]);
    return bad && ch.trap[bad] ? 'trap.' + ch.t : null;
  }
  // Daño de un acierto: 1, más 1 por cada pieza dorada usada.
  function damage(S) {
    const ch = S.ch;
    if (ch.k !== 'build') return 1;
    return 1 + ch.ans.filter((p) => S.gold.includes(p)).length;
  }

  function roomDone(S, rand) {
    S.sparks += config.sparks[S.kind] || 0;
    if (S.room >= config.rooms - 1) {
      // jefe vencido: siguiente zona o fin de la partida
      if (S.level >= config.levels.length - 1) { S.mode = 'done'; return 'won'; }
      S.level += 1; S.room = 0; S.kind = 'combate'; S.path = ['combate']; S.shieldUsed = false;
      if (S.hadShield) S.tools.escudo = 1;
      enterSolve(S, rand);
      return 'level';
    }
    S.mode = 'map';
    S.doors = nextDoors(S, rand);
    return 'room';
  }
  function nextDoors(S, rand) {
    if (S.room + 1 >= config.rooms - 1) return ['jefe'];
    const r = R(rand), a = r.pick(config.doorKinds);
    let b; do b = r.pick(config.doorKinds); while (b === a);
    return [a, b];
  }
  // Piezas que se forjan en la zona actual y en la siguiente (las que vale la pena dorar).
  function zonePieces(level) {
    const out = new Set();
    if (level <= 0) ['-a', '-o', '-s', '-es'].forEach((p) => out.add(p));
    if (level <= 1) { DERP.forEach(([, ps]) => out.add(ps[0])); DERS.forEach(([, ps]) => out.add(ps[1])); }
    if (level >= 1 && level <= 2) PARA.forEach(([, ps]) => { if (ps[0].endsWith('-')) out.add(ps[0]); out.add(ps[2]); });
    if (level >= 2) Object.values(APRES).flat().forEach((p) => out.add(p));
    return [...out];
  }
  function offerPrizes(S, rand) {
    const r = R(rand);
    const pieces = r.shuffle(zonePieces(S.level).filter((p) => !S.gold.includes(p))).slice(0, 2).map((p) => 'oro:' + p);
    const tools = config.tools.filter((t) => (t === 'escudo' ? !S.hadShield : t === 'corazon' ? S.maxHearts < config.maxHearts : true));
    return r.shuffle([...pieces, r.pick(tools)]);
  }

  function apply(S, a, tools) {
    const rand = tools.rand;
    S.reward = 0; S.hit = 0;
    if (a.type === 'door') {
      S.room += 1; S.kind = a.room; S.path.push(a.room); S.doors = [];
      if (a.room === 'cofre') { S.mode = 'draft'; S.offers = offerPrizes(S, rand); note(S, a.id, 'cofre', true); return; }
      if (a.room === 'fuente') {
        if (S.hearts < S.maxHearts) { S.hearts += 1; note(S, a.id, 'fuente', true); }
        else { S.sparks += 2; note(S, a.id, 'fuenteLlena', true); }
        S.mode = 'map'; S.doors = nextDoors(S, rand);
        return;
      }
      enterSolve(S, rand);
      note(S, a.id, a.room === 'jefe' ? 'jefe' : a.room === 'elite' ? 'elite' : 'sala', true, { need: S.need });
      return;
    }
    if (a.type === 'pick') {
      const o = a.offer;
      if (o.startsWith('oro:')) S.gold.push(o.slice(4));
      else if (o === 'lupa') S.tools.lupa += 2;
      else if (o === 'corazon') { S.maxHearts = Math.min(config.maxHearts, S.maxHearts + 1); S.hearts = Math.min(S.maxHearts, S.hearts + 1); }
      else if (o === 'escudo') { S.tools.escudo = 1; S.hadShield = true; }
      S.offers = []; S.mode = 'map'; S.doors = nextDoors(S, rand);
      note(S, a.id, 'prize', true, { offer: o });
      return;
    }
    const ch = S.ch;
    // Cada 4 toques sin forjar, la fragua se enfría un grado: ningún reto dura para siempre.
    if (['card', 'del', 'gap', 'opt'].includes(a.type)) {
      S.fid = (S.fid || 0) + 1;
      if (S.fid % config.burnEvery === 0) {
        S.heat -= 1;
        if (S.heat <= 0) { miss(S, rand, true); return; }
      }
    }
    if (a.type === 'card') { ch.placed.push(a.i); note(S, a.id, 'placed', true, { piece: a.piece }); return; }
    if (a.type === 'del') { const i = ch.placed.pop(); note(S, a.id, 'removed', true, { piece: ch.hand[i] }); return; }
    if (a.type === 'gap') {
      const k = ch.cuts.indexOf(a.i);
      if (k >= 0) ch.cuts.splice(k, 1); else ch.cuts.push(a.i);
      ch.cuts.sort((x, y) => x - y);
      note(S, a.id, 'cut', true, { word: cutWord(ch.word, ch.cuts) });
      return;
    }
    if (a.type === 'opt') {
      ch.sel[a.g] = ch.sel[a.g] === a.opt ? null : a.opt;
      note(S, a.id, 'picked', true, { opt: a.opt, on: ch.sel[a.g] === a.opt });
      return;
    }
    if (a.type === 'hint') {
      S.tools.lupa -= 1; S.hinted = true;
      if (ch.k === 'build') {
        // quita de la mano las piezas que sobran (deja una) y devuelve las que estaban mal puestas
        const extra = ch.hand.map((p, i) => i).filter((i) => !ch.ans.includes(ch.hand[i]));
        ch.hidden = extra.slice(1);
        const ok = [];
        for (const i of ch.placed) { if (ch.hand[i] === ch.ans[ok.length]) ok.push(i); else break; }
        ch.placed = ok;
      } else if (ch.k === 'cut') {
        ch.cuts = [ch.ans[0]];
      } else {
        ch.hidden = [];
        ch.groups.forEach((g, gi) => {
          g.filter((id) => id !== ch.ans[gi]).slice(1).forEach((id) => ch.hidden.push(id));
          if (ch.hidden.includes(ch.sel[gi])) ch.sel[gi] = null;
        });
      }
      note(S, a.id, 'hint', true, { n: ch.ans.length, k: ch.k });
      return;
    }
    if (a.type === 'wait') {
      S.heat -= 1;
      if (S.heat > 0) { note(S, a.id, 'waiting', true, { heat: S.heat }); return; }
      miss(S, rand, true);
      return;
    }
    if (a.type === 'check') {
      if (correct(S)) {
        const hit = damage(S);
        S.solved += 1; S.got += hit; S.hit = hit;
        const nv = { ans: answerOf(ch), got: given(S), t: ch.t, kind: S.kind, hit };
        if (S.got >= S.need) {
          const sparks = config.sparks[S.kind] || 0, what = roomDone(S, rand);
          S.reward = what === 'won' ? 1 : 0.3;
          note(S, 'check', what === 'won' ? 'won' : what === 'level' ? 'levelUp' : nv.kind === 'jefe' ? 'bossDown' : 'right', true, { ...nv, level: S.level, sparks });
        } else {
          S.reward = 0.15;
          fresh(S, rand);
          note(S, 'check', 'rightMore', true, { ...nv, left: S.need - S.got });
        }
        return;
      }
      miss(S, rand, false);
    }
  }

  // Fallo (o fragua fría): corazón menos (salvo en la práctica o con escudo) y otro reto.
  function miss(S, rand, timeout) {
    const ch = S.ch, id = timeout ? 'wait' : 'check';
    const nv = { ans: answerOf(ch), got: given(S), t: ch.t, why: timeout ? '' : (wrongWhy(S) || '') };
    if (S.kind === 'practica') {
      S.practiceMiss += 1;
      if (S.practiceMiss >= 2) { roomDone(S, rand); note(S, id, 'practiceDone', false, nv); return; } // nadie se queda atascado
      fresh(S, rand);
      note(S, id, timeout ? 'practiceTime' : 'practiceWrong', false, nv);
      return;
    }
    let notice = timeout ? 'timeout' : 'wrong';
    if (S.tools.escudo > 0 && !S.shieldUsed) { S.shieldUsed = true; S.tools.escudo = 0; notice += 'Shield'; }
    else { S.hearts -= 1; S.missed += 1; S.reward = -0.3; }
    if (S.hearts <= 0) { note(S, id, 'lost', false, nv); return; }
    fresh(S, rand);
    note(S, id, notice, false, nv);
  }

  function phase(S) { return S.kind === 'practica' ? 'practica' : config.levels[S.level]; }

  // ---------- observación (entorno) ----------
  // Lo que ve quien juega: la pregunta y sus datos, la mano, las piezas puestas, la palabra que se corta y las opciones.
  function observe(S) {
    const ch = S.mode === 'solve' && S.ch ? S.ch : null;
    return {
      level: S.level, room: S.room, kind: S.kind, mode: S.mode, hearts: S.hearts, sparks: S.sparks, heat: S.heat,
      need: S.need, got: S.got, gold: S.gold.slice().sort(),
      doors: S.doors.slice(), offers: S.offers.slice(),
      tools: Object.keys(S.tools).filter((t) => S.tools[t]).sort(),
      challenge: {
        t: ch?.t || '', k: ch?.k || '', q: ch?.q || '', qv: ch ? JSON.stringify(ch.qv) : '',
        hand: ch?.k === 'build' ? ch.hand.map((p, i) => (ch.hidden?.includes(i) ? '' : p)) : [],
        placed: ch?.k === 'build' ? placedPieces(ch) : [],
        word: ch?.k === 'cut' ? ch.word : '', cuts: ch?.k === 'cut' ? ch.cuts.slice() : [],
        groups: ch?.groups || [], sel: (ch?.sel || []).map((x) => x || ''),
      },
      solved: S.solved, missed: S.missed,
    };
  }

  // ---------- etiquetas de reglas (K:follow / K:violate) ----------
  function tagsFor(S, a) {
    if (S.mode !== 'solve' || !S.ch) return [];
    const ch = S.ch, K = ch.rule;
    if (a.type === 'card') {
      const p = placedPieces(ch), ok = p.every((x, i) => x === ch.ans[i]);
      return [K + (ok && ch.ans[p.length] === a.piece ? ':follow' : ':violate')];
    }
    if (a.type === 'del') { const p = placedPieces(ch); return p.every((x, i) => x === ch.ans[i]) ? [K + ':violate'] : []; }
    if (a.type === 'gap') return [K + (ch.ans.includes(a.i) !== ch.cuts.includes(a.i) ? ':follow' : ':violate')];
    if (a.type === 'opt') {
      if (ch.sel[a.g] === a.opt) return a.opt === ch.ans[a.g] ? [K + ':violate'] : [];
      if (ch.ans[a.g] === a.opt) return [K + ':follow'];
      return [(ch.trap[a.opt] || K) + ':violate'];
    }
    if (a.type === 'check') return [K + (correct(S) ? ':follow' : ':violate')];
    return [];
  }

  function stepOf(ch) {
    if (ch.k === 'build') {
      const p = placedPieces(ch); let n = 0;
      while (n < p.length && p[n] === ch.ans[n]) n++;
      return n === p.length ? n / ch.ans.length * 0.8 : Math.max(0, (n - (p.length - n)) / ch.ans.length * 0.6);
    }
    if (ch.k === 'cut') {
      const good = ch.cuts.filter((c) => ch.ans.includes(c)).length, bad = ch.cuts.length - good;
      return Math.max(0, (good - bad) / ch.ans.length * 0.8);
    }
    return ch.sel.filter((x, i) => x === ch.ans[i]).length / ch.sel.length * 0.8;
  }
  function progress(S) {
    // Salas superadas desde la zona de salida + lo bien encaminado que va el reto + corazones − fallos.
    const rooms = (config.levels.length - S.startLevel) * config.rooms;
    const part = S.mode === 'solve' && S.ch ? Math.min(1, (S.got + stepOf(S.ch)) / S.need) : 0;
    const done = S.mode === 'done' ? rooms : (S.level - S.startLevel) * config.rooms + S.room + part * 0.9;
    const v = (done + 0.15 * S.hearts - 0.3 * S.missed) / (rooms + 1);
    return Math.max(0, Math.min(1, v));
  }

  const BANK = { FLEXV, FLEXC, FORMS, LEXQ, MORFQ, DERP, DERS, COMP, SIMPLE, PARA, TRAP, FAM, APRE, APRES, ABREV, SIGLA, ACRO };
  window.GAME_RULES = {
    config, POOLS, G, BANK, actions, apply, status, phase, observe, progress, jumpTo, join, bare, cutWord, correct, countWays,
    init(seed, tools) { return start(seed, config.browserTier, tools.rand); },
    tags(S, a) { return tagsFor(S, a); },
    env: {
      observe,
      reward: (S) => S.reward,
      task({ difficulty }) { return { tier: tiers[difficulty] ?? 1 }; },
      setup(S, task) {
        let word = (S.seed ^ 0x9e3779b9) >>> 0;
        const random = () => { word = (Math.imul(word, 1664525) + 1013904223) >>> 0; return word / 4294967296; };
        const fresh0 = start(S.seed, task.spec.tier, random);
        for (const k of Object.keys(S)) if (!['_rng', 'seed', 'turn', 'log'].includes(k)) delete S[k];
        Object.assign(S, fresh0);
      },
      verify(S) {
        const outcome = status(S);
        return { success: outcome === 'won', outcome, score: S.solved,
          metrics: { solved: S.solved, missed: S.missed, hearts: S.hearts, sparks: S.sparks, level: S.level + 1 } };
      },
      counterfactual(S) { return [{ ...clone(S), _rng: (S._rng ^ 311) >>> 0 }]; },
    },
  };
})();
