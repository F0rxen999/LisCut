"""Przygotowuje wydanie dla automatycznych aktualizacji.
Użycie (w głównym folderze repo): python3 instalator/wersja.py
Robi pobierz/LisCut-X.zip i pobierz/LisCut-X-Setup.exe z folderu LisCut, a potem wersja.json, który czyta panel.
Krótka lista nowości w trzech językach jest w NOWOSCI niżej. Panele zaktualizują się, gdy te pliki trafią na gałąź main."""
import hashlib, json, os, re, subprocess, sys, zipfile
NOWOSCI = {
    'pl': ['Copyright: usuwa muzykę z tła razem z wokalistą i zostawia Twój głos.', 'Zapamiętuje Twój głos i wycisza pozostałe.', 'Przy pierwszym użyciu pobierze 64 MB.'],
    'en': ['Copyright: removes background music together with the singer and keeps your voice.', 'Remembers your voice and mutes the others.', 'Downloads 64 MB the first time you use it.'],
    'de': ['Copyright: entfernt Hintergrundmusik samt Sänger und lässt deine Stimme stehen.', 'Merkt sich deine Stimme und schaltet die anderen stumm.', 'Lädt bei der ersten Nutzung 64 MB herunter.'],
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
