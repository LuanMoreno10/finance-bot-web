import { useCallback, useEffect, useState } from "react";

import { api } from "../../api";
import { disablePush, enablePush, readPushState, type PushState } from "../../push";
import type { Profile, ProfileChanges } from "../../session";
import { useLoad } from "../../useLoad";
import { BackToProfile, pushStatus } from "./shared";

const HINTS: Partial<Record<PushState, string>> = {
  "needs-install":
    "No iPhone, adiciona a Pocket ao ecrã principal (Partilhar › Adicionar ao ecrã principal) e abre-a por lá para ativar as notificações.",
  unsupported: "Este browser não recebe notificações.",
  denied:
    "Bloqueaste as notificações da Pocket. Ativa-as em Definições › Notificações › Pocket e volta aqui.",
};

type Preference = keyof Pick<
  Profile,
  "push_budget_alerts" | "push_monthly_summary" | "push_hide_amounts"
>;

const PREFERENCES: { key: Preference; label: string }[] = [
  { key: "push_budget_alerts", label: "Alertas de orçamento" },
  { key: "push_monthly_summary", label: "Resumo do mês" },
  { key: "push_hide_amounts", label: "Esconder valores no ecrã bloqueado" },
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

  const canToggle = state === "on" || state === "off";

  return (
    <section className="profile">
      <BackToProfile />

      <div className="card settings-card">
        <label className="setting-row main">
          <span>
            <strong>Pagamentos e entradas</strong>
            <small className={state === "on" ? "status-on block" : "muted block"}>
              {status.text}
            </small>
          </span>
          <input
            type="checkbox"
            role="switch"
            className="switch"
            checked={state === "on"}
            disabled={busy || !canToggle}
            onChange={(event) =>
              run(event.target.checked ? () => enablePush(publicKey) : disablePush)
            }
          />
        </label>
        {HINTS[state] && <p className="muted small setting-hint">{HINTS[state]}</p>}
        {PREFERENCES.map(({ key, label }) => {
          const checked = profile.data?.[key] ?? key !== "push_hide_amounts";
          return (
            <label key={key} className="setting-row">
              <span>{label}</span>
              <input
                type="checkbox"
                role="switch"
                className="switch"
                checked={checked}
                disabled={!profile.data || saving === key}
                onChange={(event) => toggle(key, event.target.checked)}
              />
            </label>
          );
        })}
      </div>

      {state === "on" && (
        <button type="button" className="link test-link" onClick={test}>
          Enviar notificação de teste
        </button>
      )}
      {note && <p className="muted small">{note}</p>}
    </section>
  );
}
