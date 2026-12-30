# Zero-Hardware AR Star Tracker

Pelacak objek langit (Push-To) berbasis web dan Augmented Reality (AR) menggunakan laptop Linux (FastAPI) dan smartphone Android via USB atau ADB Wireless.

## Fitur Utama
- **Real-Time Sky Catalog:** Menampilkan objek langit di atas cakrawala (siang/malam) sesuai lokasi dan waktu perangkat.
- **TLE Satellite Tracking:** Melacak orbit satelit buatan dari data TLE lokal.
- **AR Ghost Overlay:** Memanfaatkan sensor giroskop, akselerometer, dan magnetometer HP.
- **Mode USB & Wireless Anti-Bentrok:** Mendukung mode kabel langsung (`./start.sh`) serta mode nirkabel (`./wifi.sh`) tanpa konflik port.

## Cara Menjalankan
- **Mode USB:** `./start.sh`
- **Mode Wireless:** `./wifi.sh` (colok USB sebentar, tekan Enter saat diminta, lalu cabut kabel)
- **Reset ADB:** `./fix.sh`
