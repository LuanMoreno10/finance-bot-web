import { useCallback, useEffect, useState } from "react";

import { SessionExpiredError, type CachedPromise } from "./api";
import { OfflineError } from "./sync";

export function useLoad<T>(load: () => Promise<T>, onSessionExpired: () => void) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Devolve a promessa para quem quer saber quando acabou (ex.: botão "verificar").
  const reload = useCallback((): Promise<void> => {
    setError(null);
    const promise: CachedPromise<T> = load();
    // Mostra já a última resposta guardada e atualiza quando a API responder.
    const cached = promise.cached;
    const hasCached = cached !== undefined;
    if (hasCached) {
      setData(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }
    return promise
      .then(setData)
      .catch((err: unknown) => {
        if (err instanceof SessionExpiredError) onSessionExpired();
        // Sem rede mas com dados guardados: a barra de sincronização já o diz.
        else if (err instanceof OfflineError && hasCached) return;
        else setError(err instanceof Error ? err.message : "Ocorreu um erro.");
      })
      .finally(() => setLoading(false));
  }, [load, onSessionExpired]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { data, error, loading, reload };
}
