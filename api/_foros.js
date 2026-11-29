/* Foros de clase con moderación y panel del alumno configurable (lo elige su profe).
   Ruta: /api/foros (vercel.json la manda a /api/admin?t=foros, sin gastar otra función de Vercel).
   Quién: los alumnos de la clase (leen y escriben), su profe (crea, modera, cierra y borra) y el admin (lee todo y puede borrar mensajes).
   Datos (Redis):
     foro:<grupo>        = [{id, titulo, texto, tipo: "libre"|"tema", cerrado, creado, profe}]  (máx. 30 foros por clase)
     foromsg:<foroId>    = lista de mensajes JSON {id, de, texto, t, hilo?, titulo?, profe?}  (máx. 400, se tiran los más viejos)
                           tipo «libre»: un mensaje con titulo y sin hilo abre un tema; las respuestas llevan hilo = id del tema.
                           tipo «tema»: todos responden al tema del profe (sin hilos).
     foroaviso:<foroId>  = {idMensaje: [alumnos que han avisado al profe]}
     panelclase:<grupo>  = {items: ["foro", "deberes", …], t, por}   (qué ve el alumno en su «Panel de clase» y en qué orden)
   GET                          → alumno: {grupo, nombre, foros, panel}; profe/admin: {clases, foros: {grupo: [...]}, avisos: {grupo: n}}
   GET ?grupo=G&foro=F          → {foro, mensajes, puedo: {escribir, hilo, moderar}, avisos?}
   GET ?panel=G                 → {panel} (profe de esa clase o admin)
   POST {accion: foro_crear|foro_cerrar|foro_borrar|escribir|borrar|avisar|aviso_quitar|panel, ...}
   Solo texto: el servidor guarda texto plano (la web lo escapa siempre; los enlaces nunca se convierten en enlaces).
   Filtro de palabrotas (es/en/ca): las graves (insultos de odio, amenazas) bloquean el mensaje; las demás se tapan con asteriscos. */
import { redis, usuarioDeSesion, leerJSON, guardarJSON, leerGrupos, nuevoId, contar, ADMIN, responder, cuerpo } from "./_db.js";

const MAX_TEXTO = 500, MAX_TITULO = 80, MAX_FOROS = 30, MAX_MSG = 400;
export const SECCIONES = ["foro", "deberes", "codigo", "lecturas", "temas", "dictados", "canciones", "videos", "doblaje", "camara", "mates", "mates-grupo", "fpb", "fpb-grupo",
  "juegos", "gramatica", "vocabulario", "fichas", "concursos", "duelo", "escape", "garabatos", "retos", "mascota", "avatar", "progreso"];

/* ---------- filtro de palabras ---------- */
/* «*» al final = cualquier palabra que empiece así */
const TAPAR = [
  /* es */ "mierd*", "jode*", "joder", "jodid*", "jodo", "jodas", "coño", "puta*", "puto*", "gilipoll*", "cabron*", "cabrón", "imbecil*", "imbécil*", "idiota*", "estupid*", "estúpid*", "capull*", "pendej*",
  "polla", "pollas", "hostia*", "ostia", "zorra*", "mamon*", "mamón", "carajo", "chinga*", "verga*", "cojon*", "follar", "folla", "follo", "culo", "culos", "tonto", "tonta", "tontos", "tontas",
  "cagar", "cago", "cagada", "cagon", "cagón", "subnormal*", "pringad*",
  /* en */ "fuck*", "motherfuck*", "shit*", "bullshit", "bitch*", "asshole*", "arsehole*", "bastard*", "dick", "dicks", "dickhead*", "cunt*", "crap", "crappy", "whore*", "slut*", "wanker*",
  "bollocks", "piss", "pissed", "prick", "twat*", "idiot", "idiots", "stupid", "moron*", "dumbass*", "jackass*",
  /* ca */ "merda*", "collons", "collonut*", "cabró", "cabrons", "cabrona", "gilipolles", "cony", "carall*", "malparit*", "putada", "mamó", "imbècil*", "estúpid*"];
const BLOQUEAR = ["maricon*", "maricón*", "marica", "maricas", "maricó", "negrata*", "sudaca*", "mongolo*", "mongòlic*", "nigger*", "nigga*", "faggot*", "fag", "fags", "retard*", "tranny", "kys"];
const FRASES = ["te voy a matar", "te mato", "os voy a matar", "matate", "mátate", "suicidate", "suicídate", "kill yourself", "kill urself", "i will kill you", "i'm going to kill you", "et matare", "et mataré", "et mato", "mata't", "fill de puta", "hijo de puta"];
const LEET = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", "$": "s" };
const norm = w => String(w).toLowerCase().replace(/ñ/g, "ny").replace(/ç/g, "c").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[013457@$]/g, c => LEET[c]).replace(/[^a-z]/g, "");
const uno = w => w.replace(/(.)\1+/g, "$1");  /* «puuuuta» → «puta» (solo si la palabra repite 3 letras seguidas) */
const lista = xs => xs.map(x => { const p = x.endsWith("*"), n = norm(p ? x.slice(0, -1) : x); return { n, n1: uno(n), p }; });
const L_TAPAR = lista(TAPAR), L_BLOQ = lista(BLOQUEAR), L_FRASES = [...new Set(FRASES.map(f => f.split(/\s+/).map(norm).filter(Boolean).join(" ")))];
const casa = (L, w) => { const n = norm(w); if (!n) return false; const rep = /(.)\1\1/.test(n), n1 = uno(n);
  return L.some(e => (e.p ? n.startsWith(e.n) : n === e.n) || (rep && (e.p ? n1.startsWith(e.n1) : n1 === e.n1))); };
const PAL = /[\p{L}\p{N}@$']+/gu;
export function filtrar(texto) {
  const toks = String(texto).match(PAL) || [], frase = " " + toks.map(norm).filter(Boolean).join(" ") + " ";
  if (L_FRASES.some(f => frase.includes(" " + f + " "))) return { bloqueado: true };
  if (toks.some(w => casa(L_BLOQ, w.replace(/'/g, "")))) return { bloqueado: true };
  let tapado = false;
  const out = String(texto).replace(PAL, w => w.split("'").map(p => { if (!casa(L_TAPAR, p)) return p; tapado = true; const cs = Array.from(p); return cs[0] + "*".repeat(cs.length - 1); }).join("'"));
  return { texto: out, tapado };
}
/* texto plano limpio: sin caracteres de control, sin más de 2 líneas en blanco seguidas */
const limpio = (s, max) => Array.from(String(s || "").replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000b-\u001f\u007f​-‏‪-‮⁦-⁩]/g, "").replace(/\n{3,}/g, "\n\n").trim()).slice(0, max).join("");

/* ---------- datos ---------- */
const leer = x => { try { return JSON.parse(x || "null"); } catch (e) { return null; } };
const leerForos = g => leerJSON("foro:" + g, []);
const leerMsgs = async f => ((await redis("LRANGE", "foromsg:" + f, 0, -1)) || []).map(x => [x, leer(x)]).filter(([, m]) => m && m.id);
const resumenForo = (f, ms, avisos) => ({ ...f, n: ms.length, ult: ms.length ? ms[ms.length - 1].t : 0, hilos: f.tipo === "libre" ? ms.filter(m => m.titulo && !m.hilo).length : 0, ...(avisos ? { avisos: Object.keys(avisos).length } : {}) });
export async function borrarForosDe(g) {  /* al borrar una clase */
  const F = await leerForos(g); for (const f of F) await redis("DEL", "foromsg:" + f.id, "foroaviso:" + f.id);
  await redis("DEL", "foro:" + g, "panelclase:" + g);
}

export default async function foros(req, res) {
  const u = await usuarioDeSesion(req);
  if (!u) return responder(res, 401, { error: "sin_sesion" });
  const rol = u === ADMIN ? "admin" : ((await leerJSON("usuario:" + u, {})).rol || "alumno"), G = await leerGrupos();
  const q = new URL(req.url || "/", "http://x").searchParams, b = req.method === "POST" ? cuerpo(req) : {};
  const grupo = String(b.grupo || q.get("grupo") || q.get("panel") || (rol === "alumno" ? G.miembros[u] || "" : "")), clase = G.grupos[grupo];
  /* quién puede qué en esa clase */
  const miembro = rol === "alumno" && !!clase && G.miembros[u] === grupo, suProfe = rol === "profe" && !!clase && clase.profe === u, admin = rol === "admin";
  const moderar = suProfe || (admin && !!clase), leerOk = miembro || moderar;

  if (req.method === "GET") {
    if (q.get("panel")) { if (!moderar) return responder(res, 403, { error: "no_es_tu_clase" }); return responder(res, 200, { panel: await leerJSON("panelclase:" + grupo, null) }); }
    if (!q.get("foro")) {
      if (rol === "alumno") {
        if (!clase || !miembro) return responder(res, 200, { grupo: null, foros: [], panel: null });
        const F = await leerForos(grupo), Ms = await Promise.all(F.map(f => leerMsgs(f.id)));
        return responder(res, 200, { grupo, nombre: clase.nombre, foros: F.map((f, i) => resumenForo(f, Ms[i].map(x => x[1]))), panel: await leerJSON("panelclase:" + grupo, null) });
      }
      const ids = Object.keys(G.grupos).filter(id => admin || G.grupos[id].profe === u), out = {};
      for (const id of ids) { const F = await leerForos(id); out[id] = await Promise.all(F.map(async f => resumenForo(f, (await leerMsgs(f.id)).map(x => x[1]), (await leerJSON("foroaviso:" + f.id, {})) || {}))); }
      return responder(res, 200, { clases: Object.fromEntries(ids.map(id => [id, G.grupos[id].nombre])), foros: out, admin });
    }
    if (!leerOk) return responder(res, 403, { error: "no_es_tu_clase" });
    const f = (await leerForos(grupo)).find(x => x.id === q.get("foro")); if (!f) return responder(res, 404, { error: "no_existe" });
    const ms = (await leerMsgs(f.id)).map(x => x[1]), av = (await leerJSON("foroaviso:" + f.id, {})) || {};
    return responder(res, 200, { foro: f, clase: clase.nombre, mensajes: ms.map(m => ({ ...m, ...(moderar && av[m.id] ? { avisos: av[m.id].length } : {}), ...(miembro && (av[m.id] || []).includes(u) ? { avisado: true } : {}) })),
      puedo: { escribir: !f.cerrado && (miembro || suProfe), hilo: !f.cerrado && f.tipo === "libre" && (miembro || suProfe), moderar }, yo: u });
  }

  if (req.method !== "POST") return responder(res, 405, { error: "metodo" });
  if (!clase) return responder(res, 404, { error: "no_existe" });
  const F = await leerForos(grupo), fid = String(b.foro || ""), f = F.find(x => x.id === fid);
  switch (b.accion) {
    case "foro_crear": {
      if (!suProfe) return responder(res, 403, { error: "no_es_tu_clase" });
      const titulo = limpio(b.titulo, MAX_TITULO), texto = limpio(b.texto, MAX_TEXTO * 2); if (!titulo) return responder(res, 400, { error: "falta_titulo" });
      if (F.length >= MAX_FOROS) return responder(res, 400, { error: "demasiados" });
      const nf = { id: nuevoId(), titulo, texto, tipo: b.tipo === "tema" ? "tema" : "libre", cerrado: false, creado: Date.now(), profe: u };
      await guardarJSON("foro:" + grupo, [...F, nf]); return responder(res, 200, { ok: true, foro: nf });
    }
    case "foro_cerrar": case "foro_borrar": {
      if (!suProfe) return responder(res, 403, { error: "no_es_tu_clase" }); if (!f) return responder(res, 404, { error: "no_existe" });
      if (b.accion === "foro_borrar") { await redis("DEL", "foromsg:" + fid, "foroaviso:" + fid); await guardarJSON("foro:" + grupo, F.filter(x => x.id !== fid)); }
      else { f.cerrado = b.cerrado !== false; await guardarJSON("foro:" + grupo, F); }
      return responder(res, 200, { ok: true });
    }
    case "panel": {
      if (!moderar) return responder(res, 403, { error: "no_es_tu_clase" });
      const items = [...new Set((Array.isArray(b.items) ? b.items : []).map(String).filter(x => SECCIONES.includes(x)))];
      if (!items.length) await redis("DEL", "panelclase:" + grupo); else await guardarJSON("panelclase:" + grupo, { items, t: Date.now(), por: u });
      return responder(res, 200, { ok: true, panel: items.length ? { items } : null });
    }
  }
  if (!leerOk) return responder(res, 403, { error: "no_es_tu_clase" });
  if (!f) return responder(res, 404, { error: "no_existe" });
  switch (b.accion) {
    case "escribir": {
      if (!(miembro || suProfe)) return responder(res, 403, { error: "solo_lectura" });
      if (f.cerrado) return responder(res, 403, { error: "cerrado" });
      const ms = (await leerMsgs(fid)).map(x => x[1]);
      let hilo = null, titulo = "";
      if (f.tipo === "libre") {
        if (b.hilo) { const h = ms.find(m => m.id === b.hilo && !m.hilo); if (!h) return responder(res, 404, { error: "no_existe" }); hilo = h.id; }
        else { titulo = limpio(b.titulo, MAX_TITULO); if (!titulo) return responder(res, 400, { error: "falta_titulo" }); }
      }
      const tx = limpio(b.texto, MAX_TEXTO); if (!tx) return responder(res, 400, { error: "falta_texto" });
      const r1 = filtrar(tx), r2 = titulo ? filtrar(titulo) : { texto: "" };
      if (r1.bloqueado || r2.bloqueado) return responder(res, 400, { error: "palabras_no" });
      if ((await contar("foropost:" + u, 60)) > 8 || (await contar("foropostd:" + u, 86400)) > 200) return responder(res, 429, { error: "despacio" });  /* freno: 8 por minuto, 200 al día */
      const m = { id: nuevoId(), de: u, texto: r1.texto, t: Date.now(), ...(hilo ? { hilo } : {}), ...(titulo ? { titulo: r2.texto } : {}), ...(suProfe ? { profe: true } : {}) };
      await redis("RPUSH", "foromsg:" + fid, JSON.stringify(m)); await redis("LTRIM", "foromsg:" + fid, -MAX_MSG, -1);
      return responder(res, 200, { ok: true, mensaje: m, tapado: !!(r1.tapado || r2.tapado) });
    }
    case "borrar": {
      if (!moderar) return responder(res, 403, { error: "solo_profe" });
      const ms = await leerMsgs(fid), quitar = ms.filter(([, m]) => m.id === b.id || m.hilo === b.id);  /* un tema se borra con sus respuestas */
      if (!quitar.length) return responder(res, 404, { error: "no_existe" });
      for (const [x] of quitar) await redis("LREM", "foromsg:" + fid, 1, x);
      const av = (await leerJSON("foroaviso:" + fid, {})) || {}; for (const [, m] of quitar) delete av[m.id]; await guardarJSON("foroaviso:" + fid, av);
      return responder(res, 200, { ok: true, n: quitar.length });
    }
    case "avisar": case "aviso_quitar": {
      const ms = (await leerMsgs(fid)).map(x => x[1]); if (!ms.some(m => m.id === b.id)) return responder(res, 404, { error: "no_existe" });
      const av = (await leerJSON("foroaviso:" + fid, {})) || {};
      if (b.accion === "aviso_quitar") { if (!moderar) return responder(res, 403, { error: "solo_profe" }); delete av[b.id]; }
      else { if (!miembro) return responder(res, 403, { error: "solo_alumnos" }); if ((await contar("foroaviso:" + u, 3600)) > 30) return responder(res, 429, { error: "despacio" }); av[b.id] = [...new Set([...(av[b.id] || []), u])].slice(0, 50); }
      await guardarJSON("foroaviso:" + fid, av); return responder(res, 200, { ok: true });
    }
  }
  return responder(res, 400, { error: "accion_desconocida" });
}
