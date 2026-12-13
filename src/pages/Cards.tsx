import { useState, type FormEvent } from "react";

import { api, type Card, type CardInput, type CardNetwork, type CardType } from "../api";
import { CardVisual } from "../components/CardVisual";
import { formatMoney } from "../format";
import { navigate } from "../router";

const COLORS = ["#0f766e", "#1e3a8a", "#111827", "#7c2d12", "#9d174d", "#4c1d95", "#b45309"];

const EMPTY: CardInput = {
  name: "",
  issuer: null,
  last4: null,
  type: "debit",
  network: "visa",
  color: COLORS[0],
  is_shared: false,
};

type Props = {
  cards: Card[];
  userId: number;
  loading: boolean;
  onChanged: () => void;
};

export function Cards({ cards, userId, loading, onChanged }: Props) {
  const [editing, setEditing] = useState<Card | "new" | null>(null);

  return (
    <section>
      <p className="muted intro">
        Os teus cartões, como na Wallet. Servem para saberes de onde sai e entra o dinheiro; a
        Pocket nunca pede nem guarda o número completo.
      </p>
      {loading && cards.length === 0 && <div className="skeleton-card" />}
      <div className="wallet-stack">
        {cards.map((card) => (
          <CardVisual
            key={card.id}
            card={card}
            onClick={() => navigate(`/movimentos?cartao=${card.id}`)}
          />
        ))}
      </div>
      {cards.length > 0 && (
        <div className="card">
          <h2>Este mês</h2>
          <ul className="card-summary">
            {cards.map((card) => (
              <li key={card.id}>
                <span className="dot" style={{ background: card.color }} />
                <span>{card.name}</span>
                <small className="muted">
                  −{formatMoney(card.month_spent)} · +{formatMoney(card.month_income)}
                </small>
                {card.user_id === userId && (
                  <button type="button" className="link" onClick={() => setEditing(card)}>
                    Editar
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
      <button type="button" className="wide" onClick={() => setEditing("new")}>
        + Adicionar cartão
      </button>
      {editing && (
        <CardForm
          card={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={onChanged}
        />
      )}
    </section>
  );
}

function CardForm({
  card,
  onClose,
  onSaved,
}: {
  card: Card | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [value, setValue] = useState<CardInput>(card ? { ...card } : EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof CardInput>(key: K, v: CardInput[K]) =>
    setValue((current) => ({ ...current, [key]: v }));

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    try {
      await action();
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocorreu um erro.");
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const input = {
      ...value,
      name: value.name.trim(),
      issuer: value.issuer?.trim() || null,
      last4: value.last4?.trim() || null,
    };
    if (input.last4 && !/^\d{4}$/.test(input.last4)) {
      setError("Os últimos dígitos são 4 números.");
      return;
    }
    run(() => (card ? api.updateCard(card.id, input) : api.createCard(input)));
  }

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <form className="sheet" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <div className="sheet-handle" />
        <h2>{card ? "Editar cartão" : "Novo cartão"}</h2>
        <CardVisual card={{ ...value, name: value.name || "O meu cartão" }} compact />
        <label>
          Nome
          <input
            value={value.name}
            maxLength={60}
            placeholder="Ex.: Revolut, Millennium débito"
            onChange={(e) => set("name", e.target.value)}
            required
          />
        </label>
        <div className="form-row">
          <label>
            Banco
            <input
              value={value.issuer ?? ""}
              maxLength={60}
              placeholder="Ex.: CGD"
              onChange={(e) => set("issuer", e.target.value)}
            />
          </label>
          <label>
            Últimos 4 dígitos
            <input
              value={value.last4 ?? ""}
              inputMode="numeric"
              maxLength={4}
              placeholder="1234"
              onChange={(e) => set("last4", e.target.value.replace(/\D/g, ""))}
            />
          </label>
        </div>
        <div className="form-row">
          <label>
            Tipo
            <select value={value.type} onChange={(e) => set("type", e.target.value as CardType)}>
              <option value="debit">Débito</option>
              <option value="credit">Crédito</option>
              <option value="meal">Refeição</option>
              <option value="prepaid">Pré-pago</option>
            </select>
          </label>
          <label>
            Rede
            <select
              value={value.network}
              onChange={(e) => set("network", e.target.value as CardNetwork)}
            >
              <option value="visa">Visa</option>
              <option value="mastercard">Mastercard</option>
              <option value="amex">American Express</option>
              <option value="other">Outra</option>
            </select>
          </label>
        </div>
        <div className="swatches" role="radiogroup" aria-label="Cor">
          {COLORS.map((color) => (
            <button
              key={color}
              type="button"
              role="radio"
              aria-checked={value.color === color}
              aria-label={color}
              className={value.color === color ? "active" : ""}
              style={{ background: color }}
              onClick={() => set("color", color)}
            />
          ))}
        </div>
        <label className="check">
          <input
            type="checkbox"
            checked={value.is_shared}
            onChange={(e) => set("is_shared", e.target.checked)}
          />
          Cartão da casa (os outros membros também o veem)
        </label>
        {error && <p className="error">{error}</p>}
        <div className="actions">
          {card && (
            <button
              type="button"
              className="danger"
              disabled={busy}
              onClick={() =>
                window.confirm("Apagar este cartão? Os movimentos ficam, sem cartão.") &&
                run(() => api.deleteCard(card.id))
              }
            >
              Apagar
            </button>
          )}
          <button type="button" className="secondary" onClick={onClose} disabled={busy}>
            Cancelar
          </button>
          <button type="submit" disabled={busy}>
            Guardar
          </button>
        </div>
      </form>
    </div>
  );
}
