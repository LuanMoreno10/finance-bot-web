import { persistNative } from "./native";

export type Profile = {
  id: number;
  household_id: number;
  email: string | null;
  name: string | null;
  phone_number: string | null;
  created_at?: string | null;
};

export type Session = { accessToken: string; expiresAt: string; user: Profile };

const KEY = "finance-app.session";

export function loadSession(): Session | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const session = JSON.parse(raw) as Session;
    if (new Date(session.expiresAt).getTime() <= Date.now()) {
      localStorage.removeItem(KEY);
      return null;
    }
    return session;
  } catch {
    return null;
  }
}

export function saveSession(session: Session): void {
  try {
    const value = JSON.stringify(session);
    localStorage.setItem(KEY, value);
    persistNative(KEY, value);
  } catch {
    // Sem armazenamento (ex.: navegação privada): a sessão dura só enquanto a página estiver aberta.
  }
}

export function clearSession(): void {
  try {
    localStorage.removeItem(KEY);
    persistNative(KEY, null);
  } catch {
    // ignorado
  }
}
