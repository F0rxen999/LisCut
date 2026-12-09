/* LisCut - strona Premiere Pro (ExtendScript, ES3). Tylko znaki ASCII. */
$.liscut = (function () {
    var TPS = 254016000000; // tykniecia na sekunde

    function str(s) {
        s = String(s);
        var o = '"', i, c, h;
        for (i = 0; i < s.length; i++) {
            c = s.charCodeAt(i);
            if (c === 34 || c === 92) o += '\\' + s.charAt(i);
            else if (c < 32 || c > 126) { h = c.toString(16); while (h.length < 4) h = '0' + h; o += '\\u' + h; }
            else o += s.charAt(i);
        }
        return o + '"';
    }
    function json(v) {
        var i, a = [];
        if (v === null || v === undefined) return 'null';
        if (typeof v === 'number') return isFinite(v) ? String(v) : 'null';
        if (typeof v === 'boolean') return v ? 'true' : 'false';
        if (typeof v === 'string') return str(v);
        if (v instanceof Array) { for (i = 0; i < v.length; i++) a.push(json(v[i])); return '[' + a.join(',') + ']'; }
        for (i in v) if (v.hasOwnProperty(i) && typeof v[i] !== 'function') a.push(str(i) + ':' + json(v[i]));
        return '{' + a.join(',') + '}';
    }
    function run(fn) {
        return function (arg) {
            try { return json({ ok: true, data: fn(arg) }); }
            catch (e) { return json({ ok: false, code: e.lis || '', error: e.lis ? e.message : String(e) + (e.line ? ' (linia ' + e.line + ')' : '') }); }
        };
    }
    function fail(code, msg) { var e = new Error(msg || code); e.lis = code; throw e; }

    // ExtendScript od 1e15 przechodzi na zapis wykladniczy, ktorego Time.ticks nie rozumie
    function digits(n) {
        n = Math.round(n);
        if (n <= 0) return '0';
        var hi = Math.floor(n / 1e9), lo = n - hi * 1e9, s = String(lo);
        if (!hi) return s;
        while (s.length < 9) s = '0' + s;
        return String(hi) + s;
    }
    function T(ticks) { var t = new Time(); t.ticks = digits(ticks); return t; }
    function tk(t) { return Number(t.ticks); }
    function seqOrFail() {
        if (!app.project || !app.project.activeSequence) fail('NOSEQ');
        return app.project.activeSequence;
    }
    function clean(level) { return typeof level === 'number' ? level : Number(level); }

    function contentEnd(seq) {
        var m = 0, g, i, tr, groups = [seq.videoTracks, seq.audioTracks], n;
        for (g = 0; g < 2; g++) for (i = 0; i < groups[g].numTracks; i++) {
            tr = groups[g][i]; n = tr.clips.numItems;
            if (n) m = Math.max(m, tk(tr.clips[n - 1].end));
        }
        return m / TPS;
    }
    function inOut(seq) {
        var end = contentEnd(seq), zero = Number(seq.zeroPoint) / TPS || 0;
        var a = Number(seq.getInPointAsTime().seconds), b = Number(seq.getOutPointAsTime().seconds);
        var hasIn = a >= 0, hasOut = b > 0;
        // gdy sekwencja startuje np. od 01:00:00:00, niektore wersje doliczaja ten czas
        if (zero > 0 && ((hasIn && a > end) || (hasOut && b > end + 1 && b - zero > 0))) { if (hasIn) a -= zero; if (hasOut) b -= zero; }
        if (!hasIn) a = 0;
        if (!hasOut || b > end) b = end;
        return { set: (hasIn && a > 0) || (hasOut && b < end - 0.001), start: a, end: b, full: end };
    }
    function isSel(c) { try { return !!c.isSelected(); } catch (e) { return false; } }
    function muted(tr) { try { return !!tr.isMuted(); } catch (e) { return false; } }

    /* Gdy nic nie jest zaznaczone, nie ma po co pytac kazdego klipu z osobna (przy setkach klipow to widac) */
    function nothingSelected(seq) { try { var s = seq.getSelection(); return s instanceof Array && s.length === 0; } catch (e) { return false; } }
    function info() {
        var seq = seqOrFail(), io = inOut(seq), tracks = [], i, j, tr, c, sel = [], n, mus, skip = nothingSelected(seq);
        for (i = 0; i < seq.audioTracks.numTracks; i++) {
            tr = seq.audioTracks[i]; n = 0; mus = tr.clips.numItems > 0;
            for (j = 0; j < tr.clips.numItems && (mus || !skip); j++) {
                c = tr.clips[j];
                if (mus && !/\.mp3$/i.test(String(c.name))) mus = false;
                if (!skip && isSel(c)) { n++; sel.push({ track: i, start: tk(c.start) / TPS, end: tk(c.end) / TPS }); }
            }
            tracks.push({ index: i, name: String(tr.name || ('A' + (i + 1))), clips: tr.clips.numItems, selected: n, muted: muted(tr), music: mus || /muz|music|sfx|efekt|beat|podk/i.test(String(tr.name)) });
        }
        return {
            id: String(seq.sequenceID), name: String(seq.name), project: String(app.project.path || app.project.name),
            frame: Number(seq.timebase) / TPS, timebase: String(seq.timebase), width: Number(seq.frameSizeHorizontal), height: Number(seq.frameSizeVertical), io: io, tracks: tracks, selection: sel, app: String(app.path), version: String(app.version)
        };
    }

    /* Rysunek osi czasu dla panelu: gdzie na ktorej sciezce leza klipy. a.skip = wlasny watermark */
    function lanes(a) {
        var seq = seqOrFail(), tiny = contentEnd(seq) / 700, own = {}, i;
        for (i = 0; a && a.skip && i < a.skip.length; i++) own[a.skip[i]] = 1;
        function side(group, letter) {
            var out = [], i, j, tr, c, l, s, e, p;
            for (i = 0; i < group.numTracks; i++) {
                tr = group[i]; l = [];
                for (j = 0; j < tr.clips.numItems; j++) {
                    c = tr.clips[j];
                    if (a && a.skip && a.skip.length && own[String(c.nodeId)]) continue;
                    s = tk(c.start) / TPS; e = tk(c.end) / TPS; p = l.length ? l[l.length - 1] : null;
                    if (p && s - p[1] < tiny && e - p[0] < tiny * 3) p[1] = e; // drobnicy i tak nie widac
                    else l.push([s, e]);
                }
                out.push({ index: i, name: String(tr.name || (letter + (i + 1))), muted: muted(tr), locked: locked(tr), clips: l });
            }
            return out;
        }
        return { audio: side(seq.audioTracks, 'A'), video: side(seq.videoTracks, 'V') };
    }

    function has(list, x) { for (var i = 0; i < list.length; i++) if (list[i] === x) return true; return false; }

    /* Odcisk ukladu klipow: pozwala zauwazyc, ze montaz zmienil sie od analizy */
    function layout(a) {
        var seq = seqOrFail(), h = 5381, i, j, k, c, s, tr;
        for (i = 0; i < seq.audioTracks.numTracks; i++) {
            if (!has(a.tracks, i)) continue;
            tr = seq.audioTracks[i];
            for (j = 0; j < tr.clips.numItems; j++) {
                c = tr.clips[j];
                if (tk(c.end) / TPS <= a.start || tk(c.start) / TPS >= a.end) continue;
                s = i + '|' + c.start.ticks + '|' + c.end.ticks + '|' + c.inPoint.ticks + ';';
                for (k = 0; k < s.length; k++) h = (h * 33 + s.charCodeAt(k)) % 4294967296;
            }
        }
        return String(h);
    }

    /* Eksport dzwieku. a: {out, preset, start, end, whole, tracks} */
    function exportAudio(a) {
        var seq = seqOrFail(), i, tr, changed = [], res, oldIn, oldOut, f = new File(a.out);
        if (f.exists) f.remove();
        if (!a.whole) { oldIn = seq.getInPointAsTime().seconds; oldOut = seq.getOutPointAsTime().seconds; }
        try {
            for (i = 0; i < seq.audioTracks.numTracks; i++) {
                tr = seq.audioTracks[i];
                if (!has(a.tracks, i) && !muted(tr)) { tr.setMute(1); changed.push([i, 0]); }
                else if (has(a.tracks, i) && muted(tr)) { tr.setMute(0); changed.push([i, 1]); }
            }
            if (!a.whole && a.setRange) { seq.setInPoint(a.start); seq.setOutPoint(a.end); }
            res = seq.exportAsMediaDirect(a.out, a.preset, a.whole ? 0 : 1);
        } finally {
            for (i = 0; i < changed.length; i++) seq.audioTracks[changed[i][0]].setMute(changed[i][1]);
            if (!a.whole && a.setRange) { seq.setInPoint(oldIn); seq.setOutPoint(oldOut); }
        }
        f = new File(a.out);
        if (!f.exists || f.length < 100) fail('EXPORT', String(res));
        return { result: String(res) };
    }

    function levelOf(clip) {
        var i, c, m, best = null;
        for (i = 0; i < clip.components.numItems; i++) {
            c = clip.components[i]; m = String(c.matchName);
            if (m.indexOf('Internal Volume') === 0 || m === 'audioVolume' || c.displayName === 'Volume') { best = c; break; }
        }
        if (!best && clip.components.numItems) best = clip.components[0];
        if (!best) return null;
        for (i = 0; i < best.properties.numItems; i++) if (best.properties[i].displayName === 'Level') return best.properties[i];
        return best.properties.numItems > 1 ? best.properties[1] : null; // inne jezyki: [0] = Bypass, [1] = Level
    }
    function keysOf(p) {
        var k = p.getKeys(), o = [], i;
        if (!k || !k.length) return o;
        for (i = 0; i < k.length; i++) o.push(tk(k[i]));
        return o;
    }
    function normalSpeed(clip) {
        var s = 1, r = false;
        try { s = Number(clip.getSpeed()); r = !!clip.isSpeedReversed(); } catch (e) { return true; }
        return !r && (Math.abs(s - 1) < 0.0001 || Math.abs(s - 100) < 0.0001);
    }
    function setKey(p, ticks, v, ui) {
        var t = T(ticks);
        p.addKey(t);
        p.setValueAtKey(t, v, ui ? 1 : 0);
        try { p.setInterpolationTypeAtKey(t, 0, 0); } catch (e) { }
    }
    function near(a, b) { return Math.abs(a - b) <= 0.0005 + Math.abs(b) * 0.02; }

    /* Jeden fragment ciszy. Czas kluczy = czas materialu (inPoint + przesuniecie w klipie). */
    function writeRegion(p, plan, st, ks) {
        var v1 = clean(p.getValueAtTime(T(plan.pre === null ? plan.a : plan.pre)));
        var v2 = clean(p.getValueAtTime(T(plan.post === null ? plan.b : plan.post)));
        if (st.isStatic) { v1 = st.level; v2 = st.level; }
        var lo = plan.pre === null ? plan.a : plan.pre, hi = plan.post === null ? plan.b : plan.post, i, t;
        // w klipie bez animacji jedyny obcy klucz to ten, ktory Premiere dodaje samo przy jej wlaczeniu
        if (st.isStatic) { for (i = 0; i < ks.length; i++) if (ks[i] > lo && ks[i] < hi) p.removeKey(T(ks[i])); }
        else for (i = 0; i < ks.length; i++) if (ks[i] >= lo && ks[i] <= hi && !has(st.mine, ks[i])) {
            t = T(ks[i]); st.removed.push({ t: digits(ks[i]), v: clean(p.getValueAtKey(t)) }); p.removeKey(t);
        }
        if (plan.pre !== null) setKey(p, plan.pre, v1);
        if (plan.post !== null) setKey(p, plan.post, v2);
        setKey(p, plan.a, 0); setKey(p, plan.b, 0);
        var ok = clean(p.getValueAtTime(T((plan.a + plan.b) / 2))) < 0.0005;
        if (plan.pre !== null) ok = ok && near(clean(p.getValueAtTime(T(plan.pre))), v1);
        if (plan.post !== null) ok = ok && near(clean(p.getValueAtTime(T(plan.post))), v2);
        return ok;
    }
    function dropNew(p, before) {
        var ks = keysOf(p), i, left = [];
        for (i = 0; i < ks.length; i++) if (!before['k' + ks[i]]) p.removeKey(T(ks[i])); else left.push(ks[i]);
        return left;
    }
    /* Slownik zamiast przeszukiwania listy: przy setkach wyciszen roznica jest ogromna */
    function setOf(list) { var o = {}, i; for (i = 0; i < list.length; i++) o['k' + list[i]] = 1; return o; }

    /* a: {ranges:[{start,end}], fade, tracks, only:[{track,start,end}]|null, flat} */
    function apply(a) {
        var seq = seqOrFail(), fr = Number(seq.timebase), fade = a.fade * TPS, i, j, r, tr, c, p, out = { clips: [], done: 0, speed: [], locked: [], failed: [], snapped: 0 };
        var cs, ce, off, st, stateBefore, plan, s, e, hit, covered = {}, o, inSel, mid, changed, lk, f2, nRem, back, ks, mineSet;
        for (i = 0; i < seq.audioTracks.numTracks; i++) {
            if (!has(a.tracks, i)) continue;
            tr = seq.audioTracks[i]; lk = false;
            try { lk = !!tr.isLocked(); } catch (e0) { }
            for (j = 0; j < tr.clips.numItems; j++) {
                c = tr.clips[j]; cs = tk(c.start); ce = tk(c.end); st = null; p = null;
                if (a.only) {
                    inSel = false;
                    for (o = 0; o < a.only.length; o++) if (a.only[o].track === i && Math.abs(a.only[o].start - cs / TPS) < 0.001) inSel = true;
                    if (!inSel) continue;
                }
                for (r = 0; r < a.ranges.length; r++) {
                    if (a.ranges[r].start * TPS >= ce) break; // miejsca sa po kolei
                    s = Math.max(cs, a.ranges[r].start * TPS); e = Math.min(ce, a.ranges[r].end * TPS);
                    if (e - s < TPS * 0.004) continue;
                    if (!st) {
                        if (lk) { out.locked.push(String(tr.name)); break; }
                        p = levelOf(c);
                        // caly klip do wyciszenia i bez animacji glosnosci: wystarczy jedna wartosc, predkosc klipu nie ma znaczenia
                        if (a.flat && p && s <= cs + 1000 && e >= ce - 1000 && !p.isTimeVarying()) {
                            st = { node: String(c.nodeId), track: i, name: String(c.name), isStatic: true, level: clean(p.getValue()), mine: [], removed: [], flat: true };
                            p.setValue(0, 1); if (clean(p.getValue()) < 0.0005) { out.clips.push(st); covered[r] = 1; } else { p.setValue(st.level, 1); out.failed.push(String(c.name)); }
                            st = null; break;
                        }
                        if (!normalSpeed(c)) { out.speed.push(String(c.name)); break; }
                        if (!p) { out.failed.push(String(c.name)); break; }
                        st = { node: String(c.nodeId), track: i, name: String(c.name), isStatic: !p.isTimeVarying(), level: 0, mine: [], removed: [] };
                        off = tk(c.inPoint) - cs;
                        if (st.isStatic) { st.level = clean(p.getValue()); p.setTimeVarying(true); }
                        ks = keysOf(p); mineSet = {};
                    }
                    plan = { a: Math.round(s + off), b: Math.round(e + off) };
                    plan.pre = s - fade > cs && plan.a - fade >= 0 ? Math.round(plan.a - fade) : null;
                    plan.post = e + fade < ce ? Math.round(plan.b + fade) : null;
                    stateBefore = st.isStatic ? setOf(st.mine) : setOf(ks);
                    hit = false; nRem = st.removed.length;
                    try { hit = writeRegion(p, plan, st, ks); } catch (e1) { hit = false; }
                    if (!hit) {
                        // klucze zaokraglone do klatek: sciszanie trwa jedna klatke, jej srodek ma wypasc jak najblizej wlasciwego miejsca
                        // gdy tam sie nie da (brzeg klipu, sasiednie ciecie), cisza obejmuje cale klatki
                        for (o = 0; o < 2 && !hit; o++) {
                            ks = dropNew(p, stateBefore);
                            while (st.removed.length > nRem) { back = st.removed.pop(); setKey(p, Number(back.t), back.v); ks = keysOf(p); }
                            if (o) f2 = { a: Math.max(cs, Math.floor(s / fr) * fr), b: Math.min(ce, Math.ceil(e / fr) * fr) };
                            else {
                                f2 = { a: s <= cs ? cs : (Math.round(s / fr - 0.5) + 1) * fr, b: e >= ce ? ce : Math.round(e / fr - 0.5) * fr };
                                if (f2.b <= f2.a) f2.b = f2.a + fr;
                                if (f2.b > ce) continue;
                            }
                            plan = { a: f2.a + off, b: f2.b + off, pre: f2.a - fr >= cs ? f2.a - fr + off : null, post: f2.b + fr <= ce ? f2.b + fr + off : null };
                            try { hit = writeRegion(p, plan, st, ks); } catch (e2) { hit = false; }
                        }
                        if (hit) out.snapped++;
                        else {
                            dropNew(p, stateBefore);
                            while (st.removed.length > nRem) { back = st.removed.pop(); setKey(p, Number(back.t), back.v); }
                        }
                    }
                    mid = ks = keysOf(p);
                    for (o = 0; o < mid.length; o++) if (!stateBefore['k' + mid[o]] && !mineSet['k' + mid[o]]) { st.mine.push(mid[o]); mineSet['k' + mid[o]] = 1; }
                    if (hit) covered[r] = 1; else out.failed.push(String(c.name));
                }
                if (st) {
                    if (st.isStatic && !st.mine.length) { p.setTimeVarying(false); p.setValue(st.level, 1); }
                    if (st.mine.length) {
                        changed = T(st.mine[0]); p.setValueAtKey(changed, clean(p.getValueAtKey(changed)), 1); // odswiez widok
                        for (o = 0; o < st.mine.length; o++) st.mine[o] = digits(st.mine[o]);
                        out.clips.push(st);
                    }
                }
            }
        }
        for (r in covered) if (covered.hasOwnProperty(r)) out.done++;
        return out;
    }

    function undo(list) {
        var seq = seqOrFail(), i, j, k, c, p, st, ks, mine, left, restored = 0, missing = 0, found, want = {}, at = {};
        // jedno przejscie po osi czasu zamiast osobnego szukania kazdego klipu
        for (k = 0; k < list.length; k++) want[list[k].node] = 1;
        for (i = 0; list.length && i < seq.audioTracks.numTracks; i++)
            for (j = 0; j < seq.audioTracks[i].clips.numItems; j++) { c = seq.audioTracks[i].clips[j]; k = String(c.nodeId); if (want[k] && !at[k]) at[k] = c; }
        for (k = 0; k < list.length; k++) {
            st = list[k]; found = at[st.node] || null;
            p = found ? levelOf(found) : null;
            if (!p) { missing++; continue; }
            if (st.flat) { if (!p.isTimeVarying()) p.setValue(st.level, 1); restored++; continue; }
            mine = {}; for (j = 0; j < st.mine.length; j++) mine[st.mine[j]] = 1;
            ks = keysOf(p); left = 0;
            for (j = 0; j < ks.length; j++) if (!mine[digits(ks[j])]) left++;
            if (st.isStatic && !left) { if (ks.length) { p.setTimeVarying(false); p.setValue(st.level, 1); } }
            else {
                for (j = 0; j < ks.length; j++) if (mine[digits(ks[j])]) p.removeKey(T(ks[j]));
                for (j = 0; j < st.removed.length; j++) setKey(p, Number(st.removed[j].t), st.removed[j].v, 1);
            }
            restored++;
        }
        return { restored: restored, missing: missing };
    }

    function bin() {
        var r = app.project.rootItem, i;
        for (i = 0; i < r.children.numItems; i++) if (r.children[i].type === 2 && r.children[i].name === 'LisCut') return r.children[i];
        return r.createBin('LisCut') || r;
    }
    function importOne(file) {
        var b = bin(), f, r, i;
        app.project.importFiles([file], true, b, false);
        r = app.project.rootItem.findItemsMatchingMediaPath(file, 1);
        if (r && r.length) return r[r.length - 1];
        f = new File(file).displayName || file.replace(/^.*[\\\/]/, '');
        for (i = b.children.numItems - 1; i >= 0; i--) if (String(b.children[i].name) === f || String(b.children[i].name) === f.replace(/\.[^.]+$/, '')) return b.children[i];
        fail('IMPORT');
    }
    function locked(tr) { try { return !!tr.isLocked(); } catch (e) { return false; } }
    function trackBusy(tr, s, e) {
        var j, c;
        for (j = 0; j < tr.clips.numItems; j++) { c = tr.clips[j]; if (tk(c.end) > s + 1000 && tk(c.start) < e - 1000) return true; }
        return false;
    }
    function freeTrack(seq, s, e) {
        // najnizsza sciezka, nad ktora w tym zakresie nic juz nie lezy
        var i, best = -1;
        for (i = seq.videoTracks.numTracks - 1; i >= 0; i--) {
            if (trackBusy(seq.videoTracks[i], s, e)) break;
            if (!locked(seq.videoTracks[i])) best = i;
        }
        return best;
    }
    function findVideo(seq, node) {
        var i, j;
        for (i = 0; i < seq.videoTracks.numTracks; i++) for (j = 0; j < seq.videoTracks[i].clips.numItems; j++) if (String(seq.videoTracks[i].clips[j].nodeId) === node) return { clip: seq.videoTracks[i].clips[j], track: i };
        return null;
    }
    /* Ta sama sciezka co poprzednio, jesli sie da. Inaczej wolna u gory albo nowa. */
    function pickTrack(seq, s, e, prev) {
        var tr;
        if (prev >= 0 && !locked(seq.videoTracks[prev]) && !trackBusy(seq.videoTracks[prev], s, e)) return prev;
        tr = freeTrack(seq, s, e);
        if (tr >= 0) return tr;
        return newTrack(seq);
    }
    function clipAt(tr, s, fr) { for (var i = 0; i < tr.clips.numItems; i++) if (Math.abs(tk(tr.clips[i].start) - s) < fr * 0.6) return tr.clips[i]; return null; }
    function newTrack(seq) {
        var n = seq.videoTracks.numTracks;
        app.enableQE();
        qe.project.getActiveSequence().addTracks(1, n, 0, 1, seq.audioTracks.numTracks, 0, 0);
        if (seq.videoTracks.numTracks <= n) fail('TRACK');
        return seq.videoTracks.numTracks - 1;
    }
    /* Nieruchomy obraz na caly zakres. a: {file, start, end, old: [nodeId], track: 'auto' | 'new' | numer} */
    function placeStill(a) {
        var seq = seqOrFail(), fr = Number(seq.timebase), s = Math.round(a.start * TPS / fr) * fr, e = Math.round(a.end * TPS / fr) * fr, prev = -1, i, f, tr, t, c, at, nodes = [], item, pickd = typeof a.track === 'number' && a.track < seq.videoTracks.numTracks, j, own = {};
        if (pickd) { // najpierw sprawdz, potem ruszaj cokolwiek: cudzych klipow nie wolno nadpisac
            t = seq.videoTracks[a.track];
            if (locked(t)) fail('LOCKED');
            for (i = 0; i < a.old.length; i++) own[a.old[i]] = 1;
            for (j = 0; j < t.clips.numItems; j++) { c = t.clips[j]; if (tk(c.end) > s + 1000 && tk(c.start) < e - 1000 && !own[String(c.nodeId)]) fail('BUSY'); }
        }
        item = importOne(a.file);
        for (i = 0; i < a.old.length; i++) { f = findVideo(seq, a.old[i]); if (f) { prev = f.track; f.clip.remove(false, false); } }
        // dlugosc obrazu ustalamy przed wstawieniem, a potem jeszcze raz na klipie
        try { item.setInPoint(0, 4); item.setOutPoint((e - s) / TPS, 4); } catch (e0) { }
        if (pickd) tr = a.track;
        else if (a.track === 'new') tr = prev === seq.videoTracks.numTracks - 1 && prev > 0 && !locked(seq.videoTracks[prev]) && !seq.videoTracks[prev].clips.numItems ? prev : newTrack(seq);
        else tr = pickTrack(seq, s, e, prev);
        t = seq.videoTracks[tr]; at = s;
        while (at < e - fr * 0.5 && nodes.length < 400) {
            t.overwriteClip(item, T(at));
            c = clipAt(t, at, fr);
            if (!c) fail('PLACE');
            if (Math.abs(tk(c.end) - e) > fr * 0.5) { try { c.end = T(e); } catch (e1) { } c = clipAt(t, at, fr); }
            nodes.push(String(c.nodeId));
            if (tk(c.end) <= at) fail('PLACE');
            at = tk(c.end); // gdy Premiere nie wydluzy obrazu, dokladamy kolejne kopie
        }
        return { nodes: nodes, track: tr + 1, start: s / TPS, end: at / TPS };
    }
    function removeClips(nodes) { var seq = seqOrFail(), n = 0, i, f; for (i = 0; i < nodes.length; i++) { f = findVideo(seq, nodes[i]); if (f) { f.clip.remove(false, false); n++; } } return n; }
    function haveClips(nodes) { var seq = seqOrFail(), i; for (i = 0; i < nodes.length; i++) if (!findVideo(seq, nodes[i])) return false; return nodes.length > 0; }
    /* Obrazy z panelu projektu */
    function projectImages() {
        var out = [], seen = {}, count = 0;
        function walk(b, deep) {
            var i, it, p;
            for (i = 0; i < b.children.numItems && count < 6000; i++) {
                it = b.children[i]; count++;
                if (it.type === 2) { if (deep < 12) walk(it, deep + 1); continue; }
                p = ''; try { p = String(it.getMediaPath()); } catch (e) { }
                if (/\.(png|jpe?g|webp|gif|bmp|svg)$/i.test(p) && !seen[p]) { seen[p] = 1; out.push({ name: String(it.name), path: p }); }
            }
        }
        walk(app.project.rootItem, 0);
        return out;
    }
    /* a: {file, start, end, old: nodeId|null} */
    function placeCaptions(a) {
        var seq = seqOrFail(), s = a.start * TPS, e = a.end * TPS, fr = Number(seq.timebase), old = a.old ? findVideo(seq, a.old) : null, item = importOne(a.file), tr, i, c, best = null;
        try { var fi = item.getFootageInterpretation(); if (fi && fi.alphaUsage !== undefined && fi.alphaUsage !== 1) { fi.alphaUsage = 1; item.setFootageInterpretation(fi); } } catch (e0) { }
        s = Math.round(s / fr) * fr;
        if (old) old.clip.remove(false, false);
        tr = pickTrack(seq, s, e, old ? old.track : -1);
        seq.videoTracks[tr].overwriteClip(item, T(s));
        for (i = 0; i < seq.videoTracks[tr].clips.numItems; i++) { c = seq.videoTracks[tr].clips[i]; if (Math.abs(tk(c.start) - s) < fr * 1.5) best = c; }
        if (!best) fail('PLACE');
        return { node: String(best.nodeId), track: tr + 1, start: tk(best.start) / TPS, end: tk(best.end) / TPS };
    }
    function removeCaptions(node) { var f = findVideo(seqOrFail(), node); if (f) f.clip.remove(false, false); return !!f; }
    function nativeCaptions(a) {
        var seq = seqOrFail(), item = importOne(a.file), ok;
        if (typeof seq.createCaptionTrack !== 'function') fail('NOCAPS');
        ok = seq.createCaptionTrack(item, a.start, typeof Sequence !== 'undefined' && Sequence.CAPTION_FORMAT_SUBTITLE !== undefined ? Sequence.CAPTION_FORMAT_SUBTITLE : 0);
        if (ok === false) fail('NOCAPS');
        return true;
    }
    /* Klatka z podgladu Premiere jako tlo. a: {out: sciezka bez rozszerzenia, hide: [nodeId]} */
    function frame(a) {
        var f = new File(a.out + '.png'), seq = seqOrFail(), off = [], i, v, q;
        if (f.exists) f.remove();
        app.enableQE();
        try {
            // wlasne napisy i watermark chowamy, zeby nie bylo ich widac podwojnie
            for (i = 0; i < a.hide.length; i++) { v = findVideo(seq, a.hide[i]); if (v && v.clip.disabled === false) { v.clip.disabled = true; off.push(v.clip); } }
            q = qe.project.getActiveSequence();
            q.exportFramePNG(q.CTI.timecode, a.out);
        } finally { for (i = 0; i < off.length; i++) off[i].disabled = false; }
        f = new File(a.out + '.png');
        if (f.exists) return f.fsName;
        f = new File(a.out); return f.exists ? f.fsName : null;
    }

    /* ---------- Czysty glos na osi czasu ---------- */
    function findAudio(seq, nodes) {
        var want = {}, i, j, c, o = [];
        for (i = 0; i < nodes.length; i++) want[nodes[i]] = 1;
        for (i = 0; nodes.length && i < seq.audioTracks.numTracks; i++) for (j = 0; j < seq.audioTracks[i].clips.numItems; j++) { c = seq.audioTracks[i].clips[j]; if (want[String(c.nodeId)]) o.push({ clip: c, track: i }); }
        return o;
    }
    /* Klipy z tego pliku, ktore zaczynaja sie w s. Przy dziwnych ustawieniach Premiere moze ich zrobic kilka. */
    function placedAt(seq, s, fr, before) {
        var i, j, c, o = [];
        for (i = 0; i < seq.audioTracks.numTracks; i++) for (j = 0; j < seq.audioTracks[i].clips.numItems; j++) { c = seq.audioTracks[i].clips[j]; if (Math.abs(tk(c.start) - s) < fr * 0.6 && !before[String(c.nodeId)]) o.push({ clip: c, track: i }); }
        return o;
    }
    function newAudioTrack(seq) {
        var n = seq.audioTracks.numTracks;
        app.enableQE();
        qe.project.getActiveSequence().addTracks(0, 0, 1, 1, n, 0, 0);
        if (seq.audioTracks.numTracks <= n) fail('ATRACK');
        return seq.audioTracks.numTracks - 1;
    }
    /* a: {file, start, end, old: [nodeId], after: numer sciezki, pod ktora najlepiej wstawic} */
    function placeAudio(a) {
        var seq = seqOrFail(), fr = Number(seq.timebase), s = Math.round(a.start * TPS / fr) * fr, e = Math.round(a.end * TPS / fr) * fr, old = findAudio(seq, a.old), item = importOne(a.file), order = [], used = {}, i, j, k, m, t, got, before, nodes;
        // jeden klip stereo, a nie dwa klipy mono na osobnych sciezkach
        try { m = item.getAudioChannelMapping; if (typeof m === 'function') m = item.getAudioChannelMapping(); if (m && m.audioClipsNumber !== 1) { m.audioChannelsType = 1; m.audioClipsNumber = 1; m.setMappingForChannel(0, 0); m.setMappingForChannel(1, 1); item.setAudioChannelMapping(m); } } catch (e0) { }
        for (i = 0; i < old.length; i++) { order.push(old[i].track); old[i].clip.remove(false, false); }
        for (i = a.after + 1; i < seq.audioTracks.numTracks; i++) order.push(i);
        for (i = 0; i <= a.after; i++) order.push(i);
        for (k = 0; k <= order.length; k++) {
            i = k < order.length ? order[k] : newAudioTrack(seq);
            t = seq.audioTracks[i];
            if (used[i] || locked(t) || muted(t) || trackBusy(t, s, e)) { used[i] = 1; continue; }
            used[i] = 1; before = {};
            for (m = 0; m < seq.audioTracks.numTracks; m++) for (j = 0; j < seq.audioTracks[m].clips.numItems; j++) before[String(seq.audioTracks[m].clips[j].nodeId)] = 1;
            // sciezka moze nie przyjac dzwieku stereo: wtedy probujemy nastepnej
            try { t.overwriteClip(item, T(s)); } catch (e1) { }
            got = placedAt(seq, s, fr, before); if (!got.length) continue;
            // plik bywa o ulamek klatki dluzszy od zakresu i wszedlby na nastepny klip
            for (j = 0; j < got.length; j++) if (tk(got[j].clip.end) > e + 1000) { try { got[j].clip.end = T(e); } catch (e2) { } }
            got = placedAt(seq, s, fr, before);
            nodes = []; for (j = 0; j < got.length; j++) nodes.push(String(got[j].clip.nodeId));
            return { nodes: nodes, track: got[0].track, start: tk(got[0].clip.start) / TPS, end: tk(got[0].clip.end) / TPS };
        }
        fail('PLACE');
    }
    function removeAudio(nodes) { var f = findAudio(seqOrFail(), nodes), i; for (i = 0; i < f.length; i++) f[i].clip.remove(false, false); return f.length; }
    function whereAudio(nodes) { var f = findAudio(seqOrFail(), nodes); return f.length ? { track: f[0].track, start: tk(f[0].clip.start) / TPS, end: tk(f[0].clip.end) / TPS } : null; }
    /* Wlasne klipy schowane na czas eksportu. Zwraca te, ktore byly wlaczone. */
    function hideAudio(a) { var f = findAudio(seqOrFail(), a.nodes), i, o = []; for (i = 0; i < f.length; i++) if (!!f[i].clip.disabled !== !!a.hide) { f[i].clip.disabled = !!a.hide; o.push(String(f[i].clip.nodeId)); } return o; }

    function seek(sec) { seqOrFail().setPlayerPosition(digits(sec * TPS)); return true; }
    function pick() {
        var f = File.openDialog('Wybierz preset eksportu WAV (.epr)', '*.epr');
        return f ? f.fsName : null;
    }

    return { info: run(info), lanes: run(lanes), layout: run(layout), exportAudio: run(exportAudio), apply: run(apply), undo: run(undo), seek: run(seek), pick: run(pick),
        placeCaptions: run(placeCaptions), removeCaptions: run(removeCaptions), nativeCaptions: run(nativeCaptions), frame: run(frame),
        placeStill: run(placeStill), removeClips: run(removeClips), haveClips: run(haveClips), projectImages: run(projectImages),
        placeAudio: run(placeAudio), removeAudio: run(removeAudio), whereAudio: run(whereAudio), hideAudio: run(hideAudio) };
})();
