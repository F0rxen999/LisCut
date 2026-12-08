/* LisCut – transkrypcja: lokalny Whisper, ElevenLabs Scribe, Groq (Node). */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const https = require('https');
const zlib = require('zlib');
const crypto = require('crypto');
const { URL } = require('url');       // w panelu CEP globalny URL jest przeglądarkowy i https go nie przyjmuje
const { Buffer } = require('buffer');
const { spawn, execFile } = require('child_process');
const C = require('./core.js');
const A = require('./audio.js');

const WIN = process.platform === 'win32', MAC = process.platform === 'darwin';
const DATA = process.env.LISCUT_DATA || (WIN ? path.join(process.env.LOCALAPPDATA || os.homedir(), 'LisCut')
  : MAC ? path.join(os.homedir(), 'Library', 'Application Support', 'LisCut') : path.join(os.homedir(), '.liscut'));
// Przejście z LisekCut: przenieś pobrany model, ustawienia i analizy
try { const old = DATA.replace(/LisCut$/, 'LisekCut'); if (old !== DATA && !fs.existsSync(DATA) && fs.existsSync(old)) fs.renameSync(old, DATA); } catch (e) { /* stary panel otwarty: zaczynamy od nowa */ }
const TMP = path.join(DATA, 'tmp');
fs.mkdirSync(TMP, { recursive: true });

const WHISPER_TAG = 'b5454'; // = 1.9.5, ponad 2 razy szybszy od wydania z LisekCut 1.0
const BUILDS = {
  cpu: { dir: 'whisper-b5454-cpu', asset: 'whisper-bin-x64.zip', mb: 9 },
  cuda: { dir: 'whisper-b5454-cuda', asset: 'whisper-bin-win-cuda-11.8.0-x64.zip', mb: 285 }
};
// RTX 50 potrzebuje nowszych bibliotek niż starsze karty
const RTX50 = { asset: 'whisper-bin-win-cuda-12.4.0-x64.zip', mb: 685 };
const FFMPEG = {
  win32: { pkg: 'win32-x64', v: '4.1.0', exe: 'ffmpeg.exe', mb: 22, sum: 'Drt5u2vzDnIONf4ZEkKtFlbvwj6rI3kxw1Ck9fpudmtgaZIHD4ucsWB2lCZBXRxJgXR+2IMSti+4rtM4C4rXgg==' },
  darwin: process.arch === 'arm64'
    ? { pkg: 'darwin-arm64', v: '4.1.5', exe: 'ffmpeg', mb: 15, sum: 'hYqTiP63mXz7wSQfuqfFwfLOfwwFChUedeCVKkBtl/cliaTM7/ePI9bVzfZ2c+dWu3TqCwLDRWNSJ5pqZl8otA==' }
    : { pkg: 'darwin-x64', v: '4.1.0', exe: 'ffmpeg', mb: 25, sum: 'Z4EyG3cIFjdhlY8wI9aLUXuH8nVt7E9SlMVZtWvSPnm2sm37/yC2CwjUzyCQbJbySnef1tQwGG2Sx+uWhd9IAw==' }
}[process.platform];
const MODELS = {
  turbo: { file: 'ggml-large-v3-turbo-q5_0.bin', sha1: 'e050f7970618a659205450ad97eb95a18d69c9ee', mb: 574, dtw: 'large.v3.turbo' },
  large: { file: 'ggml-large-v3-q5_0.bin', sha1: 'e6e2ed78495d403bef4b7cff42ef4aaadcfea8de', mb: 1080, dtw: 'large.v3' },
  small: { file: 'ggml-small.bin', sha1: '55356645c2b361a969dfd0ef2c5a50d530afd8d5', mb: 488, dtw: 'small' }
};
const MODEL_URL = 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/';

// Podpowiedź dla modelu: dzięki niej zapisuje przekleństwa, zamiast je pomijać lub gwiazdkować.
// Bez polskich znaków, bo whisper.cpp na Windows nie przyjmuje ich w argumentach.
const PROMPT = 'Kurwa, co za chuj. Pojebany jestes? Spierdalaj, pizda, jebany, wkurwiony, dupa, do chuja, kurwa.';

class Cancelled extends Error { constructor() { super('Przerwano.'); this.cancelled = true; } }

function job() {
  const j = { cancelled: false, fns: [] };
  j.cancel = () => { j.cancelled = true; j.fns.splice(0).forEach(f => { try { f(); } catch (e) { /* już zamknięte */ } }); };
  j.onCancel = f => { if (j.cancelled) f(); else j.fns.push(f); };
  j.check = () => { if (j.cancelled) throw new Cancelled(); };
  return j;
}

/* ---------- Sieć ---------- */

const UA = { 'User-Agent': 'LisCut/1.0' };
const isCert = e => /CERT|UNABLE_TO_|SELF_SIGNED|DEPTH_ZERO/.test(e.code || '');
function netError(e) {
  if (e.cancelled) return e;
  if (isCert(e)) return Object.assign(new Error('Nie udało się potwierdzić certyfikatu serwera. Najczęściej winny jest antywirus sprawdzający połączenia HTTPS.'), { cert: true });
  const m = { ENOTFOUND: 'Brak połączenia z internetem', EAI_AGAIN: 'Brak połączenia z internetem', ECONNRESET: 'Połączenie zostało przerwane', ETIMEDOUT: 'Serwer nie odpowiada' }[e.code];
  return m ? new Error(m + '. Sprawdź sieć i spróbuj ponownie.') : e;
}

/** Zwykły obiekt opcji zamiast URL: działa tak samo w każdej wersji Node i CEP. */
function target(u, extra) {
  return Object.assign({ protocol: 'https:', hostname: u.hostname, port: u.port || 443, path: u.pathname + u.search }, extra);
}

function open(url, headers, j, hops) {
  return new Promise((res, rej) => {
    const u = new URL(url);
    if (u.protocol !== 'https:') return rej(new Error('Niebezpieczne przekierowanie: ' + url));
    const r = https.get(target(u, { headers: Object.assign({}, UA, headers) }), m => {
      if ([301, 302, 303, 307, 308].includes(m.statusCode) && m.headers.location) {
        m.resume();
        if ((hops || 0) > 6) return rej(new Error('Za dużo przekierowań.'));
        return res(open(new URL(m.headers.location, u).href, headers, j, (hops || 0) + 1));
      }
      res(m);
    });
    r.setTimeout(60000, () => r.destroy(Object.assign(new Error('timeout'), { code: 'ETIMEDOUT' })));
    r.on('error', e => rej(j && j.cancelled ? new Cancelled() : netError(e)));
    if (j) j.onCancel(() => r.destroy());
  });
}

function hashFile(file, algo) {
  return new Promise((res, rej) => {
    const h = crypto.createHash(algo);
    fs.createReadStream(file).on('data', d => h.update(d)).on('end', () => res(h.digest('hex'))).on('error', rej);
  });
}

/** Zapas: systemowy curl korzysta z certyfikatów Windows, a nie z listy wbudowanej w Premiere. */
function curl(url, part, j, onProgress, total) {
  return new Promise((res, rej) => {
    const exe = WIN && process.env.SystemRoot ? path.join(process.env.SystemRoot, 'System32', 'curl.exe') : 'curl';
    const p = spawn(exe, ['-fsSL', '--proto', '=https', '--proto-redir', '=https', '--retry', '3', '-C', '-', '-o', path.basename(part), url], { cwd: path.dirname(part), windowsHide: true });
    let err = '';
    j.onCancel(() => p.kill());
    const t = setInterval(() => { try { const n = fs.statSync(part).size; if (onProgress) onProgress(Math.min(0.99, n / total), n, total); } catch (e) { /* jeszcze nie ma pliku */ } }, 400);
    p.stderr.on('data', d => { err = (err + d).slice(-300); });
    p.on('error', e => { clearInterval(t); rej(new Error('Nie udało się pobrać pliku: ' + e.message)); });
    p.on('close', c => { clearInterval(t); if (j.cancelled) rej(new Cancelled()); else if (c === 0) res(); else rej(new Error('Nie udało się pobrać pliku. ' + err.trim())); });
  });
}

/** Pobiera plik z możliwością wznowienia i sprawdza sumę kontrolną. */
async function download(url, dest, sum, j, onProgress, mb) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const part = dest + '.part';
  try { await fetchPart(url, part, j, onProgress); }
  catch (e) { if (!e.cert) throw e; await curl(url, part, j, onProgress, (mb || 100) * 1e6); }
  if (sum) {
    const real = await hashFile(part, sum.algo);
    if (real !== sum.hex) { fs.unlinkSync(part); throw new Error('Pobrany plik jest uszkodzony. Spróbuj ponownie.'); }
  }
  fs.renameSync(part, dest);
}

async function fetchPart(url, part, j, onProgress) {
  let have = fs.existsSync(part) ? fs.statSync(part).size : 0;
  const m = await open(url, have ? { Range: 'bytes=' + have + '-' } : {}, j);
  if (m.statusCode === 200) have = 0;
  else if (m.statusCode === 416) m.resume();
  else if (m.statusCode !== 206) { m.resume(); throw new Error('Pobieranie nie powiodło się (kod ' + m.statusCode + ').'); }
  if (m.statusCode !== 416) {
    const total = have + Number(m.headers['content-length'] || 0);
    let got = have;
    await new Promise((res, rej) => {
      const w = fs.createWriteStream(part, { flags: have ? 'a' : 'w' });
      m.on('data', d => { got += d.length; if (onProgress) onProgress(total ? got / total : 0, got, total); });
      m.on('aborted', () => { w.end(); rej(j.cancelled ? new Cancelled() : new Error('Połączenie przerwane. Kliknij jeszcze raz, a pobieranie ruszy od tego miejsca.')); });
      m.on('error', e => { w.end(); rej(j.cancelled ? new Cancelled() : netError(e)); });
      w.on('error', e => { m.destroy(); rej(e.code === 'ENOSPC' ? new Error('Brak miejsca na dysku.') : e); });
      w.on('finish', res);
      m.pipe(w);
    });
    j.check();
    if (total && got < total) throw new Error('Pobrano niepełny plik. Kliknij jeszcze raz, a pobieranie ruszy od tego miejsca.');
  }
}

function body(m) {
  return new Promise((res, rej) => { const b = []; m.on('data', d => b.push(d)).on('end', () => res(Buffer.concat(b))).on('error', rej).on('aborted', () => rej(new Error('Połączenie przerwane.'))); });
}

/** Rozpakowuje ZIP (bez ścieżek wychodzących poza katalog). */
async function unzip(file, dir) {
  const fd = fs.openSync(file, 'r');
  try {
    const size = fs.fstatSync(fd).size, tl = Math.min(size, 66000), tail = Buffer.alloc(tl);
    fs.readSync(fd, tail, 0, tl, size - tl);
    const e = tail.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6]));
    if (e < 0) throw new Error('Uszkodzone archiwum ZIP.');
    const n = tail.readUInt16LE(e + 10), cdLen = tail.readUInt32LE(e + 12), cdPos = tail.readUInt32LE(e + 16);
    const cd = Buffer.alloc(cdLen); fs.readSync(fd, cd, 0, cdLen, cdPos);
    for (let i = 0, p = 0; i < n; i++) {
      const method = cd.readUInt16LE(p + 10), cs = cd.readUInt32LE(p + 20), nl = cd.readUInt16LE(p + 28);
      const lo = cd.readUInt32LE(p + 42), name = cd.toString('utf8', p + 46, p + 46 + nl);
      p += 46 + nl + cd.readUInt16LE(p + 30) + cd.readUInt16LE(p + 32);
      if (/[\\/]$/.test(name)) continue;
      const out = path.resolve(dir, name);
      if (!out.startsWith(path.resolve(dir) + path.sep)) throw new Error('Niebezpieczna ścieżka w archiwum.');
      const lh = Buffer.alloc(30); fs.readSync(fd, lh, 0, 30, lo);
      const raw = Buffer.alloc(cs); fs.readSync(fd, raw, 0, cs, lo + 30 + lh.readUInt16LE(26) + lh.readUInt16LE(28));
      const data = method === 0 ? raw : await new Promise((r, x) => zlib.inflateRaw(raw, (er, d) => er ? x(er) : r(d)));
      fs.mkdirSync(path.dirname(out), { recursive: true });
      fs.writeFileSync(out, data);
    }
  } finally { fs.closeSync(fd); }
}

/* ---------- Lokalny Whisper ---------- */

function findFile(dir, name) {
  if (!fs.existsSync(dir)) return null;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { const r = findFile(p, name); if (r) return r; }
    else if (e.name.toLowerCase() === name) return p;
  }
  return null;
}
function whisperExe(gpu) {
  if (process.env.LISCUT_WHISPER) return process.env.LISCUT_WHISPER;
  if (WIN) return findFile(path.join(DATA, BUILDS[gpu ? 'cuda' : 'cpu'].dir), 'whisper-cli.exe');
  return ['/opt/homebrew/bin/whisper-cli', '/usr/local/bin/whisper-cli'].find(p => fs.existsSync(p)) || null;
}
const modelPath = m => path.join(DATA, 'models', MODELS[m].file);

/** Co trzeba dociągnąć, zanim zadziała lokalna transkrypcja. */
function localStatus(set) {
  const need = []; let mb = 0;
  if (!whisperExe(set.gpu)) { need.push('program'); if (WIN) mb += BUILDS[set.gpu ? 'cuda' : 'cpu'].mb; }
  if (!fs.existsSync(modelPath(set.model))) { need.push('model'); mb += MODELS[set.model].mb; }
  return { ready: !need.length, need, mb, manual: !WIN && need.includes('program') };
}

async function installWhisper(kind, j, onProgress) {
  const b = BUILDS[kind], zip = path.join(DATA, b.asset);
  let sum = null;
  try { // sumę kontrolną podaje GitHub przy każdym pliku wydania
    const m = await open('https://api.github.com/repos/ggml-org/whisper.cpp/releases/tags/' + WHISPER_TAG, { Accept: 'application/vnd.github+json' }, j);
    const a = JSON.parse((await body(m)).toString('utf8')).assets.find(x => x.name === b.asset);
    if (a && /^sha256:/.test(a.digest || '')) sum = { algo: 'sha256', hex: a.digest.slice(7) };
  } catch (e) { if (e.cancelled) throw e; }
  await download('https://github.com/ggml-org/whisper.cpp/releases/download/' + WHISPER_TAG + '/' + b.asset, zip, sum, j, onProgress, b.mb);
  const dir = path.join(DATA, b.dir), tmp = dir + '.new';
  fs.rmSync(tmp, { recursive: true, force: true });
  await unzip(zip, tmp);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.renameSync(tmp, dir);
  fs.unlinkSync(zip);
  ['whisper-cpu', 'whisper-cuda'].forEach(d => fs.rmSync(path.join(DATA, d), { recursive: true, force: true })); // wersja z LisekCut 1.0
}

/** Nazwa karty NVIDIA albo ''. */
let gpuName = null;
function gpu() {
  if (gpuName !== null) return Promise.resolve(gpuName);
  if (!WIN) return Promise.resolve((gpuName = ''));
  return new Promise(res => {
    execFile('nvidia-smi', ['--query-gpu=name', '--format=csv,noheader'], { windowsHide: true, timeout: 6000 }, (e, out) => {
      gpuName = e ? '' : String(out).split(/\r?\n/)[0].trim();
      if (/RTX\s*(PRO\s*)?50\d\d/i.test(gpuName)) Object.assign(BUILDS.cuda, RTX50);
      res(gpuName);
    });
  });
}

async function installLocal(set, j, report) {
  if (set.gpu) await gpu();
  const st = localStatus(set);
  if (st.manual) throw new Error('Na Macu zainstaluj najpierw Whisper: otwórz Terminal i wpisz  brew install whisper-cpp');
  if (st.need.includes('program')) await installWhisper(set.gpu ? 'cuda' : 'cpu', j, (f, g, t) => report('Pobieram program do transkrypcji', f, g, t));
  if (st.need.includes('model')) {
    const m = MODELS[set.model];
    await download(MODEL_URL + m.file, modelPath(set.model), { algo: 'sha1', hex: m.sha1 }, j, (f, g, t) => report('Pobieram model mowy', f, g, t), m.mb);
  }
}

function runWhisper(exe, args, j, onProgress) {
  return new Promise((res, rej) => {
    // cwd = katalog danych i względne nazwy plików: odporne na polskie znaki w nazwie użytkownika
    const p = spawn(exe, args, { cwd: DATA, windowsHide: true });
    let err = '';
    j.onCancel(() => p.kill());
    p.stdout.resume();
    p.stderr.on('data', d => {
      const s = d.toString(); err = (err + s).slice(-3000);
      const m = /progress\s*=\s*(\d+)%/g; let x, last = null;
      while ((x = m.exec(s))) last = x[1];
      if (last !== null) onProgress(Number(last) / 100);
    });
    p.on('error', e => rej(e));
    p.on('close', code => {
      if (j.cancelled) return rej(new Cancelled());
      if (code === 0) return res();
      const e = new Error(code === 3221225781 ? 'Brakuje bibliotek Microsoft Visual C++. Zainstaluj "Visual C++ Redistributable x64" ze strony Microsoftu i spróbuj ponownie.' : code === 3221225501 ? 'Ten procesor jest za stary dla lokalnej transkrypcji. Wybierz w ustawieniach usługę online.' : 'Whisper zakończył się błędem (kod ' + code + ').'); e.detail = err; rej(e);
    });
  });
}

async function local(pcm, set, j, onProgress) {
  const m = MODELS[set.model], rel = 'tmp/in.wav', out = path.join(TMP, 'out.json');
  fs.writeFileSync(path.join(TMP, 'in.wav'), A.encode(pcm));
  const threads = Math.max(2, Math.min(16, Math.ceil(os.cpus().length / 2)));
  const base = ['-m', 'models/' + m.file, '-f', rel, '-l', 'pl', '-ojf', '-of', 'tmp/out', '-np', '-pp', '-sns', '-bs', '1', '-bo', '1', '-t', String(threads), '--prompt', PROMPT, '--carry-initial-prompt'];
  const dtw = ['-dtw', m.dtw, '-nfa'];
  // Kolejne próby: karta graficzna, procesor, procesor bez dokładnych znaczników czasu.
  const tries = [];
  if (set.gpu && WIN) tries.push([whisperExe(true), base.concat(dtw)]);
  const cpuExe = whisperExe(false) || whisperExe(set.gpu);
  tries.push([cpuExe, base.concat(dtw, WIN && set.gpu ? ['-ng'] : [])]);
  tries.push([cpuExe, base.concat(WIN && set.gpu ? ['-ng'] : [])]);
  let last, notice = null;
  for (let i = 0; i < tries.length; i++) {
    try { fs.unlinkSync(out); } catch (e) { /* nie było */ }
    try {
      await runWhisper(tries[i][0], tries[i][1], j, onProgress);
      if (!fs.existsSync(out)) throw new Error('Whisper nie zapisał wyniku.');
      const json = JSON.parse(fs.readFileSync(out, 'utf8'));
      if (i > 0) notice = set.gpu && WIN && i === 1 ? 'Karta graficzna nie zadziałała, więc policzył to procesor.' : 'Granice słów są mniej dokładne niż zwykle. Sprawdź cięcia odsłuchem.';
      return { words: C.fromWhisperCpp(json), notice };
    } catch (e) { if (e.cancelled) throw e; last = e; }
    finally { try { fs.unlinkSync(out); } catch (e) { /* nie było */ } }
  }
  throw last;
}

/* ---------- Usługi w chmurze ---------- */

function post(url, headers, fields, file, j, onSent) {
  const bd = '----LisCut' + crypto.randomBytes(12).toString('hex');
  const head = Buffer.from(fields.map(([k, v]) => '--' + bd + '\r\nContent-Disposition: form-data; name="' + k + '"\r\n\r\n' + v + '\r\n').join('') +
    '--' + bd + '\r\nContent-Disposition: form-data; name="file"; filename="audio.wav"\r\nContent-Type: audio/wav\r\n\r\n', 'utf8');
  const data = Buffer.concat([head, file, Buffer.from('\r\n--' + bd + '--\r\n')]);
  return new Promise((res, rej) => {
    const r = https.request(target(new URL(url), { method: 'POST', headers: Object.assign({}, UA, headers, { 'Content-Type': 'multipart/form-data; boundary=' + bd, 'Content-Length': data.length }) }), async m => {
      try { res({ status: m.statusCode, headers: m.headers, text: (await body(m)).toString('utf8') }); } catch (e) { rej(j.cancelled ? new Cancelled() : netError(e)); }
    });
    r.on('error', e => rej(j.cancelled ? new Cancelled() : netError(e)));
    j.onCancel(() => r.destroy());
    let p = 0;
    (function next() {
      while (p < data.length) {
        const ok = r.write(data.subarray(p, p += 262144));
        if (onSent) onSent(Math.min(1, p / data.length));
        if (!ok) return r.once('drain', next);
      }
      r.end();
    })();
  });
}

function apiError(name, r) {
  if (r.status === 401 || r.status === 403) return new Error(name + ' odrzuca klucz API. Sprawdź go w ustawieniach.');
  if (r.status === 429) return new Error(name + ': wykorzystany limit. Odczekaj chwilę albo przełącz silnik w ustawieniach.');
  let msg = '';
  try { const d = JSON.parse(r.text); msg = (d.error && d.error.message) || (d.detail && (d.detail.message || (typeof d.detail === 'string' ? d.detail : ''))) || ''; } catch (e) { /* nie JSON */ }
  return new Error(name + ': błąd ' + r.status + (msg ? '. ' + String(msg).slice(0, 200) : '.'));
}

async function eleven(pcm, set, j, onProgress) {
  const r = await post('https://api.elevenlabs.io/v1/speech-to-text', { 'xi-api-key': set.elevenKey },
    [['model_id', 'scribe_v2'], ['language_code', 'pl'], ['timestamps_granularity', 'character'], ['tag_audio_events', 'false']],
    A.encode(pcm), j, f => onProgress(f * 0.4));
  if (r.status !== 200) throw apiError('ElevenLabs', r);
  return { words: C.fromScribe(JSON.parse(r.text)) };
}

async function groq(pcm, set, j, onProgress) {
  const parts = A.chunks(pcm, 600); let words = [];
  for (let i = 0; i < parts.length; i++) {
    j.check();
    const [a, b] = parts[i];
    const r = await post('https://api.groq.com/openai/v1/audio/transcriptions', { Authorization: 'Bearer ' + set.groqKey },
      [['model', 'whisper-large-v3'], ['language', 'pl'], ['response_format', 'verbose_json'], ['timestamp_granularities[]', 'word'], ['temperature', '0'], ['prompt', PROMPT]],
      A.encode(pcm, a, b), j, f => onProgress((i + f * 0.5) / parts.length));
    if (r.status !== 200) throw apiError('Groq', r);
    words = words.concat(C.fromVerbose(JSON.parse(r.text), a / A.RATE));
    onProgress((i + 1) / parts.length);
  }
  return { words };
}

async function transcribe(pcm, set, j, onProgress) {
  const f = { local, eleven, groq }[set.engine];
  const r = await f(pcm, set, j, onProgress || (() => {}));
  const end = pcm.length / A.RATE;
  r.words = C.audible(r.words.filter(w => w.start < end && w.end > w.start), pcm, A.RATE);
  C.refine(r.words, pcm, A.RATE);
  return r;
}

/* ---------- Render napisów do filmu z przezroczystością ---------- */

function ffmpegExe() {
  if (process.env.LISCUT_FFMPEG) return process.env.LISCUT_FFMPEG;
  const f = FFMPEG && path.join(DATA, 'ffmpeg', FFMPEG.exe);
  return f && fs.existsSync(f) ? f : null;
}
async function installFfmpeg(j, onProgress) {
  if (ffmpegExe()) return;
  if (!FFMPEG) throw new Error('Ten system nie jest obsługiwany.');
  const tgz = path.join(DATA, 'ffmpeg.tgz'), dir = path.join(DATA, 'ffmpeg');
  await download('https://registry.npmjs.org/@ffmpeg-installer/' + FFMPEG.pkg + '/-/' + FFMPEG.pkg + '-' + FFMPEG.v + '.tgz', tgz,
    { algo: 'sha512', hex: Buffer.from(FFMPEG.sum, 'base64').toString('hex') }, j, onProgress, FFMPEG.mb);
  const tar = await new Promise((r, x) => zlib.gunzip(fs.readFileSync(tgz), (e, d) => e ? x(e) : r(d)));
  fs.mkdirSync(dir, { recursive: true });
  for (let p = 0; p + 512 <= tar.length;) { // format tar: nagłówek 512 B, potem dane
    const name = tar.toString('latin1', p, p + 100).replace(/\0.*$/, '');
    if (!name) break;
    const size = parseInt(tar.toString('latin1', p + 124, p + 136), 8) || 0;
    if (path.basename(name) === FFMPEG.exe) { const f = path.join(dir, FFMPEG.exe); fs.writeFileSync(f + '.new', tar.subarray(p + 512, p + 512 + size)); if (!WIN) fs.chmodSync(f + '.new', 0o755); fs.renameSync(f + '.new', f); }
    p += 512 + Math.ceil(size / 512) * 512;
  }
  fs.unlinkSync(tgz);
  if (!ffmpegExe()) throw new Error('Nie udało się przygotować programu do renderowania.');
}

/** Otwiera enkoder ProRes 4444. Przyjmuje klatki RGBA pasa obrazu, resztę kadru dopełnia przezroczystością. */
function encoder(o, j) {
  const rate = o.num + '/' + o.den;
  const args = ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', o.W + 'x' + o.bandH, '-r', rate, '-i', '-',
    '-vf', 'pad=' + o.W + ':' + o.H + ':0:' + o.bandY + ':color=black@0,scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int,format=yuva444p10le',
    '-c:v', 'prores_ks', '-profile:v', '4444', '-vendor', 'apl0', '-alpha_bits', '8', '-qscale:v', o.long ? '18' : '11', '-threads', String(Math.max(2, os.cpus().length)),
    '-bsf:v', 'prores_metadata=color_primaries=bt709:color_trc=bt709:colorspace=bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+write_colr', '-r', rate, path.basename(o.out)];
  const p = spawn(ffmpegExe(), args, { cwd: path.dirname(o.out), windowsHide: true });
  let err = '', dead = null;
  p.stderr.on('data', d => { err = (err + d).slice(-600); });
  p.stdin.on('error', () => { /* opisze to kod wyjścia */ });
  const done = new Promise((res, rej) => {
    p.on('error', e => { dead = e; rej(e); });
    p.on('close', c => { dead = dead || (c ? new Error('Renderowanie napisów nie powiodło się. ' + err.trim()) : null); if (j.cancelled) rej(new Cancelled()); else if (c) rej(dead); else res(); });
  });
  done.catch(() => { /* zgłaszane w end() */ });
  j.onCancel(() => p.kill());
  return {
    write: buf => new Promise((res, rej) => {
      if (j.cancelled) return rej(new Cancelled());
      if (dead) return rej(dead);
      const b = Buffer.from(buf.buffer, buf.byteOffset, buf.byteLength);
      if (p.stdin.write(b)) return res();
      const ok = () => { p.removeListener('close', no); res(); }, no = () => { p.stdin.removeListener('drain', ok); rej(dead || new Error('Renderowanie przerwane.')); };
      p.stdin.once('drain', ok); p.once('close', no);
    }),
    end: () => { p.stdin.end(); return done; }
  };
}

/** Folder na gotowe napisy: obok projektu, a gdy się nie da, w Dokumentach. */
function outDir(project) {
  const tries = [];
  if (project && path.isAbsolute(project)) tries.push(path.join(path.dirname(project), 'LisCut napisy'));
  tries.push(path.join(os.homedir(), 'Documents', 'LisCut napisy'), path.join(DATA, 'napisy'));
  for (const d of tries) { try { fs.mkdirSync(d, { recursive: true }); const t = path.join(d, '.test'); fs.writeFileSync(t, ''); fs.unlinkSync(t); return d; } catch (e) { /* następny */ } }
  throw new Error('Nie mogę zapisać pliku z napisami na dysku.');
}
const safeName = n => String(n).replace(/[^\p{L}\p{N} ._-]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 50) || 'sekwencja';
function capFile(project, seq, ext) {
  const d = outDir(project), b = safeName(seq);
  for (let i = 1; ; i++) { const f = path.join(d, b + ' napisy ' + i + '.' + ext); if (!fs.existsSync(f)) return f; }
}

/* ---------- Czcionki zainstalowane w systemie ---------- */

function fontFamilies(file) {
  const fd = fs.openSync(file, 'r');
  try {
    const rd = (p, n) => { const b = Buffer.alloc(n); fs.readSync(fd, b, 0, n, p); return b; };
    const h = rd(0, 12), offs = [];
    if (h.toString('latin1', 0, 4) === 'ttcf') { const n = Math.min(16, h.readUInt32BE(8)), t = rd(12, n * 4); for (let i = 0; i < n; i++) offs.push(t.readUInt32BE(i * 4)); } else offs.push(0);
    return offs.map(o => {
      const n = rd(o + 4, 2).readUInt16BE(0), dir = rd(o + 12, n * 16);
      for (let i = 0; i < n; i++) if (dir.toString('latin1', i * 16, i * 16 + 4) === 'name') {
        const t = rd(dir.readUInt32BE(i * 16 + 8), Math.min(65536, dir.readUInt32BE(i * 16 + 12))), c = t.readUInt16BE(2), so = t.readUInt16BE(4); let best = null;
        for (let k = 0; k < c; k++) {
          const r = 6 + k * 12, pid = t.readUInt16BE(r), lang = t.readUInt16BE(r + 4), id = t.readUInt16BE(r + 6);
          if (pid !== 3 || id !== 1) continue;
          const b = Buffer.from(t.subarray(so + t.readUInt16BE(r + 10), so + t.readUInt16BE(r + 10) + t.readUInt16BE(r + 8))); b.swap16();
          if (!best || lang === 0x409) best = b.toString('utf16le');
        }
        return best;
      }
      return null;
    });
  } finally { fs.closeSync(fd); }
}
let sysFonts = null;
async function systemFonts() {
  if (sysFonts) return sysFonts;
  const dirs = WIN ? [path.join(process.env.SystemRoot || 'C:\\Windows', 'Fonts'), path.join(process.env.LOCALAPPDATA || '', 'Microsoft', 'Windows', 'Fonts')]
    : MAC ? ['/System/Library/Fonts', '/Library/Fonts', path.join(os.homedir(), 'Library', 'Fonts')] : ['/usr/share/fonts/truetype'];
  const set = new Set(); let n = 0;
  const walk = async (d, deep) => {
    for (const f of ls(d)) {
      const p = path.join(d, f);
      if (/\.(ttf|otf|ttc)$/i.test(f)) { try { fontFamilies(p).forEach(x => x && !/^[.@]/.test(x) && set.add(x)); } catch (e) { /* pomiń nietypowy plik */ } if (++n % 40 === 0) await new Promise(r => setTimeout(r, 0)); }
      else if (deep && !/\./.test(f)) await walk(p, false);
    }
  };
  for (const d of dirs) await walk(d, true);
  return (sysFonts = Array.from(set).sort((a, b) => a.localeCompare(b, 'pl')));
}

/* ---------- Preset WAV z instalacji Adobe ---------- */

function isAudioPreset(file) {
  try {
    let b = fs.readFileSync(file);
    if (b[0] === 0x1f && b[1] === 0x8b) b = zlib.gunzipSync(b);
    let s = b.toString('utf8');
    if (b[0] === 0xff && b[1] === 0xfe) s = b.toString('utf16le');
    return /<DoVideo>\s*false/i.test(s) && /<DoAudio>\s*true/i.test(s);
  } catch (e) { return false; }
}
function ls(d) { try { return fs.readdirSync(d); } catch (e) { return []; } }
function findPreset(appPath) {
  const apps = [];
  if (appPath) apps.push(appPath, path.dirname(appPath));
  const bases = MAC ? ['/Applications'] : [path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Adobe')];
  if (appPath) bases.unshift(path.dirname(appPath.replace(/[\\/]+$/, '')));
  bases.forEach(b => ls(b).filter(n => /^Adobe (Premiere|Media Encoder)/.test(n)).sort().reverse().forEach(n => apps.push(path.join(b, n))));
  for (const app of apps) {
    const roots = [app, path.join(app, 'Contents')].concat(ls(app).filter(n => /\.app$/.test(n)).map(n => path.join(app, n, 'Contents')));
    for (const r of roots) {
      const sp = path.join(r, 'MediaIO', 'systempresets');
      for (const d of ls(sp).filter(n => /57415645$/.test(n))) { // 57415645 = "WAVE"
        const files = ls(path.join(sp, d)).filter(n => /\.epr$/i.test(n)).sort((a, b) => (/48/.test(b) - /48/.test(a)) || (/16/.test(b) - /16/.test(a)));
        const hit = files.map(n => path.join(sp, d, n)).find(isAudioPreset);
        if (hit) return hit;
      }
    }
  }
  return null;
}

/* ---------- Ustawienia i zapisane analizy ---------- */

const readJson = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return d; } };
const writeJson = (f, o) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f + '.tmp', JSON.stringify(o)); fs.renameSync(f + '.tmp', f); };
const SET = path.join(DATA, 'settings.json'), SES = path.join(DATA, 'sessions');
const sid = id => path.join(SES, crypto.createHash('md5').update(id).digest('hex'));
const store = {
  settings: () => readJson(SET, {}),
  saveSettings: o => writeJson(SET, o),
  session: id => readJson(sid(id) + '.json', null),
  saveSession: (id, o) => writeJson(sid(id) + '.json', o),
  audio: id => {
    const f = sid(id) + '.pcm';
    if (!fs.existsSync(f)) return null;
    const b = fs.readFileSync(f);
    return new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  },
  saveAudio: (id, pcm) => {
    fs.mkdirSync(SES, { recursive: true });
    fs.writeFileSync(sid(id) + '.pcm', Buffer.from(pcm.buffer, pcm.byteOffset, pcm.byteLength));
    // zostaw dźwięk tylko z 14 ostatnich analiz
    ls(SES).filter(n => /\.pcm$/.test(n)).map(n => path.join(SES, n)).sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs).slice(14).forEach(f => fs.unlinkSync(f));
  }
};

/** Kopiuje czcionkę użytkownika, żeby działała także po przeniesieniu oryginału. */
function keepFont(src, name) {
  if (!src) throw new Error('Nie mogę odczytać ścieżki tego pliku. Zainstaluj czcionkę w systemie, a pojawi się na liście.');
  const d = path.join(DATA, 'czcionki'), f = path.join(d, safeName(name.replace(/\.[^.]+$/, '')) + path.extname(name).toLowerCase());
  fs.mkdirSync(d, { recursive: true }); fs.copyFileSync(src, f); return f;
}

module.exports = { keepFont, gpu, ffmpegReady: () => !!ffmpegExe(), ffmpegMb: FFMPEG ? FFMPEG.mb : 0, installFfmpeg, encoder, capFile, systemFonts, writeText: (f, t) => fs.writeFileSync(f, t), fileUrl: f => require('url').pathToFileURL(f).href, exists: f => fs.existsSync(f), DATA, TMP, MODELS, BUILDS, WIN, MAC, job, localStatus, installLocal, transcribe, findPreset, isAudioPreset, loadWav: A.load, RATE: A.RATE, store, _t: { unzip, download, post } };
