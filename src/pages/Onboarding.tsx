import { ShieldCheck, Target, Zap, type LucideIcon } from "lucide-react";

import { persistNative } from "../native";
import { ONBOARDING_KEY as KEY } from "../onboarding";

function markSeen() {
  try {
    localStorage.setItem(KEY, "1");
    persistNative(KEY, "1");
  } catch {
    // sem armazenamento: as boas-vindas voltam a aparecer, sem mais efeitos
  }
}

const FEATURES: { Icon: LucideIcon; text: string }[] = [
  { Icon: Zap, text: "Registo automático com Apple Pay" },
  { Icon: Target, text: "Orçamentos e objetivos a dois" },
  { Icon: ShieldCheck, text: "Nunca pedimos o número do cartão" },
];

/** Boas-vindas na primeira abertura: um só ecrã, direto ao ponto. */
export function Onboarding({ onDone }: { onDone: () => void }) {
  function finish() {
    markSeen();
    onDone();
  }

  return (
    <div className="welcome">
      <div className="welcome-hero" aria-hidden="true">
        <div className="welcome-card back" />
        <div className="welcome-card front">
          <strong>Revolut</strong>
          <span>•••• 4242</span>
        </div>
        <div className="welcome-toast">
          <span className="welcome-toast-icon">
            <Zap size={18} strokeWidth={2.2} />
          </span>
          <span>
            <strong>Continente −23,40 €</strong>
            <small>Registado automaticamente</small>
          </span>
        </div>
      </div>

      <div className="welcome-body">
        <h1>
          O teu dinheiro,
          <br />
          sem esforço.
        </h1>
        <p className="muted">Sem ligar ao banco. Sem escrever nada. Pagas, e o gasto aparece.</p>
        <ul className="welcome-features">
          {FEATURES.map(({ Icon, text }) => (
            <li key={text}>
              <span className="welcome-feature-icon" aria-hidden="true">
                <Icon size={18} strokeWidth={2} />
              </span>
              {text}
            </li>
          ))}
        </ul>
      </div>

      <div className="welcome-actions">
        <button type="button" className="wide" onClick={finish}>
          Criar conta grátis
        </button>
        <button type="button" className="wide secondary outline" onClick={finish}>
          Já tenho conta
        </button>
      </div>
    </div>
  );
}
