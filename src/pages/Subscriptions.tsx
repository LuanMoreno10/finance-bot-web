import { useCallback } from "react";

import { api } from "../api";
import { MerchantAvatar } from "../components/MerchantAvatar";
import { formatMoney } from "../format";
import { useLoad } from "../useLoad";
import { BackToProfile } from "./profile/shared";

const day = new Intl.DateTimeFormat("pt-PT", { day: "numeric", month: "long" });

function shortDate(iso: string): string {
  return day.format(new Date(`${iso}T12:00:00`));
}

export function Subscriptions({ onSessionExpired }: { onSessionExpired: () => void }) {
  const load = useCallback(() => api.subscriptions(), []);
  const data = useLoad(load, onSessionExpired);
  const items = data.data?.items ?? [];

  return (
    <section className="profile">
      <BackToProfile />
      <p className="muted intro">
        Pagamentos que se repetem todos os meses, encontrados nos teus movimentos.
      </p>

      {data.data && items.length > 0 && (
        <div className="card subscriptions-total">
          <span>
            <small className="muted block">Por mês</small>
            <strong className="big-number">{formatMoney(data.data.monthly_total)}</strong>
          </span>
          <span>
            <small className="muted block">Por ano</small>
            <strong>{formatMoney(data.data.yearly_total)}</strong>
          </span>
        </div>
      )}

      <div className="card">
        {data.loading && !data.data && <p className="muted">A procurar…</p>}
        {data.data && items.length === 0 && (
          <p className="muted">
            Ainda não encontrei subscrições. Aparecem aqui depois de o mesmo pagamento se repetir
            durante três meses.
          </p>
        )}
        <ul className="subscription-list">
          {items.map((item) => (
            <li key={`${item.name}-${item.last_date}`}>
              <MerchantAvatar merchant={item.name} category={item.category} />
              <span className="subscription-text">
                <strong>{item.name}</strong>
                <small className="muted">
                  Próxima a {shortDate(item.next_date)} · {item.months} meses seguidos
                </small>
              </span>
              <strong>{formatMoney(item.amount)}</strong>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
