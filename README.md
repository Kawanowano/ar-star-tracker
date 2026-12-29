# Star Tracker AR

Aplikasi web untuk melihat bintang terang, planet, dan empat rasi utama, memilih target dari laptop, lalu mengarahkannya dari HUD kamera ponsel. Backend menghitung koordinat horizontal topocentric dengan Astropy dan mengirim daftar objek di atas horizon melalui WebSocket.

## Menjalankan backend

Gunakan Python 3.10 atau lebih baru. Dari direktori proyek:

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

Buka dashboard di `http://127.0.0.1:8000/`. Endpoint kamera AR tersedia di `/ar`.

## Menghubungkan ponsel Android lewat USB

Aktifkan USB debugging, sambungkan perangkat, lalu jalankan:

```bash
adb reverse tcp:8000 tcp:8000
```

Jika server dijalankan dengan `start-star`, buka `http://localhost:8000/ar` di Chrome Android. `localhost` dianggap secure context oleh browser sehingga kamera dan sensor dapat digunakan tanpa sertifikat HTTPS. Tekan **AKTIFKAN AR**, izinkan kamera, lokasi, dan sensor gerak/kompas. Buka dashboard di laptop melalui alamat server yang sama, izinkan lokasi, lalu pilih objek. Laptop dan ponsel perlu mengakses instance backend yang sama; jika laptop tidak berada di mesin server, buka dashboard memakai alamat LAN mesin server (port 8000).

## Cara kerja

- WebSocket `/ws` menerima pembaruan lokasi dan pilihan target, serta mengirim daftar langit dan target aktif.
- Astropy mengubah koordinat katalog J2000 dan ephemeris planet bawaan ke Azimuth/Altitude berdasarkan waktu UTC dan GPS. Bintang dan planet dengan Altitude ≤ 0° tidak dikirim. Posisi dihitung ulang tiap detik.
- Katalog memuat 50 bintang terang, Mercury sampai Saturn, serta garis sederhana Orion, Crux, Scorpius, dan Ursa Major.
- HUD memakai kompas dan kemiringan perangkat sebagai arah kamera perkiraan. Panah muncul saat target di luar area pandang; empat sudut hijau menyala saat selisih azimuth dan altitude masing-masing maksimal 5°.
- Ghost overlay memproyeksikan ikon target atau garis dan titik rasi ke bidang kamera memakai koordinat horizontal langsung dari katalog RA/Dec. Proyeksi memakai FOV horizontal default 52° karena browser mobile tidak menyediakan FOV lensa aktif; FOV vertikal mengikuti rasio layar.
- Arah kamera AR dihitung dari quaternion `alpha/beta/gamma` dan koreksi orientasi layar, lalu dipetakan ke ruang ENU. Stream `deviceorientationabsolute` diprioritaskan; sensor relatif dan kompas WebKit menjadi fallback. Offset kompas manual dapat digeser ±30° dari HUD.
- Night Mode memakai palet merah pada dashboard dan HUD AR, dengan preferensi tersimpan per browser. Filter Langit Kota membatasi daftar ke magnitudo ≤ 3.5 dan altitude ≥ 10°. Magnitudo bintang berasal dari katalog; magnitudo planet adalah estimasi fase dan jarak. Status langit memakai Altitude Matahari: Siang di atas 0°, Senja dari −18° sampai 0°, dan Malam di bawah −18°.
- ISS, Tiangong, dan Hubble dilacak dari TLE CelesTrak `stations`/`visual`; backend menyimpan `tle_cache.json` dan mencoba refresh saat data berumur lebih dari enam jam. Target satelit mengirim posisi dan range tiap detik beserta lintasan 30 detik ke depan. Cache TLE bawaan dan propagator Kepler/J2 menjaga fallback offline bila SGP4 belum tersedia.
- `/api/objects` mengembalikan katalog terakhir bersama jarak bintang dalam tahun cahaya dan jarak objek tata surya/satelit dalam kilometer (serta AU untuk Matahari dan planet).

Kalibrasi sensor perangkat dapat dilakukan dengan tombol **Kalibrasi** pada halaman AR. Sensor kompas ponsel bisa terpengaruh magnet dan casing, jadi lakukan kalibrasi ulang bila arah tampak bergeser.
