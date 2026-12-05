/**
 * Worker do convite: serve os arquivos do site e uma pequena API.
 *
 * Dados guardados no KV (binding DATA):
 *   "config"  -> { local, endereco, mapa, presentes }  (local da festa e link da lista de presentes)
 *   "guests"  -> [{ id, nome, pessoas, criado }]  (convidados com link próprio)
 *   "rsvps"   -> [{ id, convidado, nome, presenca, pessoas, quando }]
 *
 * Rotas públicas:  GET /api/config · GET /api/guest/:id · POST /api/rsvp
 * Rotas dos noivos (cabeçalho x-senha; conferido pelo hash SHA-256 em ADMIN_PASSWORD_HASH,
 *   ou por um segredo ADMIN_PASSWORD do Cloudflare, se existir):
 *   GET /api/admin · PUT /api/admin/config · POST /api/admin/guests · DELETE /api/admin/guests/:id
 *   DELETE /api/admin/rsvps/:id
 */

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

const str = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const int = (v, min, max, def) => {
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def;
};
const newId = () => crypto.randomUUID().replace(/-/g, "").slice(0, 10);

async function load(env, key, fallback) {
  const v = await env.DATA.get(key, "json");
  return v ?? fallback;
}
const save = (env, key, value) => env.DATA.put(key, JSON.stringify(value));

async function sha256(text) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function senhaOk(env, senha) {
  if (!senha) return false;
  if (env.ADMIN_PASSWORD) return sameSecret(senha, env.ADMIN_PASSWORD);
  return sameSecret(await sha256(senha), (env.ADMIN_PASSWORD_HASH || "").toLowerCase());
}

function sameSecret(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function body(req) {
  try { return await req.json(); } catch { return {}; }
}

async function api(req, env, path) {
  const method = req.method;

  /* ---------- público ---------- */
  if (path === "/api/config" && method === "GET") {
    return json(await load(env, "config", {}));
  }
  const g = path.match(/^\/api\/guest\/([a-z0-9]{4,20})$/);
  if (g && method === "GET") {
    const guest = (await load(env, "guests", [])).find((x) => x.id === g[1]);
    return guest ? json({ nome: guest.nome, pessoas: guest.pessoas }) : json({ erro: "não encontrado" }, 404);
  }
  if (path === "/api/rsvp" && method === "POST") {
    const b = await body(req);
    const nome = str(b.nome, 120);
    if (!nome) return json({ erro: "informe o nome" }, 400);
    const guests = await load(env, "guests", []);
    const convidado = guests.some((x) => x.id === b.convidado) ? b.convidado : null;
    const rsvps = await load(env, "rsvps", []);
    rsvps.push({
      id: newId(), convidado, nome,
      presenca: b.presenca === "nao" ? "nao" : "sim",
      pessoas: int(b.pessoas, 0, 20, 1),
      mensagem: str(b.mensagem, 500),
      quando: new Date().toISOString(),
    });
    await save(env, "rsvps", rsvps.slice(-3000));
    return json({ ok: true });
  }

  /* ---------- área dos noivos ---------- */
  if (path.startsWith("/api/admin")) {
    if (!(await senhaOk(env, req.headers.get("x-senha") || ""))) {
      return json({ erro: "senha incorreta" }, 401);
    }
    if (path === "/api/admin" && method === "GET") {
      const [config, guests, rsvps] = await Promise.all([
        load(env, "config", {}), load(env, "guests", []), load(env, "rsvps", []),
      ]);
      return json({ config, guests, rsvps });
    }
    if (path === "/api/admin/config" && method === "PUT") {
      const b = await body(req);
      const config = await load(env, "config", {});   // só troca os campos enviados
      for (const k of ["mapa", "presentes"]) {
        if (k in b && str(b[k], 600) && !/^https?:\/\//i.test(str(b[k], 600)))
          return json({ erro: `o link ${k === "mapa" ? "do mapa" : "da lista de presentes"} deve começar com https://` }, 400);
      }
      if ("local" in b) config.local = str(b.local, 120);
      if ("endereco" in b) config.endereco = str(b.endereco, 240);
      if ("mapa" in b) config.mapa = str(b.mapa, 600);
      if ("presentes" in b) config.presentes = str(b.presentes, 600);
      await save(env, "config", config);
      return json({ ok: true, config });
    }
    if (path === "/api/admin/guests" && method === "POST") {
      const b = await body(req);
      const nome = str(b.nome, 120);
      if (!nome) return json({ erro: "informe o nome do convidado" }, 400);
      const guests = await load(env, "guests", []);
      const guest = { id: newId(), nome, pessoas: int(b.pessoas, 1, 20, 1), criado: new Date().toISOString() };
      guests.push(guest);
      await save(env, "guests", guests);
      return json({ ok: true, guest });
    }
    const dg = path.match(/^\/api\/admin\/guests\/([a-z0-9]{4,20})$/);
    if (dg && method === "DELETE") {
      const guests = (await load(env, "guests", [])).filter((x) => x.id !== dg[1]);
      await save(env, "guests", guests);
      return json({ ok: true });
    }
    const dr = path.match(/^\/api\/admin\/rsvps\/([a-z0-9]{4,20})$/);
    if (dr && method === "DELETE") {
      const rsvps = (await load(env, "rsvps", [])).filter((x) => x.id !== dr[1]);
      await save(env, "rsvps", rsvps);
      return json({ ok: true });
    }
  }
  return json({ erro: "rota não encontrada" }, 404);
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    let path = url.pathname;
    try { path = decodeURIComponent(path); } catch {}

    // aceita variações de maiúsculas e barra final: /ConfigDosNoivos/ -> /configdosnoivos
    if (/^\/configdosnoivos\/?$/i.test(path) && path !== "/configdosnoivos") {
      return Response.redirect(new URL("/configdosnoivos", url).toString(), 301);
    }
    if (path.startsWith("/api/")) {
      if (!env.DATA) return json({ erro: "armazenamento (KV) não configurado" }, 503);
      try { return await api(req, env, path); }
      catch (e) { return json({ erro: "erro interno" }, 500); }
    }
    return env.ASSETS.fetch(req);
  },
};
