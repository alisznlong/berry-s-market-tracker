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

export interface MarketSummary {
  prices: OpenSkinPricesResponse | null;
  csfloatAvg7d: number | null;
  buffAvg7d: number | null;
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

export async function fetchMarketSummary(
  marketHashName: string,
): Promise<MarketSummary> {
  const [pricesRes, csfloatRes, buffRes] = await Promise.allSettled([
    fetchOpenSkinPrices(marketHashName),
    fetchOpenSkinHistoryAvg(marketHashName, "csfloat", 7),
    fetchOpenSkinHistoryAvg(marketHashName, "buff", 7),
  ]);

  if (pricesRes.status === "rejected") {
    throw pricesRes.reason;
  }

  return {
    prices: pricesRes.value,
    csfloatAvg7d: csfloatRes.status === "fulfilled" ? csfloatRes.value : null,
    buffAvg7d: buffRes.status === "fulfilled" ? buffRes.value : null,
  };
}

function fmtUsd(value?: number | null): string {
  if (typeof value !== "number" || Number.isNaN(value)) return "N/A";
  return `$${value.toFixed(2)}`;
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

function formatFeaturedMarket(
  entry: MarketplaceEntry | undefined,
  avg7d: number | null,
  link: string | undefined,
): string {
  const ask = entry?.ask ?? entry?.median;
  const bid = entry?.bid ?? entry?.highest_bid;

  const lines = [
    `• Thấp nhất (Lowest): **${fmtUsd(ask)}**`,
    `• Trung bình (Avg 7d): **${fmtUsd(avg7d)}**`,
  ];

  if (bid != null) {
    lines.push(`• Đặt mua (Bid): ${fmtUsd(bid)}`);
  }
  if (entry?.native_currency?.code && entry.native_currency.ask != null) {
    lines.push(
      `• Giá gốc: ${entry.native_currency.ask} ${entry.native_currency.code}`,
    );
  }
  if (link) {
    lines.push(`[Mở trên sàn](${link})`);
  }

  return lines.join("\n");
}

export function buildPriceEmbed(
  marketHashName: string,
  catalogItem: CatalogItem,
  summary: MarketSummary,
) {
  const data = summary.prices;
  const color = hexToDiscordColor(catalogItem.rarityColor);
  const thumbnailUrl = data?.icon_url || catalogItem.image;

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

  const fields: Array<{ name: string; value: string; inline?: boolean }> = [
    {
      name: "CSFloat",
      value: formatFeaturedMarket(
        data.prices.csfloat,
        summary.csfloatAvg7d,
        data.links?.csfloat,
      ),
      inline: true,
    },
    {
      name: "Buff163",
      value: formatFeaturedMarket(
        data.prices.buff,
        summary.buffAvg7d,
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
    title: data.item || marketHashName,
    url: data.links?.csfloat ?? data.links?.steam,
    color,
    thumbnail: thumbnailUrl ? { url: thumbnailUrl } : undefined,
    fields,
    timestamp: data.updated_at ?? new Date().toISOString(),
    footer: { text: "Data: ByMykel CSGO-API • Prices: OpenSkin v1" },
  };
}
