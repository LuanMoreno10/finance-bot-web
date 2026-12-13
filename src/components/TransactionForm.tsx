import { useState, type FormEvent } from "react";

import type { Card, Expense, ExpenseInput, Visibility } from "../api";
import {
  CATEGORY_LABELS,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  type Category,
  type Kind,
} from "../categories";
import { todayIso } from "../format";

type Props = {
  expense: Expense | null;
  cards: Card[];
  readOnly?: boolean;
  onSave: (input: ExpenseInput) => Promise<void>;
  onDelete?: () => Promise<void>;
  onClose: () => void;
};

const SOURCE_LABELS: Record<string, string> = {
  shortcut: "Registado pelo Atalho do iPhone",
  notification: "Registado a partir de uma notificação do banco",
  whatsapp: "Registado pelo WhatsApp",
  csv: "Importado de um extrato",
  bank: "Importado do banco",
};

export function TransactionForm({
  expense,
  cards,
  readOnly = false,
  onSave,
  onDelete,
  onClose,
}: Props) {
  const [kind, setKind] = useState<Kind>(expense?.kind ?? "expense");
  const [amount, setAmount] = useState(expense ? expense.amount : "");
  const [merchant, setMerchant] = useState(expense?.merchant ?? "");
  const [category, setCategory] = useState<Category>(expense?.category ?? "alimentacao");
  const [cardId, setCardId] = useState<number | null>(expense?.card_id ?? null);
  const [description, setDescription] = useState(expense?.description ?? "");
  const [date, setDate] = useState(expense?.date ?? todayIso());
  const [visibility, setVisibility] = useState<Visibility>(expense?.visibility ?? "personal");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const categories = kind === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  function changeKind(next: Kind) {
    setKind(next);
    const allowed = next === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    if (!allowed.includes(category)) setCategory(next === "income" ? "salario" : "alimentacao");
  }

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocorreu um erro.");
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const normalized = amount.replace(/\s/g, "").replace(",", ".");
    if (!(Number(normalized) > 0)) {
      setError("Indica um valor maior que zero.");
      return;
    }
    run(() =>
      onSave({
        kind,
        amount: Number(normalized).toFixed(2),
        merchant: merchant.trim() || null,
        category,
        card_id: cardId,
        description: description.trim() || null,
        date,
        visibility,
      }),
    );
  }

  const title = readOnly
    ? "Movimento da casa"
    : expense
      ? "Editar movimento"
      : kind === "income"
        ? "Nova entrada"
        : "Nova saída";

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <form className="sheet" onClick={(event) => event.stopPropagation()} onSubmit={submit}>
        <div className="sheet-handle" />
        <h2>{title}</h2>
        {readOnly && expense && (
          <p className="muted">
            Criado por {expense.user.name || expense.user.email || "outro membro"}. Só quem o criou
            o pode alterar.
          </p>
        )}
        {expense && SOURCE_LABELS[expense.source] && (
          <p className="muted small">⚡ {SOURCE_LABELS[expense.source]}</p>
        )}
        <fieldset disabled={readOnly}>
          <div className="segmented kind-switch" role="tablist" aria-label="Tipo de movimento">
            <button
              type="button"
              className={kind === "expense" ? "active" : ""}
              aria-selected={kind === "expense"}
              onClick={() => changeKind("expense")}
            >
              Saída
            </button>
            <button
              type="button"
              className={kind === "income" ? "active income" : ""}
              aria-selected={kind === "income"}
              onClick={() => changeKind("income")}
            >
              Entrada
            </button>
          </div>
          <label className="amount-field">
            <span className="sr-only">Valor em euros</span>
            <input
              inputMode="decimal"
              placeholder="0,00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              autoFocus={!expense}
              required
            />
            <span aria-hidden="true">€</span>
          </label>
          <label>
            {kind === "income" ? "De quem" : "Onde"}
            <input
              value={merchant}
              maxLength={120}
              placeholder={kind === "income" ? "Ex.: Empresa, João" : "Ex.: Continente, Uber"}
              onChange={(e) => setMerchant(e.target.value)}
            />
          </label>
          <div className="form-row">
            <label>
              Categoria
              <select value={category} onChange={(e) => setCategory(e.target.value as Category)}>
                {categories.map((item) => (
                  <option key={item} value={item}>
                    {CATEGORY_LABELS[item]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Cartão
              <select
                value={cardId ?? ""}
                onChange={(e) => setCardId(e.target.value ? Number(e.target.value) : null)}
              >
                <option value="">Nenhum</option>
                {cards.map((card) => (
                  <option key={card.id} value={card.id}>
                    {card.name}
                    {card.last4 ? ` ·${card.last4}` : ""}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="form-row">
            <label>
              Data
              <input
                type="date"
                value={date}
                max={todayIso()}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </label>
            <label>
              Nota
              <input
                value={description}
                maxLength={255}
                onChange={(e) => setDescription(e.target.value)}
              />
            </label>
          </div>
          <label className="check">
            <input
              type="checkbox"
              checked={visibility === "shared"}
              onChange={(e) => setVisibility(e.target.checked ? "shared" : "personal")}
            />
            Partilhar com a casa
          </label>
        </fieldset>
        {error && <p className="error">{error}</p>}
        <div className="actions">
          {onDelete && !readOnly && (
            <button
              type="button"
              className="danger"
              disabled={busy}
              onClick={() => window.confirm("Apagar este movimento?") && run(onDelete)}
            >
              Apagar
            </button>
          )}
          <button type="button" className="secondary" onClick={onClose} disabled={busy}>
            {readOnly ? "Fechar" : "Cancelar"}
          </button>
          {!readOnly && (
            <button type="submit" disabled={busy}>
              Guardar
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
