import { getStore } from "@netlify/blobs";
export const config = { path: "/api/*" };
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json", "cache-control": "no-store" } });
export default async (req) => {
  const p = new URL(req.url).pathname.replace("/api/", "");
  const s = getStore("almachic");
  const pass = process.env.ADMIN_PASSWORD;
  const admin = !!pass && req.headers.get("x-pass") === pass;
  if (p === "data" && req.method === "GET") {
    const d = (await s.get("data", { type: "json" })) || { products: [], pay: {} };
    if (!admin) d.products = d.products.filter((x) => x.status !== "baja");
    return J(d);
  }
  if (p === "login") return J({ ok: admin }, admin ? 200 : 401);
  if (p.startsWith("media/")) {
    const r = await s.getWithMetadata(p.slice(6), { type: "arrayBuffer" });
    if (!r) return new Response("", { status: 404 });
    return new Response(r.data, { headers: { "content-type": r.metadata?.type || "application/octet-stream", "cache-control": "public,max-age=31536000,immutable" } });
  }
  if (!admin) return J({ error: "no autorizado" }, 401);
  if (p === "data" && req.method === "POST") { await s.setJSON("data", await req.json()); return J({ ok: 1 }); }
  if (p === "upload" && req.method === "POST") {
    const key = crypto.randomUUID(), type = req.headers.get("content-type") || "application/octet-stream";
    await s.set(key, await req.arrayBuffer(), { metadata: { type } });
    return J({ key, type });
  }
  return J({ error: "no existe" }, 404);
};
