import { useRef, useState, type FormEvent } from "react";

import { exchangeLoginToken, requestLoginLink, verifyLoginCode } from "../api";
import { replaceRoute } from "../router";
import { saveSession, type Session } from "../session";

type Props = { token: string | null; onLogin: (session: Session) => void };

export function Login({ token, onLogin }: Props) {
  const [error, setError] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const redeemed = useRef<string | null>(null);

  function finish(promise: Promise<Session>) {
    setBusy(true);
    setError(null);
    promise
      .then((session) => {
        saveSession(session);
        onLogin(session);
        replaceRoute("/");
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setBusy(false));
  }

  function redeem(value: string) {
    if (redeemed.current === value) return;
    redeemed.current = value;
    finish(
      exchangeLoginToken(value).catch((err: Error) => {
        replaceRoute("/login");
        throw err;
      }),
    );
  }

  function requestCode(event: FormEvent) {
    event.preventDefault();
    const value = email.trim();
    setBusy(true);
    setError(null);
    requestLoginLink(value)
      .then(() => {
        setSentTo(value);
        setCode("");
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setBusy(false));
  }

  function submitCode(event: FormEvent) {
    event.preventDefault();
    if (!sentTo) return;
    const digits = code.replace(/\D/g, "");
    if (digits.length !== 6) {
      setError("O código tem 6 dígitos.");
      return;
    }
    finish(verifyLoginCode(sentTo, digits));
  }

  if (token && !error) {
    return (
      <div className="center login">
        <img src="./icon.svg" alt="" width={72} height={72} />
        <h1>Pocket</h1>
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
      <h1>Pocket</h1>
      {error && <p className="error">{error}</p>}

      {sentTo ? (
        <>
          <p>
            Se <strong>{sentTo}</strong> tiver acesso, enviámos-lhe um código de 6 dígitos.
            Escreve-o aqui:
          </p>
          <form className="paste-form" onSubmit={submitCode}>
            <input
              value={code}
              onChange={(event) => setCode(event.target.value)}
              placeholder="000000"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={7}
              autoFocus
              required
            />
            <button type="submit" disabled={busy}>
              {busy ? "A entrar…" : "Entrar"}
            </button>
          </form>
          <p className="muted">O código dura 15 minutos e só funciona uma vez.</p>
          <button type="button" className="link" onClick={() => setSentTo(null)}>
            Usar outro email ou pedir novo código
          </button>
        </>
      ) : (
        <form className="paste-form" onSubmit={requestCode}>
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="O teu email"
            autoComplete="email"
            required
          />
          <button type="submit" disabled={busy}>
            {busy ? "A enviar…" : "Receber código"}
          </button>
        </form>
      )}
      {!sentTo && (
        <p className="muted small consent">
          Ao continuar, aceitas que a Pocket guarde os teus movimentos para te mostrar os teus
          resumos, como explica a{" "}
          <a href="./privacidade.html" target="_blank" rel="noreferrer">
            política de privacidade
          </a>
          . Podes exportar ou apagar tudo no Perfil.
        </p>
      )}
    </div>
  );
}
