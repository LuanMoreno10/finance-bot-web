// Notificações push da Pocket.
// - Web Push: no iPhone só com a app adicionada ao ecrã principal (iOS 16.4 ou mais recente);
//   no Android e no computador funcionam no browser.
// - App das lojas: notificações nativas, em nativePush.ts.
import { api } from "./api";
import { isNative } from "./native";
import { disableNative, enableNative, readNativeState, refreshNative } from "./nativePush";

export type PushState =
  "loading" | "needs-install" | "unsupported" | "server-off" | "denied" | "off" | "on";

const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);

function isInstalled(): boolean {
  const nav = navigator as Navigator & { standalone?: boolean };
  return nav.standalone === true || window.matchMedia("(display-mode: standalone)").matches;
}

function browserSupportsPush(): boolean {
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

async function registration(): Promise<ServiceWorkerRegistration | null> {
  if (!("serviceWorker" in navigator)) return null;
  const existing = await navigator.serviceWorker.getRegistration();
  return existing ?? navigator.serviceWorker.register("./sw.js");
}

function keyToBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const padded = (base64url + "=".repeat((4 - (base64url.length % 4)) % 4))
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const raw = atob(padded);
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

export async function readPushState(): Promise<{ state: PushState; publicKey: string | null }> {
  if (isNative) return { state: await readNativeState(), publicKey: null };
  if (!browserSupportsPush()) {
    return { state: isIOS && !isInstalled() ? "needs-install" : "unsupported", publicKey: null };
  }
  const status = await api.pushStatus();
  if (!status.enabled || !status.public_key) return { state: "server-off", publicKey: null };
  if (Notification.permission === "denied")
    return { state: "denied", publicKey: status.public_key };

  const reg = await registration();
  const subscription = await reg?.pushManager.getSubscription();
  return { state: subscription ? "on" : "off", publicKey: status.public_key };
}

export async function enablePush(publicKey: string | null): Promise<PushState> {
  if (isNative) return enableNative();
  if (!publicKey) return "server-off";
  const permission = await Notification.requestPermission();
  if (permission !== "granted") return permission === "denied" ? "denied" : "off";

  const reg = await registration();
  if (!reg) return "unsupported";
  await navigator.serviceWorker.ready;
  let subscription = await reg.pushManager.getSubscription();
  if (!subscription) {
    subscription = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: keyToBytes(publicKey),
    });
  }
  await api.savePushSubscription(subscription.toJSON());
  return "on";
}

export async function disablePush(): Promise<PushState> {
  if (isNative) return disableNative();
  const reg = await registration();
  const subscription = await reg?.pushManager.getSubscription();
  if (subscription) {
    await api.removePushSubscription(subscription.endpoint).catch(() => undefined);
    await subscription.unsubscribe();
  }
  return "off";
}

/**
 * Regista outra vez este dispositivo, se já tinha as notificações ligadas. A API associa-o à
 * sessão atual: terminar a sessão de um telemóvel perdido desliga-lhe também as notificações.
 */
export async function refreshPush(): Promise<void> {
  if (isNative) return refreshNative();
  if (!browserSupportsPush() || Notification.permission !== "granted") return;
  const reg = await navigator.serviceWorker.getRegistration();
  const subscription = await reg?.pushManager.getSubscription();
  if (subscription) await api.savePushSubscription(subscription.toJSON());
}
