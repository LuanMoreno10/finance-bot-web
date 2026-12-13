import type { Card, Expense } from "../api";
import { CATEGORY_COLORS, CATEGORY_ICONS, CATEGORY_LABELS } from "../categories";
import { dayLabel, signedMoney } from "../format";

type Props = {
  items: Expense[];
  cards: Card[];
  userId: number;
  onSelect: (expense: Expense) => void;
};

function title(expense: Expense): string {
  return expense.merchant || expense.description || CATEGORY_LABELS[expense.category];
}

export function TransactionList({ items, cards, userId, onSelect }: Props) {
  const cardsById = new Map(cards.map((card) => [card.id, card]));
  const days = new Map<string, Expense[]>();
  for (const item of items) {
    const list = days.get(item.date) ?? [];
    list.push(item);
    days.set(item.date, list);
  }

  return (
    <div className="tx-days">
      {[...days.entries()].map(([day, list]) => {
        const net = list.reduce(
          (sum, item) => sum + (item.kind === "income" ? 1 : -1) * Number(item.amount),
          0,
        );
        return (
          <section key={day} className="tx-day">
            <header>
              <span>{dayLabel(day)}</span>
              <span className="muted">
                {signedMoney(Math.abs(net), net >= 0 ? "income" : "expense")}
              </span>
            </header>
            <ul className="tx-list card">
              {list.map((item) => {
                const card = item.card_id ? cardsById.get(item.card_id) : undefined;
                const details = [
                  CATEGORY_LABELS[item.category],
                  card ? `${card.name}${card.last4 ? ` ·${card.last4}` : ""}` : null,
                  item.visibility === "shared" && item.user_id !== userId
                    ? item.user.name || item.user.email || "outro membro"
                    : null,
                ].filter(Boolean);
                return (
                  <li key={item.id}>
                    <button type="button" onClick={() => onSelect(item)}>
                      <span
                        className="tx-avatar"
                        style={{ background: `${CATEGORY_COLORS[item.category]}22` }}
                        aria-hidden="true"
                      >
                        {CATEGORY_ICONS[item.category]}
                      </span>
                      <span className="tx-text">
                        <strong>{title(item)}</strong>
                        <small>
                          {details.join(" · ")}
                          {item.visibility === "shared" && <span className="badge">Casa</span>}
                          {item.source !== "manual" && (
                            <span className="badge auto" title="Registado automaticamente">
                              ⚡
                            </span>
                          )}
                        </small>
                      </span>
                      <strong className={`tx-amount ${item.kind}`}>
                        {signedMoney(item.amount, item.kind)}
                      </strong>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
