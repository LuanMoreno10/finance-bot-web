import { CreditCard, Wallet, Zap, type LucideIcon } from "lucide-react";
import { useRef, useState } from "react";

import { persistNative } from "../native";

const KEY = "pocket.onboarded";

export function hasSeenOnboarding(): boolean {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return true;
  }
}

function markSeen() {
  try {
    localStorage.setItem(KEY, "1");
    persistNative(KEY, "1");
  } catch {
    // sem armazenamento: o onboarding volta a aparecer, sem mais efeitos
  }
}

const STEPS: { Icon: LucideIcon; title: string; text: string }[] = [
  {
    Icon: Wallet,
    title: "O teu dinheiro num só sítio",
    text: "Vê quanto entrou, quanto saiu e o que sobra este mês, por categoria e por cartão.",
  },
  {
    Icon: CreditCard,
    title: "Os teus cartões, como na Wallet",
    text: "Adiciona os cartões que usas, sem ligar ao banco e sem dar o número completo.",
  },
  {
    Icon: Zap,
    title: "Regista sem escrever",
    text: "Os pagamentos com Apple Pay e as notificações do banco entram sozinhos. Também podes registar à mão em 2 toques.",
  },
];

const PLANS = [
  {
    name: "Grátis",
    price: "0 €",
    features: ["Movimentos ilimitados", "2 cartões", "Gráficos do mês"],
  },
  {
    name: "Pro",
    price: "2,99 €/mês",
    note: "ou 24,99 €/ano",
    features: [
      "Cartões ilimitados",
      "Registo automático",
      "Casa partilhada",
      "Orçamentos e alertas",
    ],
    highlight: "Grátis no acesso antecipado",
  },
];

const SLIDES = STEPS.length + 1;

export function Onboarding({ onDone }: { onDone: () => void }) {
  const track = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const last = step === SLIDES - 1;

  function finish() {
    markSeen();
    onDone();
  }

  function goTo(index: number) {
    const el = track.current;
    if (!el) return;
    el.scrollTo({ left: index * el.clientWidth, behavior: "smooth" });
  }

  function onScroll() {
    const el = track.current;
    if (!el) return;
    const index = Math.round(el.scrollLeft / el.clientWidth);
    if (index !== step) setStep(index);
  }

  return (
    <div className="onboarding">
      <div className="onboarding-top">
        <button type="button" className="link" onClick={finish}>
          Saltar
        </button>
      </div>
      <div className="onboarding-track" ref={track} onScroll={onScroll}>
        {STEPS.map(({ Icon, title, text }) => (
          <section key={title} className="onboarding-slide">
            <span className="onboarding-icon" aria-hidden="true">
              <Icon size={56} strokeWidth={1.75} />
            </span>
            <h1>{title}</h1>
            <p className="muted">{text}</p>
          </section>
        ))}
        <section className="onboarding-slide">
          <h1>Escolhe como queres usar</h1>
          <div className="plans">
            {PLANS.map((plan) => (
              <div key={plan.name} className={`plan card${plan.highlight ? " featured" : ""}`}>
                {plan.highlight && <span className="badge">{plan.highlight}</span>}
                <h2>{plan.name}</h2>
                <strong className="big">{plan.price}</strong>
                {plan.note && <small className="muted">{plan.note}</small>}
                <ul>
                  {plan.features.map((feature) => (
                    <li key={feature}>✓ {feature}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </div>
      <div className="onboarding-bottom">
        <div className="dots" role="tablist" aria-label="Passos">
          {Array.from({ length: SLIDES }, (_, index) => (
            <button
              key={index}
              type="button"
              role="tab"
              aria-label={`Passo ${index + 1}`}
              aria-selected={index === step}
              className={index === step ? "active" : ""}
              onClick={() => goTo(index)}
            />
          ))}
        </div>
        <button type="button" className="wide" onClick={() => (last ? finish() : goTo(step + 1))}>
          {last ? "Começar" : "Continuar"}
        </button>
      </div>
    </div>
  );
}
