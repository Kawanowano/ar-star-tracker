# 🔭 Zero-Hardware AR Star Tracker (Push-To Celestial Finder)

![Python](https://shields.io)
![FastAPI](https://shields.io)
![Augmented Reality](https://shields.io)
![Zero Hardware](https://shields.io)

---

## 🇮🇩 Bahasa Indonesia

### 📖 Deskripsi Proyek
Sistem pelacak objek langit (*Push-To*) berbasis web dan **Augmented Reality (AR)** menggunakan **Laptop / PC** (`FastAPI` + `Uvicorn`) dan smartphone Android melalui koneksi **USB ADB** atau **ADB Wireless (Wi-Fi / Hotspot Pribadi)**.

### ✨ Fitur Utama
- **Real-Time Sky Catalog:** Menghitung objek langit (bintang seperti *Acrux*, rasi seperti *Scorpius*, hingga planet) di atas cakrawala secara waktu nyata mengikuti rotasi Bumi dan lokasi perangkat (siang maupun malam hari).
- **TLE Satellite Tracking:** Melacak orbit satelit buatan menggunakan data TLE lokal (`tle_cache.json`).
- **AR Ghost Overlay:** Memanfaatkan giroskop, akselerometer, dan magnetometer HP untuk memandu arah pandang langsung di kamera.
- **Universal USB & Wireless Support:** Otomatis mendeteksi berbagai antarmuka jaringan HP (Wi-Fi `wlan` maupun Hotspot `ap`/`swlan`) tanpa konflik port.

### 🛠️ Persiapan Awal (Laptop / PC & HP)
1. **Laptop / PC (Linux / macOS / WSL):** Pastikan `python` dan `adb` (`android-tools`) sudah terpasang.
   ```bash
   git clone https://github.com
   cd ar-star-tracker
   python -m venv .venv
   source .venv/bin/activate
   pip install -r requirements.txt
   chmod +x start.sh wifi.sh fix.sh
   ```
2. **Smartphone Android (Berlaku untuk Semua HP):**
   - Buka **Settings > About Phone**, ketuk **Build Number** 7 kali untuk mengaktifkan **Developer Options**.
   - Masuk ke **Developer Options**, aktifkan **USB Debugging**.
   - Saat pertama kali dicolokkan ke Laptop / PC, centang **Always allow from this computer** lalu ketuk **Allow / Izinkan**.

### 🚀 Cara Menjalankan
1. **Mode Kabel USB (`./start.sh`):**
   - Colokkan kabel USB dari HP ke Laptop / PC, jalankan `./start.sh`, lalu buka `http://localhost:8000` di browser Laptop / PC dan HP.
2. **Mode Wireless via Wi-Fi / Hotspot (`./wifi.sh`):**
   - Hubungkan Laptop / PC dan HP ke Wi-Fi yang sama (atau nyalakan **Hotspot Pribadi** di HP dan sambungkan Laptop / PC ke Hotspot tersebut).
   - Colokkan kabel USB sebentar untuk inisialisasi awal, lalu jalankan `./wifi.sh`.
   - Ketuk **Allow** di layar HP jika diminta, tekan **Enter** di terminal, lalu **cabut kabel USB**.
   - Buka `http://localhost:8000` di browser HP dan bawa HP keluar ruangan dengan bebas.
3. **Reset Koneksi jika Bermasalah (`./fix.sh`):**
   - Jalankan `./fix.sh` untuk membersihkan sesi ADB yang menggantung.

---

## 🇬🇧 English Version

### 📖 Project Overview
A zero-hardware web-based **Push-To Celestial & Satellite Tracker** powered by **Augmented Reality (AR)**, combining a **Laptop / PC** (`FastAPI` + `Uvicorn`) ephemeris control station with an Android smartphone camera viewfinder via **USB ADB** or **ADB Wireless (Wi-Fi / Personal Hotspot)**.

### ✨ Key Features
- **Real-Time Sky Catalog:** Dynamically computes visible celestial objects above the horizon (day or night) based on Earth's rotation and observer coordinates.
- **TLE Satellite Tracking:** Tracks artificial satellite orbits using local Two-Line Element (`tle_cache.json`) data.
- **AR Ghost Overlay:** Uses the smartphone's gyroscope, accelerometer, and magnetometer to render directional arrows and visual target overlays directly onto the live camera feed.
- **Universal USB & Wireless Support:** Automatically detects various Android network interfaces (Wi-Fi `wlan` and Personal Hotspot `ap`/`swlan`) without port conflicts.

### 🛠️ Setup & Installation (Laptop / PC & Smartphone)
1. **Laptop / PC (Linux / macOS / WSL):** Ensure `python` and `adb` (`android-tools`) are installed.
   ```bash
   git clone https://github.com
   cd ar-star-tracker
   python -m venv .venv
   source .venv/bin/activate
   pip install -r requirements.txt
   chmod +x start.sh wifi.sh fix.sh
   ```
2. **Android Smartphone (Works on Any Device):**
   - Go to **Settings > About Phone** and tap **Build Number** 7 times to enable **Developer Options**.
   - Open **Developer Options** and enable **USB Debugging**.
   - When prompted on the phone screen upon connecting to your Laptop / PC, check **Always allow from this computer** and tap **Allow**.

### 🚀 How to Run
1. **USB Cable Mode (`./start.sh`):**
   - Connect your smartphone via USB, run `./start.sh`, and open `http://localhost:8000` on both your Laptop / PC and smartphone browsers.
2. **Wireless Mode via Wi-Fi / Hotspot (`./wifi.sh`):**
   - Connect your Laptop / PC and smartphone to the same Wi-Fi network (or enable **Personal Hotspot** on your phone and connect your Laptop / PC to it).
   - Briefly plug in the USB cable for initial handshake and run `./wifi.sh`.
   - Tap **Allow** on your phone if prompted, press **Enter** in the terminal, and **unplug the USB cable**.
   - Open `http://localhost:8000` in your phone's browser and move freely outdoors.
3. **Reset Stuck Connections (`./fix.sh`):**
   - Run `./fix.sh` to cleanly terminate and restart any hanging ADB sessions.
