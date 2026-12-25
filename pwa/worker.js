/**
 * Trabalha por trás de cada aplicativo (um para /autonomo, outro para /empresa).
 *
 * Atualização: cada publicação muda VERSION. O aparelho percebe, baixa tudo em
 *   segundo plano e assume; quem recarrega a tela na hora certa é o AppFrame.
 * Páginas: sempre da internet. Sem conexão, ou se ela demorar, a última guardada.
 * Arquivos de /_next/static: o nome muda com o conteúdo, então valem os guardados.
 * /api e dados da pessoa nunca são guardados aqui.
 * Avisos: chegam mesmo com o aplicativo fechado (textos em lib/push/messages.js).
 * Em desenvolvimento a versão é "dev": só os avisos funcionam, nada é guardado.
 */
const VERSION = "__VERSAO__";
const DEV = VERSION === "dev";
const AREA = new URL(self.registration.scope).pathname.split("/")[1];
const PREFIX = `ponto-${AREA}-`;
const CACHE = PREFIX + VERSION;
const OFFLINE = "/sem-internet.html";
const SLOW = 4000;
const PAGES = {
  autonomo: ["", "/entrar", "/cadastro", "/missoes", "/ganhos", "/perfil", "/configuracoes", "/documentos", "/pausa", "/camiseta", "/comunidade", "/regras"],
  empresa: ["", "/entrar", "/cadastro", "/missoes", "/nova", "/faturas", "/conta", "/configuracoes", "/documentos", "/regras"],
}[AREA].map((p) => `/${AREA}${p}`);
const FILES = /\/_next\/static\/[\w\-./%()[\]~@]+?\.(?:js|css|woff2)/g;

async function save() {
  const cache = await caches.open(CACHE);
  const files = new Set([`/icones/${AREA}-192.png`, "/icon.svg"]);
  await cache.add(new Request(OFFLINE, { cache: "reload" }));
  await Promise.all(PAGES.map(async (url) => {
    const res = await fetch(url, { cache: "reload" });
    if (!res.ok || res.redirected) return;
    await cache.put(url, res.clone());
    ((await res.text()).match(FILES) || []).forEach((f) => files.add(f));
  }));
  // O que não mudou de uma versão para a outra é copiado, sem gastar internet.
  await Promise.allSettled([...files].map(async (f) => {
    const old = await caches.match(f);
    return old ? cache.put(f, old) : cache.add(f);
  }));
}
/** Fica a versão atual e a anterior, para a tela que ainda está aberta não perder arquivos. */
async function clean() {
  const old = (await caches.keys()).filter((n) => n.startsWith(PREFIX) && n !== CACHE);
  await Promise.all(old.slice(0, -1).map((n) => caches.delete(n)));
  await self.clients.claim();
}

async function page(request) {
  const { pathname } = new URL(request.url);
  const cache = await caches.open(CACHE);
  const net = fetch(request, { cache: "no-cache" }).then((res) => {
    if (res.ok && res.type === "basic" && !res.redirected) cache.put(pathname, res.clone());
    return res;
  });
  const kept = (await cache.match(pathname)) || (await caches.match(pathname));
  if (!kept) return net.catch(() => caches.match(OFFLINE));
  net.catch(() => {});
  return Promise.race([net, new Promise((r) => setTimeout(r, SLOW, null))]).then((res) => res || kept, () => kept);
}
async function file(request) {
  const kept = await caches.match(request);
  if (kept) return kept;
  const res = await fetch(request);
  if (res.ok) (await caches.open(CACHE)).put(request, res.clone());
  return res;
}

self.addEventListener("install", (e) => e.waitUntil((DEV ? Promise.resolve() : save()).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(clean()));
if (!DEV) self.addEventListener("fetch", (e) => {
  const { request } = e;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (request.mode === "navigate") e.respondWith(page(request));
  else if (/^\/(_next\/static|icones)\/|^\/icon\.svg$/.test(url.pathname)) e.respondWith(file(request));
});

/**
 * Todo push mostra um aviso, mesmo se a mensagem vier estragada: o iPhone corta
 * os avisos de quem recebe um e não mostra nada.
 */
self.addEventListener("push", (e) => {
  let n = {};
  let extra = {};
  try { const d = e.data.json(); n = d.notification || {}; extra = d.ponto || {}; } catch {}
  const count = Number(n.app_badge);
  e.waitUntil(Promise.all([
    self.registration.showNotification(n.title || "Ponto União", {
      body: n.body || "Você tem um aviso novo.", lang: "pt-BR", dir: "ltr", tag: n.tag || AREA, renotify: true,
      icon: `/icones/${AREA}-192.png`, badge: "/icones/aviso-96.png", timestamp: Date.now(),
      data: { url: n.navigate }, ...(extra.action && { actions: [{ action: "abrir", title: extra.action }] }),
    }),
    count > 0 && self.navigator.setAppBadge?.(count).catch(() => {}),
  ]));
});
/** O toque abre a tela do assunto. Com o aplicativo já aberto, usa a mesma janela; nunca sai da área. */
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const home = `${self.location.origin}/${AREA}`;
  const to = String(e.notification.data?.url || "");
  const url = to === home || to.startsWith(`${home}/`) || to.startsWith(`${home}?`) ? to : home;
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: "window" });
    const mine = all.filter((c) => new URL(c.url).pathname.split("/")[1] === AREA);
    const near = mine.find((c) => c.focused) || mine.find((c) => c.visibilityState === "visible") || mine[0];
    if (!near) return self.clients.openWindow(url);
    await near.focus().catch(() => {});
    return near.url === url ? null : near.navigate(url).catch(() => self.clients.openWindow(url));
  })());
});
/** Configurações, Aplicativo: "Guardar de novo" refaz as telas para uso sem internet. */
self.addEventListener("message", (e) => {
  if (e.data !== "guardar" || DEV) return;
  e.waitUntil(save().then(() => e.ports[0]?.postMessage("ok"), () => e.ports[0]?.postMessage("falhou")));
});
