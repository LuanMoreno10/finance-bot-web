import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { wakeApi } from "./api";
import { App } from "./App";
import { isNative, restoreNativeStorage, setupNativeShell } from "./native";
import { initNativePush } from "./nativePush";
import { hasSeenOnboarding } from "./onboarding";
import "./styles.css";

// Depois de uma atualização, a versão guardada pelo service worker pode pedir ecrãs (ficheiros
// em assets/) que já não existem no servidor, e a app ficava em branco. Quando isso acontece,
// apagamos a cópia guardada e recarregamos uma vez, já com a versão nova.
const RELOAD_KEY = "pocket.reloadedAt";
window.addEventListener("vite:preloadError", (event) => {
  const last = Number(sessionStorage.getItem(RELOAD_KEY) ?? 0);
  if (Date.now() - last < 10_000) return; // já tentámos há pouco: não entrar em ciclo
  event.preventDefault();
  sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  const clear =
    "caches" in window
      ? caches.keys().then((keys) => Promise.all(keys.map((key) => caches.delete(key))))
      : Promise.resolve();
  clear.catch(() => undefined).finally(() => window.location.reload());
});

async function start() {
  // Começa a acordar a API logo, enquanto a app mostra os dados guardados.
  wakeApi();
  await restoreNativeStorage().catch(() => undefined);
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
  hideSplash();
  setupNativeShell();
  initNativePush();
}

// O ecrã de arranque (logótipo e slogan) fica tempo para se ver: 2,5 s na primeira abertura e
// 1,8 s nas seguintes. Um toque fecha-o mais cedo, para quem tem pressa.
const SPLASH_FIRST_MS = 2500;
const SPLASH_MS = 1800;

function hideSplash() {
  const splash = document.getElementById("splash");
  if (!splash) return;
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    splash.classList.add("hide");
    window.setTimeout(() => splash.remove(), 300);
  };
  const minimum = hasSeenOnboarding() ? SPLASH_MS : SPLASH_FIRST_MS;
  window.setTimeout(close, Math.max(0, minimum - performance.now()));
  splash.addEventListener("click", close, { once: true });
}

start();

// O service worker só faz sentido na versão web; na app nativa os ficheiros já estão no telemóvel.
if (import.meta.env.PROD && !isNative && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => undefined);
  });
}
