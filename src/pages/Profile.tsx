import { ChevronRight } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";

import { api, type Goal } from "../api";
import { formatMoney } from "../format";
import { readPushState, type PushState } from "../push";
import { navigate } from "../router";
import type { Profile as ProfileData } from "../session";
import { useLoad } from "../useLoad";
import { automationStatus, type Status } from "./profile/shared";

type Props = {
  profile: ProfileData;
  onProfileChange: (profile: ProfileData) => void;
  onLogout: () => void;
  onSessionExpired: () => void;
};

const joined = new Intl.DateTimeFormat("pt-PT", { month: "long", year: "numeric" });

export function Profile({ profile, onProfileChange, onLogout, onSessionExpired }: Props) {
  const [name, setName] = useState(profile.name ?? "");
  const [editingName, setEditingName] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [push, setPush] = useState<PushState>("loading");

  const loadTokens = useCallback(() => api.apiTokens(), []);
  const tokens = useLoad(loadTokens, onSessionExpired);
  const loadEvents = useCallback(() => api.ingestEvents(), []);
  const events = useLoad(loadEvents, onSessionExpired);
  const loadSubscriptions = useCallback(() => api.subscriptions(), []);
  const subscriptions = useLoad(loadSubscriptions, onSessionExpired);
  const subscriptionCount = subscriptions.data?.items.length ?? 0;
  const loadGoals = useCallback(() => api.goals(), []);
  const goals = useLoad(loadGoals, onSessionExpired);

  useEffect(() => {
    readPushState()
      .then(({ state }) => setPush(state))
      .catch(() => setPush("unsupported"));
  }, []);

  const display = profile.name || profile.email?.split("@")[0] || "Tu";

  async function saveName(event: FormEvent) {
    event.preventDefault();
    try {
      const updated = await api.updateProfile({ name: name.trim() || null });
      onProfileChange({ ...profile, ...updated });
      setEditingName(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocorreu um erro.");
    }
  }

  return (
    <section className="profile">
      <div className="profile-head">
        <span className="avatar" aria-hidden="true">
          {display[0]?.toUpperCase()}
        </span>
        {editingName ? (
          <form className="inline-form" onSubmit={saveName}>
            <input
              value={name}
              maxLength={100}
              autoFocus
              aria-label="Nome"
              placeholder="O teu nome"
              onChange={(e) => setName(e.target.value)}
            />
            <button type="submit">Guardar</button>
            <button type="button" className="secondary" onClick={() => setEditingName(false)}>
              Cancelar
            </button>
          </form>
        ) : (
          <div className="profile-id">
            <h2>{display}</h2>
            <small className="muted block">{profile.email}</small>
            {profile.created_at && (
              <small className="muted block">
                Na Pocket desde {joined.format(new Date(profile.created_at))}
              </small>
            )}
          </div>
        )}
        {!editingName && (
          <button type="button" className="link" onClick={() => setEditingName(true)}>
            Editar
          </button>
        )}
      </div>

      {error && <p className="error">{error}</p>}

      <h2 className="menu-title">Gestão</h2>
      <div className="card menu">
        <MenuLink
          icon="🎯"
          label="Objetivos de poupança"
          detail={goalsDetail(goals.data)}
          onClick={() => navigate("/perfil/objetivos")}
        />
        <MenuLink icon="📊" label="Orçamentos" onClick={() => navigate("/orcamentos")} />
        <MenuLink
          icon="🔁"
          label="Subscrições"
          detail={
            subscriptions.data && subscriptionCount > 0
              ? `${subscriptionCount} · ${formatMoney(subscriptions.data.monthly_total)} por mês`
              : undefined
          }
          onClick={() => navigate("/perfil/subscricoes")}
        />
        <MenuLink
          icon="🔒"
          label="Privacidade e conta"
          onClick={() => navigate("/perfil/privacidade")}
        />
      </div>

      <h2 className="menu-title">Definições</h2>
      <div className="card menu">
        <MenuLink
          icon="🔔"
          label="Notificações"
          value={push === "loading" ? "" : push === "on" ? "Ligadas" : "Desligadas"}
          onClick={() => navigate("/perfil/notificacoes")}
        />
        <MenuLink
          icon="⚡"
          label="Registo automático"
          value={automationShort(automationStatus(tokens.data, events.data))}
          alert={automationStatus(tokens.data, events.data)?.tone === "alert"}
          onClick={() => navigate("/perfil/automacao")}
        />
      </div>

      <button type="button" className="secondary wide" onClick={onLogout}>
        Sair
      </button>
    </section>
  );
}

function goalsDetail(goals: Goal[] | null): string | undefined {
  if (!goals || goals.length === 0) return undefined;
  const saved = goals.reduce((sum, g) => sum + Number(g.saved_amount), 0);
  return `${goals.length} ${goals.length === 1 ? "objetivo" : "objetivos"} · ${formatMoney(saved)} poupados`;
}

function automationShort(status: Status | null): string {
  if (!status) return "";
  if (status.tone === "on") return "Ligado";
  if (status.tone === "alert") return "Por rever";
  if (status.tone === "waiting") return "À espera";
  return "Desligado";
}

function MenuLink({
  icon,
  label,
  detail,
  value,
  alert,
  onClick,
}: {
  icon: string;
  label: string;
  detail?: string;
  value?: string;
  alert?: boolean;
  onClick: () => void;
}) {
  return (
    <button type="button" onClick={onClick}>
      <span className="menu-icon" aria-hidden="true">
        {icon}
      </span>
      <span className="menu-label">
        {label}
        {detail && <small className="muted block">{detail}</small>}
      </span>
      {value !== undefined && (
        <small className={alert ? "menu-value status-alert" : "menu-value muted"}>{value}</small>
      )}
      <ChevronRight size={18} className="muted" aria-hidden="true" />
    </button>
  );
}
