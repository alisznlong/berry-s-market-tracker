# CS2 Market Discord Bot (Cloudflare Workers + GitHub + OpenSkin + ByMykel CSGO-API)

Bot Discord tra cứu giá skin và vật phẩm CS2 theo dạng slash command có gợi ý tự động (autocomplete từng bước khi bấm `Tab`):

```text
/market type:<Kiểu vũ khí/Item> weapon:<Tên vũ khí> skin:<Skin/Item> wear:<Độ mòn> variant:<StatTrak/Souvenir>
```

Ví dụ: chọn `type: Rifles` → bấm `Tab` qua `weapon` sẽ tự xổ danh sách `AK-47`, `M4A4`, `M4A1-S`, `AWP`... → chọn `AK-47` → `Tab` qua `skin` xổ danh sách skin của AK-47 → chọn `Redline` → `Tab` qua `wear` chọn `Field-Tested` → `Tab` qua `variant` chọn `StatTrak™`.

## Kiến trúc
- **Cloudflare Workers** (`src/index.ts`): Xử lý Discord Interactions (HTTP, không cần VPS).
- **Cloudflare KV** (`CATALOG_KV`): Lưu danh mục item đã rút gọn theo từng nhóm (`catalog:meta`, `catalog:type:*`) để autocomplete phản hồi dưới 50ms.
- **GitHub Actions**:
  - `.github/workflows/sync-catalog.yml`: Tự động kéo dữ liệu mới nhất từ `ByMykel/CSGO-API` mỗi ngày và đẩy lên Cloudflare KV.
  - `.github/workflows/deploy.yml`: Tự động typecheck, deploy Worker lên Cloudflare và đăng ký lệnh `/market` với Discord khi push lên `main`.
- **OpenSkin v1 Pricing API** (`src/openskin.ts`): Lấy giá miễn phí từ CSFloat, Buff163, Youpin, Skinport và Steam Market.

---

## Hướng dẫn cài đặt từng bước

### 1. Tạo Discord Application
1. Vào [Discord Developer Portal](https://discord.com/developers/applications) → **New Application**.
2. Lưu lại **Application ID** (`DISCORD_APPLICATION_ID`) và **Public Key** (`DISCORD_PUBLIC_KEY`) ở tab **General Information**.
3. Vào tab **Bot** → tạo/reset Token để lấy `DISCORD_BOT_TOKEN`.
4. Mời bot vào server (OAuth2 → URL Generator → chọn scope `applications.commands` + `bot`).

### 2. Tạo Cloudflare KV & cấu hình `wrangler.toml`
Cài Node.js (v20+), mở terminal tại thư mục dự án và chạy:

```bash
npm install
npx wrangler login
npx wrangler kv namespace create CATALOG_KV
```

Copy `id` của KV Namespace vừa tạo và dán vào dòng `id = "..."` trong file `wrangler.toml`.

Sau đó thêm 2 secrets cho Worker:
```bash
npx wrangler secret put DISCORD_PUBLIC_KEY
npx wrangler secret put DISCORD_APPLICATION_ID
```

### 3. Cấu hình GitHub Secrets
Push code lên GitHub, vào **Settings → Secrets and variables → Actions** và thêm các secrets sau:
- `CLOUDFLARE_ACCOUNT_ID`
- `CLOUDFLARE_API_TOKEN` (token có quyền *Workers Scripts: Edit* và *Workers KV Storage: Edit*)
- `CLOUDFLARE_KV_NAMESPACE_ID` (ID của `CATALOG_KV` ở bước 2)
- `DISCORD_APPLICATION_ID`
- `DISCORD_BOT_TOKEN`

### 4. Đồng bộ dữ liệu & kích hoạt Interactions Endpoint
1. Trên GitHub, vào tab **Actions** → chạy thủ công workflow **Sync ByMykel CSGO-API Catalog** lần đầu để nạp toàn bộ skin, dao, găng tay, hòm, sticker, agent, charm... lên Cloudflare KV.
2. Đảm bảo workflow **Deploy Worker & Register Commands** đã chạy thành công.
3. Copy URL của Cloudflare Worker (dạng `https://cs2-market-discord-bot.<subdomain>.workers.dev`) dán vào mục **Interactions Endpoint URL** trong **Discord Developer Portal → General Information** và bấm **Save Changes**.

---

## Lưu ý
- Các lệnh `npm run typecheck`, `npm run sync:catalog`, `npm run register:commands` và `npm run deploy` đều có thể chạy trực tiếp ở máy local nếu đã cài Node.js 20+.
- Dữ liệu giá từ OpenSkin v1 (`https://api.openskin.dev/v1/prices`) hoàn toàn miễn phí và không cần API key.
