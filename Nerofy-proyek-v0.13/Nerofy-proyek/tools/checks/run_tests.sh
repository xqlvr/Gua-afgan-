#!/usr/bin/env bash
# Menjalankan seluruh uji tanpa perangkat: unit test JVM (RangesTest, EqTest, FftTapTest, PlayOrderTest),
# cek statis, lalu uji UI Playwright (native, spotify, v0.13).
# Pakai: tools/checks/run_tests.sh [folder tangkapan layar]
# Prasyarat: JDK 17 (javac, atau java saja), Node.js + Playwright (npm i playwright), Python 3 + Pillow untuk img_check.py.
set -uo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJ="$(cd "$HERE/../.." && pwd)"
SHOTS="${1:-}"
export NODE_PATH="${NODE_PATH:-$(npm root -g 2>/dev/null)}"
SRC="$PROJ/app/src/main/java/id/gua/afgan"
TESTS="$PROJ/tools/tests"
OUT="$PROJ/build/jvmtest"
mkdir -p "$OUT"
fail=0

# Mesin tanpa perintah javac (hanya JRE): compiler dipanggil lewat modul jdk.compiler.
if command -v javac >/dev/null 2>&1; then JAVAC=(javac); else JAVAC=(java -m jdk.compiler/com.sun.tools.javac.Main); fi

cd "$TESTS" || exit 2
echo "=== unit test JVM ==="
"${JAVAC[@]}" -d "$OUT" "$SRC/Ranges.java" RangesTest.java && java -cp "$OUT" id.gua.afgan.RangesTest || fail=1
"${JAVAC[@]}" -d "$OUT" "$SRC/EqMath.java" EqTest.java && java -cp "$OUT" id.gua.afgan.EqTest || fail=1
if [ -f "$SRC/FftTap.java" ]; then
  "${JAVAC[@]}" -d "$OUT" "$SRC/FftTap.java" FftTapTest.java && java -cp "$OUT" id.gua.afgan.FftTapTest || fail=1
fi
if [ -f "$SRC/PlayOrder.java" ]; then
  # PlayOrder memakai antarmuka media3 (ShuffleOrder, C): ambil kelasnya dari arsip di cache Gradle.
  CP="$OUT"; GH="${GRADLE_USER_HOME:-$HOME/.gradle}"
  for m in media3-common media3-exoplayer annotation-experimental; do
    a=$(find "$GH/caches/modules-2" -name "$m-1.4.1.aar" 2>/dev/null | head -1)
    [ -n "$a" ] && unzip -p "$a" classes.jar > "$OUT/$m.jar"
    [ -f "$OUT/$m.jar" ] && CP="$CP:$OUT/$m.jar"
  done
  if [ -f "$OUT/media3-common.jar" ]; then
    "${JAVAC[@]}" -cp "$CP" -d "$OUT" "$SRC/PlayOrder.java" PlayOrderTest.java && java -cp "$CP" id.gua.afgan.PlayOrderTest || fail=1
  else
    echo "PlayOrderTest dilewati: cache Gradle ($GH/caches/modules-2) belum punya media3-1.4.1.aar (jalankan ./gradlew assembleDebug sekali)"
  fi
fi

echo "=== cek statis ==="
# WebView harus menyajikan stylesheet sebagai text/css; kalau tidak, Chromium menolak memuat theme.css.
if grep -q 'endsWith(".css") ? "text/css"' "$SRC/MainActivity.java"; then echo "MIME .css di WebView: OK"; else echo "MIME .css di WebView GAGAL"; fail=1; fi
# Skrip tema awal dan semua berkas JS harus bisa diurai sebagai skrip klasik.
for f in "$PROJ"/app/src/main/assets/*.js; do
  node -e 'const fs=require("fs"),vm=require("vm");try{new vm.Script(fs.readFileSync(process.argv[1],"utf8"))}catch(e){console.log(e.message);process.exit(1)}' "$f" || { echo "sintaks GAGAL: $f"; fail=1; }
done
echo "sintaks JS: selesai"

echo "=== uji UI ==="
if [ -n "$SHOTS" ]; then mkdir -p "$SHOTS/v12"; SHOTS="$(cd "$SHOTS" && pwd)"; fi
if [ -n "$SHOTS" ]; then SHOTS="$SHOTS/v12" node ui_test.js native >/dev/null 2>&1; fi
node ui_test.js native || { echo "ui_test native GAGAL"; fail=1; }
node ui_test_spotify.js || { echo "ui_test spotify GAGAL"; fail=1; }
if [ -f ui_test_v13.js ]; then SHOTS="${SHOTS%/v12}" node ui_test_v13.js || { echo "ui_test_v13 GAGAL"; fail=1; }; fi
if [ -n "$SHOTS" ]; then python3 "$HERE/img_check.py" "$SHOTS" "$SHOTS/v12" || fail=1; fi
echo "=== selesai: $([ $fail = 0 ] && echo SEMUA LULUS || echo ADA YANG GAGAL) ==="
exit $fail
