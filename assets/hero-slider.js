/* Slider đầu trang + hiệu ứng hiện dần khi cuộn — TRẠM */
(function () {
  function initSlider() {
    var hs = document.getElementById('hs');
    if (!hs) return;
    var slides = [].slice.call(hs.querySelectorAll('.hs-slide'));
    var tabs = [].slice.call(hs.querySelectorAll('.hs-nav button'));
    var DUR = 6500, idx = 0, timer = null;
    hs.style.setProperty('--hs-dur', DUR + 'ms');
    function show(n) {
      idx = (n + slides.length) % slides.length;
      slides.forEach(function (s, i) { s.classList.toggle('on', i === idx); });
      tabs.forEach(function (t, i) {
        t.classList.remove('on'); void t.offsetWidth;
        if (i === idx) t.classList.add('on');
      });
      restart();
    }
    function restart() {
      clearTimeout(timer);
      if (!hs.classList.contains('paused')) timer = setTimeout(function () { show(idx + 1); }, DUR);
    }
    tabs.forEach(function (t, i) { t.addEventListener('click', function () { show(i); }); });
    hs.querySelector('.hs-arrow.prev').addEventListener('click', function () { show(idx - 1); });
    hs.querySelector('.hs-arrow.next').addEventListener('click', function () { show(idx + 1); });
    hs.addEventListener('mouseenter', function () { hs.classList.add('paused'); clearTimeout(timer); });
    hs.addEventListener('mouseleave', function () { hs.classList.remove('paused'); restart(); });
    var x0 = null;
    hs.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    hs.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1));
    });
    document.addEventListener('keydown', function (e) {
      var r = hs.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      if (e.key === 'ArrowRight') show(idx + 1);
      if (e.key === 'ArrowLeft') show(idx - 1);
    });
    show(0);
  }

  function initReveal() {
    if (!('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12 });
    function scan() {
      document.querySelectorAll('#view-home .sec-head, #view-home .card, #view-home .trust .cell').forEach(function (el, i) {
        if (el.dataset.rv) return;
        el.dataset.rv = 1;
        el.classList.add('rv');
        el.style.transitionDelay = ((i % 3) * 0.09) + 's';
        io.observe(el);
      });
    }
    scan();
    var main = document.getElementById('view-home');
    if (main) new MutationObserver(scan).observe(main, { childList: true, subtree: true });
  }

  function go() { initSlider(); initReveal(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
