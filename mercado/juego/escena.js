// «Mercado de palabras»: el puesto del mercado en 3D low-poly (three.js, sombreado plano, sin modelos externos).
// El cliente llega al mostrador, deja una caja con su palabra y, si la ficha está bien, la caja va a la estantería de su categoría.
import * as THREE from 'three';

const COL = { sust: '#e76f51', adj: '#f4a261', det: '#e9c46a', pron: '#2a9d8f', verbo: '#264653', adv: '#8ab17d',
  prep: '#b5838d', conj: '#6d597a', interj: '#ef476f', perif: '#118ab2', loc: '#9c6644' };
const mat = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, flatShading: true, ...o });
const box = (w, h, d, c) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c));
function label(text, bg, fg = '#fff', w = 256, h = 96, size = 44) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  let s = size; g.font = `800 ${s}px system-ui, sans-serif`;
  while (g.measureText(text).width > w - 24 && s > 14) { s -= 2; g.font = `800 ${s}px system-ui, sans-serif`; }
  g.fillText(text, w / 2, h / 2 + 2);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const hash = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#9fd8ef'); scene.fog = new THREE.Fog('#9fd8ef', 16, 34);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  scene.add(new THREE.HemisphereLight('#fff7e0', '#7a8c6a', 1.6));
  const sun = new THREE.DirectionalLight('#ffffff', 1.6); sun.position.set(4, 8, 6); scene.add(sun);

  // plaza: suelo y adoquines sueltos
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), mat('#e2c99a')); ground.rotation.x = -Math.PI / 2; scene.add(ground);
  for (let i = 0; i < 40; i++) { const r = hash('p' + i); const s = new THREE.Mesh(new THREE.CylinderGeometry(0.25 + (r % 5) * 0.05, 0.3, 0.04, 6), mat(i % 2 ? '#cfb184' : '#d8bd8f'));
    s.position.set(((r % 1000) / 1000 - 0.5) * 16, 0.02, 1.6 + ((r >> 10) % 1000) / 1000 * 6); scene.add(s); }
  // casas al fondo
  for (let i = 0; i < 7; i++) { const r = hash('c' + i), h = 3 + (r % 4);
    const hse = box(2.6, h, 2, ['#f2e3c6', '#f6d6ad', '#e8c4a0', '#f1e6d2'][i % 4]); hse.position.set(-9 + i * 3, h / 2, -7 - (r % 3)); scene.add(hse);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.1, 1.3, 4), mat('#b5523b')); roof.rotation.y = Math.PI / 4; roof.position.set(hse.position.x, h + 0.65, hse.position.z); scene.add(roof); }
  // nubes
  const clouds = [];
  for (let i = 0; i < 5; i++) { const g = new THREE.Group(); for (let j = 0; j < 3; j++) { const p = new THREE.Mesh(new THREE.IcosahedronGeometry(0.7 + j * 0.15, 0), mat('#ffffff')); p.position.set(j * 0.8, (j % 2) * 0.2, 0); g.add(p); }
    g.position.set(-14 + i * 7, 7 + (i % 2), -12); scene.add(g); clouds.push(g); }

  // el puesto
  const stall = new THREE.Group(); scene.add(stall);
  const counter = box(4.4, 1.1, 1.1, '#b5793f'); counter.position.set(0, 0.55, 0.8); stall.add(counter);
  const top = box(4.6, 0.12, 1.3, '#d9a066'); top.position.set(0, 1.16, 0.8); stall.add(top);
  const front = box(4.2, 0.8, 0.05, '#c8553d'); front.position.set(0, 0.55, 1.37); stall.add(front);
  for (const x of [-2.2, 2.2]) for (const z of [-1.4, 1.3]) { const p = box(0.12, 3.8, 0.12, '#7a4b25'); p.position.set(x, 1.9, z); stall.add(p); }
  // estanterías del fondo: 2 baldas × hasta 6 huecos con el cartel de cada categoría
  const back = box(4.4, 2.4, 0.2, '#8a5a32'); back.position.set(0, 2.3, -1.5); stall.add(back);
  for (const y of [1.65, 2.65]) { const b = box(4.3, 0.08, 0.6, '#d9a066'); b.position.set(0, y, -1.2); stall.add(b); }
  const slots = {}; let signs = [];
  // toldo a rayas
  const awning = new THREE.Group(); stall.add(awning);
  function buildAwning(a, b) {
    awning.clear();
    for (let i = 0; i < 9; i++) { const s = box(0.5, 0.06, 3.3, i % 2 ? a : b); s.position.set(-2 + i * 0.5, 0, 0); awning.add(s);
      const v = box(0.5, 0.35, 0.05, i % 2 ? a : b); v.position.set(-2 + i * 0.5, -0.18, 1.65); awning.add(v); }
    awning.position.set(0, 3.85, -0.05); awning.rotation.x = 0.18;
  }
  buildAwning('#e63946', '#fdf0d5');
  // mejoras (se ven en el puesto)
  const extras = new THREE.Group(); stall.add(extras);
  const lights = [];
  function setUpgrades(list) {
    extras.clear(); lights.length = 0;
    buildAwning(...(list.includes('toldo') ? ['#1d6fb8', '#ffd166'] : ['#e63946', '#fdf0d5']));
    if (list.includes('farolillos')) for (let i = 0; i < 4; i++) {
      const l = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 0), mat(['#ffd166', '#ef476f', '#06d6a0', '#ffd166'][i], { emissive: '#ffb703', emissiveIntensity: 0.6 }));
      l.position.set(-1.6 + i * 1.07, 3.3, 1.45); extras.add(l); lights.push(l);
      const c = box(0.02, 0.3, 0.02, '#333'); c.position.set(l.position.x, 3.5, 1.45); extras.add(c);
    }
    if (list.includes('plantas')) for (const x of [-2.75, 2.75]) {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.22, 0.45, 7), mat('#c8553d')); pot.position.set(x, 0.23, 1.2); extras.add(pot);
      for (let j = 0; j < 3; j++) { const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32 - j * 0.06, 0), mat('#55a630')); leaf.position.set(x + (j - 1) * 0.12, 0.6 + j * 0.25, 1.2); extras.add(leaf); }
    }
    if (list.includes('cartel')) {
      const s = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.7), new THREE.MeshBasicMaterial({ map: label('PALABRAS FRESCAS', '#264653', '#ffd166', 512, 120, 60) }));
      s.position.set(0, 4.65, 1.3); extras.add(s);
      const p1 = box(0.06, 0.6, 0.06, '#7a4b25'); p1.position.set(-1.3, 4.2, 1.3); extras.add(p1); const p2 = p1.clone(); p2.position.x = 1.3; extras.add(p2);
    }
  }
  function setCats(cats, names) {
    for (const s of signs) stall.remove(s); signs = [];
    const perRow = Math.ceil(cats.length / 2);
    cats.forEach((c, i) => {
      const row = i < perRow ? 0 : 1, col = row ? i - perRow : i, n = row ? cats.length - perRow : perRow;
      const x = (col - (n - 1) / 2) * (4 / n), y = row ? 1.76 : 2.76;
      slots[c] = { x, y, count: 0 };
      const sg = new THREE.Mesh(new THREE.PlaneGeometry(4 / n - 0.08, 0.3), new THREE.MeshBasicMaterial({ map: label(names[c], COL[c] || '#555', '#fff', 320, 96, 40) }));
      sg.position.set(x, y - 0.27, -0.88); stall.add(sg); signs.push(sg);
    });
  }

  // cliente
  const customer = new THREE.Group(); scene.add(customer);
  let legs = [], cState = { x: -9, target: -9, leaving: false, t0: 0 };
  function buildCustomer(seed) {
    customer.clear(); legs = [];
    const r = hash(seed), skin = ['#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#ffdbac'][r % 5];
    const shirt = ['#ef476f', '#118ab2', '#06d6a0', '#ffd166', '#8338ec', '#fb8500'][(r >> 3) % 6], hair = ['#2b2118', '#6f4e37', '#b08d57', '#d9d9d9', '#a52a2a'][(r >> 6) % 5];
    for (const x of [-0.14, 0.14]) { const l = box(0.18, 0.8, 0.2, '#3d405b'); l.geometry.translate(0, -0.4, 0); l.position.set(x, 0.8, 0); customer.add(l); legs.push(l); }
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.95, 6), mat(shirt)); body.position.y = 1.28; customer.add(body);
    for (const x of [-0.44, 0.44]) { const a = box(0.14, 0.7, 0.16, shirt); a.position.set(x, 1.3, 0); a.rotation.z = x > 0 ? -0.15 : 0.15; customer.add(a); }
    const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 0), mat(skin)); head.position.y = 2.0; customer.add(head);
    const hr = new THREE.Mesh(new THREE.IcosahedronGeometry(0.31, 0), mat(hair)); hr.scale.set(1, 0.55, 1); hr.position.set(0, 2.16, -0.03); customer.add(hr);
    for (const x of [-0.1, 0.1]) { const e = box(0.05, 0.05, 0.02, '#1b1b1b'); e.position.set(x, 2.02, 0.28); customer.add(e); }
    if (r % 3 === 0) { const bag = box(0.35, 0.35, 0.15, '#bc6c25'); bag.position.set(0.55, 1.0, 0.05); customer.add(bag); }
    customer.position.set(-9, 0, 1.7); customer.rotation.y = Math.PI / 2;
  }
  function customerIn(seed) { buildCustomer(seed); cState = { x: -9, target: -2.9, leaving: false }; customer.visible = true; }
  function customerOut() { cState.target = 10; cState.leaving = true; }

  // caja con la palabra, monedas
  const crate = new THREE.Group(); scene.add(crate); crate.visible = false;
  let crateAnim = null, crateLabel = null;
  const stock = new THREE.Group(); stall.add(stock);
  function showCrate(word) {
    crate.clear();
    const b = box(1.3, 0.5, 0.55, '#c99a5b'); crate.add(b);
    for (const y of [-0.12, 0.12]) { const s = box(1.32, 0.05, 0.57, '#a87b45'); s.position.y = y; crate.add(s); }
    crateLabel = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.4), new THREE.MeshBasicMaterial({ map: label(word, '#fffdf3', '#1b1b1b', 384, 128, 64) }));
    crateLabel.position.set(0, 0, 0.29); crate.add(crateLabel);
    crate.position.set(-3, 1.47, 1.0); crate.scale.setScalar(1); crate.rotation.set(0, 0, 0); crate.visible = true;
    crateAnim = { from: crate.position.clone(), to: new THREE.Vector3(0, 1.47, 1.0), t0: performance.now(), dur: 500, arc: 0.6 };
  }
  function crateTo(cat) {
    if (!crate.visible) return;
    const s = cat && slots[cat];
    if (s) { const k = s.count++ % 5; crateAnim = { from: crate.position.clone(), to: new THREE.Vector3(s.x + (k - 2) * 0.12, s.y + 0.02, -1.1), t0: performance.now(), dur: 900, arc: 1.3, scale: 0.32, done: () => {
      const mini = box(0.36, 0.18, 0.2, COL[cat] || '#c99a5b'); mini.position.set(s.x + (k - 2) * 0.16, s.y + 0.02, -1.1); stock.add(mini); crate.visible = false; } }; }
    else crateAnim = { from: crate.position.clone(), to: new THREE.Vector3(3.4, 0.4, 1.6), t0: performance.now(), dur: 800, arc: 1.0, scale: 0.6, spin: 4, done: () => { crate.visible = false; } };
  }
  const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.35, 0.7, 8, 1, true), mat('#6c757d', { side: THREE.DoubleSide })); bin.position.set(3.4, 0.35, 1.6); scene.add(bin);
  const coins = [];
  function popCoins(n) {
    for (let i = 0; i < Math.min(n, 12); i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.04, 10), mat('#ffd166', { emissive: '#b8860b', emissiveIntensity: 0.3 }));
      c.position.set(0, 1.5, 1.0); c.rotation.x = Math.PI / 2; scene.add(c);
      coins.push({ m: c, vx: (Math.random() - 0.5) * 2.4, vy: 3 + Math.random() * 1.5, vz: 0.6 + Math.random() * 0.6, t0: performance.now() + i * 50 }); }
  }
  function clearStock() { stock.clear(); for (const s of Object.values(slots)) s.count = 0; }

  // tamaño y bucle
  let W = 0, H = 0;
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h || (w === W && h === H)) return;
    W = w; H = h; renderer.setSize(w, h, false); camera.aspect = w / h;
    const wide = w / h > 1.25; camera.fov = wide ? 40 : 50;
    camera.position.set(-0.4, wide ? 3.2 : 3.6, wide ? 7.6 : 9.6); camera.lookAt(-0.2, wide ? 1.9 : 2.1, 0);
    camera.updateProjectionMatrix();
  }
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    resize();
    for (const [i, c] of clouds.entries()) { c.position.x += dt * (0.25 + i * 0.05); if (c.position.x > 16) c.position.x = -16; }
    awning.rotation.x = 0.18 + Math.sin(now / 900) * 0.012;
    for (const [i, l] of lights.entries()) l.material.emissiveIntensity = 0.5 + 0.3 * Math.sin(now / 200 + i);
    // el cliente camina hasta el mostrador o se va
    if (customer.visible) {
      const d = cState.target - customer.position.x, step = Math.sign(d) * Math.min(Math.abs(d), dt * 3.2);
      customer.position.x += step;
      const walking = Math.abs(d) > 0.01;
      legs.forEach((l, i) => { l.rotation.x = walking ? Math.sin(now / 110 + i * Math.PI) * 0.5 : 0; });
      customer.rotation.y = walking ? (d > 0 ? Math.PI / 2 : -Math.PI / 2) : Math.PI / 3;
      customer.position.y = walking ? Math.abs(Math.sin(now / 110)) * 0.06 : Math.sin(now / 600) * 0.02;
      if (cState.leaving && customer.position.x > 9.5) customer.visible = false;
    }
    if (crateAnim) {
      const t = Math.min(1, (now - crateAnim.t0) / crateAnim.dur), e = t * t * (3 - 2 * t);
      crate.position.lerpVectors(crateAnim.from, crateAnim.to, e); crate.position.y += Math.sin(Math.PI * e) * crateAnim.arc;
      if (crateAnim.scale) crate.scale.setScalar(1 + (crateAnim.scale - 1) * e);
      if (crateAnim.spin) crate.rotation.z = e * crateAnim.spin;
      if (t >= 1) { const f = crateAnim.done; crateAnim = null; f?.(); }
    } else if (crate.visible) crate.position.y = 1.47 + Math.sin(now / 500) * 0.015;
    for (let i = coins.length - 1; i >= 0; i--) { const c = coins[i], t = (now - c.t0) / 1000; if (t < 0) continue;
      c.m.position.set(c.vx * t, 1.5 + c.vy * t - 6 * t * t, 1.0 + c.vz * t); c.m.rotation.z = t * 12;
      if (t > 1.1) { scene.remove(c.m); coins.splice(i, 1); } }
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return { setCats, setUpgrades, customerIn, customerOut, showCrate, crateTo, popCoins, clearStock, colors: COL };
}
