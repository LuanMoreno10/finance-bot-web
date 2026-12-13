import { useCallback, useState } from "react";
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { api, type Card, type Scope } from "../api";
import { BudgetBar } from "../components/BudgetBar";
import { CardVisual } from "../components/CardVisual";
import { MonthPicker } from "../components/MonthPicker";
import { ScopeSwitch } from "../components/ScopeSwitch";
import { CATEGORY_COLORS, CATEGORY_LABELS } from "../categories";
import { currentMonth, formatMoney, MONTH_NAMES } from "../format";
import { navigate } from "../router";
import { useLoad } from "../useLoad";

type Props = {
  scope: Scope;
  cards: Card[];
  version: number;
  onScopeChange: (scope: Scope) => void;
  onSessionExpired: () => void;
};

export function Dashboard({ scope, cards, version, onScopeChange, onSessionExpired }: Props) {
  const [month, setMonth] = useState(currentMonth);
  const loadSummary = useCallback(
    () => api.summary(month.year, month.month, scope),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [month, scope, version],
  );
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const loadHistory = useCallback(() => api.history(scope, 6), [scope, version]);
  const summary = useLoad(loadSummary, onSessionExpired);
  const history = useLoad(loadHistory, onSessionExpired);

  const data = summary.data;
  const total = Number(data?.total ?? 0);
  const income = Number(data?.income ?? 0);
  const balance = Number(data?.balance ?? 0);
  const previous = Number(data?.previous_month_total ?? 0);
  const change = previous > 0 ? Math.round(((total - previous) / previous) * 100) : null;
  const slices = (data?.by_category ?? [])
    .map((item) => ({ ...item, value: Number(item.total) }))
    .sort((a, b) => b.value - a.value);

  return (
    <section>
      <MonthPicker value={month} onChange={setMonth} />
      <ScopeSwitch value={scope} onChange={onScopeChange} />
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
            {change !== null && (
              <small className={change > 0 ? "up" : "down"}>
                {change > 0 ? "▲" : "▼"} {Math.abs(change)}% vs. mês anterior
              </small>
            )}
          </span>
          <span>
            <small>Média diária</small>
            <strong>{formatMoney(data?.daily_average ?? 0)}</strong>
          </span>
        </div>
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
        <h2>Por categoria</h2>
        {slices.length === 0 ? (
          <p className="muted">{summary.loading ? "A carregar…" : "Sem despesas neste mês."}</p>
        ) : (
          <div className="split">
            <div className="chart-donut">
              <ResponsiveContainer>
                <PieChart>
                  <Pie
                    data={slices}
                    dataKey="value"
                    nameKey="category"
                    innerRadius="58%"
                    outerRadius="95%"
                    paddingAngle={slices.length > 1 ? 2 : 0}
                  >
                    {slices.map((slice) => (
                      <Cell
                        key={slice.category}
                        fill={CATEGORY_COLORS[slice.category]}
                        stroke="none"
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => formatMoney(Number(value))}
                    labelFormatter={() => ""}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <ul className="legend">
              {slices.map((slice) => (
                <li key={slice.category}>
                  <span className="dot" style={{ background: CATEGORY_COLORS[slice.category] }} />
                  <span>{CATEGORY_LABELS[slice.category]}</span>
                  <strong>{formatMoney(slice.value)}</strong>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {scope === "mine" && (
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
      )}

      <div className="card">
        <div className="card-head">
          <h2>Últimos 6 meses</h2>
          <span className="chart-key">
            <span className="dot income-dot" /> Entradas <span className="dot spent-dot" /> Saídas
          </span>
        </div>
        <div className="chart-bars">
          <ResponsiveContainer>
            <BarChart
              barGap={2}
              data={(history.data ?? []).map((item) => ({
                label: MONTH_NAMES[item.month - 1].slice(0, 3),
                income: Number(item.income ?? 0),
                total: Number(item.total),
              }))}
            >
              <XAxis dataKey="label" tickLine={false} axisLine={false} />
              <YAxis hide />
              <Tooltip
                formatter={(value) => formatMoney(Number(value))}
                cursor={{ fill: "var(--hover)" }}
              />
              <Bar dataKey="income" name="Entradas" fill="var(--ok)" radius={[6, 6, 0, 0]} />
              <Bar dataKey="total" name="Saídas" fill="var(--accent)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
}
