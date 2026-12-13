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

export function buildPriceEmbed(
  marketHashName: string,
  catalogItem: CatalogItem,
  data: OpenSkinPricesResponse | null,
) {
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

  const lines = [
    formatMarketLine("CSFloat", data.prices.csfloat, data.links?.csfloat),
    formatMarketLine("Buff163", data.prices.buff, data.links?.buff),
    formatMarketLine("Youpin", data.prices.youpin, data.links?.youpin),
    formatMarketLine("Skinport", data.prices.skinport, data.links?.skinport),
    formatMarketLine("Steam", data.prices.steam, data.links?.steam),
  ].filter((line): line is string => line !== null);

  const fields: Array<{ name: string; value: string; inline?: boolean }> = [];

  if (data.lowest_ask?.price != null && data.lowest_ask.marketplace) {
    fields.push({
      name: "Giá thấp nhất (Lowest Ask)",
      value: `**${fmtUsd(data.lowest_ask.price)}** trên **${data.lowest_ask.marketplace.toUpperCase()}**`,
      inline: true,
    });
  }

  if (catalogItem.rarityName) {
    fields.push({
      name: "Độ hiếm",
      value: catalogItem.rarityName,
      inline: true,
    });
  }

  if (
    catalogItem.minFloat !== undefined &&
    catalogItem.maxFloat !== undefined
  ) {
    fields.push({
      name: "Khoảng Float",
      value: `${catalogItem.minFloat} – ${catalogItem.maxFloat}`,
      inline: true,
    });
  }

  fields.push({
    name: "Bảng giá các sàn",
    value: lines.length > 0 ? lines.join("\n") : "Chưa có dữ liệu giá.",
    inline: false,
  });

  return {
    title: data.item || marketHashName,
    url: data.links?.steam,
    color,
    thumbnail: thumbnailUrl ? { url: thumbnailUrl } : undefined,
    fields,
    timestamp: data.updated_at ?? new Date().toISOString(),
    footer: { text: "Data: ByMykel CSGO-API • Prices: OpenSkin v1" },
  };
}
