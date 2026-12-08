#!/bin/bash
# Buduje instalator z folderu panelu. Użycie: buduj.sh <folder LisCut> <plik wyjściowy>
set -e
SRC=$(realpath "$1"); OUT=$(realpath -m "$2"); B=$(mktemp -d)
cd "$(dirname "$0")"
P=$(grep -o 'ExtensionBundleVersion="[0-9.]*"' "$SRC/CSXS/manifest.xml" | grep -o '[0-9.]*').0; V=$(echo "$P" | sed -E 's/^([0-9]+\.[0-9]+)\.0\.0$/\1/; s/^([0-9]+\.[0-9]+\.[0-9]+)\.0$/\1/')
sed "s/@WERSJA@/$V/g; s/@PELNA@/$P/g" Setup.cs > "$B/Setup.cs"
(cd "$SRC" && zip -9 -q -r -X "$B/panel.zip" . -x '.*')
python3 ikona.py "$B/app.ico"
cat > "$B/app.manifest" <<M
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<assembly xmlns="urn:schemas-microsoft-com:asm.v1" manifestVersion="1.0">
  <assemblyIdentity version="$P" name="LisCut.Setup" type="win32"/>
  <trustInfo xmlns="urn:schemas-microsoft-com:asm.v3"><security><requestedPrivileges><requestedExecutionLevel level="asInvoker" uiAccess="false"/></requestedPrivileges></security></trustInfo>
  <compatibility xmlns="urn:schemas-microsoft-com:compatibility.v1"><application><supportedOS Id="{8e0f7a12-bfb3-4fe8-b9a5-48fd50a15a9a}"/></application></compatibility>
  <application xmlns="urn:schemas-microsoft-com:asm.v3"><windowsSettings><dpiAware xmlns="http://schemas.microsoft.com/SMI/2005/WindowsSettings">true</dpiAware></windowsSettings></application>
</assembly>
M
cat > "$B/app.rc" <<R
1 ICON "app.ico"
1 24 "app.manifest"
1 VERSIONINFO
FILEVERSION ${P//./,}
PRODUCTVERSION ${P//./,}
FILEOS 0x40004
FILETYPE 1
BEGIN
 BLOCK "StringFileInfo" BEGIN BLOCK "040904B0" BEGIN
  VALUE "CompanyName", "Lisek"
  VALUE "FileDescription", "LisCut $V"
  VALUE "FileVersion", "$P"
  VALUE "InternalName", "LisCut"
  VALUE "OriginalFilename", "LisCut-$V-Setup.exe"
  VALUE "ProductName", "LisCut"
  VALUE "ProductVersion", "$V"
 END END
 BLOCK "VarFileInfo" BEGIN VALUE "Translation", 0x409, 1200 END
END
R
(cd "$B" && python3 -m ziglang rc app.rc app.res)
mcs -nologo -langversion:7 -optimize+ -target:winexe -platform:anycpu -main:${MAIN:-Program} -out:"$OUT" -win32res:"$B/app.res" \
  -resource:"$B/panel.zip",panel.zip -resource:naglowek.ttf,naglowek.ttf -resource:tekst.ttf,tekst.ttf -resource:mocny.ttf,mocny.ttf \
  -r:System.Windows.Forms -r:System.Drawing -r:System.Core -r:System.IO.Compression -r:System.Management "$B/Setup.cs" Fox.cs $EXTRA -nowarn:0649
ls -la "$OUT"
