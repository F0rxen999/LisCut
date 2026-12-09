/* LisCut – oddzielanie głosu od muzyki: program glos, jego pobranie, próba karty i składanie gotowego dźwięku (Node). */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { Buffer } = require('buffer');
const { spawn } = require('child_process');

const VER = 'glos-1';
const PACK = { url: 'https://raw.githubusercontent.com/F0rxen999/LisCut/main/silnik/' + VER + '.zip', mb: 64, sum: '3c9320f4547d48ec5a969c8335959f82ae1de4b4c88167b3fe7d5fc3b6079359' };
const FILES = ['glos.exe', 'onnxruntime.dll', 'DirectML.dll', 'glos.onnx', 'kto.onnx'];
const NEAR = 0.35; // podobieństwo, od którego uznajemy, że to ta sama osoba. Wokaliści wypadają poniżej 0,25, ten sam mówca powyżej 0,6.

module.exports = function (E) {
  const { DATA, WIN, TMP, download, unzip, gpu, Cancelled, writeLog, readJson, writeJson } = E;
  const home = path.join(DATA, VER), KEEP = path.join(DATA, 'muzyka'), CARD = path.join(DATA, 'karta-glos.json');
  const exe = () => process.env.LISCUT_GLOS || path.join(home, 'glos.exe');
  const full = d => FILES.every(f => fs.existsSync(path.join(d, f)));
  const can = () => WIN || !!process.env.LISCUT_GLOS;
  const ready = () => !!process.env.LISCUT_GLOS || full(home);

  /** Silnik leży w danych LisCut, więc przetrwa aktualizację panelu. W paczce testowej jest od razu w środku. */
  async function install(ext, j, report) {
    if (ready()) return;
    const tmp = home + '.new', own = path.join(ext, 'silnik');
    fs.rmSync(tmp, { recursive: true, force: true });
    if (full(own)) {
      fs.mkdirSync(tmp, { recursive: true });
      for (let i = 0; i < FILES.length; i++) { report('Przygotowuję program do usuwania muzyki', i / FILES.length); await fs.promises.copyFile(path.join(own, FILES[i]), path.join(tmp, FILES[i])); j.check(); }
    } else {
      const zip = path.join(DATA, VER + '.zip');
      await download(PACK.url, zip, { algo: 'sha256', hex: PACK.sum }, j, (f, g, t) => report('Pobieram program do usuwania muzyki', f, g, t), PACK.mb);
      await unzip(zip, tmp);
      fs.unlinkSync(zip);
    }
    if (!full(tmp)) throw new Error('Pobrany plik jest uszkodzony. Spróbuj ponownie.');
    fs.rmSync(home, { recursive: true, force: true });
    fs.renameSync(tmp, home);
  }

  function run(args, j, onLine) {
    return new Promise((res, rej) => {
      const p = spawn(exe(), args, { cwd: DATA, windowsHide: true });
      let line = '', err = '', why = '';
      try { os.setPriority(p.pid, os.constants.priority.PRIORITY_BELOW_NORMAL); } catch (e) { /* bez tego też działa */ }
      j.onCancel(() => p.kill());
      p.stdout.setEncoding('utf8');
      p.stdout.on('data', d => {
        const l = (line + d).split('\n'); line = l.pop();
        l.forEach(x => { let o; try { o = JSON.parse(x); } catch (e) { return; } if (o.blad_txt !== undefined) why = o.blad_txt; else onLine(o); });
      });
      p.stderr.on('data', d => { err = (err + d).slice(-4000); });
      p.on('error', rej);
      p.on('close', code => {
        if (j.cancelled) return rej(new Cancelled());
        if (code === 0) return res();
        writeLog('Usuwanie muzyki: błąd', args.join(' ') + '\nkod ' + code + ' ' + why + '\n' + err);
        rej(Object.assign(new Error(code === 3221225781 ? 'Brakuje bibliotek Microsoft Visual C++. Zainstaluj "Visual C++ Redistributable x64" ze strony Microsoftu i spróbuj ponownie.' : 'Program do usuwania muzyki zatrzymał się z błędem. Szczegóły są w dzienniku.'), { why }));
      });
    });
  }

  const threads = () => Math.max(1, Math.min(12, Math.ceil(os.cpus().length * 0.6)));
  /** Czy karta liczy dobrze i szybciej od procesora. Sprawdzane raz na kartę, wynik zostaje w pliku. */
  async function card(j, onCheck) {
    if (process.env.LISCUT_GLOS_KARTA === '0') return null;
    const g = await gpu(); if (!g.name || !g.use) return null;
    const old = readJson(CARD, {});
    if (old.name === g.name && old.ver === VER && !(old.until < Date.now())) return old.ok ? { name: g.name, batch: old.batch || 1 } : null;
    onCheck(g.name);
    const r = {}; let ok = false, note = '';
    try { await run(['--proba', '--watki', String(threads())], j, o => Object.assign(r, o)); ok = r.blad < 0.02 && r.karta < r.procesor; }
    catch (e) { if (e.cancelled) throw e; note = e.why || e.message; }
    writeLog('Usuwanie muzyki: próba karty ' + g.name, JSON.stringify(r) + ' ' + note + (ok ? ' liczy karta' : ' liczy procesor'));
    writeJson(CARD, { name: g.name, ver: VER, ok, batch: 4 });
    return ok ? { name: g.name, batch: 4 } : null;
  }

  /** o: {wav, voice: [512]|null, only: bool, cpu: bool}. Zwraca {wav, rate, n, parts, voice, card, sec}. */
  async function separate(o, j, onProgress) {
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6), out = path.join(TMP, 'glos_' + id + '.wav'), js = path.join(TMP, 'glos_' + id + '.json'), ref = path.join(TMP, 'ref_' + id + '.json'), t0 = Date.now();
    const c = o.cpu ? null : await card(j, n => onProgress(null, 0, { check: n })), tries = [];
    if (c) { tries.push([c, c.batch]); if (c.batch > 1) tries.push([c, 1]); }
    tries.push([null, 1]);
    const base = ['--we', o.wav, '--wy', out, '--json', js, '--watki', String(threads())];
    if (o.voice) { fs.writeFileSync(ref, JSON.stringify(o.voice)); base.push('--glos', ref); }
    if (o.only) base.push('--tylko-glos');
    try {
      for (let i = 0; ; i++) {
        const [k, b] = tries[i];
        try {
          await run(base.concat(k ? ['--karta', '--naraz', String(b)] : []), j, x => { if (x.postep !== undefined) onProgress(x.postep, x.zostalo, { card: k ? k.name : '' }); });
          if (k && b !== c.batch) writeJson(CARD, { name: k.name, ver: VER, ok: true, batch: b });
          if (c && !k) writeJson(CARD, { name: c.name, ver: VER, ok: false, until: Date.now() + 864e5 }); // padła w trakcie: przez dobę liczy procesor, potem próbujemy od nowa
          const r = JSON.parse(fs.readFileSync(js, 'utf8')), sec = (Date.now() - t0) / 1000;
          writeLog('Usuwanie muzyki', (r.n / r.rate).toFixed(1) + ' s nagrania w ' + sec.toFixed(1) + ' s, ' + (k ? 'karta ' + k.name + ', naraz ' + b : 'procesor') + ', kawałków mowy: ' + r.kawalki.length);
          return { wav: out, rate: r.rate, n: r.n, parts: r.kawalki, voice: r.glos, card: k ? k.name : '', sec, lost: !!c && !k };
        } catch (e) { if (e.cancelled || i === tries.length - 1) throw e; }
      }
    } catch (e) { try { fs.unlinkSync(out); } catch (e2) { /* nie powstał */ } throw e; }
    finally { [js, ref].forEach(f => { try { fs.unlinkSync(f); } catch (e) { /* nie powstał */ } }); }
  }

  /* ---------- Pliki do odsłuchu i ponownego złożenia ---------- */
  const kept = id => ({ before: path.join(KEEP, id + '.przed.wav'), after: path.join(KEEP, id + '.po.wav') });
  function move(a, b) { try { fs.renameSync(a, b); } catch (e) { fs.copyFileSync(a, b); fs.unlinkSync(a); } }
  /** Zostają nagrania z 12 ostatnich fragmentów, ale razem najwyżej 3 GB. */
  function keep(id, before, after) {
    fs.mkdirSync(KEEP, { recursive: true });
    const k = kept(id); move(before, k.before); move(after, k.after);
    try {
      const all = fs.readdirSync(KEEP).map(n => { const p = path.join(KEEP, n), s = fs.statSync(p); return { p, t: s.mtimeMs, s: s.size, id: n.split('.')[0] }; }).sort((a, b) => b.t - a.t), ids = []; let sum = 0;
      all.forEach(x => { if (ids.indexOf(x.id) < 0) ids.push(x.id); sum += x.s; if (x.id !== id && (ids.indexOf(x.id) >= 12 || sum > 3e9)) fs.unlinkSync(x.p); });
    } catch (e) { /* posprząta następnym razem */ }
    return k;
  }
  function drop(id) { const k = kept(id); [k.before, k.after].forEach(f => { try { fs.unlinkSync(f); } catch (e) { /* już nie ma */ } }); }
  const have = id => { const k = kept(id); return fs.existsSync(k.before) && fs.existsSync(k.after); };

  /** Składa gotowy plik: czysty głos pomnożony przez głośność gain(t), z łagodnymi przejściami. gates: [{start, end, v}] po kolei. */
  async function mix(id, gates, out, j, onProgress) {
    const src = kept(id).after, fd = fs.openSync(src, 'r'); let w = null;
    try {
      const h = E.readHeader(fd), al = h.align, n = Math.floor(h.len / al), head = Buffer.alloc(44);
      head.write('RIFF', 0, 'latin1'); head.writeUInt32LE(36 + n * 4, 4); head.write('WAVEfmt ', 8, 'latin1'); head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(2, 22);
      head.writeUInt32LE(h.rate, 24); head.writeUInt32LE(h.rate * 4, 28); head.writeUInt16LE(4, 32); head.writeUInt16LE(16, 34); head.write('data', 36, 'latin1'); head.writeUInt32LE(n * 4, 40);
      w = fs.openSync(out + '.tmp', 'w'); fs.writeSync(w, head, 0, 44, 0);
      const step = 1 / (0.03 * h.rate), B = h.rate * 5, b = Buffer.alloc(B * al), o = Buffer.alloc(B * 4); let g = 0, v = null;
      for (let p = 0; p < n; p += B) {
        const m = Math.min(B, n - p); fs.readSync(fd, b, 0, m * al, h.pos + p * al);
        for (let i = 0; i < m; i++) {
          const t = (p + i) / h.rate;
          while (g < gates.length && gates[g].end <= t) g++;
          const to = g < gates.length && gates[g].start <= t ? gates[g].v : 1;
          v = v === null ? to : v < to ? Math.min(to, v + step) : v > to ? Math.max(to, v - step) : v;
          const s = Math.round(b.readInt16LE(i * al) * v); o.writeInt16LE(s, i * 4); o.writeInt16LE(s, i * 4 + 2);
        }
        fs.writeSync(w, o, 0, m * 4, 44 + p * 4);
        if (onProgress) onProgress((p + m) / n);
        await new Promise(r => setTimeout(r, 0)); if (j) j.check();
      }
      fs.closeSync(w); w = null; fs.renameSync(out + '.tmp', out);
    } catch (e) { if (w !== null) fs.closeSync(w); try { fs.unlinkSync(out + '.tmp'); } catch (e2) { /* nie powstał */ } throw e; }
    finally { fs.closeSync(fd); }
  }
  return { can, ready, install, separate, keep, kept, drop, have, mix, mb: PACK.mb, NEAR, forget: () => { try { fs.unlinkSync(CARD); } catch (e) { /* nie było próby */ } } };
};
