// Justo la porción — reglas puras (sin DOM). Las usa el navegador y el entorno sin pantalla.
// Estado: monstruos que piden una fracción de pizza; pizzas enteras, pizzas abiertas cortadas
// en d porciones iguales y un plato. Reglas: K1 parte de un todo, K2 equivalentes,
// K3 suma con distinto denominador, K4 comparar (exacto / falta / sobra).
(() => {
  const config = {
    family: 'card-roguelite',
    waves: [3, 4, 4, 5, 5],
    tiers: [
      { hearts: 4, slack: 2, patience: 18 },
      { hearts: 3, slack: 1, patience: 15 },
      { hearts: 2, slack: 0, patience: 12 },
    ],
    browserTier: 1,
    startCutters: [2, 4],
    maxOpen: 3,
    plateMax: 12,
    maxDen: 24,
    maxHearts: 5,
    cutters: [3, 5, 6, 8, 12],
    perks: ['knife', 'table', 'door', 'oven', 'scale'],
  };
  const tiers = [0, 1, 2];
  const clone = (v) => JSON.parse(JSON.stringify(v));

  // ---- Fracciones exactas (K1–K4) ----
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
  const norm = ([n, d]) => { const g = gcd(n, d); return [n / g, d / g]; };
  const add = (x, y) => norm([x[0] * y[1] + y[0] * x[1], x[1] * y[1]]);
  const sub = (x, y) => norm([x[0] * y[1] - y[0] * x[1], x[1] * y[1]]);
  const cmp = (x, y) => Math.sign(x[0] * y[1] - y[0] * x[1]);
  const plateTotal = (S) => S.plate.reduce((t, p) => add(t, [1, p.d]), [0, 1]);
  const F = { gcd, norm, add, sub, cmp };

  // ---- Generación (semillada) ----
  const pick = (arr, rand) => arr[Math.floor(rand() * arr.length)];
  function request(cutters, newest, rand, boss) {
    for (let tries = 0; tries < 60; tries++) {
      const d1 = newest && rand() < 0.6 ? newest : pick(cutters, rand);
      const two = cutters.length > 1 && rand() < (boss ? 0.7 : 0.5);
      const d2 = two ? pick(cutters.filter((d) => d !== d1), rand) : d1;
      const a = 1 + Math.floor(rand() * (d1 - 1));
      const b = two ? 1 + Math.floor(rand() * (d2 - 1)) : 0;
      let v = b ? add([a, d1], [b, d2]) : norm([a, d1]);
      if (cmp(v, [1, 1]) >= 0) continue;
      if (boss) v = add(v, [1, 1]);
      return v;
    }
    return boss ? [3, 2] : [1, 2];
  }
  function wave(S, rand) {
    const size = config.waves[S.wave];
    const newest = S.newest || 0;
    const list = Array.from({ length: size }, (_, i) =>
      ({ want: request(S.cutters, newest, rand, S.wave === config.waves.length - 1 && i === size - 1),
        kind: Math.floor(rand() * 4) }));
    const total = list.reduce((t, m) => add(t, m.want), [0, 1]);
    S.queue = list;
    S.whole += Math.ceil(total[0] / total[1]) + config.tiers[S.tier].slack;
    S.mode = 'serve';
    S.patience = config.tiers[S.tier].patience;
  }
  function offers(S, rand) {
    const cut = config.cutters.filter((d) => !S.cutters.includes(d)).map((d) => 'cut' + d);
    const perks = config.perks.filter((p) => !(p === 'knife' && S.knife) && !(p === 'table' && S.maxOpen > config.maxOpen)
      && !(p === 'scale' && S.scale) && !(p === 'door' && S.hearts >= config.maxHearts));
    const out = [];
    const take = (arr) => { const i = Math.floor(rand() * arr.length); out.push(arr.splice(i, 1)[0]); };
    if (cut.length) take(cut);
    const rest = [...cut, ...perks];
    while (out.length < 3 && rest.length) take(rest);
    return out;
  }

  function start(seed, tier, rand) {
    const S = {
      seed, tier, wave: 0, hearts: config.tiers[tier].hearts, cutters: config.startCutters.slice(), newest: 0,
      knife: false, scale: false, maxOpen: config.maxOpen, whole: 0, open: [], plate: [], queue: [],
      offers: [], mode: 'serve', fed: 0, missed: 0, wasted: [0, 1], served: 0, total: config.waves.reduce((a, b) => a + b, 0),
      patience: 0, last: '', notice: 'start', ok: true, diff: null, gift: null, reward: 0, events: [],
    };
    wave(S, rand);
    return S;
  }

  // ---- Acciones ----
  function actions(S) {
    if (S.mode === 'draft') return S.offers.map((id, i) => ({ id: 'pick-' + i, type: 'pick', perk: id, ...(i === 0 ? { idle: true } : {}) }));
    if (S.mode !== 'serve') return [];
    const out = [];
    const room = S.plate.length < config.plateMax;
    if (S.whole > 0 && room) out.push({ id: 'whole', type: 'whole' });
    if (S.whole > 0 && S.open.length < S.maxOpen) {
      for (const d of S.cutters) out.push({ id: 'cut-' + d, type: 'cut', d });
    }
    S.open.forEach((p, i) => {
      if (p.left > 0 && room) out.push({ id: 'take-' + i, type: 'take', i });
      if (S.knife && p.left > 0 && p.d * 2 <= config.maxDen) out.push({ id: 'split-' + i, type: 'split', i });
    });
    if (S.plate.length) out.push({ id: 'undo', type: 'undo' });
    if (S.plate.length) out.push({ id: 'serve', type: 'serve' });
    out.push({ id: 'wait', type: 'wait', idle: true });
    return out;
  }

  function note(S, id, notice, ok) {
    S.last = id; S.notice = notice; S.ok = ok; S.events = [notice];
  }

  function apply(S, a, tools) {
    S.reward = 0;
    S.diff = null;
    S.gift = null;
    S.timedOut = false;
    if (a.type === 'pick') {
      const perk = a.perk;
      S.gift = perk;
      if (perk.startsWith('cut')) {
        const d = Number(perk.slice(3));
        S.cutters = [...S.cutters, d].sort((x, y) => x - y);
        S.newest = d;
      } else if (perk === 'knife') S.knife = true;
      else if (perk === 'table') S.maxOpen += 1;
      else if (perk === 'door') S.hearts = Math.min(config.maxHearts, S.hearts + 1);
      else if (perk === 'oven') S.whole += 2;
      else if (perk === 'scale') S.scale = true;
      S.offers = [];
      S.wave += 1;
      wave(S, tools.rand);
      note(S, a.id, 'perk', true);
      return;
    }
    if (a.type === 'whole') {
      S.whole -= 1;
      S.plate.push({ d: 1, src: -1 });
      note(S, a.id, 'tookWhole', true);
    } else if (a.type === 'cut') {
      S.whole -= 1;
      S.open.push({ d: a.d, left: a.d });
      note(S, a.id, 'cut', true);
    } else if (a.type === 'take') {
      const p = S.open[a.i];
      p.left -= 1;
      S.plate.push({ d: p.d, src: a.i });
      note(S, a.id, 'took', true);
    } else if (a.type === 'split') {
      const p = S.open[a.i];
      p.d *= 2;
      p.left *= 2;
      note(S, a.id, 'split', true);
    } else if (a.type === 'undo') {
      const s = S.plate.pop();
      if (s.src < 0) S.whole += 1;
      else S.open[s.src].left += S.open[s.src].d / s.d;
      note(S, a.id, 'undo', true);
    } else if (a.type === 'wait') {
      note(S, a.id, 'wait', true);
    } else if (a.type === 'serve') { serve(S, a); return; }
    // Cada acción gasta paciencia del monstruo; si se acaba, se lleva lo que haya en el plato.
    S.patience -= 1;
    if (S.patience <= 0) { serve(S, { id: 'timeout', timeout: true }); S.timedOut = true; }
  }

  function serve(S, a) {
    const monster = S.queue[0];
    const got = plateTotal(S);
    const c = cmp(got, monster.want);
    // Oleada 1 = práctica: un fallo no quita corazones; el monstruo devuelve el plato y espera.
    if (c !== 0 && S.wave === 0 && !a.timeout) {
      S.diff = c > 0 ? sub(got, monster.want) : sub(monster.want, got);
      S.lastServe = { want: monster.want, got, plate: S.plate.map((p) => p.d), kind: monster.kind };
      while (S.plate.length) {
        const sl = S.plate.pop();
        if (sl.src < 0) S.whole += 1; else S.open[sl.src].left += S.open[sl.src].d / sl.d;
      }
      S.practice = (S.practice || 0) + 1;
      S.reward = -0.5;
      note(S, a.id, got[0] === 0 ? 'practiceEmpty' : c > 0 ? 'practiceMuch' : 'practiceLittle', false);
      S.patience -= 1;
      if (S.patience <= 0) serve(S, { id: 'timeout', timeout: true });
      return;
    }
    S.served += 1;
    if (c === 0) {
      S.fed += 1;
      S.reward = 1;
      note(S, a.id, S.plate.some((p) => p.d !== monster.want[1]) && S.plate.length > 1 ? 'fedMix' : 'fed', true);
    } else if (S.wave === 0) {
      S.reward = -0.5;
      S.diff = monster.want;
      note(S, a.id, 'practiceGone', false);
    } else {
      S.missed += 1;
      S.hearts -= 1;
      S.reward = -1;
      S.diff = c > 0 ? sub(got, monster.want) : sub(monster.want, got);
      if (c > 0) S.wasted = add(S.wasted, S.diff);
      note(S, a.id, S.plate.length === 0 ? 'empty' : c > 0 ? 'tooMuch' : 'tooLittle', false);
    }
    S.lastServe = { want: monster.want, got, plate: S.plate.map((p) => p.d), kind: monster.kind };
    // Lo que había en el plato al irse un monstruo de práctica vuelve a las pizzas.
    if (S.wave === 0 && c !== 0) {
      while (S.plate.length) { const sl = S.plate.pop(); if (sl.src < 0) S.whole += 1; else S.open[sl.src].left += S.open[sl.src].d / sl.d; }
    }
    S.plate = [];
    S.open = S.open.filter((p) => p.left > 0);
    S.queue.shift();
    S.patience = config.tiers[S.tier].patience;
    if (S.hearts <= 0) {
      S.mode = 'done';
      S.reward = -2;
      note(S, a.id, 'lost', false);
      return;
    }
    if (!S.queue.length) {
      if (S.wave >= config.waves.length - 1) {
        S.mode = 'done';
        S.reward = 2;
        note(S, a.id, 'won', true);
      } else {
        S.mode = 'draft';
        S.offers = offers(S, S._draftRand);
        note(S, a.id, c === 0 ? 'waveClear' : 'waveClearHurt', c === 0);
      }
    }
  }

  const status = (S) => S.mode !== 'done' ? 'playing' : S.hearts > 0 ? 'won' : 'lost';
  const phase = (S) => S.wave < 1 ? 'opening' : S.wave < 3 ? 'middle' : 'boss';

  function observe(S) {
    return {
      wave: S.wave, waves: config.waves.length, hearts: S.hearts, mode: S.mode, cutters: S.cutters.slice(),
      knife: S.knife, scale: S.scale, maxOpen: S.maxOpen, whole: S.whole,
      open: S.open.map((p) => [p.d, p.left]), plate: S.plate.map((p) => p.d),
      want: S.queue[0] ? S.queue[0].want.slice() : [], queue: S.queue.map((m) => m.want.slice()),
      offers: S.offers.slice(), fed: S.fed, missed: S.missed, patience: S.patience,
    };
  }

  // Etiquetas de reglas (K1–K4) para cobertura y agentes con el error típico.
  function tagsFor(S, a) {
    if (S.mode !== 'serve' || !S.queue[0]) return [];
    const want = S.queue[0].want;
    const got = plateTotal(S);
    const dens = new Set(S.plate.map((p) => p.d));
    if (a.type === 'cut') return ['K1:follow'];
    if (a.type === 'split') return ['K2:follow'];
    if (a.type === 'undo') return F.cmp(got, want) > 0 ? ['K4:follow'] : [];
    if (a.type === 'take' || a.type === 'whole') {
      const d = a.type === 'whole' ? 1 : S.open[a.i].d;
      const next = add(got, [1, d]);
      const mixed = dens.size > 0 && !dens.has(d);
      const over = cmp(next, want) > 0;
      const tags = ['K1:follow'];
      if (mixed) tags.push(over ? 'K3:violate' : 'K3:follow');
      else tags.push(over ? 'K4:violate' : 'K4:follow');
      return tags;
    }
    if (a.type === 'serve') {
      const ok = cmp(got, want) === 0;
      const tags = [ok ? 'K4:follow' : 'K4:violate'];
      if (dens.size > 1) tags.push(ok ? 'K3:follow' : 'K3:violate');
      if (ok && S.plate.length && !(dens.size === 1 && dens.has(want[1]))) tags.push('K2:follow');
      return tags;
    }
    return [];
  }

  // Envoltura para el núcleo: el generador de ofertas usa el mismo flujo aleatorio del núcleo.
  function withRand(fn) {
    return (S, a, tools) => {
      Object.defineProperty(S, '_draftRand', { value: tools.rand, enumerable: false, configurable: true });
      fn(S, a, tools);
    };
  }

  window.GAME_RULES = {
    config, F, plateTotal, actions, apply: withRand(apply), status, phase, observe,
    init(seed, tools) { return start(seed, config.browserTier, tools.rand); },
    progress(S) {
      // Monstruos alimentados + lo cerca que está el plato (sin pasarse) − mordiscos.
      let close = 0;
      if (S.mode === 'serve' && S.queue[0]) {
        const got = plateTotal(S), want = S.queue[0].want;
        if (cmp(got, want) <= 0) {
          close = (got[0] * want[1]) / (got[1] * want[0]);
          // ¿Lo que falta sale justo de una pizza abierta? (porciones de 1/d enteras)
          const rest = sub(want, got);
          if (rest[0] === 0 || S.open.some((p) => (rest[0] * p.d) % rest[1] === 0 && rest[0] * p.d / rest[1] <= p.left)) close += 0.3;
        }
      }
      const v = (S.fed + 0.6 * close + 0.25 * S.hearts - 0.5 * S.missed) / (S.total + 2);
      return Math.max(0, Math.min(1, v));
    },
    tags(S, a) { return tagsFor(S, a); },
    env: {
      observe,
      reward: (S) => S.reward,
      task({ difficulty }) { return { tier: tiers[difficulty] ?? 1 }; },
      setup(S, task) {
        let word = (S.seed ^ 0x9e3779b9) >>> 0;
        const random = () => { word = (Math.imul(word, 1664525) + 1013904223) >>> 0; return word / 4294967296; };
        const fresh = start(S.seed, task.spec.tier, random);
        for (const k of Object.keys(S)) if (!['_rng', 'seed', 'turn', 'log'].includes(k)) delete S[k];
        Object.assign(S, fresh);
      },
      verify(S) {
        const outcome = status(S);
        return { success: outcome === 'won', outcome, score: S.fed,
          metrics: { fed: S.fed, missed: S.missed, hearts: S.hearts, waves: S.wave + 1 } };
      },
      counterfactual(S) { return [{ ...clone(S), _rng: (S._rng ^ 311) >>> 0 }]; },
    },
  };
})();
