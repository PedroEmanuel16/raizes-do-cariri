// Guarda o que já foi aberto. Tenta a internet primeiro; sem ela, usa a cópia.
const CACHE = "raizes-v1";
const BASE = ["index.html", "obra.html", "css/estilo.css", "js/config.js", "js/dados.js", "js/comum.js", "js/inicio.js", "js/obra.js",
  "fontes/bevan-400.woff2", "fontes/atkinson-hyperlegible-400.woff2", "fontes/atkinson-hyperlegible-700.woff2", "img/capa.svg", "img/mandacaru.svg", "dados/copia.json"];
self.addEventListener("install", (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(BASE)).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((k) => k.startsWith("raizes-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const r = e.request, u = new URL(r.url);
  // Nunca guarda pedidos do painel (têm Authorization).
  if (r.method !== "GET" || r.headers.has("authorization") || !u.protocol.startsWith("http")) return;
  const proprio = u.origin === location.origin;
  const publico = u.pathname.startsWith("/rest/v1/") || u.pathname.startsWith("/storage/v1/object/public/");
  if (!proprio && !publico) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    // As páginas de obra têm o mesmo HTML; muda só o ?c=
    const chave = proprio && r.mode === "navigate" ? u.origin + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname) : r;
    try {
      const n = await fetch(r);
      if (n.ok || n.type === "opaque") e.waitUntil(c.put(chave, n.clone()).catch(() => {}));
      return n;
    } catch (erro) {
      const g = await c.match(chave, { ignoreVary: true });
      if (g) return g;
      throw erro;
    }
  })());
});
