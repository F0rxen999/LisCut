/* LisCut – dopasowanie liter do dźwięku.
   Whisper zna tylko przybliżony czas słowa. Tutaj mała sieć (js/glos-dane.js) rozpoznaje co 10 ms, jaka głoska brzmi,
   a programowanie dynamiczne układa na tym głoski wykreślanego słowa i jego sąsiadów. Dzięki temu wiadomo, gdzie kończy się "k", a zaczyna "u". */
(function () {
  var C = typeof window !== 'undefined' ? window.LCCore : null, G = {};   // w panelu Premiere istnieje i window, i module
  var CL = 'sil a e i y o u @ ae U p b t d k g f v s z S Z C x T D m n N l r R w j'.split(' '), IX = {};
  CL.forEach(function (c, i) { IX[c] = i; });
  var VOW = 'a e i y o u @ ae U'.split(' ');
  G.CL = CL;

  /* ---------- Litery na głoski ----------
     Wynik: [{n: ile liter, p: [głoski]}]. Litera niema ma puste p i dzieli czas z następną. */
  var PLV = 'aąeęioóuy', SOFT = { c: ['t', 'C'], s: ['C'], z: ['Z'], n: ['n'] };
  var PL3 = { dzi: ['d', 'Z'] }, PL2 = { ch: ['x'], cz: ['t', 'S'], sz: ['S'], rz: ['Z'], dz: ['d', 'z'], 'dź': ['d', 'Z'], 'dż': ['d', 'Z'], sh: ['S'], th: ['t'], qu: ['k', 'v'], oo: ['u'], ee: ['i'] };
  var PL1 = { a: ['a'], b: ['b'], c: ['t', 's'], 'ć': ['t', 'C'], d: ['d'], e: ['e'], f: ['f'], g: ['g'], h: ['x'], i: ['i'], j: ['j'], k: ['k'], l: ['l'], 'ł': ['w'], m: ['m'], n: ['n'], 'ń': ['n'], o: ['o'], 'ó': ['u'], p: ['p'], q: ['k'], r: ['r'], s: ['s'], 'ś': ['C'], t: ['t'], u: ['u'], v: ['v'], w: ['v'], x: ['k', 's'], y: ['y'], z: ['z'], 'ź': ['Z'], 'ż': ['Z'], 'ä': ['e'], 'ö': ['U'], 'ü': ['U'], 'ß': ['s'] };
  var HARD = { b: 'p', d: 't', g: 'k', v: 'f', z: 's', Z: 'S' }, VOICED = 'bdgvzZ', UNV = 'ptkfsSCx';
  function polish(w) {
    var o = [], i = 0, c, nx, t;
    while (i < w.length) {
      t = w.substr(i, 3); if (PL3[t]) { if (PLV.indexOf(w[i + 3] || '-') >= 0) { o.push({ n: 3, p: ['d', 'Z'] }); } else { o.push({ n: 2, p: ['d', 'Z'] }); o.push({ n: 1, p: ['i'] }); } i += 3; continue; }
      t = w.substr(i, 2); if (PL2[t] && !(t === 'rz' && /^mar/.test(w) && w[i + 2] === 'n')) { o.push({ n: 2, p: PL2[t].slice() }); i += 2; continue; }
      c = w[i]; nx = w[i + 1] || '';
      if (SOFT[c] && nx === 'i') {
        o.push({ n: 1, p: SOFT[c].slice() }); i++;
        if (PLV.indexOf(w[i + 1] || '-') >= 0) o.push({ n: 1, p: [] }); else o.push({ n: 1, p: ['i'] });   // "ci" przed samogłoską to samo zmiękczenie
        i++; continue;
      }
      if (c === 'i' && nx && PLV.indexOf(nx) >= 0 && i) { o.push({ n: 1, p: [] }); i++; continue; }         // pie, bia, kie
      if (c === 'ą' || c === 'ę') {
        var q = c === 'ą' ? 'o' : 'e', a = w.substr(i + 1, 2);
        if (!nx) o.push({ n: 1, p: c === 'ą' ? ['o', 'w'] : ['e'] });
        else if (/^[pb]/.test(a)) o.push({ n: 1, p: [q, 'm'] });
        else if (/^[kg]/.test(a)) o.push({ n: 1, p: [q, 'N'] });
        else if (/^[tdcń]/.test(a) && a !== 'ch') o.push({ n: 1, p: [q, 'n'] });
        else if (/^[lł]/.test(a)) o.push({ n: 1, p: [q] });
        else o.push({ n: 1, p: [q, 'w'] });
        i++; continue;
      }
      if (c === nx && PLV.indexOf(c) < 0 && PL1[c]) { o.push({ n: 2, p: PL1[c].slice() }); i += 2; continue; }
      o.push({ n: 1, p: (PL1[c] || []).slice() }); i++;
    }
    // udźwięcznienia: "kurew" kończy się na f, "wkurw" zaczyna się od f, "twój" to t-f
    var f = []; o.forEach(function (x) { x.p.forEach(function (_, k) { f.push([x, k]); }); });
    var g = function (k) { return f[k] ? f[k][0].p[f[k][1]] : ''; }, s = function (k, v) { f[k][0].p[f[k][1]] = v; }, k;
    for (k = f.length - 1; k >= 0; k--) if (HARD[g(k)] && (k === f.length - 1 || UNV.indexOf(g(k + 1)) >= 0)) s(k, HARD[g(k)]);
    for (k = 1; k < f.length; k++) if (UNV.indexOf(g(k - 1)) >= 0 && (g(k) === 'v' || g(k) === 'Z' && f[k][0].n === 2 && f[k][0].p.length === 1)) s(k, HARD[g(k)]);
    return o;
  }
  /* Niemiecki i angielski: lista wzorów od najdłuższego. Angielska obejmuje to, co trafia się w przekleństwach, reszta jest przybliżona. */
  function table(txt) { var t = {}, m = 0; txt.trim().split(/\s+/).forEach(function (x) { var a = x.split(':'); t[a[0]] = a[1] ? a[1].split(',') : []; m = Math.max(m, a[0].length); }); return { t: t, m: m }; }
  var DE = table('tsch:t,S tch:t,S sh:S sch:S chs:k,s ch:x ck:k ph:f qu:k,v th:t tz:t,s ss:s ß:s ei:a,y ai:a,y ey:a,y eu:o,y äu:o,y au:a,u ie:i ee:e aa:a oo:o ah:a eh:e ih:i oh:o uh:u äh:e öh:U üh:U ng:N nk:N,k pf:p,f dt:t ' +
    'a:a ä:e b:b c:k d:d e:e f:f g:g h:x i:y j:j k:k l:l m:m n:n o:o ö:U p:p q:k r:r s:z t:t u:u ü:U v:f w:v x:k,s y:U z:t,s ll:l mm:m nn:n pp:p tt:t ff:f rr:r bb:b dd:d gg:g');
  function german(w) {
    var o = greedy(w, DE), at = 0;
    o.forEach(function (x, i) {
      var s = w.substr(at, x.n), last = at + x.n === w.length, pv = w[at - 1] || '', nx = w[at + x.n] || ''; 
      if (s === 'ch') x.p = [/[aou]/.test(pv) ? 'x' : pv === 's' ? 'k' : 'C'];
      else if (s === 's' && (last || !/[aeiouäöüy]/.test(nx))) x.p = [(nx === 't' || nx === 'p') && (!at || /^(ver|be|an|ge|zu)$/.test(w.slice(0, at))) ? 'S' : 's'];
      else if ((last || /[tsf]/.test(nx)) && x.p.length === 1 && 'bdg'.indexOf(x.p[0]) >= 0) x.p = [HARD[x.p[0]]];
      else if (s === 'e' && (last || w.length - at === 2 && /[nsmlt]/.test(nx) && o.length > 2)) x.p = ['@'];
      else if (s === 'r' && (last || /^[sn]/.test(nx)) && pv === 'e' && /[aeiouäöü].*er$/.test(w.slice(0, at + 1))) { x.p = []; o[i - 1].p = ['@']; }
      else if (s === 'u' && /fuck/.test(w.substr(at - 1, 4))) x.p = ['a'];
      at += x.n;
    });
    return o;
  }
  var EN = table('tch:t,S dge:d,Z igh:a,y ough:o ing:y,N sh:S ch:t,S ck:k th:T ph:f wh:w qu:k,w ng:N gg:g ss:s tt:t ll:l pp:p mm:m nn:n dd:d bb:b ff:f rr:R zz:z cc:k kk:k ee:i ea:i oo:u ou:a,u ow:a,u oa:o,u ay:e,y ai:e,y oy:o,y oi:o,y ar:a,R or:o,R er:@ ir:@ ur:@ ' +
    'a:ae b:b c:k d:d e:e f:f g:g h:x i:y j:d,Z k:k l:l m:m n:n o:a p:p q:k r:R s:s t:t u:a v:v w:w x:k,s y:i z:z');
  var ENW = [[/mother/, 'm:m o:a th:D er:@'], [/hole/, 'h:x o:o,u l:l e:'], [/whore/, 'wh:x o:o,R r: e:'], [/arse/, 'a:a r: s:s e:'], [/head/, 'h:x ea:e d:d'], [/pussy/, 'p:p u:u ss:s y:i'], [/pussies/, 'p:p u:u ss:s ie:i s:z'], [/bull/, 'b:b u:u ll:l'], [/god/, 'g:g o:a d:d'], [/damned/, 'd:d a:ae mn:m e: d:d'], [/damn/, 'd:d a:ae mn:m'], [/bastard/, 'b:b a:ae s:s t:t ar:@ d:d'], [/douche/, 'd:d ou:u ch:S e:'], [/(nigg|fagg)a/, 'i:y gg:g a:@'], [/ked$/, 'k:k e: d:t'], [/cked/, 'ck:k e: d:t'], [/ssed/, 'ss:s e: d:t'], [/bitches/, 'b:b i:y tch:t,S e:y s:z'], [/crap/, 'c:k r:R a:ae p:p'], [/stupid/, 's:s t:t u:u p:p i:y d:d'], [/bloody/, 'b:b l:l oo:a d:d y:i'], [/idiot/, 'i:y d:d i:i o:@ t:t'], [/moron/, 'm:m o:o r:R o:a n:n'], [/slut/, 's:s l:l u:a t:t'], [/wank/, 'w:w a:ae n:N k:k'], [/twat/, 't:t w:w a:a t:t'], [/faggot/, 'f:f a:ae gg:g o:@ t:t']].map(function (x) { return [x[0], x[1].split(' ').map(function (y) { var a = y.split(':'); return { n: a[0].length, p: a[1] ? a[1].split(',') : [] }; })]; });
  function greedy(w, T) { var o = [], i = 0, k; while (i < w.length) { for (k = T.m; k > 0; k--) if (T.t[w.substr(i, k)] && i + k <= w.length) break; if (!k) { o.push({ n: 1, p: [] }); i++; continue; } o.push({ n: k, p: T.t[w.substr(i, k)].slice() }); i += k; } return o; }
  function english(w) {
    for (var i = 0; i < ENW.length; i++) { var m = ENW[i][0].exec(w), z = 0; if (!m) continue; ENW[i][1].forEach(function (x) { z += x.n; }); if (z !== m[0].length) continue; return (m.index ? english(w.slice(0, m.index)) : []).concat(ENW[i][1].map(function (x) { return { n: x.n, p: x.p.slice() }; }), m.index + z < w.length ? english(w.slice(m.index + z)) : []); }
    var o = greedy(w, EN); if (w.length > 3 && /[^aeiou]e$/.test(w)) o[o.length - 1].p = []; return o;
  }
  G.phones = function (word, lang) {
    if (/[*#_]/.test(word)) {   // Whisper czasem sam gwiazdkuje. Gwiazdka to dowolna głoska, reszta liter normalnie.
      var all = []; word.toLowerCase().split(/([*#_])/).forEach(function (x) { if (/^[*#_]$/.test(x)) all.push({ n: 1, p: ['?'] }); else if (x) all = all.concat(G.phones(x, lang) || [{ n: x.length, p: [] }]); }); return all;
    }
    var w = word.toLowerCase(), o = (lang === 'en' ? english : lang === 'de' ? german : polish)(w);
    if (!o.some(function (x) { return x.p.length; })) return null;
    return o;
  };

  /* ---------- Cechy dźwięku ---------- */
  var N = 512, W = 400, H = 160, B = 40, win = null, fb = null, cs = null, sn = null, rev = null;
  function init() {
    var i, k, m = function (f) { return 2595 * Math.log10(1 + f / 700); }, im = function (x) { return 700 * (Math.pow(10, x / 2595) - 1); }, p = [];
    win = new Float32Array(W); for (i = 0; i < W; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / W);
    for (i = 0; i < B + 2; i++) p.push(im(m(60) + (m(7600) - m(60)) * i / (B + 1)));
    fb = []; for (i = 0; i < B; i++) { var a = [], from = -1; for (k = 0; k <= N / 2; k++) { var f = k * 16000 / N, v = Math.max(0, Math.min((f - p[i]) / (p[i + 1] - p[i]), (p[i + 2] - f) / (p[i + 2] - p[i + 1]))); if (v > 0) { if (from < 0) from = k; a.push(v); } } fb.push([from, a]); }
    cs = new Float32Array(N / 2); sn = new Float32Array(N / 2); for (i = 0; i < N / 2; i++) { cs[i] = Math.cos(2 * Math.PI * i / N); sn[i] = -Math.sin(2 * Math.PI * i / N); }
    rev = new Uint16Array(N); for (i = 0; i < N; i++) { var r = 0; for (k = 0; k < 9; k++) if (i >> k & 1) r |= 1 << (8 - k); rev[i] = r; }
  }
  function fft(re, im) {
    var s, h, i, k, t, a, b, xr, xi;
    for (s = 2; s <= N; s <<= 1) { h = s >> 1; t = N / s; for (i = 0; i < N; i += s) for (k = 0; k < h; k++) { a = i + k; b = a + h; xr = re[b] * cs[k * t] - im[b] * sn[k * t]; xi = re[b] * sn[k * t] + im[b] * cs[k * t]; re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi; } }
  }
  /** Znormalizowane log-mel, B wartości na ramkę. */
  G.feats = function (pcm, from, to) {
    if (!win) init();
    from = Math.max(0, from | 0); to = Math.min(pcm.length, to | 0); var T = Math.floor((to - from - W) / H) + 1, t, i, b, x;
    if (T < 8) return null;
    var M = new Float32Array(T * B), e = new Float32Array(T), re = new Float32Array(N), im = new Float32Array(N), pw = new Float32Array(N / 2 + 1);
    for (t = 0; t < T; t++) {
      re.fill(0); im.fill(0); for (i = 0; i < W; i++) re[rev[i]] = pcm[from + t * H + i] / 32768 * win[i];
      fft(re, im); for (i = 0; i <= N / 2; i++) pw[i] = re[i] * re[i] + im[i] * im[i];
      for (b = 0, x = 0; b < B; b++) { var f = fb[b], v = 0; for (i = 0; i < f[1].length; i++) v += pw[f[0] + i] * f[1][i]; M[t * B + b] = v + 1e-11; x += v; }
      e[t] = Math.log10(x + 1e-10);
    }
    var srt = Array.prototype.slice.call(e).sort(function (a, c) { return a - c; }), P = srt[Math.min(T - 1, Math.round((T - 1) * 0.9))], fl = Math.pow(10, P - 7), mean = new Float64Array(B), n = 0;
    for (i = 0; i < M.length; i++) M[i] = Math.log10(M[i] + fl);
    for (t = 0; t < T; t++) if (e[t] > P - 2.5) { n++; for (b = 0; b < B; b++) mean[b] += M[t * B + b]; }
    for (t = 0; t < T; t++) for (b = 0; b < B; b++) M[t * B + b] -= mean[b] / (n || 1);
    // cisza: 30 dB pod głośnymi ramkami i blisko najcichszych w tym kawałku
    var low = srt[Math.round((T - 1) * 0.05)], quiet = new Uint8Array(T); for (t = 0; t < T; t++) quiet[t] = e[t] < P - 3 && e[t] < low + 0.9 ? 1 : 0;
    return { T: T, x: M, from: from, quiet: quiet };
  };

  /* ---------- Sieć ---------- */
  var net = null, EN0 = {}, ABC = '.aeiyou@AUpbtdkgfvszSZCxTDmnNlrRwj';
  /** Głoski sąsiada. Angielskiej pisowni nie da się czytać z reguł, więc częste słowa są w słowniku, a inne to "cokolwiek". */
  function around(text, lang) {
    var w = C.split(text).core.toLowerCase().replace(/\u2019/g, "'"), p;
    if (lang === 'en') { if (C.detect(w, 'en')) return G.phones(w, lang); p = EN0[w]; return p ? [{ n: w.length, p: p.split('').map(function (c) { return CL[ABC.indexOf(c)]; }) }] : null; }
    return G.phones(w, lang);
  }
  /** dane: {h, layers:[{i,o,k,d,s:base64 int8, g:[skala kanału], b:[przesunięcie]}]} */
  G.load = function (d) {
    EN0 = {}; (d.en || '').split('|').forEach(function (x) { x = x.split(' '); EN0[x[0]] = x[1]; });
    net = d.layers.map(function (l) {
      var raw = typeof atob === 'function' ? Uint8Array.from(atob(l.w), function (c) { return c.charCodeAt(0); }) : Uint8Array.from(Buffer.from(l.w, 'base64')), q = new Int8Array(raw.buffer), w = new Float32Array(q.length), n = l.i * l.k, o, i;
      for (o = 0; o < l.o; o++) for (i = 0; i < n; i++) w[o * n + i] = q[o * n + i] * l.g[o];   // układ: wyjście, czas, wejście
      return { i: l.i, o: l.o, k: l.k, d: l.d, w: w, b: Float32Array.from(l.b) };
    });
  };
  function conv(l, x, T, relu, add) {
    var I = l.i, O = l.o, K = l.k, D = l.d, w = l.w, y = new Float32Array(T * O), h = (K - 1) / 2, t, o, k, i, s, p, q, u, buf = new Float32Array(K * I);
    for (t = 0; t < T; t++) {
      for (k = 0; k < K; k++) { u = t + (k - h) * D; if (u < 0 || u >= T) buf.fill(0, k * I, k * I + I); else for (i = 0, p = u * I, q = k * I; i < I; i++) buf[q + i] = x[p + i]; }
      // cztery wyjścia naraz: każdą próbkę wejścia czytamy raz, co w JS daje ponad dwukrotne przyspieszenie
      var L = K * I, O4 = O - O % 4, r = t * O, b;
      for (o = 0, p = 0; o < O4; o += 4, p += 4 * L) {
        var s0 = l.b[o], s1 = l.b[o + 1], s2 = l.b[o + 2], s3 = l.b[o + 3], p1 = p + L, p2 = p1 + L, p3 = p2 + L;
        for (i = 0; i < L; i++) { b = buf[i]; s0 += w[p + i] * b; s1 += w[p1 + i] * b; s2 += w[p2 + i] * b; s3 += w[p3 + i] * b; }
        y[r + o] = relu && s0 < 0 ? 0 : s0; y[r + o + 1] = relu && s1 < 0 ? 0 : s1; y[r + o + 2] = relu && s2 < 0 ? 0 : s2; y[r + o + 3] = relu && s3 < 0 ? 0 : s3;
      }
      for (; o < O; o++, p += L) { s = l.b[o]; for (i = 0; i < L; i++) s += w[p + i] * buf[i]; y[r + o] = relu && s < 0 ? 0 : s; }
      if (add) for (o = 0; o < O; o++) y[r + o] += x[r + o];
    }
    return y;
  }
  /** Logarytm prawdopodobieństwa każdej głoski w każdej ramce. */
  G.score = function (f) {
    var x = f.x, n = net.length, i, t, k, NC = CL.length;
    for (i = 0; i < n; i++) x = conv(net[i], x, f.T, i < n - 1, i > 0 && i < n - 1);
    for (t = 0; t < f.T; t++) { var m = -1e9, s = 0; for (k = 0; k < NC; k++) m = Math.max(m, x[t * NC + k]); for (k = 0; k < NC; k++) s += Math.exp(x[t * NC + k] - m); s = Math.log(s) + m; for (k = 0; k < NC; k++) x[t * NC + k] = Math.max(-9, x[t * NC + k] - s); }
    return x;
  };

  /* ---------- Układanie głosek na dźwięku ---------- */
  // typowa długość w ramkach po 10 ms i najkrótsza dopuszczalna
  var LEN = { a: 8, e: 7, i: 7, y: 6, o: 7, u: 7, '@': 6, ae: 10, U: 8, p: 7, b: 6, t: 6, d: 5, k: 7, g: 6, f: 8, v: 5, s: 9, z: 7, S: 9, Z: 6, C: 9, x: 7, T: 8, D: 5, m: 6, n: 6, N: 6, l: 5, r: 4, R: 5, w: 5, j: 5, sil: 10, '?': 7 };
  var RING = {}; VOW.concat('v z Z m n N l r R w j'.split(' ')).forEach(function (c) { RING[c] = 1; });   // te głoski zawsze słychać, w odróżnieniu od zwarcia przy k, p, t
  var MAX = 70;
  function durs(c, unit) { var v = VOW.indexOf(c) >= 0, m = Math.log(LEN[c] * unit), o = new Float32Array(MAX + 1), d, z; for (d = 1; d <= MAX; d++) { z = (Math.log(d) - m) / (d < LEN[c] * unit ? 0.6 : v ? 0.8 : 0.6); o[d] = -0.5 * Math.min(z * z, 2 * Math.abs(z) + 3) - (d < 2 ? 1.5 : 0); } return o; }
  /**
   * seq: [{c: klasa} | {gap: true} (cisza, może jej nie być) | {any: true} (cokolwiek, na brzegach)]
   * pen: kara za ramkę t dla elementu i, zwraca granice: czasy w ramkach, długość seq.length + 1
   */
  G.align = function (lp, T, seq, o) {
    var NC = CL.length, S = seq.length, i, t, d, k, cum = new Float32Array(T + 1), best = new Float64Array(T + 1).fill(-1e18), nb, from = [], unit = o.unit || 1, mx = new Float32Array(T), sc;
    for (t = 0; t < T; t++) { var m = -1e9; for (k = 0; k < NC; k++) m = Math.max(m, lp[t * NC + k]); mx[t] = m; }
    best[0] = 0;
    for (i = 0; i < S; i++) {
      var q = seq[i], ph = !q.any && !q.gap, c = q.gap ? 0 : IX[q.c]; nb = new Float64Array(T + 1).fill(-1e18); var fr = new Int16Array(T + 1).fill(-1);
      cum[0] = 0; for (t = 0; t < T; t++) cum[t + 1] = cum[t] + (q.any ? mx[t] - o.any : q.c === '?' ? mx[t] - 0.7 : lp[t * NC + c]) - (q.tgt && o.pen ? o.pen[t] : 0);
      if (ph) {
        var D = durs(q.c, unit);
        for (t = 1; t <= T; t++) for (d = 1; d <= MAX && d <= t; d++) { if (best[t - d] < -1e17) continue; sc = best[t - d] + cum[t] - cum[t - d] + D[d] * o.dw; if (sc > nb[t]) { nb[t] = sc; fr[t] = t - d; } }
      } else {   // dowolna długość, także zerowa
        var run = -1e18, ra = -1, cost = q.gap ? o.gap : 0;
        for (t = 0; t <= T; t++) { if (best[t] - cum[t] > run) { run = best[t] - cum[t]; ra = t; } nb[t] = run + cum[t] - cost; fr[t] = ra; if (best[t] > nb[t]) { nb[t] = best[t]; fr[t] = t; } }
      }
      best = nb; from.push(fr);
    }
    if (best[T] < -1e17) return null;
    var b = new Array(S + 1); b[S] = T; for (i = S - 1; i >= 0; i--) b[i] = from[i][b[i + 1]];
    return { b: b, score: best[T], mx: mx };
  };

  G.opt = { any: 1.6, gap: 0.8, dw: 1, near: 0.15, slope: 0.06, far: 1.5, retry: 0.7, better: 0.2, worst: 2.8 };
  /**
   * Dopasowuje słowo i do dźwięku. Ustawia w.fit = {t: granice liter, v: [dla litery: czy to samogłoska], q: pewność} albo w.fit = null.
   */
  G.fit = function (words, i, pcm, rate, lang) {
    var w = words[i], O = G.opt, f, g; if (!w || rate !== 16000 || !net) return null;
    var ph = G.phones(C.split(w.text).core, lang); w.fit = null; if (!ph || C.split(w.text).core.length < 2) return null;
    f = seek(words, i, pcm, rate, lang, ph, false);
    // słabo pasuje: Whisper mógł postawić słowo obok, więc szukamy szerzej i z większą liczbą sąsiadów
    if (!f || f.q > O.retry) { g = seek(words, i, pcm, rate, lang, ph, true); if (g && (!f || g.q < f.q - O.better)) f = g; }
    w.fit = f && f.q <= O.worst ? f : voiced(w, pcm, rate, ph); return w.fit;
  };
  /** Gdy słowa nie da się rozpoznać: litery rozkładamy tylko tam, gdzie słychać głos, nigdy na ciszy. */
  function voiced(w, pcm, rate, ph) {
    var a = Math.max(0, w.start - 0.15), n = Math.floor((Math.min(pcm.length / rate, w.end + 0.25) - a) * 100), e = [], t, k, m = 0, x, y, s;
    for (t = 0; t < n; t++) { for (k = Math.floor((a + t / 100) * rate), x = k + rate / 100, s = 0; k < x; k++) s += pcm[k] * pcm[k] || 0; e.push(Math.sqrt(s / rate * 100)); }
    m = e.slice().sort(function (p, q) { return q - p; })[Math.floor(n * 0.1)] || 0; if (m < 60) return null;
    // wyspy głosu: przerwa krótsza niż 90 ms to jeszcze to samo słowo. Bierzemy tę, która ma najwięcej wspólnego z czasem z Whispera.
    var isl = [], last = -99; for (t = 0; t < n; t++) if (e[t] > m * 0.12) { if (t - last > 9) isl.push([t, t + 1]); else isl[isl.length - 1][1] = t + 1; last = t; }
    var best = null, bs = 0; isl.forEach(function (v) { x = Math.max(w.start, a + v[0] / 100); y = Math.min(w.end, a + v[1] / 100); if (y - x > bs) { bs = y - x; best = v; } });
    if (!best || bs < 0.08) return null;
    x = best[0] ? a + best[0] / 100 : w.start; y = best[1] < n ? a + best[1] / 100 : w.end; x = Math.max(x, w.start - 0.15); if (y - x < 0.1) return null;
    if (x <= w.start + 0.03 && y >= w.end - 0.03) return null;   // nie ma czego przycinać
    var sum = 0, T = [], V = [], at = x, hold = 0, r = function (z) { return Math.round(z * 1000) / 1000; }; ph.forEach(function (g) { g.p.forEach(function (c) { sum += LEN[c]; }); });
    ph.forEach(function (g) { var d = 0, j, z = g.n + hold; if (!g.p.length) { hold += g.n; return; } hold = 0; g.p.forEach(function (c) { d += LEN[c]; }); d *= (y - x) / sum; for (j = 0; j < z; j++) { T.push(r(at + d * j / z)); V.push(VOW.indexOf(g.p[0]) >= 0 ? r(at + d) : 0); } at += d; });
    for (; hold > 0; hold--) { T.push(r(y)); V.push(0); } T.push(r(y));
    return { t: T, v: V, q: 9 };
  }
  function seek(words, i, pcm, rate, lang, ph, far) {
    var w = words[i], seq = [{ any: true }], k, n, O = G.opt, a = w.start, b = w.end, wide = far ? 5 : 2, some = far ? 12 : 5, brk = far ? 1.5 : 0.7, reach = far ? O.far : 0.35;
    var put = function (p) { p.forEach(function (x) { x.p.forEach(function (c) { seq.push({ c: c }); }); }); };
    var pre = [], post = [], got = 0;
    for (k = i - 1; k >= 0 && k >= i - wide && got < some; k--) { if (w.start - words[k].end > brk) break; n = around(words[k].text, lang); if (!n) break; pre.unshift(n); n.forEach(function (x) { got += x.p.length; }); a = Math.min(a, words[k].start); }
    for (k = i + 1, got = 0; k < words.length && k <= i + wide && got < some; k++) { if (words[k].start - w.end > brk) break; n = around(words[k].text, lang); if (!n) break; post.push(n); n.forEach(function (x) { got += x.p.length; }); b = Math.max(b, words[k].end); }
    pre.forEach(function (p) { put(p); seq.push({ gap: true }); }); if (!pre.length) seq.push({ gap: true });
    var first = seq.length; ph.forEach(function (x) { x.p.forEach(function (c) { seq.push({ c: c, tgt: true }); }); }); var last = seq.length;
    post.forEach(function (p) { seq.push({ gap: true }); put(p); }); if (!post.length) seq.push({ gap: true }); seq.push({ any: true });
    a = far ? w.start - reach - 0.3 : Math.max(a, w.start - 1.6) - reach; b = far ? w.end + reach + 0.3 : Math.min(b, w.end + 1.6) + reach; a = Math.max(0, a); b = Math.min(pcm.length / rate, b);
    var f = G.feats(pcm, a * rate, b * rate); if (!f) return null;
    var lp = G.score(f); for (n = 0; n < f.T; n++) if (f.quiet[n]) for (k = 0; k < CL.length; k++) if (RING[CL[k]]) lp[n * CL.length + k] -= 3;
    var t0 = f.from / rate + (W / 2 - H / 2) / rate, pen = new Float32Array(f.T), t, x;
    for (t = 0; t < f.T; t++) { x = t0 + (t + 0.5) * 0.01; pen[t] = Math.max(0, w.start - O.near - x, x - w.end - O.near) * 100 * (far ? 0.01 : O.slope); }
    var dur = (w.end - w.start) * 100, need = 0; for (k = first; k < last; k++) need += LEN[seq[k].c];
    var r = G.align(lp, f.T, seq, { any: O.any, gap: O.gap, dw: O.dw, pen: pen, unit: far ? 1 : Math.max(0.65, Math.min(1.6, dur / need)) });
    if (!r) return null;
    // pewność: o ile gorzej pasują te głoski niż najlepsze możliwe
    var NC = CL.length, s = 0, m = 0; for (k = first; k < last; k++) for (t = r.b[k]; t < r.b[k + 1]; t++) { s += seq[k].c === '?' ? 0.7 : r.mx[t] - lp[t * NC + IX[seq[k].c]]; m++; }
    var thin = 0; for (k = first; k < last; k++) if (r.b[k + 1] - r.b[k] < 2) thin++;   // głoska krótsza niż 20 ms to znak, że tego słowa tu nie słychać w całości
    var T = [], V = [], p = first, at = function (z) { return Math.round((t0 + z * 0.01) * 1000) / 1000; }, hold = 0;
    ph.forEach(function (g) {
      if (!g.p.length) { hold += g.n; return; }
      var s0 = r.b[p], e0 = r.b[p + g.p.length], z = g.n + hold, v = VOW.indexOf(g.p[0]) >= 0, j; hold = 0;
      for (j = 0; j < z; j++) { T.push(at(s0 + (e0 - s0) * j / z)); V.push(v ? at(r.b[p + 1]) : 0); } p += g.p.length;
    });
    for (; hold > 0; hold--) { T.push(at(r.b[last])); V.push(0); }
    T.push(at(r.b[last]));
    return { t: T, v: V, q: Math.round((s / Math.max(1, m) + (thin > 1 ? 0.5 * (thin - 1) : 0)) * 100) / 100 };
  }
  if (typeof window !== 'undefined') { window.LCGlos = G; if (window.LCGlosData) G.load(window.LCGlosData); }
  else module.exports = function (core) { C = core; return G; };
})();
