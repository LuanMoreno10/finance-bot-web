import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { wakeApi } from "./api";
import { App } from "./App";
import { isNative, restoreNativeStorage, setupNativeShell } from "./native";
import { initNativePush } from "./nativePush";
import "./styles.css";

async function start() {
  // Começa a acordar a API logo, enquanto a app mostra os dados guardados.
  wakeApi();
  await restoreNativeStorage().catch(() => undefined);
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
  setupNativeShell();
  initNativePush();
}

start();

// O service worker só faz sentido na versão web; na app nativa os ficheiros já estão no telemóvel.
if (import.meta.env.PROD && !isNative && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => undefined);
  });
}
