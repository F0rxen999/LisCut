/* LisCut – aktualizacje z GitHuba: sprawdzenie, pobranie, sprawdzenie sumy i zamiana plików panelu. Bez okien, więc da się to sprawdzić testem. */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { execFile } = require('child_process');

// Adres jest stały. Plik z wersją podaje tylko nazwę paczki, nigdy inny serwer.
const HOME = 'https://raw.githubusercontent.com/F0rxen999/LisCut/main/', PAGE = 'https://github.com/F0rxen999/LisCut';

/** 1.10 jest nowsze niż 1.9. */
function newer(a, b) {
  const p = v => String(v).split('.').map(n => parseInt(n, 10) || 0), x = p(a), y = p(b);
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
  return false;
}
const tidyVer = v => String(v).replace(/^(\d+\.\d+)\.0$/, '$1');
function versionOf(dir) { try { return tidyVer((/ExtensionBundleVersion="([\d.]+)"/.exec(fs.readFileSync(path.join(dir, 'CSXS', 'manifest.xml'), 'utf8')) || [])[1] || '0'); } catch (e) { return '0'; } }
function valid(i) { return !!i && /^\d+\.\d+(\.\d+)?$/.test(i.version) && i.zip === 'LisCut-' + i.version + '.zip' && /^[0-9a-f]{64}$/.test(i.sha256) && i.size > 1e5 && i.size < 2e8; }

module.exports = function (o) { // o: {ext, data, download, unzip, win}
  const W = path.join(o.data, 'aktualizacja'), STATE = path.join(W, 'stan.json'), DONE = path.join(o.data, 'zaktualizowano.json');
  const wipe = d => fs.rmSync(d, { recursive: true, force: true });
  const read = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
  const same = (a, b) => { try { const x = fs.readFileSync(a), y = fs.readFileSync(b); return x.length === y.length && x.equals(y); } catch (e) { return false; } };
  function list(dir, at) { let r = []; for (const e of fs.readdirSync(path.join(dir, at || ''), { withFileTypes: true })) { const p = at ? at + '/' + e.name : e.name; r = r.concat(e.isDirectory() ? list(dir, p) : [p]); } return r; }
  const pause = ms => new Promise(r => setTimeout(r, ms));

  /** Nowsza wersja na GitHubie albo null. */
  async function check(j) {
    fs.mkdirSync(W, { recursive: true });
    const f = path.join(W, 'wersja.json'); [f, f + '.part'].forEach(x => { try { fs.unlinkSync(x); } catch (e) { /* nie było */ } });
    await o.download(HOME + 'wersja.json', f, null, j, null, 1);
    const i = read(f);
    if (!valid(i)) throw new Error('Nie udało się odczytać numeru najnowszej wersji.');
    return newer(i.version, versionOf(o.ext)) ? i : null;
  }

  /** Pobiera i rozpakowuje obok. Panel jeszcze się nie zmienia. */
  async function fetch(i, j, onProgress) {
    const zip = path.join(W, i.zip), dir = path.join(W, 'nowa');
    if (!fs.existsSync(zip)) await o.download(HOME + 'pobierz/' + i.zip, zip, { algo: 'sha256', hex: i.sha256 }, j, onProgress, i.size / 1e6);
    else if (crypto.createHash('sha256').update(fs.readFileSync(zip)).digest('hex') !== i.sha256) { fs.unlinkSync(zip); return fetch(i, j, onProgress); }
    wipe(dir); await o.unzip(zip, dir);
    const p = path.join(dir, 'LisCut');
    if (versionOf(p) !== tidyVer(i.version) || !['index.html', 'js/engines.js', 'js/app.js', 'js/updater.js', 'jsx/host.jsx', 'css/style.css'].every(f => fs.existsSync(path.join(p, f)))) { wipe(dir); throw new Error('Paczka z nową wersją jest niepełna.'); }
    return p;
  }

  async function put(from, to) {
    fs.mkdirSync(path.dirname(to), { recursive: true });
    for (let n = 0; ; n++) {
      try { fs.copyFileSync(from, to + '.nowy'); fs.renameSync(to + '.nowy', to); return; }
      catch (e) { try { fs.unlinkSync(to + '.nowy'); } catch (e2) { /* nie powstał */ } if (n >= 4) throw e; await pause(120 * (n + 1)); } // antywirus lubi na chwilę przytrzymać świeży plik
    }
  }

  /** Zamienia pliki panelu. Przy błędzie wszystko wraca do starej wersji. */
  async function apply(i) {
    const src = path.join(W, 'nowa', 'LisCut'), bak = path.join(W, 'kopia'), neu = list(src), old = list(o.ext).filter(f => !/\.nowy$/.test(f));
    const key = f => f === 'CSXS/manifest.xml' ? 2 : f === 'index.html' ? 1 : 0;                                   // numer wersji na końcu: dopóki go nie ma, aktualizacja nie jest skończona
    const change = neu.filter(f => !same(path.join(src, f), path.join(o.ext, f))).sort((a, b) => key(a) - key(b)), gone = old.filter(f => neu.indexOf(f) < 0);
    const bare = f => { try { return fs.readFileSync(f, 'utf8').replace(/Version="[\d.]+"/g, ''); } catch (e) { return ''; } }, restart = bare(path.join(src, 'CSXS/manifest.xml')) !== bare(path.join(o.ext, 'CSXS/manifest.xml'));
    const from = versionOf(o.ext);
    const st = read(STATE), again = st && st.version === i.version; // poprzednia zamiana urwała się w połowie: kopia już jest i tylko ona jest stara
    if (!again) {
      wipe(bak); fs.mkdirSync(bak, { recursive: true });
      for (const f of change.concat(gone)) if (fs.existsSync(path.join(o.ext, f))) { fs.mkdirSync(path.dirname(path.join(bak, f)), { recursive: true }); fs.copyFileSync(path.join(o.ext, f), path.join(bak, f)); }
      fs.writeFileSync(STATE, JSON.stringify({ version: i.version, from, info: i }));
    }
    const made = [];
    try {
      for (const f of change) { if (!fs.existsSync(path.join(o.ext, f))) made.push(f); await put(path.join(src, f), path.join(o.ext, f)); }
      for (const f of gone) try { fs.unlinkSync(path.join(o.ext, f)); } catch (e) { /* zbędny plik nie przeszkadza */ }
    } catch (e) {
      for (const f of list(bak)) try { await put(path.join(bak, f), path.join(o.ext, f)); } catch (e2) { /* nie dał się zmienić, więc jest stary */ }
      for (const f of made) try { fs.unlinkSync(path.join(o.ext, f)); } catch (e2) { /* nie powstał */ }
      try { fs.unlinkSync(STATE); } catch (e2) { /* nie było */ }
      const er = new Error(/EPERM|EACCES|EROFS/.test(e.code) ? 'Windows nie pozwala zmienić plików panelu. Pobierz instalator i uruchom go ręcznie.' : e.code === 'ENOSPC' ? 'Brak miejsca na dysku.' : 'Nie udało się podmienić plików panelu: ' + e.message); er.code = 'UPDATE'; throw er;
    }
    list(o.ext).filter(f => /\.nowy$/.test(f)).forEach(f => { try { fs.unlinkSync(path.join(o.ext, f)); } catch (e) { /* resztka po przerwaniu */ } });
    fs.writeFileSync(DONE, JSON.stringify({ from: st && again ? st.from : from, to: i.version, notes: i.notes || {}, restart }));
    wipe(W);
    if (o.win) { // numer w "Zainstalowane aplikacje", jeśli był instalator
      const reg = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'reg.exe'), k = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\LisCut';
      execFile(reg, ['query', k, '/v', 'DisplayVersion'], { windowsHide: true }, e => { if (!e) execFile(reg, ['add', k, '/v', 'DisplayVersion', '/d', i.version, '/f'], { windowsHide: true }, () => {}); });
    }
    return { restart };
  }

  return {
    HOME, PAGE, version: versionOf(o.ext), check, fetch, apply,
    /** Zamiana przerwana przez zamknięcie Premiere: dokończ z tego, co już pobrane. */
    unfinished: () => { const s = read(STATE); return s && valid(s.info) && fs.existsSync(path.join(W, 'nowa', 'LisCut', 'CSXS', 'manifest.xml')) ? s.info : null; },
    /** Po udanej aktualizacji, raz: { from, to, notes, restart }. */
    justDone: () => { const d = read(DONE); try { fs.unlinkSync(DONE); } catch (e) { /* nie było */ } return d; }
  };
};
Object.assign(module.exports, { newer, versionOf, valid });
