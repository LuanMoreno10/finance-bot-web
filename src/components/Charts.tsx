// Gráficos do Resumo. Ficam num ficheiro à parte para o Recharts (a maior biblioteca da app)
// só ser descarregado quando o Resumo os mostra, e não no arranque.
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

import type { MonthTotal } from "../api";
import { CATEGORY_COLORS, type Category } from "../categories";
import { formatMoney, MONTH_NAMES } from "../format";

export type Slice = { category: Category; value: number };

export function CategoryDonut({ slices, total }: { slices: Slice[]; total: number }) {
  return (
    <div className="chart-donut">
      <div className="donut-total">
        <small className="muted">Total</small>
        <strong>{formatMoney(total)}</strong>
      </div>
      <ResponsiveContainer>
        <PieChart>
          <Pie
            data={slices}
            dataKey="value"
            nameKey="category"
            innerRadius="70%"
            outerRadius="98%"
            startAngle={90}
            endAngle={-270}
            paddingAngle={slices.length > 1 ? 2 : 0}
          >
            {slices.map((slice) => (
              <Cell key={slice.category} fill={CATEGORY_COLORS[slice.category]} stroke="none" />
            ))}
          </Pie>
          <Tooltip formatter={(value) => formatMoney(Number(value))} labelFormatter={() => ""} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function HistoryBars({ history }: { history: MonthTotal[] }) {
  return (
    <div className="chart-bars">
      <ResponsiveContainer>
        <BarChart
          barGap={2}
          data={history.map((item) => ({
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
          <Bar dataKey="income" name="Entradas" fill="var(--chart-in)" radius={[6, 6, 0, 0]} />
          <Bar dataKey="total" name="Saídas" fill="var(--chart-out)" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
