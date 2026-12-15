/* Đổi tên thương hiệu còn sót trong phần nội dung được tạo động (chính sách, thông báo, email...) sang TRẠM tiếng Trung */
(function () {
  var RULES = [
    [/ZIZI CHINESE/g, 'CONG TY TNHH TRUYEN THONG VA GIAO DUC TRAM DIGITAL'],
    [/ZiZi Chinese/g, 'TRẠM tiếng Trung'],
    [/ZiZi Tiếng Trung/g, 'TRẠM tiếng Trung'],
    [/[Bb]é sâu ZiZi/g, 'TRẠM'],
    [/\bZiZi\b/g, 'TRẠM'],
    [/\bZIZI10\b/g, 'TRAM10'],
    [/info\.zizichinese@gmail\.com/gi, 'info@tramtiengtrung.com'],
    [/(https?:\/\/)?(www\.)?zizichinese\.com/gi, function (m, a) { return (a || '') + 'tramtiengtrung.com'; }],
    [/[Tt]iếng [Tt]rung ZIZI|ZIZI CHINESE/gi, 'TRẠM tiếng Trung'],
    [/\bZizi\b/g, 'TRẠM'],
    [/\bZIZI([A-Z0-9]{4,8})\b/g, 'TRAM$1']
  ];
  function fix(str) { for (var i = 0; i < RULES.length; i++) str = str.replace(RULES[i][0], RULES[i][1]); return str; }
  var TEST = /zizi/i;
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { if (TEST.test(root.nodeValue)) { var nv = fix(root.nodeValue); if (nv !== root.nodeValue) root.nodeValue = nv; } return; }
    if (root.nodeType !== 1) return;
    var tag = root.tagName;
    if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'TEXTAREA') return;
    ['placeholder', 'title', 'alt', 'aria-label', 'href'].forEach(function (a) {
      var v = root.getAttribute && root.getAttribute(a);
      if (v && TEST.test(v)) { var nv2 = fix(v); if (nv2 !== v) root.setAttribute(a, nv2); }
    });
    for (var c = root.firstChild; c; c = c.nextSibling) walk(c);
  }
  function run() {
    walk(document.body);
    var nt = fix(document.title); if (nt !== document.title) document.title = nt;
    new MutationObserver(function (ms) {
      ms.forEach(function (m) {
        if (m.type === 'characterData') walk(m.target);
        else m.addedNodes.forEach(walk);
      });
      var nt = fix(document.title); if (nt !== document.title) document.title = nt;
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();
