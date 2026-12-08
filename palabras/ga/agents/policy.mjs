// Política informada: resuelve cada reto con lo que ve quien juega (la pregunta, sus datos, la mano y las opciones)
// y con lo que sabe de morfología (agents/lexicon.mjs). No mira la respuesta guardada en el estado.
import { BANK as B } from './lexicon.mjs';

const bare = (p) => p.replace(/^-|-$/g, '');
const SEG = new Map();
for (const [w, ps] of [...B.DERP, ...B.DERS, ...B.COMP, ...B.PARA]) SEG.set(w, ps);
for (const [, lex] of B.FLEXV) for (const g of ['-a', '-o']) SEG.set(lex + bare(g) + 's', [lex, g, '-s']);
for (const lex of B.FLEXC) SEG.set(lex + 'es', [lex, '-es']);
const KIND = new Map();
for (const w of B.SIMPLE) KIND.set(w, 'simple');
for (const [w] of [...B.DERP, ...B.DERS, ...B.TRAP]) KIND.set(w, 'derivada');
for (const [w] of B.COMP) KIND.set(w, 'compuesta');
for (const [w] of B.PARA) KIND.set(w, 'parasintetica');

function target(c, qv) {
  switch (c.q) {
    case 'qFlex': { const lex = B.FLEXV.find(([b]) => b === qv.base)[1]; return [lex, ...B.FORMS[qv.form]]; }
    case 'qPlural': return [qv.base, '-es'];
    case 'qDef': return SEG.get(qv.g);
    case 'qApreB': return B.APRE.find((x) => x[3] === qv.base && x[2] === qv.type)[1];
    case 'qSigla': return B.SIGLA.find((x) => x[1] === qv.from)[2];
    case 'qAcro': return B.ACRO.find((x) => x[1] === qv.from)[2];
    default: return null;
  }
}
function choose(c, qv) {
  const opts = c.groups[0];
  switch (c.q) {
    case 'qLexema': return B.LEXQ.find((x) => x[0] === qv.w)[1];
    case 'qMorf': return B.MORFQ.find((x) => x[0] === qv.w && x[1].some(([p]) => p === qv.piece))[1].find(([p]) => p === qv.piece)[1];
    case 'qTipo': return KIND.get(qv.w);
    case 'qPref': return B.DERP.find((x) => x[0] === qv.w)[2];
    case 'qSuf': return B.DERS.find((x) => x[0] === qv.w)[2];
    case 'qCual': return opts.find((o) => KIND.get(o) === 'parasintetica');
    case 'qPorque': return 'ambos';
    case 'qIntruso': { const fam = B.FAM.find((x) => x[0] === qv.base)[1]; return opts.find((o) => !fam.includes(o)); }
    case 'qPariente': { const fam = B.FAM.find((x) => x[0] === qv.base)[1]; return opts.find((o) => fam.includes(o)); }
    case 'qApre': return B.APRE.find((x) => x[0] === qv.w)[2];
    case 'qAbrev': return B.ABREV.find((x) => x[0] === qv.w)[1];
    default: return opts[0];
  }
}
function cutsOf(word) {
  const ps = SEG.get(word); const out = []; let at = 0;
  ps.slice(0, -1).forEach((p) => { at += bare(p).length; out.push(at); });
  return out;
}

const PRIZE = (o) => (o === 'escudo' ? 0 : o === 'corazon' ? 1 : o.startsWith('oro:') ? 2 : 3);
export function chooseAction({ observation: o, legal }) {
  const ids = legal.map((a) => (typeof a === 'string' ? a : a.id));
  if (o.mode === 'map') {
    const pref = o.hearts <= 2 ? ['fuente', 'cofre', 'combate', 'elite', 'jefe'] : ['cofre', 'combate', 'elite', 'fuente', 'jefe'];
    const i = o.doors.map((k) => pref.indexOf(k)).reduce((b, v, j, a) => (v < a[b] ? j : b), 0);
    return 'door-' + i;
  }
  if (o.mode === 'draft') {
    const best = [...o.offers].sort((a, b) => PRIZE(a) - PRIZE(b))[0];
    return 'pick-' + o.offers.indexOf(best);
  }
  const c = o.challenge, qv = c.qv ? JSON.parse(c.qv) : {};
  if (c.k === 'build') {
    const want = target(c, qv);
    const okSoFar = c.placed.every((p, i) => p === want[i]);
    if (!okSoFar) return 'del';
    if (c.placed.length === want.length) return 'check';
    const i = c.hand.indexOf(want[c.placed.length]);
    return ids.includes('card-' + i) ? 'card-' + i : 'check';
  }
  if (c.k === 'cut') {
    const want = cutsOf(c.word);
    const wrong = c.cuts.find((x) => !want.includes(x));
    if (wrong != null) return 'gap-' + wrong;
    const missing = want.find((x) => !c.cuts.includes(x));
    if (missing != null) return 'gap-' + missing;
    return 'check';
  }
  const ans = choose(c, qv);
  if (c.sel[0] === ans) return 'check';
  const id = `opt-0-${c.groups[0].indexOf(ans)}`;
  return ids.includes(id) ? id : ids.includes('check') ? 'check' : ids[0];
}
