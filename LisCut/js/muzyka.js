/* LisCut – Copyright: usuwa muzykę z fragmentu i zostawia głos. */
(function () {
  'use strict';
  var L = window.LC; if (!L || !L.E) return;
  var $ = L.$, E = L.E, B = L.B, M = E.muzyka, set = L.set, tc = L.tc, pl = L.pl, api = L.mus = {};
  var D = { id: null, segs: [] }, cur = null, P = null, T = 0, side = 'after', pcm = null, loading = null;
  var FADE = 0.03, EDGE = 0.01, MAX = 3600, SURE = 0.5; // poniżej SURE pokazujemy kawałek na liście, nawet gdy zostaje

  /** Rysunek fali: po lewej z muzyką, po prawej sam głos. */
  api.bars = function (n) {
    var h = '', i; for (i = 0; i < n; i++) { var x = i / n, v = Math.max(0, Math.sin(x * 19 + 0.6)) * (0.55 + 0.45 * Math.abs(Math.sin(i * 2.3))), m = 0.28 + 0.3 * Math.abs(Math.sin(i * 1.7 + 1)) + 0.12 * Math.sin(i * 0.9); h += '<u' + (x >= 0.5 ? ' class="z"' : '') + ' style="--m:' + Math.round(m * 100) + '%;--v:' + Math.round(v * 92) + '%"></u>'; }
    return h;
  };

  /* ---------- Dane ---------- */
  function save() { if (D.id) try { E.store.saveSession(D.id + ':mus', { v: 1, segs: D.segs }); } catch (e) { L.oops(e); } }
  function sound(s) {
    return s && typeof s.k === 'string' && /^\w+$/.test(s.k) && isFinite(s.base) && isFinite(s.end) && s.end > s.base && [s.spans, s.tracks, s.parts, s.clips, s.nodes].every(Array.isArray) && s.spans.length > 0 && s.over && typeof s.over === 'object' && s.env && Array.isArray(s.env.b) && Array.isArray(s.env.a) &&
      s.parts.every(function (p) { return Array.isArray(p) && isFinite(p[0]) && isFinite(p[1]) && isFinite(p[2]); });
  }
  api.open = function (i) {
    if (D.id === i.id) return;
    api.stop(); cur = null; pcm = null;
    var d = E.store.session(i.id + ':mus'); D = { id: i.id, segs: d && d.v === 1 && Array.isArray(d.segs) ? d.segs.filter(sound) : [] };
    draw(); L.drawSource();
  };
  api.cur = function () { return cur; };
  api.state = function () { return cur ? 'work' : 'setup'; };
  function onSeq(s) { return s.nodes.length > 0; }
  function meets(s, a, b) { return s.base < b - 0.001 && s.end > a + 0.001; }
  function share(s, t) { return s.tracks.some(function (x) { return t.indexOf(x) >= 0; }); }
  /** Ścieżki, na których leży czysty głos. */
  api.tracks = function () { return D.segs.filter(onSeq).map(function (s) { return s.track; }); };
  /** Czysty głos, który zastąpił podane ścieżki. Cenzura musi wyciszać także jego. */
  api.over = function (tracks, a, b) { return D.segs.filter(function (s) { return onSeq(s) && meets(s, a, b) && share(s, tracks) && tracks.indexOf(s.track) < 0; }).map(function (s) { return { track: s.track, start: s.base, end: s.end }; }); };
  function mute(s) { return B.call('apply', { ranges: s.spans, fade: EDGE, tracks: s.tracks, only: null, flat: true }); }
  /** Zdejmuje wyciszenie oryginału i zwraca funkcję, która je przywróci. */
  api.lift = async function (a, b, hide) {
    var l = D.segs.filter(function (s) { return onSeq(s) && meets(s, a, b); }), off = []; if (!l.length) return null;
    for (var i = 0; i < l.length; i++) { await B.call('undo', l[i].clips); l[i].clips = []; }
    if (hide) off = await B.call('hideAudio', { nodes: [].concat.apply([], l.map(function (s) { return s.nodes; })), hide: true });
    return async function () { if (off.length) await B.call('hideAudio', { nodes: off, hide: false }); for (var i = 0; i < l.length; i++) l[i].clips = (await mute(l[i])).clips; save(); };
  };

  /* ---------- Kto mówi ---------- */
  /** Podobieństwo każdego kawałka do wybranego głosu. Za krótkie na ocenę idą za najbliższym sąsiadem. */
  function likes(s) {
    if (s._l) return s._l;
    var p = s.parts, r = p.map(function (x, i) {
      if (x[2] > -1.5) return x[2];
      var best = null, d = 1e9; p.forEach(function (y, k) { if (k === i || y[2] < -1.5) return; var q = k < i ? x[0] - y[1] : y[0] - x[1]; if (q < d) { d = q; best = y[2]; } });
      return best === null ? 1 : best;
    });
    Object.defineProperty(s, '_l', { value: r, configurable: true }); return r;
  }
  function stays(s, i) { return s.who === 'all' || (s.over[i] !== undefined ? s.over[i] : likes(s)[i] >= M.NEAR); }
  /** Miejsca ciszy w gotowym dźwięku, w sekundach od początku fragmentu. */
  function gates(s) {
    var p = s.parts, n = s.end - s.base, g = [], add = function (a, b) { if (b > a + 0.001) { var z = g[g.length - 1]; if (z && a <= z.end + 0.001) z.end = Math.max(z.end, b); else g.push({ start: a, end: b, v: 0 }); } };
    p.forEach(function (x, i) {
      if (stays(s, i)) return;
      var l = i ? p[i - 1] : null, r = p[i + 1], lk = l && stays(s, i - 1), rk = r && stays(s, i + 1);
      add(!l ? 0 : lk ? x[0] - Math.min(0.25, Math.max(0, x[0] - l[1]) / 2) : l[1], !r ? n : rk ? x[1] + Math.min(0.25, Math.max(0, r[0] - x[1]) / 2) : r[0]);
    });
    // między zaznaczonymi klipami ma być cisza
    var out = []; s.spans.forEach(function (q, i) { var a = i ? s.spans[i - 1].end - s.base : 0; if (q.start - s.base > a + 0.001) out.push({ start: a, end: q.start - s.base, v: 0 }); });
    g = g.concat(out).sort(function (a, b) { return a.start - b.start; });
    return g.reduce(function (r, x) { var z = r[r.length - 1]; if (z && x.start <= z.end + 0.001) z.end = Math.max(z.end, x.end); else r.push({ start: x.start, end: x.end, v: 0 }); return r; }, []);
  }
  /** Sąsiednie wątpliwe kawałki razem, żeby lista była krótka. */
  function rows(s) {
    var k = likes(s), r = []; if (s.who === 'all') return r;
    s.parts.forEach(function (p, i) {
      if (k[i] >= SURE && s.over[i] === undefined) return;
      var z = r[r.length - 1], on = stays(s, i);
      if (z && z.i[z.i.length - 1] === i - 1 && p[0] - z.b < 2.5 && z.on === on) { z.b = p[1]; z.i.push(i); } else r.push({ a: p[0], b: p[1], i: [i], on: on });
    });
    return r;
  }
  function sig(s) { return JSON.stringify(gates(s).map(function (g) { return [Math.round(g.start * 1000), Math.round(g.end * 1000)]; })); }

  /* ---------- Wybór fragmentu ---------- */
  api.onSource = function () {
    var on = set.tab === 'mus', w = $('#who'); w.hidden = !on; if (!on) return;
    if (!w.firstChild) {
      w.innerHTML = '<h3>Czyj głos zostawić</h3><div class="seg" role="radiogroup" aria-label="Czyj głos zostawić"><button role="radio" data-w="me">Tylko mój</button><button role="radio" data-w="all">Każdego, kto mówi</button></div><p class="hint"></p>';
      w.onclick = function (e) { var b = e.target.closest('[data-w]'); if (b) { set.musWho = b.dataset.w; L.saveSet(); api.onSource(); } if (e.target.id === 'vDel') { set.voice = []; L.saveSet(); api.onSource(); L.note('Głos zapomniany.'); } };
    }
    w.querySelectorAll('[data-w]').forEach(function (b) { b.setAttribute('aria-checked', String(b.dataset.w === set.musWho)); });
    var h = set.musWho === 'all' ? '<span>Znika muzyka i śpiew. Zostają wszyscy, którzy mówią.</span>' : set.voice.length ? '<span>Twój głos jest zapamiętany.</span> <button class="link" id="vDel">Zapomnij</button>' : '<span>Za Ciebie uznam osobę, która mówi najwięcej. Potem możesz zapamiętać swój głos.</span>';
    if (w._h !== h) { $('.hint', w).innerHTML = h; w._h = h; }
  };
  function drawPre() {
    var p = $('#pre'), l = D.segs;
    p.className = 'hero';
    p.innerHTML = (l.length ? '' : '<div class="bars" aria-hidden="true">' + api.bars(44) + '</div>') + '<h2>Usuń muzykę, zostaw swój głos</h2><p>Znika podkład razem z wokalistą. Oryginał zostaje na osi czasu, tylko wyciszony.</p>' +
      (l.length ? '<ul class="segs">' + l.map(function (s, i) { return '<li><button data-i="' + i + '"><b data-raw>' + tc(s.base) + ' – ' + tc(s.end) + '</b><span>' + (onSeq(s) ? 'na osi czasu' : 'nie wstawiony') + '</span></button><button class="icon" data-x="' + i + '" title="Usuń ten fragment z listy" aria-label="Usuń ten fragment z listy"' + (onSeq(s) ? ' hidden' : '') + '><svg><use href="#x"/></svg></button></li>'; }).join('') + '</ul>' : '');
    p.onclick = function (e) {
      if (set.tab !== 'mus' || L.busy()) return;
      var b = e.target.closest('[data-i]'), x = e.target.closest('[data-x]');
      if (b) show(D.segs[+b.dataset.i]);
      if (x) { var s = D.segs.splice(+x.dataset.x, 1)[0]; M.drop(s.k); save(); drawPre(); }
    };
  }
  function show(s) { L.note(); api.stop(); cur = s; pcm = null; loading = null; T = 0; side = 'after'; draw(); L.drawSource(); }
  api.leave = function () { api.stop(); L.note(); cur = null; pcm = null; draw(); L.drawSource(); L.refresh(); };

  /* ---------- Oddzielanie ---------- */
  function union(l) { var r = []; l.slice().sort(function (a, b) { return a.start - b.start; }).forEach(function (c) { var z = r[r.length - 1]; if (z && c.start <= z.end + 0.001) z.end = Math.max(z.end, c.end); else r.push({ start: c.start, end: c.end }); }); return r; }
  /** Wysokości fali: n słupków od 0 do 255. */
  function envelope(x, n) { var o = [], i, p, q, m, st; for (i = 0; i < n; i++) { p = Math.floor(i / n * x.length); q = Math.floor((i + 1) / n * x.length); st = Math.max(1, Math.floor((q - p) / 400)); m = 0; for (; p < q; p += st) { var v = x[p] < 0 ? -x[p] : x[p]; if (v > m) m = v; } o.push(Math.round(Math.sqrt(m / 32768) * 255)); } return o; }
  var starting = false;
  api.go = async function () {
    if (starting || L.busy()) return; starting = true;
    try { await L.refresh(); } finally { starting = false; }
    var s = L.span(), i = L.info(), j, wav = null, after = null, put = null, cuts = null;
    L.note(); api.stop(); if (!s || L.busy()) return;
    if (!M.can()) return L.note('Usuwanie muzyki działa na razie tylko w Windows.', { err: true });
    if (s.end - s.start > MAX) return L.note('Zaznacz najwyżej godzinę naraz.', { err: true });
    var spans = s.only ? union(s.only) : [{ start: s.start, end: s.end }], own = api.tracks(), trk = L.picked().filter(function (t) { return own.indexOf(t) < 0; });
    if (s.only) trk = trk.filter(function (t) { return s.only.some(function (c) { return c.track === t; }); });
    if (!trk.length) return L.note('Wybierz ścieżkę z oryginalnym dźwiękiem.', { err: true });
    var preset = set.preset || E.findPreset(i.app);
    if (!preset) return L.note('Nie widzę w Premiere presetu WAV. Wskaż dowolny preset eksportu WAV (plik .epr).', { err: true, acts: [['Wskaż preset', L.pickPreset]] });
    j = L.busy(E.job()); wav = E.TMP + (E.WIN ? '\\' : '/') + 'muz_' + Date.now() + '.wav';
    try {
      L.progress('Przygotowuję usuwanie muzyki', null); L.drawSource();
      await M.install(B.extPath ? B.extPath() : '.', j, function (t, f, got, total) { L.progress(t, f, total ? L.size(got / 1e6) + ' z ' + L.size(total / 1e6) : ''); });
      var lay = await B.call('layout', { tracks: trk, start: s.start, end: s.end });
      L.progress('Pobieram dźwięk z osi czasu', null, 'Premiere na chwilę się zatrzyma');
      await new Promise(function (r) { setTimeout(r, 60); });
      try {
        cuts = await L.cutsOff(i.id); put = await api.lift(s.start, s.end, true); // liczymy z oryginału, bez własnych zmian
        await B.call('exportAudio', { out: wav, preset: preset, start: s.start, end: s.end, whole: !!s.whole, setRange: !!s.setRange, tracks: trk })
          .catch(function (e) { if (e.code === 'EXPORT') throw new Error('Premiere nie wyeksportowało dźwięku (' + e.message + '). W ustawieniach możesz wskazać inny preset WAV.'); throw e; });
      } finally { if (put) await put(); if (cuts) await cuts(); }
      j.check();
      var title = 'Oddzielam głos od muzyki', len = L.dur(s.end - s.start) + ' nagrania'; L.progress(title, 0, len);
      var r = await M.separate({ wav: wav, voice: set.voice.length ? set.voice : null, cpu: set.gpuKnown && !set.gpu }, j, function (f, left, o) {
        if (o.check) return L.progress('Sprawdzam kartę ' + L.short(o.check), null, 'Tylko za pierwszym razem');
        L.progress(o.card ? title + ' na ' + L.short(o.card) : title, f, f > 0.03 && left > 3 ? 'Zostało około ' + L.dur(left) : len);
      });
      after = r.wav; j.check();
      if (!r.parts.length) return L.note('W tym fragmencie nie słychać mowy. Sprawdź zakres i wybrane ścieżki.', { err: true });
      var k = Date.now().toString(36) + Math.random().toString(36).slice(2, 6); M.keep(k, wav, after); wav = after = null;
      var snd = await load(k, s.end - s.start, function (f) { L.progress('Wczytuję dźwięk', f); }), n = Math.min(2400, Math.max(300, Math.round((s.end - s.start) * 40)));
      var seg = { k: k, base: s.start, end: s.end, spans: spans, tracks: trk, layout: lay, who: set.musWho, parts: r.parts, over: {}, voice: set.voice.length ? null : r.voice, known: !!set.voice.length, env: { b: envelope(snd.before, n), a: envelope(snd.after, n) }, clips: [], nodes: [], track: -1, sig: '' };
      // ten sam fragment jeszcze raz: stary wynik, którego nie ma na osi czasu, nie jest już potrzebny
      D.segs = D.segs.filter(function (x) { if (onSeq(x) || x.base !== seg.base || x.end !== seg.end) return true; M.drop(x.k); return false; }).concat(seg).sort(function (a, b) { return a.base - b.base; });
      save(); show(seg); pcm = snd; loading = null;
      var none = seg.who === 'me' && seg.parts.every(function (p, q) { return likes(seg)[q] < M.NEAR; });
      if (none) L.note('Nie słyszę tu zapamiętanego głosu, więc wszystko jest wyciszone. Zaznacz na liście, co ma zostać.', { err: true });
      else if (r.lost) L.note('Karta graficzna nie zadziałała, więc policzył to procesor.', { err: true, acts: [['Pokaż dziennik', E.openLog]] });
      else L.note(L.dur(s.end - s.start) + ' nagrania w ' + L.dur(Math.max(1, r.sec)) + '. Posłuchaj i wstaw na oś czasu.');
    } catch (e) { L.oops(e); }
    finally { if (wav) B.removeFile(wav); if (after) B.removeFile(after); L.busy(null); draw(); L.drawSource(); }
  };

  /* ---------- Wynik ---------- */
  /** Dźwięk do odsłuchu. Długie nagrania w niższej jakości, żeby nie zająć całej pamięci. Wstawiany plik ma zawsze pełną. */
  async function load(k, sec, onP) {
    var f = M.kept(k), rate = sec < 420 ? 48000 : sec < 1200 ? 24000 : 16000, b = await E.loadWav(f.before, function (x) { if (onP) onP(x / 2); }, rate), a = await E.loadWav(f.after, function (x) { if (onP) onP(0.5 + x / 2); }, rate);
    return { rate: rate, before: b, after: a };
  }
  function draw() {
    if (set.tab !== 'mus' || L.busy()) return;
    L.shell(); var m = $('#mus');
    if (!cur) { m.innerHTML = ''; return drawPre(); }
    m.innerHTML = '<div class="mus"><div class="seg" id="ba" role="radiogroup" aria-label="Odsłuch"><button role="radio" data-s="before">Przed</button><button role="radio" data-s="after">Po</button></div>' +
      '<div class="mw" tabindex="0" role="slider" aria-label="Miejsce odsłuchu"><canvas></canvas><div class="head"></div></div><div class="mt" data-raw><span>' + tc(cur.base) + '</span><span>' + tc(cur.end) + '</span></div>' +
      '<h3>Czyj głos zostawić</h3><div class="seg" id="mWho" role="radiogroup" aria-label="Czyj głos zostawić"><button role="radio" data-w="me">Tylko mój</button><button role="radio" data-w="all">Każdego, kto mówi</button></div><div id="mList"></div></div>';
    $('#ba').onclick = function (e) { var b = e.target.closest('button'); if (b) flip(b.dataset.s); };
    $('#mWho').onclick = function (e) { var b = e.target.closest('button'); if (!b || cur.who === b.dataset.w) return; cur.who = b.dataset.w; changed(); };
    var w = $('.mw', m), at = function (e) { var r = w.getBoundingClientRect(); return Math.max(0, Math.min(0.999, (e.clientX - r.left) / r.width)) * (cur.end - cur.base); };
    w.onmousedown = function (e) { e.preventDefault(); var was = !!P, c = cur, mv = function (x) { if (cur === c) jump(at(x)); }, up = function () { document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up); if (was && cur === c) play(T); }; api.stop(); jump(at(e)); document.addEventListener('mousemove', mv); document.addEventListener('mouseup', up); };
    w.onkeydown = function (e) { var d = { ArrowLeft: -5, ArrowRight: 5 }[e.key]; if (d) { e.preventDefault(); var was = !!P; api.stop(); jump(Math.max(0, Math.min(cur.end - cur.base - 0.1, T + d))); if (was) play(T); } };
    $('#mList').onclick = function (e) {
      var r = e.target.closest('[data-r]'); if (!r) return; var x = rows(cur)[+r.dataset.r]; if (!x) return;
      if (e.target.closest('.sw')) { x.i.forEach(function (i) { cur.over[i] = !x.on; }); changed(); }
      else if (e.target.closest('.mp')) { if (P && P.row === x.a) return api.stop(); play(Math.max(0, x.a - 0.1), x.b + 0.2, x.a); }
    };
    marks(); list(); wave(); foot();
  }
  function marks() {
    document.querySelectorAll('#ba button').forEach(function (b) { b.setAttribute('aria-checked', String(b.dataset.s === side)); });
    document.querySelectorAll('#mWho button').forEach(function (b) { b.setAttribute('aria-checked', String(b.dataset.w === cur.who)); });
  }
  function list() {
    var r = rows(cur), h = '';
    if (cur.who === 'me') {
      if (cur.voice) h += '<div class="mem"><p>Zostawiłem osobę, która mówi tu najwięcej. Jeśli to Ty, zapamiętam Twój głos na następne razy.</p><button class="ghost small" id="mMem">Zapamiętaj mój głos</button></div>';
      h += r.length ? '<h3>Inne głosy <small>' + r.length + ' ' + pl(r.length, 'miejsce', 'miejsca', 'miejsc') + '</small></h3><p class="hint">Wokalista albo ktoś inny. Włącz, jeśli to jednak Ty.</p><ul class="rows">' + r.map(function (x, i) {
        return '<li class="row' + (x.on ? '' : ' off') + '" data-r="' + i + '"><button class="sw" role="switch" aria-checked="' + x.on + '" aria-label="Zostaw ten głos"></button><b data-raw>' + tc(cur.base + x.a) + '</b><span>' + (x.on ? 'zostaje' : 'wyciszone') + '</span><button class="cnt mp" title="Posłuchaj oryginału"><svg><use href="#play"/></svg><span data-raw>' + Math.max(1, Math.round(x.b - x.a)) + ' s</span></button></li>';
      }).join('') + '</ul>' : '<p class="hint">Poza Tobą nikogo tu nie słychać.</p>';
    } else h = '<p class="hint">Znika muzyka i śpiew w tle. Wokal bez podkładu może miejscami zostać.</p>';
    $('#mList').innerHTML = h;
    if ($('#mMem')) $('#mMem').onclick = function () { set.voice = cur.voice; D.segs.forEach(function (s) { s.voice = null; }); L.saveSet(); save(); list(); L.note('Głos zapamiętany na tym komputerze. Od teraz szukam właśnie Ciebie.'); };
  }
  function changed() { save(); marks(); list(); wave(); foot(); if (P && side === 'after') play(T); }
  /** Szare słupki to oryginał, rude to co z niego zostaje. */
  function wave() {
    var box = $('.mw'), cv = box && $('canvas', box); if (!cv || !box.clientWidth) return;
    var W = box.clientWidth, H = box.clientHeight, d = window.devicePixelRatio || 1, g = cv.getContext('2d'), b = cur.env.b, a = cur.env.a, n = b.length, gt = gates(cur), len = cur.end - cur.base, i, k, q, top = 60;
    cv.width = W * d; cv.height = H * d; g.scale(d, d); b.forEach(function (v) { if (v > top) top = v; });
    for (i = 0, q = 0; i < W; i += 3) {
      var p = Math.floor(i / W * n), z = Math.max(p + 1, Math.floor((i + 3) / W * n)), mb = 0, ma = 0, t = (i + 1.5) / W * len;
      for (k = p; k < z && k < n; k++) { if (b[k] > mb) mb = b[k]; if (a[k] > ma) ma = a[k]; }
      while (q < gt.length && gt[q].end <= t) q++;
      if (q < gt.length && gt[q].start <= t) ma = 0;
      var bar = function (v, c) { var h = Math.max(1, Math.min(1, v / top) * (H / 2 - 5)); g.fillStyle = c; g.fillRect(i, H / 2 - h, 2, h * 2); };
      bar(mb, '#41564e'); if (ma > top * 0.09) bar(Math.min(ma, mb), side === 'after' ? '#ff8d30' : '#8d6a4a');
    }
    head();
  }
  function head() { var h = $('.mw .head'); if (h && cur) h.style.left = T / (cur.end - cur.base) * 100 + '%'; $('#mClock').textContent = cur ? tc(cur.base + T) : ''; }
  function foot() {
    var on = onSeq(cur), same = cur.sig === sig(cur), ok = M.have(cur.k);
    $('#mAdd').textContent = on && same ? 'Wstawione' : on ? 'Zastosuj zmiany' : 'Wstaw na oś czasu'; $('#mAdd').disabled = on && same || !ok;
    $('#mUndo').hidden = !on; $('#mPlay').disabled = !ok;
    var h = '<svg><use href="#' + (P ? 'stop' : 'play') + '"/></svg><span>' + (P ? 'Zatrzymaj' : 'Odsłuch') + '</span>', b = $('#mPlay'); if (b._h !== h) { b.innerHTML = h; b._h = h; }
    if (!ok && !$('#mGone')) $('#mList').insertAdjacentHTML('afterbegin', '<p class="hint" id="mGone">Dźwięk tego fragmentu nie jest już zapisany. Żeby coś zmienić, usuń z niego muzykę jeszcze raz.</p>');
  }

  /* ---------- Odsłuch ---------- */
  function jump(t) { T = t; head(); }
  function flip(s) { if (side === s) return; side = s; marks(); wave(); if (P) play(T); }
  api.stop = function () { if (P) P.stop(); };
  async function play(from, to, row) {
    api.stop(); var c = cur; if (!c || !M.have(c.k)) return;
    if (!pcm) {
      if (loading) return; var my = loading = {}; $('#mPlay').disabled = true;
      try { var got = await load(c.k, c.end - c.base); if (loading === my && cur === c) pcm = got; } catch (e) { L.oops(e); } finally { if (loading === my) loading = null; }
      if (!pcm || cur !== c || L.busy() || set.tab !== 'mus') return; $('#mPlay').disabled = false;
    }
    var orig = side === 'before' || row !== undefined, me;
    me = window.LCPlay({ pcm: orig ? pcm.before : pcm.after, rate: pcm.rate, from: from, to: to || c.end - c.base, cuts: orig ? [] : gates(c), fade: FADE, tick: function (t) { if (P === me) { T = Math.min(t, c.end - c.base - 0.05); head(); } }, end: function () { if (P === me) { P = null; if (cur && document.body.dataset.state === 'work' && set.tab === 'mus') foot(); } } });
    me.row = row; P = me; foot();
  }
  $('#mPlay').onclick = function () { if (P) api.stop(); else play(T >= cur.end - cur.base - 0.3 ? 0 : T); };
  document.addEventListener('keydown', function (e) { if (set.tab !== 'mus' || !cur || L.busy() || !$('#sheet').hidden) return; if (e.key === ' ' && !/INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName)) { e.preventDefault(); $('#mPlay').click(); } if (e.key === 'Escape') api.stop(); });
  window.addEventListener('resize', function () { if (cur && set.tab === 'mus' && !L.busy()) wave(); });

  /* ---------- Oś czasu ---------- */
  async function off(s) { var n = await B.call('removeAudio', s.nodes), r = await B.call('undo', s.clips); s.nodes = []; s.clips = []; s.sig = ''; s.track = -1; save(); return { gone: !n, missing: r.missing }; }
  var WRONG = 'Masz otwartą inną sekwencję niż ta, z której pochodzi ten fragment.';
  async function put(force) {
    if (L.busy()) return; api.stop(); L.note(); await L.refresh();
    var s = cur, i = L.info(), j, cuts = null, msg = null;
    if (!i || !s || i.id !== D.id) return L.note(WRONG, { err: true });
    try {
      if (!force && (await B.call('layout', { tracks: s.tracks, start: s.base, end: s.end })) !== s.layout) return L.note('Montaż zmienił się od usuwania muzyki, więc głos może się rozjechać z obrazem.', { err: true, acts: [['Wstaw mimo to', function () { put(true); }]] });
      j = L.busy(E.job()); L.progress('Składam czysty głos', 0); L.drawSource();
      var f = E.capFile(i.project, i.name, 'wav', 'czysty głos', 'LisCut dźwięk'), sg = sig(s), had = onSeq(s);
      await M.mix(s.k, gates(s), f, j, function (x) { L.progress('Składam czysty głos', x); });
      L.progress('Wstawiam na oś czasu', null); cuts = await L.cutsOff(i.id);
      var rest = D.segs.filter(function (x) { return x !== s && onSeq(x) && meets(x, s.base, s.end) && share(x, s.tracks); }), old = s.nodes.slice();
      for (var k = 0; k < rest.length; k++) await off(rest[k]); // dwa czyste głosy w jednym miejscu słychać by było podwójnie
      if (s.clips.length) { await B.call('undo', s.clips); s.clips = []; }
      var r = await mute(s), bad = [], uniq = function (a) { return a.filter(function (x, q) { return a.indexOf(x) === q; }).join(', '); }; s.clips = r.clips;
      if (r.speed.length) bad.push('Klipy ze zmienioną prędkością trzeba najpierw zagnieździć (Nest): ' + uniq(r.speed) + '.');
      if (r.locked.length) bad.push('Zablokowane ścieżki: ' + uniq(r.locked) + '.');
      if (r.failed.length) bad.push('Nie udało się wyciszyć wszystkiego w: ' + uniq(r.failed) + '.');
      if (bad.length || !r.clips.length) { await off(s); msg = ['Nie wstawiłem czystego głosu, bo oryginał dalej byłby słyszalny.', { err: true, more: bad }]; return; }
      try { var p = await B.call('placeAudio', { file: f, start: s.base, end: s.end, old: old, after: Math.max.apply(0, s.tracks) }); }
      catch (e) { s.nodes = old; await off(s); throw e; }
      s.nodes = p.nodes; s.track = p.track; s.sig = sg; save();
      if (E.log) E.log('Czysty głos: ścieżka A' + (p.track + 1) + ', klipów ' + p.nodes.length + ', wyciszone klipy: ' + r.clips.length + ', zaokrąglone do klatek: ' + r.snapped);
      L.tracks()[p.track] = true; // Cenzura i Napisy mają słyszeć czysty głos
      msg = [(had ? 'Czysty głos zaktualizowany' : 'Czysty głos jest') + ' na ścieżce A' + (p.track + 1) + '. Oryginał jest w tym miejscu wyciszony.', { more: rest.length ? ['Zastąpił wcześniejszy fragment, który na niego zachodził.'] : [] }];
    } catch (e) {
      var m = { IMPORT: 'Premiere nie zaimportowało pliku z dźwiękiem.', ATRACK: 'Premiere nie dodało nowej ścieżki audio. Dodaj pustą ścieżkę stereo i spróbuj ponownie.', PLACE: 'Premiere nie wstawiło dźwięku. Plik czeka w projekcie, w koszu LisCut. Możesz go przeciągnąć na oś czasu.' }[e.code];
      if (m) msg = [m, { err: true }]; else L.oops(e);
    } finally { if (cuts) await cuts().catch(L.oops); if (j) { L.busy(null); draw(); L.drawSource(); L.refresh(); } if (msg) L.note(msg[0], msg[1]); }
  }
  $('#mAdd').onclick = function () { put(false); };
  $('#mUndo').onclick = async function () {
    if (L.busy()) return; api.stop(); L.note(); var cuts = null;
    try {
      var i = await B.call('info'); if (i.id !== D.id) return L.note(WRONG, { err: true });
      L.busy(E.job()); cuts = await L.cutsOff(i.id); var r = await off(cur); if (cuts) await cuts();
      L.note(r.missing ? 'Cofnięto. Klipów, których już nie ma w tym miejscu: ' + r.missing + '. Jeśli były pocięte po wyciszeniu, sprawdź ich głośność.' : 'Cofnięto. Oryginalny dźwięk gra jak wcześniej.', { err: !!r.missing });
    } catch (e) { L.oops(e); } finally { L.busy(null); foot(); L.drawSource(); L.refresh(); }
  };
  api.draw = draw;
  if (L.info()) api.open(L.info()); else if (set.tab === 'mus') draw();
})();
