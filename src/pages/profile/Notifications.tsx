import { useEffect, useState } from "react";

import { api } from "../../api";
import { disablePush, enablePush, readPushState, type PushState } from "../../push";
import { BackToProfile, pushStatus } from "./shared";

const HINTS: Partial<Record<PushState, string>> = {
  native: "Na app instalada pela App Store as notificações chegam numa próxima versão.",
  "needs-install":
    "No iPhone, adiciona a Pocket ao ecrã principal (Partilhar › Adicionar ao ecrã principal) e abre-a por lá para ativar as notificações.",
  unsupported: "Este browser não recebe notificações.",
  "server-off": "As notificações ainda não estão ligadas no servidor.",
  denied:
    "Bloqueaste as notificações da Pocket. Ativa-as em Definições › Notificações › Pocket e volta aqui.",
};

export function Notifications() {
  const [state, setState] = useState<PushState>("loading");
  const [publicKey, setPublicKey] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const status = pushStatus(state);

  useEffect(() => {
    readPushState()
      .then(({ state, publicKey }) => {
        setState(state);
        setPublicKey(publicKey);
      })
      .catch(() => setState("unsupported"));
  }, []);

  async function run(action: () => Promise<PushState>) {
    setBusy(true);
    setNote(null);
    try {
      setState(await action());
    } catch (err) {
      setNote(err instanceof Error ? err.message : "Não foi possível ativar as notificações.");
    } finally {
      setBusy(false);
    }
  }

  async function test() {
    setNote(null);
    const result = await api.testPush().catch(() => ({ delivered: 0 }));
    setNote(
      result.delivered
        ? "Notificação enviada. Deve aparecer em poucos segundos."
        : "A notificação não foi enviada. Desliga e volta a ligar as notificações.",
    );
  }

  return (
    <section className="profile">
      <BackToProfile />
      <p className="muted intro">
        A Pocket avisa-te sempre que pagas ou recebes dinheiro num cartão ligado.
      </p>

      <div className={`status-banner ${status.tone}`}>
        <span className="status-dot" aria-hidden="true" />
        <strong>{status.text}</strong>
      </div>

      <div className="card">
        {HINTS[state] && <p className="muted">{HINTS[state]}</p>}
        {state === "off" && publicKey && (
          <button type="button" disabled={busy} onClick={() => run(() => enablePush(publicKey))}>
            Ativar notificações
          </button>
        )}
        {state === "on" && (
          <div className="actions start">
            <button type="button" onClick={test}>
              Enviar notificação de teste
            </button>
            <button
              type="button"
              className="secondary"
              disabled={busy}
              onClick={() => run(disablePush)}
            >
              Desligar
            </button>
          </div>
        )}
        {note && <p className="muted">{note}</p>}
      </div>
    </section>
  );
}
