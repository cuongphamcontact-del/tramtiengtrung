# Đưa tramtiengtrung.com lên mạng

Bản này là bản sao zizichinese.com: cùng giao diện, sản phẩm, mascot ZiZi, đổi màu sang đỏ Trung Hoa.
Dữ liệu (đơn hàng, học viên, từ vựng) để ở **một Supabase riêng**, không dính tới ZiZi.

## 1. Tạo Supabase mới
1. supabase.com → New project (đặt tên `tramtiengtrung`, region Singapore).
2. SQL Editor → chạy lần lượt:
   - `supabase/schema.sql`
   - các file `supabase/update-*.sql` theo thứ tự ngày (10-16 → 10-23 → 10-27 → 10-28 → 11-20)
   - `supabase/seed-products-tu-zizi.sql` (13 sản phẩm, giá y như zizichinese.com)
   - 7 file seed 5000 từ vựng trong thư mục máy Mac `ZIZICHINESE/5000 tu vung HSK/Supabase (giu kin)/` (file 1 → 7)
3. Project Settings → API: copy **Project URL** và **Publishable/anon key** → dán vào `assets/site-config.js`.
   (Không dán service_role key vào file này.)
4. Authentication → URL Configuration: Site URL = `https://tramtiengtrung.com`, thêm Redirect URL `https://tramtiengtrung.com/**`.
5. Tạo tài khoản quản trị (giống bên ZiZi: đăng ký trên web rồi gán role admin theo `update-2026-10-23-phan-quyen.sql`).

## 2. Edge Functions + SePay
Làm theo `docs/setup-sepay.md`, thay `<MA-DU-AN-TRAM>` bằng mã dự án Supabase mới. Khác ZiZi ở 3 điểm:
- Mã đơn hàng bắt đầu bằng **TRAM** (ZiZi là ZIZI) → hai web dùng chung một tài khoản ngân hàng/SePay vẫn không lẫn đơn.
- Đặt secret `SITE_URL=https://tramtiengtrung.com`, `MAIL_FROM` theo tên miền mới.
- Tạo webhook SePay thứ hai trỏ về `https://<MA-DU-AN-TRAM>.supabase.co/functions/v1/sepay-webhook`.

## 3. Pixel / Facebook
- Dán Pixel ID riêng vào `FB_PIXEL_ID` trong `assets/site-config.js` (hoặc admin → Tracking).
- Xác minh tên miền trong Business Manager → dán thẻ `facebook-domain-verification` vào chỗ chú thích ở đầu `index.html`.
- CAPI: secret `FB_PIXEL_ID`, `FB_CAPI_TOKEN` của pixel mới.

## 4. Tên miền
GitHub repo → Settings → Pages → nhánh `main`, thư mục `/`. File `CNAME` đã là `tramtiengtrung.com`.
DNS tại nhà cung cấp tên miền: 4 bản ghi A trỏ về 185.199.108.153 / .109.153 / .110.153 / .111.153, CNAME `www` → `cuongphamcontact-del.github.io`. Bật "Enforce HTTPS".

## Lưu ý
- `index.html` là bản đã mã hoá (build từ `index.src.html` giữ riêng của ZiZi). Sửa nội dung bên ZiZi sau này **không tự chạy sang** TRẠM; cần build lại rồi đổi màu lại.
- Ảnh bìa sản phẩm, logo, mascot trong `assets/` vẫn là bản xanh ngọc của ZiZi. Muốn đồng bộ tông đỏ thì thay ảnh mới trùng tên file.
