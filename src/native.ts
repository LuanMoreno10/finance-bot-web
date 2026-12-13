import { Capacitor } from "@capacitor/core";
import { Preferences } from "@capacitor/preferences";
import { SplashScreen } from "@capacitor/splash-screen";
import { StatusBar, Style } from "@capacitor/status-bar";

/** true dentro da app instalada pela App Store ou Google Play (Capacitor). */
export const isNative = Capacitor.isNativePlatform();

// Na app nativa o localStorage do WebView pode ser limpo pelo sistema. Estas chaves são
// guardadas também nas preferências nativas e repostas no arranque.
const PERSISTED_KEYS = ["finance-app.session", "pocket.onboarded"];

export async function restoreNativeStorage(): Promise<void> {
  if (!isNative) return;
  await Promise.all(
    PERSISTED_KEYS.map(async (key) => {
      const { value } = await Preferences.get({ key });
      if (value !== null && localStorage.getItem(key) === null) localStorage.setItem(key, value);
    }),
  );
}

export function persistNative(key: string, value: string | null): void {
  if (!isNative) return;
  const done = value === null ? Preferences.remove({ key }) : Preferences.set({ key, value });
  done.catch(() => undefined);
}

export async function setupNativeShell(): Promise<void> {
  if (!isNative) return;
  const dark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  await StatusBar.setStyle({ style: dark ? Style.Dark : Style.Light }).catch(() => undefined);
  await SplashScreen.hide().catch(() => undefined);
}
