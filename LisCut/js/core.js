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

  var V = 'aąeęioóuyäöü';
  var RULES = {};
  RULES.pl = [
    // kurwa -> k[urw]a, wkurwiony -> wk[urwi]ony, skurwysyn -> sk[urwy]syn
    [2, 'kurwa', /^(.*?k)(ur(?:w|ew)(?:i(?=.)|y(?=s))?)(.*)$/],
    [2, 'kurwa', /^((?:w|za|na|pod)k)(urni)((?:on|a|ł|e).*)$/], // częste przesłyszenie: "wkurniony"
    // pierdolę -> p[ierdo]lę, spierdalaj -> sp[ierda]laj, wpierdol -> wp[ierdo]l
    [2, 'pierdolić', /^(.*?p)(ierd[oaó])(l.*)$/],
    // jebać -> j[eba]ć, zajebiście -> zaj[ebi]ście, pojeb -> poj[e]b
    [2, 'jebać', /^(.*?j)(eb(?:[aiuoęąy](?=.)|[nł](?=.))?)(.*)$/],
    // chuj -> ch[u]j, chujowy -> ch[ujo]wy; lista przedrostków chroni "podsłuchuje", "zakochuję"
    [2, 'chuj', /^((?:na|po|do|w|o|za|nie|ni|z|s|wy|roz|pod)?c?h)(uj(?:[oaeuęi](?=.)|[n](?=.))?)(.*)$/],
    [2, 'pizda', /^(.*?p)(i(?:zd|źdz|zdz|źd))(.*)$/],
    [2, 'cipa', /^(c)(ip)(a|y|ę|ą|o|ie|om|ami|ach|k.*|ce|ek|sk.*|ulk.*|cia|ci[ęąo])$/],
    [2, 'kutas', /^(k)(uta)(s.*)$/],
    [2, 'fiut', /^(f)(iu)(t(?:a|y|e[kc].*|em|owi.*|ów|om|ami|ach|k.*)?|cie)$/],
    [2, 'cwel', /^(c)(we)(l(?:a|e|o|u|em|owi|i|ów|om|ami|ach|uch.*|i[ćłlsm].*|on.*)?)$/],
    [2, 'dziwka', /^(dz)(iw(?:k|c|e))(.*)$/, /^dziw(k[aioęą]|ce|ek|kom|kami|kach|karz.*|karst.*)$/],
    [2, 'sukinsyn', /^(s)(ukin)(syn.*|kot.*)$/],
    [2, 'ruchać', /^((?:wy|po|prze|za|na|od|z)?r)(uch)(a.*)$/, /ruch(ać|am|asz|a|amy|acie|ają|aj|ał.*|ali.*|any|ana|ane|anie|ani|anko|anka)$/],
    [2, 'dupa', /^((?:za|o|w)?d)(up)(.*)$/, /dup(a|y|ie|ę|ą|o|om|ami|sko|ska|ek|ku|ki|kiem|ka|kę|ko|cia|cię|ci|ny|na|ne|ach|czy.*|ecz[ek].*|encj.*|erel.*|iasty|iasta)$/],
    [2, 'gówno', /^((?:za)?g)([óo]w(?:n|ie))(.*)$/, /g(ówn|ówien|own[oaiu])/],
    [2, 'srać', /^((?:ze|za|ob|o|na|wy|po|prze|u|do)?s)(ra)(.*)$/, /sra(ć|m|sz|my|cie|ją|j|jcie|jmy|ł.*|li.*|ny|na|ne|ni|nie|czk.*|ka|jąc.*)?$/],
    [2, 'szczać', /^((?:ze|za|ob|na|wy|o)?szcz)(a)(ć|m|sz|ł|ła|łem|łam|ny|na|ne|li)$/],
    [2, 'fuck', /^(.*?f)(uc|ucki?)(k.*|ng.*)$/],
    [2, 'shit', /^((?:bull)?sh|sz)(i)(t(?:ty|s|e|em|u)?)$/],
    [2, 'bitch', /^(b)(i)(tch.*)$/],
    [2, 'asshole', /^(a)(ssho)(le.*)$/],
    [2, 'nigga', /^(n)(igg)(.+)$/],

    [1, 'pierdoła', /^(.*?p)(ierd(?:oł|ół|zi?e?|n|y))(.*)$/],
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

  /* English. Wyjątki w czwartym polu chronią zwykłe słowa: cocktail, class, Dickens, scrapbook. */
  RULES.en = [
    [2, 'fuck', /^(.*?f)(uck)((?:ing?|ed|er|up|off|face|head|wit|able|ery).*)$/],
    [2, 'fuck', /^(.*?f)(uc)(k.*)$/],
    [2, 'shit', /^((?:bull|horse|bat|dip|chicken|ape|dog)?sh)(i)(t.*)$/, /^(bull|horse|bat|dip|chicken|ape|dog)?shit(s|ty|tier|tiest|ting|ted|ter|head|heads|hole|holes|show|storm|post|posting|less|load|face|bag|faced)?$/],
    [2, 'bitch', /^((?:son-of-a-)?b)(i)(tch.*)$/],
    [2, 'asshole', /^(a)(ssho)(les?)$/],
    [2, 'ass', /^((?:dumb|jack|bad|fat|smart|kick|lazy|hard|half)?-?a)(s)(s(?:es|hat|hats|wipe)?)$/, /^(dumb|jack|bad|fat|smart|kick|lazy|hard|half)?-?ass(es|hat|hats|wipe)?$/],
    [2, 'arse', /^(a)(rs)(e(?:s|hole|holes)?)$/],
    [2, 'cunt', /^(c)(un)(t(?:s|y|ing)?)$/],
    [2, 'dick', /^(d)(ic)(k(?:s|head|heads|less)?)$/],
    [2, 'cock', /^(c)(oc)(k(?:s|sucker|suckers|sucking)?)$/],
    [2, 'pussy', /^(p)(uss)(y|ies)$/],
    [2, 'whore', /^(wh)(or)(es?)$/],
    [2, 'slut', /^(sl)(u)(t(?:s|ty)?)$/],
    [2, 'bastard', /^(b)(asta)(rds?)$/],
    [2, 'motherf', /^(m)(otherf)(.*)$/],
    [2, 'nigga', /^(n)(igg)((?!ard).+)$/],
    [2, 'faggot', /^(f)(agg?o)(ts?)$/],
    [2, 'prick', /^(pr)(ic)(ks?)$/],
    [2, 'twat', /^(tw)(a)(ts?)$/],
    [2, 'wank', /^(w)(an)(k(?:er|ers|ing|s|ed)?)$/],
    [2, 'piss', /^(p)(is)(s)$/], [2, 'piss', /^(p)(iss)(ed|ing|es|er|y)$/],
    [2, 'goddamn', /^(g)(odda)(mn.*|m.*)$/],
    [2, 'douche', /^(d)(ou)(che.*)$/],
    [2, 'tits', /^(t)(i)(ts|tties|tty)$/],
    [1, 'damn', /^(d)(am)(n(?:ed|it)?)$/],
    [1, 'crap', /^(cr)(a)(p(?:py|s)?)$/],
    [1, 'hell', /^(h)(el)(l)$/],
    [1, 'bloody', /^(bl)(ood)(y)$/],
    [1, 'bollocks', /^(b)(olloc)(ks)$/],
    [1, 'idiot', /^(i)(dio)(t(?:s|ic)?)$/],
    [1, 'moron', /^(m)(oro)(n(?:s|ic)?)$/],
    [1, 'retard', /^(r)(etar)(d(?:s|ed)?)$/],
    [1, 'jerk', /^(j)(er)(ks?)$/],
    [1, 'stupid', /^(st)(upi)(d)$/],
    [1, 'wtf', /^(w)(t)(f)$/], [1, 'stfu', /^(s)(tf)(u)$/]
  ];
  RULES.de = [
    [2, 'scheiße', /^(.*?sch)(ei(?:ß|ss))(e.*|$)/, /^(ver|be|an|ge|zu)?schei(ß|ss)(e|en|er|es|em|t|st|egal|erei|haufen|kerl|dreck|laden|tag|ding|typ|wetter)?$/],
    [2, 'scheiß', /^(.*?sch)(ei)((?:ß|ss).*)$/, /^(ver|be|an|ge|zu)?schei(ß|ss)(t|st|egal|haufen|kerl|dreck|laden|tag|ding|typ|wetter)?$/],
    [2, 'beschissen', /^((?:be|ge|ver|an|zu)+sch)(iss)(en.*)$/], [2, 'schiss', /^(sch)(i)(ss)$/],
    [2, 'ficken', /^((?:ge|ver|ab|durch|rum)*f)(ick)((?:en|er|t|te|st|s|e|rig).*)$/, /^(ge|ver|ab|durch|rum)*fick(en|er|ern|ers|t|te|ter|tes|ten|tem|st|s|e|rig)$/], [2, 'fick', /^(f)(ic)(k)$/],
    [2, 'arschloch', /^(a)(rschlo)(ch.*)$/], [2, 'arschloch', /^(a)(rschlö)(cher.*)$/],
    [2, 'arsch', /^((?:ver|fett|klug|lahm)?a)(rs)(ch(?:t|en|e|st|geige|geigen|backe|backen|gesicht|kriecher|karte)?)$/], [2, 'ärsche', /^(ä)(rs)(chen?)$/],
    [2, 'hurensohn', /^(h)(uren)(s.*)$/], [2, 'hure', /^(h)(ur)(en?)$/],
    [2, 'fotze', /^(f)(otz)(en?)$/],
    [2, 'wichser', /^((?:ge|ver|ab)?w)(ichs)(er.*|en|t|te)$/], [2, 'wichse', /^(w)(ich)(se?)$/],
    [2, 'schlampe', /^(schl)(amp)(en?)$/],
    [2, 'nutte', /^(n)(utt)(en?)$/], [2, 'nuttensohn', /^(n)(utten)(.+)$/],
    [2, 'missgeburt', /^(m)(i(?:ss|ß)gebu)(rt(?:en)?)$/],
    [2, 'pissen', /^((?:ver|an|ge|be)*p)(i(?:ss|ß))(e|en|er|t|te|ten|ter|st)$/], [2, 'piss', /^((?:ver)?p)(i)(ss|ß)$/],
    [2, 'kacke', /^((?:ver|ge|be|ab)*k)(ack)(e|en|t|te|st|er)$/], [2, 'kack', /^(k)(ac)(k)$/],
    [2, 'schwuchtel', /^(schw)(uch)(teln?)$/],
    [2, 'kanake', /^(k)(ana)(ken?)$/],
    [2, 'titten', /^(t)(itt)(en?)$/],
    [2, 'drecksau', /^(dr)(ecks?s?)(au|äue|ack|äcke)$/],
    [2, 'spast', /^(sp)(as)(t(?:i|is|en)?)$/],
    [2, 'fuck', /^((?:ge|ver|ab)*f)(uck)(ing?|ed|er|t|en|te|up)$/], [2, 'fuck', /^(f)(uc)(k)$/], [2, 'motherfucker', /^(motherf)(uck)(er.*|ing)$/],
    [2, 'shit', /^((?:bull)?sh)(i)(t(?:ty|s|storm)?)$/], [2, 'bitch', /^(b)(i)(tch(?:es)?)$/],
    [1, 'verdammt', /^(verd)(amm)(t.*|nis)$/],
    [1, 'mist', /^(m)(is)(t)$/], [1, 'miststück', /^(m)(iststü)(ck.*)$/],
    [1, 'schwanz', /^(schw)(an)(z)$/],
    [1, 'fresse', /^(fr)(ess)(e)$/],
    [1, 'bastard', /^(b)(asta)(rde?n?)$/],
    [1, 'idiot', /^((?:voll)?i)(dio)(t.*)$/],
    [1, 'depp', /^(d)(ep)(p(?:en)?)$/],
    [1, 'trottel', /^(tr)(ott)(eln?)$/],
    [1, 'arschkalt', /^(a)(rschk)(alt.*)$/],
    [1, 'verflucht', /^(verfl)(uch)(t.*)$/]
  ];
  C.LANGS = ['pl', 'en', 'de'];
  C.lang = 'pl'; // język mowy, gdy nie podano innego

  function bools(a, b, c) {
    var m = [], i;
    for (i = 0; i < a; i++) m.push(false);
    for (i = 0; i < b; i++) m.push(true);
    for (i = 0; i < c; i++) m.push(false);
    return m;
  }

  /** Zwraca {level, root, mask} albo null. Przeciągane "kuuurwa" rozpoznaje po skróceniu, a maskę rozciąga z powrotem. */
  C.detect = function (key, lang) {
    var d = detect(key, lang); if (d || !key || !/(.)\1\1|([aeiouyąęó])\2/.test(key)) return d;
    var at = [], sh = '', i, c;
    for (i = 0; i < key.length; i++) { c = key[i]; if (i && c === key[i - 1] && (V.indexOf(c) >= 0 || (c === key[i - 2]) || c === key[i + 1])) { at.push(sh.length - 1); continue; } at.push(sh.length); sh += c; }
    if (sh === key || !(d = detect(sh, lang)) || d.level < 2) return null;
    return { level: d.level, root: d.root, mask: at.map(function (k) { return d.mask[k]; }) };
  };
  function detect(key, lang) {
    var rules = RULES[lang] || RULES[C.lang];
    if (!key) return null;
    // Model sam ocenzurował słowo: "k***a"
    if (/\p{L}\*+|\*+\p{L}/u.test(key)) {
      return { level: 2, root: key, mask: key.split('').map(function (c) { return c === '*'; }) };
    }
    if (key.length < 3) return null;
    for (var i = 0; i < rules.length; i++) {
      var r = rules[i];
      if (r[3] && !r[3].test(key)) continue;
      var m = r[2].exec(key);
      if (!m) continue;
      var a = m[1].length, b = m[2].length, c = m[3].length;
      if (c === 0 && b > 1) { b--; c++; } // zawsze zostaje końcówka
      return { level: r[0], root: r[1], mask: bools(a, b, c) };
    }
    return null;
  };

  var DI = ['dzi', 'sch', 'ck', 'sh', 'th', 'ch', 'cz', 'sz', 'rz', 'dz', 'dź', 'dż'];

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
  C.autoMask = function (text, lang) {
    var out = [];
    var parts = text.split(' ');
    var any = parts.some(function (p) { return C.detect(p, lang); });
    parts.forEach(function (p, i) {
      if (i) out.push(false);
      var d = C.detect(p, lang);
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
    var lang = opts && opts.lang, hits = keys.map(function (k) {
      var d = C.detect(k, lang);
      if (!d || (d.level < 2 && !(opts && opts.mild))) return null;
      return { mask: d.mask, form: k, root: d.root, level: d.level, custom: null };
    });
    (custom || []).forEach(function (c) {
      var parts = c.text.split(' ');
      var mask = c.mask ? C.parseMask(c.mask) : C.autoMask(c.text, lang);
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

  /** Czy słowo ma granice głosek zmierzone z dźwięku (js/glos.js), a nie tylko oszacowane z długości liter. */
  C.fitted = function (w) { return !!(w.fit && w.fit.t && w.fit.t.length === C.split(w.text).core.length + 1); };

  /** Granice czasowe liter: tablica n+1 punktów. anchors: [{n, start, end}] – n liter w przedziale. */
  C.letterTimes = function (word) {
    var s = C.split(word.text), key = s.core.toLowerCase(), n = key.length, w = weights(key);
    if (C.fitted(word)) return word.fit.t.slice();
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
  C.ranges = function (word, mask, pad, keep) {
    var t = C.letterTimes(word), out = [], n = mask.length, i = 0, fit = C.fitted(word);
    pad = pad || 0; if (keep == null) keep = 0.5;
    if (n <= 4 && pad) pad += 0.04;   // w krótkim słowie wycinek jest malutki, więc drobna pomyłka czasu już odsłania całość
    while (i < n) {
      if (!mask[i]) { i++; continue; }
      var j = i;
      while (j < n && mask[j]) j++;
      if (fit) {
        // Cisza wchodzi w trakcie pierwszej samogłoski: z "kurwa" zostaje "ku" ucięte w połowie "u" i czyste "a".
        var v = i && word.fit.v ? word.fit.v[i] : 0, from = t[i], to = t[j], at = v > from && keep ? from + Math.max((Math.min(v, to) - from) * keep, 0.06 * keep) + 0.008 : from;   // w szybkiej mowie samogłoska ma ledwie 40 ms, stąd dolna granica
        if (at > from) at = Math.max(from, Math.min(at, to - 0.075));          // krótkie słowo: cisza ma być słyszalna
        if (to - at < 0.075) to = Math.min(at + 0.075, to + (j < n ? (t[j + 1] - to) * 0.4 : 0.04));
        out.push({ start: Math.max(0, at - (i ? Math.min(pad, (at - t[0]) / 2) : pad + 0.01)), end: to + (j < n ? Math.min(pad, (t[n] - to) / 2) : pad + 0.02) });
        i = j; continue;
      }
      // Zapas dodajemy też na krawędzi słowa, ale nie kosztem zachowanych liter dalej niż o połowę.
      var soft = i && keep && V.indexOf(C.split(word.text).core[i].toLowerCase()) >= 0;   // szacunek bywa za wczesny, więc początek słowa tym bardziej zostawiamy w spokoju
      var s = soft ? Math.min(t[i] + (t[i + 1] - t[i]) * keep, Math.max(t[i], t[j] - 0.075)) : t[i] - (i === 0 ? pad : Math.min(pad, (t[i] - t[0]) / 2));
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
  /** Głośność pasma mowy co 10 ms, w decybelach. Różnica sąsiednich próbek ścina bas z muzyki i przydźwięk. */
  function loud(pcm, rate, from, to) {
    var H = Math.round(rate * 0.01), a = Math.max(1, Math.round(from * rate)), n = Math.max(0, Math.floor((Math.min(pcm.length, to * rate) - a) / H)), o = new Float32Array(n), i, k, d, e;
    for (i = 0; i < n; i++) { e = 0; for (k = a + i * H; k < a + (i + 1) * H; k++) { d = pcm[k] - 0.86 * pcm[k - 1]; e += d * d; } o[i] = 10 * Math.log10(e / H + 4); }
    return o;
  }
  function pct(a, q) { var b = Array.prototype.slice.call(a).sort(function (x, y) { return x - y; }); return b.length ? b[Math.min(b.length - 1, Math.floor(b.length * q))] : 0; }
  /** Tempo mówienia: ile sekund przypada na jednostkę długości głoski. Liczone z głosek w środku słów, bo tam nie ma pauz. */
  function pace(words) {
    var own = words.map(function (w) {
      var key = C.key(w.text), wt = weights(key), p = 0, t = 0, u = 0;
      (w.anchors || []).forEach(function (a, k) { var x = 0, i; for (i = 0; i < a.n; i++) x += wt[p + i] || 1; p += a.n; if (k && a.end > a.start) { t += a.end - a.start; u += x; } });
      return u >= 1.5 ? t / u : 0;
    }), all = pct(own.filter(Boolean), 0.5) || 0.075;
    all = Math.max(0.05, Math.min(0.12, all));
    return words.map(function (w, i) {
      var l = own.slice(Math.max(0, i - 12), i + 13).filter(Boolean), m = l.length >= 4 ? pct(l, 0.5) : all;
      return Math.max(0.045, Math.min(0.14, (m + all) / 2));
    });
  }
  /**
   * Początek słowa. Whisper dobrze zna koniec, ale pauzę sprzed słowa dolicza do jego początku.
   * Idziemy więc od końca pierwszej głoski wstecz: tempo mówi, ile mogła trwać, a dźwięk, gdzie głos wyrasta ponad to, co słychać w pauzie.
   */
  function onset(pcm, rate, from, to, need) {
    var lo = Math.max(from, to - need * 2.1 - 0.04), hi = to - Math.min(need * 0.55, (to - from) * 0.5), guess = Math.max(from, to - need * 1.2 - 0.02);
    if (hi <= lo + 0.015) return from;
    var e = loud(pcm, rate, from, to + 0.03), n = e.length, i, k, x;
    if (n < 4) return guess;
    var top = pct(e.subarray ? e.subarray(Math.max(0, n - Math.ceil(need * 100) - 3)) : e, 0.8), gap = Math.round((lo - from) * 100);
    // tło: to, co gra w pauzie. Przy krótkiej pauzie najcichszy moment okolicy.
    var floor = gap >= 12 ? pct(e.subarray(0, gap), 0.6) : pct(e, 0.08);
    if (top - floor < 4) return guess;                       // głos ginie w tle, zostaje tempo
    var thr = floor + Math.max(3, (top - floor) * 0.4), a = Math.round((lo - from) * 100), b = Math.min(n - 1, Math.round((hi - from) * 100)), best = -1, score = -1e9;
    for (i = Math.max(0, a); i <= b; i++) {                  // najlepsza granica: przed nią cicho, za nią głośno, blisko spodziewanego miejsca
      var l = 0, r = 0, nl = 0, nr = 0;
      for (k = Math.max(0, i - 8); k < i; k++) { l += Math.min(1, Math.max(-1, (thr - e[k]) / 6)); nl++; }
      for (k = i; k < Math.min(n, i + 8); k++) { r += Math.min(1, Math.max(-1, (e[k] - thr) / 6)); nr++; }
      x = (nl ? l / nl : 0.3) + (nr ? r / nr : 0) - Math.pow((from + i / 100 - guess) / (need + 0.05), 2) * 0.5;
      if (x > score) { score = x; best = i; }
    }
    if (best < 0 || score < 0.25) return guess;
    return Math.max(from, from + best / 100 - 0.015);        // spółgłoska zaczyna się ciszej niż samogłoska
  }
  C.refine = function (words, pcm, rate) {
    var H = Math.round(rate * 0.01), unit = pace(words);
    for (var i = 0; i < words.length; i++) {
      var w = words[i], a = w.anchors;
      var next = words[i + 1] ? words[i + 1].start : pcm.length / rate;
      var peak = 0, p;
      for (p = w.start * rate; p < w.end * rate; p += H) peak = Math.max(peak, rms(pcm, p, p + H));
      if (peak < 60) continue;
      var thr = Math.max(30, peak * 0.06);
      var wt = weights(C.key(w.text)), need = 0, q;
      while (a && a.length > 1 && a[1].end - a[1].start < 0.35 * a[1].n * unit[i]) a.splice(0, 2, { n: a[0].n + a[1].n, start: a[0].start, end: a[1].end });
      var n0 = a ? a[0].n : wt.length;
      for (q = 0; q < n0; q++) need += (wt[q] || 1) * unit[i];
      need = Math.max(0.06, need);
      var firstEnd = a ? a[0].end : w.end, s = w.start;
      if (firstEnd - w.start > need * 1.45 + 0.03) s = onset(pcm, rate, w.start, firstEnd, need);
      else {
        var lim = w.start + (firstEnd - w.start) * 0.6;
        while (s < lim && rms(pcm, s * rate, s * rate + H) < thr) s += 0.01;
        if (s >= lim) s = w.start;
      }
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
  /** Znaczniki DTW do niczego: wiele kolejnych głosek w tej samej chwili. Zdarza się na szumie i muzyce. */
  function stuck(t) { var n = 0, i; for (i = 1; i < t.length; i++) if (t[i].t_dtw <= t[i - 1].t_dtw) n++; return t.length > 4 ? n > (t.length - 1) * 0.3 : t.length > 2 && n === t.length - 1; }
  /** Długość tokenu w jednostkach głosek. Interpunkcja trwa tyle co nic. */
  function heft(text) { var k = C.split(text).core.toLowerCase(), w, x = 0, i; if (!k) return 0.15; w = weights(k); for (i = 0; i < w.length; i++) x += w[i]; return x || 0.5; }
  /**
   * Koniec każdego tokenu. Gdy kilka dostało ten sam czas, pewny jest tylko ostatni z nich:
   * wcześniejsze cofamy od niego w naturalnym tempie. Zapasowe czasy Whispera są o pół sekundy za wczesne, więc ich nie używamy.
   */
  function ends(toks, from, to) {
    var n = toks.length, T = toks.map(function (t) { return t.t_dtw >= 0 ? t.t_dtw / 100 : -1; }), out = new Array(n), h = toks.map(function (t) { return heft(t.text); }), i, j, k, prev = from, sum, u, t;
    for (i = 0; i < n; i = j) {
      j = i + 1;
      while (j < n && (T[j] < 0 || T[j] <= T[i] || T[i] < 0)) { if (T[i] < 0 && T[j] >= 0) { j++; break; } if (T[i] >= 0 && T[j] < 0) break; j++; }
      t = T[j - 1] >= 0 ? T[j - 1] : T[i]; sum = 0; for (k = i; k < j; k++) sum += h[k];
      if (t < 0) t = Math.min(Math.max(to, prev), prev + sum * 0.085);   // brak czasu do końca zdania
      t = Math.max(t, prev); u = Math.min(0.085, (t - prev) / sum);
      var e = t; for (k = j - 1; k >= i; k--) { out[k] = e; e -= h[k] * u; }
      prev = t;
    }
    return out;
  }
  /** o: {dtw: false = nie ufaj znacznikom DTW, stat: tu trafi liczba zdań z niepewnymi czasami} */
  /* Podpisy pod filmami, na których uczył się Whisper. Wypisuje je w ciszy i przy muzyce, choć nikt ich nie mówi. */
  var NAME = "[\\p{Lu}][\\p{L}.'-]*", GHOST = [
    '(?:Napisy|Tekst|Opracowanie|Tłumaczenie|Transkrypcja|Korekta|Subtitles|Captions|Translated|Transcribed|Untertitel|Untertitelung)(?: i napisy)?:? (?:by|von):? ' + NAME + '(?: ' + NAME + '){0,2}',
    '[Nn]apisy (?:stworzone|wykonane|zrobione|przygotowane) przez społeczność Amara\\.org', '(?:Subtitles|Captions|Transcription) by (?:the )?Amara\\.org(?: community)?', 'Untertitel (?:der|von der) Amara\\.org-Community',
    'Untertitel(?:ung)? (?:im Auftrag )?des ZDF(?: für funk)?,? \\d{4}', 'Untertitelung aufgrund der Audioqualität nicht möglich', 'Copyright WDR \\d{4}'
  ].map(function (x) { return new RegExp('^' + x + '$', 'u'); });
  C.ghosts = function (words) {
    var out = [], i, n, t, hit;
    for (i = 0; i < words.length; i++) {
      hit = 0;
      if (/^["„“(]?(napisy|tekst|opracowanie|tłumaczenie|transkrypcja|korekta|subtitles|captions|translated|transcribed|transcription|untertitel|untertitelung|copyright)\b/i.test(String(words[i].text).trim()))
        for (n = 2; n <= 8 && i + n <= words.length; n++) { t = words.slice(i, i + n).map(function (w) { return String(w.text).trim(); }).join(' ').replace(/^["„“(]+|[\s.,!?"”)…]+$/g, ''); if (GHOST.some(function (r) { return r.test(t); })) hit = n; if (/[.!?…]$/.test(words[i + n - 1].text)) break; }
      if (hit) i += hit - 1; else out.push(words[i]);
    }
    return out;
  };
  C.fromWhisperCpp = function (json, o) {
    var words = [], prevEnd = 0; o = o || {};
    (json.transcription || []).forEach(function (seg) {
      var toks = (seg.tokens || []).filter(function (t) { return !/^\[_|^<\|/.test(t.text); });
      var dtw = o.dtw !== false && toks.some(function (t) { return t.t_dtw >= 0; }), bad = dtw && stuck(toks);
      if (o.stat) { o.stat.segments = (o.stat.segments || 0) + 1; if (bad) o.stat.fixed = (o.stat.fixed || 0) + 1; }
      var segStart = seg.offsets.from / 1000, cur = null, first = true, E = null;
      if (dtw) { var t1 = toks.filter(function (t) { return t.t_dtw >= 0; })[0].t_dtw / 100; prevEnd = toks[0].t_dtw_start >= 0 ? toks[0].t_dtw_start / 100 : Math.max(prevEnd, Math.min(segStart, t1)); E = ends(toks, prevEnd, seg.offsets.to / 1000); }
      toks.forEach(function (t, ti) {
        var s, e;
        if (dtw) { s = prevEnd; e = Math.max(s, E[ti]); prevEnd = e; }
        else {
          var o2 = t.offsets || seg.offsets;
          s = o2.from / 1000; e = Math.max(s, o2.to / 1000); prevEnd = e;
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
