const API_BASE_URL = (import.meta.env?.VITE_API_URL ?? "").replace(/\/$/, "");

// Lojas conhecidas: palavras que aparecem no nome do comerciante → domínio da marca.
// Os domínios têm de existir também em LOGO_DOMAINS na API (app/api/routes/logos.py).
const BRANDS: [string[], string][] = [
  [["continente"], "continente.pt"],
  [["pingo doce", "pingodoce"], "pingodoce.pt"],
  [["lidl"], "lidl.pt"],
  [["aldi"], "aldi.pt"],
  [["mercadona"], "mercadona.pt"],
  [["auchan", "jumbo"], "auchan.pt"],
  [["intermarche"], "intermarche.pt"],
  [["minipreco", "mini preco"], "minipreco.pt"],
  [["el corte ingles"], "elcorteingles.pt"],
  [["galp"], "galp.com"],
  [["repsol"], "repsol.pt"],
  [["cepsa"], "cepsa.pt"],
  [["prio"], "prio.pt"],
  [["bp"], "bp.com"],
  [["via verde", "viaverde"], "viaverde.pt"],
  [["comboios de portugal", "cp -", "cp lisboa", "cp porto"], "cp.pt"],
  [["uber"], "uber.com"],
  [["bolt"], "bolt.eu"],
  [["glovo"], "glovoapp.com"],
  [["mcdonald", "mc donald"], "mcdonalds.pt"],
  [["burger king"], "burgerking.pt"],
  [["kfc"], "kfc.pt"],
  [["telepizza"], "telepizza.pt"],
  [["starbucks"], "starbucks.pt"],
  [["wells"], "wells.pt"],
  [["netflix"], "netflix.com"],
  [["spotify"], "spotify.com"],
  [["apple.com", "icloud", "apple"], "apple.com"],
  [["disney"], "disneyplus.com"],
  [["hbo", "max.com"], "max.com"],
  [["youtube"], "youtube.com"],
  [["amazon", "amzn"], "amazon.es"],
  [["zara"], "zara.com"],
  [["primark"], "primark.com"],
  [["pull&bear", "pull and bear", "pullandbear"], "pullandbear.com"],
  [["bershka"], "bershka.com"],
  [["mango"], "mango.com"],
  [["h&m", "h & m"], "hm.com"],
  [["fnac"], "fnac.pt"],
  [["worten"], "worten.pt"],
  [["ikea"], "ikea.com"],
  [["decathlon"], "decathlon.pt"],
  [["leroy merlin"], "leroymerlin.pt"],
  [["action"], "action.com"],
  [["edp"], "edp.pt"],
  [["meo"], "meo.pt"],
  [["nos"], "nos.pt"],
  [["vodafone"], "vodafone.pt"],
  [["ryanair"], "ryanair.com"],
  [["tap air", "flytap"], "flytap.com"],
  [["easyjet"], "easyjet.com"],
  [["booking"], "booking.com"],
  [["airbnb"], "airbnb.com"],
  [["revolut"], "revolut.com"],
  [["mb way", "mbway"], "mbway.pt"],
];

function plain(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’']/g, "");
}

function escape(word: string): string {
  return word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Palavras curtas (bp, meo, nos, edp…) têm de aparecer isoladas; as longas basta começarem
// uma palavra ("mcdonald" apanha "McDonald's").
const MATCHERS: [RegExp, string][] = BRANDS.flatMap(([words, domain]) =>
  words.map((word): [RegExp, string] => {
    const w = escape(plain(word).trim());
    const end = word.trim().length < 5 ? "(?![a-z0-9])" : "";
    return [new RegExp(`(?<![a-z0-9])${w}${end}`), domain];
  }),
);

/** Domínio da marca conhecida no nome do comerciante, ou null. */
export function brandDomain(merchant: string | null | undefined): string | null {
  if (!merchant) return null;
  const name = plain(merchant);
  return MATCHERS.find(([pattern]) => pattern.test(name))?.[1] ?? null;
}

export function logoUrl(domain: string): string {
  return `${API_BASE_URL}/logos/${domain}`;
}
