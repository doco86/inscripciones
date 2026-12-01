import { getStore } from "@netlify/blobs";
import { createHmac, randomUUID } from "node:crypto";

const USER = "Admin";
const PASS = process.env.APP_PASSWORD || "CNJCG___";
const SECRET = process.env.APP_SECRET || "cnjcg-secret-cambiar";
const sign = (u) => createHmac("sha256", SECRET).update(u).digest("hex");
const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "Content-Type": "application/json" } });

export default async (req) => {
  const store = getStore({ name: "inscripciones", consistency: "strong" });
  const url = new URL(req.url);
  const action = url.searchParams.get("action");
  if (action === "login") {
    const { usuario, clave } = await req.json();
    if (usuario === USER && clave === PASS) return json({ token: sign(USER) });
    return json({ error: "Credenciales incorrectas" }, 401);
  }
  if ((req.headers.get("Authorization") || "") !== "Bearer " + sign(USER)) return json({ error: "No autorizado" }, 401);

  if (action === "list") {
    const { blobs } = await store.list();
    const items = await Promise.all(blobs.map((b) => store.get(b.key, { type: "json" })));
    return json(items.filter(Boolean).sort((a, b) => (a.creado || 0) - (b.creado || 0)));
  }
  if (action === "save" && req.method === "POST") {
    const d = await req.json();
    d.id = randomUUID();
    d.creado = Date.now();
    await store.setJSON(d.id, d);
    return json({ ok: true, id: d.id });
  }
  if (action === "delete" && req.method === "POST") {
    const { id } = await req.json();
    await store.delete(id);
    return json({ ok: true });
  }
  return json({ error: "Acción inválida" }, 400);
};
