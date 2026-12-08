#!/bin/bash
# Buduje LisCut-1.1-Setup.exe z folderu panelu. Użycie: buduj.sh <folder LisCut> <plik wyjściowy>
set -e
SRC=$(realpath "$1"); OUT=$(realpath -m "$2"); B=$(mktemp -d); cd "$(dirname "$0")"
(cd "$SRC" && zip -9 -q -r -X "$B/panel.zip" . -x '.*')
python3 ikona.py "$B/app.ico"
cat > "$B/app.manifest" <<'M'
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<assembly xmlns="urn:schemas-microsoft-com:asm.v1" manifestVersion="1.0">
  <assemblyIdentity version="1.1.0.0" name="LisCut.Setup" type="win32"/>
  <trustInfo xmlns="urn:schemas-microsoft-com:asm.v3"><security><requestedPrivileges><requestedExecutionLevel level="asInvoker" uiAccess="false"/></requestedPrivileges></security></trustInfo>
  <compatibility xmlns="urn:schemas-microsoft-com:compatibility.v1"><application><supportedOS Id="{8e0f7a12-bfb3-4fe8-b9a5-48fd50a15a9a}"/></application></compatibility>
  <application xmlns="urn:schemas-microsoft-com:asm.v3"><windowsSettings><dpiAware xmlns="http://schemas.microsoft.com/SMI/2005/WindowsSettings">true</dpiAware></windowsSettings></application>
</assembly>
M
cat > "$B/app.rc" <<'R'
1 ICON "app.ico"
1 24 "app.manifest"
1 VERSIONINFO
FILEVERSION 1,1,0,0
PRODUCTVERSION 1,1,0,0
FILEOS 0x40004
FILETYPE 1
BEGIN
 BLOCK "StringFileInfo" BEGIN BLOCK "040904B0" BEGIN
  VALUE "CompanyName", "Lisek"
  VALUE "FileDescription", "LisCut 1.1"
  VALUE "FileVersion", "1.1.0.0"
  VALUE "InternalName", "LisCut"
  VALUE "OriginalFilename", "LisCut-1.1-Setup.exe"
  VALUE "ProductName", "LisCut"
  VALUE "ProductVersion", "1.1"
 END END
 BLOCK "VarFileInfo" BEGIN VALUE "Translation", 0x409, 1200 END
END
R
(cd "$B" && python3 -m ziglang rc app.rc app.res)
mcs -nologo -langversion:7 -optimize+ -target:winexe -platform:anycpu -main:${MAIN:-Program} -out:"$OUT" -win32res:"$B/app.res" \
  -resource:"$B/panel.zip",panel.zip -resource:naglowek.ttf,naglowek.ttf -resource:tekst.ttf,tekst.ttf -resource:mocny.ttf,mocny.ttf \
  -r:System.Windows.Forms -r:System.Drawing -r:System.Core -r:System.IO.Compression -r:System.Management Setup.cs Fox.cs $EXTRA -nowarn:0649
ls -la "$OUT"
