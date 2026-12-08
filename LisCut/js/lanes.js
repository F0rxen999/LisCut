/* LisCut – rysunek osi czasu z wyborem ścieżki. Wspólny dla Cenzury, Napisów i Watermarka. */
(function () {
  'use strict';
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  window.LCLanes = {
    /** Czy na ścieżce coś leży w podanym zakresie. */
    busy: function (tr, r) { return !!r && tr.clips.some(function (c) { return c[1] > r.start + 0.001 && c[0] < r.end - 0.001; }); },
    label: function (tr, letter) { return new RegExp('^(' + (letter === 'A' ? 'Audio' : 'Video|Wideo') + ' \\d+|' + letter + '\\d+)$').test(tr.name) ? '' : tr.name; },
    /** o: {letter, total, range, on, off, role, note}. Klipy są w prawdziwych miejscach, jak w Premiere. */
    row: function (tr, o) {
      var T = Math.max(0.1, o.total), x = function (t) { return Math.max(0, Math.min(1000, t / T * 1000)); }, r = o.range, nm = this.label(tr, o.letter);
      var svg = '<svg viewBox="0 0 1000 20" preserveAspectRatio="none" aria-hidden="true">' +
        tr.clips.map(function (c) { var a = x(c[0]), b = x(c[1]); return '<rect x="' + a.toFixed(1) + '" width="' + Math.max(2, b - a - 1.6).toFixed(1) + '" y="2" height="16"/>'; }).join('') +
        (r ? (x(r.start) > 1 ? '<path class="out" d="M0 0H' + x(r.start).toFixed(1) + 'V20H0z"/>' : '') + (x(r.end) < 999 ? '<path class="out" d="M' + x(r.end).toFixed(1) + ' 0H1000V20H' + x(r.end).toFixed(1) + 'z"/>' : '') : '') + '</svg>';
      return '<button type="button" class="lane" data-t="' + tr.index + '" role="' + (o.role || 'checkbox') + '" aria-checked="' + !!o.on + '"' + (o.off ? ' disabled' : '') + '><b data-raw>' + o.letter + (tr.index + 1) + '</b>' + svg +
        (nm || o.note ? '<small>' + (nm ? '<span data-raw>' + esc(nm) + '</span>' : '') + (o.note ? '<span>' + o.note + '</span>' : '') + '</small>' : '') + '</button>';
    }
  };
})();
