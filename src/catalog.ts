import type { CatalogItem, CatalogMeta, Env } from "./types.js";

const CACHE_TTL_MS = 5 * 60 * 1000;

let metaCache: { data: CatalogMeta; expiresAt: number } | null = null;
const typeCache = new Map<
  string,
  { data: CatalogItem[]; expiresAt: number }
>();

export function typeToKvKey(typeValue: string): string {
  return `catalog:type:${typeValue.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
}

export async function getCatalogMeta(env: Env): Promise<CatalogMeta | null> {
  const now = Date.now();
  if (metaCache && metaCache.expiresAt > now) {
    return metaCache.data;
  }

  const meta = await env.CATALOG_KV.get<CatalogMeta>("catalog:meta", "json");
  if (!meta) return null;

  metaCache = { data: meta, expiresAt: now + CACHE_TTL_MS };
  return meta;
}

export async function getItemsByType(
  env: Env,
  typeValue: string,
): Promise<CatalogItem[]> {
  const now = Date.now();
  const cached = typeCache.get(typeValue);
  if (cached && cached.expiresAt > now) {
    return cached.data;
  }

  const items = await env.CATALOG_KV.get<CatalogItem[]>(
    typeToKvKey(typeValue),
    "json",
  );
  if (!items) return [];

  typeCache.set(typeValue, { data: items, expiresAt: now + CACHE_TTL_MS });
  return items;
}

/**
 * Lọc danh sách gợi ý cho Discord Autocomplete (tối đa 25 mục).
 * Ưu tiên các mục bắt đầu bằng từ khóa trước, sau đó đến các mục chứa từ khóa.
 */
export function filterAutocompleteChoices<T>(
  items: T[],
  query: string,
  getLabel: (item: T) => string,
  getValue: (item: T) => string,
  limit = 25,
): Array<{ name: string; value: string }> {
  const q = query.trim().toLowerCase();
  const startsWith: T[] = [];
  const contains: T[] = [];

  for (const item of items) {
    const label = getLabel(item).toLowerCase();
    if (!q) {
      startsWith.push(item);
    } else if (label.startsWith(q)) {
      startsWith.push(item);
    } else if (label.includes(q)) {
      contains.push(item);
    }
    if (startsWith.length >= limit && !q) break;
  }

  return [...startsWith, ...contains].slice(0, limit).map((item) => ({
    name: getLabel(item).slice(0, 100),
    value: getValue(item).slice(0, 100),
  }));
}

/**
 * Tìm item khớp chính xác theo `id` hoặc `label`/`baseName` trong nhóm `weapon`.
 */
export function findCatalogItem(
  items: CatalogItem[],
  weapon: string,
  skinInput: string,
): CatalogItem | undefined {
  const normalizedWeapon = weapon.trim().toLowerCase();
  const normalizedSkin = skinInput.trim().toLowerCase();

  const byWeapon = items.filter(
    (item) => item.weapon.toLowerCase() === normalizedWeapon,
  );
  const pool = byWeapon.length > 0 ? byWeapon : items;

  return (
    pool.find((item) => item.id === skinInput) ??
    pool.find((item) => item.label.toLowerCase() === normalizedSkin) ??
    pool.find((item) => item.baseName.toLowerCase() === normalizedSkin) ??
    pool.find((item) => item.label.toLowerCase().includes(normalizedSkin))
  );
}

/**
 * Tạo Market Hash Name chuẩn Steam / OpenSkin từ thông tin item, wear và variant.
 */
export function buildMarketHashName(
  item: CatalogItem,
  wear?: string,
  variant?: string,
): string {
  if (item.isFlatItem) {
    return item.baseName;
  }

  let name = item.baseName;

  if (variant === "StatTrak™" && item.stattrak) {
    name = name.startsWith("★ ")
      ? `★ StatTrak™ ${name.slice(2)}`
      : `StatTrak™ ${name}`;
  } else if (variant === "Souvenir" && item.souvenir) {
    name = `Souvenir ${name}`;
  }

  if (item.wears.length > 0) {
    const selectedWear =
      wear && wear !== "none" && item.wears.includes(wear)
        ? wear
        : item.wears[0];
    name = `${name} (${selectedWear})`;
  }

  return name;
}
