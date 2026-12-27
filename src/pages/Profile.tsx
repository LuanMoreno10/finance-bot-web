import {
  Bell,
  ChevronRight,
  Landmark,
  ShieldCheck,
  Target,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";

import { api, type BankOverview } from "../api";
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

export function Profile({ profile, onProfileChange, onLogout, onSessionExpired }: Props) {
  const [name, setName] = useState(profile.name ?? "");
  const [editingName, setEditingName] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [push, setPush] = useState<PushState>("loading");

  const loadTokens = useCallback(() => api.apiTokens(), []);
  const tokens = useLoad(loadTokens, onSessionExpired);
  const loadEvents = useCallback(() => api.ingestEvents(), []);
  const events = useLoad(loadEvents, onSessionExpired);

  const loadBank = useCallback(() => api.bank(), []);
  const bank = useLoad(loadBank, onSessionExpired);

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

  const automation = automationStatus(tokens.data, events.data);
  const initials = display
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <section className="profile">
      <div className="profile-head">
        <span className="avatar" aria-hidden="true">
          {initials}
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
          <>
            <h2>{display}</h2>
            <small className="muted">{profile.email}</small>
            <button type="button" className="pill-button" onClick={() => setEditingName(true)}>
              Editar perfil
            </button>
          </>
        )}
      </div>

      {error && <p className="error">{error}</p>}

      <div className="card menu">
        <MenuLink
          Icon={Zap}
          label="Registo automático"
          value={automationShort(automation)}
          tone={
            automation?.tone === "on" ? "on" : automation?.tone === "alert" ? "alert" : undefined
          }
          onClick={() => navigate("/perfil/automacao")}
        />
        <MenuLink
          Icon={Landmark}
          label="Conta bancária"
          value={bankShort(bank.data)}
          tone={
            bank.data?.connections.some((c) => c.status === "expired")
              ? "alert"
              : bank.data?.connections.length
                ? "on"
                : undefined
          }
          onClick={() => navigate("/perfil/banco")}
        />
        <MenuLink
          Icon={Bell}
          label="Notificações"
          value={push === "loading" ? "" : push === "on" ? "Ativas" : "Desligadas"}
          onClick={() => navigate("/perfil/notificacoes")}
        />
        <MenuLink
          Icon={Target}
          label="Orçamentos e objetivos"
          onClick={() => navigate("/orcamentos")}
        />
        <MenuLink
          Icon={ShieldCheck}
          label="Privacidade e dados"
          onClick={() => navigate("/perfil/privacidade")}
        />
      </div>

      <button type="button" className="logout-button" onClick={onLogout}>
        Terminar sessão
      </button>
      <small className="muted app-version">Pocket · Feito em Portugal</small>
    </section>
  );
}

function bankShort(bank: BankOverview | null): string {
  if (!bank) return "";
  if (bank.connections.length === 0) return "Desligada";
  return bank.connections.some((c) => c.status === "expired") ? "Ligar outra vez" : "Ligada";
}

function automationShort(status: Status | null): string {
  if (!status) return "";
  if (status.tone === "on") return "Ligado";
  if (status.tone === "alert") return "Por rever";
  if (status.tone === "waiting") return "À espera";
  return "Desligado";
}

function MenuLink({
  Icon,
  label,
  value,
  tone,
  onClick,
}: {
  Icon: LucideIcon;
  label: string;
  value?: string;
  tone?: "on" | "alert";
  onClick: () => void;
}) {
  return (
    <button type="button" onClick={onClick}>
      <span className="menu-icon" aria-hidden="true">
        <Icon size={18} strokeWidth={2} />
      </span>
      <span className="menu-label">{label}</span>
      {value ? (
        <small
          className={`menu-value ${tone === "on" ? "status-on" : tone === "alert" ? "status-alert" : "muted"}`}
        >
          {value}
        </small>
      ) : null}
      <ChevronRight size={18} className="muted" aria-hidden="true" />
    </button>
  );
}
