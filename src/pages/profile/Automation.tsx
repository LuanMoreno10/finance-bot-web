import { useCallback, useState } from "react";

import { api, API_BASE_URL, type ApiToken } from "../../api";
import { useLoad } from "../../useLoad";
import { automationStatus, BackToProfile, whenLabel } from "./shared";

const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);

export function Automation({ onSessionExpired }: { onSessionExpired: () => void }) {
  const load = useCallback(() => api.apiTokens(), []);
  const tokens = useLoad(load, onSessionExpired);
  const [created, setCreated] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [platform, setPlatform] = useState<"iphone" | "android">(isIOS ? "iphone" : "android");
  const endpoint = `${API_BASE_URL}/ingest`;
  const status = automationStatus(tokens.data);

  async function create() {
    const result = await api.createApiToken(isIOS ? "iPhone" : "Telemóvel");
    setCreated(result.token);
    tokens.reload();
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

  return (
    <section className="profile">
      <BackToProfile />
      <p className="muted intro">
        Cada pagamento com Apple Pay, ou cada notificação do banco no Android, aparece sozinho em
        Movimentos. A Pocket nunca tem acesso ao banco.
      </p>

      {status && (
        <div className={`status-banner ${status.tone}`}>
          <span className="status-dot" aria-hidden="true" />
          <span>
            <strong>{status.text}</strong>
            {status.tone === "waiting" && (
              <small className="block">
                Faz um pagamento com Apple Pay. Se em poucos segundos não aparecer em Movimentos,
                revê o passo 3 das instruções.
              </small>
            )}
          </span>
        </div>
      )}

      <div className="card">
        <h2>Chaves</h2>
        {(tokens.data ?? []).length === 0 && !tokens.loading && (
          <p className="muted">Ainda não ligaste nenhum telemóvel.</p>
        )}
        {(tokens.data ?? []).map((token) => (
          <div key={token.id} className="token-row">
            <span>
              <strong>{token.name}</strong>
              <small className="muted block">
                {token.last_used_at
                  ? `Última ligação ${whenLabel(token.last_used_at)}`
                  : "Nunca usada"}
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
          <button type="button" onClick={create}>
            Criar chave
          </button>
        )}
      </div>

      <div className="card">
        <h2>Como ligar</h2>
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

        {platform === "iphone" ? (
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
            <li>Faz um pagamento de teste e confirma que aparece em Movimentos com ⚡.</li>
          </ol>
        ) : (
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
    </section>
  );
}
