/* LisCut – odczyt WAV z Premiere i zamiana na mono 16 kHz (Node). */
'use strict';
const fs = require('fs');
const { Buffer } = require('buffer');
const RATE = 16000;

function readHeader(fd) {
  const b = Buffer.alloc(12);
  fs.readSync(fd, b, 0, 12, 0);
  const riff = b.toString('latin1', 0, 4);
  if ((riff !== 'RIFF' && riff !== 'RF64') || b.toString('latin1', 8, 12) !== 'WAVE') throw new Error('To nie jest plik WAV.');
  const size = fs.fstatSync(fd).size;
  let pos = 12, fmt = null, big = 0;
  const h = Buffer.alloc(8);
  while (pos + 8 <= size) {
    fs.readSync(fd, h, 0, 8, pos);
    const id = h.toString('latin1', 0, 4);
    let len = h.readUInt32LE(4);
    pos += 8;
    if (id === 'ds64') {
      const d = Buffer.alloc(16); fs.readSync(fd, d, 0, 16, pos);
      big = Number(d.readBigUInt64LE(8));
    } else if (id === 'fmt ') {
      const f = Buffer.alloc(Math.min(len, 40)); fs.readSync(fd, f, 0, f.length, pos);
      let tag = f.readUInt16LE(0);
      if (tag === 0xFFFE && f.length >= 26) tag = f.readUInt16LE(24);
      fmt = { tag, ch: f.readUInt16LE(2), rate: f.readUInt32LE(4), align: f.readUInt16LE(12), bits: f.readUInt16LE(14) };
    } else if (id === 'data') {
      if (len === 0xFFFFFFFF) len = big || size - pos;
      len = Math.min(len, size - pos);
      if (!fmt) throw new Error('Uszkodzony plik WAV (brak nagłówka formatu).');
      return Object.assign(fmt, { pos, len });
    }
    pos += len + (len & 1);
  }
  throw new Error('Plik WAV nie zawiera dźwięku.');
}

function sampler(f) {
  const k = f.bits / 8;
  if (f.tag === 3 && f.bits === 32) return { k, get: (b, o) => b.readFloatLE(o) };
  if (f.tag !== 1) throw new Error('Nieobsługiwany format WAV. Wybierz preset PCM.');
  if (f.bits === 16) return { k, get: (b, o) => b.readInt16LE(o) / 32768 };
  if (f.bits === 24) return { k, get: (b, o) => b.readIntLE(o, 3) / 8388608 };
  if (f.bits === 32) return { k, get: (b, o) => b.readInt32LE(o) / 2147483648 };
  throw new Error('Nieobsługiwana głębia bitowa WAV: ' + f.bits);
}

/** Wczytuje WAV i zwraca Int16Array mono 16 kHz. Oddaje sterowanie, żeby panel nie zamarzał. */
async function load(file, onProgress) {
  const fd = fs.openSync(file, 'r');
  try {
    const f = readHeader(fd), s = sampler(f);
    const frames = Math.floor(f.len / f.align);
    const ratio = f.rate / RATE;
    const outN = Math.floor(frames / ratio);
    const out = new Int16Array(outN);
    // filtr dolnoprzepustowy (okno Hanna)
    const half = ratio > 1 ? Math.ceil(8 * ratio) : 8, fc = Math.min(1, 1 / ratio) * 0.95;
    const PH = 64, tab = [];
    for (let p = 0; p < PH; p++) {
      const t = new Float32Array(2 * half); let sum = 0;
      for (let i = 0; i < 2 * half; i++) {
        const x = i - half + 1 - p / PH;
        const w = Math.abs(x) < half ? 0.5 + 0.5 * Math.cos(Math.PI * x / half) : 0;
        t[i] = (x === 0 ? fc : Math.sin(Math.PI * fc * x) / (Math.PI * x)) * w; sum += t[i];
      }
      for (let i = 0; i < t.length; i++) t[i] /= sum;
      tab.push(t);
    }
    const BLOCK = RATE * 10;
    for (let o = 0; o < outN; o += BLOCK) {
      const n = Math.min(BLOCK, outN - o);
      const a = Math.max(0, Math.floor(o * ratio) - half), z = Math.min(frames, Math.ceil((o + n) * ratio) + half + 1);
      const raw = Buffer.alloc((z - a) * f.align);
      fs.readSync(fd, raw, 0, raw.length, f.pos + a * f.align);
      const mono = new Float32Array(z - a);
      for (let i = 0, p = 0; i < mono.length; i++, p += f.align) {
        let v = 0;
        for (let c = 0; c < f.ch; c++) v += s.get(raw, p + c * s.k);
        mono[i] = v / f.ch;
      }
      for (let i = 0; i < n; i++) {
        const x = (o + i) * ratio;
        let b = Math.floor(x), ph = Math.round((x - b) * PH);
        if (ph === PH) { ph = 0; b++; }
        const t = tab[ph], st = b - half + 1 - a;
        let v = 0;
        for (let j = 0; j < t.length; j++) { const q = st + j; if (q >= 0 && q < mono.length) v += mono[q] * t[j]; }
        out[o + i] = Math.max(-32768, Math.min(32767, Math.round(v * 32767)));
      }
      if (onProgress) onProgress((o + n) / outN);
      await new Promise(r => setTimeout(r, 0));
    }
    return out;
  } finally { fs.closeSync(fd); }
}

/** Buduje plik WAV 16 kHz mono z fragmentu próbek. */
function encode(pcm, from, to) {
  const part = pcm.subarray(from || 0, to == null ? pcm.length : to);
  const b = Buffer.alloc(44 + part.length * 2);
  b.write('RIFF', 0, 'latin1'); b.writeUInt32LE(36 + part.length * 2, 4); b.write('WAVEfmt ', 8, 'latin1');
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(RATE, 24);
  b.writeUInt32LE(RATE * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34);
  b.write('data', 36, 'latin1'); b.writeUInt32LE(part.length * 2, 40);
  Buffer.from(part.buffer, part.byteOffset, part.byteLength).copy(b, 44);
  return b;
}

/** Dzieli nagranie na kawałki nie dłuższe niż max sekund, w najcichszym miejscu. */
function chunks(pcm, max) {
  const out = []; let a = 0;
  while (pcm.length - a > max * RATE) {
    let best = a + max * RATE, low = Infinity;
    for (let p = a + (max - 30) * RATE; p < a + max * RATE; p += RATE / 10) {
      let e = 0;
      for (let i = p; i < p + RATE * 0.3 && i < pcm.length; i += 4) e += Math.abs(pcm[i]);
      if (e < low) { low = e; best = p + RATE * 0.15; }
    }
    best = Math.round(best);
    out.push([a, best]); a = best;
  }
  out.push([a, pcm.length]);
  return out;
}

module.exports = { RATE, load, encode, chunks };
