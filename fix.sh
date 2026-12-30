#!/usr/bin/env bash
adb disconnect || true
adb kill-server
adb start-server
adb devices -l
adb reverse --remove-all || true
adb reverse tcp:8000 tcp:8000
echo "ADB server berhasil di-reset bersih dan port tcp:8000 siap digunakan!"
