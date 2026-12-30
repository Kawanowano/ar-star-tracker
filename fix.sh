#!/usr/bin/env bash
adb disconnect >/dev/null 2>&1 || true
adb kill-server
adb start-server
adb devices -l
echo "✅ ADB server berhasil di-reset bersih!"
