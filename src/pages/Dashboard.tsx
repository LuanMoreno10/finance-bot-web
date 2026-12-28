import { lazy, Suspense, useCallback, useState } from "react";

import { api, type Card } from "../api";
import { BudgetBar } from "../components/BudgetBar";
import { CardVisual } from "../components/CardVisual";
import { MerchantAvatar } from "../components/MerchantAvatar";
import { MonthPicker } from "../components/MonthPicker";
import { CATEGORY_COLORS, CATEGORY_LABELS } from "../categories";
import { currentMonth, dayLabel, formatMoney, formatShare, signedMoney } from "../format";
import { displayName } from "../merchants";
import { navigate } from "../router";
import { useLoad } from "../useLoad";

const CategoryDonut = lazy(() =>
  import("../components/Charts").then((m) => ({ default: m.CategoryDonut })),
);
const HistoryBars = lazy(() =>
  import("../components/Charts").then((m) => ({ default: m.HistoryBars })),
);

type Props = {
  cards: Card[];
  version: number;
  onSessionExpired: () => void;
};

export function Dashboard({ cards, version, onSessionExpired }: Props) {
  const [month, setMonth] = useState(currentMonth);
  const loadSummary = useCallback(
    () => api.summary(month.year, month.month),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [month, version],
  );
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const loadHistory = useCallback(() => api.history(6), [version]);
  const summary = useLoad(loadSummary, onSessionExpired);
  const history = useLoad(loadHistory, onSessionExpired);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const loadIncoming = useCallback(() => api.expenses({ kind: "income", limit: 3 }), [version]);
  const incoming = useLoad(loadIncoming, onSessionExpired);

  const data = summary.data;
  const total = Number(data?.total ?? 0);
  const income = Number(data?.income ?? 0);
  const balance = Number(data?.balance ?? 0);
  const previous = Number(data?.previous_month_total ?? 0);
  const change = previous > 0 ? Math.round(((total - previous) / previous) * 100) : null;
  const slices = (data?.by_category ?? [])
    .map((item) => ({ ...item, value: Number(item.total) }))
    .sort((a, b) => b.value - a.value);
  const slicesTotal = slices.reduce((sum, slice) => sum + slice.value, 0);

  return (
    <section>
      <MonthPicker value={month} onChange={setMonth} />
      {summary.error && <p className="error">{summary.error}</p>}

      <div className="hero card">
        <small>Saldo do mês</small>
        <strong className={`hero-value ${balance < 0 ? "negative" : ""}`}>
          {summary.loading && !data ? <span className="skeleton-text" /> : formatMoney(balance)}
        </strong>
        <div className="hero-split">
          <span>
            <small>Entradas</small>
            <strong className="income">+{formatMoney(income)}</strong>
          </span>
          <span>
            <small>Saídas</small>
            <strong>−{formatMoney(total)}</strong>
          </span>
          <span>
            <small>Média diária</small>
            <strong>{formatMoney(data?.daily_average ?? 0)}</strong>
          </span>
        </div>
        {change !== null && (
          <p className="hero-note">
            {change === 0
              ? "Gastaste o mesmo que no mês anterior"
              : `Gastaste ${Math.abs(change)}% ${change > 0 ? "mais" : "menos"} do que no mês anterior`}
          </p>
        )}
      </div>

      {cards.length > 0 && (
        <div className="card-strip" aria-label="Cartões">
          {cards.map((card) => (
            <CardVisual
              key={card.id}
              card={card}
              compact
              onClick={() => navigate(`/movimentos?cartao=${card.id}`)}
            />
          ))}
        </div>
      )}

      <div className="card">
        <div className="card-head">
          <h2>Últimas entradas</h2>
          <button
            type="button"
            className="link"
            onClick={() => navigate("/movimentos?tipo=income")}
          >
            Ver todas
          </button>
        </div>
        {(incoming.data ?? []).length === 0 ? (
          <p className="muted">
            {incoming.loading ? "A carregar…" : "Ainda não recebeste dinheiro registado."}
          </p>
        ) : (
          <ul className="mini-list">
            {incoming.data!.map((item) => (
              <li key={item.id}>
                <MerchantAvatar merchant={item.merchant} category={item.category} />
                <span className="mini-main">
                  <strong>{displayName(item.merchant || item.description || "Entrada")}</strong>
                  <small className="muted">
                    {dayLabel(item.date)}
                    {item.own_transfer && " · entre contas tuas"}
                  </small>
                </span>
                <strong className={item.own_transfer ? "own-transfer" : "income-amount"}>
                  {signedMoney(item.amount, "income")}
                </strong>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="card">
        <h2>Por categoria</h2>
        {slices.length === 0 ? (
          <p className="muted">{summary.loading ? "A carregar…" : "Sem despesas neste mês."}</p>
        ) : (
          <div className="category-split">
            <Suspense fallback={<div className="chart-donut chart-loading" />}>
              <CategoryDonut slices={slices} total={slicesTotal} />
            </Suspense>
            <ul className="legend">
              {slices.map((slice) => (
                <li key={slice.category}>
                  <span className="dot" style={{ background: CATEGORY_COLORS[slice.category] }} />
                  <span className="legend-name">{CATEGORY_LABELS[slice.category]}</span>
                  <small className="muted">{formatShare(slice.value, slicesTotal)}</small>
                  <strong>{formatMoney(slice.value)}</strong>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-head">
          <h2>Orçamentos</h2>
          <button type="button" className="link" onClick={() => navigate("/orcamentos")}>
            Gerir
          </button>
        </div>
        {(data?.budgets ?? []).length === 0 ? (
          <p className="muted">Ainda não definiste orçamentos.</p>
        ) : (
          data!.budgets.map((budget) => <BudgetBar key={budget.category} budget={budget} />)
        )}
      </div>

      <div className="card">
        <div className="card-head">
          <h2>Últimos 6 meses</h2>
          <span className="chart-key">
            <span className="dot income-dot" /> Entradas <span className="dot spent-dot" /> Saídas
          </span>
        </div>
        <Suspense fallback={<div className="chart-bars chart-loading" />}>
          <HistoryBars history={history.data ?? []} />
        </Suspense>
      </div>
    </section>
  );
}
