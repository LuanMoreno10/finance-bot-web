import { useCallback, useState } from "react";

import { api, type ActiveSession } from "../../api";
import { useLoad } from "../../useLoad";
import { whenLabel } from "./shared";

/** Telemóveis e browsers com sessão aberta, para terminar a de um telemóvel perdido. */
export function Sessions({ onSessionExpired }: { onSessionExpired: () => void }) {
  const load = useCallback(() => api.sessions(), []);
  const sessions = useLoad(load, onSessionExpired);
  const [error, setError] = useState<string | null>(null);
  const others = (sessions.data ?? []).filter((s) => !s.current);

  async function end(session: ActiveSession) {
    const name = session.device ?? "este dispositivo";
    if (!window.confirm(`Terminar a sessão em ${name}? Vai ter de entrar outra vez com o email.`)) {
      return;
    }
    try {
      await api.endSession(session.id);
      sessions.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocorreu um erro.");
    }
  }

  async function endOthers() {
    if (!window.confirm("Terminar a sessão em todos os outros dispositivos?")) return;
    try {
      await api.endOtherSessions();
      sessions.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocorreu um erro.");
    }
  }

  return (
    <div className="card">
      <h2>Sessões abertas</h2>
      {error && <p className="error">{error}</p>}
      {sessions.loading && !sessions.data && <p className="muted">A carregar…</p>}
      <ul className="session-list">
        {(sessions.data ?? []).map((session) => (
          <li key={session.id}>
            <span className="session-text">
              <strong>{session.device ?? "Dispositivo desconhecido"}</strong>
              <small className="muted">
                {session.current
                  ? "Este dispositivo"
                  : session.last_used_at
                    ? `Usada ${whenLabel(session.last_used_at)}`
                    : `Entrou ${whenLabel(session.created_at)}`}
              </small>
            </span>
            {!session.current && (
              <button type="button" className="link danger-text" onClick={() => end(session)}>
                Terminar
              </button>
            )}
          </li>
        ))}
      </ul>
      {others.length > 1 && (
        <button type="button" className="secondary" onClick={endOthers}>
          Terminar todas as outras
        </button>
      )}
    </div>
  );
}
