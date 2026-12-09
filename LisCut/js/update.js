/* LisCut – aktualizacje: co widać w panelu. */
(function () {
  'use strict';
  var L = window.LC; if (!L || !L.E) return;
  var $ = L.$, B = L.B, E = L.E, set = L.set, U = E.updater(B.extPath()), run = null, ready = null, word = '', act = 0;
  U.MANUAL = U.PAGE + '/releases/latest';
  ['mousedown', 'keydown'].forEach(function (n) { document.addEventListener(n, function () { act = Date.now(); }, true); });

  function say(t) { word = t; var v = $('#ver'); if (v) v.textContent = t || U.version; var u = $('#uTxt'); if (u) u.textContent = t || 'Masz wersję ' + U.version + '.'; }
  function reload() {
    L.stop(); L.flush(); location.hash = set.tab === 'home' ? '' : set.tab;
    // Node pamięta stare moduły także po odświeżeniu panelu
    try { var c = require.cache, k = B.extPath().replace(/\\/g, '/').toLowerCase(); Object.keys(c).forEach(function (f) { if (f.replace(/\\/g, '/').toLowerCase().indexOf(k) === 0) delete c[f]; }); } catch (e) { /* bez pamięci modułów */ }
    location.reload();
  }
  function quiet() { return !L.busy() && $('#sheet').hidden; }
  function wait(f) { return new Promise(function (r) { (function t() { if (f()) r(); else setTimeout(t, 1500); })(); }); }

  /** by: 'start' = samo przy włączeniu, 'hand' = kliknięte w ustawieniach. */
  function go(by) { return run || (run = work(by).then(function () { run = null; }, function (e) { run = null; say(''); if (by === 'hand' || e.code === 'UPDATE') fail(e); })); }
  function fail(e) { var u = $('#uTxt'); if (u && !$('#sheet').hidden) u.textContent = e.message; else L.note(e.message, { err: true, acts: [['Pobierz ręcznie', function () { B.openUrl(U.MANUAL); }]] }); }
  async function work(by) {
    var i = by === 'start' && U.unfinished(), j = E.job(), half = !!i;
    if (!i) { if (by === 'hand') say('Sprawdzam.'); i = await U.check(j); }
    if (!i) { say(by === 'hand' ? 'Masz najnowszą wersję, ' + U.version + '.' : ''); return; }
    // gdy zamiana plików ciągle się nie udaje, nie próbuj przy każdym włączeniu
    var bad = set.updFail && set.updFail.v === i.version ? set.updFail.n : 0;
    if (by === 'start' && (!set.update || bad >= 3) && !half) { L.note('Jest nowa wersja LisCut ' + i.version + '.', { acts: [['Zaktualizuj', function () { go('hand'); }]] }); return; }
    if (!half) { say('Pobieram ' + i.version); await U.fetch(i, j, function (f) { say('Pobieram ' + i.version + ', ' + Math.round(f * 100) + '%'); }); }
    await wait(function () { return !L.busy(); });   // w trakcie analizy ani renderowania niczego nie podmieniamy
    var b = L.busy(E.job());
    try { await U.apply(i); set.updFail = null; } catch (e) { set.updFail = { v: i.version, n: bad + 1 }; throw e; } finally { L.busy(null); L.saveSet(); }
    ready = i.version; say('Wersja ' + i.version + ' jest gotowa.');
    if (by === 'hand' || set.tab === 'home' && quiet() && Date.now() - act > 1500) return reload();
    L.note('LisCut ' + i.version + ' jest gotowy.', { acts: [['Wczytaj teraz', function () { if (L.busy()) return L.note('Poczekaj, aż panel skończy pracę.'); reload(); }]] });
  }

  L.update = { go: go, version: U.version, box: function () {
    $('#uSw').onclick = function () { set.update = !set.update; L.saveSet(); $('.sw', this).setAttribute('aria-checked', String(set.update)); };
    $('#uGo').onclick = function () { if (ready) reload(); else go('hand'); }; $('#uNew').onclick = function () { B.openUrl(U.PAGE + '/blob/main/ZMIANY.md'); };
    say(word);
  } };
  say('');

  var d = U.justDone();
  if (d) {
    B.reloadHost(); // strona Premiere też ma nowy kod
    var n = d.notes && (d.notes[set.lang] || d.notes.en) || [];
    L.note('LisCut zaktualizowany do ' + d.to + '.', { more: n.slice(0, 4).map(function (x) { return { raw: String(x).slice(0, 160) }; }).concat(d.restart ? ['Uruchom ponownie Premiere, żeby dokończyć.'] : []), acts: [['Co nowego', function () { B.openUrl(U.PAGE + '/blob/main/ZMIANY.md'); }]] });
  }
  setTimeout(function () { go('start'); }, 2500);
  // panel potrafi być otwarty cały dzień, więc sprawdzamy też w trakcie. GitHub przez kilka minut po wydaniu podaje stary plik
  setInterval(function () { if (set.update && !ready && !run && !(set.updFail && set.updFail.n >= 3)) go('start'); }, 20 * 60000);
})();
