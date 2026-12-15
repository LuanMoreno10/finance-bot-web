// Notificações na app das lojas: APNs no iPhone e Firebase Cloud Messaging no Android.
// O sistema dá um token a este telemóvel; a Pocket guarda-o na API para lhe enviar avisos.
import { Capacitor } from "@capacitor/core";
import { Preferences } from "@capacitor/preferences";
import { PushNotifications, type Token } from "@capacitor/push-notifications";

import { api } from "./api";
import { isNative } from "./native";
import { navigate } from "./router";

const TOKEN_KEY = "pocket.device-token";
const platform = Capacitor.getPlatform() as "ios" | "android" | "web";

async function savedToken(): Promise<string | null> {
  return (await Preferences.get({ key: TOKEN_KEY })).value;
}

async function sendToken(token: string): Promise<void> {
  if (platform === "web") return;
  await api.registerDevice(platform, token);
  await Preferences.set({ key: TOKEN_KEY, value: token });
}

/** No arranque: abrir o ecrã certo ao tocar numa notificação e manter o token atualizado. */
export function initNativePush(): void {
  if (!isNative) return;
  PushNotifications.addListener("pushNotificationActionPerformed", ({ notification }) => {
    const url = notification.data?.url;
    if (typeof url === "string" && url.startsWith("#/")) navigate(url.slice(1));
  });
  // O sistema pode trocar o token (reinstalação, restauro do telemóvel): voltar a enviá-lo.
  PushNotifications.addListener("registration", ({ value }: Token) => {
    sendToken(value).catch(() => undefined);
  });
  PushNotifications.checkPermissions()
    .then(async ({ receive }) => {
      if (receive === "granted" && (await savedToken())) await PushNotifications.register();
    })
    .catch(() => undefined);
}

export type NativeState = "server-off" | "denied" | "off" | "on";

export async function readNativeState(): Promise<NativeState> {
  const status = await api.pushStatus();
  const configured = platform === "ios" ? status.ios : status.android;
  if (!configured) return "server-off";
  const { receive } = await PushNotifications.checkPermissions();
  if (receive === "denied") return "denied";
  return receive === "granted" && (await savedToken()) ? "on" : "off";
}

/** Pede autorização, regista o telemóvel e espera pelo token (no máximo 15 segundos). */
export async function enableNative(): Promise<NativeState> {
  let { receive } = await PushNotifications.checkPermissions();
  if (receive === "prompt" || receive === "prompt-with-rationale") {
    receive = (await PushNotifications.requestPermissions()).receive;
  }
  if (receive !== "granted") return receive === "denied" ? "denied" : "off";

  const token = await new Promise<string>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error("O telemóvel não respondeu. Tenta outra vez.")),
      15000,
    );
    PushNotifications.addListener("registration", ({ value }) => {
      clearTimeout(timer);
      resolve(value);
    });
    PushNotifications.addListener("registrationError", ({ error }) => {
      clearTimeout(timer);
      reject(new Error(error || "Não foi possível ligar as notificações."));
    });
    PushNotifications.register().catch(reject);
  });
  await sendToken(token);
  return "on";
}

export async function disableNative(): Promise<NativeState> {
  const token = await savedToken();
  if (token) await api.removeDevice(token).catch(() => undefined);
  await Preferences.remove({ key: TOKEN_KEY });
  await PushNotifications.unregister().catch(() => undefined);
  return "off";
}

/** Ao sair da conta: este telemóvel deixa de receber os avisos desta pessoa. */
export async function forgetNativeDevice(): Promise<void> {
  if (!isNative) return;
  await disableNative().catch(() => undefined);
}
