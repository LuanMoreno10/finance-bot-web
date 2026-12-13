export const CATEGORIES = [
  "alimentacao",
  "transporte",
  "casa",
  "saude",
  "lazer",
  "compras",
  "subscricoes",
  "educacao",
  "viagens",
  "salario",
  "transferencias",
  "outros",
] as const;

export type Category = (typeof CATEGORIES)[number];

export type Kind = "expense" | "income";

export const EXPENSE_CATEGORIES: Category[] = CATEGORIES.filter((c) => c !== "salario");

export const INCOME_CATEGORIES: Category[] = ["salario", "transferencias", "outros"];

export const CATEGORY_LABELS: Record<Category, string> = {
  alimentacao: "Alimentação",
  transporte: "Transporte",
  casa: "Casa",
  saude: "Saúde",
  lazer: "Lazer",
  compras: "Compras",
  subscricoes: "Subscrições",
  educacao: "Educação",
  viagens: "Viagens",
  salario: "Salário",
  transferencias: "Transferências",
  outros: "Outros",
};

export const CATEGORY_ICONS: Record<Category, string> = {
  alimentacao: "🛒",
  transporte: "🚗",
  casa: "🏠",
  saude: "💊",
  lazer: "🎬",
  compras: "🛍️",
  subscricoes: "🔁",
  educacao: "📚",
  viagens: "✈️",
  salario: "💼",
  transferencias: "↔️",
  outros: "•",
};

export const CATEGORY_COLORS: Record<Category, string> = {
  alimentacao: "#0f766e",
  transporte: "#2563eb",
  casa: "#7c3aed",
  saude: "#db2777",
  lazer: "#ea580c",
  compras: "#ca8a04",
  subscricoes: "#0891b2",
  educacao: "#16a34a",
  viagens: "#9333ea",
  salario: "#15803d",
  transferencias: "#475569",
  outros: "#64748b",
};
