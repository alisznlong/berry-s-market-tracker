import type { CatalogItem } from "./types.js";

const OPENSKIN_API_BASE = "https://api.openskin.dev";

interface MarketplaceEntry {
  ask?: number | null;
  bid?: number | null;
  median?: number | null;
  highest_bid?: number | null;
  suggested_price?: number | null;
  volume_24h?: number | null;
  ask_volume?: number | null;
  sell_order_count?: number | null;
  native_currency?: {
    code?: string;
    ask?: number | null;
    bid?: number | null;
  };
  updated_at?: string;
}

export interface OpenSkinPricesResponse {
  item: string;
  icon_url?: string;
  prices?: {
    steam?: MarketplaceEntry;
    csfloat?: MarketplaceEntry;
    buff?: MarketplaceEntry;
    skinport?: MarketplaceEntry;
    youpin?: MarketplaceEntry;
  };
  links?: {
    steam?: string;
    csfloat?: string;
    buff?: string;
    skinport?: string;
    youpin?: string;
  };
  lowest_ask?: {
    marketplace?: string;
    price?: number;
  };
  updated_at?: string;
}

export interface HistoryPoint {
  timestamp: string;
  price: number;
  volume?: number;
}

export interface OpenSkinHistoryResponse {
  item: string;
  marketplace: string;
  interval: string;
  data?: HistoryPoint[];
}

export interface ExchangeRates {
  usdToVnd: number;
  usdToCny: number;
  cnyToVnd: number;
}

const DEFAULT_RATES: ExchangeRates = {
  usdToVnd: 26000,
  usdToCny: 6.7,
  cnyToVnd: 26000 / 6.7,
};

let fxCache: { rates: ExchangeRates; expiresAt: number } | null = null;
const FX_CACHE_TTL_MS = 60 * 60 * 1000;

export async function fetchExchangeRates(): Promise<ExchangeRates> {
  const now = Date.now();
  if (fxCache && fxCache.expiresAt > now) {
    return fxCache.rates;
  }

  try {
    const res = await fetch("https://open.er-api.com/v6/latest/USD", {
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return DEFAULT_RATES;

    const json = (await res.json()) as {
      rates?: { VND?: number; CNY?: number };
    };
    const usdToVnd = json.rates?.VND;
    const usdToCny = json.rates?.CNY;
    if (
      typeof usdToVnd === "number" &&
      typeof usdToCny === "number" &&
      usdToCny > 0
    ) {
      const rates: ExchangeRates = {
        usdToVnd,
        usdToCny,
        cnyToVnd: usdToVnd / usdToCny,
      };
      fxCache = { rates, expiresAt: now + FX_CACHE_TTL_MS };
      return rates;
    }
  } catch {
    // Fallback to default rates
  }

  return DEFAULT_RATES;
}

export interface PhasePricePattern extends MarketplaceEntry {
  pattern: string;
}

export interface OpenSkinPhasesResponse {
  item: string;
  patterns?: PhasePricePattern[];
}

export interface MarketSummary {
  prices: OpenSkinPricesResponse | null;
  csfloatAvg7d: number | null;
  buffAvg7d: number | null;
  csfloatPhase?: PhasePricePattern | null;
  buffPhase?: PhasePricePattern | null;
  rates: ExchangeRates;
}

export async function fetchOpenSkinPrices(
  marketHashName: string,
): Promise<OpenSkinPricesResponse | null> {
  const url = `${OPENSKIN_API_BASE}/v1/prices?item=${encodeURIComponent(marketHashName)}`;
  const res = await fetch(url, {
    headers: {
      Accept: "application/json",
      "User-Agent": "cs2-market-discord-bot/1.0",
    },
  });

  if (res.status === 404) {
    return null;
  }

  if (!res.ok) {
    throw new Error(`OpenSkin API error: ${res.status} ${res.statusText}`);
  }

  return (await res.json()) as OpenSkinPricesResponse;
}

export async function fetchOpenSkinHistoryAvg(
  marketHashName: string,
  marketplace: "csfloat" | "buff",
  days = 7,
): Promise<number | null> {
  const to = new Date();
  const from = new Date(to.getTime() - days * 24 * 60 * 60 * 1000);
  const toStr = to.toISOString().slice(0, 10);
  const fromStr = from.toISOString().slice(0, 10);

  const res = await fetch(`${OPENSKIN_API_BASE}/v1/history`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      "User-Agent": "cs2-market-discord-bot/1.0",
    },
    body: JSON.stringify({
      item: marketHashName,
      marketplace,
      interval: "daily",
      from: fromStr,
      to: toStr,
    }),
  });

  if (!res.ok) {
    return null;
  }

  const json = (await res.json()) as OpenSkinHistoryResponse;
  const points = (json.data ?? []).filter(
    (p) => typeof p.price === "number" && !Number.isNaN(p.price),
  );
  if (points.length === 0) return null;

  const sum = points.reduce((acc, p) => acc + p.price, 0);
  return sum / points.length;
}

export async function fetchPhasePrice(
  marketHashName: string,
  marketplace: "csfloat" | "buff",
  phase: string,
): Promise<PhasePricePattern | null> {
  const url = `${OPENSKIN_API_BASE}/v1/prices/${marketplace}/phases?item=${encodeURIComponent(marketHashName)}`;
  const res = await fetch(url, {
    headers: {
      Accept: "application/json",
      "User-Agent": "cs2-market-discord-bot/1.0",
    },
  });

  if (!res.ok) {
    return null;
  }

  const json = (await res.json()) as OpenSkinPhasesResponse;
  const target = phase.trim().toLowerCase();
  return (
    json.patterns?.find((p) => p.pattern.trim().toLowerCase() === target) ??
    null
  );
}

export async function fetchMarketSummary(
  marketHashName: string,
  phase?: string,
): Promise<MarketSummary> {
  const [pricesRes, csfloatRes, buffRes, ratesRes, csfloatPhaseRes, buffPhaseRes] =
    await Promise.allSettled([
      fetchOpenSkinPrices(marketHashName),
      fetchOpenSkinHistoryAvg(marketHashName, "csfloat", 7),
      fetchOpenSkinHistoryAvg(marketHashName, "buff", 7),
      fetchExchangeRates(),
      phase ? fetchPhasePrice(marketHashName, "csfloat", phase) : Promise.resolve(null),
      phase ? fetchPhasePrice(marketHashName, "buff", phase) : Promise.resolve(null),
    ]);

  if (pricesRes.status === "rejected") {
    throw pricesRes.reason;
  }

  return {
    prices: pricesRes.value,
    csfloatAvg7d: csfloatRes.status === "fulfilled" ? csfloatRes.value : null,
    buffAvg7d: buffRes.status === "fulfilled" ? buffRes.value : null,
    csfloatPhase:
      csfloatPhaseRes.status === "fulfilled" ? csfloatPhaseRes.value : null,
    buffPhase: buffPhaseRes.status === "fulfilled" ? buffPhaseRes.value : null,
    rates:
      ratesRes.status === "fulfilled" ? ratesRes.value : DEFAULT_RATES,
  };
}

function fmtUsd(value?: number | null): string {
  if (typeof value !== "number" || Number.isNaN(value)) return "N/A";
  return `$${value.toFixed(2)}`;
}

function fmtCny(value?: number | null): string {
  if (typeof value !== "number" || Number.isNaN(value)) return "N/A";
  return `¥${value.toFixed(2)}`;
}

function fmtVnd(value?: number | null): string {
  if (typeof value !== "number" || Number.isNaN(value)) return "N/A";
  return `${Math.round(value).toLocaleString("en-US")} ₫`;
}

function fmtUsdWithVnd(
  usd: number | null | undefined,
  rates: ExchangeRates,
): string {
  if (typeof usd !== "number" || Number.isNaN(usd)) return "N/A";
  return `**${fmtUsd(usd)}** (~${fmtVnd(usd * rates.usdToVnd)})`;
}

function fmtCnyWithVnd(
  cny: number | null | undefined,
  rates: ExchangeRates,
): string {
  if (typeof cny !== "number" || Number.isNaN(cny)) return "N/A";
  return `**${fmtCny(cny)}** (~${fmtVnd(cny * rates.cnyToVnd)})`;
}

function hexToDiscordColor(hex?: string): number {
  if (!hex) return 0x2b2d31;
  const cleaned = hex.replace(/^#/, "");
  const parsed = Number.parseInt(cleaned, 16);
  return Number.isNaN(parsed) ? 0x2b2d31 : parsed;
}

function formatMarketLine(
  name: string,
  entry: MarketplaceEntry | undefined,
  link: string | undefined,
): string | null {
  if (!entry) return null;
  const ask = entry.ask ?? entry.median;
  const bid = entry.bid ?? entry.highest_bid;
  if (ask == null && bid == null) return null;

  const title = link ? `[${name}](${link})` : `**${name}**`;
  const parts = [`Ask: **${fmtUsd(ask)}**`];
  if (bid != null) {
    parts.push(`Bid: ${fmtUsd(bid)}`);
  }
  if (entry.native_currency?.code && entry.native_currency.ask != null) {
    parts.push(`(${entry.native_currency.ask} ${entry.native_currency.code})`);
  }

  return `${title} — ${parts.join(" | ")}`;
}

function formatCsfloatField(
  entry: MarketplaceEntry | undefined,
  avg7d: number | null,
  rates: ExchangeRates,
  link: string | undefined,
): string {
  const ask = entry?.ask ?? entry?.median;
  const bid = entry?.bid ?? entry?.highest_bid;

  const lines = [
    `• Thấp nhất: ${fmtUsdWithVnd(ask, rates)}`,
    `• Trung bình 7d: ${fmtUsdWithVnd(avg7d, rates)}`,
  ];

  if (bid != null) {
    lines.push(`• Đặt mua (Bid): ${fmtUsdWithVnd(bid, rates)}`);
  }
  if (link) {
    lines.push(`[Mở CSFloat](${link})`);
  }

  return lines.join("\n");
}

function formatBuffField(
  entry: MarketplaceEntry | undefined,
  avg7dUsd: number | null,
  rates: ExchangeRates,
  link: string | undefined,
): string {
  const nativeAsk = entry?.native_currency?.ask;
  const nativeBid = entry?.native_currency?.bid;
  const askUsd = entry?.ask ?? entry?.median;
  const bidUsd = entry?.bid ?? entry?.highest_bid;

  const askCny =
    nativeAsk ?? (typeof askUsd === "number" ? askUsd * rates.usdToCny : null);
  const bidCny =
    nativeBid ?? (typeof bidUsd === "number" ? bidUsd * rates.usdToCny : null);
  const avg7dCny =
    typeof avg7dUsd === "number" ? avg7dUsd * rates.usdToCny : null;

  const lines = [
    `• Thấp nhất: ${fmtCnyWithVnd(askCny, rates)}`,
    `• Trung bình 7d: ${fmtCnyWithVnd(avg7dCny, rates)}`,
  ];

  if (bidCny != null) {
    lines.push(`• Đặt mua (Bid): ${fmtCnyWithVnd(bidCny, rates)}`);
  }
  if (link) {
    lines.push(`[Mở Buff163](${link})`);
  }

  return lines.join("\n");
}

function buildCsfloatLink(
  baseLink: string | undefined,
  paintIndex?: string,
): string | undefined {
  if (!baseLink) return undefined;
  if (!paintIndex) return baseLink;
  if (/paint_index=\d+/.test(baseLink)) {
    return baseLink.replace(/paint_index=\d+/, `paint_index=${paintIndex}`);
  }
  const sep = baseLink.includes("?") ? "&" : "?";
  return `${baseLink}${sep}paint_index=${paintIndex}`;
}

export function buildPriceEmbed(
  marketHashName: string,
  catalogItem: CatalogItem,
  summary: MarketSummary,
) {
  const data = summary.prices;
  const { rates } = summary;
  const color = hexToDiscordColor(catalogItem.rarityColor);
  const thumbnailUrl = catalogItem.image || data?.icon_url;
  const csfloatLink = buildCsfloatLink(
    data?.links?.csfloat,
    catalogItem.paintIndex,
  );

  if (!data || !data.prices) {
    return {
      title: marketHashName,
      description:
        "Không tìm thấy dữ liệu giá trên OpenSkin cho item này (có thể item chưa có giao dịch hoặc tên biến thể không tồn tại).",
      color,
      thumbnail: thumbnailUrl ? { url: thumbnailUrl } : undefined,
      footer: { text: "Data: ByMykel CSGO-API & OpenSkin" },
    };
  }

  const csfloatEntry = catalogItem.phase
    ? (summary.csfloatPhase ?? undefined)
    : data.prices.csfloat;
  const buffEntry = catalogItem.phase
    ? (summary.buffPhase ?? undefined)
    : data.prices.buff;
  const displayTitle = catalogItem.phase
    ? `${data.item || marketHashName} — ${catalogItem.phase}`
    : data.item || marketHashName;

  const fields: Array<{ name: string; value: string; inline?: boolean }> = [
    {
      name: catalogItem.phase
        ? `CSFloat (${catalogItem.phase} • USD / VND)`
        : "CSFloat (USD / VND)",
      value: formatCsfloatField(
        csfloatEntry,
        summary.csfloatAvg7d,
        rates,
        csfloatLink,
      ),
      inline: true,
    },
    {
      name: catalogItem.phase
        ? `Buff163 (${catalogItem.phase} • CNY / VND)`
        : "Buff163 (CNY / VND)",
      value: formatBuffField(
        buffEntry,
        summary.buffAvg7d,
        rates,
        data.links?.buff,
      ),
      inline: true,
    },
  ];

  const metaParts: string[] = [];
  if (catalogItem.rarityName) {
    metaParts.push(`Độ hiếm: **${catalogItem.rarityName}**`);
  }
  if (
    catalogItem.minFloat !== undefined &&
    catalogItem.maxFloat !== undefined
  ) {
    metaParts.push(
      `Float: **${catalogItem.minFloat} – ${catalogItem.maxFloat}**`,
    );
  }
  if (metaParts.length > 0) {
    fields.push({
      name: "Thông tin",
      value: metaParts.join(" | "),
      inline: false,
    });
  }

  const otherLines = [
    formatMarketLine("Youpin", data.prices.youpin, data.links?.youpin),
    formatMarketLine("Skinport", data.prices.skinport, data.links?.skinport),
    formatMarketLine("Steam", data.prices.steam, data.links?.steam),
  ].filter((line): line is string => line !== null);

  if (otherLines.length > 0) {
    fields.push({
      name: "Các sàn khác",
      value: otherLines.join("\n"),
      inline: false,
    });
  }

  return {
    title: displayTitle,
    url: csfloatLink ?? data.links?.steam,
    color,
    thumbnail: thumbnailUrl ? { url: thumbnailUrl } : undefined,
    fields,
    timestamp: data.updated_at ?? new Date().toISOString(),
    footer: {
      text: `Tỷ giá: 1 USD ≈ ${fmtVnd(rates.usdToVnd)} | 1 CNY ≈ ${fmtVnd(rates.cnyToVnd)} • OpenSkin v1`,
    },
  };
}
