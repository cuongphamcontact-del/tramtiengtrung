/* Khu học: khung Bài tập luôn hiện dưới thanh tiến độ.
   Buổi có bài tập → khung trắc nghiệm gốc. Buổi chưa có → gợi ý buổi gần nhất có bài tập. */
(function () {
  function run() {
    var q = document.getElementById('lessonQuiz'), v = document.getElementById('view-learn');
    if (!q || !v) return;
    var ph = document.getElementById('quizHint');
    if (!ph) { ph = document.createElement('div'); ph.id = 'quizHint'; ph.className = 'lesson-quiz'; q.parentNode.insertBefore(ph, q.nextSibling); }
    var hasQuiz = q.style.display !== 'none' && q.innerHTML.trim() !== '';
    var side = v.querySelector('.learn-side');
    if (hasQuiz || !side || !document.getElementById('learnProgText') || v.offsetParent === null) { ph.style.display = 'none'; return; }
    var all = [].slice.call(side.querySelectorAll('.lesson'));
    var items = all.filter(function (e) { return /Bài tập/.test(e.innerText); });
    var ci = all.indexOf(side.querySelector('.lesson.active'));
    var next = items.filter(function (e) { return all.indexOf(e) > ci; })[0] || items[0];
    if (!next) { ph.style.display = 'none'; return; }
    var name = ((next.innerText.match(/Buổi \d+[^\n]*/) || ['buổi có bài tập'])[0]).replace(/\s*Bài tập\s*$/, '');
    ph.style.display = '';
    ph.innerHTML = '<div class="quiz-intro"><div class="quiz-intro-h"><svg viewBox="0 0 24 24"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg> Bài tập trắc nghiệm</div>' +
      '<p>Buổi này chưa có bài tập. Bài tập gần nhất: <b style="color:#E8BE6E">' + name.replace(/</g, '&lt;') + '</b></p>' +
      '<button class="btn btn-jade" type="button" id="quizHintGo">Mở bài tập →</button></div>';
    document.getElementById('quizHintGo').onclick = function () { next.click(); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  }
  var t;
  function sched() { clearTimeout(t); t = setTimeout(run, 150); }
  // Link Bunny dạng /play/ → đổi sang /embed/ để nhúng đúng trình phát
  function fixBunny() {
    document.querySelectorAll('iframe[src*="mediadelivery.net/play/"]').forEach(function (f) {
      f.src = f.src.replace('/play/', '/embed/');
    });
  }
  function start() {
    new MutationObserver(fixBunny).observe(document.body, { childList: true, subtree: true });
    var v = document.getElementById('view-learn'); if (!v) return;
    new MutationObserver(function (ms) { for (var i = 0; i < ms.length; i++) if (ms[i].target.id !== 'quizHint' && !(ms[i].target.closest && ms[i].target.closest('#quizHint'))) { sched(); return; } })
      .observe(v, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class'] });
    sched();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
/* Link sản phẩm có ảnh xem trước khi chia sẻ: thanh địa chỉ hiện /sp/<slug>/ */
(function () {
  var S = ['hsk1','hsk2','combo','bo-thu','tai-lieu-5000-tu','hoc-5000-tu-online','tieng-trung-khu-cong-nghiep'];
  function sync() {
    try {
      var m = location.hash.match(/^#sp\/([\w-]+)/);
      if (m && S.indexOf(m[1]) >= 0) { var p = '/sp/' + m[1] + '/'; if (location.pathname !== p) history.replaceState(history.state, '', p + location.search + location.hash); }
      else if (location.pathname.indexOf('/sp/') === 0) history.replaceState(history.state, '', '/' + location.search + location.hash);
    } catch (e) {}
  }
  window.addEventListener('hashchange', sync); setTimeout(sync, 800);
})();
/* Ô "Nâng cấp lên Combo": tiết kiệm tính trên GIÁ GỐC của HSK1 + HSK2 */
(function () {
  function num(s) { return +String(s || '').replace(/[^\d]/g, '') || 0; }
  function fix() {
    try {
      var el = document.querySelector('.combo-up-in .cu-t small'); if (!el || typeof products === 'undefined') return;
      var g = function (s) { for (var i = 0; i < products.length; i++) if (products[i].slug === s) return products[i]; };
      var a = g('hsk1'), b = g('hsk2'), c = g('combo'); if (!a || !b || !c) return;
      var save = num(a.wasLabel || a.priceLabel) + num(b.wasLabel || b.priceLabel) - (c.price || 0);
      if (save <= 0) return;
      var t = 'Học trọn lộ trình 0 → HSK2 · tiết kiệm ' + save.toLocaleString('vi-VN') + 'đ so với giá gốc 2 khoá';
      if (el.textContent !== t) el.textContent = t;
    } catch (e) {}
  }
  new MutationObserver(fix).observe(document.documentElement, { childList: true, subtree: true });
})();
