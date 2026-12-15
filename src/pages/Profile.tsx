import { ChevronRight } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";

import { api } from "../api";
import { formatMoney } from "../format";
import { readPushState, type PushState } from "../push";
import { navigate } from "../router";
import type { Profile as ProfileData } from "../session";
import { useLoad } from "../useLoad";
import { automationStatus, pushStatus, type Status } from "./profile/shared";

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

      <div className="card links-panel">
        <h2>Ligações</h2>
        <StatusRow
          label="Registo automático"
          detail="Apple Pay no iPhone, notificações do banco no Android"
          status={automationStatus(tokens.data, events.data)}
          onClick={() => navigate("/perfil/automacao")}
        />
        <StatusRow
          label="Notificações"
          detail="Um aviso a cada pagamento ou entrada"
          status={pushStatus(push)}
          onClick={() => navigate("/perfil/notificacoes")}
        />
      </div>

      <div className="card menu">
        <MenuLink label="Os meus cartões" onClick={() => navigate("/cartoes")} />
        <MenuLink label="Orçamentos mensais" onClick={() => navigate("/orcamentos")} />
        <MenuLink
          label="Subscrições"
          detail={
            subscriptions.data && subscriptionCount > 0
              ? `${subscriptionCount} · ${formatMoney(subscriptions.data.monthly_total)} por mês`
              : undefined
          }
          onClick={() => navigate("/perfil/subscricoes")}
        />
        <MenuLink label="Privacidade e conta" onClick={() => navigate("/perfil/privacidade")} />
      </div>

      <button type="button" className="secondary wide" onClick={onLogout}>
        Sair
      </button>
    </section>
  );
}

function StatusRow({
  label,
  detail,
  status,
  onClick,
}: {
  label: string;
  detail: string;
  status: Status | null;
  onClick: () => void;
}) {
  return (
    <button type="button" className="status-row" onClick={onClick}>
      <span className={`status-dot ${status?.tone ?? "waiting"}`} aria-hidden="true" />
      <span className="status-text">
        <strong>{label}</strong>
        <small
          className={
            status?.tone === "on"
              ? "status-on"
              : status?.tone === "alert"
                ? "status-alert"
                : "muted"
          }
        >
          {status?.text ?? "A verificar…"}
        </small>
        <small className="muted">{detail}</small>
      </span>
      <ChevronRight size={18} className="muted" aria-hidden="true" />
    </button>
  );
}

function MenuLink({
  label,
  detail,
  onClick,
}: {
  label: string;
  detail?: string;
  onClick: () => void;
}) {
  return (
    <button type="button" onClick={onClick}>
      <span>
        {label}
        {detail && <small className="muted block">{detail}</small>}
      </span>
      <ChevronRight size={18} className="muted" aria-hidden="true" />
    </button>
  );
}
