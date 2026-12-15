// ============================================================================
//  create-order  —  Tạo đơn hàng THẬT + sinh mã VietQR động
// ----------------------------------------------------------------------------
//  Luồng: khách bấm "Tạo đơn & lấy mã thanh toán" trên tramtiengtrung.com
//    → gọi hàm này → hàm tự đọc GIÁ THẬT của sản phẩm (không tin giá từ trình
//      duyệt), tạo đơn 'pending', trả về mã đơn + ảnh VietQR để khách quét.
//  Bảo mật: chạy bằng SERVICE_ROLE phía máy chủ (không lộ ra trình duyệt).
//  Deploy:  supabase functions deploy create-order --no-verify-jwt
// ============================================================================
import { createClient } from "jsr:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
};
function json(body: unknown, status = 200, extra: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...cors, ...extra },
  });
}

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;


const RESEND_KEY = Deno.env.get("RESEND_API_KEY") || "";
const MAIL_FROM = Deno.env.get("MAIL_FROM") || "TRẠM tiếng Trung <no-reply@tramtiengtrung.com>";
const SITE_URL = Deno.env.get("SITE_URL") || "https://tramtiengtrung.com";
function genPassword() {
  const a = "abcdefghijkmnpqrstuvwxyz", A = "ABCDEFGHJKLMNPQRSTUVWXYZ", d = "23456789";
  const pick = (s: string) => s[Math.floor(Math.random() * s.length)];
  return "Tr" + pick(A) + pick(a) + pick(a) + pick(d) + pick(d) + pick(a) + pick(d) + pick(d);
}
async function sendMail(to: string, subject: string, html: string) {
  if (!RESEND_KEY) return;
  try {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { "Authorization": `Bearer ${RESEND_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: MAIL_FROM, to, subject, html }),
    });
  } catch (_) { /* bỏ qua */ }
}
function giftEmail(name: string, email: string, course: string, pass: string | null) {
  const login = pass
    ? `<p>Tài khoản học của bạn đã được <b>tạo tự động</b>:</p>
      <table style="background:#FFF7F2;border-radius:10px;padding:14px;width:100%;margin:12px 0">
        <tr><td style="padding:6px 10px;color:#6b7080">Email</td><td style="padding:6px 10px"><b>${email}</b></td></tr>
        <tr><td style="padding:6px 10px;color:#6b7080">Mật khẩu</td><td style="padding:6px 10px"><b>${pass}</b></td></tr>
      </table>`
    : `<p>Khoá học đã được thêm vào tài khoản <b>${email}</b> của bạn. Đăng nhập như bình thường để vào học.</p>`;
  return `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#1f2430">
    <div style="background:#C8102E;color:#fff;padding:22px;border-radius:14px 14px 0 0"><h2 style="margin:0">TRẠM tiếng Trung</h2></div>
    <div style="border:1px solid #f0dcd3;border-top:none;padding:24px;border-radius:0 0 14px 14px">
      <p>Chào ${name || "bạn"}, chúc mừng bạn đã nhận <b>${course}</b> miễn phí từ TRẠM tiếng Trung! 🎁</p>
      ${login}
      <p style="text-align:center;margin:22px 0"><a href="${SITE_URL}/#dang-nhap" style="background:#C8102E;color:#fff;text-decoration:none;padding:12px 26px;border-radius:999px;font-weight:700">Đăng nhập & vào học →</a></p>
      <p style="font-size:13px;color:#6b7080">Cần hỗ trợ, trả lời email này nhé.</p>
    </div></div>`;
}

function code6() {
  return "TRAM" + Math.random().toString(36).slice(2, 8).toUpperCase();
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method" }, 405);

  try {
    const body = await req.json().catch(() => ({}));
    const { name = "", email = "", phone = "", address = "", source = "" } = body;
    const channel = (String(source || "web").trim() || "web").slice(0, 120);
    // Dữ liệu đối sánh Facebook (để webhook gửi Purchase qua Conversions API)
    const fbp = String(body.fbp || "").slice(0, 200) || null;
    const fbc = String(body.fbc || "").slice(0, 300) || null;
    const event_source_url = String(body.event_source_url || "").slice(0, 400) || null;
    const client_ua = (req.headers.get("user-agent") || "").slice(0, 400) || null;
    const client_ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim().slice(0, 64) || null;
    // Tên Zalo (để duyệt vào nhóm) + yêu cầu xuất hóa đơn VAT
    const zalo_name = String(body.zalo_name || "").slice(0, 120) || null;
    const want_invoice = !!body.want_invoice;
    const invoice_info = (want_invoice && body.invoice && typeof body.invoice === "object")
      ? {
        company: String(body.invoice.company || "").slice(0, 200),
        tax: String(body.invoice.tax || "").slice(0, 40),
        address: String(body.invoice.address || "").slice(0, 300),
        email: String(body.invoice.email || "").slice(0, 160),
      }
      : null;

    const mail = String(email).trim().toLowerCase();
    if (!mail || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) {
      return json({ error: "email_invalid", message: "Email không hợp lệ." }, 400);
    }

    const sb = createClient(SUPABASE_URL, SERVICE_ROLE);

    // 1) Chuẩn hoá danh sách món: ưu tiên body.items (giỏ hàng), nếu không có → 1 món
    let reqItems: Array<{ slug?: string; product_id?: string; variant?: string; schedule?: string }> = [];
    if (Array.isArray(body.items) && body.items.length) {
      reqItems = body.items.map((it: any) => ({ slug: it.slug, product_id: it.product_id, variant: it.variant || "course", schedule: String(it.schedule || "").slice(0, 40) }));
    } else {
      reqItems = [{ slug: body.slug, product_id: body.product_id, variant: body.variant || "course", schedule: String(body.schedule || "").slice(0, 40) }];
    }
    if (reqItems.length > 20) reqItems = reqItems.slice(0, 20);

    // 2) Lấy GIÁ THẬT từ DB cho từng món (không tin số tiền gửi từ trình duyệt)
    let baseAmount = 0;
    let ship = 0;
    const itemsOut: any[] = [];
    for (const it of reqItems) {
      let q = sb.from("products").select("id,slug,name,type,price,hard_price,ship_fee,published").limit(1);
      q = it.product_id ? q.eq("id", it.product_id) : q.eq("slug", it.slug);
      const { data: prod } = await q.maybeSingle();
      if (!prod || prod.published === false) continue;
      let vr = "course", amt = prod.price || 0;
      if (prod.type === "doc") {
        if (it.variant === "hard") { vr = "hard"; amt = (prod.hard_price || prod.price || 0) + (prod.ship_fee || 0); ship += prod.ship_fee || 0; }
        else { vr = "soft"; amt = prod.price || 0; }
      }
      baseAmount += amt;
      itemsOut.push({ product_id: prod.id, name: prod.name, variant: vr, price: amt, type: prod.type, schedule: prod.type === "live" ? (it.schedule || "") : "" });
    }
    if (!itemsOut.length) return json({ error: "product_not_found", message: "Không có sản phẩm hợp lệ." }, 404);
    const hasHard = itemsOut.some((i) => i.variant === "hard");

    // 2b) Áp mã giảm giá (kiểm tra phía máy chủ)
    let amount = baseAmount;
    let discount = 0;
    let appliedCoupon: any = null;
    const couponCode = String(body.coupon || "").trim().toUpperCase();
    if (couponCode) {
      const { data: dc } = await sb.from("discounts").select("*").eq("code", couponCode).maybeSingle();
      const now = Date.now();
      if (!dc || dc.active === false) { /* bỏ qua: mã sai */ }
      else if (dc.expires_at && new Date(dc.expires_at).getTime() < now) { /* hết hạn */ }
      else if (dc.max_uses != null && dc.used_count >= dc.max_uses) { /* hết lượt */ }
      else if ((dc.min_amount || 0) > baseAmount) { /* chưa đạt đơn tối thiểu */ }
      else {
        // Mã chỉ áp dụng cho sản phẩm được chỉ định (admin chọn ở mục "Mã tặng khoá")
        const pids = Array.isArray(dc.product_ids) ? dc.product_ids.filter(Boolean) : [];
        if (pids.length && !itemsOut.every((i) => pids.includes(i.product_id))) {
          return json({ error: "coupon_not_applicable", message: `Mã ${couponCode} chỉ áp dụng cho khoá được chỉ định.` }, 400);
        }
        // Mỗi email chỉ dùng mã 1 lần
        if (dc.one_per_email) {
          const { count } = await sb.from("orders").select("id", { count: "exact", head: true })
            .eq("coupon_code", couponCode).eq("customer_email", mail).eq("status", "paid");
          if (count) return json({ error: "coupon_used", message: `Email này đã nhận ưu đãi ${couponCode} rồi.` }, 400);
        }
        discount = dc.kind === "amount" ? (dc.value || 0) : Math.round(baseAmount * (dc.value || 0) / 100);
        if (discount > baseAmount) discount = baseAmount;
        amount = Math.max(0, baseAmount - discount);
        appliedCoupon = dc;
      }
    }

    // 2c) Cộng thuế GTGT 8% vào số tiền thanh toán (giá hiển thị bên ngoài giữ nguyên, chỉ cộng khi tính tiền)
    const VAT_RATE = 0.08;
    const net_amount = amount;                     // sau khi trừ giảm giá
    const vat = Math.round(net_amount * VAT_RATE);
    amount = net_amount + vat;                      // số tiền khách thực trả (đã gồm VAT) → dùng cho QR & đơn

    // 2d) ĐƠN 0Đ (mã giảm 100%): bỏ qua thanh toán → tạo tài khoản + mở khoá ngay
    if (amount <= 0 && appliedCoupon) {
      let userId: string | null = null, newPass: string | null = genPassword();
      const { data: created } = await sb.auth.admin.createUser({
        email: mail, password: newPass, email_confirm: true, user_metadata: { full_name: name || "" },
      });
      if (created?.user) userId = created.user.id;
      else {
        newPass = null;
        const { data: prof } = await sb.from("profiles").select("id").eq("email", mail).maybeSingle();
        userId = prof?.id || null;
      }
      let order: any = null;
      for (let i = 0; i < 5 && !order; i++) {
        const { data, error } = await sb.from("orders").insert({
          code: code6(), product_id: itemsOut[0].product_id, customer_name: name || null, customer_email: mail,
          customer_phone: phone || null, variant: itemsOut[0].variant, amount: 0, ship_fee: 0, items: itemsOut,
          status: "paid", paid_at: new Date().toISOString(), user_id: userId, source: "auto",
          channel, coupon_code: couponCode, fbp, fbc, client_ua, client_ip, event_source_url, zalo_name,
        }).select("id,code").single();
        if (!error) order = data;
        else if (!String(error.message || "").includes("duplicate")) return json({ error: "insert_failed", message: error.message }, 500);
      }
      if (!order) return json({ error: "code_clash" }, 500);
      if (userId) {
        for (const it of itemsOut) {
          if (!it.product_id || it.variant === "hard") continue;
          await sb.from("enrollments").upsert(
            { user_id: userId, product_id: it.product_id, order_id: order.id, granted_by: "purchase" },
            { onConflict: "user_id,product_id", ignoreDuplicates: true },
          );
        }
      }
      await sb.from("discounts").update({ used_count: (appliedCoupon.used_count || 0) + 1 }).eq("id", appliedCoupon.id);
      const course = itemsOut.length > 1 ? (itemsOut[0].name + ` +${itemsOut.length - 1} khoá`) : itemsOut[0].name;
      await sendMail(mail, `🎁 Bạn đã nhận "${course}" miễn phí`, giftEmail(name, mail, course, newPass));
      return json({
        ok: true, free: true, code: order.code, amount: 0, email: mail, new_account: !!newPass,
        product: { name: course, type: itemsOut[0].type },
        coupon: { code: appliedCoupon.code, kind: appliedCoupon.kind, value: appliedCoupon.value },
      });
    }

    // 3) Thông tin ngân hàng (admin điền ở Cài đặt → settings.bank_info)
    const { data: bankRow } = await sb.from("settings").select("value").eq("key", "bank_info").maybeSingle();
    const bank = (bankRow?.value || {}) as { bank?: string; account_no?: string; account_name?: string };
    if (!bank.bank || !bank.account_no) {
      return json({ error: "bank_not_configured", message: "Chưa cấu hình tài khoản ngân hàng nhận tiền." }, 503);
    }

    // 4) Tạo mã đơn duy nhất rồi insert đơn 'pending'
    let order: any = null;
    for (let i = 0; i < 5 && !order; i++) {
      const code = code6();
      const { data, error } = await sb.from("orders").insert({
        code,
        product_id: itemsOut[0].product_id,
        customer_name: name || null,
        customer_email: mail,
        customer_phone: phone || null,
        shipping_address: hasHard ? (address || null) : null,
        variant: itemsOut[0].variant,
        amount,
        ship_fee: ship,
        items: itemsOut,
        status: "pending",
        source: "auto",
        channel,
        fbp, fbc, client_ua, client_ip, event_source_url,
        zalo_name, want_invoice, invoice_info, coupon_code: appliedCoupon ? couponCode : null,
      }).select("id,code,amount").single();
      if (!error) order = data;
      else if (!String(error.message || "").includes("duplicate")) {
        return json({ error: "insert_failed", message: error.message }, 500);
      }
    }
    if (!order) return json({ error: "code_clash" }, 500);

    // 4b) Tăng lượt dùng mã (sau khi đã tạo đơn)
    if (appliedCoupon) {
      await sb.from("discounts").update({ used_count: (appliedCoupon.used_count || 0) + 1 }).eq("id", appliedCoupon.id);
    }

    // 5) Dựng ảnh VietQR động (số tiền + nội dung = mã đơn đã nhúng sẵn)
    const acctName = encodeURIComponent(bank.account_name || "CONG TY TNHH TRUYEN THONG VA GIAO DUC TRAM DIGITAL");
    const qr_url = `https://img.vietqr.io/image/${bank.bank}-${bank.account_no}-compact2.png` +
      `?amount=${order.amount}&addInfo=${order.code}&accountName=${acctName}`;

    return json({
      ok: true,
      code: order.code,
      amount: order.amount,
      qr_url,
      bank: { bank: bank.bank, account_no: bank.account_no, account_name: bank.account_name || "CONG TY TNHH TRUYEN THONG VA GIAO DUC TRAM DIGITAL" },
      product: { name: itemsOut.length > 1 ? (itemsOut[0].name + " +" + (itemsOut.length - 1) + " món") : itemsOut[0].name, type: itemsOut[0].type },
      items: itemsOut.map((i) => ({ name: i.name, price: i.price, variant: i.variant })),
      base_amount: baseAmount,
      discount,
      net_amount,
      vat,
      vat_rate: VAT_RATE,
      coupon: appliedCoupon ? { code: appliedCoupon.code, kind: appliedCoupon.kind, value: appliedCoupon.value } : null,
    });
  } catch (e) {
    return json({ error: "server", message: String(e) }, 500);
  }
});
