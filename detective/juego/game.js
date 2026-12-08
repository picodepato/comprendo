/* «Detective de oraciones»: análisis sintáctico de 1.º a 4.º de ESO, en estilo cómic. Solo en español.
   Cada oración es un caso: se rodean los grupos de palabras en el cuaderno, se les pone su etiqueta (como en clase),
   se da un veredicto y se resuelve. Después de cada caso sale la corrección explicada; no se sigue hasta pulsar el botón.
   Parámetros: ?curso=1..4 (empieza directamente), ?seed=N, ?salir=<ruta> (botón ✕ para volver a la web que lo abre).
   Avisa con postMessage {tipo: "detective:fin", juego, curso, estrellas, max, resueltos, casos} al acabar la ronda. */
(() => {
const C = window.CASOS, $ = (s) => document.querySelector(s);
const q = new URLSearchParams(location.search);
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

/* ---------- dibujos (SVG de cómic: tinta negra y colores planos) ---------- */
const DETECTIVE = `<svg viewBox="0 0 160 200" role="img"><g stroke="#151515" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
<path d="M30 200 C34 150 50 128 80 124 C110 128 126 150 130 200 Z" fill="#c7863f"/>
<path d="M80 124 L64 200 M80 124 L96 200" fill="none"/>
<path d="M62 128 L80 158 L98 128" fill="#f4efe1"/><path d="M76 140 L80 170 L84 140 Z" fill="#e63946"/>
<path d="M54 70 C54 40 106 40 106 70 L106 92 C106 116 54 116 54 92 Z" fill="#f7c89b"/>
<path d="M66 82 h8 M88 82 h8" stroke-width="5"/><path d="M72 102 C78 106 86 106 92 101" fill="none"/>
<path d="M78 84 C76 92 77 96 82 96" fill="none" stroke-width="3"/>
<path d="M36 62 C50 58 110 58 126 62 C122 70 40 70 36 62 Z" fill="#3c3c46"/>
<path d="M52 62 C52 30 62 22 80 22 C98 22 108 30 108 62 Z" fill="#3c3c46"/><path d="M53 50 H107" stroke="#e63946" stroke-width="7"/>
<circle cx="132" cy="122" r="20" fill="#bfe8ef"/><path d="M118 136 L100 160" stroke-width="8"/><path d="M124 114 C128 110 134 110 138 114" fill="none" stroke="#fff" stroke-width="3"/>
</g></svg>`;
const BURST = (txt, color) => `<svg viewBox="0 0 220 120"><path d="M110 4 L128 34 L164 10 L160 44 L212 36 L180 62 L216 86 L168 88 L178 116 L136 98 L110 118 L92 96 L48 114 L56 86 L6 82 L42 60 L10 34 L60 42 L58 8 L92 32 Z" fill="${color}" stroke="#151515" stroke-width="5" stroke-linejoin="round"/><text x="110" y="72" text-anchor="middle" font-family="Arial Black, Impact, sans-serif" font-size="30" font-style="italic" fill="#151515">${txt}</text></svg>`;
$('#detective').innerHTML = DETECTIVE; $('#cover-art').innerHTML = DETECTIVE;

/* ---------- estado ---------- */
let run = null, cs = null, user = [], sel = null, pickT = null, pickF = null, verdict = null, selMark = -1, last = null;
const GROUPS = [['Sujeto y predicado', ['NV', 'SUJ', 'PV', 'PN']], ['Complementos del verbo', ['CD', 'CI', 'ATR', 'CPRED', 'CREG', 'CAG']],
  ['Circunstanciales', ['CCL', 'CCT', 'CCM', 'CCCANT', 'CCCOMP', 'CCINS', 'CCCAU', 'CCFIN']],
  ['Proposiciones y nexos', ['PROP', 'NX', 'ANT', 'REL']]];
const SHORT = { NV: 'núcleo (verbo)', SUJ: 'sujeto', PV: 'pred. verbal', PN: 'pred. nominal', CD: 'c. directo', CI: 'c. indirecto', ATR: 'atributo',
  CPRED: 'c. predicativo', CREG: 'c. de régimen', CAG: 'c. agente', CCL: 'lugar', CCT: 'tiempo', CCM: 'modo', CCCANT: 'cantidad', CCCOMP: 'compañía',
  CCINS: 'instrumento', CCCAU: 'causa', CCFIN: 'finalidad', PROP: 'proposición', NX: 'nexo', ANT: 'antecedente', REL: 'relativo',
  PSS_SUJ: 'sust. de sujeto', PSS_CD: 'sust. de CD', PSS_ATR: 'sust. de atributo', PSS_CREG: 'sust. de régimen', PSS_CN: 'sust. de CN', PSS_CADJ: 'sust. de C. adj.',
  PSADJ: 'de relativo (CN)', PSSUST_SUJ: 'sustantivada sujeto', PSSUST_CD: 'sustantivada CD', PSADV_CCL: 'adverbial lugar', PSADV_CCT: 'adverbial tiempo',
  PSADV_CCM: 'adverbial modo', PS_CAU: 'causal', PS_FIN: 'final', PS_CONS: 'consecutiva', PS_CONC: 'concesiva', PS_COND: 'condicional', PS_COMP: 'comparativa',
  CNP_CCT: 'no personal (CCT)' };
const TSHORT = { SN: 'nominal', SAdj: 'adjetival', SAdv: 'adverbial', SPrep: 'preposicional', SV: 'verbal' };
const groupOf = (f) => (GROUPS.find(([, l]) => l.includes(f)) || ['Proposiciones subordinadas'])[0];
const L = () => C.LEVELS[run.level];
const verbOf = () => { const m = cs.marks.find((x) => x.f === 'NV'); return m ? C.text(cs, m).toLowerCase() : 'hace la acción'; };

function say(html) { $('#balloon').innerHTML = html; }
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/* ---------- cuaderno: palabras arriba y, debajo, una raya con su etiqueta por cada grupo (las de fuera, más abajo) ---------- */
function layout(marks) {
  const rows = marks.map(() => 0), order = marks.map((m, i) => i).sort((x, y) => (marks[x].b - marks[x].a) - (marks[y].b - marks[y].a));
  const placed = [];
  for (const i of order) {
    const m = marks[i]; let r = 0;
    for (const j of placed) { const n = marks[j]; if (n.a <= m.b && m.a <= n.b) r = Math.max(r, rows[j] + 1); }
    rows[i] = r; placed.push(i);
  }
  return rows;
}
function drawSheet(box, words, marks, opts = {}) {
  box.replaceChildren();
  box.style.gridTemplateColumns = `repeat(${words.length}, max-content)`;
  words.forEach((w, i) => {
    const inSel = sel && !opts.static && i >= sel.a && i <= sel.b;
    const b = el(opts.static ? 'span' : 'button', 'word' + (inSel ? ' sel' : ''), w);
    b.style.gridColumn = String(i + 1); b.style.gridRow = '1';
    if (!opts.static) { b.type = 'button'; b.dataset.word = i; b.setAttribute('aria-pressed', String(!!inSel)); b.addEventListener('pointerdown', (e) => dragStart(e, i)); b.addEventListener('click', (e) => { if (e.detail === 0) tapWord(i); }); }
    box.append(b);
  });
  const rows = layout(marks);
  marks.forEach((m, i) => {
    const k = opts.static ? 'mark' : 'mark' + (i === selMark ? ' picked' : '') + (m.pista ? ' clue' : '');
    const node = el(opts.static ? 'span' : 'button', k + (opts.cls ? ' ' + opts.cls(m) : ''));
    node.style.gridColumn = `${m.a + 1} / ${m.b + 2}`; node.style.gridRow = String(2 + rows[i]);
    node.append(el('span', 'bar'), el('span', 'lab', C.label(m)));
    if (!opts.static) { node.type = 'button'; node.dataset.mark = i; node.setAttribute('aria-label', `${C.label(m)}: ${C.text(cs, m)}`); node.addEventListener('click', () => { selMark = selMark === i ? -1 : i; sel = null; render(); }); }
    box.append(node);
  });
}

/* ---------- acciones ---------- */
/* marcar como con un rotulador: tocar palabras una a una (la marca crece o se encoge por los extremos) o arrastrar el dedo por encima */
function tapWord(i) {
  selMark = -1;
  if (!sel) sel = { a: i, b: i };
  else if (i < sel.a || i > sel.b) sel = { a: Math.min(sel.a, i), b: Math.max(sel.b, i) };
  else if (sel.a === sel.b) sel = null;
  else if (i === sel.a) sel = { a: i + 1, b: sel.b };
  else if (i === sel.b) sel = { a: sel.a, b: i - 1 };
  else sel = { a: sel.a, b: i };
  told();
}
function told() {
  if (!sel) say('Selección vacía. Toca o arrastra sobre las palabras del grupo.');
  else say(`Marcado: <b>«${esc(cs.words.slice(sel.a, sel.b + 1).join(' '))}»</b>. Toca más palabras para alargarlo (o una de los extremos para quitarla) y elige su ${L().tipos.length ? 'tipo y su ' : ''}etiqueta.`);
  render();
}
let drag = null;
function dragStart(e, i) {
  if (e.button > 0) return;
  drag = { i, moved: false, base: sel ? { ...sel } : null };
  try { e.target.releasePointerCapture?.(e.pointerId); } catch (er) { /* */ }
}
addEventListener('pointermove', (e) => {
  if (!drag) return;
  const w = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('#sheet .word');
  if (!w) return;
  const j = Number(w.dataset.word);
  if (j === drag.i && !drag.moved) return;
  drag.moved = true; selMark = -1;
  const next = { a: Math.min(drag.i, j), b: Math.max(drag.i, j) };
  if (!sel || sel.a !== next.a || sel.b !== next.b) { sel = next; told(); }
});
addEventListener('pointerup', (e) => {
  if (!drag) return;
  const d = drag; drag = null;
  if (!d.moved) { sel = d.base; tapWord(d.i); }
  e.preventDefault();
});
addEventListener('pointercancel', () => { drag = null; });
function anotar() {
  if (!sel || !pickF || (C.needsTipo(run.level, pickF) && !pickT)) return;
  const m = { a: sel.a, b: sel.b, f: pickF, t: C.needsTipo(run.level, pickF) ? pickT : null };
  if (user.some((u) => C.same(u, m))) { say('Esa marca ya está en tu cuaderno.'); return; }
  user.push(m);
  say(`Anotado: <b>${esc(C.label(m))}</b> «${esc(C.text(cs, m))}». ${user.length < 3 ? 'Sigue con otro grupo.' : 'Cuando lo tengas todo, da tu veredicto.'}`);
  sel = null; pickF = null; pickT = null; render();
}
function borrar() { if (selMark < 0) return; const m = user.splice(selMark, 1)[0]; selMark = -1; say(`Borrada la marca ${esc(C.label(m))}.`); render(); }
function pista() {
  if (run.pistas <= 0) return;
  const m = C.nextClue(cs, user); if (!m) { say('Ya tienes todas las marcas: ¡da tu veredicto!'); return; }
  run.pistas--; user.push({ ...m, pista: true });
  const ask = (C.ASK[m.f] || '¿Qué función tiene este grupo?').replace('{v}', verbOf());
  say(`<span class="ask">—${esc(ask)}</span> <span class="ans">—«${esc(C.text(cs, m))}»: ${esc(C.label(m))}, ${esc(C.F[m.f][1].toLowerCase())}${m.t ? ' (' + esc(C.TIPOS[m.t].toLowerCase()) + ')' : ''}.</span> <small>${esc(C.WHY[m.f])}</small>`);
  render();
}
function resolver() {
  if (!verdict || !user.length) return;
  const g = C.grade(cs, user, verdict);
  run.results.push({ idx: cs.idx, stars: g.stars, solved: g.solved, rows: g.rows.map((r) => [r.m.f, r.ok]), extras: g.extras.map((u) => u.f) });
  last = g; showReview(g);
}
function startCase() {
  cs = C.caseOf(run.level, run.order[run.at]); user = []; sel = null; pickT = null; pickF = null; verdict = null; selMark = -1;
  $('#case-title').textContent = `Caso ${run.at + 1} de ${run.order.length} · ${L().zone}`;
  say(run.at === 0
    ? `¡Bienvenido/a a ${esc(L().zone)}! Marca un grupo como con un rotulador: <b>toca sus palabras</b> una a una o <b>arrastra el dedo</b> por encima. Luego elige su etiqueta y pulsa <b>Anotar</b>.`
    : `Nuevo caso. Empieza por el verbo: ¿cuál es el verbo conjugado?`);
  render();
}
function startRun(level) {
  run = C.newRun(level, Number(q.get('seed')) || (Date.now() % 1e9)); run.at = 0;
  $('#start').hidden = true; $('#report').hidden = true; $('#desk').hidden = false; $('#b-casos').hidden = false;
  startCase();
}

/* ---------- pantalla ---------- */
function chip(box, text, on, pressed, cls) { const b = el('button', 'chip' + (cls ? ' ' + cls : ''), null); b.type = 'button'; b.innerHTML = text; b.setAttribute('aria-pressed', String(!!pressed)); b.addEventListener('click', on); box.append(b); return b; }
function render() {
  const lv = L(), stars = run.results.reduce((s, r) => s + r.stars, 0);
  $('#stats').innerHTML = `<span class="stat">${esc(lv.name)}</span><span class="stat">Caso ${run.at + 1}/${run.order.length}</span><span class="stat">★ ${stars}</span><span class="stat">🔎 ${run.pistas}</span>`;
  drawSheet($('#sheet'), cs.words, user);
  // tipos (solo 1.º)
  const tb = $('#tipos'); tb.replaceChildren();
  $('#tipos-box').hidden = !lv.tipos.length; tb.className = 'chips grid';
  $('#func-h').textContent = lv.tipos.length ? '2 · Función' : 'Etiqueta';
  for (const t of lv.tipos) chip(tb, `<b>${t}</b><small>${TSHORT[t]}</small>`, () => { pickT = pickT === t ? null : t; render(); }, pickT === t).title = C.TIPOS[t];
  const fb = $('#funcs'); fb.replaceChildren();
  let cur = null, box = null;
  for (const f of lv.funcs) {
    const g = groupOf(f);
    if (g !== cur) { cur = g; fb.append(el('p', 'group', g)); box = el('div', 'chips grid'); fb.append(box); }
    chip(box, `<b>${esc(C.F[f][0])}</b><small>${esc(SHORT[f] || C.F[f][1])}</small>`, () => { pickF = pickF === f ? null : f; render(); }, pickF === f).title = C.F[f][1];
  }
  const ready = sel && pickF && (!C.needsTipo(run.level, pickF) || pickT);
  $('#b-anotar').disabled = !ready;
  $('#b-anotar').textContent = ready ? `✎ Anotar ${C.label({ f: pickF, t: C.needsTipo(run.level, pickF) ? pickT : null })}` : '✎ Anotar';
  $('#b-del').disabled = selMark < 0; $('#b-clear-sel').disabled = !sel;
  $('#b-pista').textContent = `🔎 Interrogar (${run.pistas})`; $('#b-pista').disabled = run.pistas <= 0;
  $('#ver-q').textContent = 'Veredicto: ' + cs.ver.q;
  const vb = $('#verdict'); vb.replaceChildren();
  for (const o of cs.ver.opts) chip(vb, esc(o), () => { verdict = verdict === o ? null : o; render(); }, verdict === o, 'v');
  $('#b-resolver').disabled = !verdict || !user.length;
  $('#b-resolver').title = !user.length ? 'Primero anota al menos un grupo' : !verdict ? 'Elige tu veredicto' : '';
}

function showReview(g) {
  const lv = L();
  $('#rv-burst').innerHTML = g.stars === 3 ? BURST('¡ZAS!', '#ffd23f') : g.solved ? BURST('¡BIEN!', '#8fd6e0') : BURST('¡UPS!', '#ff8a8a');
  $('#rv-title').textContent = g.solved ? (g.stars === 3 ? '¡Caso resuelto a la perfección!' : '¡Caso resuelto!') : 'Caso sin resolver… ¡aún!';
  $('#rv-stars').textContent = '★'.repeat(g.stars) + '☆'.repeat(3 - g.stars) + `  ·  ${g.right} de ${g.total} aciertos${g.extras.length ? ` · ${g.extras.length} de más` : ''}`;
  drawSheet($('#rv-sheet'), cs.words, cs.marks, { static: true, cls: (m) => g.rows.find((r) => r.m === m)?.ok ? 'good' : 'miss' });
  const ul = $('#rv-rows'); ul.replaceChildren();
  for (const r of g.rows) {
    const li = el('li', r.ok ? 'ok' : 'ko'), m = r.m;
    let head = `<b>${r.ok ? '✔' : '✘'} «${esc(C.text(cs, m))}»</b> → ${esc(C.label(m))} (${esc(C.F[m.f][1].toLowerCase())}${m.t ? ', ' + esc(C.TIPOS[m.t].toLowerCase()) : ''})`;
    if (r.ok && r.pista) head += ' <small>(con pista)</small>';
    let note = '';
    if (!r.ok && r.spanOnly) note = `<p class="note">Rodeaste bien el grupo, pero le pusiste <b>${esc(C.label(r.spanOnly))}</b>.</p>`;
    else if (!r.ok && r.funcOnly) note = `<p class="note">Pusiste ${esc(C.F[m.f][0])} a «${esc(C.text(cs, r.funcOnly))}», pero el grupo completo es «${esc(C.text(cs, m))}».</p>`;
    else if (!r.ok) note = '<p class="note">Te faltó esta marca.</p>';
    li.innerHTML = head + note + `<p class="why">${esc(C.WHY[m.f])}</p>`;
    ul.append(li);
  }
  for (const u of g.extras) {
    if (g.rows.some((r) => r.spanOnly === u || r.funcOnly === u)) continue;
    const li = el('li', 'ko'); li.innerHTML = `<b>✘ Sobra: «${esc(C.text(cs, u))}» como ${esc(C.label(u))}</b><p class="note">Ese grupo no tiene esa función en esta oración.</p>`; ul.append(li);
  }
  const lv2 = el('li', g.verOk ? 'ok ver' : 'ko ver');
  lv2.innerHTML = `<b>${g.verOk ? '✔' : '✘'} Veredicto: ${esc(cs.ver.a)}</b>${g.verOk ? '' : ` <span class="note">(dijiste: ${esc(verdict)})</span>`}<p class="why">${esc(cs.ver.why || '')}</p>`;
  ul.append(lv2);
  $('#rv-ok').textContent = run.at + 1 < run.order.length ? 'Siguiente caso →' : 'Ver el informe final →';
  $('#review').hidden = false; $('#rv-ok').focus({ preventScroll: true }); $('#review .sheet-card').scrollTop = 0;
  void lv;
}
function closeReview() {
  $('#review').hidden = true;
  run.at++;
  if (run.at < run.order.length) startCase(); else report();
}
function report() {
  $('#desk').hidden = true; $('#report').hidden = false;
  const stars = run.results.reduce((s, r) => s + r.stars, 0), max = run.order.length * 3, solved = run.results.filter((r) => r.solved).length;
  const rank = stars >= max * 0.9 ? 'Comisario/a' : stars >= max * 0.65 ? 'Inspector/a' : stars >= max * 0.35 ? 'Agente' : 'Becario/a';
  $('#rp-title').textContent = `Rango: ${rank}`;
  $('#rp-sum').textContent = `${L().name} · ${solved} de ${run.order.length} casos resueltos · ${stars} de ${max} estrellas.`;
  const rc = $('#rp-cases'); rc.replaceChildren();
  run.results.forEach((r, i) => { const d = el('div', 'rp-case' + (r.solved ? '' : ' ko')); d.innerHTML = `<b>Caso ${i + 1}</b><span>${'★'.repeat(r.stars)}${'☆'.repeat(3 - r.stars)}</span><small>${esc(C.caseOf(run.level, r.idx).words.join(' '))}</small>`; rc.append(d); });
  const tally = {};
  for (const r of run.results) for (const [f, ok] of r.rows) { const t = tally[f] ||= [0, 0]; t[1]++; if (ok) t[0]++; }
  const ul = $('#rp-funcs'); ul.replaceChildren();
  Object.entries(tally).sort((x, y) => x[1][0] / x[1][1] - y[1][0] / y[1][1]).forEach(([f, [ok, n]]) => {
    const li = el('li', ok === n ? 'ok' : ok / n < 0.5 ? 'ko' : 'mid');
    li.innerHTML = `<b>${esc(C.F[f][1])}</b> <span>${ok} de ${n}</span>${ok / n < 0.75 ? `<small>${esc(C.WHY[f])}</small>` : ''}`; ul.append(li);
  });
  const detail = { juego: 'detective', curso: run.level + 1, estrellas: stars, max, resueltos: solved, casos: run.order.length };
  window.dispatchEvent(new CustomEvent('detective:fin', { detail }));
  try { if (parent !== window) parent.postMessage({ tipo: 'detective:fin', ...detail }, '*'); } catch (e) { /* */ }
}
function showStart() {
  $('#desk').hidden = true; $('#report').hidden = true; $('#review').hidden = true; $('#start').hidden = false; $('#b-casos').hidden = true;
  $('#stats').innerHTML = '';
}

/* ---------- arranque ---------- */
const cb = $('#cursos');
C.LEVELS.forEach((lv, i) => {
  const b = el('button', 'curso'); b.type = 'button'; b.dataset.curso = String(i + 1);
  b.innerHTML = `<span class="num">${i + 1}.º</span><span class="t"><b>${esc(lv.zone)}</b><span>${esc(lv.blurb)}</span></span>`;
  b.addEventListener('click', () => startRun(i)); cb.append(b);
});
$('#b-anotar').addEventListener('click', anotar);
$('#b-del').addEventListener('click', borrar);
$('#b-clear-sel').addEventListener('click', () => { sel = null; render(); });
$('#b-pista').addEventListener('click', pista);
$('#b-resolver').addEventListener('click', resolver);
$('#rv-ok').addEventListener('click', closeReview);
$('#rp-again').addEventListener('click', () => { q.delete('seed'); startRun(run.level); });
$('#rp-cursos').addEventListener('click', showStart);
$('#b-casos').addEventListener('click', showStart);
addEventListener('keydown', (e) => {
  if (!$('#review').hidden && (e.key === 'Enter' || e.key === 'Escape')) { e.preventDefault(); closeReview(); }
});
{ const to = q.get('salir');
  if (to && /^[#./\w-]+$/.test(to)) { const a = el('a', 'btn ghost salir', '✕'); a.href = to; a.target = '_top'; a.setAttribute('aria-label', 'Salir'); $('#tools-top').append(a); } }
const curso = Number(q.get('curso'));
if (curso >= 1 && curso <= C.LEVELS.length) startRun(curso - 1); else showStart();
/* para las pruebas automáticas: estado y una forma de rellenar el caso bien */
window.__DET__ = { state: () => ({ run, cs, user, verdict, review: !$('#review').hidden, last }),
  solve: () => { user = cs.marks.map((m) => ({ ...m })); verdict = cs.ver.a; render(); } };
window.__DET_READY__ = true;
})();
