// La expedición de las formas — el mundo en three.js.
// Nivel 1 «La llanura»: vista cenital ortográfica (2D). Nivel 2 «Las terrazas»: isométrica (2,5D).
// Nivel 3 «El templo»: perspectiva con cuerpos de Sculta que se pueden girar (3D).
// Las piezas del templo y los cuerpos geométricos salen de sculta/*.sculta (modelos .glb con medidas exactas).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const css = getComputedStyle(document.documentElement);
const tone = (role, fallback) => css.getPropertyValue(`--ga-${role}`).trim() || fallback;
export const P = {
  sky: tone('sky', '#aad6c4'), surface: tone('surface', '#fff1cb'), ink: tone('ink', '#253d3f'), accent: tone('accent', '#17696b'),
  danger: tone('danger', '#9c4031'), success: tone('success', '#276647'), mid: tone('mid', '#579b8f'), night: tone('night', '#2f635b'),
  ground: tone('ground', '#abbf80'), shape: '#e9a84f', shape2: '#d9774a', paper: '#f7e6b8',
};
const ALTAR_TOP = -.3 + .15 * 2.2 + .75 * 2.2; // la losa de arriba del altar (Sculta: z de -0,15 a 0,75, escalado ×2,2)
const mats = new Map();
const mat = (color, opts = {}) => {
  const key = color + JSON.stringify(opts);
  if (!mats.has(key)) mats.set(key, new THREE.MeshLambertMaterial({ color, flatShading: true, ...opts }));
  return mats.get(key);
};
const lineMat = (color, opacity = 1) => new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity });

export async function createWorld(canvas, labelLayer) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(P.sky);
  const sky = new THREE.HemisphereLight('#fff4cf', P.night, 2.35);
  const key = new THREE.DirectionalLight('#ffebcb', 2.15);
  key.position.set(-4, 8, 5);
  scene.add(sky, key);

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches || new URLSearchParams(location.search).has('fast');
  const kit = {};
  const loader = new GLTFLoader();
  await Promise.all(['cuerpos', 'templo'].map((f) => new Promise((ok) => loader.load(`assets/models/${f}.json`, (g) => {
    g.scene.traverse((o) => { if (o.isMesh && o.parent) kit[o.name || o.parent.name] = o; });
    g.scene.children.forEach((o) => { kit[o.name] = o; });
    ok();
  }, undefined, () => ok()))));
  const piece = (name, colorOverride) => {
    const src = kit[name];
    if (!src) return new THREE.Group();
    const o = src.clone(true);
    o.traverse((m) => { if (m.isMesh) { m.material = colorOverride ? mat(colorOverride) : m.material; if (m.material.map) m.material.map = null; } });
    return o;
  };

  // Cámaras: 2D (cenital), 2,5D (isométrica) y 3D (perspectiva).
  const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
  const persp = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
  let camera = ortho, level = 1, view = { span: 10, at: new THREE.Vector3() };
  let room = new THREE.Group(), figure = new THREE.Group(), turntable = new THREE.Group();
  scene.add(room, figure);
  const anchors = []; // etiquetas HTML pegadas a puntos del mundo
  const anims = [];

  function clear(g) { while (g.children.length) g.remove(g.children[0]); }
  function label(text, pos, cls = '') {
    const el = document.createElement('span');
    el.className = 'tag ' + cls;
    el.textContent = text;
    labelLayer.append(el);
    anchors.push({ el, pos: pos.clone(), obj: null });
    return el;
  }
  function labelOn(text, obj, local, cls = '') {
    const el = label(text, local, cls);
    anchors[anchors.length - 1].obj = obj;
    return el;
  }
  function clearLabels() { anchors.length = 0; labelLayer.replaceChildren(); }

  function box(color, x, y, z, sx, sy, sz, parent = room) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat(color));
    m.position.set(x, y, z); parent.add(m); return m;
  }
  function place(name, x, y, z, { s = 1, r = 0, color, parent = room } = {}) {
    const o = piece(name, color); o.position.set(x, y, z); o.scale.multiplyScalar(s); o.rotation.y = r; parent.add(o); return o;
  }

  // ---------- escenarios ----------
  function buildRoom(n) {
    clear(room); level = n; anims.length = 0;
    if (n === 1) {
      // La llanura: un pergamino sobre la hierba, visto desde arriba.
      box(P.ground, 0, -0.3, 0, 40, 0.4, 40);
      box(P.paper, 0, -0.08, 0, 12.4, 0.12, 9.2);
      const grid = new THREE.GridHelper(12, 12, P.mid, P.mid);
      grid.material.transparent = true; grid.material.opacity = 0.28; grid.position.y = -0.015; grid.scale.z = 9 / 12;
      room.add(grid);
      for (const [x, z, s] of [[-7.6, -4.6, .9], [7.7, -3.9, 1.1], [-7.9, 4.2, 1], [7.4, 4.8, .8], [-8.6, 0, .7], [8.8, .6, .75]]) sway(place('arbol', x, 0, z, { s }), x);
      for (const [x, z] of [[-6.9, 5.4], [6.6, -5.6], [0, -5.7]]) place('roca', x, 0.1, z, { s: .7 });
    } else if (n === 2) {
      // Las terrazas: escalones de tierra y un suelo de baldosas donde se dibuja el área.
      box(P.night, 0, -1.4, 0, 40, 0.4, 40);
      box(P.ground, 0, -.9, 0, 15, 1, 11);
      box(P.ground, -6.3, -.15, -4.5, 3.6, 0.7, 3.2);
      box(P.mid, 6.4, -.25, -4.2, 3.2, 0.5, 3.6);
      box(P.surface, 0, -.38, .2, 10.4, .06, 7.6);
      for (const [x, z, s] of [[-6.3, -4.5, .95], [6.4, -4.2, .8], [6.8, 4.3, .75]]) sway(place('arbol', x, x < 0 ? .2 : 0, z, { s }), x);
      place('columna_rota', -6.4, -.4, 4.2, { s: .9 });
      place('roca', 5.6, -.3, 5.2, { s: .8 });
    } else {
      // El templo: suelo de losas, columnas, antorchas y el altar donde aparece el cuerpo.
      box(P.mid, 0, -.6, 0, 60, .4, 60);
      for (let i = -3; i <= 3; i++) for (let j = -3; j <= 2; j++) box((i + j) % 2 ? P.surface : P.paper, i * 2, -.35, j * 2, 1.96, .1, 1.96);
      for (const x of [-5.2, 5.2]) for (const z of [-4.8, -1.2, 2.4]) place(z === 2.4 && x > 0 ? 'columna_rota' : 'columna', x, -.3, z, { s: 1.05 });
      place('puerta', 0, 1.1, -6.2, { s: 1.15 });
      place('altar', 0, -.3 + .15 * 2.2, 0, { s: 2.2 });
      for (const x of [-2.6, 2.6]) {
        place('antorcha', x, -.3, -5.6);
        const f = place('llama', x, 1.0, -5.6);
        anims.push((t) => { f.scale.setScalar(1 + Math.sin(t * 9 + x) * .12); });
      }
      for (const [x, z] of [[-3.8, 3.8], [3.9, 3.5]]) { const g = place('gema', x, .2, z, { s: .8 }); anims.push((t) => { g.rotation.y = t * .8; g.position.y = .25 + Math.sin(t * 2 + x) * .06; }); }
      place('cofre', 4.0, -.1, -3.4, { r: -.5 });
    }
    motes(n);
    setCamera(n);
  }
  // Vida en reposo: los árboles se mecen y unas motas de polen (o de polvo dorado en el templo) flotan.
  function sway(o, k) { anims.push((t) => { o.rotation.z = Math.sin(t * 1.3 + k) * .05; o.rotation.x = Math.cos(t * 1.1 + k) * .03; }); }
  function motes(n) {
    const geo = new THREE.OctahedronGeometry(n === 3 ? .07 : .11, 0), m = mat(n === 3 ? P.shape : P.surface);
    for (let i = 0; i < 14; i++) {
      const o = new THREE.Mesh(geo, m), a = i * 2.39, r = 3.2 + (i % 5) * 1.05, y0 = n === 1 ? .6 + (i % 3) * .3 : n === 2 ? .5 + (i % 4) * .4 : .6 + (i % 5) * .6;
      room.add(o);
      anims.push((t) => {
        const w = a + t * (.11 + (i % 3) * .04);
        o.position.set(Math.cos(w) * r, y0 + Math.sin(t * 1.7 + i) * .25, Math.sin(w) * r * .7);
        o.rotation.y = t * 1.5 + i;
      });
    }
  }
  // Respuesta a cada acción: la figura da un pequeño salto y sale una onda desde su centro.
  const ring = new THREE.Mesh(new THREE.RingGeometry(.9, 1.15, 40), new THREE.MeshBasicMaterial({ color: P.shape, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; scene.add(ring);
  let pulseAt = -1;
  function pulse(good = true) {
    pulseAt = performance.now();
    ring.material.color.set(good ? P.shape : P.danger);
    const c = new THREE.Box3().setFromObject(figure).getCenter(new THREE.Vector3());
    ring.position.set(Number.isFinite(c.x) ? c.x : 0, level === 3 ? 1.2 : level === 2 ? -.3 : .02, Number.isFinite(c.z) ? c.z : 0);
  }

  function setCamera(n) {
    if (n === 1) { camera = ortho; camera.position.set(0, 20, 0.001); view = { span: 11, at: new THREE.Vector3(0, 0, 0) }; }
    else if (n === 2) { camera = ortho; camera.position.set(0, 12, 8.5); view = { span: 11.5, at: new THREE.Vector3(0, -.4, .6) }; }
    else { camera = persp; camera.position.set(0, 7.4, 9.2); view = { span: 0, at: new THREE.Vector3(0, 2.2, -.4) }; }
    camera.lookAt(view.at);
    resize();
  }

  // ---------- figuras de los retos ----------
  // Nivel 1: polígono plano con vértices, lados marcados y arcos de ángulo (dibujado a escala sobre el pergamino).
  function drawPolygon(spec) {
    const pts = spec.pts.map(([x, y]) => new THREE.Vector3(x, 0, -y));
    const shape = new THREE.Shape(spec.pts.map(([x, y]) => new THREE.Vector2(x, y)));
    const slab = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: spec.depth || .05, bevelEnabled: false }), mat(spec.color || P.shape));
    slab.rotation.x = -Math.PI / 2; slab.position.y = level === 2 ? -.35 : 0;
    figure.add(slab);
    const y = slab.position.y + (spec.depth || .05) + .01;
    const outline = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts.map((p) => p.clone().setY(y))), lineMat(P.ink));
    figure.add(outline);
    if (spec.grid) {
      // cuadrícula de unidades encima de la figura (herramienta «Cuadrícula»)
      const g = new THREE.Group(); const [x0, y0, x1, y1] = spec.grid;
      const v = [];
      for (let x = x0; x <= x1; x++) v.push(new THREE.Vector3(x, y, -y0), new THREE.Vector3(x, y, -y1));
      for (let yy = y0; yy <= y1; yy++) v.push(new THREE.Vector3(x0, y, -yy), new THREE.Vector3(x1, y, -yy));
      g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(v), lineMat(P.ink, .25)));
      figure.add(g);
    }
    pts.forEach((p, i) => {
      const big = spec.handle === i;
      const dot = new THREE.Mesh(new THREE.CylinderGeometry(big ? .3 : .13, big ? .3 : .13, .06, big ? 16 : 10), mat(big ? P.danger : P.ink));
      dot.position.copy(p).setY(y + (big ? .01 : 0)); figure.add(dot);
    });
    (spec.angles || []).forEach((a, i) => { if (a != null) arc(pts, i, y, a); });
    (spec.sides || []).forEach((s, i) => {
      if (s == null) return;
      const a = pts[i], b = pts[(i + 1) % pts.length];
      const mid = a.clone().add(b).multiplyScalar(.5);
      const out = new THREE.Vector3(b.z - a.z, 0, a.x - b.x).normalize().multiplyScalar(-.55);
      if (typeof s === 'number') ticks(a, b, y, s); else label(s, mid.add(out).setY(y), 'side');
    });
    (spec.heights || []).forEach(([from, to, text]) => {
      const a = new THREE.Vector3(from[0], y + .01, -from[1]), b = new THREE.Vector3(to[0], y + .01, -to[1]);
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), new THREE.LineDashedMaterial({ color: P.danger, dashSize: .18, gapSize: .12 }));
      l.computeLineDistances(); figure.add(l);
      // la medida va a tres cuartos de la línea y a un lado: así dos diagonales que se cruzan no tapan sus números
      const dir = b.clone().sub(a), side = new THREE.Vector3(-dir.z, 0, dir.x).normalize().multiplyScalar(.45);
      if (text) label(text, a.clone().add(dir.multiplyScalar(.72)).add(side), 'side h');
    });
  }
  function arc(pts, i, y, text) {
    const n = pts.length, p = pts[i], a = pts[(i + n - 1) % n].clone().sub(p).normalize(), b = pts[(i + 1) % n].clone().sub(p).normalize();
    const angA = Math.atan2(-a.z, a.x), angB = Math.atan2(-b.z, b.x);
    let d = angB - angA; while (d <= -Math.PI) d += 2 * Math.PI; while (d > Math.PI) d -= 2 * Math.PI;
    const r = .7, steps = 18, v = [];
    const right = Math.abs(Math.abs(d) - Math.PI / 2) < 0.01;
    if (right) {
      const c1 = p.clone().add(a.clone().multiplyScalar(.45)), c3 = p.clone().add(b.clone().multiplyScalar(.45));
      v.push(c1, c1.clone().add(b.clone().multiplyScalar(.45)), c3);
    } else for (let k = 0; k <= steps; k++) { const t = angA + d * k / steps; v.push(new THREE.Vector3(p.x + Math.cos(t) * r, y, p.z - Math.sin(t) * r)); }
    v.forEach((q) => q.setY(y + .005));
    figure.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(v), lineMat(P.danger)));
    if (typeof text === 'string') {
      const t = angA + d / 2;
      label(text, new THREE.Vector3(p.x + Math.cos(t) * 1.25, y, p.z - Math.sin(t) * 1.25), 'ang');
    }
  }
  function ticks(a, b, y, count) {
    const dir = b.clone().sub(a).normalize(), nrm = new THREE.Vector3(-dir.z, 0, dir.x).multiplyScalar(.22);
    const mid = a.clone().add(b).multiplyScalar(.5), v = [];
    for (let k = 0; k < count; k++) {
      const c = mid.clone().add(dir.clone().multiplyScalar((k - (count - 1) / 2) * .16));
      v.push(c.clone().add(nrm).setY(y), c.clone().sub(nrm).setY(y));
    }
    figure.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(v), lineMat(P.ink)));
  }

  // Nivel 3: cuerpo de Sculta escalado a sus medidas, sobre el altar, con cubitos opcionales.
  function drawSolid(spec) {
    clear(turntable); figure.add(turntable);
    const [a, b, c] = spec.dims; // ancho (x), fondo (z), alto (y), en unidades del reto
    // que quepa siempre en pantalla: ni muy ancho ni muy alto sobre el altar
    const k = spec.scale || Math.min(.62, 2.6 / Math.max(a, b), 1.9 / c);
    turntable.position.set(0, ALTAR_TOP + c * k / 2, 0);
    const body = piece(spec.solid === 'ortoedro' ? 'cubo' : spec.solid, spec.cubes ? null : P.shape);
    body.scale.set(a * k, c * k, b * k);
    if (spec.cubes) {
      const cube = piece('cubito');
      const g = new THREE.Group();
      for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) for (let h = 0; h < c; h++) {
        if (spec.cubes === 'base' && h > 0) continue;
        const q = cube.clone(); q.scale.setScalar(k * .96);
        q.position.set((i - (a - 1) / 2) * k, (h - (c - 1) / 2) * k, (j - (b - 1) / 2) * k); g.add(q);
      }
      turntable.add(g);
      if (spec.cubes === 'base') {
        // el cuerpo entero se sigue viendo, translúcido, con la primera capa de cubitos dentro
        const ghost = piece(spec.solid === 'ortoedro' ? 'cubo' : spec.solid);
        ghost.traverse((m) => { if (m.isMesh) m.material = new THREE.MeshStandardMaterial({ color: P.shape, transparent: true, opacity: .38, depthWrite: false, flatShading: true }); });
        ghost.scale.set(a * k, c * k, b * k); turntable.add(ghost);
      }
      const wire = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(a * k, c * k, b * k)), lineMat(P.ink));
      turntable.add(wire);
    } else {
      turntable.add(body);
      body.traverse((m) => { if (m.isMesh) { const e = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, 30), lineMat(P.ink)); e.scale.copy(body.scale); turntable.add(e); } });
    }
    turntable.rotation.y = spec.turn ?? (spec.solid === 'prisma_tri' ? -0.9 : -.6);
    (spec.labels || []).forEach(([text, local]) => labelOn(text, turntable, new THREE.Vector3(local[0] * a * k / 2, local[1] * c * k / 2, local[2] * b * k / 2), 'side'));
  }

  // Un ángulo suelto: dos semirrectas desde un vértice, con su arco y su medida.
  function drawAngle(spec) {
    const y = .02, L = 3.9, a0 = (spec.turn || 0) * Math.PI / 180, a1 = a0 + spec.deg * Math.PI / 180;
    const off = spec.deg >= 150 ? 0 : -1.2; // centra un poco los ángulos pequeños
    const v = new THREE.Vector3(off, y, 1.2 - (spec.deg >= 150 ? 1.2 : 0));
    const end = (a) => new THREE.Vector3(v.x + Math.cos(a) * L, y, v.z - Math.sin(a) * L);
    for (const a of [a0, a1]) {
      const e = end(a), dir = e.clone().sub(v), len = dir.length();
      const bar = new THREE.Mesh(new THREE.BoxGeometry(len, .06, .16), mat(P.ink));
      bar.position.copy(v.clone().add(e).multiplyScalar(.5)); bar.rotation.y = a; figure.add(bar);
    }
    const dot = new THREE.Mesh(new THREE.CylinderGeometry(.18, .18, .08, 12), mat(P.danger));
    dot.position.copy(v); figure.add(dot);
    arc([end(a0), v, end(a1)], 1, y, `${spec.deg}°`);
  }

  function show(spec) {
    clear(figure); clearLabels();
    if (!spec) return;
    if (spec.kind === 'solid') drawSolid(spec); else if (spec.kind === 'angle') drawAngle(spec); else drawPolygon(spec);
  }

  // Girar el cuerpo arrastrando (nivel 3) o con los botones ↶ ↷.
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => { if (level === 3) { drag = { x: e.clientX, r: turntable.rotation.y }; canvas.setPointerCapture(e.pointerId); } });
  canvas.addEventListener('pointermove', (e) => { if (drag) turntable.rotation.y = drag.r + (e.clientX - drag.x) * .012; });
  canvas.addEventListener('pointerup', () => { drag = null; });
  const turn = (d) => { turntable.rotation.y += d; };

  function resize() {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    const aspect = w / h;
    if (camera === ortho) {
      const s = view.span / 2; const sx = Math.max(s * aspect, s * 1.3), sy = sx / aspect;
      Object.assign(ortho, { left: -sx, right: sx, top: sy, bottom: -sy });
      ortho.updateProjectionMatrix();
    } else {
      persp.aspect = aspect;
      persp.fov = aspect < 1 ? 52 : 38;
      persp.updateProjectionMatrix();
    }
  }
  new ResizeObserver(resize).observe(canvas);

  const v3 = new THREE.Vector3();
  function placeLabels() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    for (const a of anchors) {
      v3.copy(a.pos);
      if (a.obj) { a.obj.updateMatrixWorld(); v3.applyMatrix4(a.obj.matrixWorld); }
      v3.project(camera);
      a.el.style.transform = `translate(${(v3.x * .5 + .5) * w}px, ${(-v3.y * .5 + .5) * h}px) translate(-50%, -50%)`;
    }
  }
  let t0 = performance.now(), still = false;
  function frame(now) {
    const t = (now - t0) / 1000;
    if (!reduced && !still) {
      for (const f of anims) f(t);
      const p = pulseAt < 0 ? 1 : (now - pulseAt) / 450;
      if (p < 1) { figure.scale.setScalar(1 + Math.sin(p * Math.PI) * .06); ring.scale.setScalar(1 + p * 2.6); ring.material.opacity = .75 * (1 - p); }
      else { figure.scale.setScalar(1); ring.material.opacity = 0; }
    }
    renderer.render(scene, camera);
    placeLabels();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  return { buildRoom, show, turn, pulse, resize, renderer, scene, get level() { return level; }, freeze(v) { still = v; } };
}
