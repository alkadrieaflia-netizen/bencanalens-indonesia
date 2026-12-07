'use strict';

/* Spatial Analysis — research dashboard module.
   Uses the same design language as researchOverview() in overview.js. */
function researchSpatial() {
  const o = D.overview;
  const theme = getComputedStyle(document.body);
  const pal = ['--cyan', '--amber', '--blue', '--yellow'].map(v => theme.getPropertyValue(v).trim())
    .concat(['#a78bfa', '#43b692', '#e67191', '#8ca4ba', '#8897db']);

  const section = (n, title, description, page) =>
    `<div class="section-heading"><div><div class="eyebrow">${n}</div><h2>${title}</h2><p>${description}</p></div>${page ? `<a href="#${page}">Analisis lengkap ↗</a>` : ''}</div>`;
  const panel = (tag, title, desc, id, source, tall = false) =>
    `<article class="card chart-card"><span class="badge teal">${tag}</span><h3>${title}</h3><p>${desc}</p><div id="${id}" class="chart ${tall ? 'tall' : ''}" role="img" aria-label="${esc(title)}"></div><div class="chart-source">${source}</div></article>`;
  const metric = (tag, value, title, desc, foot, accent = 'var(--cyan)') =>
    `<article class="card kpi" style="--accent:${accent}"><div class="tag">${tag}</div><div class="value">${value}</div><b>${title}</b><p>${desc}</p><div class="kpi-foot">${foot}</div></article>`;
  const mini = (tag, value, desc) =>
    `<div class="mini-stat"><span class="tag">${tag}</span><strong>${value}</strong><small>${desc}</small></div>`;
  const provName = p => String(p || '—').replace(/\s+/g, ' ').trim().toLowerCase().replace(/\b\w/g, m => m.toUpperCase());
  const pct = n => (Math.round(n * 100) / 100).toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '%';
  const num = n => fmt(n);
  const seriesOpts = top => top.map(p => `<option value="${esc(p.name)}">${esc(provName(p.name))}</option>`).join('');

  const provinces = (o.provinces || []).slice().sort((a, b) => b.value - a.value);
  const provTotal = o.province_total || sum(provinces, 'value');
  const natTotal = o.total || 50242;
  const recon = D.reconciliation_2010_2024 || [];
  const reconDiff = recon.reduce((a, r) => a + r.difference_province_minus_national, 0);
  const reconNonzero = recon.filter(r => r.difference_province_minus_national !== 0).length;
  const actualProv = (D.actual_2026_province || []).map(r => ({ province: r.province, rows: r.source_rows })).sort((a, b) => b.rows - a.rows);
  const actualTop15 = actualProv.slice(0, 15);
  const actualTotal = o.actual_total || 2414;
  const actualTop3 = actualProv.slice(0, 3).reduce((a, r) => a + r.rows, 0);

  /* province × year matrix 2010–2024 + 2025 events */
  const byYearProv = {};
  P.forEach(r => {
    const y = r.year;
    (byYearProv[y] = byYearProv[y] || []).push({ year: y, province: r.province, events: r.events, latitude: r.latitude, longitude: r.longitude });
  });
  const q2025 = Q.filter(r => r.year === 2025 && r.metric === 'events');
  const q25agg = {};
  q2025.forEach(r => {
    const k = r.province;
    if (!q25agg[k]) q25agg[k] = { year: 2025, province: k, events: 0, latitude: r.latitude, longitude: r.longitude };
    q25agg[k].events += +(r.value || 0);
  });
  Object.values(q25agg).forEach(r => (byYearProv[2025] = byYearProv[2025] || []).push(r));
  const allYears = years.slice();
  const leaders = allYears.map(y => {
    const best = (byYearProv[y] || []).slice().sort((a, b) => b.events - a.events)[0];
    return { year: y, province: best ? best.province : '—', events: best ? best.events : 0 };
  });
  const jtLeads = leaders.filter(r => r.province === 'JAWA TENGAH').length;
  const jbLeads = leaders.filter(r => r.province === 'JAWA BARAT').length;
  const peakPY = allYears.flatMap(y => (byYearProv[y] || []).map(r => ({ year: y, province: r.province, events: r.events })))
    .sort((a, b) => b.events - a.events)[0];
  const top3sum = provinces.slice(0, 3).reduce((a, r) => a + r.value, 0);
  const top10sum = provinces.slice(0, 10).reduce((a, r) => a + r.value, 0);

  $('main').innerHTML = `
    <section class="overview-hero"><div>
      <div class="badges"><span class="badge">BencanaLens / Spatial Analysis</span><span class="badge teal">Spatio-Temporal Intelligence</span></div>
      <h1>Spatial Analysis — <span class="gradient-title">Distribusi Wilayah &amp; Dinamika Spasial</span></h1>
      <p>Analisis distribusi geografis kejadian, perubahan frekuensi antarwilayah dari waktu ke waktu, konsentrasi kejadian, karakteristik provinsi, dan keterbatasan data spasial. Peta yang ditampilkan merupakan <strong>peta distribusi frekuensi kejadian</strong>, bukan peta risiko, kerawanan, ataupun probabilitas terjadinya bencana.</p>
    </div><div class="hero-total"><span class="glyph">◎</span><small>AGREGAT PROVINSI HISTORIS</small><strong>${num(provTotal)}</strong><small>Kejadian · 2010–2025 · ${provinces.length} label wilayah sumber</small></div></section>

    ${section('01 / SPATIAL DATA SCOPE', 'Cakupan dan karakteristik data spasial', 'Granularitas data dipertahankan terpisah agar interpretasi tidak melampaui dukungan sumber.', 'quality')}
    <article class="card"><div class="tablewrap"><table><thead><tr><th>Dataset</th><th>Granularitas</th><th>Fungsi analitik</th><th>Status di paket</th></tr></thead><tbody>
      <tr><td>fact_events_province_year_2010_2024</td><td>Provinsi × tahun</td><td>Analisis spasio-temporal historis 2010–2024</td><td><span class="badge teal">Tersedia</span></td></tr>
      <tr><td>fact_province_type_2024_2025</td><td>Provinsi × jenis × tahun</td><td>Distribusi provinsi 2025 dan filter jenis bersyarat</td><td><span class="badge teal">Tersedia</span></td></tr>
      <tr><td>overview.provinces</td><td>Provinsi</td><td>Agregat kumulatif 2010–2025 untuk peringkat dan peta</td><td><span class="badge teal">Turunan</span></td></tr>
      <tr><td>actual_2026_province</td><td>Provinsi (38)</td><td>Distribusi catatan aktual sementara 2026</td><td><span class="badge teal">Tersedia</span></td></tr>
      <tr><td>reconciliation_2010_2024</td><td>Tahun</td><td>Rekonsiliasi nasional dan provinsi</td><td><span class="badge teal">Tersedia</span></td></tr>
      <tr><td>Geometri GeoJSON provinsi</td><td>Fitur provinsi</td><td>Peta choropleth administratif</td><td><span class="badge teal">Tersedia (kandidat sumber)</span></td></tr>
      <tr><td>Geo audit / provinsi–jenis 2025</td><td>Fitur / tabel sumber</td><td>Audit kualitas spasial dan analisis provinsi–jenis</td><td><span class="badge teal">Tersedia (audit sumber)</span></td></tr>
    </tbody></table></div><div class="chart-source">Sumber: inventaris paket analitik BencanaLens. Keberadaan baris provinsi–tahun tidak otomatis membuktikan cakupan administratif yang setara sepanjang periode.</div></article>
    <div class="interpretation">Spatial Analysis berfokus pada dimensi <strong>wilayah dan waktu</strong>, berbeda dari Historical Analysis yang berfokus pada tahun dan jenis bencana secara nasional. Total agregat provinsi (${num(provTotal)}) tidak dipaksakan sama dengan rekap nasional (${num(natTotal)}).</div>

    ${section('02 / SPATIAL FILTERS', 'Filter analisis spasial', 'Filter dibatasi oleh granularitas sumber agar tidak menghasilkan agregasi yang tidak valid.')}
    <div class="toolbar overview-toolbar" id="sp-toolbar">
      ${select('sp-mode', 'Mode analisis', ['Kumulatif 2010–2025', 'Tahun tunggal', 'Perbandingan provinsi', 'Aktual sementara 2026'], 'Kumulatif 2010–2025')}
      ${select('sp-year', 'Tahun', years, 2025)}
      ${select('sp-cat', 'Kategori', ['Semua', ...categories], 'Semua')}
      ${select('sp-topn', 'Jumlah peringkat', ['Top 5', 'Top 10', 'Top 15', 'Semua'], 'Top 10')}
    </div>
    <div id="sp-filter-note" class="note"></div>

    ${section('03 / SPATIAL KPI', 'Indikator utama analisis spasial', 'Fokus pada distribusi, konsentrasi, dan cakupan data wilayah.')}
    <div class="kpis" id="sp-kpis"></div>
    <div class="interpretation" id="sp-kpi-note"></div>

    ${section('04 / INTERACTIVE MAP', 'Peta interaktif distribusi kejadian bencana', 'Komponen utama Spatial Analysis. Peta menampilkan frekuensi tercatat, bukan risiko, kerawanan, atau probabilitas.', 'spatial')}
    <div class="grid overview-pair">
      ${panel('PETA REFERENSI PROVINSI', 'Distribusi geografis kejadian', 'Ukuran titik menunjukkan frekuensi pada mode/filter aktif. Hover memuat periode, total, peringkat, dan kontribusi.', 'sp-map', 'Koordinat referensi provinsi · bukan lokasi kejadian · basemap memerlukan internet', true)}
      ${panel('PERINGKAT WILAYAH TERFILTER', 'Provinsi dengan frekuensi tertinggi', 'Urutan berdasarkan jumlah tercatat pada filter aktif.', 'sp-rank', 'Sumber: agregat provinsi paket analitik', true)}
    </div>
    <button id="sp-offline" type="button">Tampilkan koordinat offline</button>
    <div class="interpretation" id="sp-map-note"></div>

    ${section('05 / PROVINCIAL RANKING', 'Peringkat provinsi', 'Peringkat kumulatif menunjukkan konsentrasi geografis kejadian tercatat, bukan tingkat risiko bencana.')}
    <div class="grid">
      ${panel('10 PROVINSI TERTINGGI', 'Frekuensi historis kumulatif 2010–2025', 'Tiga provinsi terbesar mencakup porsi dominan dari agregat provinsi.', 'sp-top10', 'Sumber: province-year 2010–2024 + province-type 2025 (events)')}
      <article class="card chart-card"><span class="badge teal">KONSENTRASI WILAYAH</span><h3>Kontribusi kumulatif provinsi</h3><p>Seberapa besar frekuensi tercatat terkonsentrasi pada peringkat teratas.</p>
        <div class="stat-strip" style="grid-template-columns:repeat(3,minmax(0,1fr));margin:14px 0">
          ${mini('Peringkat 1–3', num(top3sum), pct(top3sum / provTotal * 100))}
          ${mini('Peringkat 4–10', num(top10sum - top3sum), pct((top10sum - top3sum) / provTotal * 100))}
          ${mini('Wilayah lainnya', num(provTotal - top10sum), pct((provTotal - top10sum) / provTotal * 100))}
        </div>
        <div id="sp-pareto" class="chart"></div>
        <div class="chart-source">Pareto deskriptif: batang frekuensi dan garis persentase kumulatif. Bukan uji autokorelasi spasial.</div>
      </article>
    </div>
    <div class="interpretation">Jawa Tengah, Jawa Barat, dan Jawa Timur memiliki frekuensi kumulatif tertinggi. Ketiganya menyumbang sekitar <strong>${pct(top3sum / provTotal * 100)}</strong> dari agregat provinsi. Temuan ini menunjukkan konsentrasi geografis kejadian tercatat, namun tidak dapat langsung disimpulkan sebagai risiko tertinggi tanpa normalisasi populasi, luas wilayah, paparan, dan kerentanan.</div>

    ${section('06 / TEMPORAL LEADERS', 'Perubahan wilayah dominan dari tahun ke tahun', 'Peringkat kumulatif 16 tahun dapat menyembunyikan perubahan distribusi pada masing-masing tahun.')}
    <div class="stat-strip">
      ${mini('Jawa Tengah peringkat 1', jtLeads + ' dari 16 tahun', 'Pemimpin kumulatif historis')}
      ${mini('Jawa Barat peringkat 1', jbLeads + ' dari 16 tahun', 'Pemimpin 2021–2025')}
      ${mini('Puncak provinsi–tahun', provName(peakPY ? peakPY.province : ''), num(peakPY ? peakPY.events : 0) + ' kejadian · ' + (peakPY ? peakPY.year : ''))}
      ${mini('Pemimpin terbaru', provName(leaders.at(-1) ? leaders.at(-1).province : ''), num(leaders.at(-1) ? leaders.at(-1).events : 0) + ' kejadian · ' + (leaders.at(-1) ? leaders.at(-1).year : ''))}
    </div>
    <div class="grid">
      ${panel('PEMIMPIN TAHUNAN', 'Provinsi dengan frekuensi tertinggi setiap tahun', 'Nilai menunjukkan frekuensi provinsi peringkat pertama pada tahun tersebut.', 'sp-leaders', 'Sumber: province-year 2010–2024 + agregat provinsi 2025')}
      ${panel('DINAMIKA PERINGKAT', 'Perubahan peringkat lima provinsi teratas', 'Bump chart deskriptif berdasarkan peringkat tahunan.', 'sp-bump', 'Sumber: agregat provinsi per tahun', true)}
    </div>
    <div class="interpretation">Meskipun Jawa Tengah memiliki total kumulatif tertinggi, Jawa Barat menempati peringkat pertama selama lima tahun terakhir dalam data historis. Distribusi spasial bersifat dinamis dan tidak boleh dibaca hanya dari peringkat kumulatif.</div>

    ${section('07 / SPATIO-TEMPORAL HEATMAP', 'Analisis spasio-temporal melalui heatmap', 'Matriks provinsi–tahun menggabungkan dimensi spasial dan temporal secara langsung.')}
    <div class="overview-toolbar">
      <label>Mode heatmap<select id="sp-heat-mode"><option value="abs">Frekuensi absolut</option><option value="rel">Relatif per provinsi</option></select></label>
      <label>Urutkan provinsi<select id="sp-heat-sort"><option value="total">Total historis</option><option value="name">Alfabetis</option><option value="latest">Nilai 2025</option></select></label>
    </div>
    ${panel('HEATMAP PROVINSI–TAHUN', 'Variasi frekuensi antarwilayah dan antarwaktu', 'Nilai kosong tidak diubah menjadi nol. Skala relatif membantu membaca variasi internal provinsi.', 'sp-heat', 'Sumber: agregat provinsi 2010–2025 · tooltip menampilkan provinsi, tahun, dan frekuensi', true)}
    <div class="interpretation">Mode absolut menunjukkan perbedaan besaran antarprovinsi pada skala yang sama. Mode relatif menormalkan tiap baris terhadap maksimum provinsi tersebut sehingga variasi internal tidak didominasi wilayah berfrekuensi besar. Nilai kosong dipertahankan, bukan diimputasi nol.</div>

    ${section('08 / PROVINCE EXPLORER', 'Eksplorasi provinsi individual', 'Pilih provinsi untuk melihat karakteristik historis, tren, dan perbandingan ringkas.')}
    <div class="overview-toolbar">
      <label>Provinsi<select id="sp-prov">${seriesOpts(provinces)}</select></label>
      <label>Pembanding<select id="sp-prov2"><option value="">Tanpa pembanding</option>${seriesOpts(provinces)}</select></label>
    </div>
    <div class="stat-strip" id="sp-prov-stats"></div>
    <div class="grid">
      ${panel('TREN TAHUNAN PROVINSI', 'Frekuensi historis provinsi terpilih', 'Garis menunjukkan nilai tercatat per tahun; pembanding opsional.', 'sp-prov-trend', 'Sumber: province-year 2010–2024 + province-type 2025')}
      ${panel('PERUBAHAN TAHUNAN', 'Delta terhadap tahun sebelumnya', 'Batang positif/negatif menunjukkan kenaikan atau penurunan.', 'sp-prov-yoy', 'Sumber: turunan dari data provinsi–tahun')}
    </div>

    ${section('09 / PROVINCE COMPARISON', 'Analisis perbandingan antarprovinsi', 'Bandingkan beberapa provinsi dalam periode yang sama.')}
    <div class="overview-toolbar">
      <label>Provinsi A<select id="sp-cmp-a">${seriesOpts(provinces)}</select></label>
      <label>Provinsi B<select id="sp-cmp-b">${seriesOpts(provinces)}</select></label>
      <label>Provinsi C<select id="sp-cmp-c"><option value="">(opsional)</option>${seriesOpts(provinces)}</select></label>
    </div>
    <div class="grid overview-pair">
      ${panel('PERBANDINGAN TREN', 'Frekuensi tahunan provinsi terpilih', 'Membandingkan jumlah dan dinamika antarwilayah.', 'sp-cmp-trend', 'Sumber: agregat provinsi 2010–2025', true)}
      <article class="card chart-card"><span class="badge teal">RINGKASAN PERBANDINGAN</span><h3>Perubahan terbaru</h3><p>Perbandingan 2024–2025 untuk provinsi terpilih.</p>
        <div class="tablewrap"><table><thead><tr><th>Provinsi</th><th>2024</th><th>2025</th><th>Perubahan</th></tr></thead><tbody id="sp-cmp-table"></tbody></table></div>
        <div class="chart-source">Sumber: province-year 2024 dan agregat province-type 2025.</div>
      </article>
    </div>

    ${section('10 / LATEST HISTORICAL DISTRIBUTION', 'Analisis distribusi provinsi tahun terakhir', 'Gambaran distribusi nasional 2025 sebelum periode proyeksi 2026.')}
    <div class="grid">
      ${panel('TOP 10 PROVINSI 2025', 'Distribusi frekuensi tahun terakhir historis', 'Peringkat dapat berbeda dari peringkat kumulatif 16 tahun.', 'sp-y2025', 'Sumber: fact_province_type_2024_2025, metric events, year 2025')}
      <article class="card"><span class="badge teal">CATATAN INTERPRETASI</span><h3 style="margin-top:12px">Perbedaan peringkat jangka panjang dan tahunan</h3>
        <p>Riau menempati peringkat kedua pada 2025 meskipun tidak termasuk tiga wilayah dengan frekuensi tertinggi secara kumulatif.</p>
        <div class="quality-list" style="margin-top:14px">
          <div class="quality-row"><span>Peringkat 1 kumulatif 2010–2025</span><b>${provName(provinces[0] ? provinces[0].name : '')}</b></div>
          <div class="quality-row"><span>Peringkat 1 tahun 2025</span><b>Jawa Barat</b></div>
          <div class="quality-row"><span>Nilai Jawa Barat 2025</span><b>${num(q25agg['JAWA BARAT'] ? q25agg['JAWA BARAT'].events : 0)} kejadian</b></div>
          <div class="quality-row"><span>Interpretasi</span><b>Deskriptif, bukan risiko</b></div>
        </div>
        <div class="chart-source">Peringkat tahunan membantu membaca variasi distribusi yang tersembunyi dalam agregat kumulatif.</div>
      </article>
    </div>

    ${section('11 / DISASTER TYPE BY PROVINCE', 'Analisis jenis bencana berdasarkan wilayah', 'Fitur ini bergantung pada ketersediaan dimensi data provinsi–jenis.')}
    <div class="grid">
      ${panel('KOMPOSISI JENIS 2025 PER PROVINSI', 'Top provinsi dengan filter jenis tersedia', 'Data 2025 memiliki dimensi provinsi × jenis; 2010–2024 tidak memiliki dimensi jenis per provinsi.', 'sp-type-prov', 'Sumber: fact_province_type_2024_2025', true)}
      <article class="card"><span class="badge amber">KETERBATASAN DATA</span><h3 style="margin-top:12px">Cakupan analisis provinsi–jenis</h3>
        <div class="tablewrap"><table><thead><tr><th>Periode</th><th>Analisis yang dapat dilakukan</th><th>Status</th></tr></thead><tbody>
          <tr><td>2010–2024</td><td>Frekuensi agregat provinsi–tahun</td><td><span class="badge teal">Tersedia</span></td></tr>
          <tr><td>2025</td><td>Frekuensi provinsi–jenis (tabel sumber khusus)</td><td><span class="badge teal">Tersedia</span></td></tr>
          <tr><td>2026 aktual</td><td>Agregat provinsi 38 wilayah tersedia; dimensi bulan × provinsi × jenis lengkap belum ada</td><td><span class="badge amber">Terbatas</span></td></tr>
        </tbody></table></div>
        <div class="interpretation">Jangan membentuk data provinsi–jenis historis dari penggabungan statistik nasional dan provinsi berdasarkan tahun saja.</div>
      </article>
    </div>

    ${section('12 / ACTUAL 2026 SNAPSHOT', 'Analisis spasial aktual sementara 2026', 'Snapshot audit sumber; terpisah dari data historis dan proyeksi.', 'actual')}
    <div class="stat-strip">
      ${mini('Catatan sumber', num(actualTotal), 'Bukan kejadian unik terverifikasi')}
      ${mini('Peringkat tersedia', actualProv.length, '38 provinsi dari audit')}
      ${mini('Top 3 catatan', num(actualTop3), pct(actualTop3 / actualTotal * 100) + ' dari catatan')}
      ${mini('Periode', '1 Jan–12 Nov 2026', 'November parsial')}
    </div>
    <div class="grid">
      ${panel('DISTRIBUSI AKTUAL SEMENTARA', 'Provinsi dengan catatan sumber tertinggi', 'Agregat marginal dari audit; bukan peta historis atau proyeksi.', 'sp-actual', 'Sumber: actual_top_province.csv · baris sumber')}
      <article class="card"><span class="badge amber">PEMISAHAN DATASET</span><h3 style="margin-top:12px">Aktual sementara tidak digabung dengan historis/proyeksi</h3>
        <p>Peta historis dan peta aktual harus dipisahkan. Perubahan peringkat antara data historis dan aktual tidak boleh langsung diinterpretasikan sebagai peningkatan atau penurunan risiko wilayah.</p>
        <div class="interpretation">Dataset aktual mencakup 1 Januari–12 November 2026 dengan unit baris sumber. Filter silang bulan × provinsi × jenis belum diaktifkan karena tabel detail belum tersedia di paket.</div>
      </article>
    </div>

    ${section('13 / TIME-SERIES MAP EXPLORER', 'Peta temporal interaktif', 'Jelajahi perubahan distribusi provinsi dari tahun ke tahun dengan skala warna konsisten.')}
    <div class="overview-toolbar"><label>Tahun<select id="sp-anim-year"></select></label><button id="sp-anim-play" type="button">Putar animasi</button><button id="sp-anim-stop" type="button">Hentikan</button></div>
    <div class="grid overview-pair">
      ${panel('PETA TAHUNAN', 'Distribusi frekuensi provinsi pada tahun terpilih', 'Skala warna tetap terhadap maksimum historis agar antarframe dapat dibandingkan.', 'sp-anim-map', 'Sumber: agregat provinsi per tahun · skala tetap', true)}
      <article class="card chart-card"><span class="badge teal">STATUS TAHUN TERPILIH</span><h3 id="sp-anim-title">—</h3><p id="sp-anim-desc">Pilih tahun untuk melihat ringkasan.</p>
        <div class="stat-strip" style="grid-template-columns:repeat(2,minmax(0,1fr));margin:14px 0" id="sp-anim-stats"></div>
        <div class="interpretation">Animasi hanya memvisualisasikan observasi yang tersedia. Tidak ada interpolasi antar tahun dan tidak ada pergerakan titik bencana yang tidak didukung koordinat kejadian.</div>
      </article>
    </div>

    ${section('14 / GEOSPATIAL QUALITY & RECONCILIATION', 'Kualitas data spasial dan rekonsiliasi', 'Keterbatasan geometri, pemadanan wilayah, dan selisih agregat ditampilkan eksplisit.', 'quality')}
    <div class="grid">
      <article class="card"><span class="badge amber">AUDIT GEOMETRI</span><h3 style="margin-top:12px">Status geometri dalam paket ini</h3>
        <p>Geometri provinsi kandidat dan audit spasial sumber telah hadir dalam paket web ini; finalisasi pemadaman, validasi, dan klaim final masih menunggu proses verifikasi publikasi.</p>
        <div class="quality-list" style="margin-top:14px">
          <div class="quality-row"><span>Geometri provinsi kandidat</span><b>Tersedia sebagai fitur kandidat</b></div>
          <div class="quality-row"><span>Peta titik referensi</span><b>Tersedia (koordinat sumber)</b></div>
          <div class="quality-row"><span>Pemadanan batas administratif</span><b>Perlu verifikasi sumber/lisensi</b></div>
          <div class="quality-row"><span>Klaim risiko/kerawanan</span><b>Tidak didukung</b></div>
        </div>
        <div class="chart-source">Jika geometri dan audit tersedia, tambahkan pemeriksaan validitas, kardinalitas pemadanan, dan lisensi sebelum publikasi.</div>
      </article>
      ${panel('REKONSILIASI NASIONAL–PROVINSI', 'Selisih agregat provinsi terhadap rekap nasional', 'Selisih kecil tidak dikoreksi paksa; penyebab belum dapat dipastikan dari tabel agregat saja.', 'sp-recon', 'Sumber: reconciliation_2010_2024.csv · selisih = provinsi − nasional')}
    </div>
    <div class="stat-strip">
      ${mini('Rekap nasional', num(natTotal), '2010–2025')}
      ${mini('Agregat provinsi', num(provTotal), '2010–2025')}
      ${mini('Selisih kumulatif', (reconDiff >= 0 ? '+' : '') + num(reconDiff), '2010–2024 · tabel rekonsiliasi')}
      ${mini('Tahun berselisih', reconNonzero + ' / ' + recon.length, 'Tidak dikoreksi paksa')}
    </div>
    <div class="interpretation">Rekonsiliasi di paket ini mencakup 2010–2024. Selisih kumulatif ${reconDiff >= 0 ? 'positif' : 'negatif'} ${num(Math.abs(reconDiff))} kejadian berarti agregat provinsi ${reconDiff >= 0 ? 'lebih tinggi' : 'lebih rendah'} daripada rekap nasional. Ini dipertahankan sebagai temuan integritas data, bukan dikoreksi secara sepihak.</div>

    ${section('15 / SPATIAL INSIGHTS', 'Temuan analitik spasial otomatis', 'Narasi dihitung dari data dan filter aktif, dibatasi oleh cakupan sumber.')}
    <div class="insight-grid" id="sp-insights"></div>

    ${section('16 / DATA EXPLORER & EXPORT', 'Eksplorasi dan ekspor data spasial', 'Tabel mengikuti filter aktif. GeoJSON kandidat tersedia dalam paket untuk validasi spasial; unduhan publik belum dibuka sebelum finalisasi pemadaman dan verifikasi lisensi.')}
    <div id="sp-table-wrap"></div>
    <div class="interpretation">Ekspor CSV tersedia untuk tabel terfilter. Unduhan GeoJSON kandidat tidak disediakan publik sebelum sumber, lisensi, dan pemadanan wilayahnya terverifikasi.</div>`;

  /* ---- selectors ---- */
  ['sp-cmp-a', 'sp-cmp-b'].forEach(id => { const el = $(id); if (el) el.value = provinces[['sp-cmp-a', 'sp-cmp-b'].indexOf(id)] ? provinces[['sp-cmp-a', 'sp-cmp-b'].indexOf(id)].name : ''; });
  if ($('sp-cmp-c')) $('sp-cmp-c').value = provinces[2] ? provinces[2].name : '';
  $('sp-prov2').value = provinces[1] ? provinces[1].name : '';
  $('sp-anim-year').innerHTML = allYears.map(y => `<option value="${y}" ${y === 2025 ? 'selected' : ''}>${y}</option>`).join('');

  const provSeries = name => allYears.map(y => {
    const r = (byYearProv[y] || []).find(x => x.province === name);
    return { year: y, value: r ? r.events : null };
  });

  function activeRows() {
    const mode = $('sp-mode').value, yr = +$('sp-year').value, cat = $('sp-cat').value, topn = $('sp-topn').value;
    let rows = [], periodLabel = '', catLabel = cat, sourceLabel = '';
    if (mode === 'Kumulatif 2010–2025' || mode === 'Perbandingan provinsi') {
      rows = provinces.map(p => ({ name: p.name, value: p.value, latitude: p.latitude, longitude: p.longitude, observed_years: p.observed_years, start: p.start, end: p.end }));
      periodLabel = '2010–2025'; catLabel = 'Semua kategori'; sourceLabel = 'Agregat provinsi 2010–2025';
    } else if (mode === 'Tahun tunggal') {
      if (yr === 2025) {
        const src = q2025.filter(r => cat === 'Semua' || r.disaster_type === cat);
        const agg = {};
        src.forEach(r => {
          const k = r.province;
          if (!agg[k]) agg[k] = { name: k, value: 0, latitude: r.latitude, longitude: r.longitude };
          agg[k].value += +(r.value || 0);
        });
        rows = Object.values(agg).sort((a, b) => b.value - a.value);
        sourceLabel = 'fact_province_type_2024_2025';
      } else {
        rows = (byYearProv[yr] || []).map(r => ({ name: r.province, value: r.events, latitude: r.latitude, longitude: r.longitude })).sort((a, b) => b.value - a.value);
        catLabel = 'Semua kategori (filter jenis tidak tersedia)';
        sourceLabel = 'fact_events_province_year_2010_2024';
      }
      periodLabel = String(yr);
    } else {
      rows = actualProv.map(r => {
        const ref = provinces.find(p => provName(p.name) === provName(r.province));
        return { name: r.province.toUpperCase(), value: r.rows, latitude: ref ? ref.latitude : null, longitude: ref ? ref.longitude : null };
      });
      periodLabel = '1 Jan–12 Nov 2026'; catLabel = 'Semua kategori (agregat marginal)'; sourceLabel = 'actual_2026_province.csv';
    }
    const total = rows.reduce((a, r) => a + r.value, 0);
    rows = rows.map((r, i) => ({ ...r, rank: i + 1, share: total ? r.value / total * 100 : 0 }));
    const display = topn === 'Semua' ? rows : rows.slice(0, +topn.replace('Top ', ''));
    return { mode, yr, cat, topn, rows, display, total, periodLabel, catLabel, sourceLabel };
  }

  function renderMap(rows, sourceLabel, periodLabel) {
    const m = rows.filter(x => Number.isFinite(x.latitude) && Number.isFinite(x.longitude));
    const max = Math.max(1, ...m.map(x => x.value));
    const txt = m.map(x => `${provName(x.name)}<br>${num(x.value)} kejadian<br>Peringkat: ${x.rank}<br>Kontribusi: ${pct(x.share)}<br>Periode: ${esc(periodLabel)}`);
    const trace = {
      lat: m.map(x => x.latitude), lon: m.map(x => x.longitude), text: txt, hovertemplate: '%{text}<extra></extra>',
      marker: { size: m.map(x => 7 + 28 * Math.sqrt(x.value / max)), color: pal[0], opacity: .78 }, showlegend: false
    };
    const offline = () => {
      Plotly.purge('sp-map');
      plot('sp-map', [{ ...trace, type: 'scatter', mode: 'markers', x: trace.lon, y: trace.lat }], {
        margin: { l: 45, r: 15, t: 15, b: 45 },
        xaxis: { title: 'Bujur (°)', range: [94, 142], gridcolor: theme.getPropertyValue('--line') },
        yaxis: { title: 'Lintang (°)', range: [-12, 8], gridcolor: theme.getPropertyValue('--line') },
        annotations: [{ xref: 'paper', yref: 'paper', x: 0, y: 1.12, text: 'Koordinat referensi · tanpa basemap', showarrow: false, font: { size: 10 } }]
      });
      $('sp-offline').textContent = 'Koordinat offline ditampilkan';
    };
    $('sp-offline').onclick = offline;
    plot('sp-map', [{ ...trace, type: 'scattermap' }], { map: { style: 'open-street-map', center: { lat: -2, lon: 118 }, zoom: 3.15 }, margin: { l: 0, r: 0, t: 0, b: 0 } }).catch(offline);
  }

  function updateMain() {
    const s = activeRows();
    const allowCat = (s.mode === 'Tahun tunggal' && s.yr === 2025);
    $('sp-cat').disabled = !allowCat;
    $('sp-year').disabled = !(s.mode === 'Tahun tunggal');
    if (!allowCat && s.mode !== 'Aktual sementara 2026') $('sp-cat').value = 'Semua';
    const note =
      s.mode === 'Kumulatif 2010–2025' ? '<b>Granularitas:</b> Agregat 2010–2025 menggabungkan province-year 2010–2024 dan kejadian provinsi 2025. Filter jenis tidak diterapkan pada kumulatif historis karena 2010–2024 tidak memiliki dimensi jenis per provinsi.' :
      s.mode === 'Tahun tunggal' ? (s.yr === 2025 ? '<b>Granularitas:</b> Tahun 2025 mendukung filter jenis dari tabel provinsi–jenis. Nilai adalah agregat kejadian tercatat.' : '<b>Granularitas:</b> 2010–2024 hanya tersedia per provinsi × tahun; filter jenis dinonaktifkan.') :
      s.mode === 'Perbandingan provinsi' ? '<b>Mode:</b> Gunakan bagian Province Explorer/Comparison untuk membandingkan provinsi. KPI dan peta menampilkan agregat kumulatif 2010–2025.' :
      '<b>Aktual sementara 2026:</b> Menampilkan 38 provinsi dari audit 1 Jan–12 Nov 2026. Ini baris sumber, bukan kejadian unik terverifikasi.';
    $('sp-filter-note').innerHTML = note;

    const topRow = s.rows[0];
    const top3Share = s.rows.slice(0, 3).reduce((a, r) => a + r.value, 0) / (s.total || 1) * 100;
    const top10Share = s.rows.slice(0, 10).reduce((a, r) => a + r.value, 0) / (s.total || 1) * 100;
    $('sp-kpis').innerHTML = [
      metric('AGREGAT WILAYAH', num(s.total), s.mode === 'Aktual sementara 2026' ? 'Catatan sumber terfilter' : 'Kejadian provinsi terfilter', `${s.periodLabel} · ${esc(s.catLabel)}`, `Sumber: ${esc(s.sourceLabel)}.`, 'var(--cyan)'),
      metric('CAKUPAN PROVINSI', num(s.rows.length), s.mode === 'Aktual sementara 2026' ? 'Provinsi tersedia' : 'Provinsi tercatat', 'Berdasarkan baris/filter aktif', s.mode === 'Aktual sementara 2026' ? '38 provinsi dari agregat aktual; bukan kejadian unik.' : 'Cakupan observasi dapat berbeda antarwilayah.', 'var(--blue)'),
      metric('PROVINSI TERTINGGI', num(topRow ? topRow.value : 0), provName(topRow ? topRow.name : '—'), 'Peringkat pertama pada filter aktif', topRow ? `Kontribusi ${pct(topRow.share)} terhadap agregat terfilter.` : 'Tidak ada data.', 'var(--amber)'),
      metric('KONSENTRASI TOP 3', pct(top3Share), 'Porsi tiga provinsi teratas', 'Distribusi deskriptif, bukan hotspot statistik', `Top 10: ${pct(top10Share)}.`, 'var(--yellow)')
    ].join('');
    $('sp-kpi-note').innerHTML = `Total pada Spatial Analysis adalah <strong>${num(provTotal)}</strong> kejadian berdasarkan agregat provinsi, sedangkan rekap nasional historis menggunakan <strong>${num(natTotal)}</strong>. Kedua angka tidak disamakan secara paksa.`;
    renderMap(s.rows, s.sourceLabel, s.periodLabel);
    plot('sp-rank', [horizontal(s.display.map(r => ({ name: provName(r.name), value: r.value })), pal[0])], { margin: { l: 145, r: 20, t: 10, b: 45 }, xaxis: { title: 'Kejadian tercatat', gridcolor: theme.getPropertyValue('--line') } });
    $('sp-map-note').innerHTML = `Mode aktif: <strong>${esc(s.mode)}</strong>. ${s.mode === 'Aktual sementara 2026' ? 'Peta menampilkan catatan sumber aktual sementara, bukan kejadian unik terverifikasi.' : 'Peta menampilkan frekuensi tercatat; bukan peta risiko, kerawanan, atau probabilitas.'} Gunakan tombol offline bila basemap tidak tersedia.`;
    const tRows = s.display.map(r => ({ provinsi: provName(r.name), kejadian: r.value, peringkat: r.rank, proporsi: pct(r.share), lintang: r.latitude, bujur: r.longitude, periode: s.periodLabel }));
    exports['spatial_filtered'] = tRows;
    $('sp-table-wrap').innerHTML = `<article class="card full"><div class="panelhead"><h2>Data spasial terfilter</h2><button data-export="spatial_filtered">↓ CSV</button></div><div class="tablewrap"><table><thead><tr><th>Provinsi</th><th>Kejadian</th><th>Peringkat</th><th>Proporsi</th><th>Lintang</th><th>Bujur</th><th>Periode</th></tr></thead><tbody>${tRows.map(r => `<tr><td>${esc(r.provinsi)}</td><td>${num(r.kejadian)}</td><td>${r.peringkat}</td><td>${r.proporsi}</td><td>${esc(r.lintang)}</td><td>${esc(r.bujur)}</td><td>${esc(r.periode)}</td></tr>`).join('')}</tbody></table></div><div class="chart-source">Sumber: ${esc(s.sourceLabel)}. Proporsi dihitung terhadap agregat terfilter.</div></article>`;
  }

  /* ---- static charts ---- */
  const top10 = provinces.slice(0, 10);
  plot('sp-top10', [horizontal(top10.map(r => ({ name: provName(r.name), value: r.value })), pal[0])], { margin: { l: 145, r: 20, t: 10, b: 45 }, xaxis: { title: 'Kejadian (2010–2025)', gridcolor: theme.getPropertyValue('--line') } });

  const pareto = provinces.slice(0, 15);
  let cum = 0;
  const paretoCum = pareto.map(r => { cum += r.value; return cum / provTotal * 100; });
  plot('sp-pareto', [
    { type: 'bar', x: pareto.map(r => provName(r.name)), y: pareto.map(r => r.value), name: 'Kejadian', marker: { color: pal[0] }, hovertemplate: '%{x}<br>%{y:,} kejadian<extra></extra>' },
    { type: 'scatter', mode: 'lines+markers', x: pareto.map(r => provName(r.name)), y: paretoCum, name: 'Kumulatif %', yaxis: 'y2', line: { color: pal[1], width: 2 }, marker: { size: 5 }, hovertemplate: '%{x}<br>%{y:.2f}% kumulatif<extra></extra>' }
  ], { margin: { l: 50, r: 45, t: 60, b: 95 }, xaxis: { tickangle: -35 }, yaxis: { title: 'Kejadian', gridcolor: theme.getPropertyValue('--line') }, yaxis2: { overlaying: 'y', side: 'right', title: 'Kumulatif (%)', range: [0, 100], gridcolor: 'transparent' }, legend: { orientation: 'h', x: 0, xanchor: 'left', y: 1.02, yanchor: 'bottom', font: { size: 10 } } });

  plot('sp-leaders', [{ type: 'bar', x: leaders.map(r => r.year), y: leaders.map(r => r.events), marker: { color: leaders.map(r => r.province === 'JAWA TENGAH' ? pal[0] : pal[1]) }, text: leaders.map(r => provName(r.province)), hovertemplate: '%{x}<br>%{text}<br>%{y:,} kejadian<extra></extra>' }], { margin: { l: 50, r: 15, t: 10, b: 45 }, yaxis: { title: 'Kejadian', gridcolor: theme.getPropertyValue('--line') } });

  const bumpNames = provinces.slice(0, 5).map(r => r.name);
  const bumpTraces = bumpNames.map((name, i) => ({
    type: 'scatter', mode: 'lines+markers', name: provName(name),
    x: allYears,
    y: allYears.map(y => { const arr = (byYearProv[y] || []).slice().sort((a, b) => b.events - a.events); const idx = arr.findIndex(r => r.province === name); return idx >= 0 ? idx + 1 : null; }),
    line: { width: 2, color: pal[i % pal.length] }, marker: { size: 6 }, connectgaps: false,
    hovertemplate: `${provName(name)}<br>%{x}<br>Peringkat: %{y}<extra></extra>`
  }));
  plot('sp-bump', bumpTraces, { margin: { l: 50, r: 15, t: 10, b: 85 }, yaxis: { autorange: 'reversed', dtick: 1, title: 'Peringkat', gridcolor: theme.getPropertyValue('--line') }, legend: { orientation: 'h', x: 0, xanchor: 'left', y: -0.22, yanchor: 'top', font: { size: 10 } } });

  function renderHeat() {
    const mode = $('sp-heat-mode').value, sort = $('sp-heat-sort').value;
    let provs = provinces.map(p => p.name);
    if (sort === 'name') provs.sort((a, b) => provName(a).localeCompare(provName(b)));
    if (sort === 'latest') provs.sort((a, b) => (q25agg[b] ? q25agg[b].events : 0) - (q25agg[a] ? q25agg[a].events : 0));
    const z = provs.map(p => allYears.map(y => { const row = (byYearProv[y] || []).find(r => r.province === p); return row ? row.events : null; }));
    const zPlot = mode === 'rel' ? z.map(row => { const mx = Math.max(1, ...row.filter(v => v != null)); return row.map(v => v == null ? null : v / mx * 100); }) : z;
    const text = provs.map((p, i) => allYears.map((y, j) => {
      const v = z[i][j];
      return `${provName(p)}<br>${y}<br>${v == null ? 'Tidak tersedia' : num(v) + ' kejadian'}${mode === 'rel' && v != null ? '<br>Relatif: ' + pct(zPlot[i][j]) : ''}`;
    }));
    plot('sp-heat', [{ type: 'heatmap', x: allYears, y: provs.map(provName), z: zPlot, text: text, hovertemplate: '%{text}<extra></extra>', colorscale: mode === 'rel' ? [[0, '#0b2236'], [1, pal[0]]] : [[0, '#0b2236'], [0.5, pal[2]], [1, pal[1]]], colorbar: { title: mode === 'rel' ? '% maks provinsi' : 'Kejadian' }, hoverongaps: false }], { margin: { l: 140, r: 30, t: 10, b: 45 }, xaxis: { dtick: 1 }, yaxis: { autorange: 'reversed' } });
  }
  $('sp-heat-mode').onchange = renderHeat; $('sp-heat-sort').onchange = renderHeat; renderHeat();

  function renderProvExplorer() {
    const name = $('sp-prov').value, other = $('sp-prov2').value;
    const ser = provSeries(name);
    const vals = ser.filter(r => r.value != null).map(r => r.value);
    const total = vals.reduce((a, v) => a + v, 0);
    const avg = vals.length ? total / vals.length : 0;
    const sorted = vals.slice().sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    const median = sorted.length ? (sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2) : 0;
    const maxRow = ser.filter(r => r.value != null).sort((a, b) => b.value - a.value)[0];
    const rankIdx = provinces.findIndex(p => p.name === name);
    $('sp-prov-stats').innerHTML = [
      mini('Total kumulatif', num(total), '2010–2025'),
      mini('Peringkat historis', '#' + (rankIdx + 1), pct((provinces[rankIdx] ? provinces[rankIdx].value : 0) / provTotal * 100) + ' kontribusi'),
      mini('Rata-rata tahunan', num(Math.round(avg * 100) / 100), vals.length + ' tahun teramati'),
      mini('Median / puncak', num(median), 'Tertinggi ' + (maxRow ? maxRow.year : '—') + ' (' + num(maxRow ? maxRow.value : 0) + ')')
    ].join('');
    const traces = [line(allYears, ser.map(r => r.value), provName(name), pal[0])];
    if (other && other !== name) traces.push(line(allYears, provSeries(other).map(r => r.value), provName(other), pal[1]));
    plot('sp-prov-trend', traces, { margin: { l: 50, r: 15, t: 20, b: 45 }, yaxis: { title: 'Kejadian', gridcolor: theme.getPropertyValue('--line') } });
    const yoy = [];
    for (let i = 1; i < ser.length; i++) yoy.push({ year: ser[i].year, delta: (ser[i - 1].value == null || ser[i].value == null) ? null : ser[i].value - ser[i - 1].value });
    plot('sp-prov-yoy', [{ type: 'bar', x: yoy.map(r => r.year), y: yoy.map(r => r.delta), marker: { color: yoy.map(r => r.delta == null ? '#888' : (r.delta >= 0 ? pal[0] : pal[1])) }, hovertemplate: '%{x}<br>Perubahan: %{y:,}<extra></extra>' }], { margin: { l: 50, r: 15, t: 10, b: 45 }, yaxis: { title: 'Delta kejadian', gridcolor: theme.getPropertyValue('--line') } });
  }
  $('sp-prov').onchange = renderProvExplorer; $('sp-prov2').onchange = renderProvExplorer; renderProvExplorer();

  function renderCmp() {
    const names = [$('sp-cmp-a').value, $('sp-cmp-b').value, $('sp-cmp-c').value].filter(Boolean);
    plot('sp-cmp-trend', names.map((n, i) => line(allYears, provSeries(n).map(r => r.value), provName(n), pal[i % pal.length])), { margin: { l: 50, r: 15, t: 20, b: 85 }, yaxis: { title: 'Kejadian', gridcolor: theme.getPropertyValue('--line') }, legend: { orientation: 'h', x: 0, xanchor: 'left', y: -0.22, yanchor: 'top', font: { size: 10 } } });
    const rows = names.map(n => {
      const a = (byYearProv[2024] || []).find(r => r.province === n);
      const b = (byYearProv[2025] || []).find(r => r.province === n);
      const av = a ? a.events : null, bv = b ? b.events : null;
      const d = (av != null && bv != null) ? bv - av : null;
      const pc = (av && d != null) ? d / av * 100 : null;
      return { n, a: av, b: bv, d, pc };
    });
    $('sp-cmp-table').innerHTML = rows.map(r => `<tr><td>${esc(provName(r.n))}</td><td>${r.a == null ? '—' : num(r.a)}</td><td>${r.b == null ? '—' : num(r.b)}</td><td>${r.d == null ? '—' : (r.d > 0 ? '+' : '') + num(r.d) + (r.pc == null ? '' : ' (' + pct(r.pc) + ')')}</td></tr>`).join('');
  }
  ['sp-cmp-a', 'sp-cmp-b', 'sp-cmp-c'].forEach(id => $(id).onchange = renderCmp); renderCmp();

  const top2025 = Object.values(q25agg).sort((a, b) => b.events - a.events).slice(0, 10);
  plot('sp-y2025', [horizontal(top2025.map(r => ({ name: provName(r.province), value: r.events })), pal[1])], { margin: { l: 145, r: 20, t: 10, b: 45 }, xaxis: { title: 'Kejadian (2025)', gridcolor: theme.getPropertyValue('--line') } });

  const typeProv = q2025.reduce((m, r) => { (m[r.province] = m[r.province] || []).push(r); return m; }, {});
  const topProv2025 = top2025.map(r => r.province);
  const typeNames = [...new Set(q2025.map(r => r.disaster_type))];
  plot('sp-type-prov', typeNames.map((t, i) => ({
    type: 'bar', name: t, orientation: 'h', y: topProv2025.map(provName).reverse(),
    x: topProv2025.slice().reverse().map(p => { const r = (typeProv[p] || []).find(x => x.disaster_type === t); return r ? +(r.value || 0) : 0; }),
    marker: { color: pal[i % pal.length] }, hovertemplate: `${t}<br>%{y}<br>%{x:,} kejadian<extra></extra>`
  })), { barmode: 'stack', margin: { l: 150, r: 15, t: 10, b: 140 }, legend: { orientation: 'h', x: 0, xanchor: 'left', y: -0.2, yanchor: 'top', font: { size: 9.5 }, itemwidth: 30, traceorder: 'normal' }, xaxis: { title: { text: 'Kejadian (2025)', standoff: 6 }, gridcolor: theme.getPropertyValue('--line') } });

  plot('sp-actual', [horizontal(actualProv.map(r => ({ name: provName(r.province), value: r.rows })), pal[2])], { margin: { l: 145, r: 20, t: 10, b: 45 }, xaxis: { title: 'Baris sumber', gridcolor: theme.getPropertyValue('--line') } });

  plot('sp-recon', [{ type: 'bar', x: recon.map(r => r.year), y: recon.map(r => r.difference_province_minus_national), marker: { color: recon.map(r => r.difference_province_minus_national === 0 ? pal[0] : pal[1]) }, hovertemplate: '%{x}<br>Selisih: %{y:+,}<extra></extra>' }], { margin: { l: 50, r: 15, t: 10, b: 45 }, yaxis: { title: 'Provinsi − Nasional', gridcolor: theme.getPropertyValue('--line') } });

  /* ---- time-series map explorer ---- */
  let animTimer = null;
  function renderAnim() {
    const yr = +$('sp-anim-year').value;
    const arr = (byYearProv[yr] || []).map(r => ({ name: r.province, value: r.events, latitude: r.latitude, longitude: r.longitude })).sort((a, b) => b.value - a.value);
    const total = arr.reduce((a, r) => a + r.value, 0);
    const max = Math.max(1, ...allYears.flatMap(y => (byYearProv[y] || []).map(r => r.events)));
    const m = arr.filter(x => Number.isFinite(x.latitude) && Number.isFinite(x.longitude));
    const txt = m.map((x, i) => `${provName(x.name)}<br>${num(x.value)} kejadian<br>Peringkat: ${i + 1}<br>Tahun: ${yr}`);
    const trace = { lat: m.map(x => x.latitude), lon: m.map(x => x.longitude), text: txt, hovertemplate: '%{text}<extra></extra>', marker: { size: m.map(x => 6 + 26 * Math.sqrt(x.value / max)), color: m.map(x => x.value), colorscale: [[0, '#1f4e66'], [1, pal[1]]], cmin: 0, cmax: max, showscale: true, colorbar: { title: 'Kejadian' } }, showlegend: false };
    const offline = () => plot('sp-anim-map', [{ ...trace, type: 'scatter', mode: 'markers', x: trace.lon, y: trace.lat, marker: { ...trace.marker, size: m.map(x => 6 + 26 * Math.sqrt(x.value / max)) } }], {
      margin: { l: 45, r: 15, t: 15, b: 45 },
      xaxis: { title: 'Bujur (°)', range: [94, 142], gridcolor: theme.getPropertyValue('--line') },
      yaxis: { title: 'Lintang (°)', range: [-12, 8], gridcolor: theme.getPropertyValue('--line') }
    });
    plot('sp-anim-map', [{ ...trace, type: 'scattermap' }], { map: { style: 'open-street-map', center: { lat: -2, lon: 118 }, zoom: 3.15 }, margin: { l: 0, r: 0, t: 0, b: 0 } }).catch(offline);
    $('sp-anim-title').textContent = 'Tahun ' + yr;
    $('sp-anim-desc').textContent = `Distribusi frekuensi provinsi pada ${yr}. Skala warna konsisten dengan maksimum historis ${num(max)}.`;
    $('sp-anim-stats').innerHTML = [
      mini('Agregat provinsi', num(total), 'Tahun terpilih'),
      mini('Label wilayah sumber', arr.length, 'Jumlah label wilayah yang terdapat dalam data historis 2010–2025. Tidak merepresentasikan 39 provinsi administratif yang telah disetarakan antarperiode.'),
      mini('Wilayah tertinggi', provName(arr[0] ? arr[0].name : '—'), num(arr[0] ? arr[0].value : 0) + ' kejadian'),
      mini('Peringkat 1', provName(arr[0] ? arr[0].name : '—'), 'Bukan klaim risiko')
    ].join('');
  }
  $('sp-anim-year').onchange = renderAnim;
  $('sp-anim-play').onclick = () => {
    if (animTimer) return;
    let idx = allYears.indexOf(+$('sp-anim-year').value);
    animTimer = setInterval(() => { idx = (idx + 1) % allYears.length; $('sp-anim-year').value = allYears[idx]; renderAnim(); }, 1400);
  };
  $('sp-anim-stop').onclick = () => { clearInterval(animTimer); animTimer = null; };
  renderAnim();

  function renderInsights() {
    const s = activeRows();
    const top1 = s.rows[0];
    const share3 = s.rows.slice(0, 3).reduce((a, r) => a + r.value, 0) / (s.total || 1) * 100;
    const items = [
      { label: 'Konsentrasi', text: `Tiga provinsi terbesar pada filter aktif mencakup ${pct(share3)} dari agregat terfilter.` },
      { label: 'Wilayah tertinggi', text: `${provName(top1 ? top1.name : '—')} menempati peringkat pertama dengan ${num(top1 ? top1.value : 0)} kejadian (${pct(top1 ? top1.share : 0)}).` },
      { label: 'Dinamika puncak', text: `Puncak provinsi–tahun: ${provName(peakPY ? peakPY.province : '—')}, ${num(peakPY ? peakPY.events : 0)} kejadian pada ${peakPY ? peakPY.year : '—'}.` },
      { label: 'Pemimpin terbaru', text: `Jawa Barat menempati peringkat pertama pada 2021–2025; Jawa Tengah memimpin ${jtLeads} dari 16 tahun historis.` },
      { label: 'Rekonsiliasi', text: `Agregat provinsi ${reconDiff >= 0 ? 'lebih tinggi' : 'lebih rendah'} ${num(Math.abs(reconDiff))} kejadian dari rekap nasional pada 2010–2024; ${reconNonzero} tahun berselisih.` },
      { label: 'Keterbatasan', text: 'Peta menunjukkan frekuensi tercatat, bukan risiko. Geometri kandidat GeoJSON tersedia; finalisasi pemadaman dan audit spasial final memerlukan verifikasi.' }
    ];
    $('sp-insights').innerHTML = items.map(r => `<article class="insight-card"><span class="tag">${esc(r.label)}</span><p>${esc(r.text)}</p></article>`).join('');
  }

  ['sp-mode', 'sp-year', 'sp-cat', 'sp-topn'].forEach(id => $(id).onchange = () => { updateMain(); renderInsights(); });
  $('sp-year').disabled = true;
  $('sp-cat').disabled = true;
  updateMain();
  renderInsights();
}
