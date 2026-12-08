/* LisCut – zakładka Napisy: wybór rodzaju filmu, poprawianie tekstu, style, render i wstawienie na oś czasu. */
(function () {
  'use strict';
  var L = window.LC; if (!L || !L.E) return;
  var $ = L.$, esc = L.esc, N = window.LCCaps, C = L.C, B = L.B, E = L.E, set = L.set, STY = window.LCStyles;
  var K = null, caps = [], R = null, pane = 'text', picked = false, P = null, T = 0, bg = null, zoom = false, cat = '', query = '', focusRow = -1, over = null;
  L.K = function () { return K; };

  var KIND = {
    short: { name: 'Krótki film', words: 3, chars: 18, gap: 0.6, dur: 2.2, bridge: 0.6, hold: 0.25, place: { y: 0.68, scale: 1, maxW: 0.88, lines: 2 }, punct: false, style: 'Popularne:Żółty strzał' },
    long: { name: 'Długi film', words: 14, chars: 76, gap: 0.9, dur: 6, bridge: 0.35, hold: 0.7, place: { y: 0.87, scale: 0.94, maxW: 0.76, lines: 2 }, punct: true, style: 'Filmowe:Klasyczne filmowe' }
  };
  var copy = function (o) { return JSON.parse(JSON.stringify(o)); };
  function styleById(id) { return STY.concat(set.myStyles).filter(function (s) { return s.id === id; })[0]; }

  /* ---------- Dane ---------- */
  L.create = function (d, pcm) {
    var k = KIND[set.kind || 'short'], st = styleById(set.capStyle[set.kind]) || styleById(k.style);
    K = {
      id: L.info().id, kind: set.kind || 'short', raw: d.words, words: d.words.map(function (w) { return { text: w.text, start: w.start, end: w.end }; }),
      base: d.base, end: d.end, tracks: d.tracks, only: d.only, layout: d.layout, speech: d.speech || 'pl', pcm: pcm, style: copy(N.full(st)), place: copy(k.place), punct: k.punct, censor: set.capCensor || 'mid', perWords: k.words, perChars: k.chars, clip: K && K.id === L.info().id ? K.clip : null, sig: ''
    };
    rechunk(); T = caps.length ? caps[0].words[0].end - 0.01 : 0; pane = 'text';
    E.store.saveAudio(K.id + ':cap', pcm); save(); grab();
  };
  function rechunk() { var k = KIND[K.kind]; K.breaks = N.chunk(K.words, { words: K.perWords, chars: K.perChars, gap: k.gap, dur: k.dur, lang: K.speech }); build(); }
  function build(a, b) { var k = KIND[K.kind]; caps = N.build(K.words, K.breaks, k); findSwears(a, b); }
  /* Cenzura tekstu. Niezależna od tego, które głoski wycina zakładka Cenzura. */
  var CENS = {
    mid: [1, function (c, i, n) { return i === 0 || (i === n - 1 && n > 2) ? c : '*'; }],
    first: [1, function (c, i) { return i === 0 ? c : '*'; }],
    all: [1, function () { return '*'; }],
    sym: [1, function (c, i, n) { return i === 0 || (i === n - 1 && n > 2) ? c : '#@!$%&'[(i - 1) % 6]; }]
  };
  function sample(k) { var w = Array.from({ en: 'bitch', de: 'arsch' }[K.speech] || 'kurwa'); return w.map(function (c, i) { return CENS[k][1](c, i, w.length); }).join(''); }
  var hits = new Map();
  function findSwears(a, b) {
    if (a === undefined) { hits = new Map(); a = 0; b = K.words.length; } else { a = Math.max(0, a - 8); b = Math.min(K.words.length, b + 8); }
    var part = K.words.slice(a, b); C.scan(part, set.custom, { mild: set.mild, lang: K.speech }).forEach(function (h, i) { if (h) hits.set(part[i], 1); else hits.delete(part[i]); });
  }
  /** Czy słowo ma być zasłonięte: ręczny wybór jest ważniejszy od automatu. */
  function hidden(w) { return K.censor !== 'off' && (w.cz !== undefined ? w.cz : hits.has(w)); }
  function veil(w) {
    if (!hidden(w)) return w.text;
    var sp = C.split(w.text), ch = Array.from(sp.core);
    return sp.pre + ch.map(function (c, i) { return CENS[K.censor][1](c, i, ch.length); }).join('') + sp.post;
  }
  /** Tekst słowa na ekranie: z cenzurą i, jeśli tak ustawiono, bez interpunkcji. */
  function shown(w) {
    var t = veil(w); if (K.punct) return t;
    var sp = C.split(w.text), core = hidden(w) ? t.slice(sp.pre.length, t.length - sp.post.length) : sp.core;
    return core + sp.post.replace(/[.,;:…–—"”]/g, '');
  }
  var saveT, due = null;
  function flush() { clearTimeout(saveT); var k = due; due = null; if (!k) return; var o = Object.assign({ v: 2 }, k); delete o.pcm; try { E.store.saveSession(k.id + ':cap', o); } catch (e) { L.oops(e); } }
  function save() { if (due && due !== K) flush(); due = K; clearTimeout(saveT); saveT = setTimeout(flush, 400); }
  window.addEventListener('beforeunload', flush);
  L.onSequence = function (i) {
    if (K && K.id === i.id) return;
    L.stop(); K = null; R = null; bg = null; picked = false;
    var d = E.store.session(i.id + ':cap');
    if (d && d.v === 2 && d.style && d.place && Array.isArray(d.breaks) && KIND[d.kind] && L.whole(d)) { K = d; if (!CENS[K.censor] && K.censor !== 'off') K.censor = K.censor === false ? 'off' : 'mid'; K.pcm = null; var mine = K; E.store.audio(i.id + ':cap').then(function (p) { if (K !== mine || !p) return; K.pcm = p; if (!L.busy() && set.tab === 'cap' && $('#pv')) foot(); }); build(); T = caps.length ? caps[0].words[0].end - 0.01 : 0; grab(); }
    if (set.tab === 'cap') L.draw();
  };
  function sig() { return JSON.stringify([K.words, K.breaks, K.style, K.place, K.punct, K.censor, set.mild, set.custom]); }

  /* ---------- Ekrany ---------- */
  L.onSource = function () { if (set.tab === 'cap') kindRow(); };
  function kindRow() { document.querySelectorAll('#kind button').forEach(function (b) { b.setAttribute('aria-checked', String(b.dataset.kind === set.kind)); }); }
  $('#kind').onclick = function (e) { var b = e.target.closest('button'); if (b) { set.kind = b.dataset.kind; L.saveSet(); kindRow(); } };

  L.draw = function () {
    if (set.tab !== 'cap' || L.busy()) return;
    var m = $('#caps'); tiles.length = 0;
    $('#foot').hidden = $('#insp').hidden = true;
    $('#kind').hidden = false; $('#source').hidden = !!K || !picked; $('#cfoot').hidden = !K;
    if (!K) {
      R = null;
      if (!picked) {
        m.innerHTML = '<div class="start"><h2>Jaki film robisz?</h2><div class="kinds">' +
          '<button data-k="short"><span class="scr v"><i></i></span><b>Krótki film</b><small>Shorts, Reels, TikTok. Po kilka dużych słów naraz.</small></button>' +
          '<button data-k="long"><span class="scr h"><i></i></span><b>Długi film</b><small>Zwykły odcinek. Spokojne napisy na dole, do dwóch linijek.</small></button></div></div>';
        m.querySelectorAll('[data-k]').forEach(function (b) { b.onclick = function () { set.kind = b.dataset.k; L.saveSet(); picked = true; L.draw(); L.drawSource(); L.refresh(); }; });
      } else {
        m.innerHTML = '<div class="empty"><h2>' + (set.kind === 'long' ? 'Napisy do długiego filmu' : 'Napisy do krótkiego filmu') + '</h2><p>Wybierz fragment osi czasu i kliknij Zrób napisy. Zanim cokolwiek trafi do Premiere, poprawisz tekst i wybierzesz wygląd.</p><button class="link" id="kBack">Zmień rodzaj filmu</button></div>';
        $('#kBack').onclick = function () { picked = false; L.draw(); };
      }
      return;
    }
    m.innerHTML = '<div class="cap"><div class="pv"><canvas id="pv"></canvas><div class="pvb"><button class="ghost small" id="pZoom"></button><button class="ghost small" id="pBg" title="Użyj klatki spod głowicy w Premiere jako tła podglądu">Klatka z Premiere</button><button class="ghost small" id="pNew">Nowe napisy</button></div></div>' +
      '<div class="side"><div class="seg" id="panes" role="tablist"><button role="tab" data-p="text">Tekst</button><button role="tab" data-p="style">Styl</button><button role="tab" data-p="tune">Dopasuj</button></div><div id="pane"></div></div></div>';
    $('#panes').onclick = function (e) { var b = e.target.closest('button'); if (b) { pane = b.dataset.p; drawPane(); } };
    $('#pZoom').onclick = function () { zoom = !zoom; preview(); };
    $('#pBg').onclick = function () { grab(true); };
    $('#pNew').onclick = function () { L.note('Zacząć od nowa? Poprawki tekstu w tych napisach przepadną. Napisy na osi czasu zostaną.', { acts: [['Zacznij od nowa', function () { L.stop(); flush(); E.store.saveSession(K.id + ':cap', {}); K = null; picked = false; L.draw(); L.drawSource(); }]] }); };
    dragY($('#pv'));
    build(); restyle().then(function () { drawPane(); foot(); });
  };
  var footT;
  function footSoon() { if (K.clip && !$('#cAdd').disabled) { clearTimeout(footT); footT = setTimeout(function () { if (K && !L.busy()) foot(); }, 500); } else foot(); }
  function foot() { var d = !K.clip || sig() !== K.sig; $('#cAdd').textContent = !K.clip ? 'Dodaj na oś czasu' : d ? 'Zaktualizuj napisy' : 'Napisy dodane'; $('#cAdd').disabled = !d; $('#cPlay').disabled = !K.pcm; }
  function changed() { save(); footSoon(); preview(); }

  /* ---------- Podgląd ---------- */
  function restyle() { // nowy styl lub układ
    if (!K) return Promise.resolve();
    var k = K, mine = set.myFonts.filter(function (f) { return f.n === K.style.font; })[0];
    return (mine ? N.loadFile(mine.n, E.fileUrl(mine.f)) : N.loadFont(K.style.font)).catch(function () { }).then(function () { if (K === k) { setR(); preview(); } });
  }
  function setR() {
    if (!R) R = new N.Renderer(10, 10);
    R.setStyle(K.style, Object.assign({ text: shown }, K.place));
  }
  function dims() { var i = L.info(), v = K.kind === 'short'; return i && i.id === K.id && i.width ? [i.width, i.height] : v ? [1080, 1920] : [1920, 1080]; }
  function scenery(g, W, H) {
    var a = g.createLinearGradient(0, 0, 0, H); a.addColorStop(0, '#6d8ea0'); a.addColorStop(0.55, '#a9a08f'); a.addColorStop(0.56, '#4d5a4a'); a.addColorStop(1, '#2b332c'); g.fillStyle = a; g.fillRect(0, 0, W, H);
    // klatka z Premiere bywa przezroczysta (puste miejsce na osi), więc zawsze kładziemy ją na nowym tle
    if (bg) { var s = Math.max(W / bg.width, H / bg.height); g.drawImage(bg, (W - bg.width * s) / 2, (H - bg.height * s) / 2, bg.width * s, bg.height * s); }
  }
  function preview(t) {
    var c = $('#pv'); if (!c || !K || !R) return;
    if (t !== undefined) T = t;
    var d = dims(), box = c.parentNode, cw = box.clientWidth, ch = box.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1), ar = d[0] / d[1], w, h;
    if (zoom) { w = cw; h = ch; } else { w = Math.min(cw, ch * ar); h = w / ar; }
    box.classList.toggle('wide', !zoom && ar > 1);
    var FW = Math.round((zoom ? cw : w) * dpr), FH = Math.round(FW / ar), oy = zoom ? Math.max(0, Math.min(FH - h * dpr, FH * K.place.y - h * dpr / 2)) : 0;
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); c.style.width = w + 'px'; c.style.height = h + 'px'; }
    R.resize(FW, FH);
    var g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.save(); g.translate(0, -oy);
    scenery(g, FW, FH);
    var cap = N.at(caps, T); if (cap) R.draw(g, cap, T);
    if (over) { // przeciąganie: strefa zasłaniana przez przyciski aplikacji
      g.fillStyle = 'rgba(134,207,224,.9)'; g.fillRect(0, FH * K.place.y, FW, 1.5 * dpr);
      if (K.kind === 'short') { g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, FH * 0.82, FW, FH * 0.18); g.fillRect(FW * 0.87, FH * 0.45, FW * 0.13, FH * 0.37); }
    }
    g.restore();
    $('#pZoom').textContent = zoom ? 'Cały kadr' : 'Powiększ';
    $('#cClock').textContent = L.tc(K.base + T);
    var row = cap ? cap.i : -1;
    if (row !== nowRow) { var a = document.querySelector('.cr.now'); if (a) a.classList.remove('now'); var b = P ? rowAt(row) : document.querySelector('.cr[data-c="' + row + '"]'); if (b) { b.classList.add('now'); if (P) b.scrollIntoView({ block: 'nearest' }); } nowRow = row; }
  }
  var nowRow = -1;
  function dragY(c) {
    c.addEventListener('mousedown', function (e) {
      if (zoom) return; e.preventDefault();
      var r = c.getBoundingClientRect(), mv = function (ev) { over = true; K.place.y = Math.max(0.06, Math.min(0.96, (ev.clientY - r.top) / r.height)); if (R) R.place.y = K.place.y; preview(); },
        up = function () { document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up); if (over) { over = null; changed(); if (pane === 'tune') drawPane(); } else L.toggle(); };
      document.addEventListener('mousemove', mv); document.addEventListener('mouseup', up);
    });
  }
  window.addEventListener('resize', function () { if (K && set.tab === 'cap' && !L.busy()) { preview(); hPg = []; growAll(document.querySelectorAll('.cr textarea')); } });
  function grab(loud) {
    var out = E.TMP + (E.WIN ? '\\' : '/') + 'klatka' + Date.now();
    B.call('frame', { out: out, hide: (K && K.clip ? [K.clip.node] : []).concat(L.wmNodes ? L.wmNodes() : []) }).then(function (f) {
      if (!f) throw new Error();
      var im = new Image(); im.onload = function () { bg = im; preview(); B.removeFile(f); }; im.src = E.fileUrl(f);
    }).catch(function () { if (loud) L.note('Premiere nie oddało klatki. Podgląd zostaje na zwykłym tle.', { err: true }); });
  }

  /* ---------- Odtwarzanie ---------- */
  L.stop = function () { if (P) P.stop(); };
  function play(from) {
    L.stop(); if (!K.pcm) return;
    P = window.LCPlay({ pcm: K.pcm, rate: L.RATE, from: from, to: K.pcm.length / L.RATE, cuts: L.cutsAt(K.base), fade: L.FADE, tick: function (t) { preview(t); }, end: function () { P = null; btn(); } });
    btn();
  }
  function btn() { $('#cPlay').innerHTML = '<svg><use href="#' + (P ? 'stop' : 'play') + '"/></svg><span>' + (P ? 'Zatrzymaj' : 'Odtwórz') + '</span>'; }
  L.toggle = function () { if (P) L.stop(); else play(T >= (K.pcm ? K.pcm.length / L.RATE : 0) - 0.3 ? 0 : T); };
  $('#cPlay').onclick = L.toggle;

  /* ---------- Panele ---------- */
  function drawPane() {
    document.querySelectorAll('#panes button').forEach(function (b) { b.setAttribute('aria-selected', String(b.dataset.p === pane)); b.setAttribute('aria-checked', String(b.dataset.p === pane)); });
    tiles.length = 0; nowRow = -2; $('#pane').scrollTop = 0; $('.cap').dataset.p = pane;
    ({ text: textPane, style: stylePane, tune: tunePane })[pane]();
    preview();
  }

  /* ----- Tekst ----- */
  function textPane() {
    var s = K.kind === 'short';
    $('#pane').innerHTML = '<div class="opts"><label>' + (s ? 'Słów naraz' : 'Liter w napisie') + '<span class="step"><button id="tM" aria-label="Mniej">−</button><b id="tN"></b><button id="tP" aria-label="Więcej">+</button></span></label>' +
      sw('tI', 'Interpunkcja', K.punct) + '</div>' +
      '<div class="cen"><span>Cenzura przekleństw</span><div class="seg" id="tC" role="radiogroup" aria-label="Cenzura przekleństw w tekście">' + [['off', 'Brak']].concat(Object.keys(CENS).map(function (k) { return [k, sample(k)]; })).map(function (o) { return '<button role="radio" data-z="' + o[0] + '" aria-checked="' + (K.censor === o[0]) + '">' + o[1] + '</button>'; }).join('') + '</div></div>' +
      '<form class="add rep"><input type="text" id="rA" placeholder="Zamień wszędzie słowo" aria-label="Słowo do zamiany"><input type="text" id="rB" placeholder="na" aria-label="Nowe słowo"><button class="ghost">Zamień</button></form>' +
      '<div id="rows"></div><p class="hint">Enter dzieli napis w miejscu kursora. Backspace na początku łączy go z poprzednim.</p>';
    var n = function () { $('#tN').textContent = s ? K.perWords : K.perChars; }; n();
    var ch = function (d) {
      if (s) { K.perWords = Math.max(1, Math.min(8, K.perWords + d)); K.perChars = K.perWords === 1 ? 40 : 6 + K.perWords * 6; if (K.perWords === 3) K.perChars = 18; } else K.perChars = Math.max(24, Math.min(120, K.perChars + d * 6));
      n(); rechunk(); setR(); rows(); changed();
    };
    $('#tM').onclick = function () { ch(-1); }; $('#tP').onclick = function () { ch(1); };
    $('#tC').onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return;
      K.censor = set.capCensor = b.dataset.z; L.saveSet();
      this.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-checked', String(x === b)); });
      setR(); rows();
      var c = caps.filter(function (q) { return q.words.some(function (w) { return w.cz || hits.has(w); }); })[0], now = N.at(caps, T); // pokaż efekt na najbliższym przekleństwie
      if (c && !P && !(now && now.words.some(function (w) { return w.cz || hits.has(w); }))) T = Math.min(c.words[c.words.length - 1].start + 0.25, c.end - 0.02);
      changed();
    };
    flip('#tI', 'punct', function () { setR(); changed(); });
    $('.rep').onsubmit = function (e) {
      e.preventDefault(); var a = C.key($('#rA').value), b = $('#rB').value.trim(), c = 0; if (!a || !b) return;
      var out = [], map = []; // zamiana na kilka słów dzieli czas między nie, więc podświetlanie idzie słowo po słowie
      K.words.forEach(function (w, i) {
        map[i] = out.length; var sp = C.split(w.text); if (sp.core.toLowerCase() !== a) return out.push(w);
        c++; var p = (sp.pre + (/^\p{Lu}/u.test(sp.core) ? b[0].toLocaleUpperCase('pl') + b.slice(1) : b) + sp.post).split(/\s+/), all = p.join('').length, t = w.start;
        p.forEach(function (x, k) { var e = k === p.length - 1 ? w.end : t + (w.end - w.start) * x.length / all; out.push(Object.assign({}, w, { text: x, start: t, end: e })); t = e; });
      });
      if (c) { K.words = out; K.breaks = K.breaks.map(function (x) { return map[x]; }); }
      L.note(c ? 'Zamieniono w ' + c + ' ' + L.pl(c, 'miejscu', 'miejscach', 'miejscach') + '.' : 'Nie ma takiego słowa w napisach.');
      if (c) { $('#rA').value = $('#rB').value = ''; build(); setR(); rows(); changed(); }
    };
    rows();
  }
  function sw(id, label, on) { return '<button class="chk" id="' + id + '"><span class="sw" role="switch" aria-checked="' + !!on + '"></span><span>' + label + '</span></button>'; }
  function flip(id, k, fn) { $(id).onclick = function () { K[k] = !K[k]; $('.sw', this).setAttribute('aria-checked', String(K[k])); fn(); }; }
  function capText(c) { return c.words.map(function (w) { return w.text; }).join(' '); }
  function capView(c) { return c.words.map(veil).join(' '); }
  /* Lista napisów w stronach po 40. W dokumencie są tylko strony blisko widocznego miejsca, więc dwugodzinny film ma tyle pól co krótki. */
  var PG = 40, seenPg = null, hPg = [];
  function rowHtml(c, i) {
    return '<div class="cr" data-c="' + i + '"><time title="Odtwórz od tego napisu">' + L.tc(K.base + c.start) + '</time><div><textarea rows="1" spellcheck="false" aria-label="Napis ' + (i + 1) + '">' + esc(capView(c)) + '</textarea><div class="hl"></div></div><button class="icon" data-del aria-label="Usuń napis"><svg><use href="#x"/></svg></button></div>';
  }
  function fillPg(g) {
    if (g._on) return; g._on = true;
    var a = +g.dataset.g * PG; g.innerHTML = caps.slice(a, a + PG).map(function (c, n) { return rowHtml(c, a + n); }).join(''); g.style.height = '';
    growAll(g.querySelectorAll('textarea')); nowRow = -2;
  }
  function emptyPg(g) {
    if (!g._on || g.contains(document.activeElement)) return;
    hPg[+g.dataset.g] = g.offsetHeight; g.style.height = g.offsetHeight + 'px'; g.innerHTML = ''; g._on = false;
  }
  function pgOf(i) { return document.querySelector('.pg[data-g="' + Math.floor(i / PG) + '"]'); }
  function rowAt(i) { var g = i >= 0 && pgOf(i); if (!g) return null; fillPg(g); return g.querySelector('.cr[data-c="' + i + '"]'); }
  function rows() {
    var box = $('#rows'), n = Math.ceil(caps.length / PG), h = '', g; if (!box) return;
    if (seenPg) seenPg.disconnect();
    for (g = 0; g < n; g++) h += '<div class="pg" data-g="' + g + '" style="height:' + (hPg[g] || Math.min(PG, caps.length - g * PG) * 36) + 'px"></div>';
    var top = $('#pane').scrollTop; box.innerHTML = h;
    seenPg = new IntersectionObserver(function (en) { en.forEach(function (x) { if (x.isIntersecting) fillPg(x.target); else emptyPg(x.target); }); }, { root: $('#pane'), rootMargin: '900px 0px' });
    var pane = $('#pane').getBoundingClientRect(); // widoczne od razu, bez mignięcia pustym miejscem
    $('#pane').scrollTop = top;
    box.querySelectorAll('.pg').forEach(function (g) { var r = g.getBoundingClientRect(); g._see = r.bottom > pane.top - 300 && r.top < pane.bottom + 300; });
    box.querySelectorAll('.pg').forEach(function (g) { if (g._see) fillPg(g); seenPg.observe(g); });
    $('#pane').scrollTop = top; nowRow = -2;
  }
  function grow(t) { t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; }
  /** Najpierw wszystkie odczyty, potem wszystkie zapisy: przeglądarka liczy układ raz, a nie dla każdego pola. */
  function growAll(l) { var i, h = []; for (i = 0; i < l.length; i++) l[i].style.height = 'auto'; for (i = 0; i < l.length; i++) h.push(l[i].scrollHeight); for (i = 0; i < l.length; i++) l[i].style.height = h[i] + 2 + 'px'; }
  function hl(i) { // wyróżnianie słów w aktywnym napisie
    document.querySelectorAll('.hl').forEach(function (h) { h.innerHTML = ''; });
    var c = caps[i], h = document.querySelector('.cr[data-c="' + i + '"] .hl'); if (!c || !h) return;
    var chips = function (label, at, on) { return '<div><span>' + label + '</span>' + c.words.map(function (w, k) { return '<button ' + at + '="' + k + '" data-raw aria-pressed="' + !!on(w) + '">' + esc(C.split(w.text).core || w.text) + '</button>'; }).join('') + '</div>'; };
    h.innerHTML = chips('Wyróżnij', 'data-h', function (w) { return w.hl; }) + (K.censor === 'off' ? '' : chips('Ocenzuruj', 'data-x', hidden));
  }
  /** Zapisuje tekst z pola. Zwraca false, gdy napis zniknął. */
  function commit(i, text) {
    var c = caps[i], nw = N.retime(c.words, text, c.start, c.end), d = nw.length - c.words.length;
    if (text === capText(c)) return true;
    K.words.splice.apply(K.words, [c.from, c.words.length].concat(nw));
    K.breaks = K.breaks.filter(function (b) { return nw.length || b !== c.from; }).map(function (b) { return b > c.from ? b + d : b; }).filter(function (b, k, a) { return a.indexOf(b) === k && b < K.words.length; });
    build(c.from, c.from + nw.length); setR(); return nw.length > 0;
  }
  function focusAt(i, pos) { var el = rowAt(i); el = el && $('textarea', el); if (el) { el.focus(); el.setSelectionRange(pos, pos); } }
  $('#caps').addEventListener('focusin', function (e) { var r = e.target.closest('.cr'); if (!r || e.target.tagName !== 'TEXTAREA') return; focusRow = +r.dataset.c; var c = caps[focusRow], raw = c && capText(c); if (c && e.target.value !== raw) { var at = e.target.selectionStart; e.target.value = raw; e.target.setSelectionRange(at, at); grow(e.target); } if (!P && c) preview(Math.min(c.words[c.words.length - 1].start + 0.25, c.end - 0.02)); hl(focusRow); });
  $('#caps').addEventListener('focusout', function (e) { var r = e.target.closest('.cr'), c = r && caps[+r.dataset.c]; if (c && e.target.tagName === 'TEXTAREA' && e.target.value.trim()) { e.target.value = capView(c); grow(e.target); } });
  $('#caps').addEventListener('input', function (e) { var r = e.target.closest('.cr'); if (!r) return; if (/\n/.test(e.target.value)) e.target.value = e.target.value.replace(/\s*\n\s*/g, ' '); grow(e.target); if (!e.target.value.trim()) return; commit(+r.dataset.c, e.target.value); hl(+r.dataset.c); changed(); });
  $('#caps').addEventListener('change', function (e) { var r = e.target.closest('.cr'); if (r && !e.target.value.trim()) { commit(+r.dataset.c, ''); rows(); changed(); } });
  $('#caps').addEventListener('keydown', function (e) {
    var r = e.target.closest('.cr'); if (!r || e.target.tagName !== 'TEXTAREA') return;
    var i = +r.dataset.c, el = e.target, c = caps[i];
    if (e.key === 'Enter') {
      e.preventDefault(); var left = el.value.slice(0, el.selectionStart).trim().split(/\s+/).filter(Boolean).length;
      if (left > 0 && left < c.words.length) { K.breaks.push(c.from + left); K.breaks.sort(function (a, b) { return a - b; }); build(); setR(); rows(); changed(); focusAt(i + 1, 0); } else focusAt(i + 1, 0);
    } else if (e.key === 'Backspace' && el.selectionStart === 0 && el.selectionEnd === 0 && i > 0) {
      e.preventDefault(); var len = capText(caps[i - 1]).length + 1; K.breaks = K.breaks.filter(function (b) { return b !== c.from; }); build(); setR(); rows(); changed(); focusAt(i - 1, len);
    } else if (e.key === 'ArrowDown' && el.selectionStart === el.value.length) { e.preventDefault(); focusAt(i + 1, el.selectionStart); } else if (e.key === 'ArrowUp' && el.selectionStart === 0) { e.preventDefault(); focusAt(i - 1, el.selectionStart); }
  });
  $('#caps').addEventListener('mousedown', function (e) {
    var x = e.target.closest('[data-x]'), h = e.target.closest('[data-h]');
    if (x) { e.preventDefault(); var q = caps[focusRow].words[+x.dataset.x]; q.cz = !hidden(q); setR(); hl(focusRow); changed(); }
    if (h) { e.preventDefault(); var w = caps[focusRow].words[+h.dataset.h], i = caps[focusRow].from + +h.dataset.h; K.words[i].hl = w.hl = !w.hl; setR(); hl(focusRow); changed(); }
  });
  $('#caps').addEventListener('click', function (e) {
    var r = e.target.closest('.cr'); if (!r) return;
    if (e.target.closest('time')) play(caps[+r.dataset.c].start);
    if (e.target.closest('[data-del]')) { commit(+r.dataset.c, ''); rows(); changed(); }
  });

  /* ----- Biblioteka stylów ----- */
  var tiles = [], anim = 0, seen = null;
  var DEMO = ({ en: ['Looks', 'like', 'this'], de: ['So', 'sieht’s', 'aus'] }[set.lang] || ['Tak', 'to', 'wygląda']).map(function (t, i) { return { text: t, start: 0.1 + i * 0.42, end: 0.48 + i * 0.42 }; });
  var DEMOCAP = N.build(DEMO, [0], { bridge: 0.1, hold: 0.75 })[0];
  function stylePane() {
    if (!cat) cat = K.kind === 'long' ? 'Do długich' : 'Popularne';
    var cats = (K.kind === 'long' ? ['Do długich'] : []).concat(STY.map(function (s) { return s.cat; }).filter(function (c, i, a) { return a.indexOf(c) === i; }), K.kind === 'long' ? [] : ['Do długich']);
    $('#pane').innerHTML = '<div class="add"><input type="text" id="sQ" placeholder="Szukaj wśród ' + (STY.length + set.myStyles.length) + ' stylów" value="' + esc(query) + '" aria-label="Szukaj stylu"><button class="ghost" id="sRnd" type="button">Losuj</button></div>' +
      '<div class="cats">' + ['Ulubione', 'Moje'].concat(cats, 'Wszystkie').map(function (c) { return '<button data-cat="' + esc(c) + '" aria-pressed="' + (c === cat) + '">' + esc(c) + '</button>'; }).join('') + '</div><div id="grid"></div>';
    $('#sQ').oninput = function () { query = this.value; grid(); };
    $('#sRnd').onclick = function () { pick(STY[Math.floor(Math.random() * STY.length)].id); play(caps.length ? Math.max(0, (N.at(caps, T) || caps[0]).start) : 0); };
    $('.cats').onwheel = function (e) { if (this.scrollWidth > this.clientWidth) { e.preventDefault(); this.scrollLeft += e.deltaY || e.deltaX; } };
    var on = $('.cats [aria-pressed=true]'); if (on) $('.cats').scrollLeft = on.offsetLeft - 60;
    $('.cats').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; cat = b.dataset.cat; query = $('#sQ').value = ''; document.querySelectorAll('.cats button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); grid(); };
    grid();
  }
  function grid() {
    var q = query.trim().toLowerCase(), all = set.myStyles.concat(STY), l = q ? all.filter(function (s) { return (s.name + ' ' + s.cat + ' ' + s.font + ' ' + window.LCI18N.t(s.name) + ' ' + window.LCI18N.t(s.cat)).toLowerCase().indexOf(q) >= 0; }) :
      all.filter(function (s) { return cat === 'Wszystkie' || (cat === 'Ulubione' ? set.fav.indexOf(s.id) >= 0 : cat === 'Moje' ? s.cat === 'Moje' : cat === 'Do długich' ? s.long : s.cat === cat); });
    var g = $('#grid'); tiles.length = 0; if (seen) seen.disconnect();
    g.innerHTML = l.map(function (s) {
      return '<div class="tile" data-s="' + esc(s.id) + '" role="button" tabindex="0" aria-pressed="' + (K.style.id === s.id) + '"><canvas></canvas><span' + (s.cat === 'Moje' ? ' data-raw' : '') + '>' + esc(s.name) + '</span><button class="fav" aria-pressed="' + (set.fav.indexOf(s.id) >= 0) + '" aria-label="Ulubiony"><svg><use href="#star"/></svg></button>' + (s.cat === 'Moje' ? '<button class="fav del" aria-label="Usuń styl"><svg><use href="#x"/></svg></button>' : '') + '</div>';
    }).join('') || '<p class="hint">' + (q ? 'Nie ma takiego stylu.' : cat === 'Moje' ? 'Zmień coś w zakładce Dopasuj i zapisz jako swój styl. Pojawi się tutaj.' : 'Kliknij gwiazdkę przy stylu, żeby go tu dodać.') + '</p>';
    seen = new IntersectionObserver(function (en) {
      en.forEach(function (x) {
        var el = x.target, t = tiles.filter(function (q) { return q.el === el; })[0];
        if (!t) return; t.on = x.isIntersecting;
        if (t.on && !t.r) { t.r = 1; var mf = set.myFonts.filter(function (f) { return f.n === t.s.font; })[0]; (mf ? N.loadFile(mf.n, E.fileUrl(mf.f)) : N.loadFont(t.s.font)).catch(function () { }).then(function () { var c = $('canvas', el), dpr = Math.min(1.5, window.devicePixelRatio || 1); c.width = el.clientWidth * dpr; c.height = el.clientWidth * 0.5 * dpr; t.r = new N.Renderer(c.width, c.height); t.r.setStyle(t.s, { y: 0.5, maxW: 0.9, lines: 2, scale: 2.1 }); t.g = c.getContext('2d'); t.sig = ''; if (t.play == null) still(t); }); }
      });
    }, { root: $('#pane'), rootMargin: '60px' });
    g.querySelectorAll('.tile').forEach(function (el, i) { var t = { el: el, s: l[i], play: null }, go = function () { if (t.play == null) { t.play = performance.now(); if (!anim) anim = requestAnimationFrame(loop); } }, end = function () { t.play = null; still(t); };
      tiles.push(t); seen.observe(el);
      el.addEventListener('mouseenter', go); el.addEventListener('mouseleave', end); el.addEventListener('focus', go); el.addEventListener('blur', end); });
  }
  var POSE = DEMO[2].start + 0.34; // chwila, w której widać cały napis i podświetlone ostatnie słowo
  function paintTile(t, tt) {
    if (!t.g) return;
    var o = tt < DEMOCAP.end ? t.r.ops(DEMOCAP, tt) : null, s = o ? t.r.sig(DEMOCAP, o) : 'x';
    if (s === t.sig) return; t.sig = s; t.g.clearRect(0, 0, t.r.W, t.r.H); if (o) t.r.paint(t.g, o, 0);
  }
  function still(t) { paintTile(t, POSE); }
  function loop(now) {
    anim = 0; if (set.tab !== 'cap' || pane !== 'style' || L.busy()) return;
    var on = tiles.filter(function (t) { return t.play != null; }); if (!on.length) return;
    on.forEach(function (t) { paintTile(t, Math.max(0, now - t.play) / 1000 % (DEMOCAP.end + 0.3)); });
    anim = requestAnimationFrame(loop);
  }
  function pick(id) {
    var s = styleById(id); if (!s) return;
    K.style = copy(N.full(s)); set.capStyle[K.kind] = id; L.saveSet();
    document.querySelectorAll('.tile').forEach(function (t) { t.setAttribute('aria-pressed', String(t.dataset.s === id)); });
    if (!N.at(caps, T) && caps.length) T = caps[0].words[0].end;
    restyle().then(changed);
  }
  $('#caps').addEventListener('click', function (e) {
    var t = e.target.closest('.tile'), f = e.target.closest('.fav'); if (!t) return;
    var id = t.dataset.s;
    if (f && f.classList.contains('del')) { set.myStyles = set.myStyles.filter(function (s) { return s.id !== id; }); L.saveSet(); return grid(); }
    if (f) { var i = set.fav.indexOf(id); if (i < 0) set.fav.push(id); else set.fav.splice(i, 1); f.setAttribute('aria-pressed', String(i < 0)); return L.saveSet(); }
    pick(id);
  });
  $('#caps').addEventListener('keydown', function (e) { if (e.target.classList.contains('tile') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(e.target.dataset.s); } });

  /* ----- Dopasuj ----- */
  var PAL = ['#ffffff', '#111111', '#ffe500', '#ffb300', '#ff7a1a', '#ff3b30', '#ff2d7a', '#ff6fc2', '#b04dff', '#6a3cff', '#2563ff', '#34b7ff', '#37e0ff', '#1fd6a0', '#2dff6e', '#b8ff2e', '#8b5a2b', '#8a8f98'];
  function first(c, d) { return Array.isArray(c) ? (c[0] === '>' ? c[1] : c[0]) : c && c !== 'none' ? c : d; }
  function hex(c) { if (/^#[0-9a-f]{6}$/i.test(c)) return c; var m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(c || ''); return m ? '#' + [1, 2, 3].map(function (i) { return ('0' + (+m[i]).toString(16)).slice(-2); }).join('') : '#000000'; }
  function tunePane() {
    var s = K.style, o = function (t) { return Object.keys(t).map(function (k) { return '<option value="' + k + '">' + t[k][0] + '</option>'; }).join(''); };
    var row = function (l, c) { return '<div class="tr"><span>' + l + '</span>' + c + '</div>'; }, rng = function (id, a, b, st) { return '<input type="range" id="' + id + '" min="' + a + '" max="' + b + '" step="' + st + '">'; }, col = function (id) { return '<button class="col" id="' + id + '"></button>'; };
    $('#pane').innerHTML = '<div class="tune">' +
      '<h3>Litery</h3>' + row('Czcionka', '<button class="ghost small fontb" id="uFont" data-raw></button>') + row('Grubość', '<select id="uW"></select>') + row('Rozmiar', rng('uS', 40, 200, 2)) + row('Odstęp liter', rng('uSp', -5, 25, 1)) + row('Pochylenie', rng('uK', -20, 20, 1)) + sw('uU', 'Same wielkie litery', s.upper) +
      '<h3>Kolory</h3>' + row('Tekst', col('cF') + '<label class="mini"><input type="checkbox" id="uG">przejście do</label>' + col('cF2')) + row('Mówione słowo', col('cA') + '<select id="uA">' + o(N.ACT) + '</select>') + row('Powiększenie słowa', rng('uAs', 100, 150, 1)) + row('Wyróżnione słowa', col('cK')) +
      '<h3>Efekty</h3>' + row('Obrys', col('cS') + rng('uSt', 0, 20, 0.5)) + row('Drugi obrys', col('cS2') + rng('uS2', 0, 12, 0.5)) + row('Cień', col('cSh') + rng('uSh', 0, 30, 1)) + row('Poświata', col('cG') + rng('uGl', 0, 50, 1)) + row('Głębia 3D', col('cE') + rng('uEx', 0, 25, 1)) +
      '<h3>Tło</h3>' + row('Rodzaj', '<select id="uB"><option value="">Brak</option><option value="line">Pasek pod linijką</option><option value="block">Jedno pudełko</option><option value="word">Pudełko na słowo</option><option value="act">Pod mówionym słowem</option><option value="under">Podkreślenie</option><option value="mark">Zakreślacz</option></select>' + col('cB')) + row('Zaokrąglenie', rng('uR', 0, 60, 1)) +
      '<h3>Animacja</h3>' + row('Wejście', '<select id="uI">' + o(N.IN) + '</select>') + row('Co się pojawia', '<select id="uIs"><option value="phrase">Cały napis naraz</option><option value="word">Słowo po słowie</option><option value="letter">Litera po literze</option></select>') + row('Czas wejścia', rng('uId', 5, 80, 1)) + row('Ruch w trakcie', '<select id="uL">' + o(N.LOOP) + '</select>') + row('Wyjście', '<select id="uO">' + o(N.OUT) + '</select>') +
      '<h3>Położenie</h3>' + row('Wysokość', rng('uY', 6, 96, 1)) + row('Szerokość', rng('uMw', 40, 98, 1)) + row('Przechył', rng('uT', -12, 12, 0.5)) +
      '<h3>Mój styl</h3><form class="add"><input type="text" id="uName" maxlength="30" placeholder="Nazwa stylu"><button class="ghost">Zapisz jako mój styl</button></form></div>';
    var redo = function () { clearTimeout(redo.t); redo.t = setTimeout(function () { restyle().then(changed); }, 15); };
    var R_ = function (id, v, fn) { $(id).value = v; $(id).oninput = function () { fn(+this.value); redo(); }; }, Sx = function (id, v, fn) { $(id).value = v; $(id).onchange = function () { fn(this.value); redo(); }; };
    var Cx = function (id, get, put) { var b = $(id), p = function () { b.style.background = hex(get()); }; p(); b.setAttribute('aria-label', 'Kolor'); b.onclick = function () { colorPick(b, hex(get()), function (c) { put(c); p(); redo(); }); }; };
    $('#uFont').textContent = s.font; $('#uFont').style.fontFamily = '"' + s.font + '"'; $('#uFont').onclick = fontSheet;
    $('#uW').innerHTML = N.weights(s.font).map(function (w) { return '<option value="' + w + '">' + ({ 300: 'Cienka', 400: 'Zwykła', 500: 'Średnia', 600: 'Półgruba', 700: 'Gruba', 800: 'Bardzo gruba', 900: 'Najgrubsza' }[w] || w) + '</option>'; }).join('');
    Sx('#uW', N.nearWeight(s.font, s.weight), function (v) { s.weight = +v; });
    R_('#uS', Math.round(K.place.scale * 100), function (v) { K.place.scale = v / 100; }); R_('#uSp', s.spacing * 100, function (v) { s.spacing = v / 100; }); R_('#uK', s.skew, function (v) { s.skew = v; });
    $('#uU').onclick = function () { s.upper = !s.upper; $('.sw', this).setAttribute('aria-checked', String(s.upper)); redo(); };
    var g = Array.isArray(s.fill); $('#uG').checked = g;
    var fills = function () { var a = first(s.fill, '#ffffff'), b = Array.isArray(s.fill) ? s.fill[s.fill.length - 1] : '#ffb300'; return [a, b]; }, two = fills();
    Cx('#cF', function () { return two[0]; }, function (c) { two[0] = c; s.alt = null; s.pat = null; s.fill = $('#uG').checked ? two.slice() : c; });
    Cx('#cF2', function () { return two[1]; }, function (c) { two[1] = c; $('#uG').checked = true; s.alt = null; s.fill = two.slice(); });
    $('#uG').onchange = function () { s.alt = null; s.fill = this.checked ? two.slice() : two[0]; redo(); };
    var act = function () { if (!s.act) s.act = { fill: null, s: 1, a: 'none' }; return s.act; };
    Cx('#cA', function () { return s.wipe || s.past ? first(s.past, '#ffe500') : first(s.act && s.act.fill, first(s.fill, '#ffffff')); }, function (c) { act().fill = c; if (s.past) s.past = c; });
    Sx('#uA', (s.act && s.act.a) || 'none', function (v) { act().a = v; if (v !== 'none' && act().s <= 1 && /pop|tilt/.test(v)) { act().s = 1.1; $('#uAs').value = 110; } }); R_('#uAs', ((s.act && s.act.s) || 1) * 100, function (v) { act().s = v / 100; if (act().a === 'none' && v > 100) { act().a = 'pop'; $('#uA').value = 'pop'; } });
    Cx('#cK', function () { return first(s.kw, '#ffe14d'); }, function (c) { s.kw = c; });
    var eff = function (cid, rid, key, prop, mul, def) {
      Cx(cid, function () { return first(s[key] && s[key].c, def.c); }, function (c) { if (!s[key]) { s[key] = copy(def); $(rid).value = def[prop] * mul; } s[key].c = c; });
      R_(rid, s[key] ? s[key][prop] * mul : 0, function (v) { if (!v) s[key] = null; else { if (!s[key]) s[key] = copy(def); s[key][prop] = v / mul; if (key === 'shadow') { s.shadow.y = v / mul * 0.5; } } });
    };
    eff('#cS', '#uSt', 'stroke', 'w', 100, { c: '#000000', w: 0.08 }); eff('#cS2', '#uS2', 'stroke2', 'w', 100, { c: '#ffffff', w: 0.04 }); eff('#cSh', '#uSh', 'shadow', 'b', 100, { c: '#000000', x: 0, y: 0.06, b: 0.12 }); eff('#cG', '#uGl', 'glow', 'b', 100, { c: '#ff2fa0', b: 0.25 }); eff('#cE', '#uEx', 'ext', 'd', 100, { c: '#333333', d: 0.1, a: 60 });
    var box = function () { if (!s.box) s.box = { m: 'line', c: '#111111', r: 0.14, px: 0.22, py: 0.1 }; return s.box; };
    Sx('#uB', s.box ? s.box.m : '', function (v) { if (!v) s.box = null; else { box().m = v; if (v === 'act' || v === 'word') { box().px = 0.14; } } }); Cx('#cB', function () { return first(s.box && s.box.c, '#111111'); }, function (c) { box().c = c; box().alt = null; $('#uB').value = box().m; }); R_('#uR', s.box ? s.box.r * 100 : 14, function (v) { if (s.box) s.box.r = v / 100; });
    Sx('#uI', s.inn, function (v) { s.inn = v; demo(); }); Sx('#uIs', s.scope, function (v) { s.scope = v; s.reveal = v !== 'phrase'; demo(); }); R_('#uId', s.ind * 100, function (v) { s.ind = v / 100; }); Sx('#uL', s.loop, function (v) { s.loop = v; demo(); }); Sx('#uO', s.out, function (v) { s.out = v; demo(); });
    R_('#uY', Math.round(K.place.y * 100), function (v) { K.place.y = v / 100; }); R_('#uMw', Math.round(K.place.maxW * 100), function (v) { K.place.maxW = v / 100; }); R_('#uT', s.tilt, function (v) { s.tilt = v; });
    $('.tune .add').onsubmit = function (e) {
      e.preventDefault(); var n = $('#uName').value.trim(); if (!n) return $('#uName').focus();
      var c = copy(s); c.name = n; c.cat = 'Moje'; c.id = 'Moje:' + n; c.long = K.kind === 'long' ? 1 : 0; set.myStyles = [c].concat(set.myStyles.filter(function (x) { return x.id !== c.id; })); K.style.id = c.id; set.capStyle[K.kind] = c.id; L.saveSet(); save();
      $('#uName').value = ''; L.note('Styl „' + n + '” czeka w zakładce Styl, w kategorii Moje.');
    };
  }
  function demo() { var c = N.at(caps, T) || caps[0]; if (c && !P) setTimeout(function () { play(Math.max(0, c.start)); var my = P; setTimeout(function () { if (P === my) L.stop(); }, (c.end - c.start) * 1000 + 250); }, 60); }

  function colorPick(btn, cur, put) {
    var old = $('.pick'); if (old) old.remove();
    var d = document.createElement('div'), h = toHsl(cur); d.className = 'pick';
    d.innerHTML = '<div class="sws">' + PAL.map(function (c) { return '<button style="background:' + c + '" data-c="' + c + '" aria-label="' + c + '"></button>'; }).join('') + '</div><input type="range" class="hue" min="0" max="360" aria-label="Barwa"><input type="range" class="sat" min="0" max="100" aria-label="Nasycenie"><input type="range" class="lig" min="0" max="100" aria-label="Jasność"><input type="text" maxlength="7" aria-label="Kod koloru">';
    btn.closest('.tr').insertAdjacentElement('afterend', d);
    var i = d.querySelectorAll('input'), show = function (c, from) { if (from !== 'h') { h = toHsl(c); i[0].value = h[0]; i[1].value = h[1]; i[2].value = h[2]; } if (from !== 't') i[3].value = c; i[1].style.background = 'linear-gradient(90deg,' + toHex(h[0], 0, h[2]) + ',' + toHex(h[0], 100, h[2]) + ')'; i[2].style.background = 'linear-gradient(90deg,#000,' + toHex(h[0], h[1], 50) + ',#fff)'; };
    show(cur);
    [0, 1, 2].forEach(function (k) { i[k].oninput = function () { h[k] = +this.value; if (k === 0 && h[1] < 5) { h[1] = 90; i[1].value = 90; } if (k === 0 && (h[2] < 8 || h[2] > 95)) { h[2] = 55; i[2].value = 55; } var c = toHex(h[0], h[1], h[2]); show(c, 'h'); put(c); }; });
    i[3].oninput = function () { var v = this.value.trim(); if (v[0] !== '#') v = '#' + v; if (/^#[0-9a-f]{6}$/i.test(v)) { show(v, 't'); put(v); } };
    d.querySelector('.sws').onclick = function (e) { var b = e.target.dataset.c; if (b) { show(b); put(b); } };
    setTimeout(function () { document.addEventListener('mousedown', function x(e) { if (!d.contains(e.target)) { d.remove(); document.removeEventListener('mousedown', x); } }); }, 0);
  }
  function toHsl(c) { var r = parseInt(c.slice(1, 3), 16) / 255, g = parseInt(c.slice(3, 5), 16) / 255, b = parseInt(c.slice(5, 7), 16) / 255, M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, d = M - m, h = 0; if (d) h = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; return [Math.round(h * 60), Math.round(d ? d / (1 - Math.abs(2 * l - 1)) * 100 : 0), Math.round(l * 100)]; }
  function toHex(h, s, l) { s /= 100; l /= 100; var a = s * Math.min(l, 1 - l); return '#' + [0, 8, 4].map(function (n) { var k = (n + h / 30) % 12; return ('0' + Math.round((l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255).toString(16)).slice(-2); }).join(''); }

  /* ----- Wybór czcionki ----- */
  function fontSheet() {
    var sample = caps.length ? caps[0].words.slice(0, 3).map(function (w) { return C.split(w.text).core; }).join(' ') : 'Zażółć gęślą jaźń';
    L.sheet('<header><h2>Czcionka</h2><button class="primary" id="fOk">Gotowe</button></header><div class="add"><input type="text" id="fQ" placeholder="Szukaj czcionki" aria-label="Szukaj czcionki"><button class="ghost" id="fAdd">Dodaj z pliku</button></div><div id="fl"></div>');
    var sys = [], list = function () {
      var q = $('#fQ').value.trim().toLowerCase(), m = function (n) { return n.toLowerCase().indexOf(q) >= 0; }, own = N.fontList().map(function (f) { return f.n; }), it = function (n) { return '<button class="fi" data-raw data-f="' + esc(n) + '" aria-pressed="' + (n === K.style.font) + '"><span>' + esc(n) + '</span><b>' + esc(sample) + '</b></button>'; };
      var a = set.myFonts.map(function (f) { return f.n; }).filter(m), b = own.filter(m), c = sys.filter(function (n) { return own.indexOf(n) < 0 && m(n); });
      $('#fl').innerHTML = (a.length ? '<h3>Z pliku</h3>' + a.map(it).join('') : '') + (b.length ? '<h3>W zestawie LisCut</h3>' + b.map(it).join('') : '') + (c.length ? '<h3>Z Twojego komputera</h3>' + c.map(it).join('') : '') || '<p class="hint">Nie ma takiej czcionki.</p>';
      var io = new IntersectionObserver(function (en) { en.forEach(function (x) { if (!x.isIntersecting) return; io.unobserve(x.target); var n = x.target.dataset.f, mf = set.myFonts.filter(function (f) { return f.n === n; })[0]; (mf ? N.loadFile(n, E.fileUrl(mf.f)) : N.loadFont(n)).catch(function () { }).then(function () { var e = x.target.querySelector('b'); e.style.fontFamily = '"' + n + '"'; e.style.fontWeight = N.nearWeight(n, 700); }); }); }, { root: $('#sheet'), rootMargin: '200px' });
      $('#fl').querySelectorAll('.fi').forEach(function (e) { io.observe(e); });
    };
    list(); E.systemFonts().then(function (f) { sys = f; if ($('#fl')) list(); });
    $('#fQ').oninput = list; $('#fOk').onclick = function () { L.closeSheet(); };
    $('#fl').onclick = function (e) { var b = e.target.closest('.fi'); if (!b) return; K.style.font = b.dataset.f; K.style.weight = N.nearWeight(K.style.font, K.style.weight); $('#fl').querySelectorAll('.fi').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); save(); };
    $('#fAdd').onclick = function () {
      var src = B.openFile(({ en: 'Choose a font file', de: 'Schriftdatei wählen' })[set.lang] || 'Wybierz plik czcionki', ['ttf', 'otf', 'woff', 'woff2']); if (!src) return;
      var file = src.replace(/^.*[\\/]/, ''), n = file.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').replace(/["\\]/g, ''), p;
      try { p = E.keepFont(src, file); } catch (e) { return L.oops(e); }
      N.loadFile(n, E.fileUrl(p)).then(function () { set.myFonts = [{ n: n, f: p }].concat(set.myFonts.filter(function (x) { return x.n !== n; })); L.saveSet(); K.style.font = n; K.style.weight = 400; save(); list(); }, function () { L.note('Tego pliku nie da się wczytać jako czcionki.', { err: true }); });
    };
  }

  /* ---------- Render i wstawienie ---------- */
  function gcd(a, b) { while (b) { var t = a % b; a = b; b = t; } return a; }
  async function render(force, big) {
    if (L.busy() || !caps.length) return;
    L.stop(); L.note(); await L.refresh();
    var i = L.info();
    if (!i || i.id !== K.id) return L.note('Masz otwartą inną sekwencję niż ta, do której powstały napisy.', { err: true });
    var j, enc = null;
    try {
      if (!force && (await B.call('layout', { tracks: K.tracks, start: K.base, end: K.end })) !== K.layout) return L.note('Montaż zmienił się od transkrypcji, więc napisy mogą się rozjechać z głosem.', { err: true, acts: [['Dodaj mimo to', function () { render(true, big); }]] });
      // film z przezroczystością waży około 22 bajtów na tysiąc pikseli kadru w każdej klatce, także pustej
      var fr = 254016000000 / +i.timebase, gb = (caps[caps.length - 1].end - caps[0].start) * fr / (fr > 35 ? 2 : 1) * i.width * i.height * 0.0215 / 1e9;
      if (!big && gb > 2.5) return L.note('Plik z tymi napisami zajmie około ' + Math.round(gb) + ' GB. Do tak długiego filmu lżejsze są zwykłe napisy Premiere albo SRT, pod przyciskiem Więcej.', { err: true, acts: [['Dodaj mimo to', function () { render(force, true); }]] });
      j = L.busy(E.job()); $('#cfoot').hidden = true; tiles.length = 0;
      if (!E.ffmpegReady()) { L.progress('Pobieram program do renderowania', 0); await E.installFfmpeg(j, function (f, g, t) { L.progress('Pobieram program do renderowania', f, L.size(g / 1e6) + ' z ' + L.size(t / 1e6)); }); }
      L.progress('Rysuję napisy', 0);
      await restyle();
      var TPS = 254016000000, tb = +i.timebase, fps0 = TPS / tb, half = fps0 > 35 ? 2 : 1, den = tb * half, q = gcd(TPS, den), num = TPS / q; den /= q;
      var fps = num / den, W = i.width, H = i.height, first = Math.max(0, Math.floor((K.base + caps[0].start) * fps0)) / fps0, t0 = first - K.base, n = Math.ceil((caps[caps.length - 1].end - t0) * fps) + 1;
      var r = new N.Renderer(W, H); r.setStyle(K.style, Object.assign({ text: shown }, K.place));
      var band = r.band(caps), out = E.capFile(i.project, i.name, 'mov'); enc = E.encoder({ W: W, H: H, bandY: band.y, bandH: band.h, num: num, den: den, out: out, long: n / fps > 180 }, j);
      var c = document.createElement('canvas'); c.width = W; c.height = band.h;
      var g = c.getContext('2d', { willReadFrequently: true }), last = null, id = -1, blank = -1, s0 = performance.now(), ui = 0;
      for (var f = 0; f < n; f++) {
        var t = t0 + (f + 0.5) / fps, cap = N.at(caps, t), o = cap ? r.ops(cap, t) : null, sg = o ? r.sig(cap, o) : '';
        // klatka taka sama jak poprzednia albo pusta, która już była: nie rysujemy i nie kodujemy jej drugi raz
        if (sg === last) enc.repeat(id);
        else if (!o && blank >= 0) enc.repeat(id = blank);
        else { g.clearRect(0, 0, W, band.h); if (o) r.paint(g, o, band.y); id = await enc.write(g.getImageData(0, 0, W, band.h).data); if (!o) blank = id; }
        last = sg;
        if (performance.now() - ui > 120) { ui = performance.now(); var p = f / n, left = (ui - s0) / 1000 * (1 - p) / Math.max(p, 0.01); L.progress('Rysuję napisy', p, p > 0.04 ? 'Zostało około ' + L.dur(Math.max(1, left)) : ''); await new Promise(function (x) { setTimeout(x, 0); }); }
      }
      L.progress('Składam film z napisami', null); await enc.end(function (p) { L.progress('Składam film z napisami', p); }); enc = null;
      L.progress('Wstawiam na oś czasu', null);
      var pl = await B.call('placeCaptions', { file: out, start: first, end: first + n / fps, old: K.clip ? K.clip.node : null });
      var upd = !!K.clip; K.clip = { node: pl.node, file: out }; K.sig = sig(); save();
      var wm = L.wmAuto ? await L.wmAuto() : '';
      L.note((upd ? 'Napisy zaktualizowane' : 'Napisy są') + ' na ścieżce V' + pl.track + '. Możesz je dalej poprawiać tutaj i zaktualizować.', { more: wm ? [wm] : [] });
    } catch (e) {
      var m = { IMPORT: 'Premiere nie zaimportowało pliku z napisami.', TRACK: 'Premiere nie dodało nowej ścieżki wideo. Dodaj pustą ścieżkę na górze i spróbuj ponownie.', PLACE: 'Premiere nie wstawiło napisów. Plik czeka w projekcie, w koszu LisCut. Możesz go przeciągnąć na oś czasu.' }[e.code];
      if (m) L.note(m, { err: true }); else L.oops(e);
      if (enc) await enc.drop();
    } finally { if (j) { L.busy(null); L.draw(); L.drawSource(); } }
  }
  $('#cAdd').onclick = function () { render(false); };
  $('#cMore').onclick = function () {
    L.sheet('<header><h2>Inne sposoby zapisu</h2><button class="primary" id="mOk">Wróć</button></header>' +
      '<button class="opt" id="mNat"><b>Zwykłe napisy Premiere</b><small>Trafią na ścieżkę napisów. Edytujesz je w Premiere, ale bez animacji i stylów LisCut.</small></button>' +
      '<button class="opt" id="mSrt"><b>Plik SRT</b><small>Do wgrania na YouTube. Zapisze się obok projektu.</small></button>' +
      (K.clip ? '<button class="opt" id="mDel"><b>Usuń napisy z osi czasu</b><small>Tekst i styl zostają w LisCut.</small></button>' : ''));
    $('#mOk').onclick = L.closeSheet;
    var text = function (c) { return c.words.map(function (w) { var k = K.punct; K.punct = true; var t = shown(w); K.punct = k; return t; }).join(' '); };
    var write = function (shift) { var f = E.capFile(L.info().project, L.info().name, 'srt'); E.writeText(f, '\ufeff' + N.srt(caps.map(function (c) { return Object.assign({}, c, { start: c.start + shift, end: c.end + shift }); }), text)); return f; };
    $('#mSrt').onclick = function () { try { var f = write(K.base); L.closeSheet(); L.note('Zapisano: ' + f); } catch (e) { L.oops(e); } };
    $('#mNat').onclick = function () { var f; try { f = write(0); } catch (e) { return L.oops(e); } L.closeSheet(); B.call('nativeCaptions', { file: f, start: K.base }).then(function () { L.note('Napisy są na ścieżce napisów Premiere.'); }, function (e) { L.note(e.code === 'NOCAPS' ? 'Ta wersja Premiere nie przyjęła napisów automatycznie. Plik SRT jest w projekcie, w koszu LisCut. Przeciągnij go na oś czasu.' : e.message, { err: true }); }); };
    if (K.clip) $('#mDel').onclick = function () { B.call('removeCaptions', K.clip.node).then(function () { K.clip = null; K.sig = ''; save(); L.closeSheet(); L.note('Napisy usunięte z osi czasu.'); }, L.oops); };
  };

  document.addEventListener('keydown', function (e) { if (e.key === ' ' && set.tab === 'cap' && K && !L.busy() && $('#sheet').hidden && !/INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName) && !e.target.classList.contains('tile')) { e.preventDefault(); L.toggle(); } if (e.key === 'Escape') L.stop(); });
  L.draw();
})();
