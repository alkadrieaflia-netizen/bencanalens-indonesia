# BencanaLens Indonesia — Web Application

Dashboard statis BencanaLens Neo untuk deployment publik. Seluruh visualisasi, Plotly, logo, dan bundle data publik dimuat lokal dari `assets/`.

## Local run

```powershell
python server.py
```

Buka `http://127.0.0.1:8502/index.html` bila port 8501 sedang digunakan.

## Production / Vercel

- Framework: **Other**
- Root directory: **`/` (default / kosong)** — repository root sudah berisi `index.html` (repo di-push dari `WEB_APPLICATION/`)
- Build command: **kosong**
- Output directory: **kosong**
- Install command: **kosong** (situs statis; `npm ci` opsional, hanya dipakai untuk test Playwright lokal)

Vercel melayani aplikasi sebagai situs statis. Autentikasi `server.py` hanya untuk localhost dan tidak berlaku pada deployment publik; tombol logout lokal otomatis disembunyikan pada domain `*.vercel.app`.

## Public-data boundary

`assets/data.js` berisi agregat publik yang dibutuhkan dashboard. Direktori `data/`, audit lokal, database SQLite, arsip, serta GeoJSON kandidat tidak diunggah ke repository/deployment publik. Peta Neo menggunakan titik referensi provinsi dan bukan batas administratif terverifikasi.

## Lisensi & pihak ketiga

Komponen pihak ketiga, status verifikasi lisensi, atribusi peta OpenStreetMap, dan daftar item yang sengaja tidak dipublikasikan dicatat di [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).

## Validation

```powershell
npm run test:model
npm run test:qa
```
