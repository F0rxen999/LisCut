# Lista zmian

# 1.3.1

Szybka poprawka do 1.3.

- **Krótki i długi film**: rodzaj filmu zmienisz w gotowych napisach, przełącznikiem nad edytorem. Tekst zostaje, a wygląd każdego rodzaju panel pamięta osobno
- Panel sprawdza aktualizacje także w trakcie pracy, co 20 minut
- Z transkrypcji znikają podpisy w stylu „Napisy by…”, których nikt nie powiedział

# 1.3

## Nowości

- **Copyright**: nowe narzędzie, które usuwa muzykę z wybranego fragmentu razem z wokalistą i zostawia Twój głos
- **Zapamiętaj mój głos**: panel rozpoznaje Cię w kolejnych nagraniach i wycisza pozostałe głosy. Próbka zostaje na Twoim komputerze
- **Przed i Po**: porównujesz dźwięk w panelu, zanim cokolwiek trafi na oś czasu
- Czysty głos ląduje na osobnej ścieżce, a oryginał jest wyciszony. „Cofnij” przywraca wszystko
- Cenzura i Napisy działają na oczyszczonym głosie

## Dobrze wiedzieć

- Przy pierwszym użyciu Copyright pobiera 64 MB. Liczy na karcie graficznej, a gdy się nie da, na procesorze
- Razem z muzyką znikają dźwięki gry i efekty. Na razie działa tylko w Windows

# 1.2.2

## Nowości

- **Sprawdź niepewne miejsca**: przycisk nad listą przekleństw prowadzi do słów, które słabo słychać, i od razu je odtwarza

## Poprawki

- Cisza potrafiła trafić obok słowa, gdy transkrypcja podała jego czas za wcześnie lub za późno. Panel szuka teraz słowa w dźwięku do 1,5 sekundy w obie strony
- Cięcie nie ląduje już w przerwie bez głosu, jeśli obok słychać słowo
- Słowa wygwiazdkowane przez transkrypcję też są mierzone z dźwięku
- Podgląd fali i „Posłuchaj” pokazują miejsce, w którym słowo naprawdę słychać
- Zapisane wcześniej analizy mierzą się od nowa same, po otwarciu panelu

# 1.2

## Nowości

- **Dokładniejsza cenzura**: panel rozpoznaje w dźwięku poszczególne głoski, więc z „kurwa” zostaje „k”, kawałek „u” i czyste „a”. W testach na głosach z syntezatora ucięty początek przekleństwa spadł z 80% do 3% przypadków
- **Nowy wygląd całego panelu**: Cenzura, Napisy i Watermark przełączasz u góry, a główny przycisk jest zawsze w prawym dolnym rogu
- **Własne presety napisów**: zapamiętują cały wygląd i są dostępne od razu na starcie. Można je zapisać do pliku i wysłać innym
- **Analizuj ponownie**: nowa transkrypcja z wybranego zakresu, ścieżki i języka, bez utraty wyglądu napisów

## Zmiany

- Edytor napisów pokazuje najpierw to, co najważniejsze. Rzadsze opcje są zwinięte
- W ustawieniach jest suwak, ile zostaje z pierwszej wyciszanej samogłoski
- Zapisane wcześniej własne style same stają się presetami
- Zapas ciszy wraca do zera, bo nowe cięcia go nie potrzebują

## Poprawki

- Napisy zawsze brały gotową transkrypcję, jeśli pasowała, i nie dało się zrobić nowej

# 1.1.5

- **Automatyczne aktualizacje**: przy włączeniu panel sprawdza na GitHubie, czy jest nowsza wersja, pobiera ją i sam się odświeża. Można to wyłączyć w ustawieniach
- **Watermark: inny obraz w każdym miejscu**, z osobną wielkością i widocznością
- Kliknięcie zajętego miejsca wybiera logo zamiast je usuwać

# 1.1

## Nowości

- **Menu startowe** z kafelkami Auto cenzura i Napisy oraz trzema miejscami na kolejne narzędzia
- **Polski, angielski i niemiecki**: panel, transkrypcja i wykrywanie przekleństw
- **Watermark**: gotowe miejsca, przeciąganie myszką, odstęp od krawędzi w pikselach, obraz z komputera albo z projektu, dodawanie automatyczne
- **Wybór ścieżek na obrazku osi czasu**: klikasz, którą ścieżkę audio ocenzurować i na której ścieżce ma leżeć watermark
- **Transkrypcja na karcie graficznej** NVIDIA (także RTX 50), AMD i Intel Arc. Panel sam dobiera ustawienie do karty i pokazuje, co naprawdę liczyło
- **Instalator dla Windows** z wykrywaniem karty i odinstalowaniem z poziomu systemu

## Szybciej

- Edytor napisów do dwugodzinnego filmu otwiera się od razu. Wcześniej się zawieszał
- Spokojne napisy renderują się w teście około 14 razy szybciej, animowane około 1,5 raza
- Szybsze wyciszanie przy wielu miejscach, szybsze wczytywanie dźwięku i klikanie w transkrypcji
- Długie nagrania liczą się w kawałkach, więc awaria w połowie nie kasuje gotowej pracy

## Poprawki

- Wyciszenie trafia w słowo, a nie w ciszę, szum czy słowo przed nim
- Napisy w podglądzie nie nakładają się na siebie
- Panel nie zawiesza się po zmianie szerokości
- Szybka zmiana sekwencji ani zamknięcie panelu nie gubią ostatniej poprawki
- Dopisane słowa nie nachodzą czasem na następne
- Wykrywanie łapie przeciągane „kuuurwa” i więcej odmian
- Uszkodzone ustawienia nie wywracają panelu, a pliki tymczasowe się sprzątają

# 1.0

Pierwsze wydanie: auto cenzura i animowane napisy.
