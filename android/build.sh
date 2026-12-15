#!/usr/bin/env bash
# 用 Android SDK 自带的 aapt2 / d8 / apksigner 直接出包，不走 Gradle。
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"   # 不论从哪调用，都按 android/ 目录里的相对路径找文件

SDK="${ANDROID_HOME:-/usr/local/lib/android/sdk}"
BT=$(ls -d "$SDK"/build-tools/* 2>/dev/null | sort -V | tail -1)
PLAT=$(ls -d "$SDK"/platforms/android-* 2>/dev/null | sort -V | tail -1)
[ -n "$BT" ] && [ -n "$PLAT" ] || { echo "找不到 Android SDK（ANDROID_HOME=$SDK）"; exit 1; }
echo "build-tools: $BT"
echo "platform:    $PLAT"

OUT=out
rm -rf "$OUT"
mkdir -p "$OUT/classes" "$OUT/dex"

echo "==> aapt2 compile"
"$BT/aapt2" compile --dir src/main/res -o "$OUT/res.zip"

echo "==> aapt2 link"
"$BT/aapt2" link -o "$OUT/base.apk" \
    -I "$PLAT/android.jar" \
    --manifest AndroidManifest.xml \
    "$OUT/res.zip"

echo "==> javac"
javac -source 8 -target 8 -encoding UTF-8 \
    -bootclasspath "$PLAT/android.jar" \
    -d "$OUT/classes" \
    $(find src/main/java -name '*.java')

echo "==> d8"
"$BT/d8" --lib "$PLAT/android.jar" --output "$OUT/dex" $(find "$OUT/classes" -name '*.class')

echo "==> package"
cp "$OUT/base.apk" "$OUT/unsigned.apk"
(cd "$OUT/dex" && zip -q -j "../unsigned.apk" classes.dex)
"$BT/zipalign" -f 4 "$OUT/unsigned.apk" "$OUT/aligned.apk"

echo "==> sign (debug keystore)"
keytool -genkeypair -keystore "$OUT/debug.keystore" -storepass android -keypass android \
    -alias androiddebugkey -dname "CN=ZDYZ, O=ZDYZ" -keyalg RSA -keysize 2048 -validity 10000 -noprompt >/dev/null 2>&1
"$BT/apksigner" sign --ks "$OUT/debug.keystore" --ks-pass pass:android \
    --key-pass pass:android --out "$OUT/zdyz.apk" "$OUT/aligned.apk"
ls -lh "$OUT/zdyz.apk"
