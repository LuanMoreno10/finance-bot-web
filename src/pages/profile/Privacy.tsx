import { useState } from "react";

import { api } from "../../api";
import { Sessions } from "./Sessions";
import { BackToProfile } from "./shared";

type Props = { onLogout: () => void; onSessionExpired: () => void };

export function Privacy({ onLogout, onSessionExpired }: Props) {
  const [error, setError] = useState<string | null>(null);

  async function exportData() {
    try {
      const data = await api.exportData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `pocket-dados-${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocorreu um erro.");
    }
  }

  async function logoutEverywhere() {
    if (!window.confirm("Terminar a sessão em todos os dispositivos, incluindo este?")) return;
    await api.logoutEverywhere().catch(() => undefined);
    onLogout();
  }

  async function deleteAccount() {
    if (
      !window.confirm(
        "Apagar a tua conta? Os teus movimentos, cartões e orçamentos são apagados para sempre.",
      )
    ) {
      return;
    }
    try {
      await api.deleteAccount();
      onLogout();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocorreu um erro.");
    }
  }

  return (
    <section className="profile">
      <BackToProfile />
      {error && <p className="error">{error}</p>}

      <Sessions onSessionExpired={onSessionExpired} />

      <div className="card menu">
        <button type="button" onClick={exportData}>
          <span>
            Exportar os meus dados
            <small className="muted block">Um ficheiro com movimentos, cartões e orçamentos.</small>
          </span>
          <span aria-hidden="true">↓</span>
        </button>
        <button type="button" onClick={logoutEverywhere}>
          <span>
            Terminar sessão em todos os dispositivos
            <small className="muted block">Vais ter de entrar outra vez com o email.</small>
          </span>
        </button>
      </div>

      <div className="card menu">
        <button type="button" className="danger-text" onClick={deleteAccount}>
          <span>
            Apagar a minha conta
            <small className="muted block">Apaga tudo para sempre. Não dá para desfazer.</small>
          </span>
        </button>
      </div>
    </section>
  );
}
