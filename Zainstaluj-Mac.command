#!/bin/bash
cd "$(dirname "$0")" || exit 1
DST="$HOME/Library/Application Support/Adobe/CEP/extensions/com.liscut"
if [ ! -f LisCut/CSXS/manifest.xml ]; then echo "Najpierw rozpakuj całe archiwum ZIP."; exit 1; fi
mkdir -p "$DST" && ditto LisCut "$DST" || { echo "Nie udało się skopiować plików."; exit 1; }
xattr -dr com.apple.quarantine "$DST" 2>/dev/null
for v in 11 12 13 14 15; do defaults write com.adobe.CSXS.$v PlayerDebugMode 1; done
echo "Gotowe. Uruchom ponownie komputer lub wyloguj się, potem w Premiere Pro wybierz Window > Extensions > LisCut"
if [ ! -x /opt/homebrew/bin/whisper-cli ] && [ ! -x /usr/local/bin/whisper-cli ]; then echo "Do transkrypcji na tym komputerze wpisz jeszcze w Terminalu: brew install whisper-cpp"; fi
