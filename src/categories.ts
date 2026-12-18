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

// Tons naturais que combinam com o verde da Pocket e continuam distinguíveis entre si.
export const CATEGORY_COLORS: Record<Category, string> = {
  alimentacao: "#2f7d57",
  transporte: "#3f6e8c",
  casa: "#1f4d3a",
  saude: "#b5534a",
  lazer: "#c98a2b",
  compras: "#8a6a4a",
  subscricoes: "#6f5a8c",
  educacao: "#5f8f7a",
  viagens: "#2d8a8a",
  salario: "#2f8f5b",
  transferencias: "#7a8a80",
  outros: "#a3a89f",
};
