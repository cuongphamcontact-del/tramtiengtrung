/* Popup giới thiệu 3 sản phẩm – TRẠM tiếng Trung
   Cấu hình lưu ở bảng settings, key = 'promo_popup'. Sửa trong Admin → Cài đặt → Popup sản phẩm. */
(function () {
  var C = window.SITE_CONFIG || {};
  var URL_ = C.SUPABASE_URL, KEY = C.SUPABASE_KEY;
  var SKEY = 'promo_popup', LS = 'tram_popup_seen';
  var DEF = {
    enabled: true,
    badge: 'Ưu đãi hôm nay',
    title: 'Bắt đầu học tiếng Trung từ con số 0',
    subtitle: 'Chọn 1 trong 3 lộ trình được học viên TRẠM mua nhiều nhất',
    slugs: ['combo', 'hsk1', 'tai-lieu-5000-tu'],
    hot: 'combo',
    cta: 'Xem chi tiết',
    delay: 5,           // giây
    scroll: 0,          // % cuộn trang (0 = tắt)
    exit_intent: true,  // máy tính: rê chuột ra khỏi trang
    every_hours: 0,     // 0 = mỗi lần vào web
    guests_only: true   // chỉ hiện cho khách chưa đăng nhập / chưa có tài khoản
  };
  var cfg = Object.assign({}, DEF), prods = {}, allProds = [];

  function api(path) {
    return fetch(URL_ + '/rest/v1/' + path, { headers: { apikey: KEY, Authorization: 'Bearer ' + KEY } })
      .then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; });
  }
  function money(n) { return n ? Number(n).toLocaleString('vi-VN') + 'đ' : ''; }
  function cover(p) { return p.cover_url || ('assets/cover-' + (p.slug === 'tieng-trung-khu-cong-nghiep' ? 'tieng-trung-kcn' : p.slug) + '.jpg'); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function loadData() {
    if (!URL_) { allProds = (window.FALLBACK_PRODUCTS || []); allProds.forEach(function (p) { prods[p.slug] = p; }); return Promise.resolve(); }
    return Promise.all([
      api('settings?key=eq.' + SKEY + '&select=value'),
      api('products?select=slug,name,subtitle,price,original_price,cover_url,published&published=eq.true&order=sort_order.asc')
    ]).then(function (r) {
      if (r[0][0] && r[0][0].value) cfg = Object.assign({}, DEF, r[0][0].value);
      allProds = r[1] && r[1].length ? r[1] : (window.FALLBACK_PRODUCTS || []);
      allProds.forEach(function (p) { prods[p.slug] = p; });
    });
  }

  /* ---------- CSS ---------- */
  var css = '' +
  '.pp-ov{position:fixed;inset:0;z-index:9990;background:rgba(3,4,8,.74);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:18px;opacity:0;transition:opacity .3s}' +
  '.pp-ov.show{opacity:1}' +
  '.pp{position:relative;width:min(940px,100%);max-height:92vh;overflow:auto;background:radial-gradient(120% 90% at 0% 0%,#2a0d14 0%,#12141d 55%,#0c0e15 100%);border:1px solid rgba(232,190,110,.28);border-radius:22px;box-shadow:0 30px 90px rgba(0,0,0,.6),0 0 0 1px rgba(200,16,46,.15),0 0 60px rgba(200,16,46,.18);padding:30px 28px 24px;color:#F3F4F8;transform:translateY(18px) scale(.97);transition:transform .35s cubic-bezier(.2,.9,.3,1.2)}' +
  '.pp-ov.show .pp{transform:none}' +
  '.pp-x{position:absolute;top:12px;right:12px;width:38px;height:38px;border-radius:50%;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06);color:#fff;font-size:20px;cursor:pointer;line-height:1}' +
  '.pp-x:hover{background:rgba(255,255,255,.14)}' +
  '.pp-badge{display:inline-block;background:#C8102E;color:#fff;font-weight:800;font-size:.76rem;letter-spacing:.06em;text-transform:uppercase;padding:.45em .9em;border-radius:99px;box-shadow:0 0 18px rgba(200,16,46,.55)}' +
  '.pp h2{margin:12px 0 6px;font-size:clamp(1.35rem,3vw,1.9rem);line-height:1.2;color:#fff}' +
  '.pp h2 b{color:#E8BE6E}' +
  '.pp-sub{margin:0 0 20px;color:#C9CCD6;font-size:.98rem}' +
  '.pp-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}' +
  '.pp-card{position:relative;display:flex;flex-direction:column;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1);border-radius:16px;overflow:hidden;cursor:pointer;transition:transform .2s,border-color .2s,box-shadow .2s}' +
  '.pp-card:hover{transform:translateY(-4px);border-color:rgba(232,190,110,.55);box-shadow:0 14px 34px rgba(0,0,0,.45)}' +
  '.pp-card.hot{border-color:rgba(232,190,110,.7);box-shadow:0 0 0 1px rgba(232,190,110,.35),0 0 30px rgba(232,190,110,.15)}' +
  '.pp-hot{position:absolute;top:10px;left:10px;z-index:2;background:linear-gradient(135deg,#F3D58C,#C99A3E);color:#1a1206;font-weight:800;font-size:.72rem;padding:.35em .75em;border-radius:99px}' +
  '.pp-off{position:absolute;top:10px;right:10px;z-index:2;background:#C8102E;color:#fff;font-weight:800;font-size:.75rem;padding:.35em .65em;border-radius:8px}' +
  '.pp-img{aspect-ratio:4/3;background:#0b0d14 center/cover no-repeat}' +
  '.pp-body{padding:14px 14px 16px;display:flex;flex-direction:column;gap:6px;flex:1}' +
  '.pp-name{font-weight:800;font-size:1.02rem;color:#fff;line-height:1.3}' +
  '.pp-desc{font-size:.84rem;color:#AEB2BF;line-height:1.4}' +
  '.pp-price{margin-top:auto;padding-top:6px;display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}' +
  '.pp-price b{font-size:1.25rem;color:#E8BE6E}' +
  '.pp-price s{color:#8A8FA0;font-size:.88rem}' +
  '.pp-btn{margin-top:10px;border:0;border-radius:12px;padding:.75em 1em;font-weight:800;font-size:.92rem;color:#fff;background:linear-gradient(180deg,#E3243F,#B50E28);box-shadow:0 8px 20px rgba(200,16,46,.35);cursor:pointer}' +
  '.pp-card.hot .pp-btn{background:linear-gradient(180deg,#F3D58C,#C99A3E);color:#1a1206;box-shadow:0 8px 20px rgba(232,190,110,.3)}' +
  '.pp-foot{margin-top:16px;text-align:center}' +
  '.pp-foot a{color:#9CA0AE;font-size:.86rem;text-decoration:underline;cursor:pointer}' +
  '@media(max-width:720px){.pp-ov{padding:14px}.pp{width:100%;max-width:360px;padding:18px 14px 12px;border-radius:18px}' +
  '.pp-x{top:8px;right:8px;width:30px;height:30px;font-size:17px}' +
  '.pp-badge{font-size:.66rem;padding:.35em .75em}.pp h2{font-size:1.1rem;margin:8px 34px 12px 0}.pp-sub{display:none}' +
  '.pp-grid{display:flex;flex-direction:column;gap:8px}' +
  '.pp-card{flex-direction:row;align-items:center;border-radius:12px}.pp-card:hover{transform:none}' +
  '.pp-img{width:84px;flex:0 0 84px;aspect-ratio:4/3}' +
  '.pp-body{padding:8px 10px;gap:2px;min-width:0}.pp-name{font-size:.88rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pp-desc{display:none}' +
  '.pp-price{padding-top:0;gap:6px}.pp-price b{font-size:.98rem}.pp-price s{font-size:.76rem}' +
  '.pp-btn{display:none}.pp-card:after{content:\"›\";color:#E8BE6E;font-size:1.5rem;padding:0 12px 0 2px}' +
  '.pp-hot{top:auto;bottom:4px;left:4px;font-size:.56rem;padding:.25em .5em}.pp-off{top:4px;right:auto;left:4px;font-size:.6rem;padding:.2em .4em;border-radius:5px}' +
  '.pp-foot{margin-top:10px}.pp-foot a{font-size:.78rem}}' +
  /* admin */
  '#tab-popup .pp-adm-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}' +
  '#tab-popup .pp-prev{margin-top:10px;display:flex;gap:10px;flex-wrap:wrap}' +
  '#tab-popup .pp-sw{display:flex;align-items:center;gap:10px;font-weight:700;margin-bottom:14px}' +
  '#tab-popup .pp-sw input{width:20px;height:20px;accent-color:#C8102E}' +
  '#tab-popup .pp-msg{margin-left:8px;font-size:.88rem;color:#7BD88F}' +
  '@media(max-width:800px){#tab-popup .pp-adm-grid{grid-template-columns:1fr}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  /* ---------- Popup ---------- */
  function hl(t) { return esc(t).replace(/\*([^*]+)\*/g, '<b>$1</b>'); }
  function build(c) {
    var list = (c.slugs || []).map(function (s) { return prods[s]; }).filter(Boolean).slice(0, 3);
    if (!list.length) return null;
    var cards = list.map(function (p) {
      var off = p.original_price && p.price && p.original_price > p.price ? Math.round(100 - p.price * 100 / p.original_price) : 0;
      var hot = c.hot && c.hot === p.slug;
      return '<div class="pp-card' + (hot ? ' hot' : '') + '" data-slug="' + esc(p.slug) + '">' +
        (hot ? '<span class="pp-hot">★ Bán chạy nhất</span>' : '') +
        (off ? '<span class="pp-off">-' + off + '%</span>' : '') +
        '<div class="pp-img" style="background-image:url(\'' + esc(cover(p)) + '\')"></div>' +
        '<div class="pp-body"><div class="pp-name">' + esc(p.name) + '</div>' +
        (p.subtitle ? '<div class="pp-desc">' + esc(p.subtitle) + '</div>' : '') +
        '<div class="pp-price"><b>' + money(p.price) + '</b>' + (off ? '<s>' + money(p.original_price) + '</s>' : '') + '</div>' +
        '<button class="pp-btn">' + esc(c.cta || 'Xem chi tiết') + '</button></div></div>';
    }).join('');
    var ov = document.createElement('div'); ov.className = 'pp-ov';
    ov.innerHTML = '<div class="pp" role="dialog" aria-modal="true"><button class="pp-x" aria-label="Đóng">×</button>' +
      (c.badge ? '<span class="pp-badge">' + esc(c.badge) + '</span>' : '') +
      '<h2>' + hl(c.title) + '</h2>' + (c.subtitle ? '<p class="pp-sub">' + esc(c.subtitle) + '</p>' : '') +
      '<div class="pp-grid">' + cards + '</div><div class="pp-foot"><a class="pp-later">Để sau, mình xem tiếp trang web</a></div></div>';
    return ov;
  }
  var openEl = null;
  function close() {
    if (!openEl) return; var el = openEl; openEl = null; el.classList.remove('show');
    setTimeout(function () { el.remove(); }, 300); document.removeEventListener('keydown', onKey);
  }
  function onKey(e) { if (e.key === 'Escape') close(); }
  function show(c, isPreview) {
    if (openEl) return;
    var ov = build(c || cfg); if (!ov) return;
    document.body.appendChild(ov); openEl = ov;
    requestAnimationFrame(function () { requestAnimationFrame(function () { ov.classList.add('show'); }); });
    ov.addEventListener('click', function (e) {
      var card = e.target.closest('.pp-card');
      if (card) { close(); if (!isPreview && typeof window.openProduct === 'function') window.openProduct(card.dataset.slug); return; }
      if (e.target === ov || e.target.closest('.pp-x') || e.target.closest('.pp-later')) close();
    });
    document.addEventListener('keydown', onKey);
    if (!isPreview) try { localStorage.setItem(LS, String(Date.now())); sessionStorage.setItem(LS, '1'); } catch (e) {}
  }
  window.TramPopup = { show: function (c) { show(c || cfg, true); } };

  function blocked() {
    var b = document.body.className;
    if (/in-(admin|learn|vocab|auth)/.test(b)) return true;
    if (/admin|learn|checkout|thanh-toan/.test(location.hash)) return true;
    if (document.querySelector('.pmodal[style*="flex"],.pmodal.show,.cart-ov.show')) return true;
    return false;
  }
  function loggedOrHasAccount() {
    try {
      var has = false;
      for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (/^sb-.*-auth-token$/.test(k) && localStorage.getItem(k)) has = true; }
      if (has) localStorage.setItem('tram_has_acc', '1');
      return has || localStorage.getItem('tram_has_acc') === '1';
    } catch (e) { return false; }
  }
  function seenRecently() {
    if (!cfg.every_hours) { try { return sessionStorage.getItem(LS) === '1'; } catch (e) { return false; } }
    try { var t = +localStorage.getItem(LS) || 0; return Date.now() - t < (cfg.every_hours || 24) * 3600e3; } catch (e) { return false; }
  }
  function arm() {
    if (!cfg.enabled || (cfg.guests_only !== false && loggedOrHasAccount()) || seenRecently() || /[?&]nopopup/.test(location.search)) return;
    var done = false;
    function fire() {
      if (done) return;
      if (blocked()) { setTimeout(fire, 4000); return; }
      done = true; cleanup(); show(cfg, false);
    }
    var t = setTimeout(fire, (cfg.delay == null ? 5 : cfg.delay) * 1000);
    function onScroll() {
      var h = document.documentElement; var p = (h.scrollTop) / Math.max(1, h.scrollHeight - h.clientHeight) * 100;
      if (cfg.scroll && p >= cfg.scroll) fire();
    }
    function onLeave(e) { if (cfg.exit_intent && e.clientY <= 0 && !e.relatedTarget) fire(); }
    function cleanup() { clearTimeout(t); window.removeEventListener('scroll', onScroll); document.removeEventListener('mouseout', onLeave); }
    window.addEventListener('scroll', onScroll, { passive: true });
    if (matchMedia('(pointer:fine)').matches) setTimeout(function () { document.addEventListener('mouseout', onLeave); }, 4000);
  }

  /* ---------- Admin: Cài đặt → Popup sản phẩm ---------- */
  var sb = null;
  function client() {
    if (!sb && window.supabase && URL_) sb = window.supabase.createClient(URL_, KEY);
    return sb;
  }
  function adminUI() {
    var nav = document.querySelector('.adm-nav'), body = document.querySelector('.adm-body');
    if (!nav || !body || document.getElementById('tab-popup')) return;
    var after = nav.querySelector('button[onclick*="admTab(\'settings\'"]');
    var btn = document.createElement('button');
    btn.setAttribute('data-title', 'Popup sản phẩm');
    btn.innerHTML = '<span class="ic"><svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="14" rx="2"/><path d="M7 9h10M7 13h6"/><path d="M9 21h6"/></svg></span><span>Popup sản phẩm</span>';
    if (after && after.nextSibling) nav.insertBefore(btn, after.nextSibling); else nav.appendChild(btn);

    var sec = document.createElement('section'); sec.className = 'adm-tab'; sec.id = 'tab-popup'; sec.hidden = true;
    sec.innerHTML = '<div class="panel"><h3>Popup giới thiệu sản phẩm <span class="mini">Hiện khi khách vào xem website</span></h3>' +
      '<p class="note-line" style="margin:-6px 0 16px">Chọn 3 sản phẩm, sửa chữ, bấm <b>Xem thử</b> để xem ngay, rồi bấm <b>Lưu</b> là website đổi theo. Viết chữ giữa hai dấu *như này* để tô vàng.</p>' +
      '<label class="pp-sw"><input type="checkbox" id="pp_enabled"> Bật popup trên website</label>' +
      '<div class="mform" style="max-width:820px">' +
      '<div class="mrow"><label>Nhãn nhỏ phía trên<input id="pp_badge" type="text"></label><label>Chữ trên nút<input id="pp_cta" type="text"></label></div>' +
      '<label>Tiêu đề<input id="pp_title" type="text"></label>' +
      '<label>Dòng mô tả<input id="pp_subtitle" type="text"></label>' +
      '<div class="pp-adm-grid"><label>Sản phẩm 1<select id="pp_s0"></select></label><label>Sản phẩm 2<select id="pp_s1"></select></label><label>Sản phẩm 3<select id="pp_s2"></select></label><label>Gắn nhãn "Bán chạy nhất"<select id="pp_hot"></select></label></div>' +
      '<div class="mrow"><label>Hiện sau (giây)<input id="pp_delay" type="number" min="0" max="120"></label><label>Hoặc khi cuộn tới (% trang)<input id="pp_scroll" type="number" min="0" max="100"></label></div>' +
      '<div class="mrow"><label>Mỗi khách thấy lại sau<select id="pp_every"><option value="0">Mỗi lần vào web</option><option value="6">6 giờ</option><option value="12">12 giờ</option><option value="24">1 ngày</option><option value="72">3 ngày</option><option value="168">7 ngày</option></select></label>' +
      '<label>Ai thấy popup<select id="pp_guest"><option value="1">Chỉ khách chưa đăng nhập / chưa có tài khoản</option><option value="0">Tất cả mọi người</option></select></label></div><div class="mrow"><label>Khi khách định rời trang (máy tính)<select id="pp_exit"><option value="1">Hiện popup</option><option value="0">Không</option></select></label></div>' +
      '<div class="pp-prev"><button class="btn btn-ghost" id="pp_preview" type="button">Xem thử</button><button class="btn btn-jade" id="pp_save" type="button">Lưu popup</button><span class="pp-msg" id="pp_msg"></span></div>' +
      '</div></div>';
    body.appendChild(sec);

    btn.addEventListener('click', function () {
      document.querySelectorAll('.adm-tab').forEach(function (t) { t.hidden = true; });
      nav.querySelectorAll('button').forEach(function (b) { b.classList.remove('on'); });
      btn.classList.add('on'); sec.hidden = false;
      var tt = document.getElementById('admTitle'); if (tt) tt.textContent = 'Popup sản phẩm';
      fill();
    });
    document.getElementById('pp_preview').onclick = function () { show(read(), true); };
    document.getElementById('pp_save').onclick = save;
  }
  function $(id) { return document.getElementById(id); }
  function opts(sel, val, blank) {
    var h = blank ? '<option value="">— Không —</option>' : '';
    allProds.forEach(function (p) { h += '<option value="' + esc(p.slug) + '">' + esc(p.name) + ' · ' + money(p.price) + '</option>'; });
    sel.innerHTML = h; sel.value = val || '';
  }
  function fill() {
    loadData().then(function () {
      $('pp_enabled').checked = !!cfg.enabled;
      ['badge', 'cta', 'title', 'subtitle'].forEach(function (k) { $('pp_' + k).value = cfg[k] || ''; });
      for (var i = 0; i < 3; i++) opts($('pp_s' + i), (cfg.slugs || [])[i], true);
      opts($('pp_hot'), cfg.hot, true);
      $('pp_delay').value = cfg.delay; $('pp_scroll').value = cfg.scroll;
      $('pp_every').value = String(cfg.every_hours || 0); $('pp_guest').value = cfg.guests_only === false ? '0' : '1'; $('pp_exit').value = cfg.exit_intent ? '1' : '0';
    });
  }
  function read() {
    return {
      enabled: $('pp_enabled').checked,
      badge: $('pp_badge').value.trim(), cta: $('pp_cta').value.trim(),
      title: $('pp_title').value.trim(), subtitle: $('pp_subtitle').value.trim(),
      slugs: [0, 1, 2].map(function (i) { return $('pp_s' + i).value; }).filter(Boolean),
      hot: $('pp_hot').value,
      delay: Math.max(0, +$('pp_delay').value || 0), scroll: Math.min(100, Math.max(0, +$('pp_scroll').value || 0)),
      every_hours: +$('pp_every').value || 0, guests_only: $('pp_guest').value === '1', exit_intent: $('pp_exit').value === '1'
    };
  }
  function save() {
    var v = read(), m = $('pp_msg');
    if (!v.slugs.length) { m.style.color = '#FF8A8A'; m.textContent = 'Chọn ít nhất 1 sản phẩm.'; return; }
    var c = client(); if (!c) { m.textContent = 'Chưa kết nối Supabase.'; return; }
    m.style.color = '#C9CCD6'; m.textContent = 'Đang lưu...';
    c.from('settings').upsert({ key: SKEY, value: v }).then(function (r) {
      if (r.error) { m.style.color = '#FF8A8A'; m.textContent = 'Lỗi: ' + r.error.message; return; }
      cfg = Object.assign({}, DEF, v); m.style.color = '#7BD88F'; m.textContent = '✓ Đã lưu. Website đã cập nhật.';
    });
  }

  function start() {
    loadData().then(arm);
    var mo = new MutationObserver(function () { if (document.querySelector('.adm-nav')) adminUI(); });
    adminUI(); mo.observe(document.body, { childList: true, subtree: true });
    setTimeout(function () { mo.disconnect(); adminUI(); }, 15000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
