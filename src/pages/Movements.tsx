import { useCallback, useState } from "react";

import { api, type Card, type Expense, type Scope } from "../api";
import { MonthPicker } from "../components/MonthPicker";
import { ScopeSwitch } from "../components/ScopeSwitch";
import { TransactionForm } from "../components/TransactionForm";
import { TransactionList } from "../components/TransactionList";
import { CATEGORIES, CATEGORY_LABELS, type Category, type Kind } from "../categories";
import { currentMonth, formatMoney, monthBounds } from "../format";
import { useLoad } from "../useLoad";

type Props = {
  userId: number;
  cards: Card[];
  scope: Scope;
  version: number;
  onScopeChange: (scope: Scope) => void;
  onChanged: () => void;
  onSessionExpired: () => void;
};

const KIND_OPTIONS: { value: Kind | ""; label: string }[] = [
  { value: "", label: "Tudo" },
  { value: "expense", label: "Saídas" },
  { value: "income", label: "Entradas" },
];

export function Movements({
  userId,
  cards,
  scope,
  version,
  onScopeChange,
  onChanged,
  onSessionExpired,
}: Props) {
  const [month, setMonth] = useState(currentMonth);
  const [category, setCategory] = useState<Category | "">("");
  const [kind, setKind] = useState<Kind | "">("");
  const [cardId, setCardId] = useState<number | "">(() => {
    const fromHash = new URLSearchParams(window.location.hash.split("?")[1] ?? "").get("cartao");
    return fromHash ? Number(fromHash) : "";
  });
  const [editing, setEditing] = useState<Expense | null>(null);

  const load = useCallback(() => {
    const { from, to } = monthBounds(month);
    return api.expenses({ from, to, category, kind, cardId: cardId || undefined, scope });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [month, category, kind, cardId, scope, version]);
  const { data, error, loading, reload } = useLoad(load, onSessionExpired);

  const items = data ?? [];
  const spent = items.filter((i) => i.kind === "expense").reduce((s, i) => s + Number(i.amount), 0);
  const received = items
    .filter((i) => i.kind === "income")
    .reduce((s, i) => s + Number(i.amount), 0);

  return (
    <section>
      <MonthPicker value={month} onChange={setMonth} />
      <ScopeSwitch value={scope} onChange={onScopeChange} />
      <div className="segmented" role="tablist" aria-label="Tipo de movimento">
        {KIND_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={kind === option.value}
            className={kind === option.value ? "active" : ""}
            onClick={() => setKind(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
      <div className="toolbar">
        <select value={category} onChange={(e) => setCategory(e.target.value as Category | "")}>
          <option value="">Todas as categorias</option>
          {CATEGORIES.map((item) => (
            <option key={item} value={item}>
              {CATEGORY_LABELS[item]}
            </option>
          ))}
        </select>
        {cards.length > 0 && (
          <select
            value={cardId}
            onChange={(e) => setCardId(e.target.value ? Number(e.target.value) : "")}
          >
            <option value="">Todos os cartões</option>
            {cards.map((card) => (
              <option key={card.id} value={card.id}>
                {card.name}
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="totals-strip">
        <span>
          <small className="muted">Entradas</small>
          <strong className="income">+{formatMoney(received)}</strong>
        </span>
        <span>
          <small className="muted">Saídas</small>
          <strong>−{formatMoney(spent)}</strong>
        </span>
      </div>

      {error && <p className="error">{error}</p>}
      {loading && items.length === 0 && <div className="skeleton-list" aria-label="A carregar" />}
      {!loading && items.length === 0 && (
        <div className="empty card">
          <p>Sem movimentos neste mês.</p>
          <p className="muted">Toca em + para registar, ou liga a automação no Perfil.</p>
        </div>
      )}
      <TransactionList items={items} cards={cards} userId={userId} onSelect={setEditing} />

      {editing && (
        <TransactionForm
          expense={editing}
          cards={cards}
          readOnly={editing.user_id !== userId}
          onClose={() => setEditing(null)}
          onSave={async (input) => {
            await api.updateExpense(editing.id, input);
            reload();
            onChanged();
          }}
          onDelete={async () => {
            await api.deleteExpense(editing.id);
            reload();
            onChanged();
          }}
        />
      )}
    </section>
  );
}
