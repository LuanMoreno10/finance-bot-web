import { useCallback, useEffect, useState } from "react";

import { api, type BankConnection } from "../../api";
import { useLoad } from "../../useLoad";
import { BackToProfile, whenLabel, type Status } from "./shared";

type Props = { onChanged: () => void; onSessionExpired: () => void };

// No iPhone, a app do ecrã principal não partilha a sessão com o Safari. O banco confirma na app
// dele e volta sempre ao Safari, por isso a autorização tem de começar lá; senão a página da
// Enable Banking responde "Authentication session has expired".
const isHomeScreenApp = (navigator as Navigator & { standalone?: boolean }).standalone === true;

const day = new Intl.DateTimeFormat("pt-PT", { day: "numeric", month: "long", year: "numeric" });

function connectionStatus(connection: BankConnection): Status {
  if (connection.status === "expired") {
    return { tone: "alert", text: "A autorização terminou. Liga outra vez." };
  }
  if (connection.last_error) return { tone: "alert", text: connection.last_error };
  if (!connection.last_synced_at) return { tone: "waiting", text: "A trazer os movimentos…" };
  return { tone: "on", text: `Atualizado ${whenLabel(connection.last_synced_at)}` };
}

export function Bank({ onChanged, onSessionExpired }: Props) {
  const load = useCallback(() => api.bank(), []);
  const { data, error: loadError, reload } = useLoad(load, onSessionExpired);
  const [banks, setBanks] = useState<string[] | null>(null);
  const [choice, setChoice] = useState("");
  const [busy, setBusy] = useState<"banks" | "connect" | "sync" | "disconnect" | null>(null);
  const [safariUrl, setSafariUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const connections = data?.connections ?? [];
  const canSync = connections.some((connection) => connection.status === "active");

  // A autorização acontece na página do banco: ao voltar à app, vê se já ficou ligado.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      setBusy(null);
      setSafariUrl(null);
      reload();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [reload]);

  // Logo depois de ligar, a primeira leitura ainda está a decorrer no servidor.
  const waiting = connections.some(
    (c) => c.status === "active" && !c.last_synced_at && !c.last_error,
  );
  useEffect(() => {
    if (!waiting) return;
    const timer = window.setTimeout(reload, 4000);
    return () => window.clearTimeout(timer);
  }, [waiting, data, reload]);

  async function run(name: NonNullable<typeof busy>, action: () => Promise<void>) {
    setBusy(name);
    setNote(null);
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocorreu um erro.");
    } finally {
      setBusy(null);
    }
  }

  const openList = () =>
    run("banks", async () => setBanks((await api.banks()).map((bank) => bank.name)));

  const connect = (bank: string) =>
    run("connect", async () => {
      setSafariUrl(null);
      setCopied(false);
      const { url } = await api.connectBank(bank);
      if (isHomeScreenApp) setSafariUrl(url);
      else window.location.assign(url);
    });

  const sync = () =>
    run("sync", async () => {
      const { created } = await api.syncBank();
      await reload();
      if (created > 0) onChanged();
      setNote(
        created === 0
          ? "Sem movimentos novos."
          : created === 1
            ? "1 movimento novo."
            : `${created} movimentos novos.`,
      );
    });

  function disconnect(connection: BankConnection) {
    if (
      !window.confirm(`Desligar ${connection.bank}? Os movimentos já importados ficam na Pocket.`)
    ) {
      return;
    }
    run("disconnect", async () => {
      await api.disconnectBank(connection.id);
      await reload();
    });
  }

  return (
    <section className="profile">
      <BackToProfile />
      <p className="muted intro">
        Tudo o que entra e sai da conta aparece sozinho em Movimentos, mesmo com a app fechada. A
        Pocket só pode ler a conta.
      </p>

      {connections.map((connection) => {
        const status = connectionStatus(connection);
        return (
          <div key={connection.id} className="card settings-card">
            <div className="setting-row main">
              <span>
                <strong>{connection.bank}</strong>
                <small
                  className={`block ${status.tone === "on" ? "status-on" : status.tone === "alert" ? "status-alert" : "muted"}`}
                >
                  {status.text}
                </small>
              </span>
              <span className={`status-dot ${status.tone}`} aria-hidden="true" />
            </div>
            {connection.accounts.map((account, index) => (
              <div key={index} className="setting-row">
                <span>{account.name ?? "Conta"}</span>
                {account.last4 && <small className="muted">•••• {account.last4}</small>}
              </div>
            ))}
            <div className="setting-row">
              {connection.status === "expired" ? (
                <button
                  type="button"
                  className="small-button"
                  disabled={busy !== null}
                  onClick={() => connect(connection.bank)}
                >
                  Ligar outra vez
                </button>
              ) : (
                <small className="muted">
                  {connection.valid_until &&
                    `Autorizado até ${day.format(new Date(connection.valid_until))}`}
                </small>
              )}
              <button
                type="button"
                className="link danger-text"
                disabled={busy !== null}
                onClick={() => disconnect(connection)}
              >
                Desligar
              </button>
            </div>
          </div>
        );
      })}

      {canSync && (
        <button
          type="button"
          className="secondary bank-sync"
          disabled={busy !== null}
          onClick={sync}
        >
          {busy === "sync" ? "A atualizar…" : "Atualizar agora"}
        </button>
      )}

      {data && !data.enabled && (
        <div className="card">
          <p className="muted">
            Ainda não está disponível: falta configurar a ligação aos bancos no servidor.
          </p>
        </div>
      )}

      {data?.enabled && (
        <div className="card settings-card">
          {banks === null ? (
            <button
              type="button"
              className="setting-row add-row"
              disabled={busy !== null}
              onClick={openList}
            >
              {busy === "banks"
                ? "A procurar bancos…"
                : connections.length > 0
                  ? "+ Ligar outro banco"
                  : "+ Ligar banco"}
            </button>
          ) : (
            <form
              className="bank-form"
              onSubmit={(event) => {
                event.preventDefault();
                connect(choice);
              }}
            >
              <label>
                O teu banco
                <select value={choice} required onChange={(e) => setChoice(e.target.value)}>
                  <option value="" disabled>
                    Escolhe
                  </option>
                  {banks.map((bank) => (
                    <option key={bank}>{bank}</option>
                  ))}
                </select>
              </label>
              <button type="submit" disabled={!choice || busy !== null}>
                {busy === "connect" ? "A abrir o banco…" : "Continuar no banco"}
              </button>
              <small className="muted">
                Entras na página do teu banco. A Pocket nunca vê os teus códigos.
              </small>
            </form>
          )}
        </div>
      )}

      {safariUrl && (
        <div className="card bank-safari">
          <strong>Continua no Safari</strong>
          <p className="muted small">
            No iPhone, o banco só consegue concluir se começares no Safari. No fim, volta aqui.
          </p>
          <a className="button-link" href={safariUrl.replace(/^https:/, "x-safari-https:")}>
            Abrir no Safari
          </a>
          <button
            type="button"
            className="link"
            onClick={() =>
              navigator.clipboard?.writeText(safariUrl).then(
                () => setCopied(true),
                () => setError("Não foi possível copiar."),
              )
            }
          >
            {copied ? "Copiada. Cola-a no Safari." : "Não abriu? Copiar a ligação"}
          </button>
        </div>
      )}

      {note && <p className="muted small">{note}</p>}
      {(error ?? loadError) && <p className="error">{error ?? loadError}</p>}

      <p className="muted small">
        Os pagamentos com cartão podem demorar uns dias a chegar do banco. Os que já entraram pelo
        Registo automático não se repetem.
      </p>
    </section>
  );
}
