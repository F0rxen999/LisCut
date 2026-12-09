# LisCut by Lisek & Claude

LisCut to panel do Premiere Pro, który sam wycisza przekleństwa, robi animowane napisy, wstawia watermark i usuwa muzykę z tła. Działa po polsku, angielsku i niemiecku, na Twoim komputerze.

**[Pobierz LisCut 1.3.1 na Windows](https://github.com/F0rxen999/LisCut/raw/main/pobierz/LisCut-1.3.1-Setup.exe)**, albo [paczkę ZIP](https://github.com/F0rxen999/LisCut/raw/main/pobierz/LisCut-1.3.1.zip). Co nowego: [lista zmian](ZMIANY.md).

![Panel LisCut: menu startowe, auto cenzura, watermark i style napisów](zrzuty/panel.png)

## Co potrafi

**Auto cenzura**
- Spisuje wybrany fragment osi czasu i sam znajduje przekleństwa.
- Ścieżki do ocenzurowania wybierasz na rysunku osi czasu.
- Wycisza tylko środek słowa, więc słychać początek i koniec. Panel rozpoznaje w dźwięku poszczególne głoski, a cisza wchodzi w połowie pierwszej wyciszanej samogłoski.
- Pokazuje całą transkrypcję. Kliknięcie słowa wykreśla je albo przywraca.
- Zmienia wyłącznie głośność klipów, niczego nie tnie. Wszystko można cofnąć.

**Napisy**
- Osobne ustawienia dla krótkich (9:16) i długich filmów. Rodzaj zmienisz w każdej chwili, bez nowej analizy.
- Tekst poprawiasz, zanim cokolwiek trafi na oś czasu.
- 179 animowanych stylów i ponad 100 czcionek z polskimi znakami. Możesz dodać własne.
- Własne presety: zapisujesz cały wygląd i używasz go jednym kliknięciem. Preset możesz zapisać do pliku i wysłać komuś innemu.
- Cenzura w tekście, np. `k***a`.
- Zapis jako klip z przezroczystym tłem, zwykłe napisy Premiere albo plik SRT.

**Watermark**
- Gotowe miejsca: rogi i środek na dole. Możesz też przeciągnąć logo myszką.
- W każdym miejscu może być inny obraz.
- Odstęp od krawędzi ustawiasz w pikselach, a ścieżkę wybierasz z listy.
- Może dodawać się sam razem z wyciszeniem i napisami.

**Copyright**
- Usuwa z wybranego fragmentu muzykę razem z wokalistą i zostawia głos streamera.
- Potrafi zapamiętać Twój głos i wyciszyć wszystkich innych albo zostawić każdego, kto mówi.
- Odsłuch przed i po. Wyciszone miejsca możesz przywrócić jednym kliknięciem.
- Czysty głos trafia na osobną ścieżkę, a oryginał jest tylko wyciszony. Wszystko można cofnąć.
- Razem z muzyką znikają dźwięki gry i efekty. Panel nie gwarantuje, że YouTube lub Twitch nie rozpozna utworu, więc sprawdź film przed publikacją.
- Na razie tylko Windows.

![Copyright: menu, wybór fragmentu i wynik](zrzuty/copyright.png)

![Przykładowe style napisów](zrzuty/style.png)

## Instalacja na Windows

![Instalator LisCut](zrzuty/instalator.png)

1. Pobierz [`LisCut-1.3.1-Setup.exe`](https://github.com/F0rxen999/LisCut/raw/main/pobierz/LisCut-1.3.1-Setup.exe) i uruchom.
2. Jeśli Windows ostrzeże o nieznanym wydawcy, wybierz „Więcej informacji”, potem „Uruchom mimo to”. Plik nie ma płatnego podpisu.
3. Zamknij Premiere Pro, gdy instalator o to poprosi.
4. Otwórz Premiere i wybierz **Window > Extensions > LisCut**.

Bez instalatora: pobierz [`LisCut-1.3.1.zip`](https://github.com/F0rxen999/LisCut/raw/main/pobierz/LisCut-1.3.1.zip), rozpakuj całość, zamknij Premiere i uruchom `Zainstaluj-Windows.bat`.

Instalator włącza w rejestrze `PlayerDebugMode`. To ustawienie pozwala Premiere wczytać panele bez podpisu, także inne niż LisCut.

## Instalacja na Macu

Wersja na Maca nie była jeszcze testowana.

1. Pobierz i rozpakuj `LisCut-1.3.1.zip`, a potem w Terminalu, w rozpakowanym folderze, wpisz `bash Zainstaluj-Mac.command`.
2. Do transkrypcji na komputerze zainstaluj Whisper: `brew install whisper-cpp`.

## Wymagania

- Premiere Pro 2022 lub nowszy.
- Internet przy pierwszym uruchomieniu: panel pobiera model mowy (około 580 MB) i program do renderowania napisów (około 22 MB). Copyright przy pierwszym użyciu pobiera jeszcze 64 MB.
- Karta graficzna nie jest konieczna, ale mocno przyspiesza transkrypcję i usuwanie muzyki. Działa NVIDIA, AMD i Intel Arc. Panel pobierze wtedy dodatkowe 33 MB.

## Prywatność

Domyślnie mowa jest spisywana na Twoim komputerze i nagranie nigdzie nie trafia. Muzyka też jest usuwana na miejscu, a zapamiętany głos zostaje w ustawieniach na Twoim dysku. Jeśli w ustawieniach wybierzesz ElevenLabs lub Groq, dźwięk zostanie wysłany do tej usługi.

## Aktualizacje

Od wersji 1.1.5 panel przy włączeniu, a od 1.3.1 także co 20 minut, sprawdza w tym repozytorium, czy jest nowsza wersja, i sam się aktualizuje. Wysyła tylko zwykłe zapytanie o plik do GitHuba. Można to wyłączyć w ustawieniach.

Dokładny opis obsługi jest w pliku [INSTRUKCJA.txt](INSTRUKCJA.txt).

## Budowanie instalatora

Źródła są w folderze `instalator`. Skrypt `buduj.sh` działa na Linuksie i wymaga pakietów `mono-mcs` i `zip` oraz pakietów Pythona `ziglang`, `cairosvg` i `pillow`:

```
bash instalator/buduj.sh LisCut LisCut-1.3.1-Setup.exe
```

Program do usuwania muzyki ma źródło w `silnik/glos.cpp` i korzysta z nagłówka `onnxruntime_c_api.h` z ONNX Runtime 1.20.1:

```
python3 -m ziglang c++ -O3 -std=c++17 -target x86_64-windows-gnu -static -o glos.exe silnik/glos.cpp -lshell32
```

## Składniki

[whisper.cpp](https://github.com/ggml-org/whisper.cpp), [ggml](https://github.com/ggml-org/llama.cpp) i modele Whisper (MIT), FFmpeg (GPL, pobierany osobno), sieć rozpoznająca głoski uczona na mowie z głosów Piper (gosia, darkman, mc_speech, WG GLOS, thorsten, LibriTTS-R na licencji CC BY 4.0, CMU Arctic), [BandIt Plus](https://github.com/ZFTurbo/Music-Source-Separation-Training) (MIT), [WeSpeaker](https://github.com/wenet-e2e/wespeaker) CAM++ (CC BY 4.0), [ONNX Runtime](https://github.com/microsoft/onnxruntime) (MIT), Microsoft DirectML, czcionki na licencjach OFL i Apache 2.0 (teksty licencji w `LisCut/fonts`).
