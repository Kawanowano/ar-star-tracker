# Zero-Hardware AR Star Tracker

Sistem pelacak objek langit (Push-To) berbasis web dan Augmented Reality (AR) menggunakan laptop Linux (FastAPI) dan smartphone Android melalui USB atau ADB Wireless (Wi-Fi / Hotspot).

## Fitur Utama
- **Real-Time Sky Catalog:** Menghitung objek langit di atas cakrawala secara waktu nyata mengikuti rotasi Bumi dan lokasi perangkat (siang maupun malam hari).
- **TLE Satellite Tracking:** Melacak orbit satelit buatan menggunakan data TLE lokal.
- **AR Ghost Overlay:** Memanfaatkan giroskop, akselerometer, dan magnetometer HP untuk memandu arah pandang langsung di kamera.
- **Universal USB & Wireless Support:** Otomatis mendeteksi berbagai antarmuka jaringan HP (Wi-Fi `wlan` maupun Hotspot `ap`/`swlan`) tanpa konflik port.

## Persiapan Awal (Laptop & HP)
1. **Laptop Linux:** Pastikan `python` dan `android-tools` (`adb`) sudah terpasang.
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
   - Saat pertama kali dicolokkan ke laptop, centang **Always allow from this computer** lalu ketuk **Allow / Izinkan**.

## Cara Menjalankan
1. **Mode Kabel USB (`./start.sh`):**
   - Colokkan kabel USB dari HP ke laptop, jalankan `./start.sh`, lalu buka `http://localhost:8000` di browser laptop dan HP.
2. **Mode Wireless via Wi-Fi / Hotspot (`./wifi.sh`):**
   - Hubungkan laptop dan HP ke Wi-Fi yang sama (atau nyalakan **Hotspot Pribadi** di HP dan sambungkan laptop ke Hotspot tersebut).
   - Colokkan kabel USB sebentar untuk inisialisasi awal, lalu jalankan `./wifi.sh`.
   - Ketuk **Allow** di layar HP jika diminta, tekan **Enter** di terminal, lalu **cabut kabel USB**.
   - Buka `http://localhost:8000` di browser HP dan bawa HP keluar ruangan dengan bebas.
3. **Reset Koneksi jika Bermasalah (`./fix.sh`):**
   - Jalankan `./fix.sh` untuk membersihkan sesi ADB yang menggantung.
