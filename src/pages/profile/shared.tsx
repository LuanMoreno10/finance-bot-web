import { ChevronLeft } from "lucide-react";

import type { ApiToken } from "../../api";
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

export type Status = { tone: "on" | "waiting" | "off"; text: string };

/** Estado do registo automático, a partir da última vez que uma chave falou com a API. */
export function automationStatus(tokens: ApiToken[] | null): Status | null {
  if (tokens === null) return null;
  if (tokens.length === 0) return { tone: "off", text: "Desligado" };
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
