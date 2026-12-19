export interface Env {
  CATALOG_KV: KVNamespace;
  DISCORD_PUBLIC_KEY: string;
  DISCORD_APPLICATION_ID: string;
}

/**
 * Các nhóm item được hỗ trợ trong lệnh /market.
 * Giá trị này khớp với option `type` (Kiểu vũ khí / Item).
 */
export const ITEM_TYPES = [
  { label: "Rifles (Súng trường)", value: "Rifles" },
  { label: "Pistols (Súng lục)", value: "Pistols" },
  { label: "SMGs (Tiểu liên)", value: "SMGs" },
  { label: "Heavy (Shotgun / Súng máy)", value: "Heavy" },
  { label: "Knives (Dao)", value: "Knives" },
  { label: "Gloves (Găng tay)", value: "Gloves" },
  { label: "Equipment (Zeus x27)", value: "Equipment" },
  { label: "Cases & Capsules (Hòm)", value: "Cases" },
  { label: "Stickers", value: "Stickers" },
  { label: "Agents (Nhân vật)", value: "Agents" },
  { label: "Charms (Móc khóa)", value: "Charms" },
  { label: "Music Kits (Nhạc)", value: "Music Kits" },
  { label: "Patches (Phù hiệu)", value: "Patches" },
  { label: "Graffiti (Hình xịt)", value: "Graffiti" },
  { label: "Keys (Chìa khóa)", value: "Keys" },
  { label: "Tools (Công cụ)", value: "Tools" },
] as const;

export type ItemTypeValue = (typeof ITEM_TYPES)[number]["value"];

export interface CatalogItem {
  /** ID duy nhất từ ByMykel CSGO-API */
  id: string;
  /** Tên hiển thị ngắn cho autocomplete (ví dụ: "Redline", "Doppler - Phase 2", hoặc "Chroma 3 Case") */
  label: string;
  /** Biến thể phase nếu có (ví dụ: "Phase 2", "Ruby", "Emerald") */
  phase?: string;
  /** Tên đầy đủ gốc trước khi gắn wear/variant (ví dụ: "AK-47 | Redline" hoặc "★ Karambit | Doppler") */
  baseName: string;
  /** Tên nhóm/vũ khí dùng để lọc ở bước `weapon` (ví dụ: "AK-47", "Weapon Case", "All") */
  weapon: string;
  /** Danh sách độ mòn hợp lệ (rỗng nếu item không có float/wear) */
  wears: string[];
  minFloat?: number;
  maxFloat?: number;
  stattrak: boolean;
  souvenir: boolean;
  rarityName?: string;
  rarityColor?: string;
  image?: string;
  /** true nếu là item không phải skin súng/dao/găng tay (dùng baseName làm market_hash_name) */
  isFlatItem?: boolean;
}

export interface CatalogMeta {
  updatedAt: string;
  /** Map từ ItemTypeValue -> danh sách tên vũ khí / nhóm con */
  weaponsByType: Record<string, string[]>;
  /** Tổng số item theo từng type */
  countsByType: Record<string, number>;
}

export const WEAR_FLOAT_RANGES: Record<string, string> = {
  "Factory New": "0.00 - 0.07",
  "Minimal Wear": "0.07 - 0.15",
  "Field-Tested": "0.15 - 0.38",
  "Well-Worn": "0.38 - 0.45",
  "Battle-Scarred": "0.45 - 1.00",
};
