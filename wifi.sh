#!/usr/bin/env bash
set -e
adb disconnect >/dev/null 2>&1 || true

IP_HP=$(adb -d shell ip route | awk '/wlan/ {print $9}' | tr -d '\r')
if [ -z "$IP_HP" ]; then
  echo "❌ Gagal: Colokkan kabel USB sebentar dan pastikan Wi-Fi HP terhubung ke jaringan yang sama!"
  exit 1
fi

echo "📡 IP HP terdeteksi: $IP_HP"
adb -d tcpip 5555
sleep 2
adb connect "$IP_HP:5555"

echo "👉 Cek layar HP dan klik 'Allow / Izinkan' jika muncul pop-up, lalu tekan ENTER di sini..."
read -r

adb -s "$IP_HP:5555" reverse --remove-all >/dev/null 2>&1 || true
adb -s "$IP_HP:5555" reverse tcp:8000 tcp:8000

echo "✅ WIRELESS SIAP! Silakan CABUT kabel USB sekarang."
source .venv/bin/activate
uvicorn app.main:app --host 0.0.0.0 --port 8000
