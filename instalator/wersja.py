"""Przygotowuje wydanie dla automatycznych aktualizacji.
Użycie (w głównym folderze repo): python3 instalator/wersja.py
Robi pobierz/LisCut-X.zip i pobierz/LisCut-X-Setup.exe z folderu LisCut, a potem wersja.json, który czyta panel.
Krótka lista nowości w trzech językach jest w NOWOSCI niżej. Panele zaktualizują się, gdy te pliki trafią na gałąź main."""
import hashlib, json, os, re, subprocess, sys, zipfile
NOWOSCI = {
    'pl': ['Dokładniejsza cenzura: panel słyszy poszczególne głoski i wycisza sam środek słowa.', 'Nowy wygląd panelu i prostszy edytor napisów.', 'Własne presety napisów i przycisk Analizuj ponownie.'],
    'en': ['More accurate censoring: the panel hears individual sounds and mutes only the middle of the word.', 'A new look for the panel and a simpler caption editor.', 'Your own caption presets and an Analyze again button.'],
    'de': ['Genauere Zensur: Das Panel hört einzelne Laute und schaltet nur die Wortmitte stumm.', 'Neues Aussehen des Panels und ein einfacherer Untertitel-Editor.', 'Eigene Untertitel-Presets und die Schaltfläche Erneut analysieren.'],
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
