/* LisCut – połączenie panelu z Premiere i z Node. */
(function () {
  'use strict';
  var cep = window.__adobe_cep__;
  var B = window.LCBridge = window.LCBridge || {};
  if (B.mock) return; // testy podstawiają własny most

  function extPath() {
    var p = decodeURIComponent(cep.getSystemPath('extension').replace(/^file:\/{2}/, ''));
    return /^\/[A-Za-z]:/.test(p) ? p.slice(1) : p;
  }
  B.call = function (fn, arg) {
    return new Promise(function (res, rej) {
      var a = arg === undefined ? '' : JSON.stringify(arg).replace(/[\u007f-￿]/g, function (c) { return '\\u' + ('000' + c.charCodeAt(0).toString(16)).slice(-4); });
      cep.evalScript('$.liscut.' + fn + '(' + a + ')', function (r) {
        var o;
        try { o = JSON.parse(r); } catch (e) { return rej(new Error('Premiere nie odpowiedziało na polecenie. Zamknij i otwórz panel LisCut.')); }
        if (o.ok) return res(o.data);
        var er = new Error(o.error); er.code = o.code; rej(er);
      });
    });
  };
  B.extPath = extPath;
  B.reloadHost = function () { cep.evalScript('$.evalFile(' + JSON.stringify(extPath().replace(/\\/g, '/') + '/jsx/host.jsx').replace(/[\u007f-\uffff]/g, function (c) { return '\\u' + ('000' + c.charCodeAt(0).toString(16)).slice(-4); }) + ')', function () {}); };
  B.openUrl = function (u) { window.cep.util.openURLInDefaultBrowser(u); };
  B.engines = function () {
    if (typeof require !== 'function') throw new Error('Panel nie ma dostępu do Node. Uruchom instalator jeszcze raz i zrestartuj Premiere.');
    return require(extPath() + '/js/engines.js');
  };
  // ścieżka z okna plików bywa zakodowana, a bywa zwykła i może mieć w sobie znak %
  function plain(p) { p = String(p).replace(/^file:\/\/\/?(?=[A-Za-z]:|\/)/, ''); try { return decodeURIComponent(p); } catch (e) { return p; } }
  B.openFile = function (title, types) {
    var f = window.cep && window.cep.fs, r = f && (f.showOpenDialogEx || f.showOpenDialog).call(f, false, false, title, '', types);
    return r && r.data && r.data.length ? plain(r.data[0]) : null;
  };
  B.saveFile = function (name) {
    var f = window.cep && window.cep.fs; if (!f || !f.showSaveDialogEx) return null;
    var r = f.showSaveDialogEx('LisCut', '', ['json'], name + '.json'), p = r && r.data ? plain(r.data) : ''; return p ? (/\.json$/i.test(p) ? p : p + '.json') : null;
  };
  B.removeFile = function (f) { try { require('fs').unlinkSync(f); } catch (e) { /* już usunięty */ } };
  try { cep.registerKeyEventsInterest(JSON.stringify([{ keyCode: 32 }, { keyCode: 37 }, { keyCode: 39 }])); } catch (e) { /* starszy CEP */ }
})();
