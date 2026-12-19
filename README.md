## Hướng Dẫn Tra Giá Item CS2 — berry's tracker
> Tôi bảo agent tự gen doc vì tôi lười, xin đừng bắt bẻ tôi

Bot hỗ trợ **2 cách tra giá** (lấy dữ liệu giá trực tiếp từ **CSFloat (USD/VND)**, **Buff163 (CNY/VND)** và tham khảo Youpin, Skinport, Steam):

---

### 1. Tìm nhanh: `/market-get`
Gõ từ khóa ngắn gọn vào ô `query`, có thể bấm chọn trong danh sách gợi ý hoặc nhấn `Enter` luôn:

**Ví dụ:**
* `/market-get gut knife crimson web ft`
* `/market-get butterfly lore ft`
* `/market-get ak redline st ft`
* `/market-get m9 doppler p2 fn`
* `/market-get deagle blaze fn`
* `/market-get kilowatt case`

**Các từ viết tắt hỗ trợ:**
* **Độ mòn (Wear):** `fn` (Factory New), `mw` (Minimal Wear), `ft` (Field-Tested), `ww` (Well-Worn), `bs` (Battle-Scarred)
* **Biến thể:** `st` (StatTrak™), `sv` (Souvenir)
* **Doppler / Gamma Doppler:** `p1`, `p2`, `p3`, `p4` (Phase 1–4), `bp` (Black Pearl), `ruby`, `sapphire`, `emerald`
* **Tên súng / dao:** `ak` / `ak47`, `m4a1` / `m4a1s`, `deagle`, `usp`, `glock`, `bfk` (Butterfly Knife), `kara` (Karambit), `m9` (M9 Bayonet), `daggers` (Shadow Daggers), `skelly` (Skeleton Knife)

---

### 2. Tìm chi tiết từng bước: `/market`
Chọn từng mục rồi nhấn **`Tab`** để chuyển sang ô tiếp theo (hỗ trợ đầy đủ Súng, Dao, Găng tay, Hòm, Sticker, Agent, Charm...):
1. `type` — Chọn loại item (*Rifles, Pistols, Knives, Gloves, Cases...*)
2. `weapon` — Chọn vũ khí (*tự lọc theo nhóm đã chọn, vd: AK-47, M4A4, M9 Bayonet...*)
3. `skin` — Chọn tên skin / biến thể (*ghi rõ `Doppler - Phase 2`, `Doppler - Ruby`...*)
4. `wear` — Chọn độ mòn (*không bắt buộc với Hòm/Sticker/Agent*)
5. `variant` — Chọn `Normal`, `StatTrak™` hoặc `Souvenir`

---

### Thông tin hiển thị
* **CSFloat:** Giá thấp nhất (Lowest), giá trung bình 7 ngày (Avg 7d), giá đặt mua (Bid) bằng **USD + VND**.
* **Buff163:** Giá thấp nhất (Lowest), giá trung bình 7 ngày (Avg 7d), giá đặt mua (Bid) bằng **Tệ (¥) + VND**.
* Các skin Doppler / Gamma Doppler tự động lấy giá riêng theo đúng **Phase** đã chọn.
