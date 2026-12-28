import type { Category, Kind } from "./categories";
import { OfflineError, trackSync } from "./sync";
import {
  CACHE_PREFIX,
  clearSession,
  loadSession,
  type Profile,
  type ProfileChanges,
  type Session,
} from "./session";

const API_URL = (import.meta.env.VITE_API_URL as string).replace(/\/$/, "");

export type Source = "manual" | "whatsapp" | "shortcut" | "notification" | "csv" | "bank";

export type Expense = {
  id: number;
  user_id: number;
  kind: Kind;
  source: Source;
  amount: string;
  category: Category;
  description: string | null;
  merchant: string | null;
  card_id: number | null;
  date: string;
  /** Dinheiro que só mudou de conta: aparece na lista, mas não conta nos totais. */
  own_transfer?: boolean;
  created_at: string;
};

export type ExpenseInput = {
  own_transfer?: boolean;
  amount: string;
  category: Category;
  description: string | null;
  merchant: string | null;
  card_id: number | null;
  kind: Kind;
  date: string;
};

export type CardType = "debit" | "credit" | "meal" | "prepaid";
export type CardNetwork = "visa" | "mastercard" | "amex" | "other";

export type CardInput = {
  name: string;
  issuer: string | null;
  last4: string | null;
  type: CardType;
  network: CardNetwork;
  color: string;
};

export type Card = CardInput & {
  id: number;
  user_id: number;
  created_at: string;
  month_spent: string;
  month_income: string;
};

export type ApiToken = {
  id: number;
  name: string;
  prefix: string;
  last_used_at: string | null;
  created_at: string;
};

export type IngestEvent = {
  id: number;
  status: "created" | "duplicate" | "failed";
  error: string | null;
  expense_id: number | null;
  created_at: string;
  payload: unknown;
};

export type Budget = {
  category: Category;
  monthly_limit: string;
  spent: string;
  remaining: string;
  percent: number;
};

export type Goal = {
  id: number;
  name: string;
  emoji: string | null;
  target_amount: string;
  saved_amount: string;
  target_date: string | null;
  remaining: string;
  percent: number;
  completed: boolean;
  created_at: string;
};

export type GoalInput = {
  name: string;
  emoji: string | null;
  target_amount: string;
  saved_amount?: string;
  target_date: string | null;
};

export type Summary = {
  year: number;
  month: number;
  total: string;
  daily_average: string;
  previous_month_total: string;
  income: string;
  balance: string;
  by_category: { category: Category; total: string }[];
  budgets: Budget[];
};

export type MonthTotal = { year: number; month: number; total: string; income: string };

export type PushStatus = {
  enabled: boolean;
  public_key: string | null;
  devices: number;
  ios: boolean;
  android: boolean;
};

export type ActiveSession = {
  id: number;
  device: string | null;
  created_at: string;
  last_used_at: string | null;
  expires_at: string;
  current: boolean;
};

export type BankConnection = {
  id: number;
  bank: string;
  status: "active" | "expired";
  valid_until: string | null;
  last_synced_at: string | null;
  last_error: string | null;
  accounts: { name: string | null; last4: string | null }[];
};

export type BankOverview = { enabled: boolean; connections: BankConnection[] };

export type Subscription = {
  name: string;
  category: Category;
  amount: string;
  months: number;
  last_date: string;
  next_date: string;
};

export type Subscriptions = {
  items: Subscription[];
  monthly_total: string;
  yearly_total: string;
};

export const API_BASE_URL = API_URL;

export class SessionExpiredError extends Error {}

// Última resposta de cada leitura (GET), para a app abrir logo com os dados de antes enquanto a
// API acorda. Fica só neste dispositivo e é apagada ao terminar a sessão (ver session.ts).

export type CachedPromise<T> = Promise<T> & { cached?: T };

function readCache<T>(path: string): T | undefined {
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + path);
    return raw === null ? undefined : (JSON.parse(raw) as T);
  } catch {
    return undefined;
  }
}

function writeCache(path: string, value: unknown): void {
  try {
    localStorage.setItem(CACHE_PREFIX + path, JSON.stringify(value));
  } catch {
    // Sem espaço ou sem armazenamento: a app funciona na mesma, só sem abrir instantânea.
  }
}

// Versões anteriores guardavam aqui uma cópia de cada exportação.
try {
  localStorage.removeItem(`${CACHE_PREFIX}/me/export`);
} catch {
  // ignorado
}

/** Acorda a API (o plano grátis do Render adormece) sem esperar pela resposta. */
export function wakeApi(): void {
  fetch(`${API_URL}/ping`, { method: "GET", cache: "no-store" }).catch(() => undefined);
}

async function send<T>(path: string, options: RequestInit, isRead: boolean): Promise<T> {
  const session = loadSession();
  const headers = new Headers(options.headers);
  if (session) headers.set("Authorization", `Bearer ${session.accessToken}`);
  if (options.body) headers.set("Content-Type", "application/json");

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, { ...options, headers });
  } catch {
    throw new OfflineError("Sem ligação à internet.");
  }
  if (response.status === 401) {
    clearSession();
    throw new SessionExpiredError("A sessão expirou.");
  }
  if (!response.ok) {
    const detail = await response.json().catch(() => null);
    const message = typeof detail?.detail === "string" ? detail.detail : "Ocorreu um erro.";
    throw new Error(message);
  }
  const data = (response.status === 204 ? undefined : await response.json()) as T;
  if (isRead) writeCache(path, data);
  return data;
}

function request<T>(
  path: string,
  options: RequestInit = {},
  isRead = (options.method ?? "GET").toUpperCase() === "GET",
): CachedPromise<T> {
  const work = send<T>(path, options, isRead);
  const promise: CachedPromise<T> = isRead ? trackSync(work) : work;
  if (isRead) promise.cached = readCache<T>(path);
  return promise;
}

export async function exchangeLoginToken(token: string): Promise<Session> {
  const response = await fetch(`${API_URL}/auth/exchange`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token }),
  });
  if (!response.ok) {
    throw new Error("Este link é inválido, já foi usado ou expirou. Pede um novo.");
  }
  const body = (await response.json()) as {
    access_token: string;
    expires_at: string;
    user: Profile;
  };
  return { accessToken: body.access_token, expiresAt: body.expires_at, user: body.user };
}

export async function verifyLoginCode(email: string, code: string): Promise<Session> {
  const response = await fetch(`${API_URL}/auth/verify-code`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, code }),
  });
  if (!response.ok) {
    throw new Error("Código errado ou expirado. Confirma o código ou pede um novo.");
  }
  const body = (await response.json()) as {
    access_token: string;
    expires_at: string;
    user: Profile;
  };
  return { accessToken: body.access_token, expiresAt: body.expires_at, user: body.user };
}

export async function requestLoginLink(email: string): Promise<void> {
  const response = await fetch(`${API_URL}/auth/request-link`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });
  if (response.status === 422) throw new Error("Esse email não parece válido.");
  if (!response.ok) throw new Error("Não foi possível enviar o email. Tenta mais tarde.");
}

export const api = {
  logout: () => request<void>("/auth/logout", { method: "POST" }),
  summary: (year: number, month: number) =>
    request<Summary>(`/me/summary?year=${year}&month=${month}`),
  history: (months = 6) => request<MonthTotal[]>(`/me/history?months=${months}`),
  expenses: (params: {
    from?: string;
    to?: string;
    category?: Category | "";
    kind?: Kind | "";
    cardId?: number;
    limit?: number;
  }) => {
    const query = new URLSearchParams({ limit: String(params.limit ?? 500) });
    if (params.from) query.set("date_from", params.from);
    if (params.to) query.set("date_to", params.to);
    if (params.category) query.set("category", params.category);
    if (params.kind) query.set("kind", params.kind);
    if (params.cardId) query.set("card_id", String(params.cardId));
    return request<Expense[]>(`/me/expenses?${query}`);
  },
  createExpense: (input: ExpenseInput) =>
    request<Expense>("/me/expenses", { method: "POST", body: JSON.stringify(input) }),
  updateExpense: (id: number, input: Partial<ExpenseInput>) =>
    request<Expense>(`/me/expenses/${id}`, { method: "PATCH", body: JSON.stringify(input) }),
  deleteExpense: (id: number) => request<void>(`/me/expenses/${id}`, { method: "DELETE" }),
  budgets: () => request<Budget[]>("/me/budgets"),
  setBudget: (category: Category, monthlyLimit: string) =>
    request<Budget>(`/me/budgets/${category}`, {
      method: "PUT",
      body: JSON.stringify({ monthly_limit: monthlyLimit }),
    }),
  deleteBudget: (category: Category) =>
    request<void>(`/me/budgets/${category}`, { method: "DELETE" }),
  goals: () => request<Goal[]>("/me/goals"),
  createGoal: (input: GoalInput) =>
    request<Goal>("/me/goals", { method: "POST", body: JSON.stringify(input) }),
  updateGoal: (id: number, input: Partial<GoalInput>) =>
    request<Goal>(`/me/goals/${id}`, { method: "PATCH", body: JSON.stringify(input) }),
  addToGoal: (id: number, amount: string) =>
    request<Goal>(`/me/goals/${id}/deposit`, { method: "POST", body: JSON.stringify({ amount }) }),
  deleteGoal: (id: number) => request<void>(`/me/goals/${id}`, { method: "DELETE" }),
  profile: () => request<Profile>("/me"),
  updateProfile: (changes: ProfileChanges) =>
    request<Profile>("/me", { method: "PATCH", body: JSON.stringify(changes) }),
  sessions: () => request<ActiveSession[]>("/me/sessions"),
  endSession: (id: number) => request<void>(`/me/sessions/${id}`, { method: "DELETE" }),
  endOtherSessions: () =>
    request<{ revoked: number }>("/me/sessions/revoke-others", { method: "POST" }),
  subscriptions: () => request<Subscriptions>("/me/subscriptions"),
  deleteAccount: () => request<void>("/me", { method: "DELETE" }),
  logoutEverywhere: () => request<void>("/me/sessions", { method: "DELETE" }),
  // Nunca se guarda: seria uma cópia de tudo esquecida no dispositivo.
  exportData: () => request<unknown>("/me/export", {}, false),
  cards: () => request<Card[]>("/me/cards"),
  createCard: (input: CardInput) =>
    request<Card>("/me/cards", { method: "POST", body: JSON.stringify(input) }),
  updateCard: (id: number, input: Partial<CardInput>) =>
    request<Card>(`/me/cards/${id}`, { method: "PATCH", body: JSON.stringify(input) }),
  deleteCard: (id: number) => request<void>(`/me/cards/${id}`, { method: "DELETE" }),
  apiTokens: () => request<ApiToken[]>("/me/api-tokens"),
  createApiToken: (name: string) =>
    request<ApiToken & { token: string }>("/me/api-tokens", {
      method: "POST",
      body: JSON.stringify({ name }),
    }),
  deleteApiToken: (id: number) => request<void>(`/me/api-tokens/${id}`, { method: "DELETE" }),
  ingestEvents: (limit = 20) => request<IngestEvent[]>(`/me/ingest-events?limit=${limit}`),
  registerIngestEvent: (id: number, input: ExpenseInput) =>
    request<Expense>(`/me/ingest-events/${id}/expense`, {
      method: "POST",
      body: JSON.stringify(input),
    }),
  bank: () => request<BankOverview>("/me/bank"),
  banks: () => request<{ name: string }[]>("/me/bank/banks"),
  connectBank: (bank: string) =>
    request<{ url: string }>("/me/bank/connections", {
      method: "POST",
      body: JSON.stringify({ bank }),
    }),
  disconnectBank: (id: number) => request<void>(`/me/bank/connections/${id}`, { method: "DELETE" }),
  /** `ifStale`: só vai ao banco se a última leitura já tiver mais de meia hora. */
  syncBank: (ifStale = false) =>
    request<{ created: number }>(`/me/bank/sync${ifStale ? "?if_stale=true" : ""}`, {
      method: "POST",
    }),
  pushStatus: () => request<PushStatus>("/me/push"),
  savePushSubscription: (subscription: PushSubscriptionJSON) =>
    request<void>("/me/push/subscriptions", {
      method: "POST",
      body: JSON.stringify(subscription),
    }),
  removePushSubscription: (endpoint: string) =>
    request<void>("/me/push/unsubscribe", { method: "POST", body: JSON.stringify({ endpoint }) }),
  registerDevice: (platform: "ios" | "android", token: string) =>
    request<void>("/me/push/devices", {
      method: "POST",
      body: JSON.stringify({ platform, token }),
    }),
  removeDevice: (token: string) =>
    request<void>("/me/push/devices/remove", { method: "POST", body: JSON.stringify({ token }) }),
  testPush: () => request<{ delivered: number }>("/me/push/test", { method: "POST" }),
};
