import type { Card } from "../api";
import { formatMoney } from "../format";

const TYPE_LABELS: Record<Card["type"], string> = {
  debit: "Débito",
  credit: "Crédito",
  meal: "Refeição",
  prepaid: "Pré-pago",
};

const NETWORK_LABELS: Record<Card["network"], string> = {
  visa: "VISA",
  mastercard: "mastercard",
  amex: "AMEX",
  other: "",
};

type Props = {
  card: Pick<Card, "name" | "issuer" | "last4" | "type" | "network" | "color" | "is_shared"> &
    Partial<Pick<Card, "month_spent" | "month_income">>;
  onClick?: () => void;
  compact?: boolean;
};

export function CardVisual({ card, onClick, compact = false }: Props) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      type={onClick ? "button" : undefined}
      className={`wallet-card${compact ? " compact" : ""}`}
      style={{
        backgroundColor: card.color,
        backgroundImage: "linear-gradient(135deg, rgb(255 255 255 / 0.12), rgb(0 0 0 / 0.35))",
      }}
      onClick={onClick}
    >
      <div className="wallet-card-top">
        <span>{card.issuer || card.name}</span>
        <span className="wallet-card-type">
          {TYPE_LABELS[card.type]}
          {card.is_shared ? " · Casa" : ""}
        </span>
      </div>
      {!compact && <div className="wallet-card-chip" aria-hidden="true" />}
      <div className="wallet-card-bottom">
        <div>
          <small>{card.issuer ? card.name : " "}</small>
          <span className="wallet-card-number">•••• {card.last4 || "····"}</span>
        </div>
        <div className="wallet-card-right">
          {card.month_spent !== undefined && (
            <span className="wallet-card-total">{formatMoney(card.month_spent)}</span>
          )}
          <span className="wallet-card-network">{NETWORK_LABELS[card.network]}</span>
        </div>
      </div>
    </Tag>
  );
}
