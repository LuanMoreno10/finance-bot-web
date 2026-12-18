// Estado da sincronização com a API, para a app dizer se os dados são de agora ou guardados.
import { useSyncExternalStore } from "react";

export type SyncState = { pending: number; lastSync: number | null; offline: boolean };

const LAST_SYNC_KEY = "pocket.lastSync";

function readLastSync(): number | null {
  try {
    const raw = localStorage.getItem(LAST_SYNC_KEY);
    return raw ? Number(raw) : null;
  } catch {
    return null;
  }
}

let state: SyncState = { pending: 0, lastSync: readLastSync(), offline: !navigator.onLine };
const listeners = new Set<() => void>();

function set(next: Partial<SyncState>) {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
}

export class OfflineError extends Error {}

/** Conta um pedido de leitura: enquanto houver algum a decorrer, a app mostra "A sincronizar". */
export async function trackSync<T>(work: Promise<T>): Promise<T> {
  set({ pending: state.pending + 1 });
  try {
    const result = await work;
    const now = Date.now();
    try {
      localStorage.setItem(LAST_SYNC_KEY, String(now));
    } catch {
      // ignorado
    }
    set({ pending: state.pending - 1, lastSync: now, offline: false });
    return result;
  } catch (err) {
    set({ pending: state.pending - 1, offline: err instanceof OfflineError || state.offline });
    throw err;
  }
}

window.addEventListener("offline", () => set({ offline: true }));
window.addEventListener("online", () => set({ offline: false }));

export function useSyncStatus(): SyncState {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state,
  );
}
