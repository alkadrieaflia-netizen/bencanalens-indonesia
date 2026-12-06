# Third-Party Notices & License Audit — BencanaLens Indonesia (Neo Web)

Audit ini memuat komponen pihak ketiga yang **benar-benar dipakai** oleh deployment
statis `WEB_APPLICATION/`. Status diverifikasi = ada bukti langsung dari berkas sumber
atau repositori resmi. Status `UNKNOWN` berarti lisensi tidak tercatat dalam paket
proyek dan **tidak boleh diklaim**.

Tanggal audit: 6 Desember 2026.

---

## 1. Komponen runtime website (ikut dideploy)

| Komponen | Bukti / versi | Lisensi | Status |
|---|---|---|---|
| plotly.js v3.3.1 | header `assets/plotly.min.js`: `Licensed under the MIT license`, Copyright 2012-2025 Plotly, Inc. | MIT | TERVERIFIKASI |
| MapLibre GL JS (di dalam bundel plotly, kelas `.maplibregl-*`) | `https://github.com/maplibre/maplibre-gl-js/blob/main/LICENSE.txt` | BSD-3-Clause (MapLibre contributors; memuat kode mapbox-gl-js v1.13 berlisensi BSD-3-Clause, glfx.js MIT, d3-color BSD-3-Clause) | TERVERIFIKASI |
| Font Plus Jakarta Sans | dimuat runtime dari `fonts.googleapis.com` | SIL Open Font License 1.1 | TERVERIFIKASI (`google/fonts/ofl/plusjakartasans/OFL.txt`) |
| Font Space Grotesk | dimuat runtime dari `fonts.googleapis.com` | SIL Open Font License 1.1 | TERVERIFIKASI (`google/fonts/ofl/spacegrotesk/OFL.txt`) |
| Font JetBrains Mono | dimuat runtime dari `fonts.googleapis.com` | SIL Open Font License 1.1 | TERVERIFIKASI (`google/fonts/ofl/jetbrainsmono/OFL.txt`) |
| Tile peta OpenStreetMap | dipakai Plotly `type:'scattermap'`, `map.style:'open-street-map'` → `https://tile.openstreetmap.org/...` | Data OSM: ODbL (OpenStreetMap Foundation) | TERVERIFIKASI (`openstreetmap.org/copyright`) |
| @playwright/test (devDependency) | `node_modules/@playwright/test/LICENSE` | Apache License 2.0 | TERVERIFIKASI — hanya untuk pengujian lokal, tidak ikut dideploy |

Catatan teknis:

- Ketiga font **tidak dibundel** ke repository; hanya diambil dari Google Fonts saat
  runtime. Jika CDN tidak terjangkau, tampilan memakai font sistem pengganti tanpa
  mengubah layout.
- Atribusi peta **sudah tampil di antarmuka**: kontrol MapLibre merender
  `© OpenStreetMap contributors` pada rute Overview dan Spatial (diverifikasi pada DOM).
  Berkas ini melengkapi keterangan tersebut dengan status lisensi ODbL.
- Kebijakan tile OSM (`tile.openstreetmap.org`) membatasi penggunaan trafik produksi
  yang berat. Untuk trafik publik yang besar, pertimbangkan proxy/CDN tile sendiri
  tanpa mengubah komponen visual.

## 2. Data dan aset

| Item | Status | Keterangan |
|---|---|---|
| Dataset sumber BNPB (`data.bnpb.go.id`) | **UNKNOWN (lisensi)** | Ditautkan sebagai sumber di footer situs. Lisensi/ToA dataset tidak tercatat dalam paket proyek. **Dataset mentah tidak diunggah** ke repository maupun deployment (`data/` masuk `.gitignore`). |
| GeoJSON provinsi (kandidat) | **UNKNOWN (provenance/CRS/licence) — publikasi FAIL** | Sesuai `ACADEMIC_AUDITS/GEOSPATIAL/GEOSPATIAL_PUBLICATION_DECISION.md`. **Dikecualikan dari bundle publik**: tidak ada di `assets/data.js`, tidak ada di repository. KPI Overview kini menampilkan status `Dikecualikan`. |
| GeoJSON kabupaten | Dikarantina | Tidak ikut dikirim. |
| `assets/logo.png` | Aset milik proyek | Logo resmi aplikasi. |
| `assets/login-volcano.jpg` | **UNKNOWN (asal-usul)** | Gambar login dari paket sumber proyek; jejak lisensi tidak tercatat. Tidak ada klaim pihak ketiga. |
| `assets/impact-draft.js.txt` | Tidak dideploy | Draft tidak dipakai halaman mana pun; masuk `.gitignore`. |
| Bundel `assets/data.js` | Turunan internal | Agregat publik hasil `build_data.py`. Tidak memuat file mentah, kredensial, maupun geometri kandidat. |

## 3. Komponen lokal yang tidak ikut deployment

- Aplikasi Streamlit (`app.py`, `requirements.txt`: `streamlit`, `pandas`, `numpy`)
  hanya untuk penggunaan lokal. Lisensi mengikuti paket upstream masing-masing —
  **tidak diverifikasi dalam audit ini** karena tidak ikut dikirim ke publik.
- `server.py` (gerbang login lokal) tidak berjalan di Vercel; tombol logout otomatis
  disembunyikan pada domain `*.vercel.app`.

## 4. Teks lisensi yang wajib ikut disertakan

### MIT (plotly.js)

```
Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

### SIL Open Font License 1.1 (ketiga font)

Teks lengkap: <https://scripts.sil.org/OFL> — hak pakai, bundling, dan
redistribusi diizinkan dengan syarat penambahan notice hak cipta dan lisensi,
dan font tidak dijual secara terpisah. Berkas font tidak disertakan di
repository ini, sehingga kewajiban redistribusi tidak terpicu.

### BSD-3-Clause (MapLibre GL JS, di dalam `plotly.min.js`)

Redistribution and use in source and binary forms, with or without modification,
are permitted provided that the following conditions are met: Redistributions of
source code must retain the above copyright notice; reproductions in binary form
must reproduce the above copyright notice; neither the name of the copyright
holder nor the names of its contributors may be used to endorse products derived
from this software without specific prior written permission. Full text:
<https://github.com/maplibre/maplibre-gl-js/blob/main/LICENSE.txt>

### ODbL (data OpenStreetMap)

Data peta OSM dilisensikan Open Database License (ODbL) oleh OpenStreetMap
Foundation. Wajib mencantumkan kredit dan ketersediaan lisensi basis data:
<https://www.openstreetmap.org/copyright>. Atribusi sudah ditampilkan pada
kontrol peta di aplikasi.

## 5. Kesimpulan audit

- **Boleh dipublikasikan:** seluruh komponen runtime di bagian 1 sudah punya
  lisensi terdokumentasi dan kewajiban atribusi terpenuhi di antarmuka.
- **Tidak dipublikasikan (oleh karena itu tidak menghalangi peluncuran):**
  dataset mentah BNPB, GeoJSON kandidat, GeoJSON kabupaten, berkas audit, dan
  ZIP rilis.
- **Tindak lanjut sebelum mempublikasikan dataset mentah:** verifikasi lisensi
  dataset BNPB serta provenance/CRS/lisensi geometri administratif. Status
  keduanya tetap `UNKNOWN` sampai ada bukti tertulis.
