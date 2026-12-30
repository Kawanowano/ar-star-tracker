#!/usr/bin/env bash
IP_HP=$(adb shell ip route | awk '/wlan/ {print $9}' | tr -d '\r')
if [ -z "$IP_HP" ]; then
  echo "Gagal: Pastikan Wi-Fi HP aktif dan terhubung ke jaringan yang sama!"
  exit 1
fi
echo "IP HP terdeteksi: $IP_HP"
adb tcpip 5555
sleep 2
adb connect "$IP_HP:5555"
./fix.sh
