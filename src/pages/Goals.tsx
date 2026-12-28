import { Plus, X } from "lucide-react";
import { useCallback, useState, type FormEvent } from "react";

import { api, type Goal, type GoalInput } from "../api";
import { decimalInput, formatMoney, todayIso } from "../format";
import { useLoad } from "../useLoad";
import { BackToProfile } from "./profile/shared";

// Ideias para começar: a pessoa pode escolher uma ou escrever a sua.
const SUGGESTIONS = [
  { emoji: "🏠", name: "Casa" },
  { emoji: "🛟", name: "Fundo de emergência" },
  { emoji: "🚗", name: "Carro" },
  { emoji: "✈️", name: "Viagem" },
  { emoji: "🎓", name: "Estudos" },
  { emoji: "💍", name: "Casamento" },
  { emoji: "💻", name: "Tecnologia" },
  { emoji: "🎁", name: "Prendas" },
];

const EMOJIS = ["🎯", "🏠", "🛟", "🚗", "✈️", "🎓", "💍", "💻", "👶", "🐶", "🏖️", "🎁"];

const monthYear = new Intl.DateTimeFormat("pt-PT", { month: "short", year: "numeric" });

function parseAmount(value: string): string | null {
  const normalized = value.replace(/\s/g, "").replace(",", ".");
  const number = Number(normalized);
  return normalized && Number.isFinite(number) ? number.toFixed(2) : null;
}

/** Quanto falta pôr de parte por mês para chegar à meta na data escolhida. */
function monthlyNeeded(goal: Goal): number | null {
  if (!goal.target_date || goal.completed) return null;
  const [year, month] = goal.target_date.split("-").map(Number);
  const now = new Date();
  const months = (year - now.getFullYear()) * 12 + (month - (now.getMonth() + 1));
  if (months <= 0) return null;
  return Number(goal.remaining) / months;
}

type Sheet = { type: "new" } | { type: "edit"; goal: Goal } | { type: "money"; goal: Goal };

export function Goals({ onSessionExpired }: { onSessionExpired: () => void }) {
  const load = useCallback(() => api.goals(), []);
  const { data, error, reload } = useLoad(load, onSessionExpired);
  const [sheet, setSheet] = useState<Sheet | null>(null);

  const goals = data ?? [];
  const saved = goals.reduce((sum, g) => sum + Number(g.saved_amount), 0);
  const target = goals.reduce((sum, g) => sum + Number(g.target_amount), 0);
  const overall = target > 0 ? Math.min(100, Math.round((saved / target) * 100)) : 0;

  return (
    <section className="goals">
      <BackToProfile />
      {error && <p className="error">{error}</p>}

      {goals.length > 0 && (
        <div className="hero card goals-hero">
          <small>Total poupado</small>
          <strong className="hero-value">{formatMoney(saved)}</strong>
          <div className="goal-bar on-hero" aria-hidden="true">
            <span style={{ width: `${overall}%` }} />
          </div>
          <small>
            {overall}% de {formatMoney(target)} em {goals.length}{" "}
            {goals.length === 1 ? "objetivo" : "objetivos"}
          </small>
        </div>
      )}

      {data && goals.length === 0 && (
        <div className="card goals-empty">
          <span className="goals-empty-icon" aria-hidden="true">
            🎯
          </span>
          <h2>Para que estás a poupar?</h2>
          <p className="muted">
            Cria objetivos teus, com a meta que quiseres, e vai registando o que pões de parte.
          </p>
          <button type="button" onClick={() => setSheet({ type: "new" })}>
            Criar o primeiro objetivo
          </button>
        </div>
      )}

      <div className="goal-list">
        {goals.map((goal) => {
          const perMonth = monthlyNeeded(goal);
          return (
            <article key={goal.id} className={goal.completed ? "card goal done" : "card goal"}>
              <button
                type="button"
                className="goal-main"
                onClick={() => setSheet({ type: "edit", goal })}
                aria-label={`Editar ${goal.name}`}
              >
                <span className="goal-emoji" aria-hidden="true">
                  {goal.emoji ?? "🎯"}
                </span>
                <span className="goal-text">
                  <strong>{goal.name}</strong>
                  <small className="muted">
                    {goal.completed
                      ? "Meta atingida 🎉"
                      : goal.target_date
                        ? `Até ${monthYear.format(new Date(goal.target_date))}`
                        : `Faltam ${formatMoney(goal.remaining)}`}
                  </small>
                </span>
                <span className="goal-percent">{goal.percent}%</span>
              </button>
              <div className="goal-bar" aria-hidden="true">
                <span style={{ width: `${goal.percent}%` }} />
              </div>
              <div className="goal-foot">
                <small>
                  <strong>{formatMoney(goal.saved_amount)}</strong>
                  <span className="muted"> de {formatMoney(goal.target_amount)}</span>
                  {perMonth !== null && (
                    <span className="muted block">≈ {formatMoney(perMonth)} por mês</span>
                  )}
                </small>
                <button
                  type="button"
                  className="goal-add"
                  onClick={() => setSheet({ type: "money", goal })}
                >
                  <Plus size={16} strokeWidth={2.5} aria-hidden="true" />
                  Poupar
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {goals.length > 0 && (
        <button type="button" className="secondary wide" onClick={() => setSheet({ type: "new" })}>
          Novo objetivo
        </button>
      )}

      {sheet?.type === "new" && (
        <GoalForm
          goal={null}
          onClose={() => setSheet(null)}
          onSave={async (input) => {
            await api.createGoal(input);
            reload();
          }}
        />
      )}
      {sheet?.type === "edit" && (
        <GoalForm
          goal={sheet.goal}
          onClose={() => setSheet(null)}
          onSave={async (input) => {
            await api.updateGoal(sheet.goal.id, input);
            reload();
          }}
          onDelete={async () => {
            await api.deleteGoal(sheet.goal.id);
            reload();
          }}
        />
      )}
      {sheet?.type === "money" && (
        <MoneyForm
          goal={sheet.goal}
          onClose={() => setSheet(null)}
          onSave={async (amount) => {
            await api.addToGoal(sheet.goal.id, amount);
            reload();
          }}
        />
      )}
    </section>
  );
}

function useSubmit(onClose: () => void) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  return { busy, error, setError, run };
}

function GoalForm({
  goal,
  onSave,
  onDelete,
  onClose,
}: {
  goal: Goal | null;
  onSave: (input: GoalInput) => Promise<void>;
  onDelete?: () => Promise<void>;
  onClose: () => void;
}) {
  const [name, setName] = useState(goal?.name ?? "");
  const [emoji, setEmoji] = useState(goal?.emoji ?? "🎯");
  const [targetAmount, setTargetAmount] = useState(decimalInput(goal?.target_amount ?? ""));
  const [savedAmount, setSavedAmount] = useState(goal ? decimalInput(goal.saved_amount) : "");
  const [targetDate, setTargetDate] = useState(goal?.target_date ?? "");
  const { busy, error, setError, run } = useSubmit(onClose);

  function submit(event: FormEvent) {
    event.preventDefault();
    const target = parseAmount(targetAmount);
    const saved = savedAmount.trim() ? parseAmount(savedAmount) : "0.00";
    if (!name.trim()) return setError("Dá um nome ao objetivo.");
    if (!target || Number(target) <= 0) return setError("Indica uma meta maior que zero.");
    if (saved === null || Number(saved) < 0) return setError("O valor poupado não é válido.");
    run(() =>
      onSave({
        name: name.trim(),
        emoji,
        target_amount: target,
        saved_amount: saved,
        target_date: targetDate || null,
      }),
    );
  }

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <form className="sheet tx-sheet" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <div className="sheet-handle" />
        <div className="sheet-head">
          <h2>{goal ? "Editar objetivo" : "Novo objetivo"}</h2>
          <button type="button" className="icon-button" aria-label="Fechar" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        {!goal && (
          <div className="field-block">
            <span className="field-title">Ideias</span>
            <div className="category-chips">
              {SUGGESTIONS.map((item) => (
                <button
                  key={item.name}
                  type="button"
                  className={name === item.name ? "chip active" : "chip"}
                  onClick={() => {
                    setName(item.name);
                    setEmoji(item.emoji);
                  }}
                >
                  <span aria-hidden="true">{item.emoji}</span>
                  {item.name}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="field-block">
          <span className="field-title" id="emoji-label">
            Ícone
          </span>
          <div className="emoji-picker" role="radiogroup" aria-labelledby="emoji-label">
            {EMOJIS.map((item) => (
              <button
                key={item}
                type="button"
                role="radio"
                aria-checked={emoji === item}
                className={emoji === item ? "active" : ""}
                onClick={() => setEmoji(item)}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <div className="field-group">
          <label className="field-row">
            <span>Nome</span>
            <input
              value={name}
              maxLength={60}
              placeholder="Ex.: Casa"
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label className="field-row">
            <span>Meta</span>
            <input
              inputMode="decimal"
              value={targetAmount}
              placeholder="0,00 €"
              onChange={(e) => setTargetAmount(e.target.value)}
            />
          </label>
          <label className="field-row">
            <span>Já tenho</span>
            <input
              inputMode="decimal"
              value={savedAmount}
              placeholder="0,00 €"
              onChange={(e) => setSavedAmount(e.target.value)}
            />
          </label>
          <label className="field-row">
            <span>Até quando</span>
            <input
              type="date"
              value={targetDate}
              min={todayIso()}
              onChange={(e) => setTargetDate(e.target.value)}
            />
          </label>
        </div>
        <p className="muted small form-hint">
          A data é opcional. Com ela, dizemos quanto pôr de parte por mês.
        </p>

        {error && <p className="error">{error}</p>}
        <button type="submit" className="wide submit-button" disabled={busy}>
          {busy ? "A guardar…" : goal ? "Guardar alterações" : "Criar objetivo"}
        </button>
        {onDelete && (
          <button
            type="button"
            className="link danger-text delete-link"
            disabled={busy}
            onClick={() => window.confirm(`Apagar o objetivo ${goal?.name}?`) && run(onDelete)}
          >
            Apagar objetivo
          </button>
        )}
      </form>
    </div>
  );
}

function MoneyForm({
  goal,
  onSave,
  onClose,
}: {
  goal: Goal;
  onSave: (amount: string) => Promise<void>;
  onClose: () => void;
}) {
  const [mode, setMode] = useState<"add" | "take">("add");
  const [amount, setAmount] = useState("");
  const { busy, error, setError, run } = useSubmit(onClose);

  function submit(event: FormEvent) {
    event.preventDefault();
    const value = parseAmount(amount);
    if (!value || Number(value) <= 0) return setError("Indica um valor maior que zero.");
    run(() => onSave(mode === "add" ? value : `-${value}`));
  }

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <form className="sheet tx-sheet" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <div className="sheet-handle" />
        <div className="sheet-head">
          <h2>
            {goal.emoji ?? "🎯"} {goal.name}
          </h2>
          <button type="button" className="icon-button" aria-label="Fechar" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <div className="segmented kind-switch">
          <button
            type="button"
            className={mode === "add" ? "active income" : ""}
            onClick={() => setMode("add")}
          >
            Pôr de parte
          </button>
          <button
            type="button"
            className={mode === "take" ? "active" : ""}
            onClick={() => setMode("take")}
          >
            Retirar
          </button>
        </div>
        <label className={`amount-field ${mode === "add" ? "income" : ""}`}>
          <span className="sr-only">Valor em euros</span>
          <input
            inputMode="decimal"
            placeholder="0,00"
            value={amount}
            autoFocus
            style={{ width: `${Math.max(4, amount.length) + 0.5}ch` }}
            onChange={(e) => setAmount(e.target.value)}
          />
          <span aria-hidden="true">€</span>
        </label>
        <p className="muted small form-hint center-text">
          Tens {formatMoney(goal.saved_amount)} de {formatMoney(goal.target_amount)}.
        </p>
        {error && <p className="error">{error}</p>}
        <button type="submit" className="wide submit-button" disabled={busy}>
          {busy ? "A guardar…" : mode === "add" ? "Adicionar" : "Retirar"}
        </button>
      </form>
    </div>
  );
}
