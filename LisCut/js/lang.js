/* LisCut – słownik panelu: polski | angielski | niemiecki, po jednym wpisie w linii. */
(function () {
  'use strict';
  var T = `
LisCut|LisCut|LisCut
Wróć do menu|Back to menu|Zurück zum Menü
Watermark|Watermark|Wasserzeichen
Ustawienia|Settings|Einstellungen
Rodzaj filmu|Type of video|Art des Videos
Krótki film|Short video|Kurzes Video
Długi film|Long video|Langes Video
Zakres|Range|Bereich
In–Out|In–Out|In–Out
Zaznaczone klipy|Selected clips|Ausgewählte Clips
Cała sekwencja|Whole sequence|Ganze Sequenz
Język mowy|Spoken language|Gesprochene Sprache
Polski|Polish|Polnisch
Angielski|English|Englisch
Niemiecki|German|Deutsch
Analizuj|Analyze|Analysieren
Zamknij|Close|Schließen
Wybrane słowo|Selected word|Ausgewähltes Wort
Odsłuch|Listen|Anhören
Cofnij|Undo|Rückgängig
Odtwórz|Play|Abspielen
Inne sposoby zapisu|Other ways to save|Andere Speicherarten
Więcej|More|Mehr
Dodaj na oś czasu|Add to timeline|Zur Timeline hinzufügen
Otwórz sekwencję na osi czasu.|Open a sequence in the timeline.|Öffne eine Sequenz in der Timeline.
Auto cenzura|Auto censor|Auto-Zensur
Znajduje przekleństwa i wycisza środek słowa.|Finds swear words and mutes the middle of each one.|Findet Schimpfwörter und schaltet die Wortmitte stumm.
Napisy|Captions|Untertitel
Animowane napisy do krótkich i długich filmów.|Animated captions for short and long videos.|Animierte Untertitel für kurze und lange Videos.
Wkrótce|Coming soon|Demnächst
Tylko te ścieżki zostaną przeanalizowane i wyciszone|Only these tracks are analyzed and muted|Nur diese Spuren werden analysiert und stummgeschaltet
Głos na ścieżkach|Voice on tracks|Stimme auf Spuren
Wycisz środek przekleństwa, zostaw początek i koniec|Mute the middle of a swear word, keep the start and the end|Wortmitte stumm, Anfang und Ende bleiben
Ustaw In i Out na osi czasu albo zaznacz klipy, potem kliknij Analizuj. Zobaczysz listę znalezionych słów i całą transkrypcję. Montaż zostaje nietknięty, zmienia się tylko głośność.|Set In and Out in the timeline or select clips, then click Analyze. You will see the words it found and the full transcript. Your edit stays untouched, only the volume changes.|Setze In und Out in der Timeline oder wähle Clips aus und klicke auf Analysieren. Du siehst die gefundenen Wörter und das ganze Transkript. Dein Schnitt bleibt unverändert, nur die Lautstärke ändert sich.
Wróć|Back|Zurück
Wybierz swoje logo|Choose your logo|Wähle dein Logo
Najlepiej PNG z przezroczystym tłem. Trafi od razu w prawy górny róg i na środek na dole. Potem możesz dać w każde miejsce inny obraz.|A PNG with a transparent background works best. It goes straight to the top right corner and the bottom center. You can then use a different image in each spot.|Am besten ein PNG mit transparentem Hintergrund. Es landet gleich oben rechts und unten in der Mitte. Danach kannst du an jeder Stelle ein anderes Bild nehmen.
Z komputera|From computer|Vom Computer
Z projektu|From project|Aus dem Projekt
Gotowe miejsca|Preset positions|Feste Positionen
Lewy górny róg|Top left|Oben links
Prawy górny róg|Top right|Oben rechts
Środek na dole|Bottom center|Unten Mitte
Dodaj własne miejsce|Add custom spot|Eigene Position
Przeciągnij logo myszką. Róg ramki zmienia wielkość, strzałki przesuwają o 1 piksel.|Drag the logo with the mouse. The corner of the frame changes its size, arrow keys move it by 1 pixel.|Zieh das Logo mit der Maus. Die Ecke des Rahmens ändert die Größe, die Pfeiltasten verschieben um 1 Pixel.
Wielkość|Size|Größe
Widoczność|Opacity|Deckkraft
Odstęp od krawędzi|Distance from edge|Abstand zum Rand
Mniej|Less|Weniger
Gdzie go wstawić|Where to place it|Wo einfügen
Wybrany fragment|Selected range|Gewählter Bereich
Dodawaj automatycznie|Add automatically|Automatisch hinzufügen
Razem z wyciszeniem przekleństw i z napisami.|Together with muting and captions.|Zusammen mit dem Stummschalten und den Untertiteln.
Usuń to logo|Remove this logo|Dieses Logo entfernen
Zdejmij z osi czasu|Remove from timeline|Aus der Timeline entfernen
Watermark dodany|Watermark added|Wasserzeichen hinzugefügt
Zaktualizuj watermark|Update watermark|Wasserzeichen aktualisieren
Obraz z projektu|Image from project|Bild aus dem Projekt
W projekcie nie ma jeszcze obrazów. Zaimportuj logo do Premiere albo wybierz plik z komputera.|There are no images in the project yet. Import your logo into Premiere or choose a file from your computer.|Im Projekt gibt es noch keine Bilder. Importiere dein Logo in Premiere oder wähle eine Datei vom Computer.
Watermark jest już na osi czasu.|The watermark is already in the timeline.|Das Wasserzeichen ist schon in der Timeline.
Watermark zdjęty z osi czasu.|Watermark removed from the timeline.|Wasserzeichen aus der Timeline entfernt.
Najpierw wybierz obraz.|Choose an image first.|Wähle zuerst ein Bild.
Nie udało się wczytać obrazu watermarka.|The watermark image could not be loaded.|Das Wasserzeichenbild konnte nicht geladen werden.
Ten obraz jest całkiem przezroczysty.|This image is completely transparent.|Dieses Bild ist komplett transparent.
Ten format nie jest obsługiwany. Użyj PNG, JPG, WEBP, GIF, BMP albo SVG.|This format is not supported. Use PNG, JPG, WEBP, GIF, BMP or SVG.|Dieses Format wird nicht unterstützt. Nimm PNG, JPG, WEBP, GIF, BMP oder SVG.
Premiere nie zaimportowało obrazu watermarka.|Premiere did not import the watermark image.|Premiere hat das Wasserzeichenbild nicht importiert.
Premiere nie wstawiło watermarka. Obraz czeka w projekcie, w koszu LisCut.|Premiere did not place the watermark. The image is in your project, in the LisCut bin.|Premiere hat das Wasserzeichen nicht eingefügt. Das Bild liegt im Projekt in der Ablage LisCut.
Przygotowuję transkrypcję|Preparing the transcription|Transkription wird vorbereitet
Przerwij|Cancel|Abbrechen
Pobieram dźwięk z osi czasu|Getting the audio from the timeline|Audio wird aus der Timeline geholt
Premiere na chwilę się zatrzyma|Premiere will pause for a moment|Premiere hält kurz an
Wczytuję dźwięk|Loading the audio|Audio wird geladen
Słucham i spisuję|Listening and transcribing|Hört zu und schreibt mit
Pobieram program do transkrypcji|Downloading the transcription engine|Transkriptionsprogramm wird geladen
Pobieram model mowy|Downloading the speech model|Sprachmodell wird geladen
Pobieram program do renderowania|Downloading the renderer|Renderprogramm wird geladen
Przekleństwa|Swear words|Schimpfwörter
nic do wyciszenia|nothing to mute|nichts stummzuschalten
Dopisz swoje słowo lub zwrot|Add your own word or phrase|Eigenes Wort oder Ausdruck
Dopisz słowo|Add a word|Wort hinzufügen
Dodaj|Add|Hinzufügen
Przejdź do kolejnego miejsca|Go to the next spot|Zur nächsten Stelle
Kliknij litery, żeby zmienić, która część słowa ma zniknąć.|Click the letters to change which part of the word disappears.|Klicke auf die Buchstaben, um zu ändern, welcher Teil des Wortes verschwindet.
Nie słychać tu przekleństw. Dopisz własne słowo albo kliknij je w transkrypcji.|No swear words here. Add your own word or click one in the transcript.|Hier gibt es keine Schimpfwörter. Füge ein eigenes Wort hinzu oder klicke eines im Transkript an.
Transkrypcja|Transcript|Transkript
kliknij słowo, żeby je wykreślić lub przywrócić|click a word to cross it out or bring it back|klicke ein Wort an, um es zu streichen oder zurückzuholen
Odtwórz od tego miejsca|Play from here|Ab hier abspielen
Wycisz|Mute|Stummschalten
Wyciszone|Muted|Stummgeschaltet
Zastosuj zmiany|Apply changes|Änderungen anwenden
Analizuj ponownie|Analyze again|Erneut analysieren
Posłuchaj|Listen|Anhören
Wycisz całe słowo|Mute the whole word|Ganzes Wort stumm
Pokaż na osi czasu|Show in timeline|In Timeline zeigen
Przywróć automatyczne|Back to automatic|Zurück zu automatisch
Zatrzymaj|Stop|Stopp
Cofnięto. Głośność klipów jest taka jak przed wyciszeniem.|Undone. The clip volume is the same as before muting.|Rückgängig gemacht. Die Lautstärke ist wie vor dem Stummschalten.
Wszystkie wyciszenia usunięte.|All mutes removed.|Alle Stummschaltungen entfernt.
Kliknij, żeby zmienić|Click to change|Zum Ändern klicken
z odmianą|all forms|alle Formen
dokładnie tak|exact word|genau so
z odmianą, nie pada|all forms, not heard here|alle Formen, kommt nicht vor
dokładnie tak, nie pada|exact word, not heard here|genau so, kommt nicht vor
Gotowe|Done|Fertig
Język panelu|Panel language|Sprache des Panels
Na tym komputerze|On this computer|Auf diesem Computer
Za darmo i bez internetu. Nagranie nigdzie nie jest wysyłane.|Free and offline. Your recording is not sent anywhere.|Kostenlos und ohne Internet. Deine Aufnahme wird nirgendwohin gesendet.
ElevenLabs|ElevenLabs|ElevenLabs
Groq|Groq|Groq
Podaje czas każdej litery, więc tnie najdokładniej. Płatne, wysyła dźwięk do ElevenLabs.|Gives the timing of every letter, so it cuts most precisely. Paid, sends the audio to ElevenLabs.|Liefert die Zeit jedes Buchstabens und schneidet am genauesten. Kostenpflichtig, sendet das Audio an ElevenLabs.
Bardzo szybkie, z darmowym limitem. Wysyła dźwięk do Groq.|Very fast, with a free allowance. Sends the audio to Groq.|Sehr schnell, mit Gratiskontingent. Sendet das Audio an Groq.
Model|Model|Modell
Licz na karcie graficznej|Use the graphics card|Grafikkarte verwenden
Dużo szybciej niż na procesorze. NVIDIA, AMD albo Intel.|Much faster than the CPU. NVIDIA, AMD or Intel.|Viel schneller als der Prozessor. NVIDIA, AMD oder Intel.
Nowa obsługa karty graficznej|New graphics card support|Neue Grafikkarten-Unterstützung
Mowę spisze karta zamiast procesora. Model, który już masz, zostaje. Trzeba jednorazowo pobrać|The card will transcribe instead of the CPU. The model you already have stays. One-time download:|Die Karte transkribiert statt des Prozessors. Dein vorhandenes Modell bleibt. Einmaliger Download:
Ta karta może być wolniejsza od procesora.|This card may be slower than the CPU.|Diese Karte kann langsamer sein als der Prozessor.
Licz zawsze na procesorze|Always use the CPU|Immer den Prozessor nutzen
Którą ścieżkę ocenzurować|Which track to censor|Welche Spur zensieren
Z której ścieżki spisać mowę|Which track to transcribe|Welche Spur transkribieren
Kliknij, żeby włączyć lub wyłączyć ścieżkę. Dwuklik zostawia tylko ją.|Click to turn a track on or off. Double-click keeps only that one.|Klicken schaltet eine Spur ein oder aus. Doppelklick lässt nur diese aktiv.
wyciszona|muted|stumm
Ścieżka watermarka|Watermark track|Spur für das Wasserzeichen
Automatycznie|Automatic|Automatisch
pierwsza wolna nad filmem|first free one above the video|erste freie über dem Film
Nowa ścieżka|New track|Neue Spur
na samej górze|at the very top|ganz oben
zablokowana|locked|gesperrt
zajęta|in use|belegt
wolna|free|frei
zasłonią ją klipy wyżej|clips above will cover it|Clips darüber verdecken sie
Na wybranej ścieżce już coś leży w tym fragmencie. Wybierz inną ścieżkę dla watermarka.|There is already something on the chosen track in this part. Choose another track for the watermark.|Auf der gewählten Spur liegt in diesem Abschnitt schon etwas. Wähle eine andere Spur für das Wasserzeichen.
Wybrana ścieżka jest zablokowana. Odblokuj ją albo wybierz inną dla watermarka.|The chosen track is locked. Unlock it or choose another one for the watermark.|Die gewählte Spur ist gesperrt. Entsperre sie oder wähle eine andere für das Wasserzeichen.
Zaznaczone ścieżki są inne niż przy analizie.|The selected tracks differ from the analysis.|Die gewählten Spuren sind andere als bei der Analyse.
Wycisz na zaznaczonych|Mute on the selected ones|Auf den gewählten stummschalten
Karta zaczęła liczyć, ale przerwała z błędem. Szczegóły są w dzienniku.|The card started but stopped with an error. Details are in the log.|Die Karte hat begonnen, aber mit einem Fehler abgebrochen. Details stehen im Protokoll.
Karta źle zapisuje mowę, więc lepiej policzy procesor.|The card gets the speech wrong, so the CPU will do better.|Die Karte erkennt die Sprache falsch, der Prozessor ist besser.
Składam film z napisami|Assembling the caption video|Untertitelvideo wird zusammengesetzt
Obraz w każdym miejscu|Image in each spot|Bild an jeder Stelle
Własne miejsce|Custom spot|Eigene Stelle
Aktualizacje|Updates|Aktualisierungen
Aktualizuj automatycznie|Update automatically|Automatisch aktualisieren
Przy włączeniu panel sprawdza na GitHubie, czy jest nowsza wersja.|When it opens, the panel checks GitHub for a newer version.|Beim Öffnen prüft das Panel auf GitHub, ob es eine neuere Version gibt.
Sprawdź teraz|Check now|Jetzt prüfen
Sprawdzam.|Checking.|Wird geprüft.
Co nowego|What's new|Was ist neu
Zaktualizuj|Update|Aktualisieren
Wczytaj teraz|Load now|Jetzt laden
Pobierz ręcznie|Download manually|Manuell herunterladen
Poczekaj, aż panel skończy pracę.|Wait until the panel has finished.|Warte, bis das Panel fertig ist.
Uruchom ponownie Premiere, żeby dokończyć.|Restart Premiere to finish.|Starte Premiere neu, um abzuschließen.
Nie udało się odczytać numeru najnowszej wersji.|Could not read the latest version number.|Die neueste Versionsnummer konnte nicht gelesen werden.
Paczka z nową wersją jest niepełna.|The package with the new version is incomplete.|Das Paket mit der neuen Version ist unvollständig.
Windows nie pozwala zmienić plików panelu. Pobierz instalator i uruchom go ręcznie.|Windows does not allow changing the panel files. Download the installer and run it yourself.|Windows erlaubt keine Änderung der Panel-Dateien. Lade das Installationsprogramm und starte es selbst.
Anuluj|Cancel|Abbrechen
Zapisz|Save|Speichern
Nowa analiza nagrania|New analysis of the recording|Neue Analyse der Aufnahme
Ustaw zakres, ścieżkę i język, potem kliknij Analizuj ponownie. Wygląd napisów zostanie. Twoje poprawki tekstu zastąpi nowa transkrypcja.|Set the range, track and language, then click Analyze again. The look of your captions stays. The new transcript replaces your text edits.|Wähle Bereich, Spur und Sprache und klicke auf Erneut analysieren. Der Look der Untertitel bleibt. Das neue Transkript ersetzt deine Textkorrekturen.
Wróć do obecnych napisów|Back to current captions|Zurück zu den aktuellen Untertiteln
Który fragment|Which part|Welcher Abschnitt
W jakim języku mówisz|Which language you speak|Welche Sprache du sprichst
Inny zapis|Other formats|Andere Formate
Wróć do obecnego wyniku|Back to the current result|Zurück zum aktuellen Ergebnis
Wygląd napisów zostanie. Twoje poprawki tekstu zastąpi nowa transkrypcja.|The look of your captions stays. The new transcript replaces your text edits.|Der Look der Untertitel bleibt. Das neue Transkript ersetzt deine Textkorrekturen.
Nowa transkrypcja zastąpi obecną listę słów.|The new transcript replaces the current list of words.|Das neue Transkript ersetzt die aktuelle Wortliste.
Montaż zostaje nietknięty, zmienia się tylko głośność.|Your edit stays untouched, only the volume changes.|Dein Schnitt bleibt unverändert, nur die Lautstärke ändert sich.
Kliknij słowo, żeby je wykreślić lub przywrócić.|Click a word to mute or restore it.|Klicke ein Wort an, um es stummzuschalten oder wiederherzustellen.
Po kilka dużych słów, na Shorts i TikTok.|A few big words at a time, for Shorts and TikTok.|Wenige große Wörter auf einmal, für Shorts und TikTok.
Spokojne napisy na dole kadru.|Calm captions at the bottom of the frame.|Ruhige Untertitel am unteren Bildrand.
Albo Twój preset|Or your preset|Oder dein Preset
Ścieżka, zakres i odstęp|Track, range and margin|Spur, Bereich und Abstand
Twoje logo w rogach kadru, na całym filmie.|Your logo in the corners, over the whole video.|Dein Logo in den Ecken, über das ganze Video.
Panel|Panel|Panel
Sprawdź niepewne miejsca|Check uncertain spots|Unsichere Stellen prüfen
To słowo słabo słychać, więc cięcie może być obok. Posłuchaj i w razie czego przesuń krawędzie.|This word is hard to hear, so the cut may be off. Listen and drag the edges if needed.|Dieses Wort ist schlecht zu hören, der Schnitt kann danebenliegen. Hör rein und verschiebe bei Bedarf die Ränder.
Copyright|Copyright|Copyright
Copyright: usuwanie muzyki|Copyright: music removal|Copyright: Musik entfernen
Usuwa muzykę z tła i zostawia Twój głos.|Removes background music and keeps your voice.|Entfernt Hintergrundmusik und lässt deine Stimme stehen.
Usuń muzykę|Remove music|Musik entfernen
Usuń muzykę, zostaw swój głos|Remove the music, keep your voice|Musik raus, deine Stimme bleibt
Znika podkład razem z wokalistą. Oryginał zostaje na osi czasu, tylko wyciszony.|The beat goes away together with the singer. The original stays on the timeline, just muted.|Der Beat verschwindet samt Sänger. Das Original bleibt auf der Timeline, nur stumm.
Na której ścieżce słychać muzykę|Which track has the music|Auf welcher Spur ist die Musik
Czyj głos zostawić|Whose voice to keep|Wessen Stimme bleibt
Tylko mój|Only mine|Nur meine
Każdego, kto mówi|Everyone who speaks|Alle, die sprechen
Znika muzyka i śpiew. Zostają wszyscy, którzy mówią.|Music and singing go away. Everyone who speaks stays.|Musik und Gesang verschwinden. Alle, die sprechen, bleiben.
Twój głos jest zapamiętany.|Your voice is remembered.|Deine Stimme ist gespeichert.
Zapomnij|Forget it|Vergessen
Głos zapomniany.|Voice forgotten.|Stimme gelöscht.
Za Ciebie uznam osobę, która mówi najwięcej. Potem możesz zapamiętać swój głos.|The person who speaks the most counts as you. You can save your voice afterwards.|Wer am meisten spricht, gilt als du. Danach kannst du deine Stimme speichern.
na osi czasu|on the timeline|auf der Timeline
nie wstawiony|not inserted|nicht eingefügt
Usuń ten fragment z listy|Remove this part from the list|Diesen Abschnitt aus der Liste entfernen
Inny fragment|Another part|Anderer Abschnitt
Usuwanie muzyki działa na razie tylko w Windows.|Music removal only works on Windows for now.|Das Entfernen von Musik geht vorerst nur unter Windows.
Zaznacz najwyżej godzinę naraz.|Select one hour at most at a time.|Wähle höchstens eine Stunde auf einmal.
Wybierz ścieżkę z oryginalnym dźwiękiem.|Choose the track with the original audio.|Wähle die Spur mit dem Originalton.
Przygotowuję usuwanie muzyki|Preparing music removal|Entfernen der Musik wird vorbereitet
Przygotowuję program do usuwania muzyki|Preparing the music removal program|Programm zum Entfernen der Musik wird vorbereitet
Pobieram program do usuwania muzyki|Downloading the music removal program|Programm zum Entfernen der Musik wird geladen
Oddzielam głos od muzyki|Separating the voice from the music|Stimme wird von der Musik getrennt
Tylko za pierwszym razem|Only the first time|Nur beim ersten Mal
Nie słyszę tu zapamiętanego głosu, więc wszystko jest wyciszone. Zaznacz na liście, co ma zostać.|The saved voice is not heard here, so everything is muted. Pick what stays in the list.|Die gespeicherte Stimme ist hier nicht zu hören, deshalb ist alles stumm. Wähle in der Liste, was bleibt.
Przed|Before|Vorher
Po|After|Nachher
Miejsce odsłuchu|Playback position|Wiedergabeposition
Zostawiłem osobę, która mówi tu najwięcej. Jeśli to Ty, zapamiętam Twój głos na następne razy.|I kept the person who speaks the most here. If that is you, I can remember your voice for next time.|Geblieben ist, wer hier am meisten spricht. Wenn du das bist, merke ich mir deine Stimme fürs nächste Mal.
Zapamiętaj mój głos|Remember my voice|Meine Stimme merken
Głos zapamiętany na tym komputerze. Od teraz szukam właśnie Ciebie.|Voice saved on this computer. From now on I look for you.|Stimme auf diesem Computer gespeichert. Ab jetzt suche ich genau dich.
Inne głosy|Other voices|Andere Stimmen
Wokalista albo ktoś inny. Włącz, jeśli to jednak Ty.|A singer or someone else. Switch it on if it is you after all.|Ein Sänger oder jemand anderes. Schalte es ein, wenn du es doch bist.
Zostaw ten głos|Keep this voice|Diese Stimme behalten
Posłuchaj oryginału|Listen to the original|Original anhören
zostaje|stays|bleibt
wyciszone|muted|stumm
Poza Tobą nikogo tu nie słychać.|Nobody but you is heard here.|Außer dir ist hier niemand zu hören.
Znika muzyka i śpiew w tle. Wokal bez podkładu może miejscami zostać.|Background music and singing go away. Vocals without a beat may stay in places.|Musik und Gesang im Hintergrund verschwinden. Gesang ohne Beat kann stellenweise bleiben.
Wstaw na oś czasu|Insert on the timeline|In die Timeline einfügen
Wstawione|Inserted|Eingefügt
Dźwięk tego fragmentu nie jest już zapisany. Żeby coś zmienić, usuń z niego muzykę jeszcze raz.|The audio of this part is no longer saved. To change something, remove the music again.|Der Ton dieses Abschnitts ist nicht mehr gespeichert. Um etwas zu ändern, entferne die Musik noch einmal.
Masz otwartą inną sekwencję niż ta, z której pochodzi ten fragment.|A different sequence is open than the one this part comes from.|Es ist eine andere Sequenz offen als die, aus der dieser Abschnitt stammt.
Montaż zmienił się od usuwania muzyki, więc głos może się rozjechać z obrazem.|The edit has changed since the music was removed, so the voice may be out of sync.|Der Schnitt hat sich seit dem Entfernen der Musik geändert, die Stimme kann asynchron sein.
Wstaw mimo to|Insert anyway|Trotzdem einfügen
Składam czysty głos|Building the clean voice|Saubere Stimme wird erstellt
Nie wstawiłem czystego głosu, bo oryginał dalej byłby słyszalny.|The clean voice was not inserted, because the original would still be heard.|Die saubere Stimme wurde nicht eingefügt, weil das Original weiter zu hören wäre.
Zastąpił wcześniejszy fragment, który na niego zachodził.|It replaced an earlier part that overlapped it.|Sie ersetzt einen früheren Abschnitt, der sich damit überschnitt.
Premiere nie zaimportowało pliku z dźwiękiem.|Premiere did not import the audio file.|Premiere hat die Audiodatei nicht importiert.
Premiere nie dodało nowej ścieżki audio. Dodaj pustą ścieżkę stereo i spróbuj ponownie.|Premiere did not add a new audio track. Add an empty stereo track and try again.|Premiere hat keine neue Audiospur hinzugefügt. Füge eine leere Stereospur hinzu und versuche es erneut.
Premiere nie wstawiło dźwięku. Plik czeka w projekcie, w koszu LisCut. Możesz go przeciągnąć na oś czasu.|Premiere did not insert the audio. The file is in the project, in the LisCut bin. You can drag it onto the timeline.|Premiere hat den Ton nicht eingefügt. Die Datei liegt im Projekt in der Ablage LisCut. Du kannst sie auf die Timeline ziehen.
Cofnięto. Oryginalny dźwięk gra jak wcześniej.|Undone. The original audio plays as before.|Rückgängig gemacht. Der Originalton läuft wie vorher.
Program do usuwania muzyki zatrzymał się z błędem. Szczegóły są w dzienniku.|The music removal program stopped with an error. Details are in the log.|Das Programm zum Entfernen der Musik wurde mit einem Fehler beendet. Details stehen im Protokoll.
Nie mogę zapisać pliku z dźwiękiem na dysku.|The audio file cannot be saved to disk.|Die Audiodatei kann nicht gespeichert werden.
Twoje presety|Your presets|Deine Presets
Zarządzaj|Manage|Verwalten
Wczytaj z pliku|Load from file|Aus Datei laden
Zapisz ten wygląd|Save this look|Diesen Look speichern
Zapisz zmiany|Save changes|Änderungen speichern
Zapisz preset|Save preset|Preset speichern
Zapisz jako preset|Save as preset|Als Preset speichern
Zapamięta cały wygląd: styl, kolory, położenie, wielkość, liczbę słów, interpunkcję i cenzurę. Następne napisy zrobisz jednym kliknięciem.|It remembers the whole look: style, colors, position, size, number of words, punctuation and censoring. Your next captions take one click.|Merkt sich den ganzen Look: Stil, Farben, Position, Größe, Wortzahl, Satzzeichen und Zensur. Die nächsten Untertitel machst du mit einem Klick.
Zapisz zmiany w tym presecie|Save changes to this preset|Änderungen in diesem Preset speichern
Albo jako nowy|Or as a new one|Oder als neues
Nazwa, na przykład Shorty|Name, for example Shorts|Name, zum Beispiel Shorts
Nazwa presetu|Preset name|Preset-Name
Preset zaktualizowany.|Preset updated.|Preset aktualisiert.
Preset zapisany. Znajdziesz go też na starcie napisów.|Preset saved. You will also find it when you start captions.|Preset gespeichert. Du findest es auch beim Start der Untertitel.
Preset usunięty.|Preset removed.|Preset entfernt.
Preset wczytany.|Preset loaded.|Preset geladen.
Przywróć|Restore|Wiederherstellen
Usuń preset|Remove preset|Preset entfernen
Zapisz do pliku|Save to file|In Datei speichern
Plik z presetem możesz wysłać komuś innemu z LisCut.|You can send the preset file to someone else who uses LisCut.|Die Preset-Datei kannst du anderen mit LisCut schicken.
To nie jest plik z presetem LisCut.|This is not a LisCut preset file.|Das ist keine LisCut-Preset-Datei.
Używa czcionki, której nie ma w LisCut. Jeśli nie masz jej na komputerze, napisy będą wyglądać inaczej.|It uses a font that is not in LisCut. If you do not have it on your computer, the captions will look different.|Es nutzt eine Schrift, die nicht in LisCut ist. Wenn sie auf deinem Computer fehlt, sehen die Untertitel anders aus.
Wygląd z presetu:|Look from preset:|Look aus dem Preset:
Kliknij Zrób napisy. Zanim cokolwiek trafi do Premiere, poprawisz tekst i wybierzesz wygląd.|Click Make captions. You can fix the text and choose a look before anything reaches Premiere.|Klicke auf Untertitel erstellen. Bevor etwas in Premiere landet, kannst du Text und Look anpassen.
Zmień ścieżkę lub język|Change track or language|Spur oder Sprache ändern
Zwiń|Collapse|Einklappen
Opcje podglądu|Preview options|Vorschauoptionen
Wylosuj styl|Random style|Zufälliger Stil
Opcje tekstu|Text options|Textoptionen
Kategoria stylów|Style category|Stilkategorie
Kolor tekstu|Text color|Textfarbe
Więcej kolorów|More colors|Mehr Farben
Przejście koloru|Gradient|Farbverlauf
Sprawdź kartę|Check the card|Karte prüfen
Pokaż dziennik|Show log|Protokoll zeigen
Przycisk niżej pokaże, czy karta naprawdę liczy.|The button below shows whether the card really does the work.|Die Taste unten zeigt, ob die Karte wirklich rechnet.
Sprawdzam kartę. Za pierwszym razem potrwa to dłużej.|Checking the card. The first time takes longer.|Karte wird geprüft. Beim ersten Mal dauert es länger.
Pobieram obsługę karty graficznej|Downloading graphics card support|Grafikkarten-Unterstützung wird geladen
Na karcie zabrakło wolnej pamięci. Zamknij inne programy używające karty albo wybierz lżejszy model.|The card ran out of free memory. Close other programs that use it or choose a lighter model.|Auf der Karte war zu wenig Speicher frei. Schließe andere Programme, die sie nutzen, oder wähle ein leichteres Modell.
Sterownik karty przerwał obliczenia. Zaktualizuj go i spróbuj ponownie.|The card driver stopped the work. Update it and try again.|Der Kartentreiber hat die Berechnung abgebrochen. Aktualisiere ihn und versuche es erneut.
Karta nie dała rady, liczy procesor|The card gave up, the CPU takes over|Karte hat aufgegeben, der Prozessor übernimmt
Karta policzyła tylko część nagrania, resztę procesor.|The card did only part of the recording, the CPU did the rest.|Die Karte hat nur einen Teil berechnet, den Rest der Prozessor.
Program nie widzi karty. Zaktualizuj sterownik karty graficznej i uruchom ponownie komputer.|The program cannot see the card. Update the graphics driver and restart the computer.|Das Programm erkennt die Karte nicht. Aktualisiere den Grafiktreiber und starte den Computer neu.
Cenzura|Censoring|Zensur
Wyciszaj też łagodne słowa|Also mute mild words|Auch milde Wörter stummschalten
Na przykład kurde, cholera, debil, frajer.|For example damn, crap, hell, idiot.|Zum Beispiel Mist, verdammt, Idiot, Trottel.
Ile zostaje z pierwszej wyciszanej samogłoski|How much of the first muted vowel stays|Wie viel vom ersten stummen Vokal bleibt
Przy 50% z „kurwa” słychać „ku” ucięte w połowie „u” i końcowe „a”. Przy 0% zostaje samo „k” i „a”.|At 50% “fucking” keeps “fu”, cut off halfway through the “u”, and the ending. At 0% only the “f” and the ending stay.|Bei 50 % bleibt von „Scheiße“ das „Sche“, mitten im Vokal abgeschnitten, und das Ende. Bei 0 % bleiben nur „Sch“ und das Ende.
Dopasowuję cięcia do głosu|Matching the cuts to the voice|Schnitte werden an die Stimme angepasst
Zapas ciszy z każdej strony|Extra silence on each side|Zusätzliche Stille auf jeder Seite
Zwiększ, jeśli wciąż słychać kawałek wyciętych liter.|Increase it if you can still hear part of the removed letters.|Erhöhe den Wert, wenn noch ein Stück der entfernten Buchstaben zu hören ist.
Eksport dźwięku|Audio export|Audioexport
Preset WAV dobierany automatycznie z Premiere.|The WAV preset is picked automatically from Premiere.|Die WAV-Vorgabe wird automatisch aus Premiere gewählt.
Wskaż własny preset|Choose your own preset|Eigene Vorgabe wählen
Wróć do automatycznego|Back to automatic|Zurück zu automatisch
Wskaż preset|Choose preset|Vorgabe wählen
Preset zapisany.|Preset saved.|Vorgabe gespeichert.
Klucz API ElevenLabs|ElevenLabs API key|ElevenLabs-API-Schlüssel
Klucz API Groq|Groq API key|Groq-API-Schlüssel
Skąd go wziąć?|Where do I get it?|Wo bekomme ich ihn?
Zapisuje się tylko na tym komputerze.|Saved only on this computer.|Wird nur auf diesem Computer gespeichert.
Szybszy silnik transkrypcji|Faster transcription engine|Schnellere Transkription
Pierwsze uruchomienie|First start|Erster Start
Ta wersja spisuje mowę znacznie szybciej. Model, który już masz, zostaje. Trzeba jednorazowo pobrać|This version transcribes much faster. The model you already have stays. One-time download:|Diese Version transkribiert viel schneller. Dein vorhandenes Modell bleibt. Einmaliger Download:
LisCut spisuje mowę na Twoim komputerze, bez wysyłania nagrań w sieć. Trzeba jednorazowo pobrać|LisCut transcribes speech on your computer, without sending recordings online. One-time download:|LisCut transkribiert auf deinem Computer, ohne Aufnahmen ins Netz zu senden. Einmaliger Download:
Najszybciej. Bez tego liczy procesor.|Fastest option. Without it the CPU does the work.|Am schnellsten. Sonst rechnet der Prozessor.
Pobierz i zacznij|Download and start|Laden und starten
Wolę usługę online z kluczem API|I prefer an online service with an API key|Ich nehme lieber einen Onlinedienst mit API-Schlüssel
Zrób napisy|Make captions|Untertitel erstellen
Jaki film robisz?|What are you making?|Was für ein Video machst du?
Shorts, Reels, TikTok. Po kilka dużych słów naraz.|Shorts, Reels, TikTok. A few big words at a time.|Shorts, Reels, TikTok. Wenige große Wörter auf einmal.
Zwykły odcinek. Spokojne napisy na dole, do dwóch linijek.|A regular video. Calm captions at the bottom, up to two lines.|Ein normales Video. Ruhige Untertitel unten, bis zu zwei Zeilen.
Napisy do krótkiego filmu|Captions for a short video|Untertitel für ein kurzes Video
Napisy do długiego filmu|Captions for a long video|Untertitel für ein langes Video
Wybierz fragment osi czasu i kliknij Zrób napisy. Zanim cokolwiek trafi do Premiere, poprawisz tekst i wybierzesz wygląd.|Choose a part of the timeline and click Make captions. You can fix the text and pick a look before anything goes into Premiere.|Wähle einen Teil der Timeline und klicke auf Untertitel erstellen. Du kannst Text und Aussehen anpassen, bevor etwas in Premiere landet.
Zmień rodzaj filmu|Change the type of video|Art des Videos ändern
Użyłem gotowej transkrypcji tego fragmentu.|Used the existing transcript of this range.|Das vorhandene Transkript dieses Bereichs wurde verwendet.
Użyj klatki spod głowicy w Premiere jako tła podglądu|Use the frame under the Premiere playhead as the preview background|Bild unter dem Premiere-Abspielkopf als Hintergrund der Vorschau nehmen
Klatka z Premiere|Frame from Premiere|Bild aus Premiere
Nowe napisy|New captions|Neue Untertitel
Tekst|Text|Text
Styl|Style|Stil
Dopasuj|Adjust|Anpassen
Powiększ|Zoom in|Vergrößern
Cały kadr|Full frame|Ganzes Bild
Słów naraz|Words at a time|Wörter auf einmal
Liter w napisie|Letters per caption|Zeichen pro Untertitel
Interpunkcja|Punctuation|Satzzeichen
Cenzura przekleństw|Censor swear words|Schimpfwörter zensieren
Cenzura przekleństw w tekście|Censor swear words in the text|Schimpfwörter im Text zensieren
Brak|None|Keine
Zamień wszędzie słowo|Replace this word everywhere|Wort überall ersetzen
Słowo do zamiany|Word to replace|Zu ersetzendes Wort
na|with|durch
Nowe słowo|New word|Neues Wort
Zamień|Replace|Ersetzen
Nie ma takiego słowa w napisach.|That word is not in the captions.|Dieses Wort kommt in den Untertiteln nicht vor.
Odtwórz od tego napisu|Play from this caption|Ab diesem Untertitel abspielen
Usuń napis|Delete caption|Untertitel löschen
Enter dzieli napis w miejscu kursora. Backspace na początku łączy go z poprzednim.|Enter splits the caption at the cursor. Backspace at the start joins it with the previous one.|Enter teilt den Untertitel am Cursor. Rücktaste am Anfang verbindet ihn mit dem vorherigen.
Wyróżnij|Highlight|Betonen
Ocenzuruj|Censor|Zensieren
Szukaj stylu|Search styles|Stil suchen
Nie ma takiego stylu.|No such style.|Kein solcher Stil.
Usuń styl|Delete style|Stil löschen
Losuj|Surprise me|Zufall
Ulubione|Favorites|Favoriten
Ulubiony|Favorite|Favorit
Moje|Mine|Meine
Popularne|Popular|Beliebt
Karaoke|Karaoke|Karaoke
Pudełka|Boxes|Boxen
3D|3D|3D
Neon|Neon|Neon
Gaming|Gaming|Gaming
Komiks|Comic|Comic
Retro|Retro|Retro
Filmowe|Film|Film
Czyste|Clean|Schlicht
Eleganckie|Elegant|Elegant
Odręczne|Handwritten|Handschrift
Zabawne|Fun|Lustig
Horror|Horror|Horror
Technika|Tech|Technik
Do długich|For long videos|Für lange Videos
Wszystkie|All|Alle
Zmień coś w zakładce Dopasuj i zapisz jako swój styl. Pojawi się tutaj.|Change something in Adjust and save it as your own style. It will show up here.|Ändere etwas unter Anpassen und speichere es als eigenen Stil. Er erscheint dann hier.
Kliknij gwiazdkę przy stylu, żeby go tu dodać.|Click the star on a style to add it here.|Klicke auf den Stern bei einem Stil, um ihn hier abzulegen.
Litery|Letters|Buchstaben
Czcionka|Font|Schriftart
Grubość|Weight|Stärke
Cienka|Light|Dünn
Zwykła|Regular|Normal
Średnia|Medium|Mittel
Półgruba|Semibold|Halbfett
Gruba|Bold|Fett
Bardzo gruba|Extra bold|Extrafett
Najgrubsza|Black|Schwarz
Rozmiar|Size|Größe
Odstęp liter|Letter spacing|Zeichenabstand
Pochylenie|Slant|Neigung
Same wielkie litery|All caps|Nur Großbuchstaben
Kolory|Colors|Farben
Kolor|Color|Farbe
Barwa|Hue|Farbton
Nasycenie|Saturation|Sättigung
Jasność|Lightness|Helligkeit
Kod koloru|Color code|Farbcode
przejście do|fade to|Verlauf zu
Mówione słowo|Spoken word|Gesprochenes Wort
Bez ruchu|No motion|Keine Bewegung
Podskok skali|Scale pop|Aufspringen
Skok|Jump|Sprung
Uniesienie|Lift|Anheben
Przechył|Tilt|Kippen
Cios|Punch|Schlag
Wstrząs|Jolt|Ruck
Powiększenie słowa|Word zoom|Wort vergrößern
Wyróżnione słowa|Highlighted words|Betonte Wörter
Efekty|Effects|Effekte
Obrys|Outline|Kontur
Drugi obrys|Second outline|Zweite Kontur
Cień|Shadow|Schatten
Poświata|Glow|Leuchten
Głębia 3D|3D depth|3D-Tiefe
Tło|Background|Hintergrund
Rodzaj|Type|Art
Pasek pod linijką|Bar behind each line|Balken hinter jeder Zeile
Jedno pudełko|One box|Eine Box
Pudełko na słowo|Box per word|Box pro Wort
Pod mówionym słowem|Behind the spoken word|Hinter dem gesprochenen Wort
Zaokrąglenie|Roundness|Rundung
Animacja|Animation|Animation
Wejście|Entrance|Einblenden
Pojawienie|Fade in|Erscheinen
Pop|Pop|Pop
Odbicie|Bounce|Abprallen
Guma|Elastic|Gummi
Pieczątka|Stamp|Stempel
Przybliżenie|Zoom|Zoom
Z dołu|From below|Von unten
Z góry|From above|Von oben
Z lewej|From the left|Von links
Z prawej|From the right|Von rechts
Obrót|Spin|Drehung
Przerzut|Flip|Umklappen
Klapka|Flap|Klappe
Rozciągnięcie|Stretch|Dehnen
Wyostrzenie|Focus|Scharfstellen
Wysunięcie|Rise|Aufsteigen
Odsłonięcie|Reveal|Aufdecken
Huśtawka|Swing|Schaukel
Turlanie|Roll|Rollen
Poślizg|Skid|Rutschen
Z rozsypki|Scatter|Zusammenfliegen
Zapłon neonu|Neon start|Neonzündung
Uderzenie|Impact|Aufprall
Co się pojawia|What appears|Was erscheint
Cały napis naraz|Whole caption at once|Ganzer Untertitel
Litera po literze|Letter by letter|Buchstabe für Buchstabe
Czas wejścia|Entrance time|Einblenddauer
Ruch w trakcie|Motion while shown|Bewegung währenddessen
Fala|Wave|Welle
Unoszenie|Float|Schweben
Puls|Pulse|Puls
Kołysanie|Sway|Wiegen
Drżenie|Tremble|Zittern
Rysowane|Hand-drawn|Gezeichnet
Migotanie|Flicker|Flackern
Zakłócenia|Interference|Störung
Wyjście|Exit|Ausblenden
Zniknięcie|Fade out|Verschwinden
Skurczenie|Shrink|Schrumpfen
W górę|Up|Nach oben
W dół|Down|Nach unten
Powiększenie|Grow|Vergrößern
Rozmycie|Blur|Weichzeichnen
Zamknięcie|Fold|Zuklappen
Odjazd|Drive off|Wegfahren
Położenie|Position|Position
Wysokość|Height|Höhe
Szerokość|Width|Breite
Mój styl|My style|Mein Stil
Nazwa stylu|Style name|Name des Stils
Zapisz jako mój styl|Save as my style|Als meinen Stil speichern
Szukaj czcionki|Search fonts|Schriftart suchen
Dodaj z pliku|Add from file|Aus Datei hinzufügen
Z pliku|From file|Aus Datei
W zestawie LisCut|Included with LisCut|In LisCut enthalten
Z Twojego komputera|On your computer|Auf deinem Computer
Nie ma takiej czcionki.|No such font.|Keine solche Schriftart.
Zwykłe napisy Premiere|Regular Premiere captions|Normale Premiere-Untertitel
Trafią na ścieżkę napisów. Edytujesz je w Premiere, ale bez animacji i stylów LisCut.|They go to the caption track. You edit them in Premiere, but without LisCut animations and styles.|Sie kommen auf die Untertitelspur. Du bearbeitest sie in Premiere, aber ohne Animationen und Stile von LisCut.
Plik SRT|SRT file|SRT-Datei
Do wgrania na YouTube. Zapisze się obok projektu.|For uploading to YouTube. Saved next to your project.|Zum Hochladen auf YouTube. Wird neben dem Projekt gespeichert.
Usuń napisy z osi czasu|Remove captions from the timeline|Untertitel aus der Timeline entfernen
Tekst i styl zostają w LisCut.|The text and style stay in LisCut.|Text und Stil bleiben in LisCut.
Napisy usunięte z osi czasu.|Captions removed from the timeline.|Untertitel aus der Timeline entfernt.
Napisy są na ścieżce napisów Premiere.|The captions are on the Premiere caption track.|Die Untertitel sind auf der Untertitelspur von Premiere.
Rysuję napisy|Drawing the captions|Untertitel werden gezeichnet
Wstawiam na oś czasu|Adding to the timeline|Wird in die Timeline eingefügt
Napisy dodane|Captions added|Untertitel hinzugefügt
Zaktualizuj napisy|Update captions|Untertitel aktualisieren
Zacząć od nowa? Poprawki tekstu w tych napisach przepadną. Napisy na osi czasu zostaną.|Start over? Your text fixes in these captions will be lost. Captions in the timeline will stay.|Neu anfangen? Deine Textkorrekturen gehen verloren. Untertitel in der Timeline bleiben.
Zacznij od nowa|Start over|Neu anfangen
Dodaj mimo to|Add anyway|Trotzdem hinzufügen
Wycisz mimo to|Mute anyway|Trotzdem stummschalten
Zaznacz klipy z dźwiękiem na osi czasu.|Select clips with audio in the timeline.|Wähle Clips mit Ton in der Timeline aus.
Sekwencja jest pusta.|The sequence is empty.|Die Sequenz ist leer.
bez In i Out, biorę całość|no In and Out, using all of it|kein In und Out, alles wird genommen
Otwórz sekwencję na osi czasu i spróbuj ponownie.|Open a sequence in the timeline and try again.|Öffne eine Sequenz in der Timeline und versuche es noch einmal.
Wklej klucz API albo wybierz transkrypcję na tym komputerze.|Paste an API key or choose transcription on this computer.|Füge einen API-Schlüssel ein oder wähle die Transkription auf diesem Computer.
Na Macu zainstaluj najpierw Whisper. Otwórz Terminal i wpisz: brew install whisper-cpp|On a Mac, install Whisper first. Open Terminal and type: brew install whisper-cpp|Auf dem Mac installiere zuerst Whisper. Öffne das Terminal und gib ein: brew install whisper-cpp
Na Macu zainstaluj najpierw Whisper: otwórz Terminal i wpisz  brew install whisper-cpp|On a Mac, install Whisper first. Open Terminal and type: brew install whisper-cpp|Auf dem Mac installiere zuerst Whisper. Öffne das Terminal und gib ein: brew install whisper-cpp
W tym fragmencie nie słychać mowy. Sprawdź zakres i wybrane ścieżki.|There is no speech in this range. Check the range and the selected tracks.|In diesem Bereich ist keine Sprache zu hören. Prüfe den Bereich und die gewählten Spuren.
Nie widzę w Premiere presetu WAV. Wskaż dowolny preset eksportu WAV (plik .epr).|No WAV preset was found in Premiere. Choose any WAV export preset (an .epr file).|In Premiere wurde keine WAV-Vorgabe gefunden. Wähle eine beliebige WAV-Exportvorgabe (.epr-Datei).
Ten preset zawiera obraz albo nie ma dźwięku. Wybierz preset samego WAV.|This preset contains video or has no audio. Choose a WAV-only preset.|Diese Vorgabe enthält Video oder keinen Ton. Wähle eine reine WAV-Vorgabe.
Masz otwartą inną sekwencję niż ta z analizy. Przełącz się na właściwą i spróbuj ponownie.|The open sequence is not the one you analyzed. Switch to the right one and try again.|Geöffnet ist eine andere Sequenz als die analysierte. Wechsle zur richtigen und versuche es noch einmal.
Masz otwartą inną sekwencję niż ta, do której powstały napisy.|The open sequence is not the one these captions were made for.|Geöffnet ist eine andere Sequenz als die, für die diese Untertitel gemacht wurden.
Montaż zmienił się od analizy, więc cięcia mogą trafić w złe miejsca.|The edit has changed since the analysis, so the mutes may land in the wrong places.|Der Schnitt hat sich seit der Analyse geändert, die Stummschaltungen könnten falsch sitzen.
Montaż zmienił się od transkrypcji, więc napisy mogą się rozjechać z głosem.|The edit has changed since the transcription, so the captions may be out of sync.|Der Schnitt hat sich seit der Transkription geändert, die Untertitel könnten nicht mehr passen.
Przełącz się na sekwencję, w której wyciszono słowa.|Switch to the sequence where the words were muted.|Wechsle zur Sequenz, in der die Wörter stummgeschaltet wurden.
Część miejsc nie leży na żadnym klipie.|Some spots are not on any clip.|Einige Stellen liegen auf keinem Clip.
Premiere nie oddało klatki. Podgląd zostaje na zwykłym tle.|Premiere did not return a frame. The preview keeps the plain background.|Premiere hat kein Bild geliefert. Die Vorschau behält den einfachen Hintergrund.
Tego pliku nie da się wczytać jako czcionki.|This file cannot be loaded as a font.|Diese Datei kann nicht als Schriftart geladen werden.
Nie mogę odczytać ścieżki tego pliku. Zainstaluj czcionkę w systemie, a pojawi się na liście.|The path of this file cannot be read. Install the font in your system and it will show up in the list.|Der Pfad dieser Datei ist nicht lesbar. Installiere die Schriftart im System, dann erscheint sie in der Liste.
Premiere nie zaimportowało pliku z napisami.|Premiere did not import the caption file.|Premiere hat die Untertiteldatei nicht importiert.
Premiere nie dodało nowej ścieżki wideo. Dodaj pustą ścieżkę na górze i spróbuj ponownie.|Premiere did not add a new video track. Add an empty track at the top and try again.|Premiere hat keine neue Videospur angelegt. Füge oben eine leere Spur hinzu und versuche es noch einmal.
Premiere nie wstawiło napisów. Plik czeka w projekcie, w koszu LisCut. Możesz go przeciągnąć na oś czasu.|Premiere did not place the captions. The file is in your project, in the LisCut bin. You can drag it to the timeline.|Premiere hat die Untertitel nicht eingefügt. Die Datei liegt im Projekt in der Ablage LisCut. Du kannst sie in die Timeline ziehen.
Ta wersja Premiere nie przyjęła napisów automatycznie. Plik SRT jest w projekcie, w koszu LisCut. Przeciągnij go na oś czasu.|This version of Premiere did not accept the captions automatically. The SRT file is in your project, in the LisCut bin. Drag it to the timeline.|Diese Premiere-Version hat die Untertitel nicht automatisch angenommen. Die SRT-Datei liegt im Projekt in der Ablage LisCut. Zieh sie in die Timeline.
Premiere nie odpowiedziało na polecenie. Zamknij i otwórz panel LisCut.|Premiere did not respond. Close and reopen the LisCut panel.|Premiere hat nicht geantwortet. Schließe das LisCut-Panel und öffne es neu.
Panel nie ma dostępu do Node. Uruchom instalator jeszcze raz i zrestartuj Premiere.|The panel has no access to Node. Run the installer again and restart Premiere.|Das Panel hat keinen Zugriff auf Node. Starte den Installer noch einmal und dann Premiere neu.
Granice słów są mniej dokładne niż zwykle. Sprawdź cięcia odsłuchem.|Word timing is less precise than usual. Check the mutes by listening.|Die Wortgrenzen sind ungenauer als sonst. Prüfe die Stellen durch Anhören.
Karta graficzna nie zadziałała, więc policzył to procesor.|The graphics card did not work, so the CPU did the job.|Die Grafikkarte hat nicht funktioniert, also hat der Prozessor gerechnet.
Ten procesor jest za stary dla lokalnej transkrypcji. Wybierz w ustawieniach usługę online.|This CPU is too old for local transcription. Choose an online service in the settings.|Dieser Prozessor ist zu alt für die lokale Transkription. Wähle in den Einstellungen einen Onlinedienst.
Brakuje bibliotek Microsoft Visual C++. Zainstaluj "Visual C++ Redistributable x64" ze strony Microsoftu i spróbuj ponownie.|Microsoft Visual C++ libraries are missing. Install "Visual C++ Redistributable x64" from Microsoft and try again.|Microsoft-Visual-C++-Bibliotheken fehlen. Installiere "Visual C++ Redistributable x64" von Microsoft und versuche es noch einmal.
Brak połączenia z internetem. Sprawdź sieć i spróbuj ponownie.|No internet connection. Check your network and try again.|Keine Internetverbindung. Prüfe dein Netzwerk und versuche es noch einmal.
Połączenie zostało przerwane. Sprawdź sieć i spróbuj ponownie.|The connection was interrupted. Check your network and try again.|Die Verbindung wurde unterbrochen. Prüfe dein Netzwerk und versuche es noch einmal.
Serwer nie odpowiada. Sprawdź sieć i spróbuj ponownie.|The server is not responding. Check your network and try again.|Der Server antwortet nicht. Prüfe dein Netzwerk und versuche es noch einmal.
Nie udało się potwierdzić certyfikatu serwera. Najczęściej winny jest antywirus sprawdzający połączenia HTTPS.|The server certificate could not be verified. The usual cause is antivirus software that scans HTTPS connections.|Das Serverzertifikat konnte nicht bestätigt werden. Meist liegt es an einem Virenscanner, der HTTPS-Verbindungen prüft.
Połączenie przerwane. Kliknij jeszcze raz, a pobieranie ruszy od tego miejsca.|Connection lost. Click again and the download continues from here.|Verbindung unterbrochen. Klicke noch einmal, der Download geht hier weiter.
Połączenie przerwane.|Connection lost.|Verbindung unterbrochen.
Pobrano niepełny plik. Kliknij jeszcze raz, a pobieranie ruszy od tego miejsca.|The download is incomplete. Click again and it continues from here.|Der Download ist unvollständig. Klicke noch einmal, er geht hier weiter.
Pobrany plik jest uszkodzony. Spróbuj ponownie.|The downloaded file is damaged. Try again.|Die geladene Datei ist beschädigt. Versuche es noch einmal.
Brak miejsca na dysku.|The disk is full.|Kein Speicherplatz mehr.
Za dużo przekierowań.|Too many redirects.|Zu viele Weiterleitungen.
Whisper nie zapisał wyniku.|Whisper did not save a result.|Whisper hat kein Ergebnis gespeichert.
Nie mogę zapisać pliku z napisami na dysku.|The caption file cannot be saved to disk.|Die Untertiteldatei kann nicht gespeichert werden.
Nie udało się przygotować programu do renderowania.|The renderer could not be set up.|Das Renderprogramm konnte nicht eingerichtet werden.
Renderowanie przerwane.|Rendering stopped.|Rendern abgebrochen.
Ten system nie jest obsługiwany.|This system is not supported.|Dieses System wird nicht unterstützt.
To nie jest plik WAV.|This is not a WAV file.|Das ist keine WAV-Datei.
Plik WAV nie zawiera dźwięku.|The WAV file contains no audio.|Die WAV-Datei enthält keinen Ton.
Uszkodzony plik WAV (brak nagłówka formatu).|Damaged WAV file (no format header).|Beschädigte WAV-Datei (Formatkopf fehlt).
Nieobsługiwany format WAV. Wybierz preset PCM.|Unsupported WAV format. Choose a PCM preset.|WAV-Format nicht unterstützt. Wähle eine PCM-Vorgabe.
Uszkodzone archiwum ZIP.|Damaged ZIP archive.|Beschädigtes ZIP-Archiv.
Niebezpieczna ścieżka w archiwum.|Unsafe path in the archive.|Unsicherer Pfad im Archiv.
Żółty strzał|Yellow hit|Gelber Treffer
Zielony strzał|Green hit|Grüner Treffer
Czerwony alarm|Red alert|Roter Alarm
Błękitny strzał|Blue hit|Blauer Treffer
Trzy kolory|Three colors|Drei Farben
Wielki Anton|Big Anton|Großer Anton
Gruby biały|Bold white|Fettes Weiß
Słowo po słowie|Word by word|Wort für Wort
Fioletowy klocek|Purple block|Lila Block
Czerwony klocek|Red block|Roter Block
Cytrynowy klocek|Lemon block|Zitronenblock
Delikatny biały|Soft white|Sanftes Weiß
Miękki pop|Soft pop|Weicher Pop
Złoty nagłówek|Golden headline|Goldene Schlagzeile
Ogień|Fire|Feuer
Lód|Ice|Eis
Miętowy|Mint|Minze
Cukierkowy róż|Candy pink|Bonbonrosa
Poranny vlog|Morning vlog|Morgenvlog
Pomarańczowy lis|Orange fox|Orangener Fuchs
Klasyczne karaoke|Classic karaoke|Klassisches Karaoke
Błękitna fala|Blue wave|Blaue Welle
Różowa fala|Pink wave|Rosa Welle
Odkrywanie|Uncover|Enthüllung
Zielony ślad|Green trail|Grüne Spur
Podkreślenie|Underline|Unterstrichen
Gruba kreska|Thick line|Dicker Strich
Zakreślacz|Highlighter|Textmarker
Zakreślacz mięta|Mint highlighter|Textmarker Minze
Skaczące słowa|Jumping words|Springende Wörter
Świetlny ślad|Light trail|Lichtspur
Złote karaoke|Golden karaoke|Goldenes Karaoke
Czarny pasek|Black bar|Schwarzer Balken
Biały pasek|White bar|Weißer Balken
Karteczki|Sticky notes|Klebezettel
Klocki|Blocks|Bausteine
Przyciski|Buttons|Tasten
Czerwony baner|Red banner|Rotes Banner
Żółta taśma|Yellow tape|Gelbes Band
Fioletowa chmurka|Purple cloud|Lila Wolke
Szklana tafla|Glass pane|Glasscheibe
Ramka|Frame|Rahmen
Papierowy skrawek|Paper scrap|Papierschnipsel
Etykiety|Labels|Etiketten
Neonowa ramka|Neon frame|Neonrahmen
Wiadomości|News|Nachrichten
Dymek|Speech bubble|Sprechblase
Żółta bryła|Yellow solid|Gelber Klotz
Niebieska bryła|Blue solid|Blauer Klotz
Czerwona bryła|Red solid|Roter Klotz
Zielona bryła|Green solid|Grüner Klotz
Biały blok|White slab|Weißer Quader
Długi cień|Long shadow|Langer Schatten
Złoto|Gold|Gold
Chrom|Chrome|Chrom
Różowe złoto|Rose gold|Roségold
Pączek|Donut|Donut
Galaretka|Jelly|Wackelpudding
Klocki izometryczne|Isometric blocks|Isometrische Blöcke
Plakat filmowy|Movie poster|Filmplakat
Fioletowa wieża|Purple tower|Lila Turm
Różowy neon|Pink neon|Rosa Neon
Błękitny neon|Blue neon|Blaues Neon
Zielony neon|Green neon|Grünes Neon
Bar nocny|Night bar|Nachtbar
Fioletowa noc|Purple night|Lila Nacht
Laser|Laser|Laser
Kwas|Acid|Säure
Elektryczny|Electric|Elektrisch
Pusty neon|Hollow neon|Hohles Neon
Zachód w Miami|Miami sunset|Sonnenuntergang in Miami
Zorza|Aurora|Polarlicht
Bohater|Hero|Held
Piksele|Pixels|Pixel
Automat do gier|Arcade|Spielautomat
Konsola 8-bit|8-bit console|8-Bit-Konsole
Strzelanka|Shooter|Shooter
Wyścig|Race|Rennen
Pełny gaz|Full throttle|Vollgas
Kosmiczna flota|Space fleet|Raumflotte
Tajna baza|Secret base|Geheimbasis
Legendarny łup|Legendary loot|Legendäre Beute
Combo|Combo|Combo
Klocki budowniczego|Builder blocks|Baumeisterblöcke
Arena|Arena|Arena
Bum!|Boom!|Bumm!
Kropki|Dots|Punkte
Superbohater|Superhero|Superheld
Zły charakter|Villain|Bösewicht
Kreskówka|Cartoon|Zeichentrick
Manga|Manga|Manga
Balon|Balloon|Ballon
Karton|Cardboard|Pappe
Szalony naukowiec|Mad scientist|Verrückter Professor
Pasiak|Stripes|Streifen
Niedzielny poranek|Sunday morning|Sonntagmorgen
Kaseta VHS|VHS tape|VHS-Kassette
Lata 80.|The 80s|Die 80er
Synthwave|Synthwave|Synthwave
Disco|Disco|Disco
Lata 70.|The 70s|Die 70er
Letnia plaża|Summer beach|Sommerstrand
Paski zachodu|Sunset stripes|Abendrot-Streifen
Stary western|Old western|Alter Western
Szyld z miasteczka|Small-town sign|Kleinstadtschild
Bungee świetlne|Marquee lights|Leuchtreklame
Maszyna do pisania|Typewriter|Schreibmaschine
Kino nieme|Silent film|Stummfilm
Kinowe|Cinematic|Kino
Klasyczne filmowe|Classic film|Klassischer Film
Żółte kinowe|Cinema yellow|Kinogelb
Serialowe|TV series|Serie
Dokument|Documentary|Dokumentarfilm
Zwiastun|Trailer|Trailer
Epicki|Epic|Episch
Thriller|Thriller|Thriller
Wywiad|Interview|Interview
Telewizyjne|Television|Fernsehen
Kosmiczna saga|Space saga|Weltraumsaga
Napisy na dole|Lower captions|Untertitel unten
Prosty biały|Plain white|Schlichtes Weiß
Prosty czarny|Plain black|Schlichtes Schwarz
Cichy|Quiet|Leise
Nowoczesny|Modern|Modern
Wąski|Narrow|Schmal
Wysoki|Tall|Hoch
Geometryczny|Geometric|Geometrisch
Sam kontur|Outline only|Nur Kontur
Szeroki|Wide|Breit
Programista|Programmer|Programmierer
Duże litery|Big letters|Große Buchstaben
Magazyn|Magazine|Magazin
Okładka|Cover|Titelseite
Ślubny|Wedding|Hochzeit
Złoty podpis|Golden signature|Goldene Unterschrift
Butik|Boutique|Boutique
Perfumy|Perfume|Parfüm
Poezja|Poetry|Poesie
Art déco|Art deco|Art déco
Ozdobny|Ornate|Verziert
Pamiętnik|Diary|Tagebuch
Flamaster|Marker pen|Filzstift
Kreda|Chalk|Kreide
Szkicownik|Sketchbook|Skizzenbuch
Szkolna ławka|School desk|Schulbank
Notatka|Note|Notiz
Pędzel|Brush|Pinsel
Sprej|Spray paint|Sprühfarbe
Azjatycki pędzel|Ink brush|Tuschepinsel
Bąbelki|Bubbles|Blasen
Guma balonowa|Bubble gum|Kaugummi
Tęcza|Rainbow|Regenbogen
Deszcz liter|Letter rain|Buchstabenregen
Rozsypanka|Jumble|Durcheinander
Turlane|Rolling|Rollend
Pływające|Floating|Schwimmend
Przedszkole|Kindergarten|Kindergarten
Lemoniada|Lemonade|Limonade
Karuzela|Carousel|Karussell
Kocia kawiarnia|Cat café|Katzencafé
Krew|Blood|Blut
Mokra farba|Wet paint|Nasse Farbe
Spalony|Burned|Verbrannt
Bestia|Beast|Bestie
Gotyk|Gothic|Gotik
Piraci|Pirates|Piraten
Stara księga|Old book|Altes Buch
Nawiedzony dom|Haunted house|Spukhaus
Usterka|Glitch|Glitch
Usterka liter|Letter glitch|Buchstaben-Glitch
Haker|Hacker|Hacker
Hologram|Hologram|Hologramm
Interfejs|Interface|Interface
Zniszczony druk|Worn print|Abgenutzter Druck
Gasnące światło|Fading light|Verblassendes Licht
Kryształ|Crystal|Kristall
Partyzancki|Guerrilla|Guerilla
Bunt|Riot|Aufstand
Przyszłość|Future|Zukunft`;

  var X = function (n, a, b) { return +n === 1 ? a : b; };
  var P = [
    [/^1 miejsce$/, '1 place', '1 Stelle'], [/^(\d+) miejsca?$/, '$1 places', '$1 Stellen'],
    [/^Oddzielam głos od muzyki na (.+)$/, 'Separating the voice from the music on $1', 'Stimme wird auf $1 von der Musik getrennt'],
    [/^(.+) nagrania w (.+)\. Posłuchaj i wstaw na oś czasu\.$/, '$1 of recording in $2. Listen and insert it on the timeline.', '$1 Aufnahme in $2. Hör es dir an und füge es in die Timeline ein.'],
    [/^Czysty głos jest na ścieżce (A\d+)\. .+$/, 'The clean voice is on track $1. The original is muted there.', 'Die saubere Stimme liegt auf Spur $1. Das Original ist dort stumm.'],
    [/^Czysty głos zaktualizowany na ścieżce (A\d+)\. .+$/, 'The clean voice is updated on track $1. The original is muted there.', 'Die saubere Stimme auf Spur $1 ist aktualisiert. Das Original ist dort stumm.'],
    [/^[\d\s.,:]*(s|px|ms|min|MB|GB)(\s\d+ s)?$/, '$&', '$&'],
    [/^\S*[*#@][\S]*$/, '$&', '$&'],
    [/^Napis (\d+)$/, 'Caption $1', 'Untertitel $1'],
    [/^Zostało około (.+)$/, 'About $1 left', 'Noch etwa $1'],
    [/^(.+) nagrania$/, '$1 of audio', '$1 Aufnahme'],
    [/^(.+) z (.+ [MG]B)$/, '$1 of $2', '$1 von $2'],
    [/^(\d+) z$/, '$1 of', '$1 von'],
    [/^(\d+)(?: z (\d+))?×$/, function (m) { return m[2] ? m[1] + ' of ' + m[2] + '×' : m[0]; }, function (m) { return m[2] ? m[1] + ' von ' + m[2] + '×' : m[0]; }],
    [/^(\d+) miejsc\S* do wyciszenia$/, function (m) { return m[1] + X(m[1], ' spot', ' spots') + ' to mute'; }, function (m) { return m[1] + X(m[1], ' Stelle', ' Stellen') + ' stummzuschalten'; }],
    [/^Wycisz (\d+) miejsc\S*$/, function (m) { return 'Mute ' + m[1] + X(m[1], ' spot', ' spots'); }, function (m) { return m[1] + X(m[1], ' Stelle', ' Stellen') + ' stummschalten'; }],
    [/^Wyciszono (\d+) z (\d+) miejsc\S* na osi czasu\.$/, 'Muted $1 of $2 spots in the timeline.', '$1 von $2 Stellen in der Timeline stummgeschaltet.'],
    [/^Wycisz (.+)$/, 'Mute $1', '$1 stummschalten'],
    [/^Usuń (.+)$/, 'Remove $1', '$1 entfernen'],
    [/^Watermark jest na ścieżce (V\d+)\.$/, 'The watermark is on track $1.', 'Das Wasserzeichen ist auf Spur $1.'],
    [/^Napisy są na ścieżce (V\d+)\. .+$/, 'The captions are on track $1. You can keep editing them here and update.', 'Die Untertitel sind auf Spur $1. Du kannst sie hier weiter bearbeiten und aktualisieren.'],
    [/^Napisy zaktualizowane na ścieżce (V\d+)\. .+$/, 'Captions updated on track $1. You can keep editing them here and update.', 'Untertitel auf Spur $1 aktualisiert. Du kannst sie hier weiter bearbeiten und aktualisieren.'],
    [/^Szukaj wśród (\d+) stylów$/, 'Search $1 styles', '$1 Stile durchsuchen'],
    [/^Styl „(.+)” czeka w zakładce Styl, w kategorii Moje\.$/, 'The style “$1” is in Style, under Mine.', 'Der Stil „$1“ liegt unter Stil bei Meine.'],
    [/^„(.+)” nie pada w tym nagraniu\. .+$/, '“$1” is not heard in this recording. It stays on the list for later.', '„$1“ kommt in dieser Aufnahme nicht vor. Es bleibt für später auf der Liste.'],
    [/^„(.+)” wykreślone w (\d+) miejsc\S*$/, function (m) { return '“' + m[1] + '” crossed out in ' + m[2] + X(m[2], ' spot.', ' spots.'); }, function (m) { return '„' + m[1] + '“ an ' + m[2] + X(m[2], ' Stelle', ' Stellen') + ' gestrichen.'; }],
    [/^Zamieniono w (\d+) miejsc\S*$/, function (m) { return 'Replaced in ' + m[1] + X(m[1], ' spot.', ' spots.'); }, function (m) { return 'An ' + m[1] + X(m[1], ' Stelle', ' Stellen') + ' ersetzt.'; }],
    [/^Zapisano: (.+)$/, 'Saved: $1', 'Gespeichert: $1'],
    [/^Plik z tymi napisami zajmie około (\d+) GB\. .+$/, 'The file with these captions will take about $1 GB. For a film this long, regular Premiere captions or SRT are lighter, under Other formats.', 'Die Datei mit diesen Untertiteln braucht etwa $1 GB. Für so lange Filme sind normale Premiere-Untertitel oder SRT leichter, unter Andere Formate.'],
    [/^Masz wersję ([\d.]+)\.$/, 'You have version $1.', 'Du hast Version $1.'],
    [/^Masz najnowszą wersję, ([\d.]+)\.$/, 'You have the latest version, $1.', 'Du hast die neueste Version, $1.'],
    [/^Pobieram ([\d.]+)$/, 'Downloading $1', '$1 wird geladen'],
    [/^Pobieram ([\d.]+), (\d+%)$/, 'Downloading $1, $2', '$1 wird geladen, $2'],
    [/^Wersja ([\d.]+) jest gotowa\.$/, 'Version $1 is ready.', 'Version $1 ist bereit.'],
    [/^Jest nowa wersja LisCut ([\d.]+)\.$/, 'A new version of LisCut is out: $1.', 'Es gibt eine neue LisCut-Version: $1.'],
    [/^LisCut ([\d.]+) jest gotowy\.$/, 'LisCut $1 is ready.', 'LisCut $1 ist bereit.'],
    [/^LisCut zaktualizowany do ([\d.]+)\.$/, 'LisCut updated to $1.', 'LisCut auf $1 aktualisiert.'],
    [/^Nie udało się podmienić plików panelu: (.+)$/, 'Could not replace the panel files: $1', 'Die Panel-Dateien konnten nicht ersetzt werden: $1'],
    [/^Słucham i spisuję na (.+)$/, 'Listening and writing on the $1', 'Höre zu und schreibe mit auf der $1'],
    [/^Ostatnio liczyła karta (.+): (.+) nagrania w (.+)\.$/, 'Last run used the $1: $2 of audio in $3.', 'Zuletzt rechnete die Karte $1: $2 Aufnahme in $3.'],
    [/^Ostatnio liczył procesor: (.+) nagrania w (.+)\.$/, 'Last run used the CPU: $1 of audio in $2.', 'Zuletzt rechnete der Prozessor: $1 Aufnahme in $2.'],
    [/^Sprawdzam kartę (.+)$/, 'Checking the $1', 'Karte $1 wird geprüft'],
    [/^Działa\. Liczy karta (.+)\. Granice słów mogą być mniej dokładne\.$/, 'It works. The $1 does the job. Word edges may be less exact.', 'Funktioniert. Die Karte $1 rechnet. Wortgrenzen können ungenauer sein.'],
    [/^Działa\. Liczy karta (.+)\.$/, 'It works. The $1 does the job.', 'Funktioniert. Die Karte $1 rechnet.'],
    [/^Pobieram obsługę karty graficznej (\d+%)$/, 'Downloading graphics card support $1', 'Grafikkarten-Unterstützung wird geladen $1'],
    [/^Pobieram program do transkrypcji (\d+%)$/, 'Downloading the transcription program $1', 'Transkriptionsprogramm wird geladen $1'],
    [/^Pobieram model mowy (\d+%)$/, 'Downloading the speech model $1', 'Sprachmodell wird geladen $1'],
    [/^Licz na karcie (.+)$/, 'Use the $1 card', 'Karte $1 verwenden'],
    [/^Dużo szybciej\. Pobierze jednorazowo dodatkowe (.+)\.$/, 'Much faster. One-time extra download of $1.', 'Viel schneller. Lädt einmalig zusätzlich $1.'],
    [/^Dobry i szybki, (.+)$/, 'Good and fast, $1', 'Gut und schnell, $1'],
    [/^Najdokładniejszy, wolniejszy, (.+)$/, 'Most accurate, slower, $1', 'Am genauesten, langsamer, $1'],
    [/^Lekki, myli się częściej, (.+)$/, 'Light, makes more mistakes, $1', 'Leicht, macht mehr Fehler, $1'],
    [/^Cofnięto\. Klipów, których już nie ma w tym miejscu: (\d+)\. .+$/, 'Undone. Clips no longer there: $1. If they were cut after muting, check their volume.', 'Rückgängig gemacht. Nicht mehr vorhandene Clips: $1. Falls sie nach dem Stummschalten geschnitten wurden, prüfe ihre Lautstärke.'],
    [/^Klipy ze zmienioną prędkością trzeba najpierw zagnieździć \(Nest\): (.+)$/, 'Clips with changed speed must be nested first: $1', 'Clips mit geänderter Geschwindigkeit müssen erst verschachtelt werden: $1'],
    [/^Zablokowane ścieżki: (.+)$/, 'Locked tracks: $1', 'Gesperrte Spuren: $1'],
    [/^Nie udało się wyciszyć wszystkiego w: (.+)$/, 'Not everything could be muted in: $1', 'Nicht alles konnte stummgeschaltet werden in: $1'],
    [/^Premiere nie wyeksportowało dźwięku \((.*)\)\. .+$/, 'Premiere did not export the audio ($1). You can choose another WAV preset in the settings.', 'Premiere hat das Audio nicht exportiert ($1). In den Einstellungen kannst du eine andere WAV-Vorgabe wählen.'],
    [/^(\w+) odrzuca klucz API\. .+$/, '$1 rejects the API key. Check it in the settings.', '$1 lehnt den API-Schlüssel ab. Prüfe ihn in den Einstellungen.'],
    [/^(\w+): wykorzystany limit\. .+$/, '$1: limit reached. Wait a moment or switch the engine in the settings.', '$1: Limit erreicht. Warte kurz oder wechsle den Dienst in den Einstellungen.'],
    [/^(\w+): błąd (.+)$/, '$1: error $2', '$1: Fehler $2'],
    [/^Whisper zakończył się błędem \(kod (.+)\)\.$/, 'Whisper ended with an error (code $1).', 'Whisper wurde mit einem Fehler beendet (Code $1).'],
    [/^Pobieranie nie powiodło się \(kod (.+)\)\.$/, 'The download failed (code $1).', 'Der Download ist fehlgeschlagen (Code $1).'],
    [/^Nie udało się pobrać pliku[.:] ?(.*)$/, 'The file could not be downloaded. $1', 'Die Datei konnte nicht geladen werden. $1'],
    [/^Renderowanie napisów nie powiodło się\. ?(.*)$/, 'Rendering the captions failed. $1', 'Das Rendern der Untertitel ist fehlgeschlagen. $1'],
    [/^Niebezpieczne przekierowanie: (.+)$/, 'Unsafe redirect: $1', 'Unsichere Weiterleitung: $1'],
    [/^Nieobsługiwana głębia bitowa WAV: (.+)$/, 'Unsupported WAV bit depth: $1', 'WAV-Bittiefe nicht unterstützt: $1']
  ];
  function pack() {
    var k = { en: 1, de: 2 }[window.LCI18N.lang]; if (!k) return;
    var d = {}; T.trim().split('\n').forEach(function (l) { var p = l.split('|'); d[p[0]] = p[k]; });
    window.LCI18N.add(window.LCI18N.lang, d, P.map(function (p) { return [p[0], p[k]]; }));
  }
  if (typeof window !== 'undefined') window.LCI18N.packs.push(pack);
  if (typeof module !== 'undefined' && module.exports) module.exports = { T: T, P: P };
})();
