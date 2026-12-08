/* LisCut – biblioteka gotowych stylów napisów. */
(function () {
  'use strict';
  var A = [], cat = '';
  // f wypełnienie, st obrys, s2 drugi obrys, sh cień, gl poświata, ex bryła 3D, bx tło, ac mówione słowo, i wejście, lp ruch, o wyjście
  function S(name, font, weight, o) {
    var r = { id: cat + ':' + name, name: name, cat: cat, font: font, weight: weight }, p;
    o = o || {};
    ['size', 'upper', 'skew', 'spacing', 'lh', 'gloss', 'past', 'dim', 'wipe', 'alt', 'kw', 'tilt', 'tiltAlt', 'ind', 'stag', 'long', 'one'].forEach(function (k) { if (o[k] !== undefined) r[k] = o[k]; });
    if (o.f) r.fill = o.f;
    if (o.st) r.stroke = { c: o.st[0], w: o.st[1] };
    if (o.s2) r.stroke2 = { c: o.s2[0], w: o.s2[1] };
    if (o.sh) r.shadow = { c: o.sh[0], x: o.sh[1], y: o.sh[2], b: o.sh[3] };
    if (o.gl) r.glow = { c: o.gl[0], b: o.gl[1] };
    if (o.ex) r.ext = { c: o.ex[0], d: o.ex[1], a: o.ex[2] == null ? 60 : o.ex[2] };
    if (o.pt) r.pat = { t: o.pt[0], c: o.pt[1] };
    if (o.bx) r.box = Object.assign({ m: o.bx[0], c: o.bx[1], r: o.bx[2], px: o.bx[3], py: o.bx[4] }, o.bx[5]);
    if (o.ac) r.act = Object.assign({ fill: o.ac[0], s: o.ac[1] || 1, a: o.ac[2] || 'none' }, o.ac[3]);
    if (o.i) { p = o.i.split('/'); r.inn = p[0]; r.scope = p[1] || 'phrase'; r.reveal = p[2] === 'r'; }
    if (o.lp) { p = o.lp.split('/'); r.loop = p[0]; r.loopScope = p[1] || 'word'; }
    if (o.o) r.out = o.o;
    A.push(r);
  }
  var K = '#000000', W = '#ffffff', Y = '#ffe500', SH = ['rgba(0,0,0,.55)', 0, 0.06, 0.12];

  cat = 'Popularne';
  S('Żółty strzał', 'Montserrat', 900, { st: [K, 0.085], sh: SH, ac: ['#ffe500', 1.1, 'pop'], i: 'pop' });
  S('Zielony strzał', 'Montserrat', 900, { st: [K, 0.085], sh: SH, ac: ['#2dff6e', 1.1, 'pop'], i: 'pop', kw: '#2dff6e' });
  S('Czerwony alarm', 'Montserrat', 900, { st: [K, 0.085], sh: SH, ac: ['#ff3b30', 1.12, 'punch'], i: 'zoom', kw: '#ff3b30' });
  S('Błękitny strzał', 'Poppins', 900, { st: [K, 0.08], sh: SH, ac: ['#34d3ff', 1.1, 'pop'], i: 'up', kw: '#34d3ff' });
  S('Trzy kolory', 'Montserrat', 900, { alt: [W, '#ffe500', '#2dff6e'], st: [K, 0.09], sh: SH, i: 'pop/word/r', kw: '#ff3b30' });
  S('Wielki Anton', 'Anton', 400, { size: 124, st: [K, 0.05], sh: ['rgba(0,0,0,.8)', 0.03, 0.06, 0.04], ac: [Y, 1.06, 'pop'], i: 'stamp' });
  S('Gruby biały', 'Archivo Black', 400, { size: 88, st: [K, 0.1], i: 'pop/word/r' });
  S('Słowo po słowie', 'Poppins', 900, { size: 108, st: [K, 0.07], sh: SH, i: 'pop/word/r', one: 1 });
  S('Fioletowy klocek', 'Montserrat', 800, { size: 84, bx: ['act', '#7c3cff', 0.16, 0.14, 0.1], sh: SH, i: 'fade', kw: '#c9a8ff' });
  S('Czerwony klocek', 'Poppins', 800, { size: 84, bx: ['act', '#ff2d46', 0.12, 0.14, 0.08], sh: SH, i: 'up' });
  S('Cytrynowy klocek', 'Archivo', 900, { size: 88, st: [K, 0.06], bx: ['act', '#e7ff1f', 0.08, 0.14, 0.08], ac: ['#111111', 1.02, 'pop', { stroke: { c: '#e7ff1f', w: 0.001 } }], i: 'pop' });
  S('Delikatny biały', 'Poppins', 700, { size: 74, upper: false, sh: ['rgba(0,0,0,.65)', 0, 0.03, 0.22], dim: 0.45, ac: [W, 1.04, 'pop'], i: 'fade', long: 1 });
  S('Miękki pop', 'Nunito', 900, { size: 92, upper: false, st: [K, 0.09], sh: SH, ac: ['#ffd23e', 1.12, 'jump'], i: 'elastic/word/r' });
  S('Złoty nagłówek', 'Anton', 400, { size: 122, f: ['#fff6bf', '#ffd000', '#ff9d00'], st: [K, 0.07], sh: ['rgba(0,0,0,.7)', 0, 0.08, 0.06], i: 'stamp' });
  S('Ogień', 'Montserrat', 900, { f: ['#fff27a', '#ff9a1f', '#ff2a00'], st: ['#2a0500', 0.09], gl: ['#ff5a00', 0.2], i: 'pop/word/r' });
  S('Lód', 'Montserrat', 900, { f: [W, '#b6f0ff', '#2aa8ff'], st: ['#04213d', 0.09], gl: ['#2aa8ff', 0.16], i: 'up/word/r' });
  S('Miętowy', 'Outfit', 900, { f: '#b8ffe1', st: ['#003b2c', 0.09], ac: [W, 1.12, 'pop'], i: 'pop' });
  S('Cukierkowy róż', 'Baloo 2', 800, { size: 104, lh: 1, f: W, st: ['#ff3d9a', 0.1], s2: [W, 0.035], ac: ['#fff06b', 1.08, 'jump'], i: 'bounce/word/r' });
  S('Poranny vlog', 'Outfit', 700, { size: 76, upper: false, sh: ['rgba(0,0,0,.5)', 0, 0.04, 0.16], ac: ['#ffb84d', 1, 'none'], i: 'up', long: 1 });
  S('Pomarańczowy lis', 'Rubik', 900, { st: ['#2b1505', 0.09], ac: ['#ff8a2a', 1.12, 'tilt'], sh: SH, i: 'pop', kw: '#ff8a2a' });

  cat = 'Karaoke';
  S('Klasyczne karaoke', 'Montserrat', 800, { size: 80, st: [K, 0.075], wipe: true, past: '#ffe500', i: 'fade' });
  S('Błękitna fala', 'Poppins', 800, { size: 80, f: W, st: ['#06283d', 0.08], wipe: true, past: '#39c6ff', i: 'up' });
  S('Różowa fala', 'Outfit', 800, { size: 84, f: W, st: ['#4a0030', 0.08], wipe: true, past: '#ff5fb7', i: 'up' });
  S('Odkrywanie', 'Archivo', 800, { size: 80, dim: 0.28, past: W, ac: [W, 1, 'none'], sh: SH, i: 'fade', long: 1 });
  S('Zielony ślad', 'League Spartan', 800, { size: 92, st: [K, 0.07], past: '#49ff8f', ac: ['#49ff8f', 1.08, 'pop'], i: 'pop' });
  S('Podkreślenie', 'Montserrat', 800, { size: 80, upper: false, sh: SH, bx: ['under', '#ffcf33', 0.06, 0, 0], i: 'fade', long: 1 });
  S('Gruba kreska', 'Sora', 800, { size: 76, upper: false, sh: SH, bx: ['under', '#ff4d6d', 0.02, 0, 0], i: 'up' });
  S('Zakreślacz', 'Caveat Brush', 400, { size: 108, upper: false, f: W, sh: SH, bx: ['mark', 'rgba(255,221,0,.85)', 0.06, 0.08, 0], i: 'fade' });
  S('Zakreślacz mięta', 'Bricolage Grotesque', 800, { size: 84, upper: false, sh: SH, bx: ['mark', 'rgba(0,214,143,.85)', 0.04, 0.08, 0], i: 'up' });
  S('Skaczące słowa', 'Fredoka', 700, { size: 92, st: [K, 0.08], ac: ['#ffe500', 1.14, 'jump'], i: 'pop' });
  A[A.length - 1].font = 'Grandstander'; A[A.length - 1].weight = 900;
  S('Świetlny ślad', 'Exo 2', 800, { size: 84, f: '#7c8aa5', past: W, ac: [W, 1.06, 'pop', { glow: { c: '#5ad1ff', b: 0.3 } }], sh: SH, i: 'fade' });
  S('Złote karaoke', 'Playfair Display', 800, { size: 84, upper: false, st: ['#2b1b00', 0.06], wipe: true, past: ['#fff3b0', '#e0a100'], i: 'fade' });

  cat = 'Pudełka';
  S('Czarny pasek', 'Poppins', 700, { size: 66, upper: false, bx: ['line', 'rgba(0,0,0,.82)', 0.14, 0.26, 0.13], i: 'pop', long: 1 });
  S('Biały pasek', 'Poppins', 700, { size: 66, upper: false, f: '#111111', bx: ['line', W, 0.14, 0.26, 0.13], ac: ['#ff2d46', 1, 'none'], i: 'pop', kw: '#ff2d46', long: 1 });
  S('Karteczki', 'Outfit', 800, { size: 74, upper: false, f: '#1b1b1b', bx: ['word', W, 0.12, 0.16, 0.09, { alt: ['#fff27a', '#9be7ff', '#ffb3d1', '#b9f6a5'] }], i: 'pop/word/r', tilt: -2, tiltAlt: 1, kw: '#d4003c' });
  S('Klocki', 'Rubik', 900, { size: 76, bx: ['word', '#2563ff', 0.1, 0.15, 0.1, { sh: { c: '#0b2a8a', x: 0, y: 0.09 } }], ac: [W, 1.06, 'pop', { box: '#ff3d5a' }], i: 'bounce/word/r' });
  S('Przyciski', 'Baloo 2', 800, { size: 84, lh: 1, f: '#2b1d00', bx: ['word', '#ffc928', 0.26, 0.2, 0.02, { sh: { c: '#b37a00', x: 0, y: 0.09 } }], i: 'pop/word/r', kw: '#b00030' });
  S('Czerwony baner', 'Archivo Black', 400, { size: 78, bx: ['line', '#e60023', 0, 0.22, 0.12], skew: 8, i: 'lean', o: 'lean' });
  S('Żółta taśma', 'Archivo', 900, { size: 80, f: '#111111', bx: ['line', '#ffd600', 0, 0.22, 0.1], tilt: -3, tiltAlt: 1, i: 'wipe', kw: '#d0021b' });
  S('Fioletowa chmurka', 'Nunito', 900, { size: 72, upper: false, bx: ['block', ['>', '#7b2ff7', '#f107a3'], 0.3, 0.36, 0.16], i: 'pop', o: 'pop' });
  S('Szklana tafla', 'Outfit', 600, { size: 66, upper: false, bx: ['block', 'rgba(20,24,38,.55)', 0.24, 0.36, 0.16, { st: { c: 'rgba(255,255,255,.45)', w: 0.025 } }], ac: ['#8fe3ff', 1, 'none'], i: 'zoom', long: 1 });
  S('Ramka', 'Space Grotesk', 700, { size: 72, bx: ['block', 'none', 0, 0.36, 0.16, { st: { c: W, w: 0.07 } }], sh: SH, i: 'flipy' });
  S('Papierowy skrawek', 'Special Elite', 400, { size: 70, upper: false, f: '#23201a', bx: ['line', '#f3ead3', 0.02, 0.22, 0.12, { sh: { c: 'rgba(0,0,0,.35)', x: 0.04, y: 0.06 } }], tilt: 1.5, tiltAlt: 1, i: 'up' });
  S('Etykiety', 'JetBrains Mono', 700, { size: 64, upper: false, f: '#0c0c0c', bx: ['word', '#c6ff3d', 0.03, 0.14, 0.08], i: 'type/word/r', kw: '#7a00ff' });
  S('Neonowa ramka', 'Saira', 800, { size: 74, f: '#e8fbff', bx: ['block', 'rgba(0,8,20,.7)', 0.16, 0.34, 0.16, { st: { c: '#00e5ff', w: 0.05 } }], gl: ['#00c8ff', 0.16], i: 'neon' });
  S('Wiadomości', 'Barlow Condensed', 700, { size: 82, upper: false, bx: ['line', '#0a3d91', 0, 0.28, 0.08, { sh: { c: '#e2001a', x: -0.09, y: 0 } }], i: 'wipe', long: 1 });
  S('Dymek', 'Grandstander', 800, { size: 74, upper: false, f: '#111111', bx: ['block', W, 0.5, 0.42, 0.2, { st: { c: K, w: 0.07 } }], i: 'elastic', o: 'pop', kw: '#e0004d' });

  cat = '3D';
  S('Żółta bryła', 'Titan One', 400, { size: 100, f: ['#fff27a', '#ffc400'], st: ['#7a3b00', 0.035], ex: ['#b35a00', 0.12, 70], i: 'bounce/word/r' });
  S('Niebieska bryła', 'Titan One', 400, { size: 100, f: ['#d4f3ff', '#4db8ff'], st: ['#052a66', 0.035], ex: ['#0a3fa0', 0.12, 70], i: 'bounce/word/r' });
  S('Czerwona bryła', 'Rammetto One', 400, { size: 88, f: ['#ffb3a7', '#ff3b2f'], st: ['#4d0000', 0.035], ex: ['#8f0d06', 0.13, 60], i: 'pop/word/r' });
  S('Zielona bryła', 'Paytone One', 400, { size: 100, f: ['#e4ffb8', '#57d900'], st: ['#113d00', 0.035], ex: ['#1f7300', 0.12, 80], i: 'jelly/word/r' });
  S('Biały blok', 'Archivo Black', 400, { size: 92, f: W, ex: ['#1a1a1a', 0.14, 45], ac: ['#ffe500', 1.05, 'pop'], i: 'stamp' });
  S('Długi cień', 'League Spartan', 900, { size: 108, f: W, ex: ['rgba(255,61,90,1)', 0.22, 45], i: 'left/word/r' });
  S('Złoto', 'Bowlby One SC', 400, { size: 84, f: ['#fffbe0', '#ffd54a', '#b97700', '#ffe28a'], st: ['#4a2b00', 0.04], ex: ['#6b3f00', 0.1, 75], gloss: 0.25, i: 'stamp/word/r' });
  S('Chrom', 'Dela Gothic One', 400, { size: 84, f: [W, '#b9c8d8', '#5c6f84', '#e8f1fa', '#8ea2b6'], st: ['#101820', 0.04], ex: ['#26323f', 0.09, 75], i: 'zoom' });
  S('Różowe złoto', 'Bowlby One SC', 400, { size: 82, f: ['#fff1ec', '#f7b6a5', '#c46a5c', '#ffd9cd'], st: ['#4a1a16', 0.04], ex: ['#7c3a33', 0.1, 75], i: 'flip/word/r' });
  S('Pączek', 'Modak', 400, { size: 118, upper: false, lh: 1, f: ['#ffd9f0', '#ff86c8'], st: ['#8a3a12', 0.06], ex: ['#b9611f', 0.11, 85], i: 'jelly/word/r' });
  S('Galaretka', 'Sigmar One', 400, { size: 84, f: ['#e6ffd0', '#63e21d'], st: ['#0c4a00', 0.05], gloss: 0.35, i: 'jelly/word/r', lp: 'pulse' });
  S('Klocki izometryczne', 'Rubik Iso', 400, { size: 100, f: W, sh: ['rgba(0,0,0,.7)', 0, 0.05, 0.1], ac: ['#ffe500', 1.04, 'pop'], i: 'drop' });
  A[A.length - 1].inn = 'down';
  S('Plakat filmowy', 'Ultra', 400, { size: 82, f: ['#ffe9a8', '#ff8a00', '#c81d00'], st: ['#2b0600', 0.04], ex: ['#4b0d00', 0.16, 50], i: 'stamp' });
  S('Fioletowa wieża', 'Bungee', 400, { size: 86, f: ['#f2d9ff', '#b04dff'], st: ['#23004a', 0.035], ex: ['#5a12b3', 0.15, 90], i: 'up/word/r' });

  cat = 'Neon';
  S('Różowy neon', 'Tilt Neon', 400, { size: 104, upper: false, f: '#ffe3f4', gl: ['#ff2fa0', 0.34], i: 'neon', lp: 'flicker' });
  S('Błękitny neon', 'Tilt Neon', 400, { size: 104, upper: false, f: '#e0fbff', gl: ['#00c2ff', 0.34], i: 'neon', lp: 'flicker' });
  S('Zielony neon', 'Tilt Neon', 400, { size: 104, upper: false, f: '#eaffe4', gl: ['#29ff4d', 0.32], i: 'neon' });
  S('Bar nocny', 'Monoton', 400, { size: 90, f: '#ffd7a1', gl: ['#ff6a00', 0.3], i: 'neon', lp: 'flicker' });
  S('Fioletowa noc', 'Comfortaa', 700, { size: 84, upper: false, f: '#f3e6ff', gl: ['#9b4dff', 0.34], ac: [W, 1.06, 'pop', { glow: { c: '#ff4df0', b: 0.4 } }], i: 'blur' });
  S('Laser', 'Audiowide', 400, { size: 78, f: W, st: ['#ff003c', 0.03], gl: ['#ff003c', 0.34], i: 'wipe/word/r' });
  S('Kwas', 'Unbounded', 800, { size: 70, f: '#d7ff3a', gl: ['#7dff00', 0.26], st: ['#122400', 0.05], i: 'glitch' });
  S('Elektryczny', 'Russo One', 400, { size: 88, f: ['#ffffff', '#8be9ff'], st: ['#0030ff', 0.05], gl: ['#0066ff', 0.3], i: 'shake/word/r', lp: 'shake' });
  S('Pusty neon', 'Montserrat', 900, { size: 92, f: 'none', st: ['#ff4df0', 0.022], gl: ['#ff00c8', 0.2], ac: [W, 1.04, 'pop'], i: 'neon' });
  S('Zachód w Miami', 'Pacifico', 400, { size: 104, upper: false, lh: 1.3, f: ['#fff3a6', '#ff7ac8'], gl: ['#ff2fa0', 0.26], i: 'wipe' });
  S('Zorza', 'Sora', 800, { size: 84, f: ['>', '#7affc9', '#5cc7ff', '#c27bff'], gl: ['#4dd6c8', 0.24], i: 'blur/word/r', lp: 'float' });

  cat = 'Gaming';
  S('Bohater', 'Russo One', 400, { size: 94, f: ['#ffffff', '#ffd84d'], st: ['#1a1230', 0.08], s2: ['#ff5a1f', 0.03], i: 'stamp/word/r' });
  S('Piksele', 'Pixelify Sans', 700, { size: 98, f: W, ex: ['#3b3b3b', 0.08, 45], ac: ['#ffe500', 1, 'lift'], i: 'type/letter/r' });
  S('Automat do gier', 'Handjet', 800, { size: 128, lh: 0.95, f: '#ffe500', ex: ['#e6004c', 0.08, 45], i: 'type/letter/r' });
  S('Konsola 8-bit', 'Jersey 10', 400, { size: 132, lh: 0.9, f: '#9bff57', st: ['#0c2b00', 0.05], i: 'type/letter/r', lp: 'flicker/phrase' });
  S('Strzelanka', 'Black Ops One', 400, { size: 88, f: '#e9e2c8', st: ['#161a12', 0.07], ac: ['#ff5f1f', 1.1, 'punch'], i: 'shake/word/r' });
  S('Wyścig', 'Racing Sans One', 400, { size: 106, f: [W, '#ffe14d'], st: ['#b3001e', 0.07], skew: 6, i: 'lean/word/r', o: 'lean' });
  S('Pełny gaz', 'Faster One', 400, { size: 100, f: W, st: ['#0f1a4d', 0.04], ac: ['#37e0ff', 1.05, 'pop'], i: 'left/word/r', o: 'lean' });
  S('Kosmiczna flota', 'Michroma', 400, { size: 62, f: '#dff6ff', gl: ['#2f8bff', 0.24], i: 'stretch/word/r' });
  S('Tajna baza', 'Handjet', 700, { size: 118, lh: 0.95, f: '#36ffb0', gl: ['#00b36b', 0.14], i: 'type/letter/r' });
  S('Legendarny łup', 'Protest Strike', 400, { size: 100, f: ['#fff6cf', '#ffb300'], st: ['#3a0b63', 0.07], s2: ['#c45cff', 0.025], gl: ['#a020ff', 0.2], i: 'elastic/word/r' });
  S('Combo', 'Bungee', 400, { size: 84, alt: ['#ffec3d', '#ff5c8a', '#4de1ff', '#8dff57'], st: ['#15102b', 0.08], i: 'shake/word/r', ac: [null, 1.12, 'punch'] });
  S('Klocki budowniczego', 'Jersey 25', 400, { size: 124, lh: 0.9, f: ['#ffffff', '#cfcfcf'], ex: ['#2d2d2d', 0.07, 45], ac: ['#ffff55', 1.06, 'pop'], i: 'pop/word/r' });
  S('Arena', 'Teko', 700, { size: 132, lh: 0.92, f: [W, '#9fd6ff'], st: ['#07183b', 0.05], skew: 8, ac: ['#ffc400', 1.06, 'pop'], i: 'lean' });

  cat = 'Komiks';
  S('Bum!', 'Bangers', 400, { size: 118, spacing: 0.02, f: ['#fff27a', '#ffb300'], st: [K, 0.07], ex: ['#e0002a', 0.1, 50], tilt: -4, tiltAlt: 1, i: 'elastic' });
  S('Kropki', 'Bangers', 400, { size: 118, spacing: 0.02, f: '#ffffff', pt: ['dots', '#ff4d6d'], st: [K, 0.08], i: 'pop/word/r' });
  S('Superbohater', 'Luckiest Guy', 400, { size: 100, f: ['#7fd8ff', '#1672ff'], st: [W, 0.05], s2: ['#0a1a4d', 0.05], i: 'stamp/word/r' });
  S('Zły charakter', 'Luckiest Guy', 400, { size: 100, f: ['#d9a6ff', '#7a1fe0'], st: [K, 0.07], s2: ['#9dff00', 0.025], i: 'shake/word/r' });
  S('Kreskówka', 'Luckiest Guy', 400, { size: 102, f: W, st: [K, 0.09], ac: ['#ff5252', 1.14, 'jump'], i: 'bounce/word/r' });
  S('Manga', 'Dela Gothic One', 400, { size: 86, f: K, st: [W, 0.08], s2: [K, 0.03], i: 'shake' });
  S('Balon', 'Galindo', 400, { size: 92, f: ['#ffe3ef', '#ff77ab'], st: ['#7a003c', 0.06], gloss: 0.3, i: 'elastic/word/r', lp: 'float' });
  S('Karton', 'Ranchers', 400, { size: 114, f: '#ffe9b8', st: ['#3b1d00', 0.08], i: 'swing/word/r' });
  S('Szalony naukowiec', 'Barriecito', 400, { size: 108, f: '#b6ff2e', st: ['#14300a', 0.06], i: 'scatter/letter/r', lp: 'doodle/letter' });
  S('Pasiak', 'Sigmar', 400, { size: 84, f: '#ffffff', pt: ['stripes', '#ffcf1f'], st: ['#8a2b00', 0.07], i: 'pop/word/r' });
  S('Niedzielny poranek', 'Mouse Memoirs', 400, { size: 130, lh: 0.98, f: '#fff8db', st: ['#d4372c', 0.07], s2: ['#4a0d08', 0.025], i: 'bounce/word/r' });

  cat = 'Retro';
  S('Kaseta VHS', 'VT323', 400, { size: 124, lh: 0.92, f: W, sh: ['rgba(0,229,255,.85)', -0.03, 0, 0.01], i: 'glitch', lp: 'glitch/phrase' });
  S('Lata 80.', 'Monoton', 400, { size: 88, f: ['#ffe66b', '#ff5bb0', '#7b3cff'], gl: ['#b01cff', 0.16], i: 'wipe' });
  S('Synthwave', 'Audiowide', 400, { size: 84, f: ['#bff3ff', '#4a7dff', '#1a0a4d', '#ff4fd8', '#ffd1f3'], st: [W, 0.018], gl: ['#ff2fd0', 0.2], i: 'stretch' });
  S('Disco', 'Righteous', 400, { size: 96, f: ['>', '#ff3d7f', '#ffb52e', '#39e6a3', '#3da5ff'], st: ['#1a0630', 0.08], i: 'pop/word/r', lp: 'wave' });
  S('Lata 70.', 'Shrikhand', 400, { size: 92, upper: false, lh: 1.2, f: '#ffe2a8', st: ['#7a2e0e', 0.05], s2: ['#f08a24', 0.05], i: 'up/word/r' });
  S('Letnia plaża', 'Lobster', 400, { size: 104, upper: false, f: ['#fff5c7', '#ff9966'], ex: ['#0f6c7a', 0.09, 50], i: 'swing/word/r' });
  S('Paski zachodu', 'Archivo Black', 400, { size: 92, f: ['#ffe36b', '#ff6a3d', '#d81e6b'], pt: ['lines', 'rgba(40,0,60,.55)'], i: 'rise' });
  S('Stary western', 'Ribeye', 400, { size: 84, f: '#f3d9a0', st: ['#3a1c08', 0.06], sh: ['rgba(0,0,0,.6)', 0.05, 0.06, 0.02], i: 'swing' });
  S('Szyld z miasteczka', 'Bungee Shade', 400, { size: 76, f: '#ffe8b0', sh: ['rgba(60,0,20,.9)', 0, 0, 0.12], i: 'flipy' });
  S('Bungee świetlne', 'Bungee Inline', 400, { size: 86, f: '#ffdf5e', st: ['#5a0020', 0.06], gl: ['#ff3a3a', 0.12], i: 'neon' });
  S('Maszyna do pisania', 'Courier Prime', 700, { size: 70, upper: false, f: '#f7f2e6', sh: ['rgba(0,0,0,.8)', 0, 0.03, 0.1], i: 'type/letter/r', long: 1 });
  S('Kino nieme', 'Yeseva One', 400, { size: 76, upper: false, f: '#f2ecdc', bx: ['block', 'rgba(10,9,8,.85)', 0.02, 0.5, 0.24, { st: { c: '#cfc6ae', w: 0.02 } }], i: 'fade', o: 'fade' });

  cat = 'Filmowe';
  S('Kinowe', 'Cinzel', 700, { size: 62, spacing: 0.06, f: '#f5ecd8', sh: ['rgba(0,0,0,.75)', 0, 0.03, 0.2], i: 'blur', o: 'fade', long: 1 });
  S('Klasyczne filmowe', 'Archivo', 600, { size: 54, upper: false, f: W, st: [K, 0.045], sh: ['rgba(0,0,0,.6)', 0, 0.03, 0.06], i: 'none', long: 1 });
  S('Żółte kinowe', 'Archivo', 600, { size: 54, upper: false, f: '#ffe14a', st: [K, 0.05], i: 'none', kw: W, long: 1 });
  S('Serialowe', 'Montserrat', 600, { size: 52, upper: false, sh: ['rgba(0,0,0,.9)', 0, 0.02, 0.16], i: 'fade', o: 'fade', long: 1 });
  S('Dokument', 'Lora', 600, { size: 56, upper: false, f: '#fbf7ec', sh: ['rgba(0,0,0,.85)', 0, 0.02, 0.18], i: 'fade', o: 'fade', long: 1 });
  S('Zwiastun', 'Bebas Neue', 400, { size: 118, spacing: 0.08, f: [W, '#b9b9b9'], sh: ['rgba(0,0,0,.8)', 0, 0.04, 0.14], i: 'zoom', o: 'zoom' });
  S('Epicki', 'Cinzel', 900, { size: 84, f: ['#fff0bd', '#d49a2a', '#7a4a06'], st: ['#1c0f00', 0.035], gl: ['#ff9a00', 0.12], i: 'stamp', o: 'fade' });
  S('Thriller', 'Oswald', 600, { size: 92, spacing: 0.04, f: '#f2f2f2', sh: ['rgba(140,0,0,.9)', 0.04, 0.04, 0.02], i: 'blur/letter', stag: 0.02, o: 'blur' });
  S('Wywiad', 'Barlow Condensed', 500, { size: 70, upper: false, bx: ['line', 'rgba(0,0,0,.6)', 0.04, 0.22, 0.06], i: 'fade', long: 1 });
  S('Telewizyjne', 'Saira', 700, { size: 56, upper: false, f: W, st: ['#0b1d3a', 0.07], i: 'none', long: 1, kw: '#7fd3ff' });
  S('Kosmiczna saga', 'Unbounded', 700, { size: 60, spacing: 0.06, f: 'none', st: ['#ffe14a', 0.022], ac: ['#ffe14a', 1, 'none'], i: 'zoom' });
  S('Napisy na dole', 'Raleway', 700, { size: 54, upper: false, sh: ['rgba(0,0,0,.8)', 0, 0.02, 0.12], ac: ['#ffd27a', 1, 'none'], i: 'up', long: 1 });

  cat = 'Czyste';
  S('Prosty biały', 'Outfit', 700, { size: 72, upper: false, sh: ['rgba(0,0,0,.45)', 0, 0.03, 0.14], i: 'none', long: 1 });
  S('Prosty czarny', 'Outfit', 700, { size: 72, upper: false, f: '#101010', sh: ['rgba(255,255,255,.75)', 0, 0, 0.16], i: 'none', kw: '#d0003a' });
  S('Cichy', 'League Spartan', 600, { size: 74, upper: false, dim: 0.35, i: 'fade', sh: ['rgba(0,0,0,.4)', 0, 0.02, 0.12], long: 1 });
  S('Nowoczesny', 'Space Grotesk', 700, { size: 74, upper: false, i: 'rise/word/r', sh: ['rgba(0,0,0,.4)', 0, 0.02, 0.12], long: 1 });
  S('Wąski', 'Smooch Sans', 800, { size: 112, lh: 0.95, i: 'up/word/r', sh: ['rgba(0,0,0,.5)', 0, 0.03, 0.12] });
  S('Wysoki', 'Big Shoulders Display', 900, { size: 124, lh: 0.95, ac: ['#ff5c39', 1, 'none'], sh: ['rgba(0,0,0,.5)', 0, 0.03, 0.12], i: 'rise' });
  S('Geometryczny', 'Sora', 700, { size: 66, upper: false, ac: ['#7ee0ff', 1, 'none'], i: 'blur/word/r', sh: ['rgba(0,0,0,.5)', 0, 0.03, 0.14] });
  S('Sam kontur', 'Archivo Black', 400, { size: 92, f: 'none', st: [W, 0.025], ac: [W, 1, 'none'], i: 'fade' });
  S('Szeroki', 'Archivo', 800, { size: 78, spacing: 0.05, sh: ['rgba(0,0,0,.5)', 0, 0.02, 0.1], i: 'stretch' });
  S('Programista', 'JetBrains Mono', 700, { size: 62, upper: false, f: '#d8f3dc', ac: ['#7cff9b', 1, 'none'], sh: ['rgba(0,0,0,.7)', 0, 0.02, 0.1], i: 'type/letter/r' });
  S('Duże litery', 'Bebas Neue', 400, { size: 128, lh: 0.98, sh: ['rgba(0,0,0,.5)', 0, 0.03, 0.1], ac: ['#ffd60a', 1, 'none'], i: 'up' });

  cat = 'Eleganckie';
  S('Magazyn', 'Playfair Display', 800, { size: 84, upper: false, f: '#fffaf0', sh: ['rgba(0,0,0,.5)', 0, 0.03, 0.16], i: 'blur/word/r' });
  S('Okładka', 'DM Serif Display', 400, { size: 92, upper: false, f: '#fffaf0', ac: ['#ffcf9e', 1, 'none'], sh: ['rgba(0,0,0,.5)', 0, 0.03, 0.16], i: 'rise' });
  S('Ślubny', 'Dancing Script', 700, { size: 108, upper: false, f: '#fff6f2', sh: ['rgba(80,30,30,.55)', 0, 0.03, 0.16], i: 'wipe', o: 'fade' });
  S('Złoty podpis', 'Kaushan Script', 400, { size: 100, upper: false, f: ['#fff4c9', '#d9a441'], sh: ['rgba(0,0,0,.6)', 0, 0.03, 0.12], i: 'wipe/word/r' });
  S('Butik', 'Abril Fatface', 400, { size: 90, upper: false, f: '#ffe6e0', sh: ['rgba(60,0,20,.6)', 0, 0.03, 0.14], i: 'up/letter', stag: 0.018 });
  S('Perfumy', 'Cinzel', 600, { size: 66, spacing: 0.12, f: '#fdf3e1', sh: ['rgba(0,0,0,.6)', 0, 0.02, 0.18], i: 'blur/letter', stag: 0.02, o: 'blur' });
  S('Poezja', 'Lora', 500, { size: 70, upper: false, f: '#fffdf6', dim: 0.3, sh: ['rgba(0,0,0,.6)', 0, 0.02, 0.18], i: 'fade', long: 1 });
  S('Art déco', 'Yeseva One', 400, { size: 84, f: ['#fff2c4', '#c99a3b'], st: ['#141414', 0.03], i: 'flip/word/r' });
  S('Ozdobny', 'Sansita Swashed', 800, { size: 92, upper: false, f: '#ffeccf', st: ['#4d1f3a', 0.05], i: 'swing/word/r' });

  cat = 'Odręczne';
  S('Pamiętnik', 'Caveat', 700, { size: 116, upper: false, lh: 0.98, sh: ['rgba(0,0,0,.6)', 0, 0.03, 0.1], i: 'wipe/word/r' });
  S('Flamaster', 'Caveat Brush', 400, { size: 110, upper: false, lh: 1, st: [K, 0.05], ac: ['#ffe500', 1.05, 'tilt'], i: 'pop/word/r', lp: 'doodle' });
  S('Kreda', 'Patrick Hand', 400, { size: 100, upper: false, f: '#f4f7ee', sh: ['rgba(255,255,255,.35)', 0.01, 0.01, 0.06], i: 'wipe', lp: 'doodle/letter' });
  S('Szkicownik', 'Amatic SC', 700, { size: 136, lh: 0.96, sh: ['rgba(0,0,0,.6)', 0, 0.03, 0.08], i: 'up/letter', lp: 'doodle/letter' });
  S('Szkolna ławka', 'Mali', 700, { size: 80, upper: false, f: '#fff9c9', st: ['#22406b', 0.07], i: 'bounce/word/r' });
  S('Notatka', 'Itim', 400, { size: 88, upper: false, f: '#23314d', bx: ['line', '#fff4a3', 0.03, 0.2, 0.08], tilt: -1.5, tiltAlt: 1, i: 'up' });
  S('Pędzel', 'Protest Revolution', 400, { size: 106, f: '#ffffff', sh: ['rgba(230,0,50,.95)', 0.05, 0.05, 0], i: 'lean/word/r' });
  S('Sprej', 'Rubik Spray Paint', 400, { size: 98, f: '#ff4d8d', st: ['rgba(0,0,0,.75)', 0.04], i: 'blur/word/r' });
  S('Azjatycki pędzel', 'Sriracha', 400, { size: 94, upper: false, f: '#fff5e6', st: ['#8f1414', 0.06], i: 'stamp/word/r' });

  cat = 'Zabawne';
  S('Bąbelki', 'Rubik Bubbles', 400, { size: 100, f: ['#e0fbff', '#54c8ff'], st: ['#084a7a', 0.05], i: 'elastic/letter/r', lp: 'wave/letter' });
  S('Guma balonowa', 'Baloo 2', 800, { size: 108, lh: 0.98, f: ['#ffe0f1', '#ff6fb5'], st: [W, 0.05], s2: ['#c21d74', 0.04], i: 'jelly/word/r', lp: 'float' });
  S('Tęcza', 'Titan One', 400, { size: 100, alt: ['#ff5c5c', '#ffb02e', '#ffe94d', '#6be675', '#4db8ff', '#b57bff'], st: [W, 0.05], s2: ['#2a2140', 0.04], i: 'bounce/letter/r' });
  S('Deszcz liter', 'Lemon', 400, { size: 80, upper: false, f: '#fff06b', st: ['#1f5c1a', 0.07], i: 'rain/letter/r' });
  S('Rozsypanka', 'Poetsen One', 400, { size: 100, upper: false, f: W, st: ['#5a2bd6', 0.08], i: 'scatter/letter/r' });
  S('Turlane', 'Paytone One', 400, { size: 94, f: '#ffe14d', st: ['#9c2b00', 0.07], i: 'roll/letter/r' });
  S('Pływające', 'Comfortaa', 700, { size: 88, upper: false, f: ['#f2fffb', '#8af0d8'], st: ['#0a4d52', 0.07], lp: 'wave/letter', i: 'fade' });
  S('Przedszkole', 'Grandstander', 900, { size: 94, upper: false, alt: ['#ff6b6b', '#4ecdc4', '#ffd93d', '#6c8cff'], st: [W, 0.07], s2: ['#333a56', 0.03], i: 'pop/word/r', lp: 'swing' });
  S('Lemoniada', 'Lemonada', 700, { size: 76, upper: false, f: ['#fffad1', '#ffe033'], st: ['#3a7d00', 0.07], i: 'swing/word/r' });
  S('Karuzela', 'Bowlby One SC', 400, { size: 84, f: W, pt: ['half', '#ff4d4d'], st: ['#3d0012', 0.06], i: 'spin/word/r' });
  S('Kocia kawiarnia', 'Nunito', 900, { size: 84, upper: false, f: '#6b3f2a', st: ['#fff3e0', 0.09], s2: ['#e8a87c', 0.025], i: 'elastic/word/r', kw: '#e0476b' });

  cat = 'Horror';
  S('Krew', 'Nosifer', 400, { size: 66, f: ['#ff4d4d', '#8f0000'], st: ['#140000', 0.04], gl: ['#8f0000', 0.12], i: 'blur', lp: 'flicker/phrase' });
  S('Mokra farba', 'Rubik Wet Paint', 400, { size: 98, f: ['#ff5a5a', '#b30000'], st: ['#1a0000', 0.04], i: 'down' });
  S('Spalony', 'Rubik Burned', 400, { size: 92, f: ['#ffe0a0', '#ff6a00'], st: ['#1a0800', 0.04], gl: ['#ff4000', 0.14], i: 'blur/word/r', lp: 'flicker' });
  S('Bestia', 'Rubik Beastly', 400, { size: 94, f: '#b7f06a', st: ['#12210a', 0.05], i: 'shake/word/r', lp: 'shake' });
  S('Gotyk', 'New Rocker', 400, { size: 94, upper: false, f: '#ececec', st: ['#1a1a1a', 0.05], sh: ['rgba(120,0,0,.9)', 0, 0.06, 0.08], i: 'blur' });
  S('Piraci', 'Pirata One', 400, { size: 116, upper: false, f: '#ffe9c2', st: ['#25120a', 0.05], i: 'swing' });
  S('Stara księga', 'Grenze Gotisch', 800, { size: 108, upper: false, f: ['#fff3d1', '#c9a15a'], st: ['#22130a', 0.045], i: 'wipe', o: 'fade' });
  S('Nawiedzony dom', 'Special Elite', 400, { size: 78, upper: false, f: '#d8dfd4', sh: ['rgba(0,0,0,.9)', 0, 0.03, 0.14], i: 'type/letter/r', lp: 'flicker/phrase' });

  cat = 'Technika';
  S('Usterka', 'Archivo Black', 400, { size: 90, i: 'glitch', lp: 'glitch/phrase', st: ['rgba(0,0,0,.8)', 0.04] });
  S('Usterka liter', 'Rubik Mono One', 400, { size: 74, i: 'glitch/letter/r', lp: 'glitch/word', st: ['rgba(0,0,0,.8)', 0.04] });
  S('Haker', 'VT323', 400, { size: 118, lh: 0.92, upper: false, f: '#39ff6a', gl: ['#00b33c', 0.16], i: 'type/letter/r', lp: 'flicker/phrase' });
  S('Hologram', 'Exo 2', 800, { size: 84, f: ['rgba(190,250,255,.95)', 'rgba(60,170,255,.75)'], pt: ['lines', 'rgba(0,30,60,.4)'], gl: ['#3ac6ff', 0.2], i: 'stretch', lp: 'flicker/phrase' });
  S('Interfejs', 'Saira', 700, { size: 66, f: '#dffbff', bx: ['word', 'rgba(0,30,45,.75)', 0.02, 0.14, 0.08, { st: { c: '#31d8ff', w: 0.02 } }], i: 'wipe/word/r' });
  S('Zniszczony druk', 'Rubik Distressed', 400, { size: 98, f: '#f4efe6', sh: ['rgba(0,0,0,.8)', 0.04, 0.04, 0.02], i: 'stamp' });
  S('Gasnące światło', 'Rubik 80s Fade', 400, { size: 98, f: W, gl: ['#ff5ed2', 0.16], i: 'neon' });
  S('Kryształ', 'Rubik Gemstones', 400, { size: 96, f: ['#eafcff', '#7ad7ff'], st: ['#093a66', 0.04], gl: ['#59c8ff', 0.12], i: 'spin/word/r' });
  S('Partyzancki', 'Protest Guerrilla', 400, { size: 100, f: '#ffe34d', st: ['#1a1a1a', 0.07], i: 'shake/word/r' });
  S('Bunt', 'Protest Riot', 400, { size: 104, f: W, sh: ['rgba(255,40,40,1)', 0.05, 0.05, 0], tilt: -3, tiltAlt: 1, i: 'stamp/word/r' });
  S('Przyszłość', 'Unbounded', 900, { size: 66, f: ['>', '#b7ffef', '#8fb4ff'], st: ['#0a1030', 0.06], i: 'blur/letter/r', stag: 0.02 });

  if (typeof window !== 'undefined') window.LCStyles = A;
  if (typeof module !== 'undefined' && module.exports) module.exports = A;
})();
