# berry's market tracker
> Nội dung doc do AI agent tự gen, tôi không rảnh viết đâu

Bot Discord tra giá skin & vật phẩm CS2 nhanh gọn, hiển thị trực tiếp giá **CSFloat (USD / VND)**, **Buff163 (CNY / VND)** cùng các sàn phổ biến khác ngay trong server của bạn.

---

## Bot có gì?

- **2 chế độ tra giá**: Tìm nhanh bằng từ khóa (`/market-get`) hoặc lọc từng bước (`/market`).
- **Tách riêng từng Phase**: Skin Doppler / Gamma Doppler hiển thị rõ `Phase 1–4`, `Ruby`, `Sapphire`, `Black Pearl`, `Emerald` và lấy giá riêng cho từng phase.
- **Đầy đủ mặt hàng**: Súng, Dao, Găng tay, Cases, Stickers, Agents, Charms, Music Kits...
- **Quy đổi VND tự động**: Xem giá gốc trên sàn kèm giá quy đổi sang tiền Việt ngay lập tức.

---

## 1. Tra nhanh với `/market-get`

Cách nhanh nhất để check giá — chỉ cần gõ tên món đồ + độ mòn, không cần chọn nhiều bước:

```text
/market-get gut knife crimson web ft
/market-get butterfly lore ft
/market-get ak redline st ft
/market-get m9 doppler p2 fn
/market-get deagle blaze fn
/market-get kilowatt case
```

Gõ xong bạn có thể bấm chọn trong danh sách gợi ý hoặc nhấn **Enter** luôn.

### Mẹo gõ tắt cho lẹ

| Nhóm | Gõ tắt | Ý nghĩa |
| --- | --- | --- |
| **Wear** | `fn`, `mw`, `ft`, `ww`, `bs` | Factory New, Minimal Wear, Field-Tested, Well-Worn, Battle-Scarred |
| **Variant** | `st`, `sv` | StatTrak™, Souvenir |
| **Phase** | `p1`, `p2`, `p3`, `p4`, `bp` | Phase 1–4, Black Pearl *(hoặc gõ thẳng `ruby`, `sapphire`, `emerald`)* |
| **Súng** | `ak`, `m4a1s`, `deagle`, `usp`, `glock` | AK-47, M4A1-S, Desert Eagle, USP-S, Glock-18 |
| **Dao** | `bfk`, `kara`, `m9`, `daggers`, `skelly` | Butterfly, Karambit, M9 Bayonet, Shadow Daggers, Skeleton |

---

## 2. Tra chi tiết từng bước với `/market`

Nếu bạn muốn xem danh sách skin theo từng loại vũ khí, dùng `/market` và bấm **`Tab`** để nhảy qua từng ô:

1. **`type`** — Chọn nhóm (`Rifles`, `Pistols`, `Knives`, `Gloves`, `Cases & Capsules`, `Stickers`...)
2. **`weapon`** — Chọn tên vũ khí hoặc nhóm item (tự lọc theo `type` bạn vừa chọn)
3. **`skin`** — Chọn tên skin (ví dụ `Redline`, `Doppler - Phase 2`, `Gamma Doppler - Emerald`...)
4. **`wear`** — Chọn độ mòn *(có thể bỏ qua nếu là Case, Sticker, Agent...)*
5. **`variant`** — Chọn `Normal`, `StatTrak™` hoặc `Souvenir`

---

## Đọc kết quả giá

Mỗi lần tra giá, bot sẽ gửi về một bảng gồm:

- **CSFloat**: Giá thấp nhất đang bán (**Lowest**), giá trung bình 7 ngày (**Avg 7d**) và giá đặt mua (**Bid**) tính bằng **USD** + **VND**.
- **Buff163**: Giá **Lowest**, **Avg 7d** và **Bid** tính bằng **Tệ (¥)** + **VND**.
- **Các sàn khác**: Giá tham khảo trên **Youpin**, **Skinport** và **Steam**.
- **Link mở nhanh**: Bấm trực tiếp vào tên sàn để mở trang item tương ứng.
