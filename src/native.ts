import { Capacitor } from "@capacitor/core";
import { Preferences } from "@capacitor/preferences";
import { SplashScreen } from "@capacitor/splash-screen";
import { StatusBar, Style } from "@capacitor/status-bar";
import { SecureStoragePlugin } from "capacitor-secure-storage-plugin";

/** true dentro da app instalada pela App Store ou Google Play (Capacitor). */
export const isNative = Capacitor.isNativePlatform();

// Na app nativa o localStorage do WebView pode ser limpo pelo sistema. Estas chaves são
// guardadas também nas preferências nativas e repostas no arranque.
const PERSISTED_KEYS = ["pocket.onboarded"];

// Chaves secretas (a sessão): na app nativa ficam só no Keychain do iPhone (Keystore no
// Android) e em memória, nunca no localStorage nem nas preferências, que não são cifrados.
const SECURE_KEYS = ["finance-app.session"];
const secureCache = new Map<string, string>();

async function readKeychain(key: string): Promise<string | null> {
  try {
    return (await SecureStoragePlugin.get({ key })).value;
  } catch {
    return null; // o plugin falha quando a chave não existe
  }
}

/** Repõe o que está guardado no telemóvel antes de a app arrancar. */
export async function restoreNativeStorage(): Promise<void> {
  if (!isNative) return;
  await Promise.all([
    ...PERSISTED_KEYS.map(async (key) => {
      const { value } = await Preferences.get({ key });
      if (value !== null && localStorage.getItem(key) === null) localStorage.setItem(key, value);
    }),
    ...SECURE_KEYS.map(async (key) => {
      let value = await readKeychain(key);
      if (value === null) {
        // Versões anteriores guardavam a sessão nas preferências e no localStorage: muda-a
        // para o Keychain uma vez.
        value = (await Preferences.get({ key })).value ?? localStorage.getItem(key);
        if (value !== null) await SecureStoragePlugin.set({ key, value }).catch(() => undefined);
      }
      await Preferences.remove({ key }).catch(() => undefined);
      localStorage.removeItem(key);
      if (value !== null) secureCache.set(key, value);
    }),
  ]);
}

export function persistNative(key: string, value: string | null): void {
  if (!isNative) return;
  const done = value === null ? Preferences.remove({ key }) : Preferences.set({ key, value });
  done.catch(() => undefined);
}

/** Lê um segredo. Na web vem do localStorage; na app nativa, da cópia em memória do Keychain. */
export function readSecret(key: string): string | null {
  if (!isNative) return localStorage.getItem(key);
  return secureCache.get(key) ?? null;
}

/** Guarda (ou apaga, com null) um segredo. Pode lançar na web se não houver armazenamento. */
export function writeSecret(key: string, value: string | null): void {
  if (!isNative) {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
    return;
  }
  if (value === null) {
    secureCache.delete(key);
    SecureStoragePlugin.remove({ key }).catch(() => undefined);
  } else {
    secureCache.set(key, value);
    SecureStoragePlugin.set({ key, value }).catch(() => undefined);
  }
}

export async function setupNativeShell(): Promise<void> {
  if (!isNative) return;
  const dark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  await StatusBar.setStyle({ style: dark ? Style.Dark : Style.Light }).catch(() => undefined);
  await SplashScreen.hide().catch(() => undefined);
}
