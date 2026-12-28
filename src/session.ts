import { readSecret, writeSecret } from "./native";

export type Profile = {
  id: number;
  email: string | null;
  name: string | null;
  created_at?: string | null;
  push_hide_amounts?: boolean;
  push_budget_alerts?: boolean;
  push_monthly_summary?: boolean;
};

export type ProfileChanges = Partial<
  Pick<Profile, "name" | "push_hide_amounts" | "push_budget_alerts" | "push_monthly_summary">
>;

export type Session = { accessToken: string; expiresAt: string; user: Profile };

const KEY = "finance-app.session";
export const CACHE_PREFIX = "pocket.cache:";

function clearCache(): void {
  Object.keys(localStorage)
    .filter((key) => key.startsWith(CACHE_PREFIX))
    .forEach((key) => localStorage.removeItem(key));
}

export function loadSession(): Session | null {
  try {
    const raw = readSecret(KEY);
    if (!raw) {
      clearCache();
      return null;
    }
    const session = JSON.parse(raw) as Session;
    if (new Date(session.expiresAt).getTime() <= Date.now()) {
      // Sem sessão, os movimentos guardados para abrir depressa também não ficam no telemóvel.
      clearSession();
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
    if (loadSession()?.user.id !== session.user.id) clearCache();
    writeSecret(KEY, value);
  } catch {
    // Sem armazenamento (ex.: navegação privada): a sessão dura só enquanto a página estiver aberta.
  }
}

export function clearSession(): void {
  try {
    writeSecret(KEY, null);
    clearCache();
  } catch {
    // ignorado
  }
}
