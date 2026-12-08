// «Mercado de palabras»: análisis morfológico de 1.º a 4.º de ESO en un puesto del mercado en 3D low-poly. Solo en español.
// Cada cliente trae una palabra dentro de una frase; se rellena su ficha como en el cuaderno (categoría y rasgos) y se entrega.
// Después de cada ficha sale la corrección explicada; no se sigue hasta pulsar el botón. 3 días de 5 clientes; entre días se mejora el puesto.
// Parámetros: ?curso=1..4, ?seed=N, ?salir=<ruta>. Avisa con postMessage {tipo: "mercado:fin", juego, curso, monedas, perfectas, palabras}.
import { createScene } from './escena.js';
const M = window.MERCANCIA, $ = (s) => document.querySelector(s);
const q = new URLSearchParams(location.search);
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
let world = null;
try { world = createScene($('#scene')); } catch (e) { console.warn('Sin 3D:', e.message); }

const NAMES = ['Doña Rosa', 'Don Pepe', 'Lucía', 'Hugo', 'Martina', 'Omar', 'Carmen', 'Leo', 'Aitana', 'Bruno', 'Nerea', 'Iker', 'Valeria', 'Samuel', 'Paula', 'Yusuf', 'Irene', 'Mateo'];
const GREET = ['¡Buenos días! Me llevo', '¡Hola! Quería', 'Póngame', '¿Me prepara la ficha de', 'Vengo a por'];
const UPG = [
  { id: 'lupa', name: '🔍 Dos lupas más', desc: 'Cada lupa te rellena un rasgo (ese rasgo no se cobra).', cost: 8, again: true },
  { id: 'toldo', name: '⛱️ Toldo nuevo', desc: 'Un toldo azul y amarillo: los clientes esperan un poco más.', cost: 10 },
  { id: 'farolillos', name: '🏮 Farolillos', desc: 'Luces de colores: +1 moneda de propina por ficha perfecta.', cost: 12 },
  { id: 'plantas', name: '🪴 Macetas', desc: 'Plantas en el mostrador: el puesto luce más.', cost: 6 },
  { id: 'cartel', name: '🪧 Cartel «Palabras frescas»', desc: 'Un cartel encima del puesto: +1 moneda por ficha perfecta.', cost: 15 },
];
const PATIENCE = 90;

let S = null, entry = null, v = {}, hinted = new Set(), tStart = 0, timer = 0, client = '';
const L = () => M.LEVELS[S.level];

function say(html) { const b = $('#bubble'); b.innerHTML = html; b.hidden = !html; }
function stats() {
  if (!S) { $('#stats').innerHTML = ''; return; }
  const day = Math.floor(S.at / M.PER_DAY) + 1, cl = (S.at % M.PER_DAY) + 1;
  $('#stats').innerHTML = `<span class="stat">${esc(L().name)}</span><span class="stat">Día ${Math.min(day, M.DAYS)}/${M.DAYS}</span><span class="stat">Cliente ${cl}/${M.PER_DAY}</span><span class="stat">🪙 ${S.coins}</span><span class="stat">🔍 ${S.hints}</span>`;
}

/* ---------- un cliente ---------- */
function nextClient() {
  entry = L().words[S.order[S.at]]; v = {}; hinted = new Set();
  client = NAMES[(S.seed + S.at * 7) % NAMES.length];
  const greet = GREET[(S.seed + S.at) % GREET.length];
  world?.customerIn(client + S.at); world?.showCrate(entry.w);
  say(`<b>${esc(client)}:</b> ${esc(greet)} «${esc(entry.w)}». ¿Me hace la ficha?`);
  $('#order-who').textContent = `Pedido de ${client}`;
  const i = entry.s.indexOf(entry.w);
  $('#order-s').innerHTML = `${esc(entry.s.slice(0, i))}<mark>${esc(entry.w)}</mark>${esc(entry.s.slice(i + entry.w.length))}`;
  $('#order-w').textContent = `«${entry.w}»`;
  $('#ficha').hidden = false; tStart = performance.now();
  renderFicha(); stats();
}
function patienceMax() { return PATIENCE + (S.bought.includes('toldo') ? 30 : 0); }
function tick() {
  if (!S || !entry || !$('#review').hidden || !$('#day').hidden) return;
  const left = Math.max(0, patienceMax() - (performance.now() - tStart) / 1000), p = $('#patience');
  p.hidden = false; p.querySelector('i').style.width = (left / patienceMax() * 100) + '%'; p.classList.toggle('low', left < 20);
  p.title = left > 0 ? `Propina si entregas la ficha perfecta en ${Math.ceil(left)} s` : 'Sin propina, pero el cliente espera';
}

function renderFicha() {
  const box = $('#fields'); box.replaceChildren();
  // categoría = la estantería donde irá la palabra
  const fc = el('div', 'field' + (hinted.has('c') ? ' hinted' : ''));
  fc.append(el('p', null, 'Categoría (¿en qué estantería va?)'));
  const cc = el('div', 'chips');
  for (const c of L().cats) {
    const b = el('button', 'chip cat', M.CATS[c]); b.type = 'button'; b.dataset.k = 'c'; b.dataset.v = c;
    b.style.borderLeftColor = world?.colors[c] || '#555';
    b.setAttribute('aria-pressed', String(v.c === c));
    b.addEventListener('click', () => { if (v.c === c) return; v = { c }; hinted.clear(); renderFicha(); }); cc.append(b);
  }
  fc.append(cc); box.append(fc);
  for (const f of M.fieldsFor(S.level, entry, v)) {
    const d = el('div', 'field' + (hinted.has(f.k) ? ' hinted' : '')); d.append(el('p', null, f.label));
    const ch = el('div', 'chips');
    for (const o of f.opts) {
      const b = el('button', 'chip', o); b.type = 'button'; b.dataset.k = f.k; b.dataset.v = o;
      b.setAttribute('aria-pressed', String(v[f.k] === o));
      b.addEventListener('click', () => {
        v[f.k] = v[f.k] === o ? undefined : o;
        if (f.k === 'modo') delete v.tiempo;
        // limpiar lo que ya no se pide
        const keep = new Set(['c', ...M.fieldsFor(S.level, entry, v).map((x) => x.k)]); for (const k of Object.keys(v)) if (!keep.has(k)) delete v[k];
        renderFicha();
      });
      ch.append(b);
    }
    d.append(ch); box.append(d);
  }
  const need = M.fieldsFor(S.level, entry, v), done = v.c && need.every((f) => v[f.k]);
  $('#b-entregar').disabled = !done;
  $('#b-entregar').title = done ? '' : 'Rellena la categoría y todos los rasgos';
  $('#b-lupa').textContent = `🔍 Lupa (${S.hints})`; $('#b-lupa').disabled = S.hints <= 0 || !!done;
}
/* lupa: rellena bien el primer rasgo que falte o esté mal (empezando por la categoría) */
function lupa() {
  if (S.hints <= 0) return;
  const a = M.answer(S.level, entry);
  if (v.c !== a.c) { v = { c: a.c }; hinted.add('c'); }
  else { const f = M.fieldsFor(S.level, entry, v).find((x) => v[x.k] !== a[x.k]); if (!f) return; v[f.k] = a[f.k]; hinted.add(f.k); if (f.k === 'modo') delete v.tiempo; }
  S.hints--; say(`<b>Lupa:</b> ${esc(M.TIP[[...hinted].pop()] || '')}`); renderFicha(); stats();
}

function entregar() {
  const g = M.grade(S.level, entry, v), secs = (performance.now() - tStart) / 1000;
  const paidRows = g.rows.filter((r) => r.ok && !hinted.has(r.k)).length;
  let coins = paidRows, tip = 0;
  if (g.perfect) { coins += 2; if (secs <= patienceMax()) tip = 2 + (S.bought.includes('farolillos') ? 1 : 0) + (S.bought.includes('cartel') ? 1 : 0); }
  S.coins += coins + tip;
  S.results.push({ w: entry.w, perfect: g.perfect, rows: g.rows.map((r) => [r.k, r.ok]), coins: coins + tip });
  world?.crateTo(g.rows[0].ok ? entry.c : null); world?.popCoins(coins + tip); world?.customerOut();
  $('#patience').hidden = true;
  showReview(g, coins, tip);
}
function showReview(g, coins, tip) {
  $('#rv-title').textContent = g.perfect ? '¡Ficha perfecta!' : g.rows[0].ok ? 'Ficha con fallos' : 'Estantería equivocada';
  $('#rv-sub').textContent = `«${entry.w}» en «${entry.s}» · ${g.right} de ${g.total} bien · +${coins} 🪙${tip ? ` y ${tip} de propina` : ''}`;
  const tb = $('#rv-rows'); tb.replaceChildren();
  for (const r of g.rows) {
    const tr = el('tr', r.ok ? 'ok' : 'ko');
    tr.append(el('td', null, M.labelOf(r.k) + (hinted.has(r.k) ? ' (lupa)' : '')), el('td', null, r.got ? M.valueText(r.k, r.got) : '—'), el('td', null, (r.ok ? '✔ ' : '') + M.valueText(r.k, r.want)));
    tb.append(tr);
  }
  const notes = $('#rv-notes'); notes.replaceChildren();
  if (entry.i) notes.append(el('p', null, `Infinitivo: «${entry.i}» → ${/ar$/.test(entry.i) ? '1.ª' : /er$/.test(entry.i) ? '2.ª' : '3.ª'} conjugación.`));
  if (entry.n) notes.append(el('p', null, entry.n));
  for (const r of g.rows) if (!r.ok) notes.append(el('p', 'ko', `${M.labelOf(r.k)}: ${M.TIP[r.k === 'valor' ? 'valor' : r.k] || ''}`));
  $('#rv-ok').textContent = (S.at + 1) % M.PER_DAY === 0 ? (S.at + 1 >= S.order.length ? 'Ver el balance →' : 'Cerrar el día →') : 'Siguiente cliente →';
  $('#review').hidden = false; $('#rv-ok').focus({ preventScroll: true }); $('#review .card').scrollTop = 0; stats();
}
function closeReview() {
  $('#review').hidden = true; S.at++;
  if (S.at >= S.order.length) return report();
  if (S.at % M.PER_DAY === 0) return dayEnd();
  setTimeout(nextClient, 250);
}
function dayEnd() {
  const d = S.at / M.PER_DAY, today = S.results.slice(-M.PER_DAY);
  $('#day-title').textContent = `Cierre del día ${d}`;
  $('#day-sum').textContent = `${today.filter((r) => r.perfect).length} de ${M.PER_DAY} fichas perfectas · has ganado ${today.reduce((s, r) => s + r.coins, 0)} 🪙 · en caja: ${S.coins} 🪙.`;
  renderUpgrades(); $('#ficha').hidden = true; say(''); $('#day').hidden = false; stats();
}
function renderUpgrades() {
  const box = $('#upgrades'); box.replaceChildren();
  for (const u of UPG) {
    const have = !u.again && S.bought.includes(u.id);
    const b = el('button', 'upg'); b.type = 'button'; b.dataset.upg = u.id; b.setAttribute('aria-pressed', String(have));
    b.innerHTML = `<b>${esc(u.name)}</b><small>${esc(u.desc)}</small><span>${have ? '✔ Comprado' : `${u.cost} 🪙`}</span>`;
    b.disabled = have || S.coins < u.cost;
    b.addEventListener('click', () => { if (S.coins < u.cost) return; S.coins -= u.cost; if (u.id === 'lupa') S.hints += 2; else S.bought.push(u.id); world?.setUpgrades(S.bought); renderUpgrades(); stats(); });
    box.append(b);
  }
}
function report() {
  $('#ficha').hidden = true; say(''); $('#patience').hidden = true;
  const perfect = S.results.filter((r) => r.perfect).length, n = S.results.length;
  const rank = perfect >= n * 0.85 ? 'Gran mercader' : perfect >= n * 0.6 ? 'Comerciante experto/a' : perfect >= n * 0.3 ? 'Tendero/a' : 'Aprendiz de tendero';
  $('#rp-title').textContent = rank;
  $('#rp-sum').textContent = `${L().name} · ${perfect} de ${n} fichas perfectas · ${S.coins} 🪙 en caja · mejoras: ${S.bought.length}.`;
  const tally = {};
  for (const r of S.results) for (const [k, ok] of r.rows) { const t = tally[k] ||= [0, 0]; t[1]++; if (ok) t[0]++; }
  const ul = $('#rp-rows'); ul.replaceChildren();
  Object.entries(tally).sort((x, y) => x[1][0] / x[1][1] - y[1][0] / y[1][1]).forEach(([k, [ok, t]]) => {
    const li = el('li', ok === t ? '' : ok / t < 0.5 ? 'ko' : 'mid');
    li.innerHTML = `<b>${esc(M.labelOf(k))}</b><span>${ok} de ${t}</span>${ok / t < 0.75 ? `<small>${esc(M.TIP[k] || '')}</small>` : ''}`; ul.append(li);
  });
  $('#report').hidden = false; stats();
  const detail = { juego: 'mercado', curso: S.level + 1, monedas: S.coins, perfectas: perfect, palabras: n };
  window.dispatchEvent(new CustomEvent('mercado:fin', { detail }));
  try { if (parent !== window) parent.postMessage({ tipo: 'mercado:fin', ...detail }, '*'); } catch (e) { /* */ }
}
function start(level) {
  S = M.newSeason(level, Number(q.get('seed')) || (Date.now() % 1e9));
  world?.setCats(L().cats, M.CATS); world?.clearStock(); world?.setUpgrades([]);
  $('#start').hidden = true; $('#report').hidden = true; $('#day').hidden = true;
  nextClient();
}
function showStart() { S = null; $('#ficha').hidden = true; $('#report').hidden = true; $('#start').hidden = false; say(''); stats(); }

/* ---------- arranque ---------- */
M.LEVELS.forEach((lv, i) => {
  const b = el('button', 'curso'); b.type = 'button'; b.dataset.curso = String(i + 1);
  b.innerHTML = `<b>${i + 1}.º ESO · ${esc(lv.market)}</b><span>${esc(lv.blurb)}</span>`;
  b.addEventListener('click', () => start(i)); $('#cursos').append(b);
});
$('#b-lupa').addEventListener('click', lupa);
$('#b-entregar').addEventListener('click', entregar);
$('#rv-ok').addEventListener('click', closeReview);
$('#day-ok').addEventListener('click', () => { $('#day').hidden = true; nextClient(); });
$('#rp-again').addEventListener('click', () => { q.delete('seed'); start(S.level); });
$('#rp-cursos').addEventListener('click', showStart);
addEventListener('keydown', (e) => { if (!$('#review').hidden && (e.key === 'Enter' || e.key === 'Escape')) { e.preventDefault(); closeReview(); } });
{ const to = q.get('salir');
  if (to && /^[#./\w-]+$/.test(to)) { const a = el('a', 'btn', '✕'); a.href = to; a.target = '_top'; a.setAttribute('aria-label', 'Salir'); $('#tools-top').append(a); } }
world?.setCats(M.LEVELS[0].cats, M.CATS);
timer = setInterval(tick, 500);
const curso = Number(q.get('curso'));
if (curso >= 1 && curso <= M.LEVELS.length) start(curso - 1); else showStart();
/* para las pruebas automáticas */
window.__MER__ = { state: () => ({ S, entry, v, review: !$('#review').hidden, day: !$('#day').hidden, report: !$('#report').hidden }),
  solve: () => { v = { ...M.answer(S.level, entry) }; renderFicha(); } };
window.__MER_READY__ = true;
