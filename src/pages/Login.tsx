import { useRef, useState, type FormEvent } from "react";

import { exchangeLoginToken, requestLoginLink } from "../api";
import { replaceRoute } from "../router";
import { saveSession, type Session } from "../session";

type Props = { token: string | null; onLogin: (session: Session) => void };

export function extractToken(input: string): string | null {
  const text = input.trim();
  const fromLink = text.match(/[?&]token=([A-Za-z0-9_-]+)/);
  if (fromLink) return fromLink[1];
  return /^[A-Za-z0-9_-]{20,}$/.test(text) ? text : null;
}

export function Login({ token, onLogin }: Props) {
  const [error, setError] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [pasted, setPasted] = useState("");
  const [busy, setBusy] = useState(false);
  const redeemed = useRef<string | null>(null);

  function redeem(value: string) {
    if (redeemed.current === value) return;
    redeemed.current = value;
    setBusy(true);
    setError(null);
    exchangeLoginToken(value)
      .then((session) => {
        saveSession(session);
        onLogin(session);
        replaceRoute("/");
      })
      .catch((err: Error) => {
        setError(err.message);
        replaceRoute("/login");
      })
      .finally(() => setBusy(false));
  }

  function requestLink(event: FormEvent) {
    event.preventDefault();
    const value = email.trim();
    setBusy(true);
    setError(null);
    requestLoginLink(value)
      .then(() => setSentTo(value))
      .catch((err: Error) => setError(err.message))
      .finally(() => setBusy(false));
  }

  function submitPasted(event: FormEvent) {
    event.preventDefault();
    const value = extractToken(pasted);
    if (!value) {
      setError("Cola o link completo que recebeste no email.");
      return;
    }
    redeem(value);
  }

  if (token && !error) {
    return (
      <div className="center login">
        <img src="./icon.svg" alt="" width={72} height={72} />
        <h1>Finance App</h1>
        <p>Carrega no botão para entrar neste dispositivo.</p>
        <button type="button" disabled={busy} onClick={() => redeem(token)}>
          {busy ? "A entrar…" : "Entrar"}
        </button>
      </div>
    );
  }

  return (
    <div className="center login">
      <img src="./icon.svg" alt="" width={72} height={72} />
      <h1>Finance App</h1>
      {error && <p className="error">{error}</p>}

      {sentTo ? (
        <>
          <p>
            Se <strong>{sentTo}</strong> tiver acesso, enviámos-lhe um link para entrar. Abre-o
            neste dispositivo.
          </p>
          <button type="button" className="link" onClick={() => setSentTo(null)}>
            Usar outro email
          </button>
        </>
      ) : (
        <form className="paste-form" onSubmit={requestLink}>
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="O teu email"
            autoComplete="email"
            required
          />
          <button type="submit" disabled={busy}>
            {busy ? "A enviar…" : "Receber link"}
          </button>
        </form>
      )}

      <details className="paste-link">
        <summary>A app está no ecrã principal?</summary>
        <p className="muted">
          Os links do email abrem no browser, não na app instalada. Copia o link e cola-o aqui. É
          pessoal, só funciona uma vez e dura 15 minutos.
        </p>
        <form className="paste-form" onSubmit={submitPasted}>
          <input
            value={pasted}
            onChange={(event) => setPasted(event.target.value)}
            placeholder="Cola aqui o link"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
          />
          <button type="submit" disabled={busy}>
            Entrar
          </button>
        </form>
      </details>
    </div>
  );
}
