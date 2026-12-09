// LisCut: wyciaganie glosu z nagrania z muzyka.
// Wejscie: WAV. Wyjscie: WAV z samym glosem (ta sama dlugosc i probkowanie) i JSON z kawalkami mowy: od, do, podobienstwo do glosu z probki.
// Komunikaty na stdout, po jednym JSON w linii. Dziala na karcie przez DirectML albo na procesorze.
#define ORT_API_MANUAL_INIT
#include "onnxruntime_c_api.h"
#include <algorithm>
#include <chrono>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <stdexcept>
#include <string>
#include <vector>
#ifdef _WIN32
#include <windows.h>
#include <shellapi.h>
#else
#include <dlfcn.h>
#endif
using std::string; using std::vector; typedef vector<float> V;
static const double PI = 3.14159265358979323846;
static void fail(const string &s) { throw std::runtime_error(s); }
static double now() { return std::chrono::duration<double>(std::chrono::steady_clock::now().time_since_epoch()).count(); }

/* ---------- pliki ---------- */
#ifdef _WIN32
static std::wstring wide(const string &s) { int n = MultiByteToWideChar(CP_UTF8, 0, s.c_str(), -1, 0, 0); std::wstring w(n, 0); MultiByteToWideChar(CP_UTF8, 0, s.c_str(), -1, &w[0], n); w.resize(n - 1); return w; }
static FILE *open(const string &f, const char *m) { return _wfopen(wide(f).c_str(), wide(m).c_str()); }
#define seek64 _fseeki64
#else
static FILE *open(const string &f, const char *m) { return fopen(f.c_str(), m); }
#define seek64 fseeko
#endif
static uint32_t u32(const uint8_t *p) { return p[0] | p[1] << 8 | p[2] << 16 | (uint32_t)p[3] << 24; }
static uint16_t u16(const uint8_t *p) { return p[0] | p[1] << 8; }
struct Wav { int rate; long long n; V x; };   // x: srodek, czyli (lewy + prawy) / 2. Glos jest prawie zawsze na srodku, a czesc muzyki znika juz tutaj.
static Wav readWav(const string &f) {
  FILE *h = open(f, "rb"); if (!h) fail("Nie mozna otworzyc " + f);
  uint8_t b[40]; Wav w = {0, 0, V()}; int ch = 0, bits = 0, fmt = 0;
  if (fread(b, 1, 12, h) != 12 || (memcmp(b, "RIFF", 4) && memcmp(b, "RF64", 4)) || memcmp(b + 8, "WAVE", 4)) { fclose(h); fail("To nie jest WAV"); }
  while (fread(b, 1, 8, h) == 8) {
    uint32_t s = u32(b + 4); string id((char *)b, 4);
    if (id == "fmt ") { uint8_t q[40] = {0}; size_t k = std::min<uint32_t>(s, 40); if (fread(q, 1, k, h) != k) break; if (s + (s & 1) > k) seek64(h, s + (s & 1) - k, SEEK_CUR); fmt = u16(q); ch = u16(q + 2); w.rate = u32(q + 4); bits = u16(q + 14); if (fmt == 0xFFFE) fmt = u16(q + 24); }
    else if (id == "data") {
      int B = bits / 8, fr = B * ch; if (!fr || (fmt != 1 && fmt != 3) || (fmt == 3 && bits != 32)) { fclose(h); fail("Nieobslugiwany format WAV"); }
      vector<uint8_t> buf((size_t)fr * 65536); long long left = s == 0xFFFFFFFFu || s == 0 ? (1LL << 60) : s / fr; w.x.reserve((size_t)std::min<long long>(left, 1 << 28));
      while (left > 0) {
        size_t g = fread(buf.data(), fr, (size_t)std::min<long long>(left, 65536), h); if (!g) break; left -= g;
        for (size_t i = 0; i < g; i++) { double a = 0; int c2 = std::min(ch, 2); for (int c = 0; c < c2; c++) { const uint8_t *p = &buf[i * fr + c * B]; double v; if (fmt == 3) { float q; memcpy(&q, p, 4); v = q; } else if (bits == 16) v = (int16_t)u16(p) / 32768.0; else if (bits == 24) v = (int32_t)((uint32_t)p[0] << 8 | (uint32_t)p[1] << 16 | (uint32_t)p[2] << 24) / 2147483648.0; else v = (int32_t)u32(p) / 2147483648.0; a += v; } a /= c2; w.x.push_back(std::isfinite(a) ? (float)a : 0); }
      }
      break;
    } else seek64(h, s + (s & 1), SEEK_CUR);
  }
  fclose(h); w.n = w.x.size(); if (!w.n || w.rate < 8000) fail("Pusty plik dzwiekowy"); return w;
}
static void writeWav(const string &f, const V &x, int rate) {   // 16 bitow z ditherem, dwa jednakowe kanaly
  FILE *h = open(f, "wb"); if (!h) fail("Nie mozna zapisac " + f); uint32_t d = (uint32_t)(x.size() * 4); uint8_t b[44]; auto p4 = [&](int o, uint32_t v) { for (int i = 0; i < 4; i++) b[o + i] = v >> (8 * i); }; auto p2 = [&](int o, uint32_t v) { b[o] = v; b[o + 1] = v >> 8; };
  memcpy(b, "RIFF", 4); p4(4, d + 36); memcpy(b + 8, "WAVEfmt ", 8); p4(16, 16); p2(20, 1); p2(22, 2); p4(24, rate); p4(28, rate * 4); p2(32, 4); p2(34, 16); memcpy(b + 36, "data", 4); p4(40, d); bool ok = fwrite(b, 1, 44, h) == 44;
  vector<int16_t> o(131072); uint32_t r = 12345; size_t k = 0;
  for (size_t i = 0; i < x.size(); i++) { double v = x[i] * 32767.0; if (fabs(v) > 0.4) { r = r * 1664525 + 1013904223; double a = (r >> 16) / 65536.0; r = r * 1664525 + 1013904223; v += a - (r >> 16) / 65536.0; } int q = (int)lrint(std::max(-32768.0, std::min(32767.0, v))); o[k++] = q; o[k++] = q; if (k == o.size()) { ok = ok && fwrite(o.data(), 2, k, h) == k; k = 0; } }
  if (k) ok = ok && fwrite(o.data(), 2, k, h) == k; ok = !fclose(h) && ok; if (!ok) fail("Brak miejsca na dysku");
}

/* ---------- zmiana probkowania: okienkowany sinc ---------- */
static V resample(const V &x, int from, int to, size_t len = 0) {
  if (from == to) { V y = x; if (len) y.resize(len, 0); return y; }
  int a = from, b = to; while (b) { int t = a % b; a = b; b = t; } const int up = to / a, dn = from / a; const double cut = std::min(1.0, (double)to / from) * 0.965; const int Z = 24, H = (int)ceil(Z / cut);
  size_t n = len ? len : (size_t)((double)x.size() * up / dn + 0.5); V y(n); const int P = std::min(up, 4096); vector<V> tab(P, V(2 * H));
  for (int p = 0; p < P; p++) { double fr = (double)p / up, s = 0; for (int k = 0; k < 2 * H; k++) { double t = k - H + 1 - fr, w = fabs(t) / H; double v = w >= 1 ? 0 : (t == 0 ? 1 : sin(PI * t * cut) / (PI * t * cut)) * (0.42 + 0.5 * cos(PI * w) + 0.08 * cos(2 * PI * w)); tab[p][k] = v; s += v; } for (auto &v : tab[p]) v /= s; }
  const long long N = x.size();
  for (size_t i = 0; i < n; i++) { long long q = (long long)i * dn, c = q / up; const V &t = tab[q % up]; double s = 0; long long z = c - H + 1; if (z >= 0 && z + 2 * H <= N) { const float *u = &x[z]; for (int k = 0; k < 2 * H; k++) s += u[k] * t[k]; } else for (int k = 0; k < 2 * H; k++) { long long j = z + k; if (j >= 0 && j < N) s += x[j] * t[k]; } y[i] = s; }
  return y;
}

/* ---------- FFT ---------- */
struct Fft {
  int n; vector<double> c, s; vector<int> r;
  Fft(int n) : n(n), c(n / 2), s(n / 2), r(n) { int b = 0; while (1 << b < n) b++; for (int i = 0; i < n / 2; i++) { c[i] = cos(2 * PI * i / n); s[i] = -sin(2 * PI * i / n); } for (int i = 0; i < n; i++) { int v = 0; for (int k = 0; k < b; k++) if (i >> k & 1) v |= 1 << (b - 1 - k); r[i] = v; } }
  void go(double *a, double *b, bool inv) const {
    for (int i = 0; i < n; i++) if (r[i] > i) { std::swap(a[i], a[r[i]]); std::swap(b[i], b[r[i]]); }
    for (int l = 2; l <= n; l <<= 1) { int h = l / 2, t = n / l; for (int i = 0; i < n; i += l) for (int k = 0; k < h; k++) { double wr = c[k * t], wi = inv ? -s[k * t] : s[k * t]; int p = i + k, q = p + h; double x = a[q] * wr - b[q] * wi, y = a[q] * wi + b[q] * wr; a[q] = a[p] - x; b[q] = b[p] - y; a[p] += x; b[p] += y; } }
  }
};

/* ---------- ONNX Runtime ---------- */
static const OrtApi *A = 0; static OrtEnv *env = 0; static void *lib = 0; static string home;
static void ok(OrtStatus *s) { if (s) { string m = A->GetErrorMessage(s); A->ReleaseStatus(s); fail(m); } }
static void *sym(const char *n) {
#ifdef _WIN32
  return (void *)GetProcAddress((HMODULE)lib, n);
#else
  return dlsym(lib, n);
#endif
}
static void start() {
#ifdef _WIN32
  SetDllDirectoryW(wide(home).c_str()); LoadLibraryW(wide(home + "\\DirectML.dll").c_str()); lib = (void *)LoadLibraryW(wide(home + "\\onnxruntime.dll").c_str());
#elif defined(__APPLE__)
  lib = dlopen((home + "/libonnxruntime.dylib").c_str(), RTLD_NOW);
#else
  lib = dlopen((home + "/libonnxruntime.so.1").c_str(), RTLD_NOW);
#endif
  if (!lib) fail("Nie wczytano biblioteki onnxruntime"); auto g = (const OrtApiBase *(ORT_API_CALL *)())sym("OrtGetApiBase"); if (!g) fail("Uszkodzona biblioteka onnxruntime"); A = g()->GetApi(ORT_API_VERSION); if (!A) fail("Zla wersja onnxruntime"); ok(A->CreateEnv(ORT_LOGGING_LEVEL_ERROR, "liscut", &env));
}
struct DmlOpt { int preference; int filter; };                                             // 1 = najwydajniejsza karta, 1 = tylko GPU
struct DmlApi { void *a; void *b; void *c; void *d; void *e; OrtStatus *(ORT_API_CALL *two)(OrtSessionOptions *, DmlOpt *); };
struct Net {
  OrtSession *s = 0; OrtMemoryInfo *mi = 0; string in, out;
  Net(const string &f, bool gpu, int batch, int threads) {
    OrtSessionOptions *o; ok(A->CreateSessionOptions(&o)); ok(A->SetSessionGraphOptimizationLevel(o, ORT_ENABLE_ALL)); ok(A->SetIntraOpNumThreads(o, threads)); ok(A->AddFreeDimensionOverrideByName(o, "B", batch));
    if (gpu) {
      ok(A->DisableMemPattern(o)); ok(A->SetSessionExecutionMode(o, ORT_SEQUENTIAL)); const void *d = 0; OrtStatus *st = A->GetExecutionProviderApi("DML", ORT_API_VERSION, &d); bool done = false;
      if (st) A->ReleaseStatus(st); else if (d && ((DmlApi *)d)->two) { DmlOpt q = {1, 1}; st = ((DmlApi *)d)->two(o, &q); if (st) A->ReleaseStatus(st); else done = true; }
      if (!done) { auto f1 = (OrtStatus * (ORT_API_CALL *)(OrtSessionOptions *, int)) sym("OrtSessionOptionsAppendExecutionProvider_DML"); if (!f1) fail("Brak obslugi karty"); ok(f1(o, 0)); }
    }
#ifdef _WIN32
    ok(A->CreateSession(env, wide(f).c_str(), o, &s));
#else
    ok(A->CreateSession(env, f.c_str(), o, &s));
#endif
    A->ReleaseSessionOptions(o); ok(A->CreateCpuMemoryInfo(OrtArenaAllocator, OrtMemTypeDefault, &mi)); OrtAllocator *al; ok(A->GetAllocatorWithDefaultOptions(&al)); char *n; ok(A->SessionGetInputName(s, 0, al, &n)); in = n; ok(A->AllocatorFree(al, n)); ok(A->SessionGetOutputName(s, 0, al, &n)); out = n; ok(A->AllocatorFree(al, n));
  }
  ~Net() { if (s) A->ReleaseSession(s); if (mi) A->ReleaseMemoryInfo(mi); }
  V run(V &x, vector<int64_t> shape) {
    OrtValue *i = 0, *o = 0; ok(A->CreateTensorWithDataAsOrtValue(mi, x.data(), x.size() * 4, shape.data(), shape.size(), ONNX_TENSOR_ELEMENT_DATA_TYPE_FLOAT, &i)); const char *a[] = {in.c_str()}, *b[] = {out.c_str()}; OrtStatus *st = A->Run(s, 0, a, &i, 1, b, 1, &o); A->ReleaseValue(i); ok(st);
    OrtTensorTypeAndShapeInfo *t; ok(A->GetTensorTypeAndShape(o, &t)); size_t n; ok(A->GetTensorShapeElementCount(t, &n)); A->ReleaseTensorTypeAndShapeInfo(t); float *p; ok(A->GetTensorMutableData(o, (void **)&p)); V r(p, p + n); A->ReleaseValue(o); return r;
  }
};

/* ---------- wyciaganie glosu: okna po 6 s z zakladka ---------- */
static const int SR = 44100, NF = 2048, HOP = 512, T = 517, BINS = 1025, LEN = (T - 1) * HOP, LAP = SR;
static string esc(const string &s) { string o; for (unsigned char c : s) { if (c == '"' || c == '\\') { o += '\\'; o += c; } else if (c < 32) o += ' '; else o += c; } return o; }
static void say(const char *k, double v) { printf("{\"%s\":%.4f}\n", k, v); fflush(stdout); }
struct Spec {
  Fft f; vector<double> w; double nrm; Spec() : f(NF), w(NF), nrm(0) { for (int i = 0; i < NF; i++) { w[i] = 0.5 - 0.5 * cos(2 * PI * i / NF); nrm += w[i] * w[i]; } nrm = sqrt(nrm); }
  void to(const float *x, float *X) const {   // x: LEN probek, X: T * 2 * BINS
    vector<double> a(NF), b(NF); for (int t = 0; t < T; t++) { for (int i = 0; i < NF; i++) { int j = t * HOP - NF / 2 + i; a[i] = j >= 0 && j < LEN ? x[j] * w[i] / nrm : 0; b[i] = 0; } f.go(a.data(), b.data(), false); float *p = X + (size_t)t * 2 * BINS; for (int k = 0; k < BINS; k++) { p[k] = a[k]; p[BINS + k] = b[k]; } }
  }
  void back(const float *X, float *y) const {
    vector<double> a(NF), b(NF), o(LEN + NF, 0), q(LEN + NF, 0); for (int t = 0; t < T; t++) { const float *p = X + (size_t)t * 2 * BINS; for (int k = 0; k < BINS; k++) { a[k] = p[k]; b[k] = k == 0 || k == NF / 2 ? 0 : p[BINS + k]; } for (int k = BINS; k < NF; k++) { a[k] = a[NF - k]; b[k] = -b[NF - k]; } f.go(a.data(), b.data(), true); for (int i = 0; i < NF; i++) { o[t * HOP + i] += a[i] / NF * w[i] * nrm; q[t * HOP + i] += w[i] * w[i]; } }
    for (int i = 0; i < LEN; i++) y[i] = q[i + NF / 2] > 1e-8 ? o[i + NF / 2] / q[i + NF / 2] : 0;
  }
};
static V clean(Net &net, const V &x, int batch, bool talk) {
  Spec sp; const long long N = x.size(), st = LEN - LAP, pad = LAP; long long cnt = std::max<long long>(1, (N + pad - LAP + st - 1) / st); if ((cnt - 1) * st + LEN < N + pad) cnt++; V y(N, 0), w(N, 0); double t0 = now();
  for (long long c = 0; c < cnt; c += batch) {
    V X((size_t)batch * T * 2 * BINS, 0); vector<char> live(batch, 0); bool any = false;
    for (int b = 0; b < batch && c + b < cnt; b++) { V s(LEN, 0); double e = 0; long long a = (c + b) * st - pad; for (int i = 0; i < LEN; i++) { long long j = a + i; if (j >= 0 && j < N) { s[i] = x[j]; e = std::max(e, (double)fabs(x[j])); } } if (e > 1e-5) { live[b] = 1; any = true; sp.to(s.data(), &X[(size_t)b * T * 2 * BINS]); } }
    V Y; if (any) { Y = net.run(X, {batch, T, 2, BINS}); for (float v : Y) if (!std::isfinite(v)) fail("Karta zwrocila bledny wynik"); }
    for (int b = 0; b < batch && c + b < cnt; b++) { V s(LEN, 0); if (live[b]) sp.back(&Y[(size_t)b * T * 2 * BINS], s.data()); long long a = (c + b) * st - pad; for (int i = 0; i < LEN; i++) { long long j = a + i; if (j < 0 || j >= N) continue; float g = i < LAP ? (i + 0.5f) / LAP : i >= LEN - LAP ? (LEN - i - 0.5f) / LAP : 1; y[j] += s[i] * g; w[j] += g; } }
    if (talk) { double f = std::min(1.0, (double)(c + batch) / cnt); printf("{\"postep\":%.4f,\"zostalo\":%.1f}\n", f, (now() - t0) / f * (1 - f)); fflush(stdout); }
  }
  for (long long i = 0; i < N; i++) if (w[i] > 0) y[i] /= w[i]; return y;
}

/* ---------- kto mowi ---------- */
struct Fbank {   // jak w Kaldi: 80 pasm, okno Poveya, 25 ms co 10 ms
  Fft f; vector<double> w; vector<vector<double>> m; vector<int> lo;
  Fbank() : f(512), w(400), m(80), lo(80) { for (int i = 0; i < 400; i++) w[i] = pow(0.5 - 0.5 * cos(2 * PI * i / 399), 0.85); auto mel = [](double h) { return 1127.0 * log(1 + h / 700); }; double a = mel(20), d = (mel(8000) - a) / 81; for (int b = 0; b < 80; b++) { double l = a + b * d, c = l + d, r = c + d; lo[b] = -1; for (int k = 0; k < 256; k++) { double z = mel(k * 16000.0 / 512); if (z > l && z < r) { if (lo[b] < 0) lo[b] = k; m[b].push_back(z <= c ? (z - l) / d : (r - z) / d); } } } }
  V go(const float *x, int n, int &fr) const {
    fr = n < 400 ? 0 : 1 + (n - 400) / 160; V o((size_t)fr * 80); vector<double> a(512), b(512), mean(80, 0);
    for (int t = 0; t < fr; t++) { double s = 0; for (int i = 0; i < 400; i++) { a[i] = x[t * 160 + i] * 32768.0; s += a[i]; } s /= 400; for (int i = 0; i < 400; i++) a[i] -= s; for (int i = 399; i > 0; i--) a[i] -= 0.97 * a[i - 1]; a[0] -= 0.97 * a[0]; for (int i = 0; i < 400; i++) a[i] *= w[i]; for (int i = 400; i < 512; i++) a[i] = 0; std::fill(b.begin(), b.end(), 0); f.go(a.data(), b.data(), false);
      for (int q = 0; q < 80; q++) { double e = 0; for (size_t k = 0; k < m[q].size(); k++) { int z = lo[q] + (int)k; e += (a[z] * a[z] + b[z] * b[z]) * m[q][k]; } o[t * 80 + q] = log(std::max(e, 1.1920928955078125e-07)); mean[q] += o[t * 80 + q]; } }
    for (int t = 0; t < fr; t++) for (int q = 0; q < 80; q++) o[t * 80 + q] -= mean[q] / fr; return o;
  }
};
static V unit(V e) { double s = 0; for (float v : e) s += v * v; s = sqrt(s) + 1e-12; for (auto &v : e) v /= s; return e; }
static double dot(const V &a, const V &b) { double s = 0; for (size_t i = 0; i < a.size() && i < b.size(); i++) s += a[i] * b[i]; return s; }
struct Piece { double a, b, s; };
struct Win { double a, b; V e; };
static V who(Net &net, const Fbank &fb, const float *x, int n) { int fr; V f = fb.go(x, n, fr); if (fr < 40) return V(); return unit(net.run(f, {1, fr, 80})); }
/** y: glos 16 kHz. ref: probka glosu albo pusto (wtedy bierze osobe, ktora mowi najwiecej). */
static vector<Piece> voices(Net &net, const V &y, V &ref, double &share) {
  Fbank fb; const int F = 320; int n = y.size() / F; vector<double> e(n); for (int i = 0; i < n; i++) { double s = 0; for (int k = 0; k < F; k++) s += y[i * F + k] * y[i * F + k]; e[i] = sqrt(s / F); }
  vector<double> q = e; std::sort(q.begin(), q.end()); double top = n ? q[(int)((n - 1) * 0.97)] : 0, thr = std::max(0.0008, top * 0.02); vector<std::pair<int, int>> isl; int last = -999;
  for (int i = 0; i < n; i++) if (e[i] > thr) { if (i - last > 15) isl.push_back({i, i + 1}); else isl.back().second = i + 1; last = i; }
  vector<Win> w; vector<std::pair<size_t, size_t>> own; const int WL = 75, WS = 25;   // okno 1,5 s co 0,5 s
  for (auto &p : isl) { size_t k0 = w.size(); int L = p.second - p.first; if (L >= 25) for (int a = p.first;; a += WS) { int b = std::min(a + WL, p.second), c = std::max(p.first, b - WL); V v = who(net, fb, &y[c * F], (b - c) * F); if (v.size()) w.push_back({c * F / 16000.0, b * F / 16000.0, v}); if (b >= p.second) break; } own.push_back({k0, w.size()}); }
  share = 1;
  if (ref.empty() && w.size()) {   // najwieksza grupa podobnych okien
    size_t best = 0; double bs = -1; size_t step = std::max<size_t>(1, w.size() / 400); for (size_t i = 0; i < w.size(); i += step) { double s = 0; for (size_t j = 0; j < w.size(); j += step) { double d = dot(w[i].e, w[j].e); if (d > 0.4) s += d; } if (s > bs) { bs = s; best = i; } }
    for (int it = 0; it < 3; it++) { V c = it ? ref : w[best].e, m(c.size(), 0); int k = 0; for (auto &u : w) if (dot(u.e, c) > 0.4) { for (size_t z = 0; z < m.size(); z++) m[z] += u.e[z]; k++; } if (k) ref = unit(m); else ref = c; share = (double)k / w.size(); }
  }
  vector<Piece> r; for (size_t i = 0; i < isl.size(); i++) { double a = isl[i].first * F / 16000.0, b = isl[i].second * F / 16000.0; if (own[i].first == own[i].second) { r.push_back({a, b, -2}); continue; }   // za krotkie, zeby poznac glos
    int c = std::max(1, (int)lrint((b - a) / 0.5)); for (int k = 0; k < c; k++) { double x0 = a + (b - a) * k / c, x1 = a + (b - a) * (k + 1) / c, s = 0, g = 0; for (size_t z = own[i].first; z < own[i].second; z++) { double ov = std::min(x1, w[z].b) - std::max(x0, w[z].a); if (ov > 0) { double mid = 1.0 - std::min(0.8, fabs((x0 + x1) / 2 - (w[z].a + w[z].b) / 2)); s += dot(w[z].e, ref) * ov * mid; g += ov * mid; } } r.push_back({x0, x1, g > 0 ? s / g : -2}); } }
  return r;
}

/* ---------- calosc ---------- */
static string arg(const vector<string> &a, const string &k, const string &d = "") { for (size_t i = 0; i + 1 < a.size(); i++) if (a[i] == k) return a[i + 1]; return d; }
static bool has(const vector<string> &a, const string &k) { return std::find(a.begin(), a.end(), k) != a.end(); }
static V readVec(const string &f) { V r; if (f.empty()) return r; FILE *h = open(f, "rb"); if (!h) fail("Nie ma probki glosu"); char b[65536]; string s; size_t g; while ((g = fread(b, 1, sizeof b, h))) s.append(b, g); fclose(h); const char *p = s.c_str(); while (*p) { char *e; float v = strtof(p, &e); if (e == p) p++; else { r.push_back(v); p = e; } } if (r.size() != 512) fail("Uszkodzona probka glosu"); return unit(r); }
static void putVec(FILE *h, const V &v) { fputc('[', h); for (size_t i = 0; i < v.size(); i++) fprintf(h, i ? ",%.5f" : "%.5f", v[i]); fputc(']', h); }
static int work(const vector<string> &a) {
  start(); int th = atoi(arg(a, "--watki", "4").c_str()); string sep = home +
#ifdef _WIN32
    "\\";
#else
    "/";
#endif
  bool gpu = has(a, "--karta");
  if (has(a, "--proba")) {   // sprawdzenie karty: ten sam dzwiek na karcie i na procesorze
    V x(LEN); uint32_t r = 7; for (int i = 0; i < LEN; i++) { double t = i / (double)SR, e = 0.5 + 0.5 * sin(2 * PI * 3.1 * t), f = 120 + 25 * sin(2 * PI * 0.7 * t); r = r * 1664525 + 1013904223; x[i] = 0.05 * e * (sin(2 * PI * f * t) + 0.6 * sin(4 * PI * f * t) + 0.5 * sin(2 * PI * 5 * f * t)) + 0.03 * sin(2 * PI * 220 * t) + 0.01 * ((r >> 16) / 32768.0 - 1); }
    Spec sp; V X((size_t)T * 2 * BINS); sp.to(x.data(), X.data()); V c, g; double tc = 0, tg = 0, err = 0, pw = 0;
    { Net n(sep + "glos.onnx", false, 1, th); double t = now(); c = n.run(X, {1, T, 2, BINS}); tc = now() - t; } say("procesor", tc);
    Net n(sep + "glos.onnx", true, 1, th); g = n.run(X, {1, T, 2, BINS}); double t = now(); g = n.run(X, {1, T, 2, BINS}); tg = now() - t; for (size_t i = 0; i < c.size(); i++) { err += (c[i] - g[i]) * (c[i] - g[i]); pw += c[i] * c[i]; } say("karta", tg); say("blad", sqrt(err / (pw + 1e-20))); return 0;
  }
  Wav w = readWav(arg(a, "--we")); V ref = readVec(arg(a, "--glos")); if (w.n > 0xFFFFFFFFLL / 4 - 64) fail("Za dlugi fragment"); V x = resample(w.x, w.rate, SR); V y; int bt = std::max(1, atoi(arg(a, "--naraz", "1").c_str()));
  { Net n(sep + "glos.onnx", gpu, bt, th); say("gotowy", 1); y = clean(n, x, bt, true); }
  V k = resample(y, SR, 16000); double share; Net s(sep + "kto.onnx", false, 1, th); vector<Piece> p = voices(s, k, ref, share);
  if (!has(a, "--tylko-glos")) writeWav(arg(a, "--wy"), resample(y, SR, w.rate, (size_t)w.n), w.rate);
  FILE *h = open(arg(a, "--json"), "wb"); if (!h) fail("Nie mozna zapisac wyniku"); fprintf(h, "{\"rate\":%d,\"n\":%lld,\"udzial\":%.3f,\"kawalki\":[", w.rate, w.n, share); for (size_t i = 0; i < p.size(); i++) fprintf(h, "%s[%.3f,%.3f,%.3f]", i ? "," : "", p[i].a, p[i].b, p[i].s); fputs("],\"glos\":", h); putVec(h, ref); fputs("}\n", h); if (fclose(h)) fail("Brak miejsca na dysku"); say("koniec", 1); return 0;
}
static int run(vector<string> a) {
  string e = a[0]; size_t p = e.find_last_of("/\\"); home = p == string::npos ? "." : e.substr(0, p); home = arg(a, "--dom", home);
  try { return work(a); } catch (const std::exception &x) { printf("{\"blad_txt\":\"%s\"}\n", esc(x.what()).c_str()); fflush(stdout); return 2; } catch (...) { printf("{\"blad_txt\":\"nieznany blad\"}\n"); fflush(stdout); return 3; }
}
#ifdef _WIN32
int main() {
  SetErrorMode(SEM_FAILCRITICALERRORS | SEM_NOGPFAULTERRORBOX); int n; wchar_t **w = CommandLineToArgvW(GetCommandLineW(), &n); vector<string> a; for (int i = 0; i < n; i++) { int k = WideCharToMultiByte(CP_UTF8, 0, w[i], -1, 0, 0, 0, 0); string s(k, 0); WideCharToMultiByte(CP_UTF8, 0, w[i], -1, &s[0], k, 0, 0); s.resize(k - 1); a.push_back(s); }
  wchar_t me[4096]; GetModuleFileNameW(0, me, 4096); int k = WideCharToMultiByte(CP_UTF8, 0, me, -1, 0, 0, 0, 0); string s(k, 0); WideCharToMultiByte(CP_UTF8, 0, me, -1, &s[0], k, 0, 0); s.resize(k - 1); a[0] = s; SetPriorityClass(GetCurrentProcess(), BELOW_NORMAL_PRIORITY_CLASS); int r = run(a); fflush(stdout); ExitProcess(r);
}
#else
int main(int n, char **v) { return run(vector<string>(v, v + n)); }
#endif
