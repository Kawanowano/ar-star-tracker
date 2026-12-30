# Zero-Hardware AR Star Tracker (Push-To Celestial Finder)

## Bahasa Indonesia

### Deskripsi Proyek
Sistem pelacak objek langit (Push-To) berbasis web dan Augmented Reality (AR) menggunakan **Laptop / PC** (`FastAPI` + `Uvicorn`) dan smartphone Android melalui **USB ADB** atau **ADB Wireless (Wi-Fi / Hotspot Pribadi)**.

### Fitur Utama
- **Real-Time Sky Catalog:** Menghitung objek langit (bintang seperti *Acrux*, rasi seperti *Scorpius*, hingga planet) di atas cakrawala secara waktu nyata mengikuti rotasi Bumi dan lokasi perangkat (siang maupun malam hari).
- **TLE Satellite Tracking:** Melacak orbit satelit buatan menggunakan data TLE lokal (`tle_cache.json`).
- **AR Ghost Overlay:** Memanfaatkan giroskop, akselerometer, dan magnetometer HP untuk memandu arah pandang langsung di kamera.
- **Universal USB & Wireless Support:** Otomatis mendeteksi antarmuka Wi-Fi (`wlan`) maupun Hotspot (`ap`/`swlan`) tanpa konflik port.

### Persiapan Awal (Laptop / PC & HP)
1. **Laptop / PC (Linux / macOS / WSL):** Pastikan `python` dan `adb` (`android-tools`) terpasang:
   - `git clone https://github.com && cd ar-star-tracker`
   - `python -m venv .venv && source .venv/bin/activate`
   - `pip install -r requirements.txt && chmod +x start.sh wifi.sh fix.sh`
2. **Smartphone Android (Semua Perangkat):**
   - Buka **Settings > About Phone**, ketuk **Build Number** 7 kali untuk mengaktifkan **Developer Options**.
   - Aktifkan **USB Debugging**, lalu centang **Always allow from this computer** & ketuk **Allow** saat dicolokkan ke Laptop / PC.

### Cara Menjalankan
1. **Mode Kabel USB (`./start.sh`):** Colokkan kabel USB, jalankan `./start.sh`, lalu buka `http://localhost:8000` di browser Laptop / PC dan HP.
2. **Mode Wireless Wi-Fi / Hotspot (`./wifi.sh`):** Hubungkan Laptop / PC dan HP ke jaringan Wi-Fi atau **Hotspot Pribadi** yang sama. Colokkan kabel USB sebentar, jalankan `./wifi.sh`, ketuk **Allow** di HP, tekan **Enter** di terminal, lalu **cabut kabel USB** dan buka `http://localhost:8000` di HP.
3. **Reset Koneksi (`./fix.sh`):** Jalankan `./fix.sh` jika terjadi sesi ADB menggantung.

---

## English Version

### Project Overview
A zero-hardware web-based **Push-To Celestial & Satellite Tracker** powered by **Augmented Reality (AR)**, combining a **Laptop / PC** (`FastAPI` + `Uvicorn`) ephemeris control station with an Android smartphone camera viewfinder via **USB ADB** or **ADB Wireless (Wi-Fi / Personal Hotspot)**.

### Key Features
- **Real-Time Sky Catalog:** Dynamically computes visible celestial objects above the horizon (day or night) based on Earth's rotation and observer coordinates.
- **TLE Satellite Tracking:** Tracks artificial satellite orbits using local Two-Line Element (`tle_cache.json`) data.
- **AR Ghost Overlay:** Uses the smartphone's gyroscope, accelerometer, and magnetometer to render directional arrows and visual target overlays directly onto the live camera feed.
- **Universal USB & Wireless Support:** Automatically detects Android Wi-Fi (`wlan`) and Personal Hotspot (`ap`/`swlan`) interfaces without port conflicts.

### Setup & Installation (Laptop / PC & Smartphone)
1. **Laptop / PC (Linux / macOS / WSL):** Ensure `python` and `adb` (`android-tools`) are installed:
   - `git clone https://github.com && cd ar-star-tracker`
   - `python -m venv .venv && source .venv/bin/activate`
   - `pip install -r requirements.txt && chmod +x start.sh wifi.sh fix.sh`
2. **Android Smartphone (Works on Any Device):**
   - Open **Settings > About Phone**, tap **Build Number** 7 times to enable **Developer Options**.
   - Enable **USB Debugging**, check **Always allow from this computer**, and tap **Allow** when prompted.

### How to Run
1. **USB Cable Mode (`./start.sh`):** Plug in USB, run `./start.sh`, and open `http://localhost:8000` on both Laptop / PC and phone browsers.
2. **Wireless Mode via Wi-Fi / Hotspot (`./wifi.sh`):** Connect your Laptop / PC and phone to the same Wi-Fi or **Personal Hotspot**. Briefly plug in USB, run `./wifi.sh`, tap **Allow** on your phone, press **Enter** in the terminal, **unplug the USB cable**, and open `http://localhost:8000` on your phone.
3. **Reset Stuck Connections (`./fix.sh`):** Run `./fix.sh` to cleanly reset hanging ADB sessions.
