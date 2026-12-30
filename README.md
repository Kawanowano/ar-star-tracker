# Zero-Hardware AR Star Tracker

Sistem pelacak objek langit (Push-To) berbasis web dan Augmented Reality (AR) menggunakan laptop Linux dan smartphone Android lewat koneksi USB ADB.

## Fitur Utama (Bahasa Indonesia)
- **Real-Time Sky Catalog & Ephemeris:** Menghitung objek langit (bintang seperti Acrux, rasi seperti Scorpius, hingga planet) yang berada di atas cakrawala secara waktu nyata berdasarkan lokasi geografis dan waktu pengamat (mengikuti rotasi Bumi baik siang maupun malam hari).
- **TLE Satellite Tracking:** Mendukung pelacakan orbit satelit buatan menggunakan data cache TLE lokal.
- **Sensor Fusion & Ghost Overlay:** Memanfaatkan giroskop, akselerometer, dan magnetometer HP untuk menampilkan panah arah, Azimuth, Altitude, serta bayangan objek (Ghost Overlay) langsung di layar kamera.

## Overview (English)
A zero-hardware Push-To celestial and satellite tracker combining a Linux ephemeris control station with an Android AR camera finder via USB ADB.
- Computes real-time visible sky objects (including daytime celestial positions like Scorpius or Acrux) dynamically updated with Earth's rotation and observer coordinates.
- Supports TLE satellite orbit tracking and live AR Ghost Overlay alignment.
