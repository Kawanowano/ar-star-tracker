#!/usr/bin/env bash
adb reverse --remove-all
adb reverse tcp:8000 tcp:8000
echo "ADB port forwarding tcp:8000 berhasil di-reset!"
