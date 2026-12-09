/* LisCut – interfejs panelu. */
(function () {
  'use strict';
  var C = window.LCCore, B = window.LCBridge, E = null;
  var RATE = 16000, FADE = 0.008;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  var DEF = { lang: '', speech: '', wm: null, musWho: 'me', voice: [], kind: '', capStyle: {}, capCensor: 'mid', fav: [], myStyles: [], presets: [], capPreset: '', myFonts: [], gpuKnown: false, gpuLast: null, update: true, updFail: null, engine: 'local', model: 'turbo', gpu: false, elevenKey: '', groqKey: '', mild: false, pad: 0, keep: 50, preset: '', custom: [], masks: {} };
  var L = window.LC = {}; // wspólne rzeczy dla zakładki Napisy
  var set = {}, S = null, info = null, mode = 'io', tracks = {}, tracksFor = null, busy = null, sel = -1;

  /* ---------- Formatowanie ---------- */
  function tc(s) {
    s = Math.max(0, s); var h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = Math.floor(s % 60);
    return (h ? h + ':' + ('0' + m).slice(-2) : m) + ':' + ('0' + x).slice(-2);
  }
  function pl(n, a, b, c) { var d = n % 10, h = n % 100; return n === 1 ? a : d >= 2 && d <= 4 && (h < 12 || h > 14) ? b : c; }
  function dur(s) { s = Math.round(s); return s < 60 ? s + ' s' : Math.floor(s / 60) + ' min' + (s % 60 ? ' ' + (s % 60) + ' s' : ''); }
  function size(mb) { return mb >= 1000 ? (mb / 1000).toFixed(1).replace('.', set.lang === 'en' ? '.' : ',') + ' GB' : Math.round(mb) + ' MB'; }
  function marked(text, mask) {
    var sp = C.split(text), o = esc(sp.pre), open = false;
    for (var i = 0; i < sp.core.length; i++) {
      if (mask[i] && !open) { o += '<span class="m">'; open = true; }
      if (!mask[i] && open) { o += '</span>'; open = false; }
      o += esc(sp.core[i]);
    }
    return o + (open ? '</span>' : '') + esc(sp.post);
  }

  /* ---------- Komunikaty ---------- */
  var noteTimer;
  function note(msg, o) {
    o = o || {};
    var n = $('#note'); clearTimeout(noteTimer);
    if (!msg) { n.hidden = true; return; }
    n.className = o.err ? 'err' : ''; $('p', n).innerHTML = [msg].concat(o.more || []).map(function (x) { return x && x.raw ? '<span data-raw>' + esc(x.raw) + '</span> ' : '<span>' + esc(x) + '</span> '; }).join('');
    var a = $('.acts', n); a.innerHTML = '';
    (o.acts || []).forEach(function (x) {
      var b = document.createElement('button'); b.className = 'ghost small'; b.textContent = x[0];
      b.onclick = function () { note(); x[1](); }; a.appendChild(b);
    });
    n.hidden = false;
    if (!o.err && !o.acts) noteTimer = setTimeout(function () { n.hidden = true; }, 7000);
  }
  $('#note .icon').onclick = function () { note(); };
  function oops(e) {
    if (e && e.cancelled) return;
    if (e && e.code === 'NOSEQ') return note('Otwórz sekwencję na osi czasu i spróbuj ponownie.', { err: true });
    note(e && e.message ? e.message : String(e), { err: true });
  }

  /* ---------- Stan wyciszeń ---------- */
  function keyOf(i) { return S.keys[i]; }
  function isOn(i) {
    var o = S.over[i];
    if (o && o.on !== undefined) return o.on;
    return !!S.hits[i] && !S.off[keyOf(i)];
  }
  function maskOf(i) {
    var k = keyOf(i), o = S.over[i];
    if (o && o.mask) return C.parseMask(o.mask);
    if (set.masks[k] && set.masks[k].length === k.length) return C.parseMask(set.masks[k]);
    return S.hits[i] ? S.hits[i].mask : C.defaultMask(k);
  }
  function rangesOf(i) {
    var o = S.over[i];
    return o && o.ranges ? o.ranges : C.ranges(S.words[i], maskOf(i), set.pad / 1000, set.keep / 100);
  }
  /* Granice głosek mierzymy z dźwięku tylko dla wykreślonych słów. Kilka od razu, dużo w tle, żeby panel nie zamarł. */
  function unfit(x) { var r = []; if (x && x.pcm && window.LCGlos) for (var i = 0; i < x.words.length; i++) if (x.words[i].fit === undefined && (x.hits[i] || x.over[i] && x.over[i].on)) r.push(i); return r; }
  function fitOne(x, i) { try { window.LCGlos.fit(x.words, i, x.pcm, RATE, x.speech); } catch (e) { x.words[i].fit = null; } if (x.words[i].fit === undefined) x.words[i].fit = null; }
  async function fitAll(x, step, j) {
    var l = unfit(x), k = 0, t;
    while (k < l.length) { t = Date.now(); while (k < l.length && Date.now() - t < 25) fitOne(x, l[k++]); if (step) step(k / l.length); await new Promise(function (r) { setTimeout(r, 0); }); if (j) j.check(); }
    return l.length;
  }
  function fitSoon() {
    var x = S, l; if (!x || x.fitting || !(l = unfit(x)).length) return;
    if (l.length <= 4) return l.forEach(function (i) { fitOne(x, i); });
    x.fitting = fitAll(x).then(function () { x.fitting = null; if (S !== x) return; fitSoon(); save(); if (!busy && set.tab === 'cut' && document.body.dataset.state === 'work') { drawList(); drawFoot(); if (sel >= 0) drawInsp(); } });
  }
  function cuts() {
    var r = [];
    S.words.forEach(function (w, i) { if (isOn(i)) Array.prototype.push.apply(r, rangesOf(i)); });
    return C.merge(r, FADE * 2 + 0.005);
  }
  function signature() { return JSON.stringify(cuts().map(function (r) { return [Math.round(r.start * 1000), Math.round(r.end * 1000)]; })); }
  function rescan() { S.hits = C.scan(S.words, set.custom, { mild: set.mild, lang: S.speech }); }
  function edit(i, o) { S.over[i] = Object.assign({}, S.over[i], o); }

  var saveT, due = null;
  function flush() {
    clearTimeout(saveT); var s = due; due = null; if (!s) return;
    try { E.store.saveSession(s.id, { v: 1, words: s.words, over: s.over, off: s.off, base: s.base, end: s.end, tracks: s.tracks, only: s.only, layout: s.layout, applied: s.applied, sig: s.sig, speech: s.speech, fv: 3 }); } catch (e) { oops(e); }
  }
  /** Zapis z opóźnieniem pamięta, której analizy dotyczy: zmiana sekwencji ani zamknięcie panelu go nie gubią. */
  function save() { if (due && due !== S) flush(); due = S; clearTimeout(saveT); saveT = setTimeout(flush, 300); }
  window.addEventListener('beforeunload', flush);
  function saveSet() { try { E.store.saveSettings(set); } catch (e) { oops(e); } }
  function adopt(d, id, pcm) {
    S = { id: id, words: d.words, over: d.over || {}, off: d.off || {}, base: d.base, end: d.end, tracks: d.tracks, only: d.only || null, layout: d.layout, applied: d.applied || [], sig: d.sig || '', pcm: pcm, speech: d.speech || 'pl' };
    S.keys = S.words.map(function (w) { return C.key(w.text); });
    sel = -1; rescan();
  }

  /* ---------- Źródło ---------- */
  function span() {
    if (!info) return null;
    if (mode === 'all') return info.io.full > 0 ? { start: 0, end: info.io.full, whole: true } : null;
    if (mode === 'io') return info.io.end > info.io.start ? { start: info.io.start, end: info.io.end, whole: !info.io.set } : null;
    var s = info.selection.filter(function (c) { return tracks[c.track]; });
    if (!s.length) return null;
    return { start: Math.min.apply(0, s.map(function (c) { return c.start; })), end: Math.max.apply(0, s.map(function (c) { return c.end; })), only: s, setRange: true };
  }
  function drawSource() {
    document.querySelectorAll('#mode button').forEach(function (b) { b.setAttribute('aria-checked', String(b.dataset.mode === mode)); });
    var cap = set.tab === 'cap';
    var r = $('#range'), s = span();
    var t = $('#tracks'), own = set.tab === 'mus' && L.mus ? L.mus.tracks() : [], used = info ? info.tracks.filter(function (x) { return x.clips && own.indexOf(x.index) < 0; }) : [], lane = function (x) { return (lanes && lanes.id === info.id && lanes.audio[x.index]) || { index: x.index, name: x.name, clips: [], muted: x.muted }; }, at = $('.lanes', t) ? $('.lanes', t).scrollTop : 0;
    t.hidden = !used.length;
    t.innerHTML = used.length ? '<h3>' + (cap ? 'Z której ścieżki spisać mowę' : set.tab === 'mus' ? 'Na której ścieżce słychać muzykę' : 'Którą ścieżkę ocenzurować') + '</h3><div class="lanes" title="Kliknij, żeby włączyć lub wyłączyć ścieżkę. Dwuklik zostawia tylko ją.">' + used.map(function (x) { var l = lane(x); return window.LCLanes.row(l, { letter: 'A', total: info.io.full, range: s, on: tracks[x.index], note: l.muted ? 'wyciszona' : '' }); }).join('') + '</div>' : '';
    if (at) $('.lanes', t).scrollTop = at;
    if (!info) r.textContent = 'Otwórz sekwencję na osi czasu.';
    else if (!s) r.textContent = mode === 'sel' ? 'Zaznacz klipy z dźwiękiem na osi czasu.' : 'Sekwencja jest pusta.';
    else r.innerHTML = '<b>' + tc(s.start) + ' – ' + tc(s.end) + '</b><span data-raw>' + esc(info.name) + ', </span><span>' + (mode === 'io' && !info.io.set ? 'bez In i Out, biorę całość' : dur(s.end - s.start)) + '</span>';
    $('#bGo').disabled = !s || !!busy || !Object.keys(tracks).some(function (k) { return tracks[k] && own.indexOf(+k) < 0; });
    var done = set.tab === 'cut' && S && info && S.id === info.id;
    $('#bGo').textContent = set.tab === 'mus' ? 'Usuń muzykę' : cap ? (L.again && L.again() ? 'Analizuj ponownie' : 'Zrób napisy') : done ? 'Analizuj ponownie' : 'Analizuj';
    document.querySelectorAll('#speech button').forEach(function (b) { b.setAttribute('aria-checked', String(b.dataset.sp === set.speech)); });
    if (L.onSource) L.onSource();
    if (L.mus) L.mus.onSource();
    strip(); shell();
  }
  var LNG = { pl: 'Polski', en: 'Angielski', de: 'Niemiecki' }, redo = false, working = false;
  /** Co widać: wybór fragmentu, praca w toku albo gotowy wynik. Jedno miejsce decyduje o wszystkich częściach panelu. */
  function shell() {
    var t = set.tab, run = !!busy && (working || !!$('.prog')), st = t === 'home' ? 'home' : run ? 'run' : t === 'cut' ? (S && S.words.length && !redo ? 'work' : 'setup') : t === 'mus' ? (L.mus ? L.mus.state() : 'setup') : L.capState ? L.capState() : 'setup';
    document.body.dataset.state = st;
    $('#home').hidden = t !== 'home'; $('#source').hidden = $('#gofoot').hidden = st !== 'setup'; $('#strip').hidden = st !== 'work';
    $('#main').hidden = t !== 'cut' || st === 'setup'; $('#caps').hidden = t !== 'cap' || st === 'setup'; $('#mus').hidden = t !== 'mus' || st === 'setup';
    $('#foot').hidden = t !== 'cut' || st !== 'work'; $('#cfoot').hidden = t !== 'cap' || st !== 'work'; $('#mfoot').hidden = t !== 'mus' || st !== 'work';
    if (t !== 'cut' || st !== 'work') $('#insp').hidden = true;
  }
  /** Pasek nad wynikiem: z czego powstał i przycisk do nowej analizy. */
  function strip() {
    var mus = set.tab === 'mus', x = mus ? L.mus && L.mus.cur() : set.tab === 'cap' ? L.K && L.K() : S; if (!x) return;
    var h = '<b data-raw>' + tc(x.base) + ' – ' + tc(x.end) + '</b><span data-raw>' + x.tracks.map(function (t) { return 'A' + (t + 1); }).join(', ') + '</span>' + (mus ? '' : '<span>' + LNG[x.speech || 'pl'] + '</span>') + (set.tab === 'cap' ? '<div class="seg" id="kKind" role="radiogroup" aria-label="Rodzaj filmu">' + [['short', 'Krótki film'], ['long', 'Długi film']].map(function (k) { return '<button role="radio" data-kind="' + k[0] + '" aria-checked="' + (x.kind === k[0]) + '" title="' + k[1] + '" aria-label="' + k[1] + '"><i></i><span>' + k[1] + '</span></button>'; }).join('') + '</div>' : '') + '<button class="ghost small" id="kAgain">' + (mus ? 'Inny fragment' : 'Analizuj ponownie') + '</button>';
    if ($('#strip')._h !== h) { $('#strip').innerHTML = h; $('#strip')._h = h; }
  }
  $('#strip').onclick = function (e) { var kd = e.target.closest('[data-kind]'); if (kd && !busy) return L.turn(kd.dataset.kind); if (busy || !e.target.closest('#kAgain')) return; if (set.tab === 'cap') L.redo(true); else if (set.tab === 'mus') L.mus.leave(); else { stop(); note(); redo = true; draw(); drawSource(); refresh(); } };
  function keepHtml(back) { return '<h2>Nowa analiza nagrania</h2><p>' + (set.tab === 'cap' ? 'Wygląd napisów zostanie. Twoje poprawki tekstu zastąpi nowa transkrypcja.' : 'Nowa transkrypcja zastąpi obecną listę słów.') + '</p><button class="link" id="kKeep">' + back + '</button>'; }
  function drawPre() {
    if (set.tab !== 'cut') return;
    $('#pre').className = redo ? 'redo' : 'hero';
    $('#pre').innerHTML = redo ? keepHtml('Wróć do obecnego wyniku') : '<div class="big" aria-hidden="true" data-raw>' + marked(DEMO[set.speech], C.autoMask(DEMO[set.speech], set.speech)) + '</div><h2>Wycisz środek przekleństwa, zostaw początek i koniec</h2><p>Montaż zostaje nietknięty, zmienia się tylko głośność.</p>';
    if (redo) $('#kKeep').onclick = function () { redo = false; draw(); drawSource(); };
  }
  $('#tracks').onclick = function (e) {
    var b = e.target.closest('.lane'), k; if (!b || busy) return; k = +b.dataset.t;
    if (e.detail === 2) { tracks = {}; tracks[k] = true; } else tracks[k] = !tracks[k];
    drawSource(); if (S && set.tab === 'cut') drawFoot();
    b = $('#tracks .lane[data-t="' + k + '"]'); if (b) b.focus();
  };
  function picked() { return Object.keys(tracks).filter(function (k) { return tracks[k]; }).map(Number).sort(function (a, b) { return a - b; }); }
  /** Po analizie wybrano inne ścieżki niż te, z których powstała transkrypcja. */
  function moved() {
    var own = L.mus ? L.mus.tracks() : [], k = function (l) { return l.filter(function (t) { return own.indexOf(t) < 0; }).sort(function (a, b) { return a - b; }).join(); }; // ścieżka z czystym głosem to nie zmiana wyboru
    return !!S && !!info && S.id === info.id && picked().length > 0 && k(picked()) !== k(S.tracks);
  }
  /** Położenie klipów do rysunku ścieżek. Pytamy o nie tylko, gdy coś się zmieniło albo minęło trochę czasu. */
  var lanes = null, lanesFor = '', lanesAt = 0;
  function readLanes() {
    var k = info.id + '|' + info.io.full + '|' + info.tracks.map(function (t) { return t.clips + (t.muted ? 'm' : ''); }).join();
    if (k === lanesFor && Date.now() - lanesAt < 15000) return;
    lanesFor = k; lanesAt = Date.now(); var id = info.id;
    B.call('lanes', { skip: [] }).then(function (l) { l.id = id; lanes = l; if (info && info.id === id && !busy) drawSource(); }, function () { lanesFor = ''; });
  }
  var reading = null;
  function refresh() {
    if (busy) return Promise.resolve();
    if (reading) return reading;
    reading = B.call('info').then(function (i) {
      info = i;
      if (tracksFor !== i.id) {
        tracksFor = i.id; tracks = {};
        var s = i.tracks.filter(function (t) { return t.selected; });
        var live = i.tracks.filter(function (t) { return t.clips && !t.muted; }), voice = live.filter(function (t) { return !t.music; });
        (s.length ? s : voice.length ? voice : live).forEach(function (t) { tracks[t.index] = true; });
        if (!S || S.id !== i.id) openSession(i.id);
        if (L.onSequence) L.onSequence(i);
        if (L.mus) L.mus.open(i);
      }
      readLanes();
    }, function (e) { info = null; if (e.code !== 'NOSEQ') throw e; }).then(function () { reading = null; drawSource(); }, function (e) { reading = null; drawSource(); oops(e); });
    return reading;
  }
  /** Zapis analizy z brakami (np. po awarii dysku) lepiej pominąć, niż wywrócić panel. */
  function whole(d) { return Array.isArray(d.words) && d.words.length > 0 && Array.isArray(d.tracks) && isFinite(d.base) && isFinite(d.end) && Array.isArray(d.applied || []) && d.words.every(function (w) { return w && typeof w.text === 'string' && isFinite(w.start) && isFinite(w.end); }); }
  function openSession(id) {
    stop(); S = null; sel = -1; redo = false;
    var d = E.store.session(id);
    if (d && d.v === 1 && whole(d)) {
      if (d.fv !== 3) d.words.forEach(function (w) { delete w.fit; });   // pomiary starszą metodą liczymy od nowa
      adopt(d, id, null); var mine = S;
      E.store.audio(id).then(function (pcm) { if (S !== mine || !pcm) return; S.pcm = pcm; fitSoon(); if (!busy && set.tab === 'cut') { drawFoot(); if (sel >= 0) drawInsp(); } });
      d.tracks.forEach(function (t, k) { if (!k) tracks = {}; tracks[t] = true; });
    }
    draw();
  }
  $('#speech').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; set.speech = b.dataset.sp; saveSet(); drawPre(); drawSource(); };
  $('#mode').onclick = function (e) {
    var b = e.target.closest('button'); if (!b) return;
    mode = b.dataset.mode;
    if (mode === 'sel' && info && info.selection.length) { tracks = {}; info.selection.forEach(function (c) { tracks[c.track] = true; }); }
    drawSource(); refresh();
  };

  /* ---------- Analiza ---------- */
  function progress(title, frac, detail) {
    var m = set.tab === 'cap' ? $('#caps') : set.tab === 'mus' ? $('#mus') : $('#main'), p = $('.prog', m);
    if (!p) {
      m.innerHTML = '<div class="prog"><h2></h2><p></p><div class="tail" role="progressbar"><i></i></div><button class="ghost">Przerwij</button></div>';
      p = $('.prog', m); shell();
      $('button', p).onclick = function () { if (busy) busy.cancel(); };
    }
    $('h2', p).textContent = title; $('p', p).textContent = detail || '';
    var t = $('.tail', p); t.classList.toggle('wait', frac == null);
    $('i', t).style.width = (frac == null ? 34 : Math.max(0, Math.min(1, frac)) * 100) + '%';
    if (frac != null) t.setAttribute('aria-valuenow', Math.round(frac * 100)); else t.removeAttribute('aria-valuenow');
  }
  function short(c) { return c.replace(/\((R|TM)\)/gi, '').replace(/^(NVIDIA GeForce|NVIDIA|AMD) /, '').replace(/\s+(Graphics|Laptop GPU)$/, '').replace(/\s+/g, ' ').trim(); }
  function byText(b) { return (b.card ? 'Ostatnio liczyła karta ' + short(b.card) : 'Ostatnio liczył procesor') + ': ' + dur(b.of) + ' nagrania w ' + dur(Math.max(1, b.sec)) + '.'; }
  function keyMissing() { return (set.engine === 'eleven' && !set.elevenKey) || (set.engine === 'groq' && !set.groqKey); }

  /** Transkrypcja zakresu. Gdy obejmuje go wcześniejsza i montaż się nie zmienił, wynik jest od razu. */
  async function transcript(s, trk, fresh, j) {
    var same = function (a, b) { return a.slice().sort().join() === b.slice().sort().join(); }, src = [S, L.K && L.K()].filter(function (x) { return x && x.id === info.id && x.pcm && x.words.length && (x.speech || 'pl') === set.speech; });
    for (var k = 0; k < src.length && !fresh; k++) {
      var x = src[k];
      if (s.start < x.base - 0.02 || s.end > x.end + 0.02 || !same(trk, x.tracks) || (x.only && JSON.stringify(x.only) !== JSON.stringify(s.only))) continue;
      if ((await B.call('layout', { tracks: x.tracks, start: x.base, end: x.end })) !== x.layout) continue;
      var d = Math.max(0, s.start - x.base), e = s.end - x.base;   // granice głosek (fit) liczymy od nowa, bo czasy się przesuwają
      return {
        reused: true, pcm: x.pcm.subarray(Math.round(d * RATE), Math.round(e * RATE)), // widok, nie kopia: dwie godziny dźwięku to ponad 200 MB
        words: C.ghosts(x.raw || x.words).filter(function (w) { var m = (w.start + w.end) / 2; return m >= d && m <= e; }).map(function (w) { return Object.assign({}, w, { fit: undefined, start: Math.max(0, w.start - d), end: w.end - d, anchors: w.anchors ? w.anchors.map(function (a) { return { n: a.n, start: a.start - d, end: a.end - d }; }) : undefined }); })
      };
    }
    var preset = set.preset || E.findPreset(info.app);
    if (!preset) throw Object.assign(new Error('preset'), { code: 'PRESET' });
    var wav = E.TMP + (E.WIN ? '\\' : '/') + 'export_' + Date.now() + '.wav', hadCuts = S && S.id === info.id && S.applied.length;
    try {
      if (set.engine === 'local') {
        progress('Przygotowuję transkrypcję', null);
        await E.installLocal(set, j, function (t, f, got, total) { progress(t, f, size(got / 1e6) + ' z ' + size(total / 1e6)); });
      }
      if (hadCuts) await cutOff();
      progress('Pobieram dźwięk z osi czasu', null, 'Premiere na chwilę się zatrzyma');
      await new Promise(function (r) { setTimeout(r, 60); });
      try {
        await B.call('exportAudio', { out: wav, preset: preset, start: s.start, end: s.end, whole: !!s.whole, setRange: !!s.setRange, tracks: trk })
          .catch(function (e) { if (e.code === 'EXPORT') throw new Error('Premiere nie wyeksportowało dźwięku (' + e.message + '). W ustawieniach możesz wskazać inny preset WAV.'); throw e; });
      } finally {
        if (hadCuts) { // przywróć wyciszenia zdjęte na czas eksportu
          if (set.tab === 'cap') S.applied = (await cutOn()).clips;
          else S.sig = '';
          save();
        }
      }
      j.check();
      var pcm = await E.loadWav(wav, function (f) { progress('Wczytuję dźwięk', f); });
      j.check();
      var t0 = Date.now();
      var title = 'Słucham i spisuję', f0 = set.engine === 'local' ? 0 : null;
      progress(title, f0, dur(pcm.length / RATE) + ' nagrania');
      var r = await E.transcribe(pcm, set, j, function (f) {
        var left = f > 0.05 ? (Date.now() - t0) / f * (1 - f) / 1000 : 0;
        progress(title, set.engine === 'eleven' && f >= 0.39 ? null : f, left > 4 ? 'Zostało około ' + dur(left) : dur(pcm.length / RATE) + ' nagrania');
      }, function (card, why, check) { t0 = Date.now(); title = check ? 'Sprawdzam kartę ' + short(card) : card ? 'Słucham i spisuję na ' + short(card) : why ? 'Karta nie dała rady, liczy procesor' : 'Słucham i spisuję'; progress(title, check ? null : f0, why || dur(pcm.length / RATE) + ' nagrania'); });
      if (r.by) { set.gpuLast = r.by; saveSet(); }
      var words = r.words;
      if (s.only) words = words.filter(function (w) { var m = s.start + (w.start + w.end) / 2; return s.only.some(function (c) { return m >= c.start && m <= c.end; }); });
      return { words: words, pcm: pcm, notice: r.notice, by: r.by, took: (Date.now() - t0) / 1000 };
    } finally { B.removeFile(wav); }
  }

  /** Wspólny przebieg dla obu zakładek: sprawdzenia, pasek postępu, zapis wyniku. */
  var starting = false;
  async function analyze(confirmed, fresh) { if (starting) return; starting = true; try { await analyzeNow(confirmed, fresh, function () { starting = false; }); } finally { starting = false; } }
  async function analyzeNow(confirmed, fresh, begun) {
    var cap = set.tab === 'cap'; fresh = !!fresh || cap && L.again();
    note(); stop();
    await refresh();
    var s = span(); if (!s || busy) return;
    if (keyMissing()) { setG = '0'; settings(); return note('Wklej klucz API albo wybierz transkrypcję na tym komputerze.', { err: true }); }
    if (set.engine === 'local' && !confirmed) {
      if (E.WIN && !set.gpuKnown) await fitGpu();
      var st = E.localStatus(set);
      if (st.manual) return note('Na Macu zainstaluj najpierw Whisper. Otwórz Terminal i wpisz: brew install whisper-cpp', { err: true });
      if (!st.ready) return firstRun(fresh);
    }
    var trk = picked(), id = info.id, j = busy = E.job(); begun(); working = true; drawSource();
    try {
      var r = await transcript(s, trk, fresh || !cap && S && S.id === id, j);
      var lay = await B.call('layout', { tracks: trk, start: s.start, end: s.end });
      var d = { words: r.words, base: s.start, end: s.end, tracks: trk, only: s.only || null, layout: lay, speech: set.speech };
      if (!r.words.length) note('W tym fragmencie nie słychać mowy. Sprawdź zakres i wybrane ścieżki.', { err: true });
      else if (r.by && r.by.why) note(r.by.card ? 'Karta policzyła tylko część nagrania, resztę procesor.' : 'Karta graficzna nie zadziałała, więc policzył to procesor.', { err: true, more: [r.by.why].concat(r.notice || []), acts: [['Licz zawsze na procesorze', function () { set.gpu = false; saveSet(); }], ['Pokaż dziennik', E.openLog]] });
      else if (r.notice) note(r.notice);
      else if (r.by && r.by.card) note(byText(r.by));
      else if (r.reused) note('Użyłem gotowej transkrypcji tego fragmentu.');
      if (cap) { if (r.words.length) L.create(d, r.pcm); } else { redo = !r.words.length && redo; if (r.words.length || !S) adopt(d, id, r.pcm); await fitAll(S, function (f) { progress('Dopasowuję cięcia do głosu', f); }, j); E.store.saveAudio(id, r.pcm); save(); }
    } catch (e) {
      if (e.code === 'PRESET') note('Nie widzę w Premiere presetu WAV. Wskaż dowolny preset eksportu WAV (plik .epr).', { err: true, acts: [['Wskaż preset', pickPreset]] });
      else oops(e);
    }
    finally { busy = null; working = false; draw(); drawSource(); if (L.draw) L.draw(); }
  }
  $('#bGo').onclick = function () { if (set.tab === 'mus') L.mus.go(); else analyze(false); };

  /** Jednorazowy dobór do komputera: mocna karta liczy sama, przy słabej lub wbudowanej zostaje procesor. */
  async function fitGpu() {
    var g = await E.gpu();
    if (!set.gpuKnown) { set.gpu = g.use; set.gpuKnown = true; saveSet(); }
    return g;
  }
  async function firstRun(fresh) {
    var g = await fitGpu(), card = g.name;
    var st = E.localStatus(set), upd = st.need.indexOf('model') < 0;
    sheet('<div class="first"><svg class="logo"><use href="#fox"/></svg><h2>' + (upd && card && set.gpu ? 'Nowa obsługa karty graficznej' : upd ? 'Szybszy silnik transkrypcji' : 'Pierwsze uruchomienie') + '</h2>' +
      '<p>' + (upd && card && set.gpu ? 'Mowę spisze karta zamiast procesora. Model, który już masz, zostaje.' : upd ? 'Ta wersja spisuje mowę znacznie szybciej. Model, który już masz, zostaje.' : 'LisCut spisuje mowę na Twoim komputerze, bez wysyłania nagrań w sieć.') + ' Trzeba jednorazowo pobrać <b id="fMb"></b>.</p>' +
      (card ? '<button class="chk" id="fGpu"><span class="sw" role="switch"></span><span>Licz na karcie ' + esc(short(card)) + '<small>' + (g.use ? 'Najszybciej. Bez tego liczy procesor.' : 'Ta karta może być wolniejsza od procesora.') + '</small></span></button>' : '') +
      '<button class="primary" id="fGo">Pobierz i zacznij</button><button class="link" id="fAlt">Wolę usługę online z kluczem API</button><button class="link" id="fNo">Wróć</button></div>');
    var upd2 = function () { $('#fMb').textContent = size(E.localStatus(set).mb); if (card) $('#fGpu .sw').setAttribute('aria-checked', String(set.gpu)); };
    upd2();
    if (card) $('#fGpu').onclick = function () { set.gpu = !set.gpu; saveSet(); upd2(); };
    $('#fGo').onclick = function () { closeSheet(); analyze(true, fresh); };
    $('#fAlt').onclick = settings; $('#fNo').onclick = closeSheet;
  }

  var moving = false;
  function wmOpen() { return document.body.classList.contains('wm'); }
  function setTab(t) {
    stop(); note(); if (L.stop) L.stop(); if (L.mus) L.mus.stop();
    if (wmOpen()) closeSheet();
    set.tab = t; redo = false; tabs(); draw(); drawSource(); if (L.draw) L.draw(); if (L.mus) L.mus.draw();
    if (t !== 'home') refresh();
  }
  function tabs() {
    document.body.dataset.tab = set.tab; var now = wmOpen() ? 'wm' : set.tab;
    document.querySelectorAll('#nav button').forEach(function (b) { if (b.dataset.go === now) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  }
  $('#nav').onclick = function (e) {
    var b = e.target.closest('button'), t = b && b.dataset.go; if (!b || busy || moving) return;
    if (t === 'wm') { if (!wmOpen()) L.openWm(); } else if (t !== set.tab) setTab(t); else if (wmOpen()) closeSheet();
  };
  /** Przejście: lisi ogon zamiata panel, a widok zmienia się, gdy wszystko zasłania. */
  function go(t) {
    if (busy || moving || t === set.tab && !(t === 'home' && wmOpen())) return;
    var w = $('#wipe'), back = t === 'home';
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !w.animate) return t === 'wm' ? L.openWm() : setTab(t);
    moving = true; w.hidden = false;
    var f = back ? 'scaleX(-1) ' : '', D = 780;
    var an = w.animate([{ transform: f + 'translateX(-101%)' }, { transform: f + 'translateX(-29%)', offset: 0.42, easing: 'linear' }, { transform: f + 'translateX(-17%)', offset: 0.6, easing: 'cubic-bezier(.4,.2,.9,.6)' }, { transform: f + 'translateX(42%)' }], { duration: D, easing: 'cubic-bezier(.2,.6,.4,1)' });
    setTimeout(function () { if (t === 'wm') L.openWm(); else setTab(t); }, D * 0.5);
    an.onfinish = an.oncancel = function () { w.hidden = true; moving = false; };
  }
  $('#bHome').onclick = function () { go('home'); };

  /* ---------- Widok główny ---------- */
  function draw() {
    var m = $('#main');
    if (busy) return;
    if (set.tab !== 'cut') return shell();
    drawPre(); shell();
    if (document.body.dataset.state !== 'work') { m.innerHTML = ''; wordEls = []; return; }
    m.innerHTML = '<div class="seg" id="view" role="tablist"><button role="tab" data-v="list"><span>Przekleństwa</span><i id="vN" data-raw></i></button><button role="tab" data-v="text">Transkrypcja</button></div>' +
      '<div class="two"><section class="block" id="swears"></section><section class="block" id="script"><h2>Transkrypcja</h2><p class="hint">Kliknij słowo, żeby je wykreślić lub przywrócić.</p><div id="text" data-raw tabindex="0" aria-label="Transkrypcja"></div></section></div>';
    $('#view').onclick = function (e) { var b = e.target.closest('button'); if (b) look(b.dataset.v); }; look(side);
    drawList(); drawText(); drawFoot(); drawInsp();
  }

  // na wąskim panelu widać listę albo transkrypcję, na szerokim obie naraz
  var side = 'list';
  function look(v) {
    side = v; var t = $('.two'); if (!t) return; t.dataset.v = v;
    document.querySelectorAll('#view button').forEach(function (b) { b.setAttribute('aria-selected', String(b.dataset.v === v)); });
    if (v === 'text' && sel >= 0 && wordEls[sel]) wordEls[sel].scrollIntoView({ block: 'center' });
  }
  var DEMO = { pl: 'kurwa', en: 'bullshit', de: 'scheiße' };
  function groups() {
    var g = {}, order = [];
    S.words.forEach(function (w, i) {
      var o = S.over[i];
      if (!S.hits[i] && !(o && o.on)) return;
      var k = keyOf(i);
      if (!g[k]) { g[k] = { key: k, idx: [], on: 0 }; order.push(g[k]); }
      g[k].idx.push(i); if (isOn(i)) g[k].on++;
    });
    return order.sort(function (a, b) { return b.idx.length - a.idx.length || a.idx[0] - b.idx[0]; });
  }
  function letsHtml(k, mask) {
    return k.split('').map(function (c, i) { return '<b data-l="' + i + '" class="' + (mask[i] ? 'on' + (mask[i + 1] ? '' : ' z') : '') + '">' + esc(c) + '</b>'; }).join('');
  }
  /** Miejsca, w których słowo nie zgadza się z tym, co słychać. Obejrzane i poprawione ręcznie już się nie liczą. */
  function shaky(i) { var f = S.words[i].fit, o = S.over[i]; return isOn(i) && f !== undefined && (!f || f.q > 1.5) && !(o && (o.ranges || o.seen)); }
  function doubts() { var r = []; for (var i = 0; i < S.words.length; i++) if (shaky(i)) r.push(i); return r; }
  function drawList() {
    var el = $('#swears'); if (!el) return;
    var keep = $('#newWord') ? $('#newWord').value : '', g = groups(), doubt = [], focus = document.activeElement && document.activeElement.id === 'newWord';
    var n = g.reduce(function (a, x) { return a + x.on; }, 0);
    var chips = set.custom.map(function (c, i) {
      var cnt = S.hits.filter(function (h) { return h && h.custom === c.text; }).length;
      return '<span class="chip"><b data-raw>' + esc(c.text) + '</b><button data-forms="' + i + '" title="Kliknij, żeby zmienić">' + (c.forms ? 'z odmianą' : 'dokładnie tak') + (cnt ? '' : ', nie pada') + '</button><button data-del="' + i + '" aria-label="Usuń ' + esc(c.text) + '"><svg><use href="#x"/></svg></button></span>';
    }).join('');
    $('#vN').textContent = n || '';
    el.innerHTML = '<h2>Przekleństwa <small>' + (n ? n + ' ' + pl(n, 'miejsce', 'miejsca', 'miejsc') + ' do wyciszenia' : 'nic do wyciszenia') + '</small></h2>' +
      '<form class="add"><input type="text" id="newWord" placeholder="Dopisz swoje słowo lub zwrot" maxlength="60" aria-label="Dopisz słowo"><button class="ghost">Dodaj</button></form>' +
      (chips ? '<div class="mine">' + chips + '</div>' : '') +
      (S.fitting || !(doubt = doubts()).length ? '' : '<button id="unsure"><b data-raw>' + doubt.length + '</b><span>Sprawdź niepewne miejsca</span></button>') +
      '<ul class="rows">' + g.map(function (x) {
        return '<li class="row' + (x.on ? '' : ' off') + '" data-k="' + esc(x.key) + '"><button class="sw" role="switch" aria-checked="' + !!x.on + '" aria-label="Wycisz ' + esc(x.key) + '"></button>' +
          '<span class="lets" data-raw>' + letsHtml(x.key, maskOf(x.idx[0])) + '</span>' +
          '<button class="cnt" title="Przejdź do kolejnego miejsca">' + (x.on < x.idx.length && x.on ? x.on + ' z ' : '') + x.idx.length + '×</button></li>';
      }).join('') + '</ul>' +
      (g.length ? '<p class="hint">Kliknij litery, żeby zmienić, która część słowa ma zniknąć.</p>' : '<p class="hint">Nie słychać tu przekleństw. Dopisz własne słowo albo kliknij je w transkrypcji.</p>');
    $('#newWord').value = keep; if (focus) $('#newWord').focus();
    $('.add', el).onsubmit = function (e) { e.preventDefault(); addWord(); };
    if ($('#unsure')) $('#unsure').onclick = function () { var i = doubt[0]; select(i, true); S.over[i] = Object.assign({}, S.over[i], { seen: true }); save(); drawList(); playWord(); };
  }
  function addWord() {
    var inp = $('#newWord'), t = inp.value.split(/\s+/).map(C.key).filter(Boolean).join(' ');
    if (!t) return;
    inp.value = '';
    if (!set.custom.some(function (c) { return c.text === t; })) set.custom.push({ text: t, forms: t.length >= 5 });
    saveSet();
    rescan();
    var n = 0;
    S.hits.forEach(function (h, i) {
      if (!h || h.custom !== t) return;
      n++; delete S.off[keyOf(i)]; if (S.over[i] && S.over[i].on === false) delete S.over[i].on;
    });
    note(n ? '„' + t + '” wykreślone w ' + n + ' ' + pl(n, 'miejscu', 'miejscach', 'miejscach') + '.' : '„' + t + '” nie pada w tym nagraniu. Zostaje na liście na przyszłość.');
    changed();
  }
  /** only: numery słów, które mogły się zmienić. Bez tego odświeżamy całą transkrypcję. */
  function changed(only) { fitSoon(); drawList(); if (only) only.forEach(paintWord); else paintAll(); drawFoot(); drawInsp(); save(); }
  function sameKey(k) { var r = []; S.keys.forEach(function (x, i) { if (x === k) r.push(i); }); return r; }

  // malowanie liter: kliknięcie lub przeciągnięcie
  var paint = null;
  document.addEventListener('mousedown', function (e) {
    var b = e.target.closest && e.target.closest('.lets b'); if (!b) return;
    e.preventDefault();
    var row = b.closest('.row');
    paint = { box: b.parentNode, key: row ? row.dataset.k : null, v: !b.classList.contains('on') };
    paintLetter(b);
  });
  document.addEventListener('mouseover', function (e) { if (paint && e.target.parentNode === paint.box) paintLetter(e.target); });
  document.addEventListener('mouseup', function () {
    if (!paint) return;
    var p = paint; paint = null;
    var m = Array.prototype.map.call(p.box.children, function (b) { return b.classList.contains('on'); });
    if (m.some(Boolean)) {
      if (p.key) {
        set.masks[p.key] = C.maskStr(m); saveSet();
        S.words.forEach(function (w, i) { if (keyOf(i) === p.key && S.over[i]) { delete S.over[i].mask; delete S.over[i].ranges; } });
      } else { edit(sel, { mask: C.maskStr(m), on: true }); delete S.over[sel].ranges; }
    }
    changed();
  });
  function paintLetter(b) {
    b.classList.toggle('on', paint.v);
    var k = paint.box.children;
    for (var i = 0; i < k.length; i++) k[i].classList.toggle('z', k[i].classList.contains('on') && !(k[i + 1] && k[i + 1].classList.contains('on')));
  }

  $('#main').addEventListener('click', function (e) {
    var t = e.target, b;
    if ((b = t.closest('.sw'))) {
      var k = b.closest('.row').dataset.k, on = b.getAttribute('aria-checked') !== 'true';
      S.words.forEach(function (w, i) {
        if (keyOf(i) !== k) return;
        if (S.over[i]) delete S.over[i].on;
        if (!S.hits[i]) edit(i, { on: on });
      });
      if (on) delete S.off[k]; else S.off[k] = 1;
      if (!on) S.words.forEach(function (w, i) { if (keyOf(i) === k && !S.hits[i]) delete S.over[i]; });
      changed(sameKey(k));
      var again = document.querySelector('.row[data-k="' + (window.CSS && CSS.escape ? CSS.escape(k) : k) + '"] .sw'); if (again) again.focus();
    } else if ((b = t.closest('.cnt'))) {
      var key = b.closest('.row').dataset.k, idx = groups().filter(function (x) { return x.key === key; })[0].idx;
      var next = idx.filter(function (i) { return i > sel; })[0]; if (next === undefined) next = idx[0];
      select(next, true); playWord();
    } else if ((b = t.closest('[data-del]'))) { set.custom.splice(+b.dataset.del, 1); saveSet(); rescan(); changed(); }
    else if ((b = t.closest('[data-forms]'))) { var c = set.custom[+b.dataset.forms]; c.forms = !c.forms; saveSet(); rescan(); changed(); }
    else if ((b = t.closest('.w'))) { var i = +b.dataset.i; select(i); toggle(i); }
    else if ((b = t.closest('time'))) { if (S.pcm) play(S.words[+b.dataset.i].start, S.pcm.length / RATE); }
  });
  $('#main').addEventListener('contextmenu', function (e) { var b = e.target.closest('.w'); if (b) { e.preventDefault(); select(+b.dataset.i); playWord(); } });
  $('#main').addEventListener('keydown', function (e) {
    if (e.target.id !== 'text') return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); select(Math.max(0, Math.min(S.words.length - 1, sel + (e.key === 'ArrowRight' ? 1 : -1))), true); }
    if ((e.key === ' ' || e.key === 'Enter') && sel >= 0) { e.preventDefault(); toggle(sel); }
  });
  function toggle(i) { edit(i, { on: !isOn(i) }); changed([i]); }

  var wordEls = [];
  function drawText() {
    var h = '', open = false, n = 0;
    S.words.forEach(function (w, i) {
      var gap = i ? w.start - S.words[i - 1].end : 9;
      if (!open || (w.seg && n >= 14) || gap > 2 || n > 70) {
        h += (open ? '</p></div>' : '') + '<div class="para"><time data-i="' + i + '" title="Odtwórz od tego miejsca">' + tc(S.base + w.start) + '</time><p>'; open = true; n = 0;
      }
      n++;
      h += '<span class="w" data-i="' + i + '"></span> ';
    });
    $('#text').innerHTML = h + (open ? '</p></div>' : '');
    wordEls = Array.prototype.slice.call(document.querySelectorAll('#text .w'));
    paintAll();
  }
  function paintWord(i) {
    var el = wordEls[i], on = isOn(i), cls = 'w' + (on ? ' c' : '') + (S.hits[i] ? ' ai' : '') + (i === sel ? ' s' : '');
    var html = on ? marked(S.words[i].text, maskOf(i)) : esc(S.words[i].text);
    if (el.className !== cls) el.className = cls;
    if (el._h !== html) { el.innerHTML = html; el._h = html; }
  }
  function paintAll() { for (var i = 0; i < wordEls.length; i++) paintWord(i); }
  function select(i, scroll) {
    var old = sel; sel = i;
    if (old >= 0 && wordEls[old]) paintWord(old);
    paintWord(i);
    if (scroll) wordEls[i].scrollIntoView({ block: 'center' });
    drawInsp();
  }

  function drawFoot() {
    var n = cuts().length, has = S.applied.length > 0, dirty = signature() !== S.sig || moved();
    var b = $('#bApply');
    b.textContent = has && !dirty ? 'Wyciszone' : has ? 'Zastosuj zmiany' : n ? 'Wycisz ' + n + ' ' + pl(n, 'miejsce', 'miejsca', 'miejsc') : 'Wycisz';
    b.disabled = has ? !dirty : !n;
    $('#bUndo').hidden = !has;
    $('#bPlay').disabled = !S.pcm;
  }

  /* ---------- Wybrane słowo: fala i uchwyty ---------- */
  var view = null;
  function drawInsp() {
    var el = $('#insp');
    if (sel < 0 || !S || document.body.dataset.state !== 'work') { el.hidden = true; return; }
    var w = S.words[sel], on = isOn(sel), m = on ? maskOf(sel) : S.keys[sel].split('').map(function () { return false; });
    el.hidden = false;
    var manual = S.over[sel] && (S.over[sel].ranges || S.over[sel].mask);
    el.innerHTML = '<div class="ih"><span class="lets" data-raw>' + letsHtml(S.keys[sel], m) + '</span>' +
      '<button class="ghost small" id="iPlay"' + (S.pcm ? '' : ' disabled') + '><svg><use href="#play"/></svg>Posłuchaj</button><button class="icon" id="iX" aria-label="Zamknij"><svg><use href="#x"/></svg></button></div>' +
      (S.pcm ? '<div class="wave"><canvas></canvas></div>' : '') +
      (on && !(S.over[sel] && S.over[sel].ranges) && w.fit !== undefined && (!w.fit || w.fit.q > 1.5) ? '<p class="hint">To słowo słabo słychać, więc cięcie może być obok. Posłuchaj i w razie czego przesuń krawędzie.</p>' : '') +
      '<div class="ia"><button class="ghost small" id="iAll">Wycisz całe słowo</button><button class="ghost small" id="iSeek">Pokaż na osi czasu</button>' + (manual ? '<button class="ghost small" id="iAuto">Przywróć automatyczne</button>' : '') + '</div>';
    $('#iPlay').onclick = playWord;
    $('#iX').onclick = function () { var o = sel; sel = -1; paintWord(o); drawInsp(); };
    $('#iAll').onclick = function () { edit(sel, { on: true, mask: S.keys[sel].replace(/[\s\S]/g, '1') }); delete S.over[sel].ranges; changed([sel]); };
    $('#iSeek').onclick = function () { B.call('seek', S.base + heard(w).a).catch(oops); };
    if (manual) $('#iAuto').onclick = function () { delete S.over[sel].ranges; delete S.over[sel].mask; changed([sel]); };
    if (S.pcm) wave();
  }
  /** Gdzie słowo naprawdę słychać: zmierzone z dźwięku, a bez pomiaru czas z Whispera. */
  function heard(w) { return C.fitted(w) ? { a: w.fit.t[0], b: w.fit.t[w.fit.t.length - 1] } : { a: w.start, b: w.end }; }
  function wave() {
    var box = $('#insp .wave'), cv = $('canvas', box), w = S.words[sel], r = rangesOf(sel), W = box.clientWidth, H = 74, dpr = window.devicePixelRatio || 1;
    var total = S.pcm.length / RATE, hw = heard(w), a = Math.max(0, Math.min(hw.a, r[0].start) - 0.3), z = Math.min(total, Math.max(hw.b, r[r.length - 1].end) + 0.3);
    if (view && view.sel === sel && view.drag) { a = view.a; z = view.z; }
    view = { sel: sel, a: a, z: z, W: W, drag: view && view.drag };
    cv.width = W * dpr; cv.height = H * dpr;
    var g = cv.getContext('2d'); g.scale(dpr, dpr);
    var x = function (t) { return (t - a) / (z - a) * W; }, peak = 800, i, p, q, hi;
    for (p = Math.floor(a * RATE); p < z * RATE; p += 3) peak = Math.max(peak, Math.abs(S.pcm[p] || 0));
    var mid = 28, cut = isOn(sel) ? r : [];
    for (i = 0; i < W; i += 2) {
      var t = a + (i + 1) / W * (z - a); p = Math.floor((a + i / W * (z - a)) * RATE); q = Math.floor((a + (i + 2) / W * (z - a)) * RATE); hi = 0;
      for (; p < q; p++) hi = Math.max(hi, Math.abs(S.pcm[p] || 0));
      var hh = Math.max(1, hi / peak * 25), inside = t >= hw.a && t <= hw.b;
      g.fillStyle = cut.some(function (c) { return t > c.start && t < c.end; }) ? '#ff8d30' : inside ? '#f2f0e6' : '#5f776d';
      g.fillRect(i, mid - hh, 1.4, hh * 2);
    }
    // litery pod falą, każda w swoim miejscu w czasie
    var lt = C.letterTimes(w), key = S.keys[sel], mk = maskOf(sel);
    g.font = '600 12px Gabarito'; g.textAlign = 'center';
    for (i = 0; i < key.length; i++) { g.fillStyle = isOn(sel) && mk[i] ? '#ff8d30' : '#a5b8ae'; g.fillText(key[i], x((lt[i] + lt[i + 1]) / 2), H - 5); }
    Array.prototype.slice.call(box.querySelectorAll('.cut')).forEach(function (c) { c.remove(); });
    cut.forEach(function (c, k) {
      var d = document.createElement('div'); d.className = 'cut'; d.dataset.k = k;
      d.style.left = x(c.start) + 'px'; d.style.width = Math.max(4, x(c.end) - x(c.start)) + 'px'; d.innerHTML = '<i data-e="start"></i><i data-e="end"></i>';
      box.appendChild(d);
    });
  }
  $('#insp').addEventListener('mousedown', function (e) {
    var c = e.target.closest('.cut'); if (!c || e.target.closest('.lets')) return;
    e.preventDefault();
    var k = +c.dataset.k, edge = e.target.dataset.e, r0 = rangesOf(sel).map(function (r) { return { start: r.start, end: r.end }; }), x0 = e.clientX, idx = sel;
    view.drag = true;
    var mv = function (ev) {
      var d = (ev.clientX - x0) / view.W * (view.z - view.a), r = r0.map(function (q) { return { start: q.start, end: q.end }; });
      if (edge !== 'end') r[k].start = Math.max(view.a, Math.min(edge ? r0[k].end - 0.02 : view.z, r0[k].start + d));
      if (edge !== 'start') r[k].end = Math.min(view.z, Math.max(edge ? r0[k].start + 0.02 : r[k].start + 0.02, r0[k].end + d));
      edit(idx, { ranges: r, on: true }); wave();
    };
    var up = function () { document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up); view.drag = false; if (S.over[idx] && S.over[idx].ranges) { changed([idx]); playWord(); } };
    document.addEventListener('mousemove', mv); document.addEventListener('mouseup', up);
  });
  window.addEventListener('resize', function () { if (S && sel >= 0 && S.pcm && !$('#insp').hidden) wave(); });

  /* ---------- Odsłuch z cenzurą ---------- */
  var P = null, nowI = -1;
  function play(from, to) {
    stop(); if (!S || !S.pcm) return;
    nowI = -1;
    var long = to - from > 3;
    P = window.LCPlay({ pcm: S.pcm, rate: RATE, from: from, to: to, cuts: cuts(), fade: FADE, tick: function (t) { tick(t, long); }, end: ended });
    setPlay(true);
  }
  function tick(t, long) {
    $('#clock').textContent = tc(S.base + t);
    for (var i = Math.max(0, nowI); i < S.words.length && S.words[i].end < t; i++);
    if (i < S.words.length && S.words[i].start > t) i = -1;
    if (i !== nowI && i !== -1 && i < wordEls.length) {
      if (nowI >= 0) wordEls[nowI].classList.remove('now');
      wordEls[i].classList.add('now'); nowI = i;
      if (long) {
        var r = wordEls[i].getBoundingClientRect(), sc = wordEls[i].closest('.block'), m = getComputedStyle(sc).overflowY === 'auto' ? sc.getBoundingClientRect() : $('#main').getBoundingClientRect();
        if (r.bottom > m.bottom - 20 || r.top < m.top) wordEls[i].scrollIntoView({ block: 'center' });
      }
    }
    var box = $('#insp .wave');
    if (box && view) {
      var h = $('.head', box); if (!h) { h = document.createElement('div'); h.className = 'head'; box.appendChild(h); }
      h.hidden = t < view.a || t > view.z; h.style.left = (t - view.a) / (view.z - view.a) * view.W + 'px';
    }
  }
  function ended() {
    P = null; if (nowI >= 0 && wordEls[nowI]) wordEls[nowI].classList.remove('now');
    $('#clock').textContent = ''; var h = $('#insp .head'); if (h) h.remove();
    setPlay(false);
  }
  function stop() { if (P) P.stop(); }
  function setPlay(on) { $('#bPlay').innerHTML = '<svg><use href="#' + (on ? 'stop' : 'play') + '"/></svg><span>' + (on ? 'Zatrzymaj' : 'Odsłuch') + '</span>'; }
  function playWord() { if (sel < 0 || !S.pcm) return; var w = heard(S.words[sel]); play(Math.max(0, w.a - 0.7), w.b + 0.6); }
  $('#bPlay').onclick = function () { if (P) return stop(); look('text'); play(sel >= 0 ? Math.max(0, heard(S.words[sel]).a - 1) : 0, S.pcm.length / RATE); };

  /* ---------- Wyciszanie w Premiere ---------- */
  /** Muzyka usunięta w zakładce Copyright też zmienia głośność tych samych klipów. Na czas pracy z cięciami ją zdejmujemy, potem wraca na wierzch. */
  async function under(f) { var up = L.mus && info ? await L.mus.lift(S.base, S.end) : null; try { return await f(); } finally { if (up) await up(); } }
  function cutOff() { return under(function () { return B.call('undo', S.applied); }).then(function (r) { S.applied = []; return r; }); }
  /** Cięcia trafiają na ścieżki z analizy i na czysty głos, który je zastąpił. */
  function cutOn(c) {
    var more = L.mus ? L.mus.over(S.tracks, S.base, S.end) : [];
    return under(function () { return B.call('apply', { ranges: (c || cuts()).map(function (x) { return { start: S.base + x.start, end: S.base + x.end }; }), fade: FADE, tracks: S.tracks.concat(more.map(function (m) { return m.track; })), only: S.only ? S.only.concat(more) : null }); });
  }
  async function apply(force) {
    if (busy) return;
    stop(); note();
    $('#bApply').disabled = true;
    try {
      var i = await B.call('info');
      if (i.id !== S.id) { info = i; tracksFor = null; await refresh(); return note('Masz otwartą inną sekwencję niż ta z analizy. Przełącz się na właściwą i spróbuj ponownie.', { err: true }); }
      if (!force && (await B.call('layout', { tracks: S.tracks, start: S.base, end: S.end })) !== S.layout) {
        return note('Montaż zmienił się od analizy, więc cięcia mogą trafić w złe miejsca.', { err: true, acts: [['Analizuj ponownie', function () { analyze(false); }], ['Wycisz mimo to', function () { apply(true); }]] });
      }
      if (moved()) {
        return note('Zaznaczone ścieżki są inne niż przy analizie.', { err: true, acts: [['Analizuj ponownie', function () { analyze(false); }]].concat(S.only ? [] : [['Wycisz na zaznaczonych', async function () {
          try { var to = picked(), lay = await B.call('layout', { tracks: to, start: S.base, end: S.end }); if (S.applied.length) await cutOff(); S.tracks = to; S.layout = lay; S.sig = ''; save(); apply(true); } catch (e) { oops(e); }
        }]]) });
      }
      while (S.fitting) { note('Dopasowuję cięcia do głosu'); await S.fitting; note(); }
      if (S.applied.length) { await cutOff(); S.sig = ''; }
      var c = cuts(), sig = signature();
      if (!c.length) { save(); return note('Wszystkie wyciszenia usunięte.'); }
      var r = await cutOn(c);
      if (E.log) E.log('Wyciszenia: ' + r.done + ' z ' + c.length + ', zaokrąglone przez Premiere do klatek: ' + r.snapped + ', zmierzone z dźwięku: ' + S.words.filter(function (w, i) { return isOn(i) && C.fitted(w); }).length + ' z ' + S.words.filter(function (w, i) { return isOn(i); }).length);
      S.applied = r.clips; S.sig = r.clips.length ? sig : ''; save();
      var uniq = function (a) { return a.filter(function (x, k) { return a.indexOf(x) === k; }).join(', '); }, bad = [];
      if (r.speed.length) bad.push('Klipy ze zmienioną prędkością trzeba najpierw zagnieździć (Nest): ' + uniq(r.speed) + '.');
      if (r.locked.length) bad.push('Zablokowane ścieżki: ' + uniq(r.locked) + '.');
      if (r.failed.length) bad.push('Nie udało się wyciszyć wszystkiego w: ' + uniq(r.failed) + '.');
      if (r.done < c.length && !bad.length) bad.push('Część miejsc nie leży na żadnym klipie.');
      var wm = L.wmAuto ? await L.wmAuto() : '';
      note('Wyciszono ' + r.done + ' z ' + c.length + ' ' + pl(c.length, 'miejsca', 'miejsc', 'miejsc') + ' na osi czasu.', { err: bad.length > 0, more: bad.concat(wm || []) });
    } catch (e) { oops(e); }
    finally { if (S && !busy) drawFoot(); }
  }
  $('#bApply').onclick = function () { apply(false); };
  $('#bUndo').onclick = function () {
    stop();
    B.call('info').then(function (i) {
      if (i.id !== S.id) throw new Error('Przełącz się na sekwencję, w której wyciszono słowa.');
      return cutOff();
    }).then(function (r) {
      S.applied = []; S.sig = ''; save(); drawFoot();
      note(r.missing ? 'Cofnięto. Klipów, których już nie ma w tym miejscu: ' + r.missing + '. Jeśli były pocięte po wyciszeniu, sprawdź ich głośność.' : 'Cofnięto. Głośność klipów jest taka jak przed wyciszeniem.', { err: !!r.missing });
    }).catch(oops);
  };

  /* ---------- Ustawienia ---------- */
  function sheet(h) { document.body.classList.add('sheet'); stop(); if (L.mus) L.mus.stop(); var s = $('#sheet'); s.innerHTML = '<div class="sh">' + h + '</div>'; s.hidden = false; s.scrollTop = 0; var f = s.querySelector('button'); if (f) f.focus(); }
  function closeSheet() { $('#sheet').hidden = true; $('#sheet').className = ''; document.body.classList.remove('sheet', 'wm'); tabs(); note(); if (S && !busy) { rescan(); if (document.body.dataset.state === 'work' && set.tab === 'cut') changed(); } if (L.draw && set.tab === 'cap' && !busy) L.draw(); }
  function pickPreset() {
    B.call('pick').then(function (f) {
      if (!f) return;
      if (!E.isAudioPreset(f)) return note('Ten preset zawiera obraz albo nie ma dźwięku. Wybierz preset samego WAV.', { err: true });
      set.preset = f; saveSet(); if ($('#sTabs')) settings(); note('Preset zapisany.');
    }).catch(oops);
  }
  var setG = '0';
  function settings() {
    if (document.body.classList.contains('wm')) closeSheet();
    var eng = [['local', 'Na tym komputerze', 'Za darmo i bez internetu. Nagranie nigdzie nie jest wysyłane.'], ['eleven', 'ElevenLabs', 'Podaje czas każdej litery, więc tnie najdokładniej. Płatne, wysyła dźwięk do ElevenLabs.'], ['groq', 'Groq', 'Bardzo szybkie, z darmowym limitem. Wysyła dźwięk do Groq.']];
    var x = '';
    if (set.engine === 'local') {
      x = '<label class="field"><span>Model</span><select id="sModel"><option value="turbo">Dobry i szybki, ' + size(E.MODELS.turbo.mb) + '</option><option value="large">Najdokładniejszy, wolniejszy, ' + size(E.MODELS.large.mb) + '</option><option value="small">Lekki, myli się częściej, ' + size(E.MODELS.small.mb) + '</option></select></label>' +
        (E.WIN ? '<button class="chk" id="sGpu"><span class="sw" role="switch" aria-checked="' + set.gpu + '"></span><span>Licz na karcie graficznej<small>' + (E.gpuReady() ? 'Dużo szybciej niż na procesorze. NVIDIA, AMD albo Intel.' : 'Dużo szybciej. Pobierze jednorazowo dodatkowe ' + size(E.GPU.mb) + '.') + '</small></span></button>' +
          '<div class="gpu" id="gBox"' + (set.gpu ? '' : ' hidden') + '><p id="gTxt" role="status"></p><button class="ghost small" id="gTest">Sprawdź kartę</button> <button class="link" id="gLog">Pokaż dziennik</button></div>' : '');
    } else {
      var el = set.engine === 'eleven';
      x = '<label class="field"><span>Klucz API ' + (el ? 'ElevenLabs' : 'Groq') + '<button class="link" id="sKeyUrl">Skąd go wziąć?</button></span><input type="password" id="sKey" autocomplete="off" spellcheck="false"><small>Zapisuje się tylko na tym komputerze.</small></label>';
    }
    sheet('<header><h2>Ustawienia</h2><button class="primary" id="sOk">Gotowe</button></header>' +
      '<div class="seg" id="sTabs" role="tablist"><button role="tab" data-g="0">Transkrypcja</button><button role="tab" data-g="1">Cenzura</button><button role="tab" data-g="2">Panel</button></div><div data-g="0"><div role="radiogroup">' + eng.map(function (o) { return '<button class="opt" role="radio" data-e="' + o[0] + '" aria-checked="' + (set.engine === o[0]) + '"><b>' + o[1] + '</b><small>' + o[2] + '</small></button>'; }).join('') + '</div>' + x + '</div><div data-g="1">' +
      '<button class="chk" id="sMild"><span class="sw" role="switch" aria-checked="' + set.mild + '"></span><span>Wyciszaj też łagodne słowa<small>Na przykład kurde, cholera, debil, frajer.</small></span></button>' +
      '<label class="field"><span>Ile zostaje z pierwszej wyciszanej samogłoski<b id="sKeepV">' + set.keep + '%</b></span><input type="range" id="sKeep" min="0" max="100" step="10" value="' + set.keep + '"><small>Przy 50% z „kurwa” słychać „ku” ucięte w połowie „u” i końcowe „a”. Przy 0% zostaje samo „k” i „a”.</small></label>' +
      '<label class="field"><span>Zapas ciszy z każdej strony<b id="sPadV">' + set.pad + ' ms</b></span><input type="range" id="sPad" min="0" max="80" step="5" value="' + set.pad + '"><small>Zwiększ, jeśli wciąż słychać kawałek wyciętych liter.</small></label>' +
      '</div><div data-g="2"><label class="field"><span>Język panelu</span><select id="sLang" data-raw><option value="pl">Polski</option><option value="en">English</option><option value="de">Deutsch</option></select></label><h3>Eksport dźwięku</h3><p>' + (set.preset ? esc(set.preset) : 'Preset WAV dobierany automatycznie z Premiere.') + '</p><p style="margin-top:8px"><button class="ghost small" id="sPreset">Wskaż własny preset</button> ' + (set.preset ? '<button class="ghost small" id="sPresetX">Wróć do automatycznego</button>' : '') + '</p>' +
      '<h3>Aktualizacje</h3><button class="chk" id="uSw"><span class="sw" role="switch" aria-checked="' + set.update + '"></span><span>Aktualizuj automatycznie<small>Przy włączeniu panel sprawdza na GitHubie, czy jest nowsza wersja.</small></span></button><p id="uTxt" role="status"></p><p style="margin-top:8px"><button class="ghost small" id="uGo">Sprawdź teraz</button> <button class="link" id="uNew">Co nowego</button></p></div>');
    var tab = function (g) { setG = g; $('#sheet').querySelectorAll('#sTabs button').forEach(function (b) { b.setAttribute('aria-selected', String(b.dataset.g === g)); }); $('#sheet').querySelectorAll('div[data-g]').forEach(function (d) { d.hidden = d.dataset.g !== g; }); };
    tab(setG); $('#sTabs').onclick = function (e) { var b = e.target.closest('button'); if (b) tab(b.dataset.g); };
    L.update.box();
    $('#sOk').onclick = closeSheet;
    $('#sLang').value = set.lang; $('#sLang').onchange = function () { L.setLang(this.value); };
    $('#sheet').querySelectorAll('[data-e]').forEach(function (b) { b.onclick = function () { set.engine = b.dataset.e; saveSet(); settings(); }; });
    if ($('#sModel')) { $('#sModel').value = set.model; $('#sModel').onchange = function () { set.model = this.value; saveSet(); }; }
    var flip = function (id, k) { var b = $(id); if (b) b.onclick = function () { set[k] = !set[k]; saveSet(); $('.sw', b).setAttribute('aria-checked', String(set[k])); }; };
    flip('#sGpu', 'gpu'); flip('#sMild', 'mild');
    if ($('#sGpu')) gpuBox();
    if ($('#sKey')) {
      var k = set.engine === 'eleven' ? 'elevenKey' : 'groqKey';
      $('#sKey').value = set[k]; $('#sKey').oninput = function () { set[k] = this.value.trim(); saveSet(); };
      $('#sKeyUrl').onclick = function (e) { e.preventDefault(); B.openUrl(set.engine === 'eleven' ? 'https://elevenlabs.io/app/settings/api-keys' : 'https://console.groq.com/keys'); };
    }
    $('#sKeep').oninput = function () { set.keep = +this.value; $('#sKeepV').textContent = set.keep + '%'; saveSet(); };
    $('#sPad').oninput = function () { set.pad = +this.value; $('#sPadV').textContent = set.pad + ' ms'; saveSet(); };
    $('#sPreset').onclick = pickPreset;
    if ($('#sPresetX')) $('#sPresetX').onclick = function () { set.preset = ''; saveSet(); settings(); };
  }
  /** Pod przełącznikiem karty: co naprawdę liczyło ostatnio i próba na żądanie. */
  function gpuBox() {
    var b = $('#sGpu'), box = $('#gBox'), t = $('#gTxt'), was = b.onclick;
    var show = function (x, test) {
      box.className = 'gpu' + (x && x.card ? ' ok' : x && x.why ? ' bad' : '');
      t.textContent = !x ? 'Przycisk niżej pokaże, czy karta naprawdę liczy.' : x.why ? x.why : test && x.card ? 'Działa. Liczy karta ' + short(x.card) + '.' + (x.rough ? ' Granice słów mogą być mniej dokładne.' : '') : byText(x);
    };
    show(set.gpuLast);
    b.onclick = function () { was(); box.hidden = !set.gpu; };
    $('#gLog').onclick = E.openLog;
    $('#gTest').onclick = async function () {
      if (busy) return;
      var j = busy = E.job(), go = $('#gTest'); go.disabled = true; box.className = 'gpu'; t.textContent = 'Sprawdzam kartę. Za pierwszym razem potrwa to dłużej.';
      try {
        await E.installLocal(set, j, function (x, f) { t.textContent = x + ' ' + Math.round(f * 100) + '%'; });
        t.textContent = 'Sprawdzam kartę. Za pierwszym razem potrwa to dłużej.';
        var r = await E.testGpu(set, j); set.gpuLast = null; saveSet(); show(r, true);
      } catch (e) { box.className = 'gpu bad'; t.textContent = e.message; }
      finally { busy = null; go.disabled = false; drawSource(); }
    };
  }
  $('#bSet').onclick = function () { if (!busy) settings(); };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { if (!$('#sheet').hidden) closeSheet(); else stop(); } });

  /* ---------- Start ---------- */
  try {
    E = B.engines();
    var had = E.store.settings(); set = Object.assign({}, DEF, had); if (had.keep === undefined) set.pad = DEF.pad; // od 1.2 cięcia są zmierzone, stary zapas by je psuł
    // ustawienia uszkodzone albo z innej wersji nie mogą wywrócić panelu: zły typ = wartość domyślna
    Object.keys(DEF).forEach(function (k) { var d = DEF[k], v = set[k]; if (d !== null && (v === null || typeof v !== typeof d || Array.isArray(v) !== Array.isArray(d))) set[k] = JSON.parse(JSON.stringify(d)); else if (d === null && v !== null && typeof v !== 'object') set[k] = null; });
    set.custom = set.custom.filter(function (c) { return c && typeof c.text === 'string' && c.text; }); set.myStyles = set.myStyles.filter(function (c) { return c && c.id && c.name && c.font; }); set.myFonts = set.myFonts.filter(function (c) { return c && c.n && c.f; });
    if (!E.MODELS[set.model]) set.model = DEF.model; if (!/^(local|eleven|groq)$/.test(set.engine)) set.engine = DEF.engine; if (!/^(pl|en|de)$/.test(set.speech)) set.speech = ''; if (!/^(pl|en|de)$/.test(set.lang)) set.lang = ''; if (!/^(short|long)?$/.test(set.kind)) set.kind = ''; if (set.voice.length !== 512 || !set.voice.every(isFinite)) set.voice = []; if (set.musWho !== 'all') set.musWho = 'me'; set.pad = Math.max(0, Math.min(80, set.pad || 0)); set.keep = Math.max(0, Math.min(100, isFinite(set.keep) ? set.keep : 50));
    if (!set.lang) { var nl = (navigator.language || 'pl').slice(0, 2); set.lang = /^(pl|de)$/.test(nl) ? nl : E.store.settings().model ? 'pl' : 'en'; }
    if (!set.speech) set.speech = set.lang;
    set.tab = /^#(cut|cap|mus)$/.test(location.hash) ? location.hash.slice(1) : 'home';
    window.LCI18N.start(set.lang);
    L.setLang = function (l) { set.lang = l; saveSet(); location.hash = set.tab === 'home' ? '' : set.tab; location.reload(); };
    Object.assign(L, { $: $, esc: esc, tc: tc, pl: pl, dur: dur, size: size, note: note, oops: oops, C: C, B: B, E: E, set: set, saveSet: saveSet, analyze: analyze, refresh: refresh, drawSource: drawSource, progress: progress, stop: stop, sheet: sheet, closeSheet: closeSheet, RATE: RATE, FADE: FADE,
      info: function () { return info; }, flush: flush, span: span, S: function () { return S; }, go: go, tabs: tabs, shell: shell, keepHtml: keepHtml, marked: marked, pickPreset: pickPreset, short: short, picked: picked,
      cutsOff: async function (id) { if (!S || S.id !== id || !S.applied.length) return null; await cutOff(); return async function () { S.applied = (await cutOn()).clips; save(); }; },
      busy: function (j) { if (j !== undefined) busy = j; return busy; }, tracks: function () { return tracks; }, setTracks: function (a) { tracks = {}; a.forEach(function (t) { tracks[t] = true; }); },
      whole: whole, cutsAt: function (base) { return S && info && S.id === info.id ? cuts().map(function (c) { return { start: c.start + S.base - base, end: c.end + S.base - base }; }) : []; } });
    tabs(); draw(); drawSource(); setTimeout(refresh, 0);
    window.addEventListener('focus', refresh);
    document.documentElement.addEventListener('mouseenter', refresh);
  } catch (e) { oops(e); }
})();
