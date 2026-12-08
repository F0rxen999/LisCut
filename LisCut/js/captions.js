/* LisCut – silnik napisów: dzielenie tekstu, układ, efekty i animacje.
   Ten sam kod rysuje podgląd, miniatury stylów i gotowy film, więc efekt zawsze jest identyczny. */
(function () {
  'use strict';
  var N = {};
  var has = typeof document !== 'undefined';

  /* ================= Tekst: podział na napisy ================= */

  var SHORTS = {
    en: /^(a|an|the|i|to|of|in|on|at|by|is|it|and|or|but|if|as|so|my|we|he|for|with|you|your|that)$/i,
    de: /^(der|die|das|den|dem|des|ein|eine|einen|und|oder|aber|zu|in|im|an|am|auf|mit|von|vom|für|ich|du|er|es|ist|so|als|wie|dass|wenn|nicht)$/i,
    pl: /^(a|i|o|u|w|z|na|do|za|po|od|ze|we|że|to|co|nie|jak|by|ale|lub|czy|dla|bo|się)$/i
  };
  function bare(t) { return t.replace(/[^\p{L}\p{N}]/gu, ''); }

  /** Zwraca indeksy słów, od których zaczynają się kolejne napisy. */
  N.chunk = function (words, o) {
    var br = [], i = 0, n = words.length, SHORTW = SHORTS[o.lang] || SHORTS.pl;
    while (i < n) {
      br.push(i);
      var j = i + 1, chars = words[i].text.length;
      while (j < n) {
        var prev = words[j - 1], w = words[j], c = j - i;
        if (c >= o.words || chars + 1 + w.text.length > o.chars) break;
        if (w.start - prev.end > o.gap) break;
        if (/[.!?…]["”]?$/.test(prev.text)) break;
        if (/[,;:–—]$/.test(prev.text) && c >= Math.max(2, o.words * 0.5) && chars >= o.chars * 0.5) break;
        if (w.end - words[i].start > o.dur) break;
        chars += 1 + w.text.length; j++;
      }
      // krótkie słowo nie zostaje samotnie na końcu napisu
      if (o.words > 2 && j < n && j - i > 2 && SHORTW.test(bare(words[j - 1].text)) && !/[.,!?…]$/.test(words[j - 1].text) && words[j].start - words[j - 1].end < o.gap) j--;
      i = j;
    }
    return br;
  };

  /** Składa napisy z czasem wyświetlania. */
  N.build = function (words, breaks, o) {
    var caps = [];
    breaks.forEach(function (b, k) {
      var e = k + 1 < breaks.length ? breaks[k + 1] : words.length;
      if (e > b) caps.push({ from: b, to: e, words: words.slice(b, e) });
    });
    caps.forEach(function (c, k) {
      var nx = caps[k + 1], last = c.words[c.words.length - 1].end;
      c.start = Math.max(0, c.words[0].start - 0.04);
      var lim = nx ? nx.words[0].start - 0.04 : Infinity;
      c.end = lim - last < o.bridge ? lim : last + o.hold;
      if (c.end - c.start < 0.2) c.end = Math.min(lim, c.start + 0.2);
      c.i = k;
    });
    return caps;
  };

  /** Po edycji tekstu: niezmienione słowa zachowują swój czas, nowe dostają czas z sąsiedztwa. */
  N.retime = function (old, text, start, end) {
    var nw = text.trim().split(/\s+/).filter(Boolean), n = nw.length, m = old.length, i, j;
    if (!n) return [];
    if (n === m) return nw.map(function (t, k) { return Object.assign({}, old[k], { text: t }); });
    var k1 = old.map(function (w) { return bare(w.text).toLowerCase(); }), k2 = nw.map(function (t) { return bare(t).toLowerCase(); });
    var L = [];
    for (i = m; i >= 0; i--) { L[i] = []; for (j = n; j >= 0; j--) L[i][j] = i === m || j === n ? 0 : k1[i] === k2[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]); }
    var out = new Array(n), x; i = j = 0;
    while (i < m && j < n) { if (k1[i] === k2[j]) { out[j] = Object.assign({}, old[i], { text: nw[j] }); i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++; }
    if (m) { start = old[0].start; end = old[m - 1].end; }
    for (j = 0; j < n;) {
      if (out[j]) { j++; continue; }
      var a = j; while (j < n && !out[j]) j++;
      var s = a ? out[a - 1].end : start, e = j < n ? out[j].start : end;
      if (e - s < 0.06 * (j - a)) { // brak miejsca: pożycz od poprzedniego słowa
        if (a) { var p = out[a - 1], len = p.end - p.start; s = p.start + len / (j - a + 1); p.end = s; } e = Math.max(e, s + 0.06 * (j - a));
      }
      var tot = 0; for (x = a; x < j; x++) tot += nw[x].length + 1;
      for (x = a; x < j; x++) { var d = (e - s) * (nw[x].length + 1) / tot; out[x] = { text: nw[x], start: s, end: s + d }; s += d; tot -= nw[x].length + 1; }
    }
    // gdy dopisane słowa nie mieszczą się między sąsiadami, przesuwamy dalsze, a całość zostaje w czasie napisu
    for (x = 0; x < n; x++) {
      if (x && out[x].start < out[x - 1].end) out[x].start = out[x - 1].end;
      if (out[x].end < out[x].start + 0.03) out[x].end = out[x].start + 0.03;
    }
    if (m && out[n - 1].end > end + 1e-6) { var z = (end - start) / (out[n - 1].end - start); out.forEach(function (w) { w.start = start + (w.start - start) * z; w.end = start + (w.end - start) * z; }); }
    return out;
  };

  N.srt = function (caps, text) {
    var f = function (t) { var ms = Math.round(Math.max(0, t) * 1000), p = function (v, n) { return ('00' + v).slice(-n); }; return p(Math.floor(ms / 3600000), 2) + ':' + p(Math.floor(ms / 60000) % 60, 2) + ':' + p(Math.floor(ms / 1000) % 60, 2) + ',' + p(ms % 1000, 3); };
    return caps.map(function (c, i) { return (i + 1) + '\r\n' + f(c.start) + ' --> ' + f(c.end) + '\r\n' + text(c) + '\r\n'; }).join('\r\n');
  };

  /* ================= Matematyka animacji ================= */

  var PI = Math.PI;
  function cl(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  var EZ = {
    out: function (x) { return 1 - Math.pow(1 - x, 3); },
    inn: function (x) { return x * x * x; },
    back: function (x) { var c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); },
    el: function (x) { return x <= 0 ? 0 : x >= 1 ? 1 : Math.pow(2, -9 * x) * Math.sin((x * 9 - 0.75) * (2 * PI) / 3) + 1; },
    bo: function (x) { var n = 7.5625, d = 2.75; if (x < 1 / d) return n * x * x; if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75; if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375; return n * (x -= 2.625 / d) * x + 0.984375; }
  };
  function rnd(i, k) { var x = Math.sin(i * 127.1 + k * 311.7 + 7) * 43758.5453; return x - Math.floor(x); }

  // u: x,y [em], sx, sy, r [rad], a, b (rozmycie em), k (pochylenie), c0/c1 (odsłonięcie w poziomie 0..1), v (odsłonięcie w pionie), g (rozszczepienie RGB)
  function U() { return { x: 0, y: 0, sx: 1, sy: 1, r: 0, a: 1, b: 0, k: 0, c1: 1, v: 1, g: 0 }; }

  var IN = N.IN = {
    none: ['Brak', function () { }],
    fade: ['Pojawienie', function (u, p) { u.a *= p; }],
    pop: ['Pop', function (u, p) { var s = EZ.back(p); u.sx *= s; u.sy *= s; u.a *= cl(p * 4); }],
    bounce: ['Odbicie', function (u, p) { u.y -= (1 - EZ.bo(p)) * 1.1; u.a *= cl(p * 5); }],
    elastic: ['Guma', function (u, p) { var s = EZ.el(p); u.sx *= s; u.sy *= 2 - s > 0 ? Math.max(0, s * 0.6 + 0.4 * EZ.out(p)) : s; u.a *= cl(p * 6); }],
    stamp: ['Pieczątka', function (u, p) { var s = 1 + (1 - EZ.out(p)) * 1.6; u.sx *= s; u.sy *= s; u.a *= cl(p * 3); }],
    zoom: ['Przybliżenie', function (u, p) { var s = 0.6 + 0.4 * EZ.out(p); u.sx *= s; u.sy *= s; u.a *= cl(p * 2); }],
    up: ['Z dołu', function (u, p) { u.y += (1 - EZ.out(p)) * 0.7; u.a *= cl(p * 2); }],
    down: ['Z góry', function (u, p) { u.y -= (1 - EZ.out(p)) * 0.7; u.a *= cl(p * 2); }],
    left: ['Z lewej', function (u, p) { u.x -= (1 - EZ.out(p)) * 1.2; u.a *= cl(p * 2); }],
    right: ['Z prawej', function (u, p) { u.x += (1 - EZ.out(p)) * 1.2; u.a *= cl(p * 2); }],
    spin: ['Obrót', function (u, p) { var e = EZ.back(p); u.r += (1 - e) * -2.4; u.sx *= Math.max(0, e); u.sy *= Math.max(0, e); u.a *= cl(p * 3); }],
    flip: ['Przerzut', function (u, p) { u.sx *= Math.max(0.02, Math.sin(EZ.out(p) * PI / 2)); u.a *= cl(p * 4); }],
    flipy: ['Klapka', function (u, p) { u.sy *= Math.max(0.02, EZ.back(p)); u.a *= cl(p * 4); }],
    stretch: ['Rozciągnięcie', function (u, p) { var e = EZ.out(p); u.sx *= 1.9 - 0.9 * e; u.sy *= 0.2 + 0.8 * e; u.a *= cl(p * 3); }],
    jelly: ['Galaretka', function (u, p) { var w = Math.sin(p * PI * 4) * (1 - p) * 0.35; u.sx *= 1 + w; u.sy *= 1 - w; u.a *= cl(p * 6); }],
    blur: ['Wyostrzenie', function (u, p) { u.b += (1 - EZ.out(p)) * 0.3; u.a *= cl(p * 1.6); }],
    rise: ['Wysunięcie', function (u, p) { var e = EZ.out(p); u.y += (1 - e) * 1.05; u.v = e; }],
    wipe: ['Odsłonięcie', function (u, p) { u.c1 = Math.min(u.c1, EZ.out(p)); }],
    swing: ['Huśtawka', function (u, p) { u.r += Math.cos(p * PI * 3) * (1 - p) * 0.55; u.a *= cl(p * 4); }],
    roll: ['Turlanie', function (u, p) { var e = EZ.out(p); u.x -= (1 - e) * 1.5; u.r -= (1 - e) * 3.1; u.a *= cl(p * 2); }],
    lean: ['Poślizg', function (u, p) { var e = EZ.back(p); u.x -= (1 - e) * 1.1; u.k += (1 - e) * 0.7; u.a *= cl(p * 3); }],
    scatter: ['Z rozsypki', function (u, p, i) { var e = 1 - EZ.out(p); u.x += (rnd(i, 1) - 0.5) * 4 * e; u.y += (rnd(i, 2) - 0.5) * 4 * e; u.r += (rnd(i, 3) - 0.5) * 4 * e; u.a *= cl(p * 2); }],
    rain: ['Deszcz liter', function (u, p, i) { u.y -= (1 - EZ.bo(cl(p * (0.8 + rnd(i, 4) * 0.4)))) * (1.2 + rnd(i, 5)); u.a *= cl(p * 5); }],
    glitch: ['Usterka', function (u, p, i) { var q = Math.floor(p * 7); if (p < 1) { u.x += (rnd(i + q, 6) - 0.5) * 0.5 * (1 - p); u.g = 0.12 * (1 - p); u.a *= rnd(i + q, 7) > 0.25 || p > 0.6 ? 1 : 0.2; u.k += (rnd(i + q, 8) - 0.5) * 0.6 * (1 - p); } }],
    neon: ['Zapłon neonu', function (u, p, i) { if (p < 1) { var q = Math.floor(p * 9); u.a *= p > 0.75 ? 1 : rnd(i + q, 9) > 0.5 ? 1 : 0.15; } }],
    shake: ['Uderzenie', function (u, p, i) { var s = 1 + (1 - EZ.out(cl(p * 2))) * 0.9, d = 1 - p, q = Math.floor(p * 10); u.sx *= s; u.sy *= s; u.x += (rnd(q, i) - 0.5) * 0.25 * d; u.y += (rnd(q, i + 9) - 0.5) * 0.25 * d; u.a *= cl(p * 6); }],
    type: ['Maszyna do pisania', function (u, p) { u.a *= p > 0.02 ? 1 : 0; }]
  };
  var OUT = N.OUT = {
    none: ['Brak', function () { }],
    fade: ['Zniknięcie', function (u, p) { u.a *= 1 - p; }],
    pop: ['Skurczenie', function (u, p) { var s = Math.max(0, 1 + p * 0.4 - p * p * 1.4); u.sx *= s; u.sy *= s; u.a *= cl((1 - p) * 4); }],
    up: ['W górę', function (u, p) { u.y -= EZ.inn(p) * 0.8; u.a *= 1 - p; }],
    down: ['W dół', function (u, p) { u.y += EZ.inn(p) * 0.8; u.a *= 1 - p; }],
    zoom: ['Powiększenie', function (u, p) { var s = 1 + EZ.inn(p) * 0.7; u.sx *= s; u.sy *= s; u.a *= 1 - p; }],
    blur: ['Rozmycie', function (u, p) { u.b += p * 0.3; u.a *= 1 - p; }],
    flip: ['Zamknięcie', function (u, p) { u.sy *= Math.max(0.02, 1 - EZ.inn(p)); }],
    lean: ['Odjazd', function (u, p) { var e = EZ.inn(p); u.x += e * 1.6; u.k -= e * 0.6; u.a *= 1 - p; }]
  };
  var LOOP = N.LOOP = {
    none: ['Brak', function () { }],
    wave: ['Fala', function (u, t, i) { u.y += Math.sin(t * 5.5 - i * 0.6) * 0.07; }],
    float: ['Unoszenie', function (u, t, i) { u.y += Math.sin(t * 2.2 + i) * 0.04; u.r += Math.sin(t * 1.7 + i * 2) * 0.015; }],
    pulse: ['Puls', function (u, t) { var s = 1 + Math.max(0, Math.sin(t * 7)) * 0.05; u.sx *= s; u.sy *= s; }],
    swing: ['Kołysanie', function (u, t, i) { u.r += Math.sin(t * 4 + i * 1.3) * 0.05; }],
    shake: ['Drżenie', function (u, t, i) { var q = Math.floor(t * 18); u.x += (rnd(q, i) - 0.5) * 0.045; u.y += (rnd(q, i + 50) - 0.5) * 0.045; }],
    doodle: ['Rysowane', function (u, t, i) { var q = Math.floor(t * 7); u.r += (rnd(q, i) - 0.5) * 0.07; u.x += (rnd(q, i + 7) - 0.5) * 0.035; u.y += (rnd(q, i + 13) - 0.5) * 0.035; }],
    flicker: ['Migotanie', function (u, t, i) { var q = Math.floor(t * 14); if (rnd(q, 3) > 0.9) u.a *= rnd(q + i, 4) > 0.5 ? 0.45 : 0.8; }],
    glitch: ['Zakłócenia', function (u, t, i) { var q = Math.floor(t * 12), on = rnd(Math.floor(t * 2.2), 5) > 0.45 && rnd(q, 6) > 0.35; if (on) { u.g = 0.07; u.x += (rnd(q, i) - 0.5) * 0.1; u.k += (rnd(q, i + 3) - 0.5) * 0.15; } else u.g = 0.018; }]
  };
  var ACT = N.ACT = {
    none: ['Bez ruchu', function () { }],
    pop: ['Podskok skali', function (u, p, s) { var k = 1 + (s - 1) * (p < 1 ? EZ.back(cl(p)) : 1); u.sx *= k; u.sy *= k; }],
    jump: ['Skok', function (u, p, s) { u.y -= Math.sin(cl(p * 0.8) * PI) * 0.22; u.sx *= s; u.sy *= s; }],
    lift: ['Uniesienie', function (u, p, s) { u.y -= EZ.out(cl(p)) * 0.1; u.sx *= s; u.sy *= s; }],
    tilt: ['Przechył', function (u, p, s, i) { var e = EZ.back(cl(p)), k = 1 + (s - 1) * e; u.r += (i % 2 ? 1 : -1) * 0.07 * e; u.sx *= k; u.sy *= k; }],
    punch: ['Cios', function (u, p, s) { var k = s + (1 - EZ.out(cl(p))) * 0.35; u.sx *= k; u.sy *= k; }],
    shake: ['Wstrząs', function (u, p, s, i) { var d = 1 - cl(p * 0.6), q = Math.floor(p * 8); u.x += (rnd(q, i) - 0.5) * 0.18 * d; u.y += (rnd(q, i + 5) - 0.5) * 0.18 * d; u.sx *= s; u.sy *= s; }]
  };

  /* ================= Style ================= */

  var D = N.DEF = {
    font: 'Montserrat', weight: 900, size: 92, upper: true, skew: 0, spacing: 0, lh: 1.14,
    fill: '#ffffff', stroke: null, stroke2: null, shadow: null, glow: null, ext: null, box: null, gloss: 0, pat: null,
    act: null, past: null, dim: 1, wipe: false, alt: null, kw: '#ffe14d',
    inn: 'pop', scope: 'phrase', ind: 0.22, stag: 0.03, reveal: false, out: 'none', loop: 'none', loopScope: 'word', tilt: 0
  };
  N.full = function (s) { return Object.assign({}, D, s); };

  /* ---------- Czcionki ---------- */
  var loaded = {};
  N.fontList = function () { return (typeof window !== 'undefined' && window.LCFonts) || []; };
  N.weights = function (fam) {
    var f = N.fontList().filter(function (x) { return x.n === fam; })[0];
    if (!f) return [400, 700, 900];
    if (f.v) return [300, 400, 500, 600, 700, 800, 900].filter(function (w) { return w >= f.v[0] && w <= f.v[1]; }).concat(f.v[0] === f.v[1] ? [400] : []).filter(function (w, i, a) { return a.indexOf(w) === i; });
    return f.w;
  };
  N.nearWeight = function (fam, w) { var l = N.weights(fam); return l.reduce(function (a, b) { return Math.abs(b - w) < Math.abs(a - w) ? b : a; }, l[0]); };
  N.loadFont = function (fam) {
    if (loaded[fam]) return loaded[fam];
    var f = N.fontList().filter(function (x) { return x.n === fam; })[0], ps = [];
    if (!f) return (loaded[fam] = Promise.resolve());
    var add = function (tag, weight) {
      [['l', 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02DC,U+2000-206F,U+2122,U+2212'], ['x', 'U+0100-0130,U+0132-0151,U+0154-02BA,U+1E00-1E9F,U+20A0-20C0']].forEach(function (p) {
        if (f.one && p[0] === 'x') return;
        var ff = new FontFace(f.n, 'url(fonts/cap/' + f.f + '-' + tag + '-' + p[0] + '.woff2)', Object.assign({ weight: weight }, f.one ? {} : { unicodeRange: p[1] }));
        ps.push(ff.load().then(function (x) { document.fonts.add(x); }));
      });
    };
    if (f.v) add('v', f.v[0] + ' ' + f.v[1]); else f.w.forEach(function (w) { add(w, String(w)); });
    return (loaded[fam] = Promise.all(ps));
  };
  N.loadFile = function (fam, url) { // własna czcionka użytkownika
    var ff = new FontFace(fam, 'url("' + url + '")');
    return (loaded[fam] = ff.load().then(function (x) { document.fonts.add(x); }));
  };

  if (!has) { if (typeof module !== 'undefined') module.exports = N; return; }

  function cnv(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }
  function rr(g, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2)); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  function paintOf(g, f, x0, y0, x1, y1) {
    if (!Array.isArray(f)) return f;
    var hz = f[0] === '>'; if (hz) f = f.slice(1); // '>' na początku = gradient poziomy
    var gr = g.createLinearGradient(hz ? x0 : 0, hz ? 0 : y0, hz ? x1 : 0, hz ? 0 : y1);
    f.forEach(function (c, i) { gr.addColorStop(f.length > 1 ? i / (f.length - 1) : 0, c); });
    return gr;
  }
  var MG = cnv(4, 4).getContext('2d');
  function fontCss(st, px) { return Math.round(st.weight) + ' ' + px + 'px "' + st.font + '", Montserrat, sans-serif'; }

  /* ---------- Rysownik ---------- */

  /** R = new N.Renderer(W, H): trzyma układ i gotowe obrazki słów. */
  N.Renderer = function (W, H) { this.W = W; this.H = H; this.cache = new Map(); this.lay = new Map(); this.style = null; };
  var P = N.Renderer.prototype;
  P.setStyle = function (style, place) {
    this.style = N.full(style); this.place = Object.assign({ y: 0.7, x: 0.5, maxW: 0.88, lines: 2, scale: 1, text: null }, place);
    this.cache.clear(); this.lay.clear(); this.key = JSON.stringify(this.style.kw);
  };
  P.resize = function (W, H) { if (W !== this.W || H !== this.H) { this.W = W; this.H = H; this.cache.clear(); this.lay.clear(); } };

  function measure(st, px, txt) {
    MG.font = fontCss(st, px);
    var xs = [], sp = st.spacing * px, chars = Array.from(txt), acc = '';
    for (var i = 0; i < chars.length; i++) { xs.push(MG.measureText(acc + chars[i]).width - MG.measureText(chars[i]).width + sp * i); acc += chars[i]; }
    return { chars: chars, xs: xs, w: MG.measureText(txt).width + sp * Math.max(0, chars.length - 1) };
  }

  /** Układ napisu w linijkach. */
  P.layout = function (cap) {
    var id = cap.words.map(function (w) { return w.text + (w.hl ? '*' : ''); }).join(' ') + '|' + cap.i;
    var L = this.lay.get(id); if (L) return L;
    var st = this.style, pl = this.place, W = this.W, unit = Math.min(W, this.H) / 1080, px = st.size * pl.scale * unit, txt = cap.words.map(function (w) {
      var t = pl.text ? pl.text(w) : w.text; return st.upper ? t.toLocaleUpperCase() : t;
    });
    var maxW = W * pl.maxW, tries = 0, ms, space, lines;
    for (;;) {
      ms = txt.map(function (t) { return measure(st, px, t); });
      MG.font = fontCss(st, px);
      space = Math.max(MG.measureText(' ').width, px * 0.2) + st.spacing * px + (st.stroke ? px * st.stroke.w * 1.2 : 0) + (st.act && st.act.s > 1 ? px * (st.act.s - 1) * 1.3 : 0) +
        (st.box && st.box.m === 'word' ? px * st.box.px * 1.9 : st.box && st.box.m === 'act' ? px * st.box.px * 0.9 : 0);
      lines = []; var cur = null;
      ms.forEach(function (m, i) {
        if (!cur || cur.w + space + m.w > maxW) { cur = { i: [i], w: m.w }; lines.push(cur); } else { cur.i.push(i); cur.w += space + m.w; }
      });
      var over = lines.length > pl.lines || lines.some(function (l) { return l.w > maxW * 1.001; });
      if (!over || ++tries > 14) break;
      px *= 0.93;
    }
    // wyrównaj dwie linijki, żeby druga nie była pojedynczym słowem
    if (lines.length === 2) {
      var all = ms.map(function (m) { return m.w; }), best = null, k;
      var sum = function (a, b) { var s = -space; for (var q = a; q < b; q++) s += all[q] + space; return s; };
      for (k = 1; k < all.length; k++) { var A = sum(0, k), B = sum(k, all.length); if (A <= maxW && B <= maxW) { var sc = Math.max(A, B) + (A > B ? 0 : 0.02 * maxW); if (!best || sc < best.s) best = { s: sc, k: k, A: A, B: B }; } }
      if (best) lines = [{ i: all.map(function (_, q) { return q; }).slice(0, best.k), w: best.A }, { i: all.map(function (_, q) { return q; }).slice(best.k), w: best.B }];
    }
    var lh = px * st.lh + (st.box && st.box.m !== 'block' ? px * st.box.py * 1.3 : 0), h = lh * lines.length, y0 = -h / 2, items = [];
    lines.forEach(function (l, li) {
      var x = -l.w / 2; l.y = y0 + lh * (li + 0.5);
      l.i.forEach(function (i) { items[i] = { x: x, cx: x + ms[i].w / 2, y: l.y, w: ms[i].w, m: ms[i], t: txt[i], line: li }; x += ms[i].w + space; });
    });
    L = { px: px, items: items, lines: lines, h: h, lh: lh, w: Math.max.apply(0, lines.map(function (l) { return l.w; })) };
    this.lay.set(id, L);
    return L;
  };

  function pad(st, px, pt) {
    var s = (pt.stroke ? pt.stroke.w : 0) + (pt.stroke2 ? pt.stroke2.w : 0), e = pt.ext ? pt.ext.d : 0, sh = pt.shadow ? Math.max(Math.abs(pt.shadow.x), Math.abs(pt.shadow.y)) + pt.shadow.b * 1.6 : 0, gl = pt.glow ? pt.glow.b * 2.4 : 0;
    return Math.ceil(px * (0.3 + s + e + Math.max(sh, gl)));
  }

  /** Obrazek słowa lub litery: warstwa tylna (cień, obrys, bryła) i przednia (wypełnienie). */
  P.sprite = function (chars, xs, w, px, pt, pk) {
    var key = chars.join('') + '|' + px.toFixed(1) + '|' + pk, c = this.cache.get(key); if (c) return c;
    if (this.cache.size > 900) this.cache.clear();
    var st = this.style, p = pad(st, px, pt), h = Math.ceil(px * 1.5), CW = Math.ceil(w) + p * 2, CH = h + p * 2, base = p + h / 2 + px * 0.36;
    var back = cnv(CW, CH), g = back.getContext('2d'), front = cnv(CW, CH), f = front.getContext('2d');
    [g, f].forEach(function (q) { q.font = fontCss(st, px); q.textBaseline = 'alphabetic'; q.lineJoin = 'round'; q.miterLimit = 2; });
    var each = function (q, fn, dx, dy) { for (var i = 0; i < chars.length; i++) q[fn](chars[i], p + xs[i] + (dx || 0), base + (dy || 0)); };
    var sw = pt.stroke ? pt.stroke.w * px * 2 : 0, sw2 = pt.stroke2 ? sw + pt.stroke2.w * px * 2 : 0, any = false;
    if (pt.glow) {
      any = true; g.save(); g.shadowColor = pt.glow.c; g.fillStyle = pt.glow.c; g.strokeStyle = pt.glow.c;
      [1, 0.5, 0.22].forEach(function (k) { g.shadowBlur = pt.glow.b * px * k * 2; if (sw) { g.lineWidth = sw; each(g, 'strokeText'); } else each(g, 'fillText'); });
      g.restore();
    }
    if (pt.shadow) {
      any = true; g.save(); g.shadowColor = pt.shadow.c; g.shadowBlur = pt.shadow.b * px; g.shadowOffsetX = pt.shadow.x * px + 9999; g.shadowOffsetY = pt.shadow.y * px;
      g.fillStyle = g.strokeStyle = '#000'; g.lineWidth = Math.max(sw, sw2); if (g.lineWidth > 1) each(g, 'strokeText', -9999); each(g, 'fillText', -9999); g.restore();
    }
    if (pt.ext) {
      any = true; var n = Math.max(2, Math.ceil(pt.ext.d * px / 1.5)), an = (pt.ext.a == null ? 60 : pt.ext.a) * PI / 180, i, dx, dy;
      for (i = n; i >= 1; i--) {
        dx = Math.cos(an) * pt.ext.d * px * i / n; dy = Math.sin(an) * pt.ext.d * px * i / n;
        g.fillStyle = g.strokeStyle = pt.ext.c; if (sw) { g.lineWidth = sw; each(g, 'strokeText', dx, dy); } each(g, 'fillText', dx, dy);
      }
    }
    if (sw2) { any = true; g.strokeStyle = paintOf(g, pt.stroke2.c, p, base - px * 0.8, p + w, base + px * 0.2); g.lineWidth = sw2; each(g, 'strokeText'); }
    if (sw) { any = true; g.strokeStyle = paintOf(g, pt.stroke.c, p, base - px * 0.8, p + w, base + px * 0.2); g.lineWidth = sw; each(g, 'strokeText'); }
    if (pt.fill !== 'none') {
      f.fillStyle = paintOf(f, pt.fill, p, base - px * 0.76, p + w, base + px * 0.08); each(f, 'fillText');
      if (pt.pat || pt.gloss) {
        f.globalCompositeOperation = 'source-atop';
        if (pt.pat) {
          f.fillStyle = f.strokeStyle = pt.pat.c; var s = px * 0.13, a, b;
          if (pt.pat.t === 'stripes') { f.lineWidth = s * 0.5; for (a = -CH; a < CW + CH; a += s) { f.beginPath(); f.moveTo(a, 0); f.lineTo(a - CH * 0.6, CH); f.stroke(); } }
          if (pt.pat.t === 'lines') { for (a = 0; a < CH; a += s * 0.75) f.fillRect(0, a, CW, s * 0.28); }
          if (pt.pat.t === 'dots') { for (b = 0, a = base + px * 0.05; a > base - px * 0.8; a -= s * 0.62, b++) { var rad = s * 0.34 * cl(1 - (base - a) / (px * 0.75)); if (rad > 0.2) for (var q = (b % 2) * s * 0.36; q < CW; q += s * 0.72) { f.beginPath(); f.arc(q, a, rad, 0, 7); f.fill(); } } }
          if (pt.pat.t === 'half') f.fillRect(0, base - px * 0.36, CW, CH);
        }
        if (pt.gloss) { f.fillStyle = 'rgba(255,255,255,' + pt.gloss + ')'; f.fillRect(0, 0, CW, base - px * 0.38); }
        f.globalCompositeOperation = 'source-over';
      }
    }
    c = { b: any ? back : null, f: front, p: p, ox: p + w / 2, oy: CH / 2, w: CW, h: CH, iw: w, id: key };
    this.cache.set(key, c);
    return c;
  };
  P.tint = function (s, col) {
    var k = 't' + col; if (s[k]) return s[k];
    var c = cnv(s.w, s.h), g = c.getContext('2d'); g.drawImage(s.f, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, s.w, s.h);
    return (s[k] = c);
  };

  /** Wygląd słowa zależnie od stanu: 0 = przed, 1 = teraz mówione, 2 = po. */
  P.paintFor = function (w, i, state) {
    var st = this.style, o = { fill: st.fill, stroke: st.stroke, stroke2: st.stroke2, shadow: st.shadow, glow: st.glow, ext: st.ext, gloss: st.gloss, pat: st.pat }, k = 'b';
    if (st.alt && st.alt.length) { o.fill = st.alt[i % st.alt.length]; k = 'a' + (i % st.alt.length); }
    if (st.past && state === 2) { o.fill = st.past; k = 'p'; }
    if (st.act && state === 1) {
      k = 'x' + (st.act.fill ? '' : k);
      if (st.act.fill) { o.fill = st.act.fill; o.pat = null; }
      if (st.act.glow) o.glow = st.act.glow;
      if (st.act.stroke) o.stroke = st.act.stroke;
      if (st.act.ext) o.ext = st.act.ext;
    }
    if (w.hl) { o.fill = st.kw; o.pat = null; k += 'h'; }
    return { p: o, k: k };
  };

  /** Lista rzeczy do narysowania w chwili t. Dwie identyczne listy = identyczna klatka. */
  P.ops = function (cap, t) {
    var st = this.style, L = this.layout(cap), px = L.px, ops = [], self = this, T = t - cap.start, n = cap.words.length;
    var ind = Math.min(st.ind, (cap.end - cap.start) * 0.5), fIn = IN[st.inn] ? IN[st.inn][1] : IN.none[1], fOut = OUT[st.out] ? OUT[st.out][1] : OUT.none[1], fLoop = LOOP[st.loop] ? LOOP[st.loop][1] : LOOP.none[1];
    var G = U(), od = Math.min(0.16, (cap.end - cap.start) * 0.25), act = -1, i;
    if (st.scope === 'phrase') fIn(G, ind > 0 ? cl(T / ind) : 1, cap.i);
    if (st.out !== 'none' && t > cap.end - od) fOut(G, cl((t - cap.end + od) / od));
    if (st.loopScope === 'phrase') fLoop(G, t, cap.i);
    G.r += st.tilt * PI / 180 * (st.tiltAlt && cap.i % 2 ? -1 : 1);
    for (i = 0; i < n; i++) if (t >= cap.words[i].start - 0.02) act = i;

    var units = [];
    cap.words.forEach(function (w, i) {
      var it = L.items[i], state = i === act ? 1 : i < act ? 2 : 0, u = U(), vis = true, sinceW = t - w.start + 0.02;
      if (st.reveal) { if (sinceW < 0) vis = false; else if (st.scope === 'word') fIn(u, cl(sinceW / Math.min(st.ind, Math.max(0.08, w.end - w.start + 0.12))), i); }
      else if (st.scope === 'word') fIn(u, cl((T - i * st.stag * 2) / (st.ind || 0.01)), i);
      if (st.dim < 1 && state === 0 && !st.reveal) u.a *= st.dim;
      if (st.loopScope === 'word') fLoop(u, t, i);
      if (st.act && state === 1 && (ACT[st.act.a])) ACT[st.act.a][1](u, sinceW / 0.16, st.act.s || 1, i);
      units.push({ w: w, it: it, i: i, u: u, vis: vis, state: state, since: sinceW });
    });

    /* tła */
    var bx = st.box, hh = px * 0.5;
    if (bx) {
      var B = function (x, y, w, h, u, col) { ops.push({ t: 'box', x: x, y: y, w: w, h: h, u: u, c: col || bx.c, r: bx.r * px, st: bx.st, sh: bx.sh, k: bx.k || 0 }); };
      var PX = bx.px * px, PY = bx.py * px;
      if (bx.m === 'block') B(-L.w / 2 - PX, -L.h / 2 - PY + px * 0.04, L.w + 2 * PX, L.h + 2 * PY, U());
      if (bx.m === 'line') L.lines.forEach(function (l) {
        var vis = l.i.filter(function (q) { return units[q].vis; }); if (!vis.length) return;
        var a = L.items[vis[0]], b = L.items[vis[vis.length - 1]]; B(a.x - PX, l.y - hh - PY, b.x + b.w - a.x + 2 * PX, 2 * hh + 2 * PY, U());
      });
      if (bx.m === 'word') units.forEach(function (q) { if (q.vis) B(q.it.x - PX, q.it.y - hh - PY, q.it.w + 2 * PX, 2 * hh + 2 * PY, q.u, bx.alt ? bx.alt[q.i % bx.alt.length] : q.state === 1 && st.act && st.act.box ? st.act.box : null); });
      if ((bx.m === 'act' || bx.m === 'under' || bx.m === 'mark') && act >= 0 && units[act].vis) {
        var c = units[act], q = cl(c.since / 0.11), e = EZ.out(q), pv = act > 0 && L.items[act - 1].line === c.it.line && bx.slide !== 0 ? L.items[act - 1] : null;
        var x = pv ? pv.x + (c.it.x - pv.x) * e : c.it.x, w = pv ? pv.w + (c.it.w - pv.w) * e : c.it.w, ub = U();
        if (!pv && act >= 0 && bx.m === 'act') { ub.sx = ub.sy = 0.75 + 0.25 * EZ.back(q); ub.a = cl(q * 3); }
        ub.y = c.u.y; ub.r = c.u.r;
        if (bx.m === 'act') B(x - PX, c.it.y - hh - PY, w + 2 * PX, 2 * hh + 2 * PY, ub);
        else if (bx.m === 'under') B(x, c.it.y + px * 0.42, w, px * 0.12, ub);
        else B(x - PX, c.it.y + px * 0.02, (w + 2 * PX) * (pv ? 1 : e), px * 0.4, ub);
      }
    }

    /* litery i słowa */
    var fr = [], li = 0;
    units.forEach(function (q) {
      var it = q.it, pt = self.paintFor(q.w, q.i, q.state), letters = st.scope === 'letter' || (st.loop !== 'none' && st.loopScope === 'letter');
      if (!q.vis && st.scope !== 'letter') return;
      if (st.reveal && q.since < 0) return;
      if (!letters) { fr.push({ s: self.sprite(it.m.chars, it.m.xs, it.w, px, pt.p, pt.k), x: it.cx, y: it.y, u: q.u, w: 0 }); if (st.wipe && q.state === 1) wipe(q, it, fr[fr.length - 1]); return; }
      var len = it.m.chars.length;
      it.m.chars.forEach(function (ch, k) {
        var u = Object.assign({}, q.u), cw = self.cw(st, px, ch), start = st.reveal ? q.since - k * Math.min(st.stag, (q.w.end - q.w.start) / (len + 1)) : T - li * st.stag;
        li++;
        if (st.scope === 'letter') { if (start < 0 && (st.reveal || st.inn !== 'none')) return; fIn(u, cl(start / (st.ind || 0.01)), li); }
        if (st.loopScope === 'letter') fLoop(u, t, li);
        // litera dziedziczy ruch słowa względem jego środka
        var lx = it.x + it.m.xs[k] + cw / 2;
        fr.push({ s: self.sprite([ch], [0], cw, px, pt.p, pt.k), x: it.cx + (lx - it.cx) * q.u.sx, y: it.y, u: u });
      });
    });
    function wipe(q, it, f) {
      var prog = cl((t - q.w.start) / Math.max(0.08, q.w.end - q.w.start)), pk = { p: Object.assign({}, self.paintFor(q.w, q.i, 0).p), k: 'w' };
      f.s = self.sprite(it.m.chars, it.m.xs, it.w, px, pk.p, pk.k);
      var on = Object.assign({}, pk.p, { fill: st.past || (st.act && st.act.fill) || st.kw, stroke: pk.p.stroke, pat: null }), s2 = self.sprite(it.m.chars, it.m.xs, it.w, px, on, 'W');
      fr.push({ s: s2, x: it.cx, y: it.y, u: Object.assign({}, q.u, { c1: prog }), only: 1 });
    }
    fr.forEach(function (f) { if (f.s.b && !f.only) ops.push({ t: 'b', f: f }); });
    fr.forEach(function (f) { ops.push({ t: 'f', f: f }); });
    return { G: G, ops: ops, L: L };
  };
  P.cw = function (st, px, ch) { var k = 'cw' + ch + px.toFixed(1), c = this.cache.get(k); if (c === undefined) { MG.font = fontCss(st, px); c = MG.measureText(ch).width; this.cache.set(k, c); } return c; };

  function r3(x) { return Math.round(x * 500); }
  function us(u) { return [r3(u.x), r3(u.y), r3(u.sx), r3(u.sy), r3(u.r), r3(u.a), r3(u.b), r3(u.k), r3(u.c1), r3(u.v), r3(u.g)].join(); }
  /** Podpis klatki, żeby nie rysować jej drugi raz. */
  P.sig = function (cap, o) {
    return cap.i + '/' + us(o.G) + '/' + o.ops.map(function (q) { return q.t === 'box' ? 'B' + [r3(q.x / 50), r3(q.w / 50), r3(q.y / 50)].join() + us(q.u) : q.t === 'b' ? '' : q.f.s.id + r3(q.f.x / 50) + us(q.f.u); }).join(';');
  };

  P.paint = function (ctx, o, dy) {
    var self = this, st = this.style, px = o.L.px, G = o.G, pl = this.place;
    if (G.a <= 0.004) return;
    ctx.save();
    ctx.translate(this.W * pl.x + G.x * px, this.H * pl.y + G.y * px - (dy || 0));
    ctx.transform(1, 0, Math.tan(-G.k), 1, 0, 0); ctx.rotate(G.r); ctx.scale(G.sx, G.sy);
    if (st.skew) ctx.transform(1, 0, Math.tan(-st.skew * PI / 180), 1, 0, 0);
    if (G.c1 < 1) { ctx.beginPath(); ctx.rect(-o.L.w / 2 - px, -o.L.h, (o.L.w + 2 * px) * G.c1, o.L.h * 2); ctx.clip(); }
    if (G.v < 1) { ctx.beginPath(); ctx.rect(-this.W, -o.L.h / 2 - px - G.y * px, this.W * 2, o.L.h + px * 1.25); ctx.clip(); }
    o.ops.forEach(function (q) {
      var u, al;
      if (q.t === 'box') {
        u = q.u; al = G.a * u.a; if (al <= 0.004) return;
        ctx.save(); ctx.globalAlpha = al; ctx.translate(q.x + q.w / 2 + u.x * px, q.y + q.h / 2 + u.y * px); ctx.rotate(u.r); ctx.scale(u.sx, u.sy); if (q.k) ctx.transform(1, 0, Math.tan(-q.k * PI / 180), 1, 0, 0);
        if (q.sh) { rr(ctx, -q.w / 2 + q.sh.x * px, -q.h / 2 + q.sh.y * px, q.w, q.h, q.r); ctx.fillStyle = q.sh.c; ctx.fill(); }
        rr(ctx, -q.w / 2, -q.h / 2, q.w, q.h, q.r);
        if (q.c !== 'none') { ctx.fillStyle = paintOf(ctx, q.c, -q.w / 2, -q.h / 2, q.w / 2, q.h / 2); ctx.fill(); }
        if (q.st) { ctx.strokeStyle = q.st.c; ctx.lineWidth = q.st.w * px; ctx.stroke(); }
        ctx.restore(); return;
      }
      u = q.f.u; al = G.a * u.a; if (al <= 0.004 || u.sx === 0 || u.sy === 0) return;
      var s = q.f.s, img = q.t === 'b' ? s.b : s.f;
      ctx.save(); ctx.globalAlpha = Math.min(1, al);
      if (u.v < 1) { ctx.beginPath(); ctx.rect(q.f.x - s.w, q.f.y - px * 0.75, s.w * 2, px * 1.35); ctx.clip(); }
      ctx.translate(q.f.x + u.x * px, q.f.y + u.y * px);
      if (u.k) ctx.transform(1, 0, Math.tan(-u.k), 1, 0, 0);
      if (u.r) ctx.rotate(u.r);
      if (u.sx !== 1 || u.sy !== 1) ctx.scale(u.sx, u.sy);
      var bl = (u.b + G.b) * px; if (bl > 0.3) ctx.filter = 'blur(' + bl.toFixed(1) + 'px)';
      var gl = u.g || G.g;
      if (gl && q.t === 'f') {
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= 0.9;
        ctx.drawImage(self.tint(s, '#ff0040'), -s.ox - gl * px, -s.oy); ctx.drawImage(self.tint(s, '#00e5ff'), -s.ox + gl * px, -s.oy);
        ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = Math.min(1, al);
      }
      if (u.c1 < 1) { var x1 = s.p * 0.4 + (s.iw + s.p * 1.2) * u.c1; if (q.f.only) x1 = s.p + s.iw * u.c1; if (x1 > 0.5) ctx.drawImage(img, 0, 0, x1, s.h, -s.ox, -s.oy, x1, s.h); }
      else ctx.drawImage(img, -s.ox, -s.oy);
      ctx.restore();
    });
    ctx.restore();
  };
  P.draw = function (ctx, cap, t) { this.paint(ctx, this.ops(cap, t), 0); };
  N.at = function (caps, t) { // wyszukiwanie binarne
    var a = 0, b = caps.length - 1;
    while (a <= b) { var m = (a + b) >> 1; if (t < caps[m].start) b = m - 1; else if (t >= caps[m].end) a = m + 1; else return caps[m]; }
    return null;
  };
  /** Pas obrazu, w którym mieszczą się wszystkie napisy razem z ruchem i poświatą. */
  P.band = function (caps) {
    var self = this, st = this.style, top = 0, unit = st.size * this.place.scale * Math.min(this.W, this.H) / 1080, big = /rain|bounce|scatter/.test(st.inn) ? 2.2 : /stamp|shake|spin|zoom/.test(st.inn) ? 1.5 : 1;
    caps.forEach(function (c) { var L = self.layout(c); top = Math.max(top, L.h / 2 * (big > 1.4 && st.scope === 'phrase' ? 2.2 : 1.25) + Math.abs(Math.sin(st.tilt * PI / 180)) * L.w / 2); });
    var e = top + unit * big + pad(st, unit, st) * 0.8, y = this.H * this.place.y, a = Math.max(0, Math.floor((y - e) / 16) * 16), b = Math.min(this.H, Math.ceil((y + e) / 16) * 16);
    if ((b - a) % 2) b = Math.max(a + 2, b - 1);
    return { y: a, h: b - a };
  };

  window.LCCaps = N;
  if (typeof module !== 'undefined' && module.exports) module.exports = N;
})();
