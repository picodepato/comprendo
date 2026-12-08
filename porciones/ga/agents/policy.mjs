// Política informada: busca una combinación exacta de porciones para lo que falta en el plato.
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
const norm = ([n, d]) => { const g = gcd(n, d); return [n / g, d / g]; };
const add = (x, y) => norm([x[0] * y[1] + y[0] * x[1], x[1] * y[1]]);
const sub = (x, y) => norm([x[0] * y[1] - y[0] * x[1], x[1] * y[1]]);
const cmp = (x, y) => Math.sign(x[0] * y[1] - y[0] * x[1]);
const key = ([n, d]) => n + '/' + d;

// pieces: [{d, max, act}] → lista de acciones que suma exactamente target, o null.
export function solve(target, pieces) {
  if (cmp(target, [0, 1]) === 0) return [];
  let reach = new Map([[key([0, 1]), { v: [0, 1], path: [] }]]);
  for (const p of pieces) {
    const next = new Map(reach);
    for (const { v, path } of reach.values()) {
      let s = v;
      for (let c = 1; c <= p.max; c++) {
        s = add(s, [1, p.d]);
        if (cmp(s, target) > 0) break;
        const k = key(s);
        if (!next.has(k) || next.get(k).path.length > path.length + c) {
          next.set(k, { v: s, path: [...path, ...Array(c).fill(p.act)] });
        }
      }
    }
    reach = next;
    const hit = reach.get(key(target));
    if (hit) return hit.path;
  }
  return reach.get(key(target))?.path ?? null;
}

export function plan(o) {
  const got = o.plate.reduce((t, d) => add(t, [1, d]), [0, 1]);
  const rest = sub(o.want, got);
  if (cmp(rest, [0, 1]) === 0) return ['serve'];
  if (cmp(rest, [0, 1]) < 0) return ['undo'];
  const opened = o.open.map(([d, left], i) => ({ d, max: left, act: 'take-' + i }));
  const whole = o.whole ? [{ d: 1, max: o.whole, act: 'whole' }] : [];
  let best = solve(rest, [...opened, ...whole]);
  if (best) return best;
  if (o.whole && o.open.length < o.maxOpen) {
    let pick = null;
    for (const d of [...o.cutters].sort((a, b) => a - b)) {
      const fresh = { d, max: d, act: 'take-' + o.open.length };
      const p = solve(rest, [...opened, fresh, ...(o.whole > 1 ? [{ d: 1, max: o.whole - 1, act: 'whole' }] : [])]);
      if (p && (!pick || p.length < pick.length)) pick = ['cut-' + d, ...p];
    }
    if (pick) return pick;
  }
  if (o.knife) {
    const i = o.open.findIndex(([d, left]) => left > 0 && d * 2 <= 24);
    if (i >= 0) return ['split-' + i];
  }
  return o.plate.length ? ['undo'] : ['serve'];
}

const PREF = ['cut6', 'cut12', 'cut3', 'cut8', 'knife', 'table', 'oven', 'door', 'cut5', 'scale'];
export function chooseAction({ observation: o, legal }) {
  const ids = legal.map((a) => a.id);
  if (o.mode === 'draft') {
    const best = [...o.offers].sort((a, b) => PREF.indexOf(a) - PREF.indexOf(b))[0];
    return 'pick-' + o.offers.indexOf(best);
  }
  const first = plan(o)[0];
  return ids.includes(first) ? first : ids.includes('serve') ? 'serve' : ids[0];
}
