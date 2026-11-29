/* Panel del administrador y de los profes (un profe solo ve y gestiona sus clases y sus alumnos).
   GET  /api/admin                → propuestas, usuarios (resumen), grupos, deberes (quién los ha hecho), fallos, votos, temas añadidos
   GET  /api/admin?usuario=x      → detalle de un usuario, lectura por lectura
   POST /api/admin {accion, ...}  → grupo_crear, grupo_borrar, grupo_asignar, deber_crear, deber_borrar, clave, borrar_usuario,
                                    mensaje, propuesta_aprobar, tema_quitar */
import { redis, quienPanel, claveAdminPorDefecto, normUsuario, claveValida, hashClave, cerrarSesiones, leerJSON, guardarJSON, leerGrupos, normCodigo, codigoValido, nuevoId, ADMIN, responder, cuerpo, seguro } from "./_db.js";
import { leerPropuestas } from "./propuestas.js";
import temas, { leerPeticiones } from "./_temas.js";
import perfiles from "./_perfiles.js";
import foros, { borrarForosDe } from "./_foros.js";

/* estado guardado por la web: S.a = respuestas ("<lectura>:q0", "<lectura>:g0"…, "<lectura>:fin" al terminar), S.g.rd[lectura] = {n veces, best estrellas, bp mejor %, last} */
const empezadas = s => { const m = {}; for (const k of Object.keys((s && s.a) || {})) { const [id, ex] = k.split(":"); if (ex !== "fin") m[id] = (m[id] || 0) + 1; } return m; };
function resumen(u, d, p, grupo) {
  const s = p.s || {}, g = s.g || {}, rd = g.rd || {}, emp = empezadas(s), fin = Object.keys(rd);
  return { usuario: u, rol: d.rol || "alumno", idioma: s.learn || null, grupo: grupo || null, creado: d.creado || 0, ultimo: p.t || 0, xp: g.xp || 0, racha: g.streak || 0, mejorRacha: g.best || 0,
    terminadas: fin.length, empezadas: Object.keys(emp).filter(id => !rd[id]).length, veces: fin.reduce((n, id) => n + (rd[id].n || 0), 0),
    estrellas: fin.reduce((n, id) => n + (rd[id].best || 0), 0), tres: fin.filter(id => rd[id].best === 3).length,
    cromos: Object.keys(g.album || {}).length, medallas: Object.keys(g.medals || {}).length, palabras: (s.dict || []).length,
    lecturas: Object.fromEntries([...fin.map(id => [id, rd[id].best || 0]), ...Object.entries(g.dc || {}).map(([k, v]) => ["dictado-" + k, (v && v.best) || 0])]),  /* S.g.dc[lectura] = dictados */
    canciones: Object.fromEntries(Object.entries(g.cn || {}).map(([k, v]) => [k, (v && v.best) || 0])),  /* S.g.cn[cancion] = {n, best, bp, last} (canciones de YouTube) */
    actividades: Object.fromEntries(Object.entries(g.ac || {}).map(([k, v]) => [k, (v && v.best) || 0])),  /* S.g.ac[actividad] = {n, best, bp, last} (concursos y vídeos con preguntas) */
    /* S.g.mt["t2-3"].h[d-1] = {n, best, ok, tot, last, mal} (mates, por dificultad) → "mates-t2-3-<d>" */
    /* para la portada del profe: a qué juega, XP de los últimos 14 días, XP de esta semana y mates por tipo de ejercicio (últimos 10) */
    ult: Object.fromEntries(fin.filter(id => rd[id].pct !== undefined).map(id => [id, [rd[id].pct, (rd[id].fq || []).length + (rd[id].fg || []).length]])),  /* último intento de cada lectura: % y preguntas falladas */
    av: g.av && typeof g.av === "object" ? { e: String(g.av.e || "").slice(0, 16), c: String(g.av.c || "").slice(0, 9), f: String(g.av.f || "").slice(0, 16) } : null,  /* avatar que crea el alumno */
    act: g.act || {}, dias: g.dias || {}, semana: (g.wk && g.wk.w) ? g.wk : null, mh: g.mh || {},
    mates: Object.fromEntries(Object.entries(g.mt || {}).flatMap(([k, v]) => ((v && v.h) || []).map((h, i) => h ? ["mates-" + k + "-" + (i + 1), { best: h.best || 0, ok: h.ok || 0, tot: h.tot || 0, n: h.n || 0, last: h.last || 0, pi: h.pi || 0, mal: (h.mal || []).slice(0, 12) }] : null).filter(Boolean))) };  /* S.g.ac[actividad] = {n, best, bp, last} (concursos y vídeos con preguntas) */
}
/* Deberes: nota EN PLAZO y nota FUERA DE PLAZO. La web guarda en cada resultado hx = los 8 últimos intentos [segundos, nota sobre 10]
   (index.html S.g.rd, dictados S.g.dc, mates S.g.mt[..].h[d], actividades.js S.g.ac, canciones y doblaje S.g.cn). Sin hx (datos de antes) no se
   devuelve enPlazo y el cuaderno usa la mejor nota, como siempre. El plazo acaba al terminar el día límite (hora de España). */
function finDia(lim) {
  const [y, m, d] = String(lim).split("-").map(Number), t = Date.UTC(y, m - 1, d + 1);
  let off = 60;
  try { const z = new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Madrid", timeZoneName: "shortOffset" }).formatToParts(new Date(t)).find(p => p.type === "timeZoneName").value, x = z.match(/GMT([+-])(\d+)(?::(\d+))?/);
    off = x ? (x[1] === "-" ? -1 : 1) * (+x[2] * 60 + (+x[3] || 0)) : z === "GMT" ? 0 : 60; } catch (e) {}
  return t - off * 60000;
}
function resultadoDe(p, k, d) {  /* el objeto guardado de una actividad (con n, best y hx) */
  const g = ((p || {}).s || {}).g || {}, mm = /^mates-(.+)-([123])$/.exec(k);
  if (mm) return (((g.mt || {})[mm[1]] || {}).h || [])[mm[2] - 1] || null;
  if (/^dictado-/.test(k)) return (g.dc || {})[k.slice(8)] || null;
  return ((d && d.actividad ? g.ac : d && d.cancion ? g.cn : g.rd) || {})[k] || null;
}
const r1 = x => Math.round(x * 10) / 10;
function plazo(o, d, mates) {
  const hx = o && Array.isArray(o.hx) ? o.hx.filter(e => Array.isArray(e) && typeof e[0] === "number" && typeof e[1] === "number") : [];
  if (!hx.length) return {};
  const fin = finDia(d.limite) / 1000, desde = mates ? Math.floor((d.creado || 0) / 1000) : 0;  /* mates: solo lo hecho después de mandarlo (como «hecho») */
  const perdidos = (o.n || 0) > hx.length;  /* intentos más viejos que no están en hx */
  if (perdidos && hx[0][0] > fin) return {};  /* no se sabe qué sacó en plazo: como antes */
  let en = null, tarde = null;
  for (const [t, n] of hx) { if (t > fin) tarde = Math.max(tarde ?? 0, n); else if (t >= desde) en = Math.max(en ?? 0, n); }
  if (perdidos && !mates) { const mejor = (o.best || 0) * 10 / 3, maxHx = Math.max(...hx.map(e => e[1])); if (mejor > maxHx + .05) en = Math.max(en ?? 0, mejor); }  /* la mejor fue un intento viejo, en plazo */
  return { enPlazo: en === null ? null : r1(en), ...(tarde !== null && tarde > (en ?? -1) ? { tarde: r1(tarde) } : {}) };
}
const leer = x => { try { return JSON.parse(x || "null") || {}; } catch (e) { return {}; } };
/* qué ve cada uno: el admin todo; un profe sus clases y los alumnos que están en ellas */
function alcance(yo, G) {
  const grupos = yo.admin ? Object.keys(G.grupos) : Object.keys(G.grupos).filter(id => G.grupos[id].profe === yo.usuario);
  const set = new Set(grupos);
  return { grupos, esMio: id => set.has(id), alumnos: yo.admin ? null : Object.keys(G.miembros).filter(u => set.has(G.miembros[u])) };
}
async function todos(nombres0) {
  const nombres = (nombres0 || (await redis("SMEMBERS", "usuarios")) || []).sort(), out = [];
  for (let i = 0; i < nombres.length; i += 50) {
    const grupo = nombres.slice(i, i + 50);
    const [datos, progresos] = await Promise.all([redis("MGET", ...grupo.map(u => "usuario:" + u)), redis("MGET", ...grupo.map(u => "progreso:" + u))]);
    grupo.forEach((u, j) => out.push({ u, d: leer(datos[j]), p: leer(progresos[j]) }));
  }
  return out;
}
/* respuestas de todos (para ver qué preguntas se fallan) y palabras marcadas «por repasar» */
function fallos(lista) {
  const respuestas = {}, palabras = {};
  for (const { p } of lista) {
    const s = p.s || {};
    for (const [k, v] of Object.entries(s.a || {})) if (/:(q|g)\d+$/.test(k) && (typeof v === "number" || typeof v === "string")) { const r = respuestas[k] ||= {}; r[v] = (r[v] || 0) + 1; }
    for (const d of s.dict || []) if (d && d.miss) { const w = String(d.w || d.k || "").toLowerCase(); if (w) { const x = palabras[w] ||= { palabra: d.w, lengua: d.l, n: 0 }; x.n++; } }
  }
  return { respuestas, palabras: Object.values(palabras).sort((a, b) => b.n - a.n).slice(0, 100) };
}

const SOLO_ADMIN = ["borrar_usuario", "propuesta_aprobar", "tema_quitar"];
async function accion(b, yo) {
  const G = await leerGrupos(), A = alcance(yo, G);
  const u = normUsuario(b.usuario);
  if (!yo.admin && SOLO_ADMIN.includes(b.accion)) return [403, "solo_admin"];
  /* un profe solo toca a sus alumnos y sus clases */
  const alumnoMio = x => yo.admin || A.alumnos.includes(x);
  if (b.usuario && !alumnoMio(u)) return [403, "no_es_tu_alumno"];
  if (b.grupo && !A.esMio(b.grupo)) return [403, "no_es_tu_clase"];
  switch (b.accion) {
    case "grupo_crear": {
      const nombre = String(b.nombre || "").trim().slice(0, 40); if (!nombre) return [400, "falta_nombre"];
      const codigo = normCodigo(b.codigo || nombre); if (!codigoValido(codigo)) return [400, "codigo_no_valido"];
      if (Object.values(G.grupos).some(g => g.codigo === codigo)) return [409, "codigo_ocupado"];
      const id = nuevoId(); G.grupos[id] = { nombre, codigo, profe: yo.admin ? null : yo.usuario }; await guardarJSON("admin:grupos", G); return [200, { id, codigo }];
    }
    case "grupo_borrar": {
      if (!A.esMio(b.id)) return [403, "no_es_tu_clase"];
      delete G.grupos[b.id]; for (const k in G.miembros) if (G.miembros[k] === b.id) delete G.miembros[k];
      await redis("DEL", "cuaderno:" + b.id);  /* su cuaderno de clase */
      await borrarForosDe(b.id);  /* sus foros y el panel de sus alumnos */
      await guardarJSON("admin:grupos", G); return [200, {}];
    }
    case "grupo_asignar": {
      if (!(await redis("GET", "usuario:" + u))) return [404, "no_existe"];
      if (b.grupo && G.grupos[b.grupo]) G.miembros[u] = b.grupo; else delete G.miembros[u];  /* un profe puede sacar a un alumno de su clase */
      await guardarJSON("admin:grupos", G); return [200, {}];
    }
    case "deber_crear": {
      /* para: solo algunos alumnos (todos de sus clases y, si hay clase, de esa clase); sin «para», toda la clase */
      let para = null;
      if (Array.isArray(b.para) && b.para.length) {
        para = [...new Set(b.para.map(normUsuario).filter(Boolean))].slice(0, 200);
        if (para.some(x => (!yo.admin && !A.alumnos.includes(x)) || (b.grupo && G.miembros[x] !== b.grupo))) return [403, "no_es_tu_alumno"];
      }
      if (b.actividad) {
        /* una actividad creada (concurso o vídeo con preguntas, propio o de los preparados «p-…»): a solas en casa o en clase en directo */
        const aid = String(b.actividad), limite = String(b.limite || "");
        if (!/^([a-f0-9]{12}|p-[a-z0-9-]{1,30})$/.test(aid) || !/^\d{4}-\d{2}-\d{2}$/.test(limite)) return [400, "datos_no_validos"];
        let tipo = ["quiz", "video", "doblaje"].includes(b.tipo) ? b.tipo : "quiz", titulo = String(b.titulo || "").slice(0, 80);
        if (!aid.startsWith("p-")) { const c = leer(await redis("GET", "concurso:" + aid)); if (!c.titulo) return [404, "no_existe"]; tipo = c.tipo === "video" ? "video" : "quiz"; titulo = c.titulo; }
        if (!yo.admin && !A.grupos.length) return [400, "sin_clases"];
        const D = await leerJSON("admin:deberes", []);
        D.push({ id: nuevoId(), lectura: "actividad", actividad: aid, tipo, titulo, directo: !!b.directo, grupo: b.grupo && G.grupos[b.grupo] ? b.grupo : null, ...(para ? { para } : {}), profe: yo.admin ? null : yo.usuario, limite, nota: String(b.nota || "").slice(0, 200), creado: Date.now() });
        await guardarJSON("admin:deberes", D); return [200, {}];
      }
      const lectura = String(b.lectura || ""), limite = String(b.limite || "");
      if (!/^[a-z0-9-]{3,40}$/.test(lectura) || !/^\d{4}-\d{2}-\d{2}$/.test(limite)) return [400, "datos_no_validos"];
      if (/^mates-/.test(lectura) && !/^mates-[tp]\d+-([1-8]|repaso)-[123]$/.test(lectura)) return [400, "datos_no_validos"];  /* mates: tema, apartado (o repaso) y dificultad */
      const D = await leerJSON("admin:deberes", []);
      if (!yo.admin && !A.grupos.length) return [400, "sin_clases"];
      D.push({ id: nuevoId(), lectura, grupo: b.grupo && G.grupos[b.grupo] ? b.grupo : null, ...(para ? { para } : {}), profe: yo.admin ? null : yo.usuario, limite, nota: String(b.nota || "").slice(0, 200), creado: Date.now() });
      await guardarJSON("admin:deberes", D); return [200, {}];
    }
    case "deber_borrar": {
      const D = await leerJSON("admin:deberes", []), quedan = D.filter(d => d.id !== b.id || (!yo.admin && d.profe !== yo.usuario));
      for (const d of D) if (!quedan.includes(d) && d.cancion) await redis("DEL", "cancion:" + d.cancion);  /* canción de YouTube: se borra con el deber */
      await guardarJSON("admin:deberes", quedan); return [200, {}];
    }
    case "clave": {
      if (!claveValida(b.nueva)) return [400, "clave_corta"];
      const d = leer(await redis("GET", "usuario:" + u)); if (!d.hash) return [404, "no_existe"];
      await redis("SET", "usuario:" + u, JSON.stringify({ ...d, ...hashClave(b.nueva) })); await cerrarSesiones(u); return [200, {}];
    }
    case "borrar_usuario": {
      if (!u || u === ADMIN) return [400, "no_valido"];
      await cerrarSesiones(u);
      await redis("DEL", "usuario:" + u, "progreso:" + u, "mensajes:" + u, "leidos:" + u, "perfil:" + u, "foto:" + u);
      await redis("SREM", "usuarios", u);
      { const ds = (await redis("SMEMBERS", "dibujos:" + u)) || []; if (ds.length) await redis("DEL", ...ds.map(id => `dibujo:${u}:${id}`)); await redis("DEL", "dibujos:" + u); }  /* dibujos de sus flashcards */
      if (G.miembros[u]) { delete G.miembros[u]; await guardarJSON("admin:grupos", G); }
      return [200, {}];
    }
    case "mensaje": {
      const texto = String(b.texto || "").trim().slice(0, 500); if (!texto) return [400, "falta_texto"];
      let para = [];
      if (b.usuario) para = [u];
      else if (b.grupo) para = Object.keys(G.miembros).filter(k => G.miembros[k] === b.grupo);
      else para = yo.admin ? (await redis("SMEMBERS", "usuarios")) || [] : A.alumnos;
      const m = JSON.stringify({ id: nuevoId(), texto, t: Date.now(), de: yo.admin ? null : yo.usuario });
      for (const x of para) { await redis("LPUSH", "mensajes:" + x, m); await redis("LTRIM", "mensajes:" + x, 0, 49); }
      const ke = "enviados:" + yo.usuario, env = await leerJSON(ke, []); env.unshift({ texto, t: Date.now(), para: b.usuario ? u : b.grupo ? "grupo:" + ((G.grupos[b.grupo] || {}).nombre || "") : "todos", n: para.length });
      await guardarJSON(ke, env.slice(0, 50)); return [200, { n: para.length }];
    }
    case "propuesta_aprobar": {
      const es = String(b.nombre_es || "").trim().slice(0, 40); if (!es) return [400, "falta_nombre"];
      const T = await leerJSON("temas:extra", []);
      const id = "p-" + nuevoId();
      T.push({ id, emoji: String(b.emoji || "💡").slice(0, 8), color: /^#[0-9a-f]{6}$/i.test(b.color || "") ? b.color : "#ffb020",
        name: { es, en: String(b.nombre_en || es).trim().slice(0, 40) }, desc: { es: String(b.desc_es || "").slice(0, 120), en: String(b.desc_en || b.desc_es || "").slice(0, 120) } });
      await guardarJSON("temas:extra", T);
      if (b.id) { const todas = (await redis("LRANGE", "propuestas", 0, -1)) || []; const q = todas.find(x => { try { return JSON.parse(x).id === b.id; } catch (e) { return false; } }); if (q) await redis("LREM", "propuestas", 1, q); }
      return [200, { id }];
    }
    case "tema_quitar": { const T = await leerJSON("temas:extra", []); await guardarJSON("temas:extra", T.filter(t => t.id !== b.id)); return [200, {}]; }
  }
  return [400, "accion_desconocida"];
}

export default (req, res) => seguro(res, async () => {
  /* /api/temas («Añadir un tema» de los profes y el robot de cada mañana): api/_temas.js */
  /* /api/perfiles (dificultades de cada alumno, las marca su profe): api/_perfiles.js */
  const ruta = new URL(req.url || "/", "http://x").searchParams.get("t") ?? (req.query || {}).t;
  if (ruta === "temas") return temas(req, res);
  if (ruta === "perfiles") return perfiles(req, res);
  if (ruta === "foros") return foros(req, res);  /* /api/foros: foros de clase y panel del alumno (api/_foros.js) */
  const yo = await quienPanel(req);
  if (!yo) return responder(res, 403, { error: "solo_admin" });
  /* cuaderno de clase (notas, asistencia, comportamiento, plano): api/_cuaderno.js */
  if ((new URL(req.url || "/", "http://x").searchParams.get("t") ?? (req.query || {}).t) === "cuaderno") return (await import("./_cuaderno.js")).default(req, res, yo);
  if (req.method === "POST") { const [c, r] = await accion(cuerpo(req), yo); return responder(res, c, typeof r === "string" ? { error: r } : { ok: true, ...r }); }
  const q = new URL(req.url || "/", "http://x").searchParams.get("usuario") ?? (req.query || {}).usuario;
  const G = await leerGrupos(), A = alcance(yo, G);
  if (q) {
    const u = normUsuario(q);
    if (!yo.admin && !A.alumnos.includes(u)) return responder(res, 403, { error: "no_es_tu_alumno" });
    const [d, p] = await redis("MGET", "usuario:" + u, "progreso:" + u);
    if (!d) return responder(res, 404, { error: "no_existe" });
    const P = leer(p), s = P.s || {}, rd = ((s.g || {}).rd) || {}, emp = empezadas(s);
    const ids = [...new Set([...Object.keys(rd), ...Object.keys(emp)])];
    const lecturas = ids.map(id => { const x = rd[id] || {}; return { id, veces: x.n || 0, estrellas: x.best || 0, ultima: x.last ?? null, mejorPct: x.bp || 0, respuestas: emp[id] || 0, terminada: !!rd[id],
      /* el último intento: qué preguntas falló (índices) y cuántas de vocabulario y frases */
      fq: x.fq || null, fg: x.fg || null, fv: x.fv ?? null, fh: x.fh ?? null, pct: x.pct ?? null, cuando: x.t || null }; });
    const palabras = (s.dict || []).map(x => ({ palabra: x.w, lengua: x.l, fallo: !!x.miss }));
    const mensajes = ((await redis("LRANGE", "mensajes:" + u, 0, 19)) || []).map(x => leer(x));
    return responder(res, 200, { resumen: resumen(u, leer(d), P, G.miembros[u]), lecturas, palabras, mensajes, grupos: Object.fromEntries(A.grupos.map(id => [id, G.grupos[id]])) });
  }
  const lista = await todos(yo.admin ? null : A.alumnos);
  const usuarios = lista.map(({ u, d, p }) => resumen(u, d, p, G.miembros[u]));
  const alumnos = usuarios.filter(x => x.rol !== "profe");
  const porU = Object.fromEntries(usuarios.map(x => [x.usuario, x]));
  const porP = Object.fromEntries(lista.map(x => [x.u, x.p]));
  const misGrupos = Object.fromEntries(A.grupos.map(id => [id, { ...G.grupos[id], alumnos: Object.keys(G.miembros).filter(k => G.miembros[k] === id).length }]));
  const deberes = (await leerJSON("admin:deberes", [])).filter(d => yo.admin || d.profe === yo.usuario).map(d => {
    const para = alumnos.filter(x => (d.grupo ? x.grupo === d.grupo : !d.profe || (x.grupo && (G.grupos[x.grupo] || {}).profe === d.profe)) && (!d.para || d.para.includes(x.usuario))).map(x => x.usuario);
    if (/^mates-/.test(d.lectura || "")) return { ...d, alumnos: para.map(u => { const v = (porU[u].mates || {})[d.lectura], hecho = !!v && v.last >= (d.creado || 0);  /* solo cuenta si lo ha hecho después de mandarlo */
      return { usuario: u, hecho, estrellas: hecho ? v.best : 0, ok: hecho ? v.ok : 0, tot: hecho ? v.tot : 0, veces: hecho ? v.n : 0, mal: hecho ? v.mal : [], ...(hecho ? plazo(resultadoDe(porP[u], d.lectura, d), d, true) : {}) }; }) };
    return { ...d, alumnos: para.map(u => { const m = d.actividad ? porU[u].actividades : d.cancion ? porU[u].canciones : porU[u].lecturas, k = d.actividad || d.cancion || d.lectura, hecho = m[k] !== undefined;
      return { usuario: u, hecho, estrellas: m[k] || 0, ...(hecho ? plazo(resultadoDe(porP[u], k, d), d, false) : {}) }; }) };  /* + enPlazo (null: no lo hizo en plazo) y tarde (mejor nota fuera de plazo, si es más alta) */
  });
  const base = { soy: yo, usuarios, grupos: misGrupos, deberes, fallos: fallos(lista.filter(x => (x.d.rol || "alumno") !== "profe")), enviados: await leerJSON("enviados:" + yo.usuario, []) };
  if (!yo.admin) return responder(res, 200, { ...base, propuestas: [], votos: {}, temasExtra: [], temasPedidos: [] });
  const claves = (await redis("KEYS", "votos:*")) || [];
  const cuentas = claves.length ? await redis("MGET", ...claves) : [];
  const votos = Object.fromEntries(claves.map((k, i) => [k.slice(6), +cuentas[i] || 0]));
  responder(res, 200, { ...base, propuestas: await leerPropuestas(), votos, temasExtra: await leerJSON("temas:extra", []), temasPedidos: (await leerPeticiones()).filter(p => p.estado !== "subiendo"), claveAdminPorDefecto: claveAdminPorDefecto() });
});
