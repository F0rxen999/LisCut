/* LisCut – silnik: wykrywanie przekleństw, maska liter, przeliczanie liter na czas.
   Czysty JavaScript bez zależności (działa w panelu i w testach Node). */
(function () {
  'use strict';
  var C = {};

  /* ---------- Słowa ---------- */

  var EDGE = /^([^\p{L}\p{N}*]*)([\s\S]*?)([^\p{L}\p{N}*]*)$/u;

  /** Dzieli "„Kurwa!" na interpunkcję przed, rdzeń i interpunkcję po. */
  C.split = function (text) {
    var m = EDGE.exec(String(text).trim());
    return { pre: m[1], core: m[2], post: m[3] };
  };
  C.key = function (text) { return C.split(text).core.toLowerCase(); };

  /* ---------- Reguły ----------
     Każda reguła dzieli słowo na: to, co zostaje | to, co wyciszamy | to, co zostaje.
     Poziomy: 2 = mocne (domyślnie wyciszane), 1 = łagodne (opcjonalnie). */

  var V = 'aąeęioóuy';
  var RULES = [
    // kurwa -> k[urw]a, wkurwiony -> wk[urwi]ony, skurwysyn -> sk[urwy]syn
    [2, 'kurwa', /^(.*?k)(ur(?:w|ew)(?:i(?=.)|y(?=s))?)(.*)$/],
    [2, 'kurwa', /^((?:w|za|na|pod)k)(urni)((?:on|a|ł|e).*)$/], // częste przesłyszenie: "wkurniony"
    // pierdolę -> [pierdo]lę, spierdalaj -> s[pierda]laj, wpierdol -> w[pierdo]l
    [2, 'pierdolić', /^(.*?)(pierd[oaó])(l.*)$/],
    // jebać -> j[eba]ć, zajebiście -> zaj[ebi]ście, pojeb -> poj[e]b
    [2, 'jebać', /^(.*?j)(eb(?:[aiuoęąy](?=.)|[nł](?=.))?)(.*)$/],
    // chuj -> ch[u]j, chujowy -> ch[ujo]wy; lista przedrostków chroni "podsłuchuje", "zakochuję"
    [2, 'chuj', /^((?:na|po|do|w|o|za|nie|ni|z|s|wy|roz|pod)?c?h)(uj(?:[oaeuęi](?=.)|[n](?=.))?)(.*)$/],
    [2, 'pizda', /^(.*?p)(i(?:zd|źdz|zdz|źd))(.*)$/],
    [2, 'cipa', /^(c)(ip)(a|y|ę|ą|o|ie|ka|ki|kę|ką|ko|ce|ek|sko|ska|ulka|ulki)$/],
    [2, 'kutas', /^(k)(uta)(s.*)$/],
    [2, 'fiut', /^(f)(iu)(t(?:a|y|ek|em|owi|ów|ku|ki)?|cie)$/],
    [2, 'cwel', /^(c)(we)(l(?:a|e|u|em|owi|i|ów|ami)?)$/],
    [2, 'dziwka', /^(dz)(iw(?:k|c|e))(.*)$/, /^dziw(k[aioęą]|ce|ek|kom|kami|kach|karz.*|karst.*)$/],
    [2, 'sukinsyn', /^(s)(ukin)(syn.*|kot.*)$/],
    [2, 'ruchać', /^((?:wy|po|prze|za|na|od|z)?r)(uch)(a.*)$/, /ruch(ać|am|asz|a|amy|acie|ają|aj|ał.*|ali.*|any|ana|ane|anie|ani|anko|anka)$/],
    [2, 'dupa', /^((?:za|o|w)?d)(up)(.*)$/, /dup(a|y|ie|ę|ą|o|om|ami|sko|ska|ek|ku|ki|kiem|ka|kę|ko|cia|cię|ci|ny|na|ne|czy.*|erel.*|iasty|iasta)$/],
    [2, 'gówno', /^((?:za)?g)([óo]w(?:n|ie))(.*)$/, /g(ówn|ówien|own[oaiu])/],
    [2, 'srać', /^((?:ze|za|ob|o|na|wy|po|prze|u|do)?s)(ra)(.*)$/, /sra(ć|m|sz|my|cie|ją|j|ł.*|li.*|ny|na|ne|ni|nie|czk.*|ka|jąc.*)?$/],
    [2, 'szczać', /^((?:ze|za|ob|na|wy|o)?szcz)(a)(ć|m|sz|ł|ła|łem|łam|ny|na|ne|li)$/],
    [2, 'fuck', /^(.*?f)(uc|ucki?)(k.*|ng.*)$/],
    [2, 'shit', /^((?:bull)?sh|sz)(i)(t(?:ty|s|e|em|u)?)$/],
    [2, 'bitch', /^(b)(i)(tch.*)$/],
    [2, 'asshole', /^(a)(ssho)(le.*)$/],
    [2, 'nigga', /^(n)(igg)(.+)$/],

    [1, 'pierdoła', /^(.*?)(pierd(?:oł|ół|zi?e?|n|y))(.*)$/],
    [1, 'kurde', /^(k)(ur[dnc])(.*)$/, /^kur(de|dę|na|czę|cze|deczk.*|debalans)$/],
    [1, 'kuźwa', /^(k)(u[źz]w)(a)$/],
    [1, 'cholera', /^(ch)(ole)(r.*)$/, /^choler(a|y|ę|ą|o|ny|na|ne|nie|nego|nej|stwo)$/],
    [1, 'suka', /^(s)(u)(k(?:a|i|o|ą|ę))$/],
    [1, 'szmata', /^(szm)(at)(a|y|o|ę|ą|ławiec)$/],
    [1, 'pedał', /^(p)(eda)(ł.*|le|lsk.*)$/],
    [1, 'ciota', /^(c)(iot)(a|y|o|ę|ą|eczka)$/],
    [1, 'debil', /^(d)(ebi)(l.*)$/],
    [1, 'idiota', /^(i)(dio)(t.*|ci.*)$/],
    [1, 'kretyn', /^(kr)(ety)(n.*)$/],
    [1, 'skurczybyk', /^(sk)(urczy)(byk.*)$/],
    [1, 'frajer', /^(fr)(aje)(r.*)$/],
    [1, 'cyce', /^(c)(yc)(e|ki|ek|ków|ami|kami|ach)$/],
    [1, 'burdel', /^(b)(urde)(l.*)$/]
  ];

  function bools(a, b, c) {
    var m = [], i;
    for (i = 0; i < a; i++) m.push(false);
    for (i = 0; i < b; i++) m.push(true);
    for (i = 0; i < c; i++) m.push(false);
    return m;
  }

  /** Zwraca {level, root, mask} albo null. */
  C.detect = function (key) {
    if (!key) return null;
    // Model sam ocenzurował słowo: "k***a"
    if (/\p{L}\*+|\*+\p{L}/u.test(key)) {
      return { level: 2, root: key, mask: key.split('').map(function (c) { return c === '*'; }) };
    }
    if (key.length < 3) return null;
    for (var i = 0; i < RULES.length; i++) {
      var r = RULES[i];
      if (r[3] && !r[3].test(key)) continue;
      var m = r[2].exec(key);
      if (!m) continue;
      var a = m[1].length, b = m[2].length, c = m[3].length;
      if (c === 0 && b > 1) { b--; c++; } // zawsze zostaje końcówka
      return { level: r[0], root: r[1], mask: bools(a, b, c) };
    }
    return null;
  };

  var DI = ['dzi', 'ch', 'cz', 'sz', 'rz', 'dz', 'dź', 'dż'];

  /** Domyślna maska dla zwykłego słowa: zostaje początek (spółgłoski) i ostatnia litera. */
  C.defaultMask = function (key) {
    var n = key.length;
    if (n <= 2) return bools(0, n, 0);
    var a = 0;
    while (a < n && V.indexOf(key[a]) < 0) a++;
    if (a === 0) a = 1;
    if (a > 3) a = 1;
    if (a > n - 2) a = 1;
    return bools(a, n - a - 1, 1);
  };

  /** Maska dla pojedynczego słowa lub całej frazy (spacje zawsze false). */
  C.autoMask = function (text) {
    var out = [];
    var parts = text.split(' ');
    var any = parts.some(function (p) { return C.detect(p); });
    parts.forEach(function (p, i) {
      if (i) out.push(false);
      var d = C.detect(p);
      out = out.concat(d ? d.mask : any ? bools(p.length, 0, 0) : C.defaultMask(p));
    });
    return out;
  };
  C.maskStr = function (mask) { return mask.map(function (b) { return b ? '1' : '0'; }).join(''); };
  C.parseMask = function (s) { return s.split('').map(function (c) { return c === '1'; }); };

  /* ---------- Własne słowa ---------- */

  function stemOf(w) {
    var s = w;
    if (s.length >= 5 && V.indexOf(s[s.length - 1]) >= 0) s = s.slice(0, -1);
    return s;
  }
  /** Czy słowo z nagrania pasuje do wpisu użytkownika (opcjonalnie w odmianie). */
  C.wordMatches = function (entry, word, forms) {
    if (entry === word) return true;
    if (!forms || entry.length < 4) return false;
    var s = stemOf(entry);
    return word.indexOf(s) === 0 && word.length - s.length <= 5;
  };
  /** Przenosi maskę wpisu na odmienioną formę: wspólny początek 1:1, końcówka zostaje. */
  C.transferMask = function (mask, n) {
    if (mask.length === n) return mask.slice();
    var out = [], i;
    for (i = 0; i < n; i++) out.push(i < mask.length ? mask[i] : false);
    if (mask.every(Boolean)) return out.map(function () { return true; });
    if (!mask[mask.length - 1] && n < mask.length) out[n - 1] = false;
    return out;
  };

  /**
   * Znajduje wszystko, co ma być wyciszone.
   * words: [{text}], custom: [{text, forms, mask}], opts: {mild}
   * Zwraca tablicę równoległą do words: null | {mask, form, root, level, custom}
   */
  C.scan = function (words, custom, opts) {
    var keys = words.map(function (w) { return C.key(w.text); });
    var hits = keys.map(function (k) {
      var d = C.detect(k);
      if (!d || (d.level < 2 && !(opts && opts.mild))) return null;
      return { mask: d.mask, form: k, root: d.root, level: d.level, custom: null };
    });
    (custom || []).forEach(function (c) {
      var parts = c.text.split(' ');
      var mask = c.mask ? C.parseMask(c.mask) : C.autoMask(c.text);
      for (var i = 0; i + parts.length <= keys.length; i++) {
        var ok = true;
        for (var j = 0; j < parts.length && ok; j++) ok = C.wordMatches(parts[j], keys[i + j], c.forms);
        if (!ok) continue;
        var off = 0;
        for (j = 0; j < parts.length; j++) {
          var pm = C.transferMask(mask.slice(off, off + parts[j].length), keys[i + j].length);
          off += parts[j].length + 1;
          if (pm.some(Boolean)) hits[i + j] = { mask: pm, form: keys[i + j], root: c.text, level: 3, custom: c.text };
        }
      }
    });
    return hits;
  };

  /* ---------- Litery -> czas ---------- */

  function weights(key) {
    // Przybliżone długości polskich głosek. Dwuznak liczy się jak jedna głoska.
    var n = key.length, w = new Array(n), i = 0, vowels = [];
    while (i < n) {
      var di = null;
      for (var d = 0; d < DI.length; d++) if (key.substr(i, DI[d].length) === DI[d]) { di = DI[d]; break; }
      if (di) {
        var t = di === 'dzi' ? 1.0 : 1.05;
        for (var k = 0; k < di.length; k++) w[i + k] = t / di.length;
        i += di.length; continue;
      }
      var c = key[i], nx = key[i + 1];
      if (c === 'i' && nx && V.indexOf(nx) >= 0) w[i] = 0.35;
      else if (V.indexOf(c) >= 0) { w[i] = 1.15; vowels.push(i); }
      else if ('pbtdkg'.indexOf(c) >= 0) w[i] = 0.65;
      else if ('rlłjwv'.indexOf(c) >= 0) w[i] = 0.8;
      else w[i] = 1.0;
      i++;
    }
    if (vowels.length > 1) w[vowels[vowels.length - 2]] *= 1.15;       // akcent na przedostatniej
    if (vowels.length) w[vowels[vowels.length - 1]] *= 1.1;            // wydłużona końcówka
    return w;
  }

  /** Skleja kotwice, które wyszły nienaturalnie krótkie, z sąsiadem. */
  function steady(anchors, w) {
    var a = anchors.map(function (x) { return { n: x.n, start: x.start, end: x.end }; });
    while (a.length > 1) {
      var tot = 0, p = 0, worst = -1, low = 0.4, i;
      a.forEach(function (x) { x.w = 0; for (i = 0; i < x.n; i++) x.w += w[p + i]; p += x.n; tot += x.w; });
      var mean = (a[a.length - 1].end - a[0].start) / tot;
      a.forEach(function (x, k) { var r = (x.end - x.start) / x.w / (mean || 1); if (r < low) { low = r; worst = k; } });
      if (worst < 0) break;
      var rate = function (k) { return a[k] ? (a[k].end - a[k].start) / a[k].w : -1; };
      var l = rate(worst - 1) >= rate(worst + 1) ? worst - 1 : worst;
      a.splice(l, 2, { n: a[l].n + a[l + 1].n, start: a[l].start, end: a[l + 1].end });
    }
    return a;
  }

  /** Granice czasowe liter: tablica n+1 punktów. anchors: [{n, start, end}] – n liter w przedziale. */
  C.letterTimes = function (word) {
    var s = C.split(word.text), key = s.core.toLowerCase(), n = key.length, w = weights(key);
    var anchors = word.anchors;
    var sum = 0;
    if (anchors) anchors.forEach(function (a) { sum += a.n; });
    if (!anchors || sum !== n) anchors = [{ n: n, start: word.start, end: word.end }];
    anchors = steady(anchors, w);
    var out = [], p = 0;
    anchors.forEach(function (a) {
      var tot = 0, i;
      for (i = 0; i < a.n; i++) tot += w[p + i];
      var t = a.start;
      for (i = 0; i < a.n; i++) { out.push(t); t += (a.end - a.start) * w[p + i] / (tot || 1); }
      p += a.n;
    });
    out.push(anchors[anchors.length - 1].end);
    for (var i = 1; i < out.length; i++) if (out[i] < out[i - 1]) out[i] = out[i - 1];
    return out;
  };

  /** Przedziały ciszy dla słowa z maską. pad w sekundach. */
  C.ranges = function (word, mask, pad) {
    var t = C.letterTimes(word), out = [], n = mask.length, i = 0;
    pad = pad || 0;
    while (i < n) {
      if (!mask[i]) { i++; continue; }
      var j = i;
      while (j < n && mask[j]) j++;
      // Zapas dodajemy też na krawędzi słowa, ale nie kosztem zachowanych liter dalej niż o połowę.
      var s = t[i] - (i === 0 ? pad : Math.min(pad, (t[i] - t[0]) / 2));
      var e = t[j] + (j === n ? pad : Math.min(pad, (t[n] - t[j]) / 2));
      out.push({ start: Math.max(0, s), end: e });
      i = j;
    }
    return out;
  };

  C.merge = function (ranges, gap) {
    var r = ranges.slice().sort(function (a, b) { return a.start - b.start; }), out = [];
    r.forEach(function (x) {
      var l = out[out.length - 1];
      if (l && x.start - l.end < gap) l.end = Math.max(l.end, x.end);
      else out.push({ start: x.start, end: x.end });
    });
    return out;
  };

  /* ---------- Dociąganie granic słów do dźwięku ---------- */

  function rms(pcm, a, b) {
    var s = 0, n = 0;
    a = Math.max(0, a | 0); b = Math.min(pcm.length, b | 0);
    for (var i = a; i < b; i++) { s += pcm[i] * pcm[i]; n++; }
    return n ? Math.sqrt(s / n) : 0;
  }
  /** Odrzuca słowa „usłyszane” w ciszy. */
  C.audible = function (words, pcm, rate) {
    return words.filter(function (w) {
      for (var p = w.start * rate; p < w.end * rate; p += rate * 0.02) if (rms(pcm, p, p + rate * 0.02) > 20) return true;
      return false;
    });
  };
  /** Obcina ciszę na początku słowa i wydłuża końcówkę, póki głos jeszcze brzmi. */
  C.refine = function (words, pcm, rate) {
    var H = Math.round(rate * 0.01);
    for (var i = 0; i < words.length; i++) {
      var w = words[i], a = w.anchors;
      var next = words[i + 1] ? words[i + 1].start : pcm.length / rate;
      var peak = 0, p;
      for (p = w.start * rate; p < w.end * rate; p += H) peak = Math.max(peak, rms(pcm, p, p + H));
      if (peak < 60) continue;
      var thr = Math.max(30, peak * 0.06);
      var firstEnd = a ? a[0].end : w.end;
      var s = w.start, lim = w.start + (firstEnd - w.start) * 0.6;
      while (s < lim && rms(pcm, s * rate, s * rate + H) < thr) s += 0.01;
      if (s >= lim) s = w.start;
      if (w.end < next && (!a || w.loose)) {
        var e = w.end, stop = Math.min(next, w.end + 0.25);
        while (e < stop && rms(pcm, e * rate, e * rate + H) >= thr) e += 0.01;
        w.end = Math.min(e, next);
        if (a) a[a.length - 1].end = w.end;
      }
      var lastStart = a ? a[a.length - 1].start : s, e2 = w.end;
      var lim2 = w.end - (w.end - lastStart) * 0.5;
      while (e2 > lim2 && rms(pcm, e2 * rate - H, e2 * rate) < thr) e2 -= 0.01;
      if (e2 > lim2) { w.end = e2; if (a) a[a.length - 1].end = e2; }
      w.start = s;
      if (a) a[0].start = s;
    }
    return words;
  };

  /* ---------- Parsery wyników transkrypcji ---------- */

  function letters(t) { return C.split(t).core.length; }

  /** whisper.cpp -ojf (z DTW lub bez). t_dtw to koniec tokenu w setnych sekundy. */
  C.fromWhisperCpp = function (json) {
    var words = [], prevEnd = 0;
    (json.transcription || []).forEach(function (seg) {
      var toks = (seg.tokens || []).filter(function (t) { return !/^\[_|^<\|/.test(t.text); });
      var dtw = toks.length > 0 && toks.every(function (t) { return t.t_dtw >= 0; });
      var segStart = seg.offsets.from / 1000, cur = null, first = true;
      if (dtw) prevEnd = toks[0].t_dtw_start >= 0 ? toks[0].t_dtw_start / 100 : Math.max(prevEnd, Math.min(segStart, toks[0].t_dtw / 100));
      toks.forEach(function (t) {
        var s, e;
        if (dtw) { s = prevEnd; e = Math.max(s, t.t_dtw / 100); prevEnd = e; }
        else {
          var o = t.offsets || seg.offsets;
          s = o.from / 1000; e = o.to / 1000;
        }
        var txt = t.text;
        if (first || /^\s/.test(txt) || !cur) {
          cur = { text: '', start: s, end: e, parts: [], seg: first ? 1 : 0, p: 1 };
          words.push(cur);
          first = false;
        }
        cur.text += txt;
        if (t.p != null) cur.p = Math.min(cur.p, t.p);
        cur.parts.push({ text: txt.replace(/^\s+/, ''), start: s, end: e });
      });
    });
    return finish(words);
  };

  function finish(words) {
    var out = [];
    words.forEach(function (w) {
      w.text = w.text.trim();
      var sp = C.split(w.text);
      if (!sp.core) {                       // sama interpunkcja – doklej do poprzedniego
        if (out.length && w.text) out[out.length - 1].text += w.text;
        return;
      }
      // Przytnij części do rdzenia słowa (bez interpunkcji z przodu i z tyłu).
      var from = sp.pre.length, to = from + sp.core.length, pos = 0, anchors = [], tail = false;
      (w.parts || []).forEach(function (p) {
        var a = Math.max(pos, from), b = Math.min(pos + p.text.length, to);
        if (b > a) anchors.push({ n: b - a, start: p.start, end: p.end });
        else if (pos >= to) tail = true;
        pos += p.text.length;
      });
      var o = { text: w.text, start: w.start, end: w.end, seg: w.seg || 0 };
      if (w.p != null) o.p = Math.round(w.p * 100) / 100;
      if (anchors.length) {
        o.start = anchors[0].start; o.end = anchors[anchors.length - 1].end;
        if (anchors.length > 1 || tail) o.anchors = anchors;
        if (tail) o.loose = true;
      }
      out.push(o);
    });
    return out;
  }

  /** ElevenLabs Scribe, timestamps_granularity=character. */
  C.fromScribe = function (json) {
    var words = [], lastEnd = 0;
    (json.words || []).forEach(function (w) {
      if (w.type && w.type !== 'word') return;
      var ch = w.characters && w.characters.length ? w.characters : null;
      var o = { text: w.text, start: w.start, end: w.end, seg: !words.length || w.start - lastEnd > 0.9 || /[.!?]$/.test(words[words.length - 1].text) ? 1 : 0 };
      if (ch && ch.map(function (c) { return c.text; }).join('') === w.text) {
        o.parts = ch.map(function (c) { return { text: c.text, start: c.start, end: c.end }; });
      }
      lastEnd = w.end;
      words.push(o);
    });
    return finish(words);
  };

  /** Groq / zgodne z OpenAI verbose_json. Interpunkcję bierzemy z pełnego tekstu. */
  C.fromVerbose = function (json, offset) {
    offset = offset || 0;
    var text = json.text || '', pos = 0, words = [], lastEnd = 0;
    (json.words || []).forEach(function (w) {
      var raw = String(w.word).trim(), t = raw;
      var i = text.indexOf(raw, pos);
      if (i >= 0 && i - pos < 40) {
        var j = i + raw.length;
        while (j < text.length && !/\s/.test(text[j])) {
          if (/[\p{L}\p{N}]/u.test(text[j])) break;
          j++;
        }
        t = text.slice(i, j); pos = j;
      }
      var prev = words[words.length - 1];
      words.push({ text: t, start: w.start + offset, end: w.end + offset, seg: !prev || w.start - lastEnd > 0.9 || /[.!?]$/.test(prev.text) ? 1 : 0 });
      lastEnd = w.end;
    });
    return finish(words);
  };

  if (typeof window !== 'undefined') window.LCCore = C;
  if (typeof module !== 'undefined' && module.exports) module.exports = C;
})();
