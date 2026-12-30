#!/usr/bin/env bash
set -e
adb disconnect >/dev/null 2>&1 || true

# Deteksi IP HP baik saat memakai Wi-Fi (wlan) maupun Hotspot HP (ap/swlan)
IP_HP=$(adb -d shell ip route | awk '/(wlan|ap|swlan)/ {for(i=1;i<=NF;i++) if($i=="src") print $(i+1)}' | head -n 1 | tr -d '\r')

# Jika masih kosong (khas beberapa HP saat mode Hotspot), ambil IP gateway dari tabel routing HP
if [ -z "$IP_HP" ]; then
  IP_HP=$(adb -d shell ip -4 addr show | awk '/inet (192\.168\.|10\.|172\.)/ && !/127\.0\.0\.1/ {split($2,a,"/"); print a[1]}' | head -n 1 | tr -d '\r')
fi

if [ -z "$IP_HP" ]; then
  echo "❌ Gagal: Pastikan kabel USB tercolok & USB Debugging aktif!"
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
