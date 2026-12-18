import { Check, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";

/**
 * Link iCloud do atalho "Pocket" partilhado (ver NATIVE.md › Atalho partilhado). Ao instalar,
 * o atalho pede a chave uma vez; sem este link, mostramos os passos para o criar à mão.
 */
export const SHORTCUT_URL = (
  (import.meta.env.VITE_SHORTCUT_URL as string | undefined) ?? ""
).trim();

type StepState = "done" | "current" | "todo";

type Props = {
  /** Já existe pelo menos uma chave ligada. */
  connected: boolean;
  /** Já chegou pelo menos um pagamento pelo atalho. */
  received: boolean;
  /** Chave acabada de criar (só existe nesta visita). */
  createdKey: string | null;
  creating: boolean;
  checking: boolean;
  copied: string | null;
  manualSteps: ReactNode;
  onCreate: () => void;
  onCopyKey: () => void;
  onCheck: () => void;
};

/** Ligar o Apple Pay em 3 passos: chave, atalho e pagamento de teste. */
export function ApplePaySetup({
  connected,
  received,
  createdKey,
  creating,
  checking,
  copied,
  manualSteps,
  onCreate,
  onCopyKey,
  onCheck,
}: Props) {
  const keyStep: StepState = connected ? "done" : "current";
  const shortcutStep: StepState = received ? "done" : connected ? "current" : "todo";
  const testStep: StepState = received ? "done" : connected ? "current" : "todo";

  function installShortcut() {
    // Copiar e abrir no mesmo toque: o iOS só deixa escrever na área de transferência
    // durante um gesto do utilizador.
    if (createdKey) onCopyKey();
    window.location.href = SHORTCUT_URL;
  }

  return (
    <div className="card setup">
      <div className="setup-head">
        <h2>Cada pagamento, registado sozinho</h2>
        <p className="muted small">
          Liga a Pocket à Carteira do iPhone. Funciona com qualquer cartão no Apple Pay.
        </p>
      </div>

      <ol className="setup-steps">
        <Step index={1} state={keyStep} title="Ligar este iPhone">
          {keyStep === "done" ? (
            <small className="muted">Chave criada para o atalho.</small>
          ) : (
            <button type="button" onClick={onCreate} disabled={creating}>
              {creating ? "A ligar…" : "Ligar este iPhone"}
            </button>
          )}
        </Step>

        <Step
          index={2}
          state={shortcutStep}
          title={SHORTCUT_URL ? "Instalar o atalho Pocket" : "Criar o atalho"}
        >
          {shortcutStep === "current" &&
            (SHORTCUT_URL ? (
              <>
                <small className="muted">
                  {createdKey
                    ? "Copiamos a tua chave. Quando o atalho a pedir, cola-a."
                    : "O atalho pede a chave ao instalar. Se já não a tens, desliga a chave abaixo e liga de novo."}
                </small>
                <div className="actions start">
                  <button type="button" onClick={installShortcut}>
                    {createdKey ? "Copiar chave e instalar" : "Instalar atalho"}
                  </button>
                </div>
                <small className="muted">
                  Depois: Atalhos › Automação › + › Transação. Escolhe os cartões, “Executar
                  imediatamente” e a ação “Executar atalho” › Pocket.
                </small>
              </>
            ) : (
              <>
                {createdKey && (
                  <div className="actions start">
                    <button type="button" onClick={onCopyKey}>
                      Copiar chave
                    </button>
                  </div>
                )}
                {manualSteps}
              </>
            ))}
          {copied && shortcutStep === "current" && <small className="muted">{copied}</small>}
        </Step>

        <Step index={3} state={testStep} title="Fazer um pagamento de teste">
          {testStep === "current" && (
            <>
              <small className="muted">
                Paga qualquer coisa com Apple Pay. Aparece em Movimentos com ⚡ em segundos.
              </small>
              <div className="actions start">
                <button type="button" className="secondary" onClick={onCheck} disabled={checking}>
                  {checking ? "A verificar…" : "Já paguei, verificar"}
                </button>
              </div>
            </>
          )}
        </Step>
      </ol>

      <p className="setup-privacy">
        <ShieldCheck size={18} aria-hidden="true" />
        Só recebemos montante, comerciante e nome do cartão. Nunca o número do cartão nem o acesso
        ao banco.
      </p>
    </div>
  );
}

function Step({
  index,
  state,
  title,
  children,
}: {
  index: number;
  state: StepState;
  title: string;
  children?: ReactNode;
}) {
  return (
    <li className={`setup-step ${state}`} aria-current={state === "current" ? "step" : undefined}>
      <span className="setup-dot" aria-hidden="true">
        {state === "done" ? <Check size={16} strokeWidth={3} /> : index}
      </span>
      <div className="setup-step-body">
        <strong>{title}</strong>
        {children}
      </div>
    </li>
  );
}
