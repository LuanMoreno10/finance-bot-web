import type { Card, Expense } from "../api";
import { CATEGORY_LABELS } from "../categories";
import { dayLabel, signedMoney } from "../format";
import { displayName } from "../merchants";
import { MerchantAvatar } from "./MerchantAvatar";

type Props = {
  items: Expense[];
  cards: Card[];
  onSelect: (expense: Expense) => void;
};

function title(expense: Expense): string {
  const name = expense.merchant || expense.description;
  return name ? displayName(name) : CATEGORY_LABELS[expense.category];
}

export function TransactionList({ items, cards, onSelect }: Props) {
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
        const net = list
          .filter((item) => !item.own_transfer)
          .reduce((sum, item) => sum + (item.kind === "income" ? 1 : -1) * Number(item.amount), 0);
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
                  item.own_transfer ? "Entre contas tuas" : CATEGORY_LABELS[item.category],
                  card ? `${card.name}${card.last4 ? ` ·${card.last4}` : ""}` : null,
                ].filter(Boolean);
                return (
                  <li key={item.id}>
                    <button type="button" onClick={() => onSelect(item)}>
                      <MerchantAvatar
                        merchant={item.merchant || item.description}
                        category={item.category}
                      />
                      <span className="tx-text">
                        <strong>{title(item)}</strong>
                        <small>
                          {details.join(" · ")}
                          {item.source !== "manual" && (
                            <span className="badge auto" title="Registado automaticamente">
                              ⚡
                            </span>
                          )}
                        </small>
                      </span>
                      <strong
                        className={`tx-amount ${item.own_transfer ? "own-transfer" : item.kind}`}
                      >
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
