import { useState } from "react";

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

const STEPS = [
  {
    icon: "👛",
    title: "O teu dinheiro num só sítio",
    text: "Vê quanto entrou, quanto saiu e o que sobra este mês, por categoria e por cartão.",
  },
  {
    icon: "💳",
    title: "Os teus cartões, como na Wallet",
    text: "Adiciona os cartões que usas, sem ligar ao banco e sem dar o número completo.",
  },
  {
    icon: "⚡",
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
      "Orçamentos com alertas",
    ],
    highlight: "Grátis durante o acesso antecipado",
  },
];

export function Onboarding({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState(0);
  const last = step === STEPS.length;

  function finish() {
    markSeen();
    onDone();
  }

  return (
    <div className="onboarding">
      <button type="button" className="link skip" onClick={finish}>
        Saltar
      </button>
      {!last ? (
        <div className="onboarding-step" key={step}>
          <span className="onboarding-icon" aria-hidden="true">
            {STEPS[step].icon}
          </span>
          <h1>{STEPS[step].title}</h1>
          <p className="muted">{STEPS[step].text}</p>
        </div>
      ) : (
        <div className="onboarding-step">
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
        </div>
      )}
      <div className="dots" aria-hidden="true">
        {[...STEPS, null].map((_, index) => (
          <span key={index} className={index === step ? "active" : ""} />
        ))}
      </div>
      <button type="button" className="wide" onClick={() => (last ? finish() : setStep(step + 1))}>
        {last ? "Começar" : "Continuar"}
      </button>
    </div>
  );
}
