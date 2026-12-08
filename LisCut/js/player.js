/* LisCut – odtwarzanie dźwięku z nałożoną ciszą. Wspólne dla Cenzury i Napisów. */
(function () {
  'use strict';
  var ac = null;
  /** o: {pcm, rate, from, to, cuts, fade, tick(t), end()} -> {stop()} */
  window.LCPlay = function (o) {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    ac.resume();
    var on = true, nodes = [], t0 = ac.currentTime + 0.08, next = o.from, to = Math.min(o.to, o.pcm.length / o.rate);
    function feed() {
      while (on && next < to && t0 + (next - o.from) < ac.currentTime + 12) {
        var a = Math.round(next * o.rate), b = Math.round(Math.min(to, next + 8) * o.rate), n = b - a, i;
        if (n < 1) break;
        var buf = ac.createBuffer(1, n, o.rate), d = buf.getChannelData(0);
        for (i = 0; i < n; i++) d[i] = o.pcm[a + i] / 32768;
        (o.cuts || []).forEach(function (c) {
          var s = Math.max(0, Math.floor((c.start - o.fade) * o.rate) - a), e = Math.min(n, Math.ceil((c.end + o.fade) * o.rate) - a);
          for (var k = s; k < e; k++) { var t = (a + k) / o.rate, g = t < c.start ? (c.start - t) / o.fade : t > c.end ? (t - c.end) / o.fade : 0; d[k] *= Math.min(1, g); }
        });
        var src = ac.createBufferSource(); src.buffer = buf; src.connect(ac.destination); src.start(t0 + (next - o.from)); nodes.push(src);
        next = b / o.rate;
      }
    }
    function tick() {
      if (!on) return;
      var t = o.from + (ac.currentTime - t0);
      if (t >= to + 0.05) { api.stop(); return; }
      feed(); o.tick(Math.max(o.from, t)); requestAnimationFrame(tick);
    }
    var api = { stop: function () { if (!on) return; on = false; nodes.forEach(function (n) { try { n.stop(); } catch (e) { /* już skończył */ } }); if (o.end) o.end(); } };
    feed(); requestAnimationFrame(tick);
    return api;
  };
})();
