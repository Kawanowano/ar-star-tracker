# 🔭 Zero-Hardware AR Star Tracker (Push-To Celestial Finder)

Sistem pelacak objek langit (*Push-To*) berbasis web dan **Augmented Reality (AR)** menggunakan laptop Linux (`FastAPI` + `Uvicorn`) dan smartphone Android lewat koneksi **USB ADB** maupun **ADB Wireless**.

---

## 🇮🇩 Bahasa Indonesia

### ✨ Fitur Utama
- **Real-Time Sky Catalog & Ephemeris:** Menampilkan daftar objek langit (bintang seperti *Acrux*, rasi seperti *Scorpius*, hingga planet) yang berada di atas kepala sesuai koordinat lokasi dan waktu perangkat—terus diperbarui mengikuti rotasi Bumi baik siang maupun malam hari.
- **TLE Satellite Tracking:** Mendukung pelacakan orbit satelit buatan menggunakan data cache TLE lokal (`tle_cache.json`).
- **Sensor Fusion & Ghost Overlay:** Memanfaatkan giroskop, akselerometer, dan magnetometer HP untuk menampilkan panah arah, Azimuth, Altitude, serta bayangan visual objek (*Ghost Overlay*) langsung di layar kamera.
- **Mode Kabel & Wireless:** Mendukung koneksi USB langsung maupun perpindahan otomatis ke mode *ADB Wireless TCP/IP*.

### 🛠️ Cara Instalasi (Pengguna Baru)
1. **Clone repositori dan buat virtual environment Python:**
   ```bash
   git clone https://github.com
   cd ar-star-tracker
   python -m venv .venv
   source .venv/bin/activate
   pip install -r requirements.txt
   ```
2. **Pastikan `adb` (`android-tools`) sudah terpasang di sistem Linux** dan fitur **USB Debugging** aktif di HP Android.

### 🚀 Cara Menjalankan
Proyek ini sudah dilengkapi skrip siap pakai di dalam folder utama:
- **Menjalankan Server & Koneksi USB (`./start.sh`):**
  ```bash
  ./start.sh
  ```
  *(Perintah ini otomatis memeriksa perangkat ADB, membuka jalur `adb reverse tcp:8000 tcp:8000`, mengaktifkan `.venv`, dan menjalankan server `uvicorn` di port `8000`.)*
- **Buka di Browser:**
  - Laptop (Control Station): `http://localhost:8000`
  - HP Android (AR Camera Finder): `http://localhost:8000`
- **Reset Koneksi ADB jika Terputus (`./fix.sh`):**
  ```bash
  ./fix.sh
  ```
- **Beralih ke Mode Tanpa Kabel / ADB Wireless (`./wifi.sh`):**
  Colokkan USB sebentar untuk inisialisasi, pastikan HP & laptop di Wi-Fi yang sama, lalu jalankan:
  ```bash
  ./wifi.sh
  ```
  Setelah terhubung ke port `5555`, kabel USB dapat dilepas.

---

## 🇬🇧 English Version

### 📖 Overview & Quick Start
A zero-hardware Push-To celestial and satellite tracker combining a Linux FastAPI ephemeris control station with an Android AR camera viewfinder via ADB.
- Computes real-time visible sky objects (updating continuously with Earth's rotation, day or night) and TLE satellite orbits.
- Includes helper scripts: `./start.sh` (starts ADB reverse tunnel & Uvicorn server on port `8000`), `./fix.sh` (resets ADB port forwarding), and `./wifi.sh` (switches ADB to wireless TCP/IP mode).
