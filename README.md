# 🔭 Zero-Hardware AR Star Tracker (Push-To Celestial Finder)

Sistem pelacak objek langit (*Push-To*) berbasis web dan **Augmented Reality (AR)** menggunakan laptop Linux (`FastAPI` + `Uvicorn`) dan smartphone Android lewat koneksi **USB ADB**.

> 🤝 **Status Proyek / Project Status:**
> **Terbuka untuk diperbaiki dan disempurnakan.** *(Open for fixes, contributions, and further improvements.)*

---

## 🇮🇩 Bahasa Indonesia

### ⚠️ Peringatan Penting (Koneksi Wireless / Wi-Fi)
Saat ini **fitur koneksi nirkabel (ADB Wireless / Wi-Fi) masih bermasalah** dan telah dihapus sementara dari skrip utama karena sering mengalami pemutusan koneksi mendadak (*drop/RNS*) dari server serta memicu konflik sesi ganda (`adb: error: more than one device/emulator`) ketika kabel USB dicolokkan kembali. **Gunakan mode kabel USB langsung (`./start.sh`) untuk kestabilan penuh.**

### ✨ Fitur Utama
- **Real-Time Sky Catalog & Ephemeris:** Menampilkan daftar objek langit (bintang seperti *Acrux*, rasi seperti *Scorpius*, hingga planet) yang berada di atas kepala sesuai koordinat lokasi dan waktu perangkat—terus diperbarui mengikuti rotasi Bumi baik siang maupun malam hari.
- **TLE Satellite Tracking:** Mendukung pelacakan orbit satelit buatan menggunakan data cache TLE lokal (`tle_cache.json`).
- **Sensor Fusion & Ghost Overlay:** Memanfaatkan giroskop, akselerometer, dan magnetometer HP untuk menampilkan panah arah, Azimuth, Altitude, serta bayangan visual objek (*Ghost Overlay*) langsung di layar kamera.

### ⚠️ Kekurangan & Keterbatasan
- **Belum Mendukung Mode Wireless Secara Stabil:** Koneksi ADB via Wi-Fi TCP/IP masih tidak stabil (sering terputus dari server) sehingga saat ini wajib menggunakan kabel USB.
- **Sensitivitas Magnetometer:** Akurasi penunjukan arah bergantung pada kalibrasi kompas internal smartphone yang rentan terhadap gangguan medan magnet di sekitar.

### 🛠️ Cara Instalasi
```bash
git clone https://github.com
cd ar-star-tracker
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```
*(Pastikan `android-tools` / `adb` sudah terpasang di sistem Linux dan **USB Debugging** aktif di HP Android).*

### 🚀 Cara Menjalankan & Reset Error ADB
- **Menjalankan Server & Koneksi USB (`./start.sh`):**
  ```bash
  ./start.sh
  ```
  *(Otomatis membersihkan sesi `adb disconnect` yang menggantung, membuka `adb reverse tcp:8000 tcp:8000`, dan menjalankan server di `http://localhost:8000`.)*
- **Reset Bersih / Kill ADB Server jika Error (`./fix.sh`):**
  Jika muncul error `adb: error: more than one device/emulator` atau koneksi terputus, jalankan:
  ```bash
  ./fix.sh
  ```
  *(Atau jalankan secara manual: `adb disconnect && adb kill-server && adb start-server`.)*

---

## 🇬🇧 English Version

### ⚠️ Important Warning (Wireless / Wi-Fi Mode)
**ADB Wireless (Wi-Fi) mode is currently unstable and has been removed** from the helper scripts due to frequent server disconnections and conflicting device sessions (`adb: error: more than one device/emulator`) when reconnecting via USB. **Please use a direct USB cable connection (`./start.sh`).**

### 📖 Overview & Limitations
A zero-hardware Push-To celestial and satellite tracker combining a Linux FastAPI ephemeris control station with an Android AR camera viewfinder via USB ADB.
- **Features:** Real-time visible sky catalog (continuously updated with Earth's rotation, day or night), TLE satellite orbit tracking, and live AR Ghost Overlay alignment.
- **Limitations:** Wireless ADB mode is currently broken/unstable; internal smartphone magnetometer accuracy is susceptible to local magnetic interference.
- **Usage:** Run `./start.sh` to start the USB ADB tunnel and Uvicorn server on port `8000`, or run `./fix.sh` (`adb disconnect && adb kill-server && adb start-server`) to cleanly reset stuck ADB sessions.

> **Open for fixes, contributions, and improvements.**
