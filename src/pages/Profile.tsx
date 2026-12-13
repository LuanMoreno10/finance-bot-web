import { useCallback, useEffect, useState, type FormEvent } from "react";

import { api, API_BASE_URL, type ApiToken } from "../api";
import { disablePush, enablePush, readPushState, type PushState } from "../push";
import { navigate } from "../router";
import type { Profile as ProfileData } from "../session";
import { useLoad } from "../useLoad";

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
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadHousehold = useCallback(() => api.household(), []);
  const household = useLoad(loadHousehold, onSessionExpired);

  const display = profile.name || profile.email?.split("@")[0] || "Tu";

  async function saveName(event: FormEvent) {
    event.preventDefault();
    try {
      const updated = await api.updateProfile(name.trim() || null);
      onProfileChange({ ...profile, ...updated });
      setEditingName(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocorreu um erro.");
    }
  }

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
      <div className="profile-head card">
        <span className="avatar" aria-hidden="true">
          {display[0]?.toUpperCase()}
        </span>
        {editingName ? (
          <form className="inline-form" onSubmit={saveName}>
            <input
              value={name}
              maxLength={100}
              autoFocus
              placeholder="O teu nome"
              onChange={(e) => setName(e.target.value)}
            />
            <button type="submit">Guardar</button>
            <button type="button" className="secondary" onClick={() => setEditingName(false)}>
              Cancelar
            </button>
          </form>
        ) : (
          <div>
            <h2>{display}</h2>
            <small className="muted">{profile.email}</small>
            {profile.created_at && (
              <small className="muted block">
                Na Pocket desde {joined.format(new Date(profile.created_at))}
              </small>
            )}
            <button type="button" className="link" onClick={() => setEditingName(true)}>
              Mudar nome
            </button>
          </div>
        )}
      </div>

      {error && <p className="error">{error}</p>}
      {message && <p className="muted">{message}</p>}

      <div className="card">
        <h2>Casa</h2>
        {household.data ? (
          <>
            <p className="muted">{household.data.name}</p>
            <ul className="members">
              {household.data.members.map((member) => (
                <li key={member.id}>
                  <span className="avatar small">
                    {(member.name || member.email || "?")[0].toUpperCase()}
                  </span>
                  {member.name || member.email}
                  {member.id === profile.id && <span className="badge">Tu</span>}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="muted">{household.loading ? "A carregar…" : household.error}</p>
        )}
      </div>

      <Notifications />

      <Automation onSessionExpired={onSessionExpired} onCopied={() => setMessage("Copiado.")} />

      <div className="card menu">
        <button type="button" onClick={() => navigate("/orcamentos")}>
          Orçamentos mensais <span aria-hidden="true">›</span>
        </button>
        <button type="button" onClick={() => navigate("/cartoes")}>
          Os meus cartões <span aria-hidden="true">›</span>
        </button>
      </div>

      <div className="card menu">
        <h2>Privacidade</h2>
        <button type="button" onClick={exportData}>
          Exportar os meus dados <span aria-hidden="true">↓</span>
        </button>
        <button type="button" onClick={logoutEverywhere}>
          Terminar sessão em todos os dispositivos
        </button>
        <button type="button" className="danger-text" onClick={deleteAccount}>
          Apagar a minha conta
        </button>
      </div>

      <button type="button" className="secondary wide" onClick={onLogout}>
        Sair
      </button>
    </section>
  );
}

function Automation({
  onSessionExpired,
  onCopied,
}: {
  onSessionExpired: () => void;
  onCopied: () => void;
}) {
  const load = useCallback(() => api.apiTokens(), []);
  const tokens = useLoad(load, onSessionExpired);
  const [created, setCreated] = useState<string | null>(null);
  const [help, setHelp] = useState<"iphone" | "android" | null>(null);
  const endpoint = `${API_BASE_URL}/ingest`;

  async function create() {
    const name = /iphone|ipad/i.test(navigator.userAgent) ? "iPhone" : "Telemóvel";
    const result = await api.createApiToken(name);
    setCreated(result.token);
    tokens.reload();
  }

  async function revoke(token: ApiToken) {
    if (!window.confirm(`Desligar "${token.name}"? A automação deixa de funcionar.`)) return;
    await api.deleteApiToken(token.id);
    tokens.reload();
  }

  function copy(text: string) {
    navigator.clipboard?.writeText(text).then(onCopied, () => undefined);
  }

  return (
    <div className="card">
      <h2>Registo automático</h2>
      <p className="muted">
        Liga o telemóvel à Pocket para cada pagamento ou dinheiro recebido aparecer sozinho, sem dar
        acesso ao banco.
      </p>

      {(tokens.data ?? []).map((token) => (
        <div key={token.id} className="token-row">
          <span>
            <strong>{token.name}</strong>
            <small className="muted block">
              {token.prefix}… ·{" "}
              {token.last_used_at
                ? `usado a ${new Date(token.last_used_at).toLocaleDateString("pt-PT")}`
                : "ainda não usado"}
            </small>
          </span>
          <button type="button" className="link danger-text" onClick={() => revoke(token)}>
            Desligar
          </button>
        </div>
      ))}

      {created ? (
        <div className="token-created">
          <p>
            <strong>Guarda esta chave agora:</strong> não volta a ser mostrada.
          </p>
          <code>{created}</code>
          <div className="actions start">
            <button type="button" onClick={() => copy(created)}>
              Copiar chave
            </button>
            <button type="button" className="secondary" onClick={() => copy(endpoint)}>
              Copiar endereço
            </button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={create}>
          Criar chave de automação
        </button>
      )}

      <div className="segmented help-switch">
        <button
          type="button"
          className={help === "iphone" ? "active" : ""}
          onClick={() => setHelp(help === "iphone" ? null : "iphone")}
        >
          Como ligar no iPhone
        </button>
        <button
          type="button"
          className={help === "android" ? "active" : ""}
          onClick={() => setHelp(help === "android" ? null : "android")}
        >
          Como ligar no Android
        </button>
      </div>

      {help === "iphone" && (
        <ol className="steps">
          <li>Abre a app Atalhos › Automação › Nova automação › Transação.</li>
          <li>Escolhe os cartões da Wallet e marca “Executar imediatamente”.</li>
          <li>
            Ação “Obter conteúdo do URL”: endereço <code>{endpoint}</code>, método POST, cabeçalho{" "}
            <code>Authorization</code> = <code>Bearer</code> + a tua chave.
          </li>
          <li>
            Corpo JSON: <code>amount</code> = Montante, <code>merchant</code> = Comerciante,{" "}
            <code>card</code> = Cartão ou passe. Toca em cada variável e escolhe a propriedade: se
            ficar “Input do atalho”, vai a transação inteira e a Pocket não a percebe.
          </li>
          <li>Ativa as notificações acima: a Pocket avisa-te de cada pagamento registado.</li>
        </ol>
      )}
      {help === "android" && (
        <ol className="steps">
          <li>Instala o MacroDroid (grátis) e cria uma macro nova.</li>
          <li>Gatilho: Notificação recebida › escolhe as apps dos teus bancos e do MB WAY.</li>
          <li>
            Ação: Pedido HTTP POST para <code>{endpoint}</code> com o cabeçalho{" "}
            <code>Authorization: Bearer</code> + a tua chave.
          </li>
          <li>
            Corpo JSON: <code>{'{"text": "[notification]", "source": "notification"}'}</code>. A
            Pocket percebe o valor, se é entrada ou saída, e onde foi.
          </li>
        </ol>
      )}
    </div>
  );
}

const PUSH_HINTS: Partial<Record<PushState, string>> = {
  native: "Na app instalada pela App Store as notificações chegam numa próxima versão.",
  "needs-install":
    "No iPhone, adiciona a Pocket ao ecrã principal (Partilhar › Adicionar ao ecrã principal) e abre-a por lá para ativar as notificações.",
  unsupported: "Este browser não recebe notificações.",
  "server-off": "As notificações ainda não estão ligadas no servidor.",
  denied:
    "Bloqueaste as notificações da Pocket. Ativa-as em Definições › Notificações › Pocket e volta aqui.",
};

function Notifications() {
  const [state, setState] = useState<PushState>("loading");
  const [publicKey, setPublicKey] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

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
        ? "Enviada. Deve aparecer em poucos segundos."
        : "Não foi possível enviar. Desliga e volta a ligar as notificações.",
    );
  }

  return (
    <div className="card">
      <h2>Notificações</h2>
      <p className="muted">
        Recebe uma notificação da Pocket sempre que pagas ou recebes dinheiro num cartão ligado.
      </p>
      {state === "loading" && <p className="muted">A verificar…</p>}
      {PUSH_HINTS[state] && <p className="muted">{PUSH_HINTS[state]}</p>}
      {state === "off" && publicKey && (
        <button type="button" disabled={busy} onClick={() => run(() => enablePush(publicKey))}>
          Ativar notificações
        </button>
      )}
      {state === "on" && (
        <>
          <p>
            <span className="badge">Ativas</span> neste dispositivo.
          </p>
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
        </>
      )}
      {note && <p className="muted">{note}</p>}
    </div>
  );
}
