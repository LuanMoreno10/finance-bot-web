import { useCallback, useEffect, useState } from "react";

import { api } from "../../api";
import { isNative } from "../../native";
import { disablePush, enablePush, readPushState, type PushState } from "../../push";
import type { Profile, ProfileChanges } from "../../session";
import { useLoad } from "../../useLoad";
import { BackToProfile, pushStatus } from "./shared";

const HINTS: Partial<Record<PushState, string>> = {
  "needs-install":
    "No iPhone, adiciona a Pocket ao ecrã principal (Partilhar › Adicionar ao ecrã principal) e abre-a por lá para ativar as notificações.",
  unsupported: "Este browser não recebe notificações.",
  "server-off": isNative
    ? "As notificações desta app ainda não estão ligadas no servidor."
    : "As notificações ainda não estão ligadas no servidor.",
  denied:
    "Bloqueaste as notificações da Pocket. Ativa-as em Definições › Notificações › Pocket e volta aqui.",
};

type Preference = keyof Pick<
  Profile,
  "push_budget_alerts" | "push_monthly_summary" | "push_hide_amounts"
>;

const PREFERENCES: { key: Preference; label: string; detail: string }[] = [
  {
    key: "push_budget_alerts",
    label: "Alertas de orçamento",
    detail: "Quando chegas aos 80 % e quando passas o orçamento de uma categoria.",
  },
  {
    key: "push_monthly_summary",
    label: "Resumo do mês",
    detail: "No dia 1: quanto gastaste, a comparação com o mês anterior e o que mais subiu.",
  },
  {
    key: "push_hide_amounts",
    label: "Esconder valores",
    detail: "O ecrã bloqueado não mostra quanto nem onde pagaste.",
  },
];

type Props = {
  onProfileChange: (profile: Profile) => void;
  onSessionExpired: () => void;
};

export function Notifications({ onProfileChange, onSessionExpired }: Props) {
  const [state, setState] = useState<PushState>("loading");
  const [publicKey, setPublicKey] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const loadProfile = useCallback(() => api.profile(), []);
  const profile = useLoad(loadProfile, onSessionExpired);
  const [saving, setSaving] = useState<Preference | null>(null);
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

  async function toggle(key: Preference, value: boolean) {
    setSaving(key);
    try {
      const changes: ProfileChanges = { [key]: value };
      const updated = await api.updateProfile(changes);
      profile.reload();
      onProfileChange(updated);
    } catch (err) {
      setNote(err instanceof Error ? err.message : "Não foi possível guardar.");
    } finally {
      setSaving(null);
    }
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
        {state === "off" && (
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

      <div className="card">
        <h2>O que recebes</h2>
        <ul className="toggle-list">
          {PREFERENCES.map(({ key, label, detail }) => {
            const checked = profile.data?.[key] ?? key !== "push_hide_amounts";
            return (
              <li key={key}>
                <label>
                  <span>
                    <strong>{label}</strong>
                    <small className="muted block">{detail}</small>
                  </span>
                  <input
                    type="checkbox"
                    role="switch"
                    className="switch"
                    checked={checked}
                    disabled={!profile.data || saving === key}
                    onChange={(event) => toggle(key, event.target.checked)}
                  />
                </label>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
