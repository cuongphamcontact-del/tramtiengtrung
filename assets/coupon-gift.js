/* Mã tặng khoá (giảm theo %, chỉ áp dụng cho khoá được chọn, mỗi email 1 lần)
   - Trang mua hàng: kiểm tra mã có đúng khoá không; đơn 0đ → báo "Đã kích hoạt" thay vì QR
   - Admin: mục "Mã tặng khoá" để tạo / sửa / bật tắt mã */
(function () {
  var C = window.SITE_CONFIG || {};
  var URL_ = C.SUPABASE_URL, KEY = C.SUPABASE_KEY;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function tt(n) { try { return T(n); } catch (e) { return null; } }

  /* ---------- 1. Kiểm tra mã theo khoá ở trang thanh toán ---------- */
  function currentIds() {
    try {
      if (typeof _cartMode !== 'undefined' && _cartMode && typeof _checkoutItems !== 'undefined')
        return _checkoutItems.map(function (i) { return i.id || i.product_id; });
      return [current.id];
    } catch (e) { return []; }
  }
  function wrapApply() {
    if (typeof window.applyCoupon !== 'function' || window.applyCoupon._gift) return;
    var orig = window.applyCoupon;
    var w = async function () {
      await orig.apply(this, arguments);
      try {
        var c = _appliedCoupon;
        if (!c) return;
        var pids = (c.product_ids || []).filter(Boolean);
        if (!pids.length) return;
        var ids = currentIds();
        if (ids.length && ids.every(function (id) { return pids.indexOf(id) >= 0; })) {
          var el0 = document.getElementById(tt(0x334));
          if (el0 && +c.value >= 100 && c.kind !== 'amount') el0.textContent = 'Đã áp mã ' + c.code + ': miễn phí 100% 🎁 Bấm tạo đơn để nhận khoá ngay.';
          return;
        }
        _appliedCoupon = null; recalcCheckout();
        var el = document.getElementById(tt(0x334));
        if (el) { el.style.display = 'block'; el.style.color = '#FF8A8A'; el.textContent = 'Mã ' + c.code + ' chỉ áp dụng cho khoá được chỉ định, không dùng cho sản phẩm này.'; }
      } catch (e) {}
    };
    w._gift = true; window.applyCoupon = w;
  }

  /* ---------- 2. Đơn 0đ: báo kích hoạt ngay ---------- */
  var css = '.gift-ov{position:fixed;inset:0;z-index:10001;background:rgba(3,4,8,.8);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:18px}' +
    '.gift-box{width:min(440px,100%);background:radial-gradient(120% 90% at 0% 0%,#2a0d14,#12141d 60%);border:1px solid rgba(232,190,110,.4);border-radius:20px;padding:30px 24px;text-align:center;color:#F3F4F8;box-shadow:0 30px 90px rgba(0,0,0,.6)}' +
    '.gift-box .ic{font-size:3rem;line-height:1}.gift-box h3{margin:10px 0 8px;font-size:1.35rem;color:#fff}.gift-box p{color:#C9CCD6;margin:0 0 8px;font-size:.95rem;line-height:1.5}' +
    '.gift-box b{color:#E8BE6E}.gift-box button{margin-top:14px;border:0;border-radius:12px;padding:.85em 1.4em;font-weight:800;font-size:1rem;color:#1a1206;background:linear-gradient(180deg,#F3D58C,#C99A3E);cursor:pointer;width:100%}' +
    '#tab-gift .gl{width:100%;border-collapse:collapse;font-size:.9rem}#tab-gift .gl td,#tab-gift .gl th{padding:9px 10px;border-bottom:1px solid rgba(255,255,255,.08);text-align:left}' +
    '#tab-gift .gl th{color:#AEB2BF;font-weight:700}#tab-gift .gl tr{cursor:pointer}#tab-gift .gl tbody tr:hover{background:rgba(255,255,255,.04)}' +
    '#tab-gift .gp{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:6px 14px;margin:4px 0 6px}#tab-gift .gp label{display:flex;gap:8px;align-items:center;font-weight:600}' +
    '#tab-gift .gp input,#tab-gift .gchk input{width:18px;height:18px;accent-color:#C8102E}#tab-gift .gchk{display:flex;gap:8px;align-items:center;font-weight:700;margin:6px 0}' +
    '#tab-gift .gmsg{margin-left:8px;font-size:.9rem}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  function showGift(r) {
    var ov = document.createElement('div'); ov.className = 'gift-ov';
    ov.innerHTML = '<div class="gift-box"><div class="ic">🎁</div><h3>Đã kích hoạt khoá học!</h3>' +
      '<p>Bạn đã nhận <b>' + esc((r.product && r.product.name) || 'khoá học') + '</b> miễn phí.</p>' +
      (r.new_account ? '<p>Thông tin đăng nhập đã được gửi tới email <b>' + esc(r.email) + '</b>.</p>' : '<p>Khoá học đã được thêm vào tài khoản <b>' + esc(r.email) + '</b>.</p>') +
      '<button type="button">Vào học ngay →</button></div>';
    document.body.appendChild(ov);
    ov.querySelector('button').onclick = function () {
      try { sessionStorage.setItem('tram_after_gift', '1'); } catch (e) {}
      location.href = location.pathname; // tải lại để cập nhật khoá đã sở hữu
    };
  }
  var _fetch = window.fetch;
  window.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : (input && input.url) || '';
    var p = _fetch.apply(this, arguments);
    if (url.indexOf('/functions/v1/create-order') < 0) return p;
    return p.then(function (res) {
      res.clone().json().then(function (j) {
        if (j && j.free) setTimeout(function () { showGift(j); }, 50);
        else if (j && /coupon_/.test(j.error || '') && typeof toast === 'function') toast(j.message);
      }).catch(function () {});
      return res;
    });
  };
  function afterGift() {
    try {
      if (sessionStorage.getItem('tram_after_gift') !== '1') return;
      sessionStorage.removeItem('tram_after_gift');
      setTimeout(function () {
        var logged = false; try { logged = !!_learnerEmail; } catch (e) {}
        if (typeof go === 'function') go(logged ? 'learn' : 'auth');
      }, 1200);
    } catch (e) {}
  }

  /* ---------- 3. Admin: Mã tặng khoá ---------- */
  var sb = null, prods = [], rows = [], editing = null;
  function client() { if (!sb && window.supabase && URL_) sb = window.supabase.createClient(URL_, KEY); return sb; }
  function $(id) { return document.getElementById(id); }
  function vnd(n) { return Number(n || 0).toLocaleString('vi-VN') + 'đ'; }
  function adminUI() {
    var nav = document.querySelector('.adm-nav'), body = document.querySelector('.adm-body');
    if (!nav || !body || $('tab-gift')) return;
    var after = nav.querySelector('button[onclick*="admTab(\'discounts\'"]');
    var btn = document.createElement('button'); btn.setAttribute('data-title', 'Mã tặng khoá');
    btn.innerHTML = '<span class="ic"><svg viewBox="0 0 24 24"><rect x="3" y="8" width="18" height="13" rx="2"/><path d="M12 8v13M3 12h18"/><path d="M12 8c-2-4-6-4-6-1.5S10 8 12 8zM12 8c2-4 6-4 6-1.5S14 8 12 8z"/></svg></span><span>Mã tặng khoá</span>';
    if (after && after.nextSibling) nav.insertBefore(btn, after.nextSibling); else nav.appendChild(btn);
    var sec = document.createElement('section'); sec.className = 'adm-tab'; sec.id = 'tab-gift'; sec.hidden = true;
    sec.innerHTML =
      '<div class="panel"><h3>Tạo / sửa mã tặng khoá <span class="mini">Mã chỉ dùng cho khoá bạn chọn</span></h3>' +
      '<p class="note-line" style="margin:-6px 0 14px">Mã giảm <b>100%</b> thì khách bỏ qua bước chuyển khoản, khoá học được mở ngay và tài khoản được gửi qua email.</p>' +
      '<div class="mform" style="max-width:860px">' +
      '<div class="mrow"><label>Mã (viết liền, không dấu)<input id="g_code" type="text" placeholder="VD: TRAMFREE" style="text-transform:uppercase"></label>' +
      '<label>Giảm (%)<input id="g_val" type="number" min="1" max="100" value="100"></label></div>' +
      '<label style="margin-bottom:0">Áp dụng cho khoá</label><div class="gp" id="g_prods"></div>' +
      '<div class="mrow"><label>Số lượt tối đa (để trống = không giới hạn)<input id="g_max" type="number" min="1" placeholder="VD: 200"></label>' +
      '<label>Hạn dùng (để trống = không hết hạn)<input id="g_exp" type="datetime-local"></label></div>' +
      '<label class="gchk"><input type="checkbox" id="g_once" checked> Mỗi email chỉ được dùng 1 lần</label>' +
      '<label class="gchk"><input type="checkbox" id="g_on" checked> Đang bật (khách dùng được)</label>' +
      '<div style="margin-top:10px;display:flex;gap:10px;flex-wrap:wrap;align-items:center"><button class="btn btn-jade" id="g_save" type="button">Lưu mã</button>' +
      '<button class="btn btn-ghost" id="g_new" type="button">Tạo mã mới</button><span class="gmsg" id="g_msg"></span></div></div></div>' +
      '<div class="panel" style="margin-top:16px"><h3>Danh sách mã tặng khoá <span class="mini">Bấm vào 1 dòng để sửa</span></h3>' +
      '<div style="overflow:auto"><table class="gl"><thead><tr><th>Mã</th><th>Giảm</th><th>Khoá áp dụng</th><th>Đã dùng</th><th>Hạn dùng</th><th>Trạng thái</th></tr></thead><tbody id="g_list"><tr><td colspan="6">Đang tải...</td></tr></tbody></table></div></div>';
    body.appendChild(sec);
    btn.addEventListener('click', function () {
      document.querySelectorAll('.adm-tab').forEach(function (t) { t.hidden = true; });
      nav.querySelectorAll('button').forEach(function (b) { b.classList.remove('on'); });
      btn.classList.add('on'); sec.hidden = false;
      var tt2 = $('admTitle'); if (tt2) tt2.textContent = 'Mã tặng khoá';
      load();
    });
    $('g_save').onclick = save; $('g_new').onclick = function () { fill(null); };
  }
  function load() {
    var c = client(); if (!c) return;
    Promise.all([
      c.from('products').select('id,name,price,published').order('price', { ascending: true }),
      c.from('discounts').select('*').not('product_ids', 'is', null).order('created_at', { ascending: false })
    ]).then(function (r) {
      prods = (r[0].data || []).filter(function (p) { return p.published !== false; });
      rows = (r[1].data || []).filter(function (d) { return (d.product_ids || []).length; });
      render(); if (!editing) fill(null);
    });
  }
  function pname(id) { for (var i = 0; i < prods.length; i++) if (prods[i].id === id) return prods[i].name; return '(đã ẩn)'; }
  function render() {
    var tb = $('g_list'); if (!tb) return;
    if (!rows.length) { tb.innerHTML = '<tr><td colspan="6" style="color:#AEB2BF">Chưa có mã tặng khoá nào.</td></tr>'; return; }
    tb.innerHTML = rows.map(function (d, i) {
      var exp = d.expires_at ? new Date(d.expires_at).toLocaleString('vi-VN') : 'Không';
      var expired = d.expires_at && new Date(d.expires_at) < new Date();
      var full = d.max_uses != null && d.used_count >= d.max_uses;
      var stt = !d.active ? '<span class="tag pending">Tắt</span>' : expired ? '<span class="tag pending">Hết hạn</span>' : full ? '<span class="tag pending">Hết lượt</span>' : '<span class="tag active">Đang chạy</span>';
      return '<tr data-i="' + i + '"><td><b>' + esc(d.code) + '</b></td><td>' + (d.kind === 'amount' ? vnd(d.value) : d.value + '%') + '</td><td>' +
        (d.product_ids || []).map(function (id) { return esc(pname(id)); }).join(', ') + '</td><td>' + (d.used_count || 0) + (d.max_uses != null ? ' / ' + d.max_uses : '') +
        '</td><td>' + exp + '</td><td>' + stt + '</td></tr>';
    }).join('');
    tb.querySelectorAll('tr[data-i]').forEach(function (tr) { tr.onclick = function () { fill(rows[+tr.getAttribute('data-i')]); window.scrollTo(0, 0); }; });
  }
  function fill(d) {
    editing = d;
    $('g_code').value = d ? d.code : ''; $('g_code').disabled = !!d;
    $('g_val').value = d ? d.value : 100;
    $('g_max').value = d && d.max_uses != null ? d.max_uses : '';
    if (d && d.expires_at) { var t = new Date(d.expires_at); t.setMinutes(t.getMinutes() - t.getTimezoneOffset()); $('g_exp').value = t.toISOString().slice(0, 16); } else $('g_exp').value = '';
    $('g_once').checked = d ? d.one_per_email !== false : true; $('g_on').checked = d ? d.active !== false : true;
    var sel = d ? d.product_ids || [] : [];
    $('g_prods').innerHTML = prods.map(function (p) {
      return '<label><input type="checkbox" value="' + p.id + '"' + (sel.indexOf(p.id) >= 0 ? ' checked' : '') + '> ' + esc(p.name) + ' <span style="color:#8A8FA0;font-weight:400">· ' + vnd(p.price) + '</span></label>';
    }).join('');
    $('g_save').textContent = d ? 'Lưu thay đổi' : 'Tạo mã'; $('g_msg').textContent = d ? 'Đang sửa mã ' + d.code : '';
    $('g_msg').style.color = '#C9CCD6';
  }
  function save() {
    var m = $('g_msg'), c = client();
    var code = $('g_code').value.trim().toUpperCase().replace(/\s+/g, '');
    var ids = [].map.call(document.querySelectorAll('#g_prods input:checked'), function (i) { return i.value; });
    var val = Math.min(100, Math.max(1, +$('g_val').value || 100));
    function err(t) { m.style.color = '#FF8A8A'; m.textContent = t; }
    if (!/^[A-Z0-9_-]{3,30}$/.test(code)) return err('Mã chỉ gồm chữ, số, viết liền (3–30 ký tự).');
    if (!ids.length) return err('Chọn ít nhất 1 khoá được áp dụng.');
    var row = {
      code: code, kind: 'percent', value: val, product_ids: ids,
      max_uses: $('g_max').value ? +$('g_max').value : null,
      expires_at: $('g_exp').value ? new Date($('g_exp').value).toISOString() : null,
      one_per_email: $('g_once').checked, active: $('g_on').checked, min_amount: 0
    };
    m.style.color = '#C9CCD6'; m.textContent = 'Đang lưu...';
    var q = editing ? c.from('discounts').update(row).eq('id', editing.id) : c.from('discounts').insert(row);
    q.then(function (r) {
      if (r.error) return err(/duplicate/.test(r.error.message) ? 'Mã này đã có rồi, đặt mã khác.' : 'Lỗi: ' + r.error.message);
      m.style.color = '#7BD88F'; m.textContent = '✓ Đã lưu mã ' + code + '.';
      if (typeof toast === 'function') toast('Đã lưu mã ' + code, 'success');
      editing = null; load();
    });
  }

  function start() {
    wrapApply(); afterGift(); adminUI();
    var n = 0, iv = setInterval(function () { wrapApply(); adminUI(); if (++n > 20) clearInterval(iv); }, 500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
