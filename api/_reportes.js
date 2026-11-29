/* «🐞 Reportar un fallo / 💡 Sugerir algo»: los profes mandan un fallo o una idea de la app; le llega al administrador.
   Va por /api/propuestas?reportes=1 (no caben más funciones en Vercel).
   POST {tipo: "fallo"|"idea", texto, donde}  → solo profes (y el admin). Máx. 1000 letras; 20 al día por profe.
   GET                                         → admin: todos; profe: los suyos (para ver si están vistos o hechos).
   PATCH {id, estado: "nuevo"|"visto"|"hecho"} y DELETE {id} → solo el admin.
   Lo que escribe el profe es texto: se guarda tal cual y la web lo escapa al pintarlo. Nunca se ejecuta ni se manda a una IA. */
import { redis, quienPanel, responder, cuerpo, seguro, leerJSON, guardarJSON, nuevoId, contar } from "./_db.js";
const K = "reportes", MAX = 500, TIPOS = ["fallo", "idea"], ESTADOS = ["nuevo", "visto", "hecho"];
const limpio = (s, n) => String(s ?? "").replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim().slice(0, n);
export const leerReportes = () => leerJSON(K, []);
export default (req, res) => seguro(res, async () => {
  const yo = await quienPanel(req);
  if (!yo) return responder(res, 403, { error: "solo_profes" });
  const todos = await leerReportes();
  if (req.method === "GET") return responder(res, 200, { reportes: yo.admin ? todos : todos.filter(r => r.usuario === yo.usuario) });
  if (req.method === "POST") {
    const b = cuerpo(req), tipo = TIPOS.includes(b.tipo) ? b.tipo : "fallo", texto = limpio(b.texto, 1000);
    if (texto.length < 5) return responder(res, 400, { error: "texto_no_valido" });
    if ((await contar("reportes:" + yo.usuario + ":" + new Date().toISOString().slice(0, 10), 86400)) > 20) return responder(res, 429, { error: "espera" });
    const donde = limpio(b.donde, 120).replace(/[^\w#\-./?=&%ñ]/gi, ""), pantalla = limpio(b.pantalla, 20).replace(/[^\dx]/g, "");
    const r = { id: nuevoId(), tipo, texto, donde, pantalla, usuario: yo.usuario, estado: "nuevo", t: Date.now() };
    await guardarJSON(K, [r, ...todos].slice(0, MAX));
    return responder(res, 200, { ok: true, id: r.id });
  }
  if (!yo.admin) return responder(res, 403, { error: "solo_admin" });
  const b = cuerpo(req), i = todos.findIndex(r => r.id === String(b.id || ""));
  if (i < 0) return responder(res, 404, { error: "no_existe" });
  if (req.method === "PATCH") { if (!ESTADOS.includes(b.estado)) return responder(res, 400, { error: "estado" }); todos[i].estado = b.estado; }
  else if (req.method === "DELETE") todos.splice(i, 1);
  else return responder(res, 405, { error: "metodo" });
  await guardarJSON(K, todos);
  responder(res, 200, { ok: true });
});
