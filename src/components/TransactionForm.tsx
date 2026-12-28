import { X } from "lucide-react";
import { useState, type FormEvent } from "react";

import type { Card, Expense, ExpenseInput } from "../api";
import {
  CATEGORY_LABELS,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  type Category,
  type Kind,
} from "../categories";
import { decimalInput, todayIso } from "../format";
import { CategoryIcon } from "./CategoryIcon";

export type Prefill = { amount?: string; merchant?: string; description?: string; date?: string };

type Props = {
  expense: Expense | null;
  prefill?: Prefill;
  title?: string;
  cards: Card[];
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
  prefill,
  title: customTitle,
  cards,
  onSave,
  onDelete,
  onClose,
}: Props) {
  const [kind, setKind] = useState<Kind>(expense?.kind ?? "expense");
  const [amount, setAmount] = useState(
    expense ? decimalInput(expense.amount) : (prefill?.amount ?? ""),
  );
  const [merchant, setMerchant] = useState(expense?.merchant ?? prefill?.merchant ?? "");
  const [category, setCategory] = useState<Category>(expense?.category ?? "alimentacao");
  const [cardId, setCardId] = useState<number | null>(expense?.card_id ?? null);
  const [description, setDescription] = useState(
    expense?.description ?? prefill?.description ?? "",
  );
  const [date, setDate] = useState(expense?.date ?? prefill?.date ?? todayIso());
  const [ownTransfer, setOwnTransfer] = useState(expense?.own_transfer ?? false);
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
        own_transfer: ownTransfer,
      }),
    );
  }

  const title = customTitle ? customTitle : expense ? "Editar movimento" : "Novo movimento";

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <form
        className="sheet tx-sheet"
        onClick={(event) => event.stopPropagation()}
        onSubmit={submit}
      >
        <div className="sheet-handle" />
        <div className="sheet-head">
          <h2>{title}</h2>
          <button type="button" className="icon-button" aria-label="Fechar" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        {expense && SOURCE_LABELS[expense.source] && (
          <p className="muted small source-note">⚡ {SOURCE_LABELS[expense.source]}</p>
        )}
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

        <label className={`amount-field ${kind}`}>
          <span className="sr-only">Valor em euros</span>
          <input
            inputMode="decimal"
            placeholder="0,00"
            value={amount}
            style={{ width: `${Math.max(4, amount.length) + 0.5}ch` }}
            onChange={(e) => setAmount(e.target.value)}
            autoFocus={!expense}
            required
          />
          <span aria-hidden="true">€</span>
        </label>

        <div className="field-block">
          <span className="field-title" id="category-label">
            Categoria
          </span>
          <div className="category-chips" role="radiogroup" aria-labelledby="category-label">
            {categories.map((item) => (
              <button
                key={item}
                type="button"
                role="radio"
                aria-checked={category === item}
                className={category === item ? "chip active" : "chip"}
                onClick={() => setCategory(item)}
              >
                <CategoryIcon category={item} size={16} />
                {CATEGORY_LABELS[item]}
              </button>
            ))}
          </div>
        </div>

        <div className="field-group">
          <label className="field-row">
            <span>{kind === "income" ? "De quem" : "Onde"}</span>
            <input
              value={merchant}
              maxLength={120}
              placeholder={kind === "income" ? "Empresa, pessoa" : "Continente, Uber…"}
              onChange={(e) => setMerchant(e.target.value)}
            />
          </label>
          <label className="field-row">
            <span>Cartão</span>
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
          <label className="field-row">
            <span>Data</span>
            <input
              type="date"
              value={date}
              max={todayIso()}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </label>
          <label className="field-row">
            <span>Nota</span>
            <input
              value={description}
              maxLength={255}
              placeholder="Opcional"
              onChange={(e) => setDescription(e.target.value)}
            />
          </label>
          <label className="field-row own-transfer-row">
            <span>
              Entre contas minhas
              <small className="block">Não conta como entrada nem saída</small>
            </span>
            <input
              type="checkbox"
              role="switch"
              className="switch"
              checked={ownTransfer}
              onChange={(e) => setOwnTransfer(e.target.checked)}
            />
          </label>
        </div>

        {error && <p className="error">{error}</p>}
        <button type="submit" className="wide submit-button" disabled={busy}>
          {busy
            ? "A guardar…"
            : expense
              ? "Guardar alterações"
              : `Guardar ${kind === "income" ? "entrada" : "saída"}`}
        </button>
        {onDelete && (
          <button
            type="button"
            className="link danger-text delete-link"
            disabled={busy}
            onClick={() => window.confirm("Apagar este movimento?") && run(onDelete)}
          >
            Apagar movimento
          </button>
        )}
      </form>
    </div>
  );
}
