"""Przygotowuje wydanie dla automatycznych aktualizacji.
Użycie (w głównym folderze repo): python3 instalator/wersja.py
Robi pobierz/LisCut-X.zip i pobierz/LisCut-X-Setup.exe z folderu LisCut, a potem wersja.json, który czyta panel.
Krótka lista nowości w trzech językach jest w NOWOSCI niżej. Panele zaktualizują się, gdy te pliki trafią na gałąź main."""
import hashlib, json, os, re, subprocess, sys, zipfile
NOWOSCI = {
    'pl': ['Cisza trafia w słowo także wtedy, gdy transkrypcja pomyli się z czasem.', 'Przycisk Sprawdź niepewne miejsca nad listą przekleństw.', 'Zapisane analizy mierzą się od nowa same, potem kliknij Zastosuj zmiany.'],
    'en': ['Mutes land on the word even when the transcript gets its time wrong.', 'A Check uncertain spots button above the list of swear words.', 'Saved analyses are measured again on their own, then click Apply changes.'],
    'de': ['Die Stille trifft das Wort auch dann, wenn das Transkript die Zeit falsch angibt.', 'Schaltfläche Unsichere Stellen prüfen über der Liste der Schimpfwörter.', 'Gespeicherte Analysen werden automatisch neu gemessen, danach die Änderungen anwenden.'],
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
