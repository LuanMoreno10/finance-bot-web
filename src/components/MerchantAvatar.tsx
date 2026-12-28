import { useState, type CSSProperties } from "react";

import { CATEGORY_COLORS, type Category } from "../categories";
import { brandDomain, logoUrl } from "../merchants";
import { CategoryIcon } from "./CategoryIcon";

type Props = { merchant: string | null; category: Category };

/** Logótipo da loja quando é uma marca conhecida; senão, o ícone da categoria. */
export function MerchantAvatar({ merchant, category }: Props) {
  const domain = brandDomain(merchant);
  const [failed, setFailed] = useState<string | null>(null);

  if (domain && failed !== domain) {
    return (
      <span className="tx-avatar logo" aria-hidden="true">
        <img
          src={logoUrl(domain)}
          alt=""
          loading="lazy"
          width={40}
          height={40}
          onError={() => setFailed(domain)}
        />
      </span>
    );
  }
  return (
    <span
      className="tx-avatar category"
      style={{ "--category": CATEGORY_COLORS[category] } as CSSProperties}
      aria-hidden="true"
    >
      <CategoryIcon category={category} />
    </span>
  );
}
