import { ChevronLeft } from "lucide-react";

import type { ApiToken, IngestEvent } from "../../api";
import { dayLabel } from "../../format";
import { navigate } from "../../router";
import type { PushState } from "../../push";

export function BackToProfile() {
  return (
    <button type="button" className="back-link" onClick={() => navigate("/perfil")}>
      <ChevronLeft size={18} aria-hidden="true" />
      Perfil
    </button>
  );
}

const time = new Intl.DateTimeFormat("pt-PT", { hour: "2-digit", minute: "2-digit" });

/** "hoje às 13:20", "ontem às 09:05" ou "terça, 3 dez. às 18:40". */
export function whenLabel(iso: string): string {
  const date = new Date(iso);
  const day = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate(),
  ).padStart(2, "0")}`;
  const label = dayLabel(day);
  return `${label === "Hoje" || label === "Ontem" ? label.toLowerCase() : label} às ${time.format(date)}`;
}

export type Status = { tone: "on" | "waiting" | "off" | "alert"; text: string };

/** Um pedido que falhou e que ainda não foi registado à mão. */
export function isPending(event: IngestEvent): boolean {
  return event.status === "failed" && event.expense_id === null;
}

/** Estado do registo automático: o último pedido que falhou ou a última ligação de uma chave. */
export function automationStatus(
  tokens: ApiToken[] | null,
  events: IngestEvent[] | null = null,
): Status | null {
  if (tokens === null) return null;
  if (tokens.length === 0) return { tone: "off", text: "Desligado" };
  const pending = (events ?? []).filter(isPending).length;
  if (pending > 0) {
    return {
      tone: "alert",
      text: pending === 1 ? "1 pagamento por registar" : `${pending} pagamentos por registar`,
    };
  }
  const last = tokens
    .map((token) => token.last_used_at)
    .filter((value): value is string => value !== null)
    .sort()
    .at(-1);
  if (!last) return { tone: "waiting", text: "À espera do primeiro pagamento" };
  return { tone: "on", text: `Última ligação ${whenLabel(last)}` };
}

const PUSH_STATUS: Record<PushState, Status> = {
  loading: { tone: "waiting", text: "A verificar…" },
  on: { tone: "on", text: "Ativas neste dispositivo" },
  off: { tone: "off", text: "Desligadas" },
  denied: { tone: "off", text: "Bloqueadas nas definições" },
  "needs-install": { tone: "off", text: "Precisa da app no ecrã principal" },
  native: { tone: "off", text: "Chegam numa próxima versão" },
  unsupported: { tone: "off", text: "Este browser não as recebe" },
  "server-off": { tone: "off", text: "Ainda não ligadas no servidor" },
};

export function pushStatus(state: PushState): Status {
  return PUSH_STATUS[state];
}

export type PayloadSummary = { amount?: string; merchant?: string; text: string };

function asText(value: unknown): string | undefined {
  if (typeof value === "string" && value.trim()) return value.trim();
  if (typeof value === "number") return String(value);
  return undefined;
}

/** O que se consegue ler de um pedido, para o mostrar e pré-preencher o registo à mão. */
export function summarizePayload(payload: unknown): PayloadSummary {
  if (payload && typeof payload === "object" && !Array.isArray(payload)) {
    // Se o Atalho mandou a transação inteira num campo, lê-se as propriedades lá dentro.
    const outer = payload as Record<string, unknown>;
    const nested = Object.values(outer).find(
      (value): value is Record<string, unknown> =>
        !!value && typeof value === "object" && !Array.isArray(value),
    );
    const data: Record<string, unknown> = nested
      ? {
          amount: nested.Montante ?? nested.amount,
          merchant: nested.Comerciante ?? nested.merchant,
          text: nested.Nome ?? nested.text,
          ...Object.fromEntries(
            Object.entries(outer).filter(([, value]) => typeof value !== "object"),
          ),
        }
      : outer;
    const amount = asText(data.amount)?.replace(/[^\d,.-]/g, "");
    const merchant = asText(data.merchant);
    const text = asText(data.text) ?? asText(data.description);
    return {
      amount: amount || undefined,
      merchant,
      text:
        [merchant, asText(data.amount), text].filter(Boolean).join(" · ") ||
        JSON.stringify(payload),
    };
  }
  return { text: typeof payload === "string" ? payload : JSON.stringify(payload) };
}
