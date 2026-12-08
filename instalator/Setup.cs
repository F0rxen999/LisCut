// LisCut – instalator. .NET Framework 4.x (jest w każdym Windows 10 i 11), bez uprawnień administratora.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Text;
using System.Globalization;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Management;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text.RegularExpressions;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Win32;

[assembly: AssemblyTitle("LisCut Setup")]
[assembly: AssemblyProduct("LisCut")]
[assembly: AssemblyVersion("@PELNA@")]

static class Col {
  public static readonly Color Nora = ColorTranslator.FromHtml("#211d29"), Futro = ColorTranslator.FromHtml("#2d2836"), Futro2 = ColorTranslator.FromHtml("#3a3445"), Kreska = ColorTranslator.FromHtml("#4a4357"),
    Tekst = ColorTranslator.FromHtml("#f4ede4"), Szary = ColorTranslator.FromHtml("#b3a9bc"), Ruda = ColorTranslator.FromHtml("#f28a34"), Ruda2 = ColorTranslator.FromHtml("#ffa45a"), Snieg = ColorTranslator.FromHtml("#fff3e2"), Lod = ColorTranslator.FromHtml("#86cfe0");
}

/* ---------- Praca na plikach: bez okien, żeby dało się ją sprawdzić testem ---------- */
static class Work {
  public const string Version = "@WERSJA@";
  public static string Roaming = Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData);
  public static string Local = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
  public static string Cep { get { return Path.Combine(Roaming, "Adobe", "CEP"); } }
  public static string Target { get { return Path.Combine(Cep, "extensions", "com.liscut"); } }
  public static string OldName { get { return Path.Combine(Cep, "extensions", "com.lisekcut"); } }
  public static string Data { get { return Path.Combine(Local, "LisCut"); } }
  public static string Remover { get { return Path.Combine(Data, "LisCut-Setup.exe"); } }
  const string UninstallKey = @"Software\Microsoft\Windows\CurrentVersion\Uninstall\LisCut";

  public static bool Installed { get { return File.Exists(Path.Combine(Target, "CSXS", "manifest.xml")); } }

  public static bool IsPremiere(string name) {
    return name.StartsWith("Adobe Premiere", StringComparison.OrdinalIgnoreCase)
      && name.IndexOf("Rush", StringComparison.OrdinalIgnoreCase) < 0 && name.IndexOf("Elements", StringComparison.OrdinalIgnoreCase) < 0;
  }
  public static List<Process> Premiere() {
    var l = new List<Process>();
    foreach (var p in Process.GetProcesses()) { bool ok = false; try { ok = IsPremiere(p.ProcessName); } catch { } if (ok) l.Add(p); else p.Dispose(); }
    return l;
  }
  /** Zwykłe zamknięcie okna, jak krzyżykiem: Premiere samo zapyta o zapis projektu. Nigdy nie ubijamy procesu. */
  public static void AskToClose() { foreach (var p in Premiere()) { try { p.CloseMainWindow(); } catch { } p.Dispose(); } }

  public static string FindPremiere() {
    try {
      var root = Path.Combine(Environment.GetEnvironmentVariable("ProgramW6432") ?? Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "Adobe");
      if (!Directory.Exists(root)) return null;
      return Directory.GetDirectories(root, "Adobe Premiere*").OrderByDescending(d => d.IndexOf("Beta", StringComparison.OrdinalIgnoreCase) < 0).ThenByDescending(d => d, StringComparer.OrdinalIgnoreCase)
        .SelectMany(d => Directory.GetFiles(d, "Adobe Premiere*.exe")).FirstOrDefault(f => IsPremiere(Path.GetFileNameWithoutExtension(f)));
    } catch { return null; }
  }

  static void Wipe(string dir) { if (Directory.Exists(dir)) Directory.Delete(dir, true); }

  /** Najpierw cały nowy panel obok, dopiero potem zamiana. Przerwana instalacja nie psuje starej wersji. */
  public static void Install(Stream zip, Action<double> progress) {
    string fresh = Path.Combine(Cep, "liscut-nowy"), old = Path.Combine(Cep, "liscut-stary");
    if (!Directory.Exists(Target) && Directory.Exists(old)) Directory.Move(old, Target); // poprzednia próba urwała się w pół zamiany
    Wipe(fresh); Wipe(old);
    Directory.CreateDirectory(fresh);
    string root = Path.GetFullPath(fresh) + Path.DirectorySeparatorChar;
    using (var z = new ZipArchive(zip, ZipArchiveMode.Read)) {
      double all = z.Entries.Sum(e => (double)e.Length), got = 0;
      foreach (var e in z.Entries) {
        string to = Path.GetFullPath(Path.Combine(fresh, e.FullName.Replace('/', Path.DirectorySeparatorChar)));
        if (!to.StartsWith(root, StringComparison.Ordinal)) throw new InvalidDataException(e.FullName);
        if (e.FullName.EndsWith("/")) { Directory.CreateDirectory(to); continue; }
        Directory.CreateDirectory(Path.GetDirectoryName(to));
        using (var i = e.Open()) using (var o = File.Create(to)) i.CopyTo(o);
        got += e.Length; progress(0.9 * got / Math.Max(1, all));
      }
    }
    if (!File.Exists(Path.Combine(fresh, "CSXS", "manifest.xml"))) throw new InvalidDataException("manifest.xml");
    Directory.CreateDirectory(Path.GetDirectoryName(Target));
    bool had = Directory.Exists(Target);
    if (had) Directory.Move(Target, old);
    try { Directory.Move(fresh, Target); }
    catch { if (had && !Directory.Exists(Target)) Directory.Move(old, Target); throw; }
    try { Wipe(old); } catch { }
    try { Wipe(OldName); } catch { }   // LisekCut, poprzednia nazwa. Model i ustawienia przenosi sam panel.
    progress(0.95);
  }

  /** Premiere wczytuje panele bez podpisu Adobe tylko z tym ustawieniem. */
  public static void Allow() {
    for (int v = 11; v <= 15; v++) using (var k = Registry.CurrentUser.CreateSubKey(@"Software\Adobe\CSXS." + v)) k.SetValue("PlayerDebugMode", "1", RegistryValueKind.String);
  }

  /** Wpis w "Zainstalowane aplikacje". Bez niego panel też działa, więc błąd nie przerywa instalacji. */
  public static void Register(string self) {
    try {
      // Nie twórz pustego folderu danych przed przeniesieniem go z LisekCut: wtedy przeniesienie by się nie odbyło
      string before = Path.Combine(Local, "LisekCut");
      if (!Directory.Exists(Data) && Directory.Exists(before)) Directory.Move(before, Data);
      Directory.CreateDirectory(Data);
      if (!string.Equals(Path.GetFullPath(self), Path.GetFullPath(Remover), StringComparison.OrdinalIgnoreCase)) File.Copy(self, Remover, true);
      long size = Directory.GetFiles(Target, "*", SearchOption.AllDirectories).Sum(f => new FileInfo(f).Length) / 1024;
      using (var k = Registry.CurrentUser.CreateSubKey(UninstallKey)) {
        k.SetValue("DisplayName", "LisCut"); k.SetValue("DisplayVersion", Version); k.SetValue("Publisher", "Lisek"); k.SetValue("DisplayIcon", Remover);
        k.SetValue("UninstallString", "\"" + Remover + "\" /uninstall"); k.SetValue("InstallLocation", Target); k.SetValue("URLInfoAbout", "https://github.com/F0rxen999/LisCut");
        k.SetValue("EstimatedSize", (int)size, RegistryValueKind.DWord); k.SetValue("NoModify", 1, RegistryValueKind.DWord); k.SetValue("NoRepair", 1, RegistryValueKind.DWord);
      }
    } catch { }
  }

  public static double DataMb() { try { return Directory.Exists(Data) ? Directory.GetFiles(Data, "*", SearchOption.AllDirectories).Where(f => f != Remover).Sum(f => (double)new FileInfo(f).Length) / 1e6 : 0; } catch { return 0; } }

  public static void Uninstall(bool data) {
    Wipe(Target);
    if (data) Wipe(Data); else try { File.Delete(Remover); } catch { }
    try { Registry.CurrentUser.DeleteSubKeyTree(UninstallKey, false); } catch { }
  }
}

/* ---------- Karta graficzna: ta sama reguła co w panelu (engines.js, strong i pickCard) ---------- */
static class Karta {
  public class Card { public string Name; public double Ram; }
  static bool Is(string s, string re) { return Regex.IsMatch(s, re, RegexOptions.IgnoreCase); }
  static string Plain(string n) { return Regex.Replace(Regex.Replace(n, @"\((R|TM|C)\)", " ", RegexOptions.IgnoreCase), @"\s+", " ").Trim(); }
  public static bool Strong(Card c) {
    string n = Plain(c.Name);
    return (Is(n, @"\bRTX\b|\bGTX (TITAN|9\d\d|1[06]\d\d)|\bTITAN\b|Quadro [PG]V?\d|NVIDIA [AT]\d{3,4}") || Is(n, @"Radeon (RX (?!Vega \d+ Graphics)|Pro W|VII)") || Is(n, @"\bArc (Pro )?[AB]\d{2,3}")) && !(c.Ram > 0 && c.Ram < 1.9e9);
  }
  public static Card Pick(IEnumerable<Card> l) {
    var ok = l.Where(c => Is(c.Name, @"nvidia|geforce|quadro|radeon|\bamd\b|intel") && !Is(c.Name, "virtual|basic|remote|mirage")).ToList();
    return ok.FirstOrDefault(c => Strong(c) && Is(c.Name, "nvidia")) ?? ok.FirstOrDefault(Strong) ?? ok.FirstOrDefault();
  }
  public static string Short(string n) { return Regex.Replace(Regex.Replace(Plain(n), "^(NVIDIA GeForce|NVIDIA|AMD) ", "", RegexOptions.IgnoreCase), " (Graphics|Laptop GPU)$", "", RegexOptions.IgnoreCase); }
  public static Card Find() {
    var l = new List<Card>();
    using (var s = new ManagementObjectSearcher("SELECT Name, AdapterRAM FROM Win32_VideoController"))
      foreach (ManagementObject o in s.Get()) { double r = 0; try { r = Convert.ToDouble(o["AdapterRAM"]); } catch { } string n = o["Name"] as string; if (n != null) l.Add(new Card { Name = n, Ram = r }); }
    return Pick(l);
  }
}

/* ---------- Teksty ---------- */
static class T {
  public static string L = "en";
  static readonly Dictionary<string, string[]> D = new Dictionary<string, string[]> {
    { "new", new[] { "Zainstaluj LisCut @WERSJA@", "Install LisCut @WERSJA@", "LisCut @WERSJA@ installieren" } },
    { "newP", new[] { "Auto cenzura, napisy i watermark prosto w Premiere Pro.", "Auto censor, captions and watermark right inside Premiere Pro.", "Auto-Zensur, Untertitel und Wasserzeichen direkt in Premiere Pro." } },
    { "newS", new[] { "Instalator włączy w Premiere wczytywanie paneli bez podpisu Adobe (PlayerDebugMode). Bez tego LisCut się nie pokaże.", "Setup lets Premiere load panels without an Adobe signature (PlayerDebugMode). LisCut will not show up without it.", "Das Setup erlaubt Premiere, Panels ohne Adobe-Signatur zu laden (PlayerDebugMode). Sonst erscheint LisCut nicht." } },
    { "up", new[] { "Zaktualizuj do @WERSJA@", "Update to @WERSJA@", "Auf @WERSJA@ aktualisieren" } },
    { "upP", new[] { "LisCut już tu jest. Ustawienia, pobrany model mowy i transkrypcje zostaną na miejscu.", "LisCut is already here. Your settings, speech model and transcripts stay in place.", "LisCut ist schon da. Einstellungen, Sprachmodell und Transkripte bleiben erhalten." } },
    { "gpu", new[] { "Wykryta karta: {0}. LisCut będzie na niej liczyć transkrypcję.", "Graphics card found: {0}. LisCut will use it for transcription.", "Erkannte Karte: {0}. LisCut transkribiert damit." } },
    { "cpu", new[] { "Wykryta karta: {0}. Szybszy będzie procesor, więc LisCut go użyje.", "Graphics card found: {0}. The CPU is faster, so LisCut will use that.", "Erkannte Karte: {0}. Der Prozessor ist schneller, also nutzt LisCut ihn." } },
    { "nogpu", new[] { "Nie ma tu osobnej karty graficznej. Transkrypcję policzy procesor.", "No graphics card found. The CPU will do the transcription.", "Keine Grafikkarte gefunden. Der Prozessor übernimmt die Transkription." } },
    { "go", new[] { "Zainstaluj", "Install", "Installieren" } },
    { "goUp", new[] { "Zaktualizuj", "Update", "Aktualisieren" } },
    { "wait", new[] { "Zamknij Premiere Pro", "Close Premiere Pro", "Schließe Premiere Pro" } },
    { "waitP", new[] { "Premiere jest włączone i blokuje instalację. Zapisz projekt i zamknij program. Instalator sam to zauważy.", "Premiere is running and blocks the installation. Save your project and close it. Setup will notice on its own.", "Premiere läuft und blockiert die Installation. Speichere dein Projekt und schließe das Programm. Das Setup merkt es von selbst." } },
    { "waitS", new[] { "Przycisk zamyka Premiere tak jak krzyżyk. Jeśli coś jest niezapisane, Premiere zapyta.", "The button closes Premiere the normal way. If something is unsaved, Premiere will ask.", "Die Taste schließt Premiere ganz normal. Bei ungespeicherten Änderungen fragt Premiere nach." } },
    { "close", new[] { "Zamknij Premiere", "Close Premiere", "Premiere schließen" } },
    { "closing", new[] { "Czekam na Premiere. Zajrzyj do niego, może pyta o zapis projektu.", "Waiting for Premiere. Check its window, it may be asking about saving.", "Warte auf Premiere. Schau ins Fenster, vielleicht fragt es nach dem Speichern." } },
    { "run", new[] { "Instaluję", "Installing", "Installiere" } },
    { "runP", new[] { "Chwila moment.", "Just a moment.", "Einen Moment." } },
    { "done", new[] { "Gotowe", "All set", "Fertig" } },
    { "doneP", new[] { "W Premiere Pro wybierz z górnego menu:\nWindow > Extensions > LisCut", "In Premiere Pro choose from the top menu:\nWindow > Extensions > LisCut", "Wähle in Premiere Pro oben im Menü:\nFenster > Erweiterungen > LisCut" } },
    { "doneS", new[] { "Przy pierwszej analizie LisCut pobierze model mowy.", "The first analysis downloads the speech model.", "Bei der ersten Analyse lädt LisCut das Sprachmodell." } },
    { "open", new[] { "Otwórz Premiere", "Open Premiere", "Premiere öffnen" } },
    { "end", new[] { "Zamknij", "Close", "Schließen" } },
    { "err", new[] { "Nie udało się", "That did not work", "Das hat nicht geklappt" } },
    { "errP", new[] { "Poprzednia wersja, jeśli była, dalej działa. Sprawdź, czy Premiere jest zamknięte, i spróbuj jeszcze raz.", "The previous version, if any, still works. Make sure Premiere is closed and try again.", "Eine frühere Version funktioniert weiterhin. Prüfe, ob Premiere geschlossen ist, und versuche es noch einmal." } },
    { "again", new[] { "Spróbuj ponownie", "Try again", "Erneut versuchen" } },
    { "un", new[] { "Usunąć LisCut?", "Remove LisCut?", "LisCut entfernen?" } },
    { "unP", new[] { "Panel zniknie z Premiere Pro. Twoje projekty i dodane napisy zostaną nietknięte.", "The panel disappears from Premiere Pro. Your projects and added captions stay untouched.", "Das Panel verschwindet aus Premiere Pro. Deine Projekte und Untertitel bleiben unberührt." } },
    { "unD", new[] { "Usuń też model mowy, ustawienia i transkrypcje", "Also remove the speech model, settings and transcripts", "Auch Sprachmodell, Einstellungen und Transkripte löschen" } },
    { "unGo", new[] { "Usuń LisCut", "Remove LisCut", "LisCut entfernen" } },
    { "unRun", new[] { "Usuwam", "Removing", "Entferne" } },
    { "unOk", new[] { "LisCut usunięty", "LisCut removed", "LisCut entfernt" } },
    { "unOkP", new[] { "Dzięki za wspólny montaż.", "Thanks for editing together.", "Danke fürs gemeinsame Schneiden." } }
  };
  public static string S(string k) { return D[k][L == "pl" ? 0 : L == "de" ? 2 : 1]; }
}

/* ---------- Wygląd ---------- */
static class Fnt {
  static readonly PrivateFontCollection C = new PrivateFontCollection();
  static readonly Dictionary<string, FontFamily> F = new Dictionary<string, FontFamily>();
  public static void Load() {
    foreach (var n in new[] { "naglowek", "tekst", "mocny" }) try {
      var b = Res(n + ".ttf"); var p = Marshal.AllocCoTaskMem(b.Length); Marshal.Copy(b, 0, p, b.Length); C.AddMemoryFont(p, b.Length); // pamięć musi żyć tak długo jak czcionka
    } catch { }
    foreach (var f in C.Families) try { if (Good(f)) F[f.Name] = f; } catch { }
  }
  /** Czcionka, której system nie umie zmierzyć, wypada z gry i wchodzi Segoe UI. Inaczej okno dostałoby absurdalne wymiary. */
  static bool Good(FontFamily f) {
    using (var b = new Bitmap(8, 8)) using (var g = Graphics.FromImage(b)) using (var q = new Font(f, 40, FontStyle.Regular, GraphicsUnit.Pixel)) {
      var one = g.MeasureString("LisCut", q); var two = g.MeasureString("LisCut LisCut", q);
      return one.Height > 30 && one.Height < 90 && one.Width > 70 && one.Width < 220 && two.Width > one.Width * 1.6f;
    }
  }
  public static byte[] Res(string n) { using (var s = Assembly.GetExecutingAssembly().GetManifestResourceStream(n)) using (var m = new MemoryStream()) { s.CopyTo(m); return m.ToArray(); } }
  public static bool System; // podgląd na Linuksie: czcionki zainstalowane w systemie
  public static Font Get(string name, float px) {
    try { if (System) return new Font(name, px, FontStyle.Regular, GraphicsUnit.Pixel); FontFamily f; if (F.TryGetValue(name, out f)) return new Font(f, px, FontStyle.Regular, GraphicsUnit.Pixel); } catch { }
    return new Font("Segoe UI", px, name == "LC Onest" ? FontStyle.Regular : FontStyle.Bold, GraphicsUnit.Pixel);
  }
}

class Btn : Button {
  bool over, down; public bool Main, Bare; public float K = 1;
  public Btn() { SetStyle(ControlStyles.UserPaint | ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer, true); FlatStyle = FlatStyle.Flat; FlatAppearance.BorderSize = 0; Cursor = Cursors.Hand; UseCompatibleTextRendering = true; }
  protected override void OnMouseEnter(EventArgs e) { over = true; Invalidate(); base.OnMouseEnter(e); }
  protected override void OnMouseLeave(EventArgs e) { over = down = false; Invalidate(); base.OnMouseLeave(e); }
  protected override void OnMouseDown(MouseEventArgs e) { down = true; Invalidate(); base.OnMouseDown(e); }
  protected override void OnMouseUp(MouseEventArgs e) { down = false; Invalidate(); base.OnMouseUp(e); }
  protected override void OnPaint(PaintEventArgs e) {
    var g = e.Graphics; g.SmoothingMode = SmoothingMode.AntiAlias; g.TextRenderingHint = TextRenderingHint.AntiAlias; g.Clear(Parent.BackColor);
    float m = 3 * K; var r = new RectangleF(m, m, Width - 2 * m - 1, Height - 2 * m - 1);
    using (var p = Draw.Round(r, 10 * K)) {
      Color bg = Main ? (down ? Col.Ruda : over ? Col.Ruda2 : Col.Ruda) : (over ? Col.Futro2 : Bare ? Col.Nora : Col.Futro);
      if (!Enabled) bg = Col.Futro2;
      using (var b = new SolidBrush(bg)) g.FillPath(b, p);
    }
    if (Focused && ShowFocusCues) using (var p = Draw.Round(new RectangleF(1, 1, Width - 3, Height - 3), 12 * K)) using (var pen = new Pen(Col.Lod, 2 * K)) g.DrawPath(pen, p);
    using (var b = new SolidBrush(!Enabled ? Col.Szary : Main ? Col.Nora : Col.Tekst)) using (var f = new StringFormat { Alignment = StringAlignment.Center, LineAlignment = StringAlignment.Center, FormatFlags = StringFormatFlags.NoWrap }) g.DrawString(Text, Font, b, new RectangleF(0, down ? 1 : 0, Width, Height), f);
  }
}

class Chk : CheckBox {
  public float K = 1;
  public Chk() { SetStyle(ControlStyles.UserPaint | ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer, true); Cursor = Cursors.Hand; }
  protected override void OnPaint(PaintEventArgs e) {
    var g = e.Graphics; g.SmoothingMode = SmoothingMode.AntiAlias; g.TextRenderingHint = TextRenderingHint.AntiAlias; g.Clear(Parent.BackColor);
    float s = 20 * K; using (var p = Draw.Round(new RectangleF(2, 2, s, s), 6 * K)) { using (var b = new SolidBrush(Checked ? Col.Ruda : Col.Futro2)) g.FillPath(b, p); if (Focused) using (var pen = new Pen(Col.Lod, 1.6f * K)) g.DrawPath(pen, p); }
    if (Checked) using (var pen = new Pen(Col.Nora, 2.6f * K) { StartCap = LineCap.Round, EndCap = LineCap.Round, LineJoin = LineJoin.Round }) g.DrawLines(pen, new[] { new PointF(2 + s * .26f, 2 + s * .52f), new PointF(2 + s * .44f, 2 + s * .7f), new PointF(2 + s * .76f, 2 + s * .32f) });
    using (var b = new SolidBrush(Col.Tekst)) g.DrawString(Text, Font, b, new RectangleF(s + 12 * K, 1 * K, Width - s - 12 * K, Height));
  }
}

static partial class Draw {
  public static GraphicsPath Round(RectangleF r, float q) { var p = new GraphicsPath(); float d = Math.Min(2 * q, Math.Min(r.Width, r.Height)); p.AddArc(r.X, r.Y, d, d, 180, 90); p.AddArc(r.Right - d, r.Y, d, d, 270, 90); p.AddArc(r.Right - d, r.Bottom - d, d, d, 0, 90); p.AddArc(r.X, r.Bottom - d, d, d, 90, 90); p.CloseFigure(); return p; }
  static GraphicsPath Shape(float[] a) {
    var p = new GraphicsPath(FillMode.Winding); float x = 0, y = 0;
    for (int i = 0; i < a.Length;) {
      int op = (int)a[i++];
      if (op == 0) { p.StartFigure(); x = a[i++]; y = a[i++]; }
      else if (op == 1) { p.AddLine(x, y, a[i], a[i + 1]); x = a[i++]; y = a[i++]; }
      else if (op == 2) { p.AddBezier(x, y, a[i], a[i + 1], a[i + 2], a[i + 3], a[i + 4], a[i + 5]); x = a[i + 4]; y = a[i + 5]; i += 6; }
      else p.CloseFigure();
    }
    return p;
  }
  /** Lis z panelu. eyes: 0 = zwykłe, 1 = śpi, 2 = cieszy się. blink 0..1 przymyka oczy. */
  public static void Fox(Graphics g, float x, float y, float size, int eyes, float blink) {
    var s = g.Save(); g.TranslateTransform(x, y); g.ScaleTransform(size / 64f, size / 64f); g.SmoothingMode = SmoothingMode.AntiAlias;
    using (var a = Shape(Head)) using (var b = new SolidBrush(Col.Ruda)) g.FillPath(b, a);
    using (var a = Shape(Cheeks)) using (var b = new SolidBrush(Col.Snieg)) g.FillPath(b, a);
    using (var a = Shape(Ears)) using (var b = new SolidBrush(Col.Nora)) g.FillPath(b, a);
    using (var pen = new Pen(Col.Nora, 3.4f) { StartCap = LineCap.Round, EndCap = LineCap.Round }) {
      if (eyes == 1) { g.DrawBezier(pen, 17, 33, 19, 36, 23, 36, 25, 33.4f); g.DrawBezier(pen, 47, 33, 45, 36, 41, 36, 39, 33.4f); }
      else if (eyes == 2) { g.DrawBezier(pen, 17, 36, 19, 32, 23, 32, 25, 36); g.DrawBezier(pen, 47, 36, 45, 32, 41, 32, 39, 36); }
      else { float d = 2.5f * (1 - blink); g.DrawLine(pen, 18.5f, 33.5f + 1.2f * blink, 24.5f, 33.5f + 1.2f * blink + d); g.DrawLine(pen, 45.5f, 33.5f + 1.2f * blink, 39.5f, 33.5f + 1.2f * blink + d); }
    }
    g.Restore(s);
  }
  /** Ogon jako pasek postępu: od lewej krawędzi okna, z białą końcówką. */
  public static void Tail(Graphics g, float w, float y, float h, double f, double t) {
    if (f <= 0.001) return;
    float L = (float)(h * 2.2 + (w + h - h * 2.2) * f), tip = h * 2.1f, sway = (float)Math.Sin(t * 5) * h * 0.1f * (f < 1 ? 1 : 0);
    g.SmoothingMode = SmoothingMode.AntiAlias;
    using (var p = new GraphicsPath()) {
      p.AddBezier(-4, y - h * .30f, L * .35f, y - h * .42f, L - tip * 1.6f, y - h * .62f + sway, L - tip * .8f, y - h * .46f + sway);
      p.AddBezier(L - tip * .8f, y - h * .46f + sway, L - tip * .3f, y - h * .36f + sway, L - tip * .1f, y - h * .1f + sway, L, y + sway);
      p.AddBezier(L, y + sway, L - tip * .1f, y + h * .2f + sway, L - tip * .3f, y + h * .42f + sway, L - tip * .8f, y + h * .5f + sway);
      p.AddBezier(L - tip * .8f, y + h * .5f + sway, L - tip * 1.6f, y + h * .62f + sway, L * .35f, y + h * .42f, -4, y + h * .30f);
      p.CloseFigure();
      using (var b = new SolidBrush(Col.Ruda)) g.FillPath(b, p);
      var s = g.Save(); g.SetClip(p, CombineMode.Intersect);
      using (var q = new GraphicsPath()) {
        float x = L - tip; q.AddLines(new[] { new PointF(x + h * .25f, y - h), new PointF(x - h * .12f, y - h * .28f + sway), new PointF(x + h * .22f, y - h * .1f + sway), new PointF(x - h * .12f, y + h * .12f + sway), new PointF(x + h * .22f, y + h * .3f + sway), new PointF(x, y + h), new PointF(L + h, y + h), new PointF(L + h, y - h) }); q.CloseFigure();
        using (var b = new SolidBrush(Col.Snieg)) g.FillPath(b, q);
      }
      g.Restore(s);
    }
  }
}

class Win : Form {
  public string Page = ""; readonly bool un; readonly float K; readonly DateTime t0 = DateTime.Now;
  readonly Label h = new Label(), p = new Label(), s = new Label(); readonly Btn a = new Btn { Main = true }, b = new Btn(); readonly Chk c = new Chk();
  readonly Btn[] lang; readonly Btn bx = new Btn(), bm = new Btn(); readonly System.Windows.Forms.Timer anim = new System.Windows.Forms.Timer { Interval = 33 }, poll = new System.Windows.Forms.Timer { Interval = 700 };
  double want, shown; bool asked; public Karta.Card Card; public bool Looked; string fail = ""; string premiere; Action onA, onB; Point grab; bool drag; public bool Fake; public bool FakeRunning;

  int Z(double v) { return (int)Math.Round(v * K); }
  public Win(bool uninstall) {
    un = uninstall;
    using (var g = Graphics.FromHwnd(IntPtr.Zero)) K = Math.Max(1, g.DpiX / 96f);
    var wa = Screen.PrimaryScreen.WorkingArea; K = Math.Min(K, Math.Min(wa.Width / 720f, wa.Height / 450f));
    AutoScaleMode = AutoScaleMode.None; FormBorderStyle = FormBorderStyle.None; StartPosition = FormStartPosition.CenterScreen; BackColor = Col.Nora; ClientSize = new Size(Z(680), Z(410)); Text = "LisCut @WERSJA@"; DoubleBuffered = true; KeyPreview = true;
    try { Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch { }
    float px = K;
    Set(h, "LC Gabarito", 38 * px, Col.Tekst); Set(p, "LC Onest", 16.5f * px, Col.Tekst); Set(s, "LC Onest", 13 * px, Col.Szary);
    foreach (var q in new[] { a, b }) { q.K = K; q.Font = Fnt.Get("LC Onest Semi", 15.5f * px); Controls.Add(q); }
    c.K = K; c.Font = Fnt.Get("LC Onest", 14 * px); c.Visible = false; Controls.Add(c);
    a.Click += (o, e) => { if (onA != null) onA(); }; b.Click += (o, e) => { if (onB != null) onB(); };
    lang = new[] { "pl", "en", "de" }.Select((l, i) => { var q = new Btn { Bare = true, Text = l.ToUpperInvariant(), Tag = l, K = K, Font = Fnt.Get("LC Onest Semi", 12 * px), Bounds = new Rectangle(Z(262 + i * 42), Z(14), Z(42), Z(32)), TabIndex = 20 + i }; q.Click += (o, e) => { T.L = l; Show(Page); }; Controls.Add(q); return q; }).ToArray();
    Corner(bm, "–", 590, "Minimize", () => WindowState = FormWindowState.Minimized); Corner(bx, "×", 632, "Close", () => Close());
    MouseDown += Grab; MouseMove += Move2; MouseUp += (o, e) => drag = false;
    foreach (var q in new Control[] { h, p, s }) { q.MouseDown += Grab; q.MouseMove += Move2; q.MouseUp += (o, e) => drag = false; }
    anim.Tick += (o, e) => { if (shown < want) shown = Math.Min(want, shown + Math.Max(0.012, (want - shown) * 0.16)); Invalidate(new Rectangle(0, Z(60), Z(246), Z(240))); if (Page == "run" || Page == "done") Invalidate(new Rectangle(0, Z(346), Width, Height - Z(346))); };
    poll.Tick += (o, e) => Check();
    if (!un) Shown += (o, e) => { if (!Fake) new Thread(() => { try { var k = Karta.Find(); BeginInvoke((Action)(() => { Card = k; Looked = true; if (Page == "new") Show(Page); })); } catch { } }) { IsBackground = true }.Start(); };
    FormClosing += (o, e) => { if (Page == "run") e.Cancel = true; };
    KeyDown += (o, e) => { if (e.KeyCode == Keys.Escape) Close(); };
    Start();
  }
  protected override CreateParams CreateParams { get { var q = base.CreateParams; q.ClassStyle |= 0x20000; q.Style |= 0x20000; return q; } } // cień okna i minimalizacja z paska zadań
  void Corner(Btn q, string t, int x, string name, Action f) { q.Text = t; q.K = K; q.Font = Fnt.Get("LC Onest", 20 * K); q.Bounds = new Rectangle(Z(x), Z(12), Z(36), Z(36)); q.Bare = true; q.AccessibleName = name; q.TabIndex = name == "Close" ? 31 : 30; q.Click += (o, e) => f(); Controls.Add(q); }
  void Set(Label l, string f, float px, Color col) { l.UseCompatibleTextRendering = true; l.Font = Fnt.Get(f, px); l.ForeColor = col; l.BackColor = Col.Nora; l.AutoSize = false; Controls.Add(l); }
  void Grab(object o, MouseEventArgs e) { if (e.Button == MouseButtons.Left) { drag = true; grab = new Point(Cursor.Position.X - Left, Cursor.Position.Y - Top); } }
  void Move2(object o, MouseEventArgs e) { if (drag) Location = new Point(Cursor.Position.X - grab.X, Cursor.Position.Y - grab.Y); }

  bool Running() { if (Fake) return FakeRunning; var l = Work.Premiere(); bool r = l.Count > 0; foreach (var q in l) { if (premiere == null) try { premiere = q.MainModule.FileName; } catch { } q.Dispose(); } return r; }
  void Start() { Show(Running() ? "wait" : un ? "un" : "new"); anim.Start(); poll.Start(); }
  void Check() {
    if (Page != "wait" && Page != "new" && Page != "un") return;
    bool r = Running();
    if (Page == "wait" && !r) { asked = false; Show(un ? "un" : "new"); Activate(); }
    else if (Page != "wait" && r) Show("wait");
  }

  /** Tekst układa się z góry na dół według faktycznej wysokości, więc zmieści się każdy język. */
  public void Show(string page) {
    Page = page; bool up = Work.Installed; string H = "", P = "", S = "", A = "", B = ""; onA = onB = null; c.Visible = false;
    if (page == "wait") { H = T.S("wait"); P = T.S("waitP"); S = T.S(asked ? "closing" : "waitS"); A = T.S("close"); onA = () => { asked = true; Work.AskToClose(); Show("wait"); }; }
    if (page == "new") { H = T.S(up ? "up" : "new"); P = T.S(up ? "upP" : "newP"); S = (Looked ? (Card == null ? T.S("nogpu") : string.Format(T.S(Karta.Strong(Card) ? "gpu" : "cpu"), Karta.Short(Card.Name))) + "\n\n" : "") + T.S("newS"); A = T.S(up ? "goUp" : "go"); onA = Go; }
    if (page == "run") { H = T.S(un ? "unRun" : "run"); P = T.S("runP"); }
    if (page == "done") {
      H = T.S(un ? "unOk" : "done"); P = T.S(un ? "unOkP" : "doneP"); S = un ? "" : T.S("doneS");
      string exe = un ? null : premiere ?? Work.FindPremiere();
      if (Fake && !un) exe = "x";
      if (exe != null) { A = T.S("open"); onA = () => { try { Process.Start(new ProcessStartInfo(exe) { UseShellExecute = true, WorkingDirectory = Path.GetDirectoryName(exe) }); } catch { } Close(); }; B = T.S("end"); onB = Close; }
      else { A = T.S("end"); onA = Close; }
    }
    if (page == "err") { H = T.S("err"); P = T.S("errP"); S = fail; A = T.S("again"); onA = Go; B = T.S("end"); onB = Close; }
    if (page == "un") { H = T.S("un"); P = T.S("unP"); A = T.S("unGo"); onA = Go; B = T.S("end"); onB = Close; double mb = Work.DataMb(); c.Text = T.S("unD") + (mb >= 1 ? " (" + (mb >= 1000 ? (mb / 1000).ToString("0.0", CultureInfo.GetCultureInfo(T.L)) + " GB" : Math.Round(mb) + " MB") + ")" : ""); c.Visible = true; }
    int x = Z(256), w = Width - x - Z(44); double y = 84;
    y = Put(h, H, x, y, w) + 10; y = Put(p, P, x, y, w) + 12; y = Put(s, S, x, y, w) + (S == "" ? 4 : 14);
    if (c.Visible) { y += 6; c.Bounds = new Rectangle(x, Z(y), w, Z(44)); y += 54; }
    y = Math.Max(y, 232);
    int bx0 = x - Z(3); foreach (var q in new[] { new { q = a, t = A }, new { q = b, t = B } }) { q.q.Visible = q.t != ""; q.q.Text = q.t; if (q.t == "") continue; int bw; using (var g = CreateGraphics()) bw = (int)g.MeasureString(q.t, q.q.Font).Width + Z(52); q.q.Bounds = new Rectangle(bx0, Z(y), bw, Z(50)); bx0 += bw + Z(6); }
    foreach (var q in lang) { q.ForeColor = Col.Tekst; q.Main = (string)q.Tag == T.L; q.Invalidate(); q.Visible = page != "run"; }
    bx.Visible = page != "run";
    if (a.Visible) { a.Focus(); AcceptButton = a; }
    Invalidate();
  }
  double Put(Label l, string t, int x, double y, int w) {
    l.Text = t; l.Visible = t != ""; if (t == "") return y - 8;
    int hh; using (var g = CreateGraphics()) hh = Math.Max(Z(12), Math.Min(Z(220), (int)Math.Ceiling(g.MeasureString(t, l.Font, w).Height) + Z(3)));
    l.Bounds = new Rectangle(x, Z(y), w, hh); return y + hh / K;
  }

  void Go() {
    if (Running()) { Show("wait"); return; }
    want = shown = 0; Show("run"); bool data = c.Checked;
    new Thread(() => {
      Exception err = null; var began = DateTime.Now;
      try {
        if (un) Work.Uninstall(data);
        else { using (var m = new MemoryStream(Fnt.Res("panel.zip"))) Work.Install(m, f => want = f); Work.Allow(); Work.Register(Application.ExecutablePath); }
        want = 1; while (shown < 1 && (DateTime.Now - began).TotalSeconds < 6) Thread.Sleep(40);
      } catch (Exception e) { err = e; }
      try { BeginInvoke((Action)(() => { if (err != null) { fail = err.Message; want = shown = 0; } Show(err == null ? "done" : "err"); })); } catch { }
    }) { IsBackground = false }.Start();
  }

  public void Pose(double f) { want = shown = f; Invalidate(); }
  protected override void OnPaint(PaintEventArgs e) {
    base.OnPaint(e); var g = e.Graphics; g.SmoothingMode = SmoothingMode.AntiAlias; double t = (DateTime.Now - t0).TotalSeconds;
    bool sleep = Page == "wait"; float breath = (float)Math.Sin(t * (sleep ? 1.4 : 2)) * 1.5f; double bl = t % 4.2; float blink = bl < 0.16 ? (float)Math.Sin(bl / 0.16 * Math.PI) : 0;
    Draw.Fox(g, 46 * K, (104 + breath) * K, 164 * K, sleep ? 1 : Page == "done" && !un ? 2 : 0, blink);
    if (sleep) using (var pen = new Pen(Col.Szary, 3 * K) { StartCap = LineCap.Round, EndCap = LineCap.Round, LineJoin = LineJoin.Round }) for (int i = 0; i < 2; i++) { float z = (float)((t * 0.45 + i * 0.5) % 1), q = (9 + 5 * z) * K, zx = (186 + 26 * z) * K, zy = (112 - 46 * z) * K; pen.Color = Color.FromArgb((int)(220 * Math.Sin(z * Math.PI)), Col.Szary); g.DrawLines(pen, new[] { new PointF(zx, zy), new PointF(zx + q, zy), new PointF(zx, zy + q * 1.1f), new PointF(zx + q, zy + q * 1.1f) }); }
    if (Page == "run" || Page == "done") Draw.Tail(g, Width, 374 * K, 34 * K, Page == "done" ? 1 : shown, t);
  }
}

static class Program {
  [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
  [STAThread] static int Main(string[] args) {
    string l = CultureInfo.CurrentUICulture.TwoLetterISOLanguageName; T.L = l == "pl" || l == "de" ? l : "en";
    bool un = args.Contains("/uninstall");
    try { SetProcessDPIAware(); } catch { }
    if (un && string.Equals(Path.GetFullPath(Application.ExecutablePath), Path.GetFullPath(Work.Remover), StringComparison.OrdinalIgnoreCase)) {
      // Odinstalowanie kasuje także ten plik, więc pracujemy z kopii
      try { string tmp = Path.Combine(Path.GetTempPath(), "LisCut-usun.exe"); File.Copy(Application.ExecutablePath, tmp, true); Process.Start(new ProcessStartInfo(tmp, "/uninstall") { UseShellExecute = false }); return 0; } catch { }
    }
    bool first; using (var m = new Mutex(true, "LisCut-Setup", out first)) {
      if (!first) return 0;
      Application.EnableVisualStyles(); Application.SetCompatibleTextRenderingDefault(true); Fnt.Load();
      Application.Run(new Win(un));
    }
    return 0;
  }
}
