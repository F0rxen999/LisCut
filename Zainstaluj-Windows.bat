@echo off
setlocal
title LisCut - instalacja
set "SRC=%~dp0LisCut"
set "DST=%APPDATA%\Adobe\CEP\extensions\com.liscut"
if not exist "%SRC%\CSXS\manifest.xml" (
  echo.
  echo Najpierw rozpakuj cale archiwum ZIP, potem uruchom ten plik z rozpakowanego folderu.
  echo.
  pause
  exit /b 1
)
echo Kopiuje LisCut...
robocopy "%SRC%" "%DST%" /E /NFL /NDL /NJH /NJS /NP >nul
if errorlevel 8 (
  echo Nie udalo sie skopiowac plikow. Zamknij Premiere Pro i sprobuj ponownie.
  pause
  exit /b 1
)
rem Poprzednia wersja nazywala sie LisekCut. Model i ustawienia zostaja.
if exist "%APPDATA%\Adobe\CEP\extensions\com.lisekcut\CSXS\manifest.xml" rmdir /s /q "%APPDATA%\Adobe\CEP\extensions\com.lisekcut"
rem Pozwala Premiere wczytywac panele spoza sklepu Adobe
for %%V in (11 12 13 14 15) do reg add "HKCU\Software\Adobe\CSXS.%%V" /v PlayerDebugMode /t REG_SZ /d 1 /f >nul
echo.
echo Gotowe. Uruchom Premiere Pro ponownie i wybierz:
echo   Window - Extensions - LisCut
echo.
pause
