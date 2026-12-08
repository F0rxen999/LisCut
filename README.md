# LisCut by Lisek & Claude

LisCut to panel do Premiere Pro, który sam wycisza przekleństwa i robi animowane napisy po polsku. 179 stylów, szybka edycja i praca bez internetu.

![Panel LisCut: wybór rodzaju filmu, poprawianie tekstu i biblioteka stylów](zrzuty/panel.png)

## Co potrafi

**Cenzura**
- Spisuje wybrany fragment osi czasu i sam znajduje przekleństwa.
- Wycisza tylko środek słowa, więc słychać początek i koniec.
- Pokazuje całą transkrypcję. Kliknięcie słowa wykreśla je albo przywraca.
- Zmienia wyłącznie głośność klipów, niczego nie tnie. Wszystko można cofnąć.

**Napisy**
- Osobne ustawienia dla krótkich (9:16) i długich filmów.
- Tekst poprawiasz, zanim cokolwiek trafi na oś czasu.
- 179 animowanych stylów i ponad 100 czcionek z polskimi znakami. Możesz dodać własne.
- Cenzura w tekście, np. `k***a`.
- Zapis jako klip z przezroczystym tłem, zwykłe napisy Premiere albo plik SRT.

![Przykładowe style napisów](zrzuty/style.png)

## Instalacja na Windows

1. Kliknij **Code > Download ZIP** i rozpakuj całe archiwum.
2. Zamknij Premiere Pro.
3. Uruchom `Zainstaluj-Windows.bat`. Jeśli Windows ostrzeże o nieznanym wydawcy, wybierz „Więcej informacji”, potem „Uruchom mimo to”.
4. Otwórz Premiere i wybierz **Window > Extensions > LisCut**.

Instalator włącza w rejestrze `PlayerDebugMode`. To ustawienie pozwala Premiere wczytać panele bez podpisu, także inne niż LisCut.

## Instalacja na Macu

Wersja na Maca nie była jeszcze testowana.

1. Rozpakuj archiwum i w Terminalu, w rozpakowanym folderze, wpisz `bash Zainstaluj-Mac.command`.
2. Do transkrypcji na komputerze zainstaluj Whisper: `brew install whisper-cpp`.

## Wymagania

- Premiere Pro 2022 lub nowszy.
- Internet przy pierwszym uruchomieniu: panel pobiera model mowy (około 580 MB) i program do renderowania napisów (około 22 MB).
- Karta NVIDIA nie jest konieczna, ale może przyspieszyć transkrypcję. Wymaga dodatkowego pobrania.

## Prywatność

Domyślnie mowa jest spisywana na Twoim komputerze i nagranie nigdzie nie trafia. Jeśli w ustawieniach wybierzesz ElevenLabs lub Groq, dźwięk zostanie wysłany do tej usługi.

Dokładny opis obsługi jest w pliku [INSTRUKCJA.txt](INSTRUKCJA.txt).

## Składniki

[whisper.cpp](https://github.com/ggml-org/whisper.cpp) i modele Whisper (MIT), FFmpeg (GPL, pobierany osobno), czcionki na licencjach OFL i Apache 2.0 (teksty licencji w `LisCut/fonts`).
