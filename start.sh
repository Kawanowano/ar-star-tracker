#!/usr/bin/env bash
set -e
adb disconnect >/dev/null 2>&1 || true
adb devices -l
adb -d reverse --remove-all >/dev/null 2>&1 || true
adb -d reverse tcp:8000 tcp:8000
echo "✅ Mode USB Aktif! Buka http://localhost:8000 di laptop & HP."
source .venv/bin/activate
uvicorn app.main:app --host 0.0.0.0 --port 8000
