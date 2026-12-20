// Service worker da Pocket: abre a app sem rede e acelera os arranques.
// Só guarda ficheiros da própria app; os pedidos à API (outro domínio) nunca são guardados.
const CACHE = "pocket-v4";
const SHELL = ["./", "./index.html", "./manifest.webmanifest", "./icon.svg"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  // Abrir a app: primeiro a rede, para nunca abrir uma versão antiga que pede ficheiros que
  // já não existem no servidor (ecrã em branco depois de uma atualização). Se a rede não
  // responder em 3 s, ou não houver rede, abre a versão guardada.
  const isAppShell =
    request.mode === "navigate" &&
    (url.pathname.endsWith("/") || url.pathname.endsWith("/index.html"));
  if (isAppShell) {
    const fresh = fetch(request, { cache: "no-store" }).then((response) => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE).then((cache) => cache.put("./index.html", copy));
      }
      return response;
    });
    const cached = () => caches.match("./index.html");
    const timeout = new Promise((resolve) => setTimeout(resolve, 3000)).then(cached);
    event.respondWith(
      Promise.race([fresh.catch(cached), timeout]).then(
        (response) => response || fresh.catch(() => Response.error()),
      ),
    );
    return;
  }

  // Outras páginas (ex.: privacidade.html): rede primeiro, cópia guardada se não houver rede.
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => caches.match(request)));
    return;
  }

  event.respondWith(
    caches.match(request).then(
      (cached) =>
        cached ||
        fetch(request).then((response) => {
          if (response.ok && url.pathname.includes("/assets/")) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        }),
    ),
  );
});

// Notificações push enviadas pela API (cada pagamento ou entrada de dinheiro).
self.addEventListener("push", (event) => {
  let message = {};
  try {
    message = event.data ? event.data.json() : {};
  } catch {
    message = { body: event.data ? event.data.text() : "" };
  }
  event.waitUntil(
    self.registration.showNotification(message.title || "Pocket", {
      body: message.body || "",
      tag: message.tag,
      icon: "./icon-192.png",
      badge: "./icon-192.png",
      data: { url: message.url || "" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL("./" + (event.notification.data?.url || ""), self.registration.scope).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
      const open = windows.find((client) => client.url.startsWith(self.registration.scope));
      if (open) return open.navigate(target).then((client) => (client || open).focus());
      return self.clients.openWindow(target);
    }),
  );
});
