import { useEffect, useState } from "react";

import { useSyncStatus } from "../sync";

const time = new Intl.DateTimeFormat("pt-PT", { hour: "2-digit", minute: "2-digit" });

function since(lastSync: number, now: number): string {
  const minutes = Math.floor((now - lastSync) / 60_000);
  if (minutes < 1) return "agora";
  if (minutes < 60) return `há ${minutes} min`;
  return `às ${time.format(lastSync)}`;
}

/** Diz se os números no ecrã são de agora, estão a atualizar ou são os guardados. */
export function SyncPill() {
  const { pending, lastSync, offline } = useSyncStatus();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  let tone = "ok";
  let text = lastSync ? `Atualizado ${since(lastSync, now)}` : "";
  if (offline) {
    tone = "offline";
    text = lastSync ? `Sem ligação · guardado ${since(lastSync, now)}` : "Sem ligação";
  } else if (pending > 0) {
    tone = "syncing";
    text = "A sincronizar…";
  }
  if (!text) return null;

  return (
    <span className={`sync-pill ${tone}`} role="status" aria-live="polite">
      <span className="sync-dot" aria-hidden="true" />
      {text}
    </span>
  );
}
