/* LisCut – watermark: obraz z komputera lub projektu, gotowe miejsca, ustawianie myszką, wstawienie na oś czasu. */
(function () {
  'use strict';
  var L = window.LC; if (!L || !L.E) return;
  var $ = L.$, esc = L.esc, B = L.B, E = L.E, set = L.set;
  var M = set.wm = Object.assign({ items: [], margin: 2, range: 'part', track: 'auto', auto: false }, set.wm);
  // zapis z innej wersji albo uszkodzony: zostaw tylko to, co ma sens
  M.items = (Array.isArray(M.items) ? M.items : []).filter(function (i) { return i && typeof i.file === 'string'; }); M.items.forEach(function (i) { i.s = +i.s || 0.16; i.o = +i.o || 1; if (!/^[lcr]$/.test(i.a)) { i.a = null; i.x = isFinite(i.x) ? +i.x : 0.5; } if (!/^[tmb]$/.test(i.b)) { i.b = null; i.y = isFinite(i.y) ? +i.y : 0.5; } });
  if (!(M.margin >= 0 && M.margin <= 200)) M.margin = 2; if (typeof M.track !== 'number' && M.track !== 'new') M.track = 'auto';
  var IMG = {}, CAN = {}, sel = 0, bg = null, guides = null, where = {};
  // a: zaczepienie w poziomie (l, c, r), b: w pionie (t, m, b); bez zaczepienia liczy się x, y (środek, ułamek kadru)
  var SPOT = { tl: ['l', 't', 'Lewy górny róg'], tr: ['r', 't', 'Prawy górny róg'], bc: ['c', 'b', 'Środek na dole'] };

  function saveM() { set.wm = M; L.saveSet(); }
  function frameSize() { var i = L.info(); return i && i.width ? [i.width, i.height] : [1080, 1920]; }
  function spotOf(it) { for (var k in SPOT) if (it.a === SPOT[k][0] && it.b === SPOT[k][1]) return k; return ''; }

  /* ---------- Obrazy ---------- */
  /** Wczytuje obraz i obcina puste, przezroczyste brzegi, żeby odstęp liczył się od tego, co widać. */
  function load(f) {
    if (IMG[f]) return IMG[f];
    return (IMG[f] = new Promise(function (res, rej) {
      var im = new Image(), u; try { u = E.dataUrl(f); } catch (e) { return rej(e); }
      im.onerror = function () { rej(new Error('Nie udało się wczytać obrazu watermarka.')); };
      im.onload = function () {
        var w = im.naturalWidth || 512, h = im.naturalHeight || 512, c = document.createElement('canvas'), g = c.getContext('2d');
        c.width = w; c.height = h; g.drawImage(im, 0, 0, w, h);
        var d = g.getImageData(0, 0, w, h).data, x0 = w, y0 = h, x1 = -1, y1 = -1, x, y;
        for (y = 0; y < h; y++) for (x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 12) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        if (x1 < 0) return rej(new Error('Ten obraz jest całkiem przezroczysty.'));
        var o = document.createElement('canvas'); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1; o.getContext('2d').drawImage(c, -x0, -y0);
        CAN[f] = o; res(o);
      };
      im.src = u;
    }));
  }
  function loadAll() {
    return Promise.all(M.items.map(function (it) { return load(it.file).catch(function () { /* zniknie z listy */ }); })).then(function () {
      var bad = M.items.filter(function (it) { return !CAN[it.file]; }); M.items = M.items.filter(function (it) { return CAN[it.file]; });
      if (bad.length) { bad.forEach(function (b) { delete IMG[b.file]; }); saveM(); }
    });
  }
  /** Położenie w pikselach kadru. Wielkość liczona z pola obrazu, więc szerokie i kwadratowe logo wyglądają podobnie duże. */
  function rect(it, W, H) {
    var ar = CAN[it.file].width / CAN[it.file].height, m = M.margin, A = it.s * Math.min(W, H), w = A * Math.sqrt(ar), k = Math.min(1, (W - 2 * m) / w, (H - 2 * m) / (w / ar));
    w = Math.max(4, Math.round(w * k)); var h = Math.max(4, Math.round(w / ar));
    var x = it.a === 'l' ? m : it.a === 'r' ? W - m - w : it.a === 'c' ? Math.round((W - w) / 2) : Math.round(it.x * W - w / 2);
    var y = it.b === 't' ? m : it.b === 'b' ? H - m - h : it.b === 'm' ? Math.round((H - h) / 2) : Math.round(it.y * H - h / 2);
    return { x: Math.max(0, Math.min(W - w, x)), y: Math.max(0, Math.min(H - h, y)), w: w, h: h };
  }
  function drawSmooth(g, c, x, y, w, h) { // zmniejszanie etapami, bez ząbków
    if (!(w >= 1 && h >= 1)) return; // ukryty podgląd ma zero pikseli
    var s = c, n; while (s.width > w * 2 && s.height > h * 2) { n = document.createElement('canvas'); n.width = Math.ceil(s.width / 2); n.height = Math.ceil(s.height / 2); n.getContext('2d').drawImage(s, 0, 0, n.width, n.height); s = n; }
    g.imageSmoothingQuality = 'high'; g.drawImage(s, x, y, w, h);
  }

  /* ---------- Edytor ---------- */
  function open() {
    L.stop(); L.refresh().then(loadAll).then(function () { view(); grab(); });
  }
  L.openWm = function () { if (!L.busy()) open(); };
  function add(file, name) {
    var base = { file: file, name: name, s: 0.16, o: 1 };
    if (!M.items.length) { // pierwsze logo od razu trafia w dwa najczęstsze miejsca
      M.items = [Object.assign({}, base, { a: 'r', b: 't' }), Object.assign({}, base, { a: 'c', b: 'b' })]; sel = 0;
    } else if (M.items[sel]) { M.items[sel].file = file; M.items[sel].name = name; }
    saveM(); return loadAll().then(view);
  }
  function fromDisk() {
    var f = B.openFile(({ en: 'Choose a watermark image', de: 'Wasserzeichenbild wählen' })[set.lang] || 'Wybierz obraz watermarka', ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'svg']); if (!f) return;
    take(f);
  }
  function take(f) { var k; try { k = E.keepImage(f); } catch (e) { return L.oops(e); } load(k).then(function () { return add(k, f.replace(/^.*[\\/]/, '')); }, function (e) { delete IMG[k]; L.oops(e); }); }
  function fromProject() {
    B.call('projectImages').then(function (l) {
      l = l.filter(function (x) { return !/LisCut napisy[\\/]/.test(x.path) && E.exists(x.path); });
      $('#sheet .sh').innerHTML = '<header><h2>Obraz z projektu</h2><button class="ghost" id="wBack">Wróć</button></header>' + (l.length ? '<div class="wl">' + l.map(function (x, i) { return '<button data-i="' + i + '"><img alt="" src="' + esc(E.fileUrl(x.path)) + '"><span data-raw>' + esc(x.name) + '</span></button>'; }).join('') + '</div>' : '<p class="hint">W projekcie nie ma jeszcze obrazów. Zaimportuj logo do Premiere albo wybierz plik z komputera.</p>');
      $('#wBack').onclick = view;
      if ($('.wl')) $('.wl').onclick = function (e) { var b = e.target.closest('button'); if (b) take(l[+b.dataset.i].path); };
    }, L.oops);
  }
  function view() {
    var n = M.items.length; if (sel >= n) sel = Math.max(0, n - 1);
    if ($('#sheet').hidden || !$('#wm')) L.sheet('');
    $('#sheet').className = 'wide'; document.body.classList.add('wm'); L.tabs();
    var srcBtns = '<button class="ghost" id="wDisk">Z komputera</button><button class="ghost" id="wProj">Z projektu</button>';
    if (!n) {
      $('#sheet .sh').innerHTML = '<div id="wm"><div class="first"><h2>Wybierz swoje logo</h2><p>Najlepiej PNG z przezroczystym tłem. Trafi od razu w prawy górny róg i na środek na dole. Potem możesz dać w każde miejsce inny obraz.</p><div class="acts">' + srcBtns + '</div></div></div>';
    } else {
      var it = M.items[sel];
      $('#sheet .sh').innerHTML = '<div id="wm" class="ed">' +
        '<div class="wp"><div class="wf"><canvas></canvas></div></div><div class="ws">' +
        '<div class="spots" role="group" aria-label="Gotowe miejsca">' + Object.keys(SPOT).map(function (k) { return '<button data-s="' + k + '" aria-pressed="' + M.items.some(function (q) { return spotOf(q) === k; }) + '"><i class="p-' + k + '"></i><span>' + SPOT[k][2] + '</span></button>'; }).join('') + '<button data-s="free"><i class="p-fr"></i><span>Dodaj własne miejsce</span></button></div>' +
        '<p class="hint">Przeciągnij logo myszką. Róg ramki zmienia wielkość, strzałki przesuwają o 1 piksel.</p>' +
        '<div class="wq"><span>Obraz w każdym miejscu</span>' + M.items.map(function (q, i) { return '<div class="wi' + (i === sel ? ' on' : '') + '" data-i="' + i + '"><button class="wpk" aria-pressed="' + (i === sel) + '"><canvas></canvas><span><b>' + place1(q) + '</b><small data-raw>' + esc(q.name) + '</small></span></button>' + (i === sel ? srcBtns : '') + '<button class="icon" data-x aria-label="Usuń to logo" title="Usuń to logo"><svg><use href="#x"/></svg></button></div>'; }).join('') + '</div>' +
        '<div class="tr"><span>Wielkość</span><input type="range" id="wS" min="4" max="70" step="0.5"></div><div class="tr"><span>Widoczność</span><input type="range" id="wO" min="10" max="100"></div>' +
        '<button class="chk" id="wA"><span class="sw" role="switch" aria-checked="' + M.auto + '"></span><span>Dodawaj automatycznie<small>Razem z wyciszeniem przekleństw i z napisami.</small></span></button>' +
        '<details class="fold"' + (fold ? ' open' : '') + '><summary>Ścieżka, zakres i odstęp</summary><div class="tr"><span>Odstęp od krawędzi</span><span class="step"><button id="wM" aria-label="Mniej">−</button><b id="wMv"></b><button id="wP" aria-label="Więcej">+</button></span></div>' +
        '<div class="tr"><span>Gdzie go wstawić</span><div class="seg" id="wR" role="radiogroup"><button role="radio" data-r="part">Wybrany fragment</button><button role="radio" data-r="all">Cała sekwencja</button></div></div>' +
        '<div class="wt"><span>Ścieżka watermarka</span><div class="lanes" id="wT" role="radiogroup" aria-label="Ścieżka watermarka"></div></div></details></div>' +
        '<div class="wz"><button class="ghost" id="wOff" hidden>Zdejmij z osi czasu</button><button class="primary" id="wGo"></button></div></div>';
      bind(it);
    }
    $('#wDisk').onclick = fromDisk; $('#wProj').onclick = fromProject;
  }
  var fold = false;
  function bind(it) {
    $('.fold').ontoggle = function () { fold = this.open; };
    $('#wS').value = it.s * 100; $('#wO').value = it.o * 100;
    $('#wS').oninput = function () { M.items[sel].s = this.value / 100; upd(); }; $('#wO').oninput = function () { M.items[sel].o = this.value / 100; upd(); };
    var mv = function () { $('#wMv').textContent = M.margin + ' px'; }; mv();
    $('#wM').onclick = function () { M.margin = Math.max(0, M.margin - 1); mv(); upd(); }; $('#wP').onclick = function () { M.margin = Math.min(200, M.margin + 1); mv(); upd(); };
    var rr = function () { $('#wR').querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-checked', String(b.dataset.r === M.range)); }); }; rr();
    $('#wR').onclick = function (e) { var b = e.target.closest('button'); if (b) { M.range = b.dataset.r; rr(); upd(); tracks(); } };
    $('#wT').onclick = function (e) { var b = e.target.closest('.lane'); if (!b) return; M.track = /^\d+$/.test(b.dataset.t) ? +b.dataset.t : b.dataset.t; upd(); tracks(); b = $('#wT [data-t="' + M.track + '"]'); if (b) b.focus(); };
    tracks(); readTracks();
    $('#wA').onclick = function () { M.auto = !M.auto; $('.sw', this).setAttribute('aria-checked', String(M.auto)); saveM(); };
    $('.wq').onclick = function (e) {
      var r = e.target.closest('.wi'), i; if (!r) return; i = +r.dataset.i;
      if (e.target.closest('[data-x]')) { M.items.splice(i, 1); if (i < sel) sel--; saveM(); return view(); }
      if (e.target.closest('.wpk') && i !== sel) { sel = i; view(); var p = document.querySelector('.wi.on .wpk'); if (p) p.focus(); }
    };
    $('.spots').onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return; var k = b.dataset.s, cur = M.items[sel], i;
      if (k === 'free') { M.items.push(Object.assign({}, cur, { a: null, b: null, x: 0.5, y: 0.4 })); sel = M.items.length - 1; }
      else { i = M.items.findIndex(function (q) { return spotOf(q) === k; }); if (i >= 0) sel = i; else { M.items.push(Object.assign({}, cur, { a: SPOT[k][0], b: SPOT[k][1] })); sel = M.items.length - 1; } }
      saveM(); view();
    };
    document.querySelectorAll('.wi').forEach(function (r) { var th = $('canvas', r), c = CAN[M.items[+r.dataset.i].file], k = Math.min(46 / c.width, 30 / c.height), d = window.devicePixelRatio || 1; th.width = Math.max(1, c.width * k * d); th.height = Math.max(1, c.height * k * d); th.style.width = c.width * k + 'px'; drawSmooth(th.getContext('2d'), c, 0, 0, th.width, th.height); });
    $('#wGo').onclick = function () { place(false).then(function (t) { L.note(t.slice(0, 1) === '!' ? t.slice(1) : t, { err: t[0] === '!' }); if (t[0] === '!' && $('.fold')) $('.fold').open = true; if ($('#wm')) state(); }); };
    $('#wOff').onclick = function () { var w = current(); B.call('removeClips', w.nodes).then(function () { keep(null); L.note('Watermark zdjęty z osi czasu.'); state(); readTracks(); }, L.oops); };
    stage(); state();
  }
  /* ---------- Wybór ścieżki ---------- */
  var VT = null;
  function readTracks() { var id = L.info() && L.info().id; if (!id) return; B.call('lanes', { skip: L.wmNodes() }).then(function (l) { VT = { id: id, v: l.video }; tracks(); }, function () { /* zostaje wybór automatyczny */ }); }
  function tracks() {
    var el = $('#wT'), i = L.info(); if (!el || !i) return;
    var v = VT && VT.id === i.id ? VT.v : [], r = range(), X = window.LCLanes, at = el.scrollTop, set1 = typeof M.track === 'number' && v.length && M.track >= v.length ? 'auto' : M.track;
    var word = function (k, t, s) { return '<button type="button" class="lane word" data-t="' + k + '" role="radio" aria-checked="' + (set1 === k) + '"><span>' + t + '</span><small>' + s + '</small></button>'; };
    el.innerHTML = word('auto', 'Automatycznie', 'pierwsza wolna nad filmem') + word('new', 'Nowa ścieżka', 'na samej górze') +
      v.slice().reverse().map(function (t) {
        var busy = X.busy(t, r), above = v.slice(t.index + 1).some(function (q) { return X.busy(q, r); }), note = t.locked ? 'zablokowana' : busy ? 'zajęta' : above ? 'zasłonią ją klipy wyżej' : 'wolna';
        return X.row(t, { letter: 'V', total: i.io.full, range: r, on: set1 === t.index, off: (busy || t.locked) && set1 !== t.index, role: 'radio', note: note });
      }).join('');
    el.scrollTop = at;
  }
  function upd() { saveM(); draw(); state(); }
  function state() { if (!$('#wGo')) return; var w = current(), same = w && w.sig === sig(); $('#wOff').hidden = !w; $('#wGo').textContent = !w ? 'Dodaj na oś czasu' : same ? 'Watermark dodany' : 'Zaktualizuj watermark'; $('#wGo').disabled = !!same; }

  /* ---------- Podgląd i mysz ---------- */
  var V = null;
  function stage() {
    var f = $('.wf'), p = $('.wp'), d = frameSize(), k = Math.min(p.clientWidth / d[0], p.clientHeight / d[1]); if (!(k > 0)) return;
    f.style.width = d[0] * k + 'px'; f.style.height = d[1] * k + 'px'; V = { W: d[0], H: d[1], k: k };
    f.querySelectorAll('.wb').forEach(function (x) { x.remove(); });
    M.items.forEach(function (it, i) { var b = document.createElement('div'); b.className = 'wb'; b.dataset.i = i; b.tabIndex = 0; b.setAttribute('role', 'button'); b.setAttribute('aria-label', 'Watermark'); b.innerHTML = '<i></i>'; f.appendChild(b); });
    draw();
  }
  function draw() {
    var f = $('.wf'); if (!f || !V) return;
    var c = $('canvas', f), dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.round(V.W * V.k * dpr), h = Math.round(V.H * V.k * dpr), g, K = V.k * dpr;
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    g = c.getContext('2d');
    var a = g.createLinearGradient(0, 0, 0, h); a.addColorStop(0, '#6d8ea0'); a.addColorStop(0.55, '#a9a08f'); a.addColorStop(0.56, '#4d5a4a'); a.addColorStop(1, '#2b332c'); g.fillStyle = a; g.fillRect(0, 0, w, h);
    if (bg) { var s = Math.max(w / bg.width, h / bg.height); g.drawImage(bg, (w - bg.width * s) / 2, (h - bg.height * s) / 2, bg.width * s, bg.height * s); }
    M.items.forEach(function (it, i) {
      var r = rect(it, V.W, V.H), b = f.querySelector('.wb[data-i="' + i + '"]'); g.globalAlpha = it.o; drawSmooth(g, CAN[it.file], r.x * K, r.y * K, r.w * K, r.h * K); g.globalAlpha = 1;
      if (b) { b.style.left = r.x * V.k + 'px'; b.style.top = r.y * V.k + 'px'; b.style.width = r.w * V.k + 'px'; b.style.height = r.h * V.k + 'px'; b.classList.toggle('on', i === sel); b.classList.toggle('hl-l', it.a === 'r'); b.classList.toggle('hl-t', it.b === 'b'); }
    });
    if (guides) { g.fillStyle = '#9adcf5'; if (guides.x != null) g.fillRect(guides.x * K - 1, 0, 2, h); if (guides.y != null) g.fillRect(0, guides.y * K - 1, w, 2); }
  }
  /** Ustawia logo w punkcie i przyciąga do krawędzi i środka. */
  function drop(it, cx, cy, w, h, snap) {
    var m = M.margin, near = snap ? 9 / V.k : 0, x = cx - w / 2, y = cy - h / 2, hit = function (v, t) { return near && Math.abs(v - t) < near; };
    it.a = hit(x, m) || x < m && snap ? 'l' : hit(x + w, V.W - m) || x + w > V.W - m && snap ? 'r' : hit(cx, V.W / 2) ? 'c' : null;
    it.b = hit(y, m) || y < m && snap ? 't' : hit(y + h, V.H - m) || y + h > V.H - m && snap ? 'b' : hit(cy, V.H / 2) ? 'm' : null;
    it.x = Math.max(w / 2, Math.min(V.W - w / 2, cx)) / V.W; it.y = Math.max(h / 2, Math.min(V.H - h / 2, cy)) / V.H;
    guides = { x: it.a === 'l' ? m : it.a === 'r' ? V.W - m : it.a === 'c' ? V.W / 2 : null, y: it.b === 't' ? m : it.b === 'b' ? V.H - m : it.b === 'm' ? V.H / 2 : null };
  }
  function place1(it) { var k = spotOf(it); return k ? SPOT[k][2] : 'Własne miejsce'; }
  function spots() { document.querySelectorAll('.wi').forEach(function (r) { var q = M.items[+r.dataset.i], b = $('b', r); if (q && b.textContent !== place1(q)) b.textContent = place1(q); }); document.querySelectorAll('.spots [data-s]').forEach(function (b) { if (b.dataset.s !== 'free') b.setAttribute('aria-pressed', String(M.items.some(function (q) { return spotOf(q) === b.dataset.s; }))); }); }
  $('#sheet').addEventListener('mousedown', function (e) {
    var b = e.target.closest('.wb'); if (!b) return; e.preventDefault(); b.focus();
    var i = +b.dataset.i, it = M.items[i], r = rect(it, V.W, V.H), x0 = e.clientX, y0 = e.clientY, size = e.target.tagName === 'I', s0 = it.s, moved = false;
    if (i !== sel) { sel = i; view(); b = document.querySelector('.wb[data-i="' + i + '"]'); b.focus(); }
    var cx = r.x + r.w / 2, cy = r.y + r.h / 2, diag = Math.hypot(r.w, r.h);
    var mv = function (ev) {
      var dx = (ev.clientX - x0) / V.k, dy = (ev.clientY - y0) / V.k; moved = moved || Math.abs(ev.clientX - x0) + Math.abs(ev.clientY - y0) > 2; if (!moved) return;
      if (size) { // uchwyt leży w rogu zwróconym do środka kadru
        var sx = it.a === 'r' ? -1 : 1, sy = it.b === 'b' ? -1 : 1, g = (dx * sx * r.w + dy * sy * r.h) / diag * (it.a === 'c' || !it.a ? 2 : 1); it.s = Math.max(0.03, Math.min(0.9, s0 * (1 + g / diag))); $('#wS').value = it.s * 100;
      } else drop(it, cx + dx, cy + dy, r.w, r.h, !ev.altKey);
      draw(); spots();
    }, up = function () { document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up); guides = null; if (moved) upd(); };
    document.addEventListener('mousemove', mv); document.addEventListener('mouseup', up);
  });
  $('#sheet').addEventListener('keydown', function (e) {
    var b = e.target.closest('.wb'); if (!b) return; var it = M.items[+b.dataset.i], r = rect(it, V.W, V.H), d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], n = e.shiftKey ? 10 : 1;
    if (d) { e.preventDefault(); var X = r.x + d[0] * n, Y = r.y + d[1] * n; if (d[0]) { it.a = null; it.x = (X + r.w / 2) / V.W; if (it.y === undefined) it.y = (r.y + r.h / 2) / V.H; } if (d[1]) { it.b = null; it.y = (Y + r.h / 2) / V.H; if (it.x === undefined) it.x = (r.x + r.w / 2) / V.W; } upd(); spots(); }
    if (e.key === 'Delete') { M.items.splice(+b.dataset.i, 1); if (+b.dataset.i < sel) sel--; saveM(); view(); }
  });
  window.addEventListener('resize', function () { if ($('.wf') && !$('#sheet').hidden && M.items.length) stage(); });
  function grab() {
    var out = E.TMP + (E.WIN ? '\\' : '/') + 'wm' + Date.now();
    B.call('frame', { out: out, hide: L.wmNodes() }).then(function (f) { if (!f) return; var im = new Image(); im.onload = function () { bg = im; draw(); B.removeFile(f); }; im.src = E.fileUrl(f); }).catch(function () { /* zostaje zwykłe tło */ });
  }

  /* ---------- Oś czasu ---------- */
  function current() { var i = L.info(); if (!i) return null; if (where[i.id] === undefined) where[i.id] = E.store.session(i.id + ':wm'); var w = where[i.id]; return w && w.nodes && w.nodes.length ? w : null; }
  function keep(w) { var i = L.info(); where[i.id] = w; E.store.saveSession(i.id + ':wm', w || {}); }
  L.wmNodes = function () { var w = current(); return w ? w.nodes : []; };
  function range() {
    var i = L.info(), t = set.tab === 'cap' ? L.K && L.K() : L.S();
    if (M.range === 'all') return { start: 0, end: i.io.full };
    if (t && t.id === i.id && $('#source').hidden || t && t.id === i.id && set.tab === 'cut') return { start: t.base, end: t.end };
    return L.span() || { start: 0, end: i.io.full };
  }
  function sig() { var r = range(), d = frameSize(); return JSON.stringify([M.items.map(function (i) { return [i.file, i.s, i.o, i.a, i.b, i.a ? 0 : i.x, i.b ? 0 : i.y]; }), M.margin, M.track, Math.round(r.start * 100), Math.round(r.end * 100), d]); }
  /** Składa wszystkie loga w jeden przezroczysty obraz wielkości kadru i kładzie go nad filmem. */
  var placing = null;
  function place(quiet) { return placing || (placing = placeNow(quiet).then(function (t) { placing = null; if ($('#wT')) readTracks(); return t; })); } // dwuklik nie wstawi dwóch
  async function placeNow(quiet) {
    try {
      await L.refresh(); var i = L.info(); if (!i) return '!Otwórz sekwencję na osi czasu i spróbuj ponownie.';
      await loadAll(); if (!M.items.length) return quiet ? '' : '!Najpierw wybierz obraz.';
      var w = current(), ok = w && await B.call('haveClips', w.nodes);
      if (ok && w.sig === sig()) return quiet ? '' : 'Watermark jest już na osi czasu.';
      var d = frameSize(), c = document.createElement('canvas'), r = range(); c.width = d[0]; c.height = d[1];
      var g = c.getContext('2d'); M.items.forEach(function (it) { var q = rect(it, d[0], d[1]); g.globalAlpha = it.o; drawSmooth(g, CAN[it.file], q.x, q.y, q.w, q.h); });
      var f = E.capFile(i.project, i.name, 'png', 'watermark'); E.writeBase64(f, c.toDataURL('image/png').split(',')[1]);
      var s = sig(), p = await B.call('placeStill', { file: f, start: r.start, end: r.end, old: w ? w.nodes : [], track: M.track });
      keep({ nodes: p.nodes, file: f, sig: s });
      return 'Watermark jest na ścieżce V' + p.track + '.';
    } catch (e) { return '!' + ({ IMPORT: 'Premiere nie zaimportowało obrazu watermarka.', BUSY: 'Na wybranej ścieżce już coś leży w tym fragmencie. Wybierz inną ścieżkę dla watermarka.', LOCKED: 'Wybrana ścieżka jest zablokowana. Odblokuj ją albo wybierz inną dla watermarka.', TRACK: 'Premiere nie dodało nowej ścieżki wideo. Dodaj pustą ścieżkę na górze i spróbuj ponownie.', PLACE: 'Premiere nie wstawiło watermarka. Obraz czeka w projekcie, w koszu LisCut.' }[e.code] || e.message); }
  }
  L.wmPlace = place; L.wm = M;
  L.wmAuto = async function () { if (!M.auto || !M.items.length) return ''; var t = await place(true); return t[0] === '!' ? t.slice(1) : t; };
})();
