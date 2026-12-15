# EduMap Banda Aceh — Proyek UAS SIG

WebGIS untuk visualisasi persebaran fasilitas pendidikan di Kota Banda Aceh.

## Teknologi
- HTML, CSS, JavaScript
- Leaflet.js
- OpenStreetMap
- GeoJSON

## 1. Persiapan
1. Ekstrak folder proyek.
2. Buka folder `UAS-SIG-EduMap` di Visual Studio Code.
3. Pasang ekstensi **Live Server** di VS Code (jika belum ada).
4. Pastikan file data tersedia di `data/sekolah.geojson`.

## 2. Mengambil data sekolah
1. Buka https://overpass-turbo.eu/
2. Jalankan query Overpass untuk wilayah Kota Banda Aceh.
3. Periksa hasilnya pada peta.
4. Export sebagai GeoJSON.
5. Simpan/replace file hasil unduhan sebagai `data/sekolah.geojson`.

Contoh query Overpass Turbo (jalankan di Overpass Turbo):
```overpass
[out:json][timeout:60];
{{geocodeArea:Banda Aceh}}->.searchArea;
(
  nwr["amenity"="school"](area.searchArea);
  nwr["amenity"="college"](area.searchArea);
  nwr["amenity"="university"](area.searchArea);
);
out center tags;
```
Catatan: query bisa menghasilkan objek dengan atribut yang tidak lengkap atau jenis pendidikan yang belum jelas. Periksa dan bersihkan dataset sebelum analisis/laporan. Jika area tidak ditemukan oleh geocoder, pilih area Banda Aceh di peta dan gunakan batas area yang sesuai.

## 3. Menjalankan aplikasi
1. Di VS Code, klik kanan `index.html`.
2. Pilih **Open with Live Server**.
3. Browser akan membuka aplikasi.
4. Pastikan koneksi internet aktif karena Leaflet dan tile peta dimuat dari CDN/layanan online.

Jangan menjalankan dengan klik dua kali `index.html`, karena browser dapat membatasi pembacaan file GeoJSON melalui `fetch()`.

## 4. Struktur folder
```text
UAS-SIG-EduMap/
├── index.html
├── style.css
├── script.js
├── README.md
├── data/
│   └── sekolah.geojson
└── dokumentasi/
    └── screenshot/
```

## 5. Cara kerja aplikasi
- `index.html`: struktur halaman dan elemen antarmuka.
- `style.css`: tata letak, warna, dan responsivitas.
- `script.js`: inisialisasi peta, membaca GeoJSON, marker, popup, pencarian, filter, statistik, dan lokasi pengguna.
- `data/sekolah.geojson`: dataset spasial dan atribut sekolah.

Aplikasi membaca GeoJSON sebagai `FeatureCollection` dengan geometri `Point` berkoordinat `[longitude, latitude]`. Properti yang umum digunakan antara lain `name`, `addr:street`, `addr:suburb`, `addr:city`, dan tag jenis sekolah.

## 6. Pengujian
Uji minimal:
1. Halaman dan peta berhasil dimuat.
2. Semua objek valid dari GeoJSON tampil sebagai marker.
3. Popup menampilkan nama dan alamat/atribut yang tersedia.
4. Pencarian nama sekolah berfungsi.
5. Filter kategori berfungsi.
6. Tombol reset mengembalikan filter.
7. Tombol lokasi bekerja setelah izin lokasi diberikan.
8. Tampilan dapat digunakan di layar kecil.

Catat hasil nyata setiap pengujian pada laporan. Jangan menyatakan berhasil sebelum diuji.

## 7. Catatan akademik dan atribusi
- Cantumkan sumber data OpenStreetMap dan tanggal pengambilan data.
- Cantumkan atribusi peta: © OpenStreetMap contributors.
- Periksa ketentuan Open Database License (ODbL): https://www.openstreetmap.org/copyright
- Data OpenStreetMap bersifat kolaboratif dan dapat tidak lengkap. Validasi data, hapus duplikasi, periksa koordinat, dan jelaskan keterbatasan dataset di laporan.
- Jangan mengarang jumlah sekolah atau hasil pengujian.
