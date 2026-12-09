"""Przygotowuje wydanie dla automatycznych aktualizacji.
Użycie (w głównym folderze repo): python3 instalator/wersja.py
Robi pobierz/LisCut-X.zip i pobierz/LisCut-X-Setup.exe z folderu LisCut, a potem wersja.json, który czyta panel.
Krótka lista nowości w trzech językach jest w NOWOSCI niżej. Panele zaktualizują się, gdy te pliki trafią na gałąź main."""
import hashlib, json, os, re, subprocess, sys, zipfile
NOWOSCI = {
    'pl': ['Krótki lub długi film zmienisz w gotowych napisach, bez nowej analizy.', 'Aktualizacje sprawdzane także w trakcie pracy.', 'Nowe od 1.3: Copyright usuwa muzykę z tła i zostawia Twój głos.'],
    'en': ['Switch between short and long video in finished captions, without a new analysis.', 'Updates are also checked while you work.', 'New since 1.3: Copyright removes background music and keeps your voice.'],
    'de': ['Kurzes oder langes Video lässt sich in fertigen Untertiteln wechseln, ohne neue Analyse.', 'Updates werden auch während der Arbeit geprüft.', 'Neu seit 1.3: Copyright entfernt Hintergrundmusik und lässt deine Stimme stehen.'],
}
v = re.search(r'ExtensionBundleVersion="([\d.]+)"', open('LisCut/CSXS/manifest.xml', encoding='utf8').read()).group(1)
v = re.sub(r'^(\d+\.\d+)\.0$', r'\1', v)
os.makedirs('pobierz', exist_ok=True)
name = 'LisCut-%s.zip' % v
with zipfile.ZipFile('pobierz/' + name, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for f in ('INSTRUKCJA.txt', 'Zainstaluj-Windows.bat', 'Zainstaluj-Mac.command'):
        z.write(f)
    for root, dirs, files in os.walk('LisCut'):
        dirs.sort()
        for f in sorted(files):
            if not f.startswith('.'):
                z.write(os.path.join(root, f))
subprocess.check_call(['bash', 'instalator/buduj.sh', 'LisCut', 'pobierz/LisCut-%s-Setup.exe' % v])
b = open('pobierz/' + name, 'rb').read()
json.dump({'version': v, 'zip': name, 'sha256': hashlib.sha256(b).hexdigest(), 'size': len(b), 'notes': NOWOSCI}, open('wersja.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print('wersja.json:', v, len(b))
