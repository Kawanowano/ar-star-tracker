# 🔭 Zero-Hardware AR Star Tracker (Push-To Celestial Finder)

![Python](https://shields.io)
![Sensor Fusion](https://shields.io)
![Augmented Reality](https://shields.io)
![Zero Hardware](https://shields.io)

---

## 🇮🇩 Bahasa Indonesia

### 📖 Deskripsi Proyek
**Zero-Hardware AR Star Tracker** adalah sistem pelacak objek langit (*Push-To Digital Setting Circles*) berbasis perangkat lunak dan **Augmented Reality (AR)** yang dirancang tanpa membeli motor *stepper*, dudukan ekuatorial bermotor, maupun mikrokontroler tambahan.

Proyek ini mengubah **laptop Linux** menjadi stasiun pengendali koordinat langit dan **smartphone Android** menjadi jendela bidik kamera (*optical finder*) pintar yang memandu arah tangan pengguna menuju target bintang, planet, atau objek *deep-sky* secara *real-time*.

---

### ⚙️ Cara Kerja & Fitur Utama
1. **Control Station (Laptop Linux):**
   * Menghitung koordinat horizontal langit (**Azimuth & Altitude**) dari suatu objek target berdasarkan posisi geografis pengamat dan waktu saat ini.
   * Mengirimkan data target secara waktu nyata ke smartphone melalui jalur komunikasi lokal USB (`adb reverse`).
2. **AR Camera Finder & Sensor Fusion (Smartphone Android):**
   * Membaca orientasi kemiringan dan arah kompas smartphone menggunakan sensor bawaan (**Giroskop, Akselerometer, dan Magnetometer**).
   * Menampilkan tampilan kamera langsung lengkap dengan **panah penunjuk arah**, nilai **Azimuth & Altitude**, nama objek target, serta fitur **Ghost Overlay** (bayangan visual objek langit di layar) sehingga pengguna dapat menyelaraskan posisi objek dengan mudah tanpa mencari dalam gelap.

---

### ✅ Kelebihan & ⚠️ Keterbatasan
* **Kelebihan:** Biaya nol rupiah untuk perangkat keras tambahan; antarmuka AR intuitif (*Ghost Overlay*) yang mengatasi masalah *star-hopping* manual; koneksi USB berlatensi rendah tanpa butuh internet di lapangan.
* **Keterbatasan:** Akurasi penunjukan arah bergantung pada kalibrasi magnetometer/kompas internal smartphone yang rentan terhadap gangguan medan magnet di sekitar.

---
---

## 🇬🇧 English Version

### 📖 Project Overview
**Zero-Hardware AR Star Tracker** is a software-defined **Push-To celestial tracking system** built using only a Linux laptop, an Android smartphone, and a USB cable—eliminating the high cost of motorized equatorial mounts, stepper motors, and external IMU modules.

### ⚙️ How It Works & Key Features
* **Laptop Control Station:** Computes target celestial coordinates (**Azimuth & Altitude**) and transmits tracking commands to the smartphone via local USB port forwarding (`adb reverse`).
* **Smartphone AR Viewfinder:** Uses built-in inertial sensors (**Gyroscope, Accelerometer, Magnetometer**) to overlay directional arrows, live Azimuth/Altitude readouts, target names, and a **Ghost Overlay** directly onto the live camera feed for effortless visual alignment.
