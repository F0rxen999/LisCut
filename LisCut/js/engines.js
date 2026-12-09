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
// Eksport z osi czasu potrafi mieć gigabajty. Gdy Premiere padło w trakcie, plik zostaje, więc sprzątamy starsze niż doba.
try { fs.readdirSync(TMP).forEach(n => { const f = path.join(TMP, n); try { if (Date.now() - fs.statSync(f).mtimeMs > 864e5) fs.unlinkSync(f); } catch (e) { /* w użyciu */ } }); } catch (e) { /* nic ważnego */ }

const WHISPER_TAG = 'b5454'; // = 1.9.5, ponad 2 razy szybszy od wydania z LisekCut 1.0
const ENGINE = { dir: 'whisper-b5454-cpu', asset: 'whisper-bin-x64.zip', mb: 9 };
// Karta graficzna: oficjalna biblioteka Vulkan z tego samego kodu ggml co whisper b5454. Wystarczy położyć ją obok programu.
// Działa na NVIDIA (także RTX 50), AMD i Intelu. Wersje CUDA z wydania whisper.cpp nie znają RTX 50 i po cichu liczyły na procesorze.
const GPU = { file: 'ggml-vulkan.dll', mb: 33, sum: 'a3287ac487ab5d128aefddc507db31c087f2a41c6e03b01f37fbe0bc45e8717d',
  asset: 'llama-b11425-bin-win-vulkan-x64.zip', url: 'https://github.com/ggml-org/llama.cpp/releases/download/b11425/llama-b11425-bin-win-vulkan-x64.zip' };
// "Cooperative matrix" w Vulkanie psuje znaczniki czasu słów (tekst zostaje dobry), więc jest wyłączone.
const GPU_ENV = { GGML_VK_DISABLE_COOPMAT: '1', GGML_VK_DISABLE_COOPMAT2: '1' };
// Gdyby na jakiejś karcie czasy słów wychodziły źle, próba po kolei wyłącza kolejne skróty sterownika i zapamiętuje, co pomogło.
const MODES = [{}, { GGML_VK_DISABLE_FUSION: '1' }, { GGML_VK_DISABLE_F16: '1', GGML_VK_DISABLE_BFLOAT16: '1' }, { GGML_VK_DISABLE_INTEGER_DOT_PRODUCT: '1', GGML_VK_DISABLE_DOT2: '1' },
  { GGML_VK_DISABLE_FUSION: '1', GGML_VK_DISABLE_F16: '1', GGML_VK_DISABLE_BFLOAT16: '1', GGML_VK_DISABLE_INTEGER_DOT_PRODUCT: '1', GGML_VK_DISABLE_DOT2: '1', GGML_VK_DISABLE_ASYNC: '1' }];
const LOG = path.join(DATA, 'log.txt');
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
const PROMPTS = {
  pl: 'Kurwa, co za chuj. Pojebany jestes? Spierdalaj, pizda, jebany, wkurwiony, dupa, do chuja, kurwa.',
  en: 'Fuck, what the fuck is this? Holy shit, that is bullshit, you asshole. Motherfucker, bitch, fucking hell, damn.',
  de: 'Fuck, so eine Kacke. Verpiss dich, du Arschloch! Hurensohn, Wichser, verfickt, Fotze, Schlampe, leck mich am Arsch.'
};
const speech = set => PROMPTS[set.speech] ? set.speech : 'pl';

class Cancelled extends Error { constructor() { super('Przerwano.'); this.cancelled = true; } }

function job() {
  const j = { cancelled: false, fns: [] };
  j.cancel = () => { j.cancelled = true; j.fns.splice(0).forEach(f => { try { f(); } catch (e) { /* już zamknięte */ } }); };
  j.onCancel = f => { if (j.cancelled) f(); else j.fns.push(f); };
  j.check = () => { if (j.cancelled) throw new Cancelled(); };
  return j;
}

/* ---------- Sieć ---------- */

const UA = { 'User-Agent': 'LisCut' };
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
async function unzip(file, dir, only) {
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
      if (/[\\/]$/.test(name) || (only && path.basename(name).toLowerCase() !== only)) continue;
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
function whisperExe() {
  if (process.env.LISCUT_WHISPER) return process.env.LISCUT_WHISPER;
  if (WIN) return findFile(path.join(DATA, ENGINE.dir), 'whisper-cli.exe');
  return ['/opt/homebrew/bin/whisper-cli', '/usr/local/bin/whisper-cli'].find(p => fs.existsSync(p)) || null;
}
/** Biblioteka karty musi leżeć obok programu, bo tam jej szuka. */
const gpuFile = () => { const e = whisperExe(); return e ? path.join(path.dirname(e), GPU.file) : null; };
const gpuReady = () => { const f = gpuFile(); return !!f && fs.existsSync(f); };
const modelPath = m => path.join(DATA, 'models', MODELS[m].file);

/** Co trzeba dociągnąć, zanim zadziała lokalna transkrypcja. */
function localStatus(set) {
  const need = []; let mb = 0;
  if (!whisperExe()) { need.push('program'); if (WIN) mb += ENGINE.mb; }
  if (WIN && set.gpu && !gpuReady()) { need.push('gpu'); mb += GPU.mb; }
  if (!fs.existsSync(modelPath(set.model))) { need.push('model'); mb += MODELS[set.model].mb; }
  return { ready: !need.length, need, mb, manual: !WIN && need.includes('program') };
}

async function installWhisper(j, onProgress) {
  const b = ENGINE, zip = path.join(DATA, b.asset);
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
}

async function installGpu(j, onProgress) {
  const zip = path.join(DATA, GPU.asset), tmp = path.join(DATA, 'gpu.new'), to = gpuFile();
  await download(GPU.url, zip, { algo: 'sha256', hex: GPU.sum }, j, onProgress, GPU.mb);
  fs.rmSync(tmp, { recursive: true, force: true });
  await unzip(zip, tmp, GPU.file);
  fs.renameSync(findFile(tmp, GPU.file), to);
  fs.rmSync(tmp, { recursive: true, force: true });
  fs.unlinkSync(zip);
}

/** Silniki ze starszych wersji LisCut. Sam CUDA zajmował ponad 1 GB. */
function tidy() {
  ['whisper-cpu', 'whisper-cuda', 'whisper-b5454-cuda'].forEach(d => { try { fs.rmSync(path.join(DATA, d), { recursive: true, force: true }); } catch (e) { /* plik w użyciu: następnym razem */ } });
}

/* Ta sama reguła jest w instalatorze (Setup.cs, Karta). Zmieniasz tu, zmień i tam. */
const plain = n => n.replace(/\((R|TM|C)\)/gi, ' ').replace(/\s+/g, ' ').trim();
/** Osobna karta, która na pewno wygra z procesorem. Układy w procesorze i stare GeForce'y odpadają. */
function strong(c) {
  const n = plain(c.name);
  return (/\bRTX\b|\bGTX (TITAN|9\d\d|1[06]\d\d)|\bTITAN\b|Quadro [PG]V?\d|NVIDIA [AT]\d{3,4}/i.test(n) || /Radeon (RX (?!Vega \d+ Graphics)|Pro W|VII)/i.test(n) || /\bArc (Pro )?[AB]\d{2,3}/i.test(n)) &&
    !(c.ram > 0 && c.ram < 1.9e9);   // model turbo potrzebuje prawie 2 GB; 0 = Windows nie podał
}
function pickCard(list) {
  const ok = list.filter(c => /nvidia|geforce|quadro|radeon|\bamd\b|intel/i.test(c.name) && !/virtual|basic|remote|mirage/i.test(c.name));
  return ok.find(c => strong(c) && /nvidia/i.test(c.name)) || ok.find(strong) || ok[0] || null;
}
/** Karta według Windows: { name, use }. use = czy warto liczyć na niej bez pytania. Brak karty: name ''. */
let found = null;
function gpu() {
  if (found) return Promise.resolve(found);
  if (!WIN) return Promise.resolve((found = { name: '', use: false }));
  const ps = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
  return new Promise(res => {
    const p = execFile(ps, ['-NoProfile', '-NonInteractive', '-Command', "Get-CimInstance Win32_VideoController | ForEach-Object { $_.Name + '|' + $_.AdapterRAM }"], { windowsHide: true, timeout: 12000 }, (e, out) => {
      const c = pickCard(parseWmi(out));
      res(found = { name: c ? c.name : '', use: !!c && strong(c) });
    });
    if (p.stdin) p.stdin.end();
  });
}
const parseWmi = out => String(out || '').split(/\r?\n/).filter(l => l.includes('|')).map(l => { const i = l.lastIndexOf('|'); return { name: l.slice(0, i).trim(), ram: Number(l.slice(i + 1)) || 0 }; });

async function installLocal(set, j, report) {
  const st = localStatus(set);
  if (st.manual) throw new Error('Na Macu zainstaluj najpierw Whisper: otwórz Terminal i wpisz  brew install whisper-cpp');
  if (st.need.includes('program')) await installWhisper(j, (f, g, t) => report('Pobieram program do transkrypcji', f, g, t));
  if (st.need.includes('gpu')) await installGpu(j, (f, g, t) => report('Pobieram obsługę karty graficznej', f, g, t));
  if (st.need.includes('model')) {
    const m = MODELS[set.model];
    await download(MODEL_URL + m.file, modelPath(set.model), { algo: 'sha1', hex: m.sha1 }, j, (f, g, t) => report('Pobieram model mowy', f, g, t), m.mb);
  }
  if (WIN) tidy();
}

function runWhisper(exe, args, j, onProgress, o) {
  o = o || {};
  return new Promise((res, rej) => {
    // cwd = katalog danych i względne nazwy plików: odporne na polskie znaki w nazwie użytkownika
    const p = spawn(exe, args, { cwd: DATA, windowsHide: true, env: Object.assign({}, process.env, GPU_ENV, o.env) });
    let head = '', err = '', line = '', part = 0;
    j.onCancel(() => p.kill());
    p.stdout.resume();
    p.stderr.on('data', d => {
      const s = d.toString(); err = (err + s).slice(-3000);
      if (head.length < 9000) head += s;
      // postęp jest osobny dla każdego pliku, więc pilnujemy, który właśnie leci
      const l = (line + s).split(/\r?\n|\r/); line = l.pop();
      l.forEach(x => {
        const f = /processing '[^']*?(\d+)\.wav'/.exec(x), q = /progress\s*=\s*(\d+)%/.exec(x);
        if (f) { part = Number(f[1]); onProgress(0, part); }
        if (q) onProgress(Number(q[1]) / 100, part);
      });
    });
    p.on('error', e => rej(e));
    p.on('close', code => {
      const log = head.length < 9000 ? head : head + '\n[...]\n' + err;
      if (j.cancelled) return rej(new Cancelled());
      if (code === 0) return res(log);
      const e = new Error(code === 3221225781 ? 'Brakuje bibliotek Microsoft Visual C++. Zainstaluj "Visual C++ Redistributable x64" ze strony Microsoftu i spróbuj ponownie.' : code === 3221225501 ? 'Ten procesor jest za stary dla lokalnej transkrypcji. Wybierz w ustawieniach usługę online.' : 'Whisper zakończył się błędem (kod ' + code + ').'); e.detail = err; e.log = log + '\nkod wyjścia ' + code; rej(e);
    });
  });
}

/** Karty widziane przez program: [{ i, name, own }]. own = własna pamięć, czyli osobna karta, a nie układ w procesorze. */
function parseCards(log) {
  const r = [], re = /ggml_vulkan: (\d+) = (.+?) \([^|]*\| uma: (\d)/g; let m;
  while ((m = re.exec(log))) r.push({ i: Number(m[1]), name: m[2].trim(), own: m[3] === '0' });
  return r;
}
let cards = null;
async function listCards(j) {
  if (cards) return cards;
  // Program wypisuje karty przed wczytaniem modelu, więc zamiast modelu dostaje pusty dźwięk i zaraz kończy.
  fs.writeFileSync(path.join(TMP, 'probe.wav'), A.encode(new Int16Array(1600)));
  let log = '';
  try { log = await runWhisper(whisperExe(), ['-m', 'tmp/probe.wav', '-f', 'tmp/probe.wav'], j, () => {}); }
  catch (e) { if (e.cancelled) throw e; log = e.log || e.message; }
  const l = parseCards(log);
  if (l.length) cards = l; else writeLog('Szukanie karty', log);
  return l;
}
const bestCard = l => l.find(c => c.own) || l[0] || null;

/** Dziennik ostatniego liczenia: same komunikaty programu, bez treści nagrania. */
function writeLog(title, text) {
  try {
    const old = fs.existsSync(LOG) ? fs.readFileSync(LOG, 'utf8').slice(-40000) : '';
    fs.writeFileSync(LOG, old + '\n===== ' + new Date().toISOString() + '  ' + title + '\n' + String(text).replace(/\r?\n|\r/g, '\r\n') + '\r\n');
  } catch (e) { /* dziennik jest tylko pomocą */ }
}

const openLog = () => { if (fs.existsSync(LOG)) execFile(WIN ? 'notepad.exe' : 'open', [LOG], () => {}); };

/** Dlaczego karta nie policzyła, po ludzku. */
function whyNot(log) {
  if (/OutOfDeviceMemory|OutOfHostMemory|failed to allocate/i.test(log)) return 'Na karcie zabrakło wolnej pamięci. Zamknij inne programy używające karty albo wybierz lżejszy model.';
  if (/DeviceLost|device lost/i.test(log)) return 'Sterownik karty przerwał obliczenia. Zaktualizuj go i spróbuj ponownie.';
  if (/using Vulkan/.test(log)) return 'Karta zaczęła liczyć, ale przerwała z błędem. Szczegóły są w dzienniku.';
  return 'Program nie widzi karty. Zaktualizuj sterownik karty graficznej i uruchom ponownie komputer.';
}

/* ---------- Próba karty na prawdziwej mowie ---------- */

// audio/proba.wav: kiedy wypowiadane jest każde słowo (setne sekundy, policzone na procesorze)
const SAMPLE = [['hello', 34], ['this', 102], ['is', 118], ['short', 158], ['test', 202], ['graphics', 276], ['card', 344], ['quick', 452], ['brown', 488], ['fox', 526], ['jumps', 578], ['over', 624], ['lazy', 676], ['dog', 726], ['then', 812], ['sleeps', 866], ['under', 912], ['big', 948], ['old', 988], ['tree', 1038]];
/** Porównuje wynik karty z wzorcem: { words: rozpoznane słowa, off: mediana pomyłki w setnych, bad: ile słów daleko od miejsca }. */
function judge(json) {
  const t = []; (json.transcription || []).forEach(g => (g.tokens || []).forEach(x => { if (!/^\[_|^<\|/.test(x.text)) t.push([x.text.trim().toLowerCase(), x.t_dtw]); }));
  let at = 0; const d = [];
  SAMPLE.forEach(([w, ref]) => { for (let i = at; i < Math.min(t.length, at + 9); i++) if (t[i][0] === w) { d.push(Math.abs(t[i][1] - ref)); at = i + 1; return; } });
  const a = d.slice().sort((x, y) => x - y), bad = d.filter(x => x > 35).length;
  return { words: d.length, off: a.length ? a[a.length >> 1] : 999, bad, text: d.length >= 12, times: d.length >= 12 && a[a.length >> 1] <= 20 && bad <= d.length * 0.15 };
}
const CAL = path.join(DATA, 'karta.json');
/** Sprawdza kartę raz na model. Zwraca { mode, times, text }. times = false: tekst dobry, ale czasy słów trzeba wziąć z innego źródła. */
async function calibrate(card, set, j, force) {
  const key = card.name + '|' + set.model + '|1', all = readJson(CAL, {});
  if (all[key] && !force) return all[key];
  const m = MODELS[set.model], out = path.join(TMP, 'proba.json'), seen = [];
  fs.copyFileSync(path.join(__dirname, '..', 'audio', 'proba.wav'), path.join(TMP, 'proba.wav'));
  let best = null, err = '';
  for (let i = 0; i < MODES.length && !(best && best.times); i++) {
    try {
      try { fs.unlinkSync(out); } catch (e) { /* nie było */ }
      const t0 = Date.now(), log = await runWhisper(whisperExe(), ['-m', 'models/' + m.file, '-f', 'tmp/proba.wav', '-of', 'tmp/proba', '-l', 'en', '-ojf', '-bs', '1', '-bo', '1', '-dtw', m.dtw, '-nfa', '-dev', String(card.i)], j, () => {}, { env: MODES[i] });
      if (/no GPU found/.test(log)) { err = log; break; }
      const r = judge(readJson(out, {}));
      seen.push('tryb ' + i + ': słów ' + r.words + ' z ' + SAMPLE.length + ', mediana pomyłki ' + r.off * 10 + ' ms, daleko ' + r.bad + ', ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s');
      if (r.text && (!best || r.times)) best = { mode: i, times: r.times, text: true };
    } catch (e) { if (e.cancelled) throw e; err = e.log || e.message; seen.push('tryb ' + i + ': ' + e.message); if (/OutOfDeviceMemory/i.test(err)) break; }
  }
  writeLog('Próba karty ' + card.name + ', model ' + set.model, seen.join('\n') + (best ? '' : '\n' + err));
  if (!best) return { mode: 0, times: false, text: false, why: err ? whyNot(err) : 'Karta źle zapisuje mowę, więc lepiej policzy procesor.' };
  all[key] = best; try { writeJson(CAL, all); } catch (e) { /* sprawdzi się następnym razem */ }
  return best;
}

/**
 * Długie nagranie na karcie. Przepisywanie idzie słowo po słowie, więc karta często czeka, i drugi proces może ją dociążyć.
 * Nie zgadujemy: pierwszy kawałek liczy jeden proces, dwa następne dwa naraz, a resztę ten wariant, który był szybszy.
 */
async function pairUp(todo, go, j) {
  const words = ks => ks.reduce((a, k) => a + ((readJson(path.join(TMP, 'out' + k + '.json'), {}).transcription || []).reduce((b, g) => b + (g.tokens || []).length, 0)), 0) + ks.length * 200; // 200: stały koszt słuchania kawałka
  const both = async (a, b) => { const r = await Promise.all([a, b].filter(x => x.length).map(x => go(x).catch(e => e))), er = r.find(x => x instanceof Error); if (j.cancelled) throw new Cancelled(); if (er) throw er; return r[0]; };
  let t = Date.now(); const log = await go([todo[0]]), one = words([todo[0]]) / (Date.now() - t);
  t = Date.now(); await both([todo[1]], [todo[2]]); const two = words([todo[1], todo[2]]) / (Date.now() - t), rest = todo.slice(3);
  writeLog('Jeden czy dwa procesy', 'tokenów na sekundę: jeden ' + (one * 1000).toFixed(0) + ', dwa ' + (two * 1000).toFixed(0) + (two > one * 1.12 ? '. Dalej dwa.' : '. Dalej jeden.'));
  if (two > one * 1.12) await both(rest.filter((k, n) => n % 2 === 0), rest.filter((k, n) => n % 2)); else if (rest.length) await go(rest);
  return log;
}

/** Co liczyć: nagranie w kawałkach do 10 minut, pociętych w ciszy. Awaria nie kasuje tego, co już gotowe. */
const PART = Number(process.env.LISCUT_PART) || 600;
async function local(pcm, set, j, onProgress, onCard) {
  const parts = A.chunks(pcm, PART), files = parts.map((p, i) => path.join(TMP, 'in' + i + '.wav'));
  try {
    files.forEach((f, i) => fs.writeFileSync(f, A.encode(pcm, parts[i][0], parts[i][1])));
    return await localRun(pcm, parts, set, j, onProgress, onCard);
  } finally { files.forEach((f, i) => [f, path.join(TMP, 'out' + i + '.json')].forEach(x => { try { fs.unlinkSync(x); } catch (e) { /* już go nie ma */ } })); } // kopia głosu nie zostaje na dysku
}
async function localRun(pcm, parts, set, j, onProgress, onCard) {
  const m = MODELS[set.model], exe = whisperExe(), done = parts.map(() => null), len = k => parts[k][1] - parts[k][0];
  const threads = Math.max(2, Math.min(16, Math.ceil(os.cpus().length / 2)));
  const base = ['-m', 'models/' + m.file, '-l', speech(set), '-ojf', '-pp', '-sns', '-bs', '1', '-bo', '1', '-t', String(threads), '--prompt', PROMPTS[speech(set)], '--carry-initial-prompt'];
  const dtw = ['-dtw', m.dtw, '-nfa'], want = !!set.gpu && (WIN || !!process.env.LISCUT_VK), ng = WIN || process.env.LISCUT_VK ? ['-ng'] : [];
  let why = '', card = null, cal = null, rough = false, onGpu = 0, t0 = Date.now();
  // Kolejne próby: karta (dwa razy, bo sterownik potrafi się podnieść), procesor, procesor bez dokładnych znaczników czasu.
  const tries = [];
  if (want) {
    card = bestCard(await listCards(j));
    if (card) { if (onCard) onCard(card.name, '', true); cal = await calibrate(card, set, j); }
    if (card && cal.text) tries.push({ gpu: 1 }, { gpu: 1, single: 1 }); else why = cal ? cal.why : whyNot('');
  }
  tries.push({ dtw: 1 }, { rough: 1 });
  let last;
  t0 = Date.now();
  for (const t of tries) {
    const todo = parts.map((p, k) => k).filter(k => !done[k]); if (!todo.length) break;
    const who = t.gpu ? card.name : 'procesor', t1 = Date.now();
    const ready = todo.length < parts.length ? parts.map((p, k) => done[k] ? len(k) : 0).reduce((a, b) => a + b, 0) : 0;
    if (onCard) onCard(t.gpu ? card.name : '', why);
    todo.forEach(k => { try { fs.unlinkSync(path.join(TMP, 'out' + k + '.json')); } catch (e) { /* nie było */ } });
    const part = {}, show = () => { let d = ready; for (const q of todo) d += (part[q] || 0) * len(q); onProgress(Math.min(1, d / pcm.length)); };
    /** Jeden proces liczy podane kawałki po kolei. */
    const go = ks => {
      const io = []; let at = -1; ks.forEach(k => io.push('-f', 'tmp/in' + k + '.wav', '-of', 'tmp/out' + k));
      return runWhisper(exe, base.concat(io, t.rough ? [] : dtw, t.gpu ? ['-dev', String(card.i)] : ng), j, (f, k) => { const n = ks.indexOf(k); if (n > at) { for (let q = 0; q < n; q++) part[ks[q]] = 1; at = n; } part[k] = Math.max(part[k] || 0, f); show(); }, t.gpu ? { env: MODES[cal.mode] } : {})
        .then(log => { ks.forEach(k => { part[k] = 1; }); show(); return log; });
    };
    let log = '', bad = null;
    try { log = t.gpu && !t.single && todo.length >= 5 ? await pairUp(todo, go, j) : await go(todo); }
    catch (e) { if (e.cancelled) throw e; bad = last = e; log = e.log || e.message; }
    let got = 0;
    todo.forEach((k, n) => { // ostatni rozpoczęty plik mógł się urwać, wtedy nie jest poprawnym JSON-em
      const r = readJson(path.join(TMP, 'out' + k + '.json'), null);
      if (r && r.transcription) { done[k] = { json: r, dtw: !t.rough && !(t.gpu && !cal.times) }; got += len(k); }
    });
    if (t.gpu && !/no GPU found/.test(log)) onGpu += got; else if (t.gpu) why = whyNot('');
    if (t.rough && got) rough = true;
    if (!bad && todo.some(k => !done[k])) bad = last = new Error('Whisper nie zapisał wyniku.');
    if (bad && t.gpu) why = whyNot(log);
    writeLog(who + ', model ' + set.model + ', nagranie ' + Math.round(got / A.RATE) + ' z ' + Math.round(todo.reduce((a, k) => a + len(k), 0) / A.RATE) + ' s, liczenie ' + ((Date.now() - t1) / 1000).toFixed(1) + ' s' + (bad ? ', BŁĄD: ' + bad.message : ''), log);
  }
  if (done.some(d => !d)) throw last;
  let words = [], fix = 0, all = 0;
  done.forEach((d, k) => {
    const st = {}, w = C.fromWhisperCpp(d.json, { dtw: d.dtw, stat: st }), at = parts[k][0] / A.RATE; fix += st.fixed || 0; all += st.segments || 0;
    w.forEach(x => { x.start += at; x.end += at; if (x.anchors) x.anchors.forEach(a => { a.start += at; a.end += at; }); });
    words = words.concat(w);
  });
  if (fix) writeLog('Czasy słów', 'Zdań z niepewnymi czasami, policzonych innym sposobem: ' + fix + ' z ' + all);
  const full = onGpu >= pcm.length * 0.99;
  return { words, notice: rough || (onGpu && !cal.times) ? 'Granice słów są mniej dokładne niż zwykle. Sprawdź cięcia odsłuchem.' : null,
    by: want || WIN ? { card: onGpu ? card.name : '', why: want && !full ? why : '', sec: (Date.now() - t0) / 1000, of: pcm.length / A.RATE } : null };
}

/** Próba karty z ustawień: znana próbka mowy przez prawdziwy model. */
async function testGpu(set, j) {
  cards = null;
  const t0 = Date.now(), card = bestCard(await listCards(j));
  if (!card) return { card: '', why: whyNot(''), sec: 0, of: 0 };
  const r = await calibrate(card, set, j, true);
  return { card: r.text ? card.name : '', why: r.text ? '' : r.why || whyNot(''), rough: r.text && !r.times, sec: (Date.now() - t0) / 1000, of: 12 };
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
    [['model_id', 'scribe_v2'], ['language_code', speech(set)], ['timestamps_granularity', 'character'], ['tag_audio_events', 'false']],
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
      [['model', 'whisper-large-v3'], ['language', speech(set)], ['response_format', 'verbose_json'], ['timestamp_granularities[]', 'word'], ['temperature', '0'], ['prompt', PROMPTS[speech(set)]]],
      A.encode(pcm, a, b), j, f => onProgress((i + f * 0.5) / parts.length));
    if (r.status !== 200) throw apiError('Groq', r);
    words = words.concat(C.fromVerbose(JSON.parse(r.text), a / A.RATE));
    onProgress((i + 1) / parts.length);
  }
  return { words };
}

async function transcribe(pcm, set, j, onProgress, onCard) {
  const f = { local, eleven, groq }[set.engine];
  const r = await f(pcm, set, j, onProgress || (() => {}), onCard);
  const end = pcm.length / A.RATE;
  r.words = C.audible(C.ghosts(r.words).filter(w => w.start < end && w.end > w.start), pcm, A.RATE);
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

/**
 * Enkoder ProRes 4444. Przyjmuje klatki RGBA pasa obrazu, resztę kadru dopełnia przezroczystością.
 * Każda klatka ProRes jest samodzielna, więc: różne klatki kodujemy raz, rozdając je kilku procesom,
 * a na końcu składamy z nich jeden zwykły plik MOV, w którym powtórki są po prostu skopiowane.
 */
function encoder(o, j) {
  const rate = o.num + '/' + o.den, cores = Math.max(1, os.cpus().length), P = o.procs || (cores >= 16 ? 4 : cores >= 8 ? 3 : cores >= 4 ? 2 : 1);
  const part = p => o.out.replace(/\.mov$/i, '') + '.czesc' + p + '.mov';
  const args = p => ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', o.W + 'x' + o.bandH, '-r', rate, '-i', '-',
    '-vf', 'pad=' + o.W + ':' + o.H + ':0:' + o.bandY + ':color=black@0,scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int,format=yuva444p10le',
    '-c:v', 'prores_ks', '-profile:v', '4444', '-vendor', 'apl0', '-alpha_bits', '8', '-qscale:v', o.long ? '18' : '11', '-threads', String(Math.max(2, Math.ceil(cores / P))),
    '-bsf:v', 'prores_metadata=color_primaries=bt709:color_trc=bt709:colorspace=bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+write_colr', '-r', rate, path.basename(part(p))];
  const run = [], list = []; // list: która zakodowana klatka stoi na danym miejscu filmu
  let uniq = 0, fail = null;
  const clean = () => { for (let p = 0; p < P; p++) try { fs.unlinkSync(part(p)); } catch (e) { /* nie powstał */ } };
  function start(p) {
    const c = spawn(ffmpegExe(), args(p), { cwd: path.dirname(o.out), windowsHide: true }), r = { c, busy: Promise.resolve(), n: 0 };
    let err = '';
    c.stderr.on('data', d => { err = (err + d).slice(-600); });
    c.stdin.on('error', () => { /* opisze to kod wyjścia */ });
    r.done = new Promise((res, rej) => {
      c.on('error', e => { fail = fail || e; rej(e); });
      c.on('close', x => { if (x && !fail) fail = new Error(/No space left|ENOSPC/i.test(err) ? 'Brak miejsca na dysku.' : 'Renderowanie napisów nie powiodło się. ' + err.trim()); if (j.cancelled) rej(new Cancelled()); else if (x) rej(fail); else res(); });
    });
    r.done.catch(() => { /* zgłaszane w end() */ });
    j.onCancel(() => c.kill());
    return (run[p] = r);
  }
  const stop = () => { if (j.cancelled) throw new Cancelled(); if (fail) throw fail; };
  return {
    /** Nowa klatka. Zwraca jej numer, którym można ją potem powtórzyć. */
    write: async buf => {
      stop();
      const id = uniq++, p = id % P, r = run[p] || start(p); r.n++; list.push(id);
      await r.busy; stop();
      const b = Buffer.from(buf.buffer, buf.byteOffset, buf.byteLength);
      if (!r.c.stdin.write(b)) r.busy = new Promise(res => { const f = () => { r.c.removeListener('close', f); r.c.stdin.removeListener('drain', f); res(); }; r.c.stdin.once('drain', f); r.c.once('close', f); });
      return id;
    },
    repeat: id => { list.push(id); },
    end: async onProgress => {
      try {
        run.forEach(r => r.c.stdin.end());
        for (const r of run) await r.done;
        stop();
        await joinMov(run.map((r, p) => part(p)), list.map(id => [id % P, Math.floor(id / P)]), o.out, j, onProgress);
      } catch (e) { try { fs.unlinkSync(o.out); } catch (e2) { /* nie powstał */ } throw e.code === 'ENOSPC' ? new Error('Brak miejsca na dysku.') : e; }
      finally { await Promise.all(run.map(r => r.done.catch(() => {}))); clean(); }
    },
    /** Po błędzie rysowania lub przerwaniu: zamknij procesy i posprzątaj. */
    drop: async () => { run.forEach(r => { try { r.c.kill(); } catch (e) { /* już nie żyje */ } }); await Promise.all(run.map(r => r.done.catch(() => {}))); clean(); try { fs.unlinkSync(o.out); } catch (e) { /* nie powstał */ } }
  };
}

/* ---------- Składanie pliku MOV ---------- */

function atoms(b, from, to) { const r = []; for (let p = from; p + 8 <= to;) { let n = b.readUInt32BE(p), h = 8; if (n === 1) { n = Number(b.readBigUInt64BE(p + 8)); h = 16; } else if (n === 0) n = to - p; if (n < h) break; r.push({ type: b.toString('latin1', p + 4, p + 8), at: p, body: p + h, end: p + n }); p += n; } return r; }
function inside(b, a, type) { return atoms(b, a.body, a.end).find(x => x.type === type); }
/** Spis klatek z pliku ffmpeg: [początek, długość]. */
async function readMov(file) {
  const fh = await fs.promises.open(file, 'r');
  const size = (await fh.stat()).size, h = Buffer.alloc(16); let pos = 0, moov = null, ftyp = null;
  while (pos + 8 <= size) {
    await fh.read(h, 0, 16, pos); let n = h.readUInt32BE(0); const t = h.toString('latin1', 4, 8); if (n === 1) n = Number(h.readBigUInt64BE(8)); else if (n === 0) n = size - pos; if (n < 8) break;
    if (t === 'moov' || t === 'ftyp') { const b = Buffer.alloc(n); await fh.read(b, 0, n, pos); if (t === 'moov') moov = b; else ftyp = b; }
    pos += n;
  }
  if (!moov) { await fh.close(); throw new Error('Plik z klatkami jest niepełny.'); }
  const top = atoms(moov, 0, moov.length)[0], trak = inside(moov, top, 'trak'), stbl = inside(moov, inside(moov, inside(moov, trak, 'mdia'), 'minf'), 'stbl'), g = t => inside(moov, stbl, t);
  const sz = g('stsz').body, one = moov.readUInt32BE(sz + 4), n = moov.readUInt32BE(sz + 8), co = g('stco') || g('co64'), big = co.type === 'co64', sc = g('stsc').body, runs = moov.readUInt32BE(sc + 4), chunks = moov.readUInt32BE(co.body + 4), s = [];
  for (let c = 0, k = 0, r = 0; c < chunks && k < n; c++) {
    while (r + 1 < runs && moov.readUInt32BE(sc + 8 + (r + 1) * 12) <= c + 1) r++;
    let at = big ? Number(moov.readBigUInt64BE(co.body + 8 + c * 8)) : moov.readUInt32BE(co.body + 8 + c * 4);
    for (let q = moov.readUInt32BE(sc + 12 + r * 12); q && k < n; q--, k++) { const len = one || moov.readUInt32BE(sz + 12 + k * 4); s.push([at, len]); at += len; }
  }
  return { fh, moov, ftyp, s };
}
const box = (type, ...parts) => { const b = Buffer.concat(parts), h = Buffer.alloc(8); h.writeUInt32BE(b.length + 8, 0); h.write(type, 4, 'latin1'); return Buffer.concat([h, b]); };
const u32 = (...v) => { const b = Buffer.alloc(v.length * 4); v.forEach((x, i) => b.writeUInt32BE(x >>> 0, i * 4)); return b; };
/** frames: [[nr pliku, nr klatki w pliku]]. Nagłówki obrazu bierzemy z ffmpeg bez zmian, przeliczamy tylko spis klatek i czasy. */
async function joinMov(files, frames, out, j, onProgress) {
  const src = []; let w = null;
  try {
    for (const f of files) src.push(await readMov(f));
    const m = src[0].moov, n = frames.length, sizes = Buffer.alloc(n * 4), offs = Buffer.alloc(n * 8);
    w = await fs.promises.open(out, 'w');
    const head = Buffer.concat([src[0].ftyp, Buffer.alloc(16)]); // 16 bajtów na nagłówek danych, jak robi to ffmpeg
    await w.write(head, 0, head.length, 0);
    let pos = head.length, pend = [], plen = 0, last = '', data = null, ui = 0;
    const flush = async () => { if (!plen) return; const b = pend.length === 1 ? pend[0] : Buffer.concat(pend, plen); await w.write(b, 0, b.length, pos - plen); pend = []; plen = 0; };
    for (let i = 0; i < n; i++) {
      const [f, k] = frames[i], key = f + ':' + k, s = src[f].s[k]; if (!s) throw new Error('Plik z klatkami jest niepełny.');
      if (key !== last) { data = Buffer.allocUnsafe(s[1]); await src[f].fh.read(data, 0, s[1], s[0]); last = key; }
      sizes.writeUInt32BE(s[1], i * 4); offs.writeBigUInt64BE(BigInt(pos), i * 8); pend.push(data); plen += s[1]; pos += s[1];
      if (plen > 8e6) { await flush(); j.check(); if (onProgress && Date.now() - ui > 150) { ui = Date.now(); onProgress(i / n); } }
    }
    await flush();
    const big = pos > 0xfffffff0, len = pos - head.length, hd = big ? Buffer.concat([u32(1), Buffer.from('mdat', 'latin1'), Buffer.alloc(8)]) : Buffer.concat([u32(8), Buffer.from('wide', 'latin1'), u32(len + 8), Buffer.from('mdat', 'latin1')]);
    if (big) hd.writeBigUInt64BE(BigInt(len + 16), 8);
    await w.write(hd, 0, 16, head.length - 16);
    // czasy
    const top = atoms(m, 0, m.length)[0], trak0 = inside(m, top, 'trak'), mdia0 = inside(m, trak0, 'mdia'), stts = inside(m, inside(m, inside(m, mdia0, 'minf'), 'stbl'), 'stts'), delta = m.readUInt32BE(stts.body + 12);
    const mdhd = inside(m, mdia0, 'mdhd'), mvhd = inside(m, top, 'mvhd'), v1 = a => m[a.body] === 1, mts = m.readUInt32BE(mdhd.body + (v1(mdhd) ? 20 : 12)), vts = m.readUInt32BE(mvhd.body + (v1(mvhd) ? 20 : 12)), dm = n * delta, dv = Math.round(dm * vts / mts);
    const time = (a, off0, off1, d) => { const b = Buffer.from(m.subarray(a.at, a.end)), q = a.body - a.at; if (v1(a)) b.writeBigUInt64BE(BigInt(d), q + off1); else b.writeUInt32BE(d, q + off0); return b; };
    const full = (t, ...p) => box(t, Buffer.alloc(4), ...p);
    const walk = a => Buffer.concat(atoms(m, a.body, a.end).map(x => {
      if (x.type === 'mvhd') return time(x, 16, 24, dv);
      if (x.type === 'tkhd') return time(x, 20, 28, dv);
      if (x.type === 'mdhd') return time(x, 16, 24, dm);
      if (x.type === 'elst') { const b = Buffer.from(m.subarray(x.at, x.end)), q = x.body - x.at; if (v1(x)) b.writeBigUInt64BE(BigInt(dv), q + 8); else b.writeUInt32BE(dv, q + 8); return b; }
      if (x.type === 'stts') return full('stts', u32(1, n, delta));
      if (x.type === 'stsc') return full('stsc', u32(1, 1, 1, 1));
      if (x.type === 'stsz') return full('stsz', u32(0, n), sizes);
      if (x.type === 'stco' || x.type === 'co64') { if (big) return full('co64', u32(n), offs); const c = Buffer.alloc(n * 4); for (let i = 0; i < n; i++) c.writeUInt32BE(Number(offs.readBigUInt64BE(i * 8)), i * 4); return full('stco', u32(n), c); }
      if (/^(trak|edts|mdia|minf|stbl)$/.test(x.type)) return box(x.type, walk(x));
      return m.subarray(x.at, x.end);
    }));
    const moov = box('moov', walk(top)); await w.write(moov, 0, moov.length, pos);
  } finally { for (const s of src) await s.fh.close().catch(() => {}); if (w) await w.close().catch(() => {}); }
}

/** Folder na gotowe napisy: obok projektu, a gdy się nie da, w Dokumentach. */
function outDir(project, name) {
  name = name || 'LisCut napisy';
  const tries = [];
  if (project && path.isAbsolute(project)) tries.push(path.join(path.dirname(project), name));
  tries.push(path.join(os.homedir(), 'Documents', name), path.join(DATA, 'napisy'));
  for (const d of tries) { try { fs.mkdirSync(d, { recursive: true }); const t = path.join(d, '.test'); fs.writeFileSync(t, ''); fs.unlinkSync(t); return d; } catch (e) { /* następny */ } }
  throw new Error(name === 'LisCut napisy' ? 'Nie mogę zapisać pliku z napisami na dysku.' : 'Nie mogę zapisać pliku z dźwiękiem na dysku.');
}
const safeName = n => String(n).replace(/[^\p{L}\p{N} ._-]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 50) || 'sekwencja';
function capFile(project, seq, ext, kind, dir) {
  const d = outDir(project, dir), b = safeName(seq);
  for (let i = 1; ; i++) { const f = path.join(d, b + ' ' + (kind || 'napisy') + ' ' + i + '.' + ext); if (!fs.existsSync(f)) return f; }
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
  /** Dźwięk z zapisanej analizy, wczytywany w tle: dwie godziny to ponad 200 MB. Brak pliku = null. */
  audio: async id => {
    try { const b = await fs.promises.readFile(sid(id) + '.pcm'); return b.byteOffset % 2 ? new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + (b.byteLength & ~1))) : new Int16Array(b.buffer, b.byteOffset, b.byteLength >> 1); }
    catch (e) { return null; }
  },
  /** Zapis w tle, żeby panel nie stanął. Najpierw pod nazwą tymczasową, więc urwany zapis nie udaje całego nagrania. */
  saveAudio: async (id, pcm) => {
    const f = sid(id) + '.pcm', tmp = f + '.tmp';
    try {
      await fs.promises.mkdir(SES, { recursive: true });
      await fs.promises.writeFile(tmp, Buffer.from(pcm.buffer, pcm.byteOffset, pcm.byteLength));
      await fs.promises.rename(tmp, f);
      // zostaje dźwięk z 14 ostatnich analiz, ale razem najwyżej 1,5 GB
      const all = ls(SES).filter(n => /\.pcm$/.test(n)).map(n => { const p = path.join(SES, n), q = fs.statSync(p); return { p, t: q.mtimeMs, s: q.size }; }).sort((a, b) => b.t - a.t);
      let sum = 0; all.forEach((x, n) => { sum += x.s; if (n && x.p !== f && (n >= 14 || sum > 1.5e9)) fs.unlinkSync(x.p); });
    } catch (e) { try { fs.unlinkSync(tmp); } catch (e2) { /* nie powstał */ } } // bez zapisanego dźwięku działa wszystko poza odsłuchem po ponownym otwarciu
  }
};

/** Kopiuje czcionkę użytkownika, żeby działała także po przeniesieniu oryginału. */
function keepFont(src, name) {
  if (!src) throw new Error('Nie mogę odczytać ścieżki tego pliku. Zainstaluj czcionkę w systemie, a pojawi się na liście.');
  const d = path.join(DATA, 'czcionki'), f = path.join(d, safeName(name.replace(/\.[^.]+$/, '')) + path.extname(name).toLowerCase());
  fs.mkdirSync(d, { recursive: true }); fs.copyFileSync(src, f); return f;
}

const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', bmp: 'image/bmp', svg: 'image/svg+xml' };
/** Obraz jako data: URL, żeby płótno pozwoliło go potem zapisać. */
function dataUrl(f) {
  const m = MIME[path.extname(f).slice(1).toLowerCase()];
  if (!m) throw new Error('Ten format nie jest obsługiwany. Użyj PNG, JPG, WEBP, GIF, BMP albo SVG.');
  return 'data:' + m + ';base64,' + fs.readFileSync(f).toString('base64');
}
/** Kopia watermarka w danych LisCut: działa w każdym projekcie, nawet gdy oryginał zniknie. */
function keepImage(src) {
  const b = fs.readFileSync(src), ext = path.extname(src).toLowerCase(), d = path.join(DATA, 'watermark');
  if (!MIME[ext.slice(1)]) dataUrl(src);
  const f = path.join(d, safeName(path.basename(src, path.extname(src))) + '-' + crypto.createHash('md5').update(b).digest('hex').slice(0, 8) + ext);
  fs.mkdirSync(d, { recursive: true }); if (!fs.existsSync(f)) fs.writeFileSync(f, b);
  return f;
}
const writeBase64 = (f, b64) => fs.writeFileSync(f, Buffer.from(b64, 'base64'));

const muzyka = require('./muzyka-silnik.js')({ DATA, WIN, TMP, download, unzip, gpu, Cancelled, writeLog, readJson, writeJson, readHeader: A.readHeader });

module.exports = { muzyka, log: (t, x) => writeLog(t, x || ''), updater: ext => require('./updater.js')({ ext, data: DATA, download, unzip, win: WIN }), dataUrl, keepImage, writeBase64, keepFont, gpu, testGpu, gpuReady, openLog, GPU, ffmpegReady: () => !!ffmpegExe(), ffmpegMb: FFMPEG ? FFMPEG.mb : 0, installFfmpeg, encoder, capFile, systemFonts, writeText: (f, t) => fs.writeFileSync(f, t), readText: f => { if (fs.statSync(f).size > 2e6) throw new Error('Za duży plik.'); return fs.readFileSync(f, 'utf8'); }, fileUrl: f => require('url').pathToFileURL(f).href, exists: f => fs.existsSync(f), DATA, TMP, MODELS, WIN, MAC, job, localStatus, installLocal, transcribe, findPreset, isAudioPreset, loadWav: A.load, RATE: A.RATE, store, _t: { unzip, download, post, pickCard, strong, parseWmi, parseCards, bestCard, judge, whyNot, local } };
