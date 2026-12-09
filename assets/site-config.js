/* ===== CẤU HÌNH RIÊNG CHO tramtiengtrung.com =====
   Sửa 1 file này là cả 3 trang (trang chủ, Bộ thủ, Tiếng Trung KCN) nhận theo.
   Lấy 2 giá trị Supabase ở: Supabase → Project Settings → API
     - SUPABASE_URL : "Project URL"            (vd https://abcxyz.supabase.co)
     - SUPABASE_KEY : "Publishable key" / anon (bắt đầu bằng sb_publishable_... hoặc eyJ...)
   KHÔNG dán service_role / secret key vào đây — file này ai cũng xem được. */
window.SITE_CONFIG = {
  SUPABASE_URL: '',
  SUPABASE_KEY: '',
  FB_PIXEL_ID: ''   // Pixel Facebook riêng cho TRẠM (để trống nếu chưa có; cũng sửa được trong trang quản trị → Tracking)
};
