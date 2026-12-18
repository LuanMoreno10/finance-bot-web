import { useCallback, useState } from "react";

import { api, API_BASE_URL, type ApiToken, type Card, type IngestEvent } from "../../api";
import { TransactionForm } from "../../components/TransactionForm";
import { useLoad } from "../../useLoad";
import { ApplePaySetup } from "./ApplePaySetup";
import { automationStatus, BackToProfile, isPending, summarizePayload, whenLabel } from "./shared";

const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);

type Props = { cards: Card[]; onChanged: () => void; onSessionExpired: () => void };

export function Automation({ cards, onChanged, onSessionExpired }: Props) {
  const load = useCallback(() => api.apiTokens(), []);
  const tokens = useLoad(load, onSessionExpired);
  const loadEvents = useCallback(() => api.ingestEvents(), []);
  const events = useLoad(loadEvents, onSessionExpired);
  const [registering, setRegistering] = useState<IngestEvent | null>(null);
  const [created, setCreated] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [checking, setChecking] = useState(false);
  const [platform, setPlatform] = useState<"iphone" | "android">(isIOS ? "iphone" : "android");
  const endpoint = `${API_BASE_URL}/ingest`;
  const status = automationStatus(tokens.data, events.data);

  const connected = (tokens.data ?? []).length > 0;
  const received =
    (tokens.data ?? []).some((token) => token.last_used_at !== null) ||
    (events.data ?? []).length > 0;
  // O guia aparece no iPhone até chegar o primeiro pagamento; depois basta o estado.
  const showSetup = isIOS && tokens.data !== null && !received;

  async function create() {
    setCreating(true);
    try {
      const result = await api.createApiToken(isIOS ? "iPhone" : "Telemóvel");
      setCreated(result.token);
      tokens.reload();
    } finally {
      setCreating(false);
    }
  }

  async function check() {
    setChecking(true);
    try {
      await Promise.all([tokens.reload(), events.reload()]);
    } finally {
      setChecking(false);
    }
  }

  async function revoke(token: ApiToken) {
    if (!window.confirm(`Desligar "${token.name}"? A automação deixa de funcionar.`)) return;
    await api.deleteApiToken(token.id);
    tokens.reload();
  }

  function copy(text: string, what: string) {
    navigator.clipboard?.writeText(text).then(
      () => setCopied(what),
      () => undefined,
    );
  }

  const pending = (events.data ?? []).filter(isPending);
  const iphoneSteps = (
    <ol className="steps">
      <li>
        Atalhos › Automação › Nova › Transação. Escolhe os cartões e “Executar imediatamente”.
      </li>
      <li>
        Ação “Obter conteúdo do URL”: <code>{endpoint}</code>, método POST, cabeçalho{" "}
        <code>Authorization</code> = <code>Bearer</code> + a chave.
      </li>
      <li>
        Corpo JSON: <code>amount</code> = Montante, <code>merchant</code> = Comerciante,{" "}
        <code>card</code> = Cartão ou passe, <code>external_id</code> = Data atual (ISO 8601).
      </li>
      <li>Faz um pagamento de teste: deve aparecer em Movimentos com ⚡.</li>
    </ol>
  );
  const steps =
    platform === "iphone" ? (
      iphoneSteps
    ) : (
      <ol className="steps">
        <li>No MacroDroid, gatilho “Notificação recebida” com as apps dos teus bancos.</li>
        <li>
          Ação Pedido HTTP POST para <code>{endpoint}</code>, cabeçalho{" "}
          <code>Authorization: Bearer</code> + a chave.
        </li>
        <li>
          Corpo: <code>{'{"text": "[notification]", "source": "notification"}'}</code>
        </li>
      </ol>
    );

  return (
    <section className="profile">
      <BackToProfile />

      <div className="card settings-card">
        <div className="setting-row main">
          <span>
            <strong>Estado</strong>
            <small
              className={`block ${status?.tone === "on" ? "status-on" : status?.tone === "alert" ? "status-alert" : "muted"}`}
            >
              {status?.text ?? "A verificar…"}
            </small>
          </span>
          <span className={`status-dot ${status?.tone ?? "waiting"}`} aria-hidden="true" />
        </div>
        <p className="muted small setting-hint">
          Pagamentos com Apple Pay e notificações do banco no Android entram sozinhos em Movimentos.
        </p>
      </div>

      {showSetup && (
        <ApplePaySetup
          connected={connected}
          received={received}
          createdKey={created}
          creating={creating}
          checking={checking}
          copied={copied}
          manualSteps={iphoneSteps}
          onCreate={create}
          onCopyKey={() => created && copy(created, "Chave copiada.")}
          onCheck={check}
        />
      )}

      {pending.length > 0 && (
        <div className="card">
          <h2>Por registar</h2>
          <ul className="ingest-list">
            {pending.map((event) => (
              <li key={event.id} className="pending">
                <span className="ingest-text">
                  <strong>{summarizePayload(event.payload).text}</strong>
                  <small className="muted">{whenLabel(event.created_at)}</small>
                </span>
                <button
                  type="button"
                  className="small-button"
                  onClick={() => setRegistering(event)}
                >
                  Registar
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="card settings-card">
        {(tokens.data ?? []).map((token) => (
          <div key={token.id} className="setting-row">
            <span>
              {token.name}
              <small className="muted block">
                {token.last_used_at ? `Usado ${whenLabel(token.last_used_at)}` : "Ainda não usado"}
              </small>
            </span>
            <button type="button" className="link danger-text" onClick={() => revoke(token)}>
              Desligar
            </button>
          </div>
        ))}
        {showSetup ? null : created ? (
          <div className="token-created setting-hint">
            <p>
              <strong>Copia esta chave agora.</strong> Não volta a ser mostrada.
            </p>
            <code>{created}</code>
            <div className="actions start">
              <button type="button" onClick={() => copy(created, "Chave copiada.")}>
                Copiar chave
              </button>
              <button
                type="button"
                className="secondary"
                onClick={() => copy(endpoint, "Endereço copiado.")}
              >
                Copiar endereço
              </button>
            </div>
            {copied && <p className="muted small">{copied}</p>}
          </div>
        ) : (
          <button type="button" className="setting-row add-row" onClick={create}>
            + Ligar {isIOS ? "este iPhone" : "este telemóvel"}
          </button>
        )}
      </div>

      {/* Durante o guia, os passos manuais já aparecem no passo 2. */}
      {!showSetup && (
        <details className="card how-to" open={!!created}>
          <summary>Como configurar</summary>
          <div className="segmented" role="tablist" aria-label="Telemóvel">
            <button
              type="button"
              role="tab"
              aria-selected={platform === "iphone"}
              className={platform === "iphone" ? "active" : ""}
              onClick={() => setPlatform("iphone")}
            >
              iPhone
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={platform === "android"}
              className={platform === "android" ? "active" : ""}
              onClick={() => setPlatform("android")}
            >
              Android
            </button>
          </div>
          {steps}
        </details>
      )}

      {registering && (
        <TransactionForm
          expense={null}
          cards={cards}
          title="Registar pagamento"
          prefill={(() => {
            const summary = summarizePayload(registering.payload);
            return {
              amount: summary.amount,
              merchant: summary.merchant,
              date: localDate(registering.created_at),
            };
          })()}
          onClose={() => setRegistering(null)}
          onSave={async (input) => {
            await api.registerIngestEvent(registering.id, input);
            events.reload();
            onChanged();
          }}
        />
      )}
    </section>
  );
}

/** Dia do pedido no fuso do telemóvel, no formato do campo de data. */
function localDate(iso: string): string {
  const day = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`;
}
