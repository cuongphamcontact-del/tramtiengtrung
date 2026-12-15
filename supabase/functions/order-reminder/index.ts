// =====================================================================
//  order-reminder — gửi email nhắc khách chưa thanh toán (TRẠM tiếng Trung)
//  Chạy tự động mỗi 15 phút (pg_cron gọi). Mỗi đơn chỉ nhắc tối đa 2 lần:
//    - Lần 1: sau 1 giờ kể từ lúc đặt, đơn vẫn "chờ thanh toán"
//    - Lần 2 (nhắc cuối): sau 23 giờ
//  Email có sẵn mã QR VietQR (đúng số tiền + nội dung mã đơn).
//  Deploy với JWT verify TẮT. Secrets dùng: RESEND_API_KEY, MAIL_FROM, SITE_URL
// =====================================================================
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const RESEND_KEY = Deno.env.get("RESEND_API_KEY") || "";
const MAIL_FROM = Deno.env.get("MAIL_FROM") || "TRẠM tiếng Trung <no-reply@tramtiengtrung.com>";
const SITE_URL = Deno.env.get("SITE_URL") || "https://tramtiengtrung.com";

const H = 3600e3;
const money = (n: number) => Number(n || 0).toLocaleString("vi-VN") + "đ";
const esc = (s: string) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));

function html(o: any, pname: string, bank: any, final: boolean) {
  const name = esc((o.customer_name || "bạn").split(" ").slice(-1)[0]);
  const qr = bank?.bank && bank?.account_no
    ? `https://img.vietqr.io/image/${bank.bank}-${bank.account_no}-compact2.png?amount=${o.amount}&addInfo=${encodeURIComponent(o.code)}&accountName=${encodeURIComponent(bank.account_name || "")}`
    : "";
  const head = final ? "Lời nhắc cuối cùng cho đơn hàng của bạn" : "Đơn hàng của bạn đang chờ thanh toán";
  const intro = final
    ? `Đây là lời nhắc cuối cùng về đơn <b>${esc(pname)}</b>. Ưu đãi giữ cho đơn này sắp hết hạn. Nếu bạn gặp khó khăn khi thanh toán hoặc cần hỗ trợ, cứ phản hồi lại email này nhé, đội ngũ TRẠM luôn sẵn sàng giúp bạn!`
    : `Bạn đã đặt <b>${esc(pname)}</b> nhưng đơn chưa được thanh toán. Chỉ cần quét mã QR bên dưới là khoá học được kích hoạt tự động trong vài giây.`;
  return `<!doctype html><html><body style="margin:0;background:#0c0e15;font-family:Arial,Helvetica,sans-serif;color:#1f2430">
  <div style="max-width:560px;margin:0 auto;padding:24px 14px">
    <div style="text-align:center;color:#E8BE6E;font-weight:800;font-size:20px;margin-bottom:14px">字 · TRẠM tiếng Trung</div>
    <div style="background:#fff;border-radius:16px;overflow:hidden">
      <div style="background:linear-gradient(135deg,#C8102E,#8E0B20);color:#fff;padding:18px 22px;font-weight:800;font-size:17px">${head}</div>
      <div style="padding:22px;font-size:15px;line-height:1.6">
        <p style="margin:0 0 10px">Chào <b>${name}</b>,</p>
        <p style="margin:0 0 16px">${intro}</p>
        <table style="width:100%;border-collapse:collapse;background:#FFF7F2;border:1px solid #F5D9CC;border-radius:12px;font-size:14px">
          <tr><td style="padding:10px 14px;color:#6b7080">Mã đơn</td><td style="padding:10px 14px;text-align:right;font-weight:800">${esc(o.code)}</td></tr>
          <tr><td style="padding:10px 14px;color:#6b7080">Sản phẩm</td><td style="padding:10px 14px;text-align:right;font-weight:700">${esc(pname)}</td></tr>
          <tr><td style="padding:10px 14px;color:#6b7080">Số tiền</td><td style="padding:10px 14px;text-align:right;font-weight:800;color:#C8102E;font-size:17px">${money(o.amount)}</td></tr>
        </table>
        ${qr ? `<p style="text-align:center;color:#6b7080;font-size:13px;margin:18px 0 8px">Quét mã QR để thanh toán nhanh (đã điền sẵn số tiền &amp; nội dung)</p>
        <div style="text-align:center"><img src="${qr}" alt="Mã QR thanh toán" width="240" style="max-width:240px;border-radius:12px;border:1px solid #eee"></div>
        <p style="text-align:center;font-size:13px;color:#6b7080;margin:10px 0 0">Nội dung chuyển khoản: <b style="color:#1f2430">${esc(o.code)}</b></p>` : ""}
        <div style="text-align:center;margin:22px 0 6px"><a href="${SITE_URL}" style="display:inline-block;background:#C8102E;color:#fff;text-decoration:none;font-weight:800;padding:12px 26px;border-radius:12px">Vào website TRẠM tiếng Trung</a></div>
      </div>
    </div>
    <p style="text-align:center;color:#8A8FA0;font-size:12px;margin:14px 0 0">Nếu bạn đã thanh toán, vui lòng bỏ qua email này.<br>© TRẠM tiếng Trung · tramtiengtrung.com</p>
  </div></body></html>`;
}

async function send(to: string, subject: string, body: string) {
  if (!RESEND_KEY) return false;
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${RESEND_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: MAIL_FROM, to, subject, html: body }),
  });
  return r.ok;
}

Deno.serve(async () => {
  const now = Date.now();
  const out = { first: 0, final: 0, failed: 0 };
  try {
    const { data: bankRow } = await sb.from("settings").select("value").eq("key", "bank_info").maybeSingle();
    const bank = bankRow?.value || {};
    const since = new Date(now - 72 * H).toISOString();
    const { data: orders } = await sb.from("orders")
      .select("id,code,amount,customer_name,customer_email,created_at,remind1_at,remind2_at,products(name)")
      .eq("status", "pending").gte("created_at", since).not("customer_email", "is", null)
      .or("remind1_at.is.null,remind2_at.is.null").limit(200);

    for (const o of orders || []) {
      const age = now - new Date(o.created_at).getTime();
      const pname = (o as any).products?.name || "khoá học TRẠM";
      let kind: "first" | "final" | null = null;
      if (!o.remind2_at && age >= 23 * H) kind = "final";
      else if (!o.remind1_at && age >= 1 * H && age < 23 * H) kind = "first";
      if (!kind) continue;

      const subject = kind === "final"
        ? `⏰ Nhắc cuối · Đơn ${o.code} sắp hết hạn giữ ưu đãi`
        : `Bạn ơi, đơn ${o.code} chưa thanh toán — hoàn tất để vào học nhé!`;
      // Đánh dấu trước để không gửi trùng nếu lần chạy sau chồng lên
      const patch: any = kind === "final" ? { remind2_at: new Date().toISOString() } : { remind1_at: new Date().toISOString() };
      if (kind === "final" && !o.remind1_at) patch.remind1_at = patch.remind2_at;
      const { error } = await sb.from("orders").update(patch).eq("id", o.id).eq("status", "pending");
      if (error) { out.failed++; continue; }
      const ok = await send(o.customer_email, subject, html(o, pname, bank, kind === "final"));
      if (ok) out[kind]++; else out.failed++;
    }
  } catch (e) {
    return new Response(JSON.stringify({ ok: false, error: String(e) }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
  return new Response(JSON.stringify({ ok: true, ...out }), { headers: { "Content-Type": "application/json" } });
});
