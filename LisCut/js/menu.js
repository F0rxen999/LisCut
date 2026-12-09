/* LisCut – menu startowe. */
(function () {
  'use strict';
  var L = window.LC; if (!L || !L.E) return;
  var $ = L.$, set = L.set, N = window.LCCaps, h = $('#home');
  var WORD = { pl: 'kurwa', en: 'bullshit', de: 'scheiße' }[set.lang], SAY = { pl: 'Tak to wygląda', en: 'Looks like this', de: 'So sieht’s aus' }[set.lang].split(' ');
  var soon = '<div class="soon"><svg><use href="#sleep"/></svg><span>Wkrótce</span></div>';
  h.innerHTML = '<div class="menu"><div class="mark"><svg><use href="#fox"/></svg><b data-raw>LisCut</b></div>' +
    '<button class="tool t1" data-tab="cut"><span><b>Auto cenzura</b><small>Znajduje przekleństwa i wycisza środek słowa.</small></span><i data-raw aria-hidden="true">' + L.marked(WORD, L.C.autoMask(WORD, set.lang)) + '</i></button>' +
    '<button class="tool t2" data-tab="cap"><span><b>Napisy</b><small>Animowane napisy do krótkich i długich filmów.</small></span><canvas aria-hidden="true"></canvas></button>' +
    '<button class="tool t3" data-tab="wm"><span><b>Watermark</b><small>Twoje logo w rogach kadru, na całym filmie.</small></span><em aria-hidden="true"><svg><use href="#fox"/></svg><svg><use href="#fox"/></svg></em></button>' +
    '<button class="tool t4" data-tab="mus"><span><b>Copyright</b><small>Usuwa muzykę z tła i zostawia Twój głos.</small></span><i aria-hidden="true">' + L.mus.bars(30) + '</i></button>' +
    '<div class="soons">' + soon + soon + '</div>' +
    '<div class="langs" data-raw role="radiogroup" aria-label="Language">' + [['pl', 'Polski'], ['en', 'English'], ['de', 'Deutsch']].map(function (l) { return '<button role="radio" data-l="' + l[0] + '" aria-checked="' + (l[0] === set.lang) + '">' + l[1] + '</button>'; }).join('') + '<span id="ver"></span></div></div>';
  h.onclick = function (e) {
    var t = e.target.closest('[data-tab]'), l = e.target.closest('[data-l]');
    if (t) L.go(t.dataset.tab);
    if (l && l.dataset.l !== set.lang) L.setLang(l.dataset.l);
  };

  // żywy przykład napisu na kafelku: rusza po najechaniu
  var c = $('canvas', h), words = SAY.map(function (t, i) { return { text: t, start: 0.1 + i * 0.4, end: 0.46 + i * 0.4 }; }), cap = N.build(words, [0], { bridge: 0.1, hold: 0.8 })[0], R = null, t0 = null;
  var st = window.LCStyles.filter(function (s) { return s.id === 'Popularne:Pomarańczowy lis'; })[0] || window.LCStyles[0];
  function paint(t) { var g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); if (t < cap.end) R.draw(g, cap, t); }
  function size() { if (!c.clientWidth) return; var d = Math.min(2, window.devicePixelRatio || 1); c.width = c.clientWidth * d; c.height = c.clientHeight * d; R = new N.Renderer(c.width, c.height); R.setStyle(st, { y: 0.5, maxW: 0.96, lines: 2, scale: 2.5 }); paint(1.2); }
  function loop(now) { if (t0 === null || !R) return; paint((now - t0) / 1000 % (cap.end + 0.3)); requestAnimationFrame(loop); }
  N.loadFont(st.font).then(size, size);
  window.addEventListener('resize', function () { if (set.tab === 'home') size(); });
  new MutationObserver(function () { if (!h.hidden) size(); }).observe(h, { attributes: true, attributeFilter: ['hidden'] });
  var b = $('.t2', h), on = function () { if (t0 === null) { t0 = performance.now(); requestAnimationFrame(loop); } }, off = function () { t0 = null; if (R) paint(1.2); };
  b.addEventListener('mouseenter', on); b.addEventListener('mouseleave', off); b.addEventListener('focus', on); b.addEventListener('blur', off);
})();
