#!/usr/bin/env bash
set -e
adb disconnect || true
adb devices -l
adb reverse --remove-all || true
adb reverse tcp:8000 tcp:8000
source .venv/bin/activate
uvicorn app.main:app --host 0.0.0.0 --port 8000
