/* LisCut – języki panelu. Źródłem jest polski tekst; tłumaczymy to, co trafia na ekran.
   Elementy z atrybutem data-raw to treści użytkownika i nazwy własne, których nie ruszamy. */
(function () {
  'use strict';
  var I = window.LCI18N = { lang: 'pl', miss: {} }, D = {}, P = [];
  I.add = function (lang, dict, patterns) { if (lang === I.lang) { Object.assign(D, dict); P = P.concat(patterns || []); } };
  I.packs = [];
  I.t = function (s) {
    if (I.lang === 'pl' || !s) return s;
    var k = s.trim(), o = D[k], i, m;
    if (!k || !/[A-Za-zĄ-ż]/.test(k)) return s;
    if (o === undefined) for (i = 0; i < P.length; i++) if ((m = P[i][0].exec(k))) { o = typeof P[i][1] === 'function' ? P[i][1](m) : k.replace(P[i][0], P[i][1]); break; }
    if (o === undefined) { I.miss[k] = 1; return s; }
    return s.replace(k, function () { return o; });
  };
  var ATTR = ['title', 'placeholder', 'aria-label'];
  function raw(n) { var e = n.nodeType === 1 ? n : n.parentNode; return !e || !e.closest || e.closest('[data-raw],script,style,textarea'); }
  function text(n) { if (n.data === n._tr || raw(n)) return; var t = I.t(n.data); n._tr = t; if (t !== n.data) n.data = t; }
  function attrs(e) { if (raw(e) && e.tagName !== 'TEXTAREA') return; ATTR.forEach(function (a) { var v = e.getAttribute(a); if (v === null) return; e._ta = e._ta || {}; if (e._ta[a] === v) return; var t = I.t(v); e._ta[a] = t; if (t !== v) e.setAttribute(a, t); }); }
  function walk(n) {
    if (n.nodeType === 3) return text(n);
    if (n.nodeType !== 1) return;
    attrs(n); for (var c = n.firstChild; c; c = c.nextSibling) walk(c);
  }
  I.start = function (lang) {
    I.lang = lang; document.documentElement.lang = lang;
    I.packs.forEach(function (f) { f(); });
    if (lang === 'pl') return;
    walk(document.body);
    // obserwator działa przed odrysowaniem, więc polski tekst nie mignie
    new MutationObserver(function (l) { l.forEach(function (m) { if (m.type === 'characterData') text(m.target); else if (m.type === 'attributes') attrs(m.target); else m.addedNodes.forEach(walk); }); })
      .observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR });
  };
})();
