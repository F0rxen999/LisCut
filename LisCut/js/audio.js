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

/** Zwraca funkcję mieszającą n ramek do mono. Osobna pętla na format, bo to najgorętsze miejsce wczytywania. */
function mixer(f) {
  const ch = f.ch, al = f.align, g = 1 / ch;
  if (f.tag === 3 && f.bits === 32) return (b, m) => { const v = new DataView(b.buffer, b.byteOffset, b.byteLength); for (let i = 0, p = 0; i < m.length; i++, p += al) { let x = 0; for (let c = 0, q = p; c < ch; c++, q += 4) x += v.getFloat32(q, true); m[i] = x * g; } };
  if (f.tag !== 1) throw new Error('Nieobsługiwany format WAV. Wybierz preset PCM.');
  if (f.bits === 16) return (b, m) => { for (let i = 0, p = 0; i < m.length; i++, p += al) { let x = 0; for (let c = 0, q = p; c < ch; c++, q += 2) x += (b[q] | b[q + 1] << 8) << 16 >> 16; m[i] = x * g / 32768; } };
  if (f.bits === 24) return (b, m) => { for (let i = 0, p = 0; i < m.length; i++, p += al) { let x = 0; for (let c = 0, q = p; c < ch; c++, q += 3) x += (b[q] | b[q + 1] << 8 | b[q + 2] << 16) << 8 >> 8; m[i] = x * g / 8388608; } };
  if (f.bits === 32) return (b, m) => { for (let i = 0, p = 0; i < m.length; i++, p += al) { let x = 0; for (let c = 0, q = p; c < ch; c++, q += 4) x += b[q] | b[q + 1] << 8 | b[q + 2] << 16 | b[q + 3] << 24; m[i] = x * g / 2147483648; } };
  throw new Error('Nieobsługiwana głębia bitowa WAV: ' + f.bits);
}

/** Wczytuje WAV i zwraca Int16Array mono 16 kHz (albo rate). Oddaje sterowanie, żeby panel nie zamarzał. */
async function load(file, onProgress, rate) {
  const RATE = rate || 16000;
  const fd = fs.openSync(file, 'r');
  try {
    const f = readHeader(fd), mix = mixer(f);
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
      const mono = new Float32Array(z - a), len = 2 * half, M = mono.length;
      mix(raw, mono);
      for (let i = 0; i < n; i++) {
        const x = (o + i) * ratio;
        let b = Math.floor(x), ph = Math.round((x - b) * PH);
        if (ph === PH) { ph = 0; b++; }
        const t = tab[ph], st = b - half + 1 - a;
        let v = 0;
        if (st >= 0 && st + len <= M) { // środek nagrania: cztery sumy naraz, procesor liczy je równolegle
          let v0 = 0, v1 = 0, v2 = 0, v3 = 0, q = st, j = 0;
          for (; j + 3 < len; j += 4, q += 4) { v0 += mono[q] * t[j]; v1 += mono[q + 1] * t[j + 1]; v2 += mono[q + 2] * t[j + 2]; v3 += mono[q + 3] * t[j + 3]; }
          for (; j < len; j++, q++) v0 += mono[q] * t[j];
          v = v0 + v1 + v2 + v3;
        } else for (let j = st < 0 ? -st : 0, e = st + len > M ? M - st : len; j < e; j++) v += mono[st + j] * t[j];
        v = Math.round(v * 32767);
        out[o + i] = v < -32768 ? -32768 : v > 32767 ? 32767 : v;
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

module.exports = { RATE, readHeader, load, encode, chunks };
