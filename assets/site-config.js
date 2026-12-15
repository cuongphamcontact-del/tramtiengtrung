/* ===== CẤU HÌNH RIÊNG CHO tramtiengtrung.com =====
   Sửa 1 file này là cả 3 trang (trang chủ, Bộ thủ, Tiếng Trung KCN) nhận theo.
   Lấy 2 giá trị Supabase ở: Supabase → Project Settings → API
     - SUPABASE_URL : "Project URL"            (vd https://abcxyz.supabase.co)
     - SUPABASE_KEY : "Publishable key" / anon (bắt đầu bằng sb_publishable_... hoặc eyJ...)
   KHÔNG dán service_role / secret key vào đây — file này ai cũng xem được. */
window.SITE_CONFIG = {
  SUPABASE_URL: 'https://lmobkmarcmfkjmmriwtm.supabase.co',   // Supabase riêng của TRẠM
  SUPABASE_KEY: 'sb_publishable_b6JnYxbRVgc2b574EQ6xAQ_MjkwcnU0',
  FB_PIXEL_ID: '2753550385019514',
  // Sản phẩm của ZiZi không bán trên TRẠM (ẩn khỏi trang bán hàng)
  HIDE_SLUGS: ['hsk1-truc-tiep','hsk2-truc-tiep','hsk3','hsk4','hsk5','hsk6']   // Pixel Facebook riêng cho TRẠM (để trống nếu chưa có; cũng sửa được trong trang quản trị → Tracking)
};

/* Ẩn giá cho tới khi tải xong giá thật từ Supabase (tránh nháy giá cũ) */
(function () {
  var d = document.documentElement; d.classList.add('tram-pl');
  var done = function () { d.classList.remove('tram-pl'); };
  var t0 = Date.now(), iv = setInterval(function () {
    var ok = false;
    try { ok = products && products.length && typeof products[0].id === 'string'; } catch (e) {}
    if (ok || Date.now() - t0 > 5000) { clearInterval(iv); setTimeout(done, 60); }
  }, 80);
})();
