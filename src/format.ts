const money = new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR" });

export const MONTH_NAMES = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

export function formatMoney(value: string | number): string {
  return money.format(Number(value));
}

/** Parte de um total em percentagem inteira; o que é pouco mas não é zero fica "<1%". */
export function formatShare(value: number, total: number): string {
  const percent = total > 0 ? (value / total) * 100 : 0;
  return percent > 0 && percent < 1 ? "<1%" : `${Math.round(percent)}%`;
}

/** Valor da API ("600.00") como se escreve em Portugal ("600,00"), para os campos. */
export function decimalInput(value: string): string {
  return value.replace(".", ",");
}

export function formatDate(iso: string): string {
  const [year, month, day] = iso.split("-");
  return `${day}/${month}/${year}`;
}

export function todayIso(): string {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

export type YearMonth = { year: number; month: number };

export function currentMonth(): YearMonth {
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1 };
}

export function shiftMonth({ year, month }: YearMonth, delta: number): YearMonth {
  const index = year * 12 + (month - 1) + delta;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

export function monthBounds({ year, month }: YearMonth): { from: string; to: string } {
  const last = new Date(year, month, 0).getDate();
  const mm = String(month).padStart(2, "0");
  return { from: `${year}-${mm}-01`, to: `${year}-${mm}-${String(last).padStart(2, "0")}` };
}

export function monthLabel({ year, month }: YearMonth): string {
  const name = MONTH_NAMES[month - 1];
  return `${name[0].toUpperCase()}${name.slice(1)} de ${year}`;
}

const weekday = new Intl.DateTimeFormat("pt-PT", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

export function dayLabel(iso: string): string {
  const today = todayIso();
  if (iso === today) return "Hoje";
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (
    date.getFullYear() === yesterday.getFullYear() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getDate() === yesterday.getDate()
  ) {
    return "Ontem";
  }
  const label = weekday.format(date);
  return label[0].toUpperCase() + label.slice(1);
}

export function signedMoney(value: string | number, kind: "expense" | "income"): string {
  return kind === "income" ? `+${formatMoney(value)}` : `−${formatMoney(value)}`;
}
