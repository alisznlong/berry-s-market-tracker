# Berry Market Bot — CS2 Price Tracker

Bot Discord tra giá skin & item CS2 chạy **100% serverless** trên Cloudflare Workers. Lấy danh mục đầy đủ từ [ByMykel/CSGO-API](https://github.com/ByMykel/CSGO-API) và giá real-time từ [OpenSkin](https://openskin.dev).

---

## Cách dùng trên Discord

### 1. Tìm nhanh với `/market-get`
Muốn check giá lẹ mà không cần chọn từng bước? Gõ thẳng từ khóa vào `/market-get`:

```text
/market-get gut knife crimson web ft
/market-get butterfly lore ft
/market-get ak redline st ft
/market-get m9 doppler p2 fn
/market-get deagle blaze fn
/market-get kilowatt case
```

**Mẹo gõ tắt:**
- **Wear / Float:** `fn`, `mw`, `ft`, `ww`, `bs`
- **Variant:** `st` (StatTrak™), `sv` (Souvenir)
- **Doppler / Gamma Doppler:** `p1`, `p2`, `p3`, `p4`, `bp` (Black Pearl), `ruby`, `sapphire`, `emerald`
- **Vũ khí / Dao:** `ak`, `ak47`, `m4a1`, `m4a1s`, `deagle`, `usp`, `glock`, `bfk`, `kara`, `m9`, `daggers`, `skelly`

> Gõ xong có thể chọn từ danh sách gợi ý hoặc nhấn `Enter` luôn — bot sẽ tự khớp với item chuẩn nhất.

---

### 2. Tìm chi tiết từng bước với `/market`
Phù hợp khi bạn muốn lọc theo nhóm hoặc xem toàn bộ skin của một vũ khí. Chọn xong mỗi ô chỉ cần bấm **`Tab`** để nhảy sang ô tiếp theo:

```text
/market  type  ->  weapon  ->  skin  ->  wear  ->  variant
```

- **`type`**: `Rifles`, `Pistols`, `SMGs`, `Heavy`, `Knives`, `Gloves`, `Cases & Capsules`, `Stickers`, `Agents`, `Charms`...
- **`weapon`**: Tự lọc theo `type` đã chọn (vd: chọn `Rifles` sẽ xổ `AK-47`, `M4A4`, `M4A1-S`, `AWP`...).
- **`skin`**: Hiển thị rõ biến thể Phase (vd: `Doppler - Phase 2`, `Doppler - Ruby`, `Gamma Doppler - Emerald`).
- **`wear`**: Chọn độ mòn (`Factory New`, `Minimal Wear`, `Field-Tested`, `Well-Worn`, `Battle-Scarred`). Có thể bỏ qua với Cases, Stickers, Agents...
- **`variant`**: `Normal`, `StatTrak™` hoặc `Souvenir`.

---

## Thông tin giá trả về

- **CSFloat**: Giá Lowest, Avg 7d, Bid hiển thị bằng **USD** kèm quy đổi **VND**.
- **Buff163**: Giá Lowest, Avg 7d, Bid hiển thị bằng **CNY (¥)** kèm quy đổi **VND**.
- **Các sàn khác**: Youpin, Skinport, Steam Market.
- **Doppler / Gamma Doppler**: Tự động lấy giá riêng theo đúng **Phase** đã chọn.
- **Tỷ giá**: Cập nhật tự động và hiển thị ở footer mỗi embed.

---

## Kiến trúc & Tự động hóa

| Thành phần | Vai trò |
| --- | --- |
| **Cloudflare Workers** (`src/index.ts`) | Xử lý Discord Interactions & Autocomplete siêu nhanh (< 50ms). |
| **Cloudflare KV** (`CATALOG_KV`) | Lưu catalog item đã chuẩn hóa từ `ByMykel/CSGO-API`. |
| **OpenSkin v1 API** (`src/openskin.ts`) | Lấy giá hiện tại, lịch sử 7 ngày và giá từng Phase. |
| **GitHub Actions** (`.github/workflows/`) | Tự động sync catalog mỗi ngày lúc 09:00 (GMT+7) và auto-deploy Worker khi push lên `main`. |

---

## Cài đặt & Deploy (không cần chạy local)

1. **Cloudflare**: Tạo KV Namespace `CATALOG_KV`, lấy `Account ID` và `API Token` (quyền *Workers Scripts: Edit* & *Workers KV Storage: Edit*). Điền KV ID vào `wrangler.toml`.
2. **Discord Developer Portal**: Tạo Application, lấy `Application ID`, `Public Key`, `Bot Token`, mời bot với scope `bot` + `applications.commands`.
3. **GitHub Secrets**: Thêm `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_KV_NAMESPACE_ID`, `DISCORD_APPLICATION_ID`, `DISCORD_BOT_TOKEN`.
4. **Chạy Actions**: Chạy workflow **Sync ByMykel CSGO-API Catalog** và **Deploy Worker & Register Commands**.
5. **Nối Endpoint**: Thêm `DISCORD_PUBLIC_KEY` và `DISCORD_APPLICATION_ID` vào **Worker → Settings → Variables and Secrets**, rồi dán URL Worker vào **Interactions Endpoint URL** bên Discord.
