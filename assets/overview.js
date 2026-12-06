'use strict';

function researchOverview() {
  const o = D.overview;
  const theme = getComputedStyle(document.body);
  const palette = ['--cyan', '--amber', '--blue', '--yellow'].map(v => theme.getPropertyValue(v).trim());
  palette.push('#a78bfa', '#43b692', '#e67191', '#8ca4ba', '#8897db');
  const section = (n, title, description, page) => `<div class="section-heading"><div><div class="eyebrow">${n}</div><h2>${title}</h2><p>${description}</p></div><a href="#${page}">Analisis lengkap ↗</a></div>`;
  const panel = (tag, title, desc, id, source, tall = false) => `<article class="card chart-card"><span class="badge teal">${tag}</span><h3>${title}</h3><p>${desc}</p><div id="${id}" class="chart ${tall ? 'tall' : ''}" role="img" aria-label="${esc(title)}"></div><div class="chart-source">${source}</div></article>`;
  const metric = (tag, value, title, desc, foot, accent = 'var(--cyan)') => `<article class="card kpi" style="--accent:${accent}"><div class="tag">${tag}</div><div class="value">${value}</div><b>${title}</b><p>${desc}</p><div class="kpi-foot">${foot}</div></article>`;
  const mini = (tag, value, desc) => `<div class="mini-stat"><span class="tag">${tag}</span><strong>${value}</strong><small>${desc}</small></div>`;
  const source = 'Sumber: agregat nasional BNPB dalam paket penelitian · 2010–2025 · satuan kejadian';
  const spatialSource = 'Sumber: agregat provinsi 2010–2024 + kejadian provinsi 2025 · semua kategori';
  const forecastSource = `Sumber: evaluasi hasil build_data.py · ${o.folds} target walk-forward 2016–2024`;
  const actualSource = 'Sumber: rekap audit notebook · 1 Jan–12 Nov 2026 · baris sumber, bukan kejadian unik';
  const lastChange = o.changes.at(-1);
  const types = o.categories;
  const top = o.provinces;
  const best = o.best_model;
  const actualTypes = D.actual_category.map(r => ({name: r.category, value: r.rows}));
  const impactNames = {injured:'Terluka (orang)', affected:'Terdampak (orang)', displaced:'Mengungsi (orang)', deaths:'Meninggal (orang)', missing_persons:'Hilang (orang)', houses_damaged_total:'Rumah rusak (unit)', houses_severe:'Rumah rusak berat (unit)', houses_moderate:'Rumah rusak sedang (unit)', houses_minor:'Rumah rusak ringan (unit)', worship_damaged:'Fasilitas ibadah rusak (unit)', health_damaged:'Fasilitas kesehatan rusak (unit)', education_damaged:'Fasilitas pendidikan rusak (unit)', offices_damaged:'Kantor rusak (unit)', bridges_damaged:'Jembatan rusak (unit)'};
  const impactMetrics = [...new Set(I.map(r => r.metric))];
  const impactYears = [...new Set(I.map(r => r.year))].sort((a,b) => a-b);
  const impactDefault = impactMetrics.includes('injured') ? 'injured' : impactMetrics[0];

  $('main').innerHTML = `
    <section class="overview-hero"><div>
      <div class="badges"><span class="badge">BencanaLens / Overview</span></div>
      <h1><span class="gradient-title">Disaster Data Analytics &amp; Spatial Intelligence</span> Dashboard</h1>
      <p>Ringkasan hasil penelitian: perkembangan historis, distribusi wilayah, dampak tercatat, evaluasi peramalan, dan transparansi kualitas data.</p>
    </div><div class="hero-total"><span class="glyph">▤</span><small>AGREGAT HISTORIS NASIONAL</small><strong>${fmt(o.total)}</strong><small>Kejadian · ${years.length} tahun pengamatan</small></div></section>
    <div class="kpis">
      ${metric('2010–2025',fmt(o.total),'Total kejadian historis',`${types.length} kategori bencana · ${years.length} tahun pengamatan`,`Rata-rata ${fmt(Math.round(o.mean))} kejadian per tahun.`)}
      ${metric('6 KATEGORI HIDROMETEOROLOGI',fmt(o.hydro),'Bencana hidrometeorologi',`${fmt(o.hydro_share)}% dari total historis · target utama forecasting`,`${fmt(o.total-o.hydro)} kejadian lainnya termasuk kelompok nonhidrometeorologi.`)}
      ${metric('PROYEKSI TAHUN PENUH 2026',fmt(Math.round(o.projection.prediction)),'Proyeksi hidrometeorologi',`${esc(best.model)} · estimasi titik satu tahun penuh`,`MAE validasi: ${fmt(best.MAE)} kejadian per tahun.`,'var(--amber)')}
      ${metric('1 JANUARI–12 NOVEMBER 2026',fmt(o.actual_total),'Catatan aktual sementara',`${fmt(o.actual_hydro)} catatan hidrometeorologi`,'Belum terverifikasi sebagai kejadian unik.','var(--yellow)')}
    </div>
    <div class="interpretation">Keempat indikator memiliki periode, status, dan unit analisis berbeda sehingga <strong>tidak dijumlahkan</strong>. MAE adalah kesalahan historis evaluasi model, bukan interval prediksi.</div>

    ${section('01 / HISTORICAL & TEMPORAL INTELLIGENCE','Perkembangan bencana nasional','Dua seri nasional, perubahan tahunan, dan periode ekstrem dalam 16 tahun pengamatan.','historical')}
    <div class="grid overview-pair">
      ${panel('DINAMIKA WAKTU','Tren kejadian nasional','Seluruh bencana dan hidrometeorologi; garis referensi rata-rata seluruh bencana.','ov-trend',source)}
      ${panel('PERUBAHAN TAHUNAN','Kenaikan dan penurunan (YoY)','Perubahan jumlah seluruh bencana terhadap tahun sebelumnya, dalam kejadian.','ov-yoy',source)}
    </div>
    <div class="interpretation"><strong>Puncak ${o.peak.year}: ${fmt(o.peak.events)} kejadian.</strong> Frekuensi terendah tercatat pada ${o.low.year} (${fmt(o.low.events)}). Pada ${lastChange.year}, jumlah tercatat ${lastChange.delta >= 0 ? 'naik' : 'turun'} ${fmt(Math.abs(lastChange.delta))} kejadian (${fmt(Math.abs(lastChange.percent))}%) dibanding tahun sebelumnya. Deret menunjukkan ${o.changes.filter(r=>r.delta>0).length} kenaikan dan ${o.changes.filter(r=>r.delta<0).length} penurunan tahunan. Grafik ini bersifat deskriptif; tidak menguji penyebab perubahan.</div>

    ${section('02 / CATEGORY INTELLIGENCE','Komposisi jenis bencana','Kontribusi kategori utama menjelaskan ruang lingkup target pemodelan.','historical')}
    <div class="grid">
      ${panel('KOMPOSISI NASIONAL','Distribusi kategori historis',`${types.length} kategori · proporsi terhadap ${fmt(o.total)} kejadian nasional.`,'ov-composition',source)}
      <article class="card chart-card"><span class="badge teal">KONTRIBUSI KATEGORI</span><h3>Dominasi ${esc(types[0].name)}</h3><p>Tiga kategori terbesar mencakup ${fmt(o.top_three_share)}% dari frekuensi historis.</p>
        <div class="composition-strip">${types.map((r,i)=>`<span style="width:${r.share}%;background:${palette[i%palette.length]}" title="${esc(r.name)}: ${fmt(r.share)}%"></span>`).join('')}</div>
        <div class="category-legend">${types.map((r,i)=>`<div><span><i style="background:${palette[i%palette.length]}"></i>${esc(r.name)}</span><strong>${fmt(r.share)}%</strong></div>`).join('')}</div>
        <div class="chart-source">${types.slice(0,3).map(r=>esc(r.name)).join(', ')} mendominasi jumlah tercatat. ${source}.</div>
      </article>
    </div>

    ${section('03 / SPATIAL INTELLIGENCE','Distribusi frekuensi menurut provinsi','Agregat wilayah 2010–2025 · semua kategori · frekuensi tercatat, bukan risiko.','spatial')}
    <div class="stat-strip">${mini('Agregat wilayah',fmt(o.province_total),'Tidak dipaksakan sama dengan agregat nasional')}${mini('Label wilayah sumber',top.length,'Jumlah label wilayah yang terdapat dalam data historis 2010–2025. Tidak merepresentasikan 39 provinsi administratif yang telah disetarakan antarperiode.')}${mini('Peringkat pertama',esc(top[0].name),`${fmt(top[0].value)} kejadian agregat provinsi`)}${mini('Status geometri',(D.geojson_candidate && D.geojson_candidate.features) ? 'Tersedia (kandidat)' : 'Dikecualikan','Geometri kandidat provinsi tersedia sebagai lapisan referensi internal. Provenance eksternal, CRS tingkat file, lisensi, dan kesetaraan batas administratif belum sepenuhnya terverifikasi. GeoJSON kabupaten dikarantina. Jika peta Neo menggunakan titik referensi provinsi, titik tersebut bukan koordinat kejadian individual maupun poligon batas administratif yang telah terverifikasi. Pertahankan atribusi OpenStreetMap pada basemap apabila digunakan. Jangan menyatakan sumber geometri telah layak publikasi.')}</div>
    <div class="grid overview-pair">
      ${panel('PETA REFERENSI PROVINSI','Sebaran geografis kejadian','Ukuran titik menunjukkan frekuensi. Hover memuat periode dan jumlah tahun teramati.','ov-map',spatialSource+' · koordinat referensi provinsi, bukan lokasi kejadian',true)}
      ${panel('PERINGKAT WILAYAH','10 provinsi dengan agregat tertinggi','Peringkat berdasarkan jumlah tercatat; cakupan administrasi historis belum disetarakan.','ov-provinces',spatialSource,true)}
    </div>
    <button id="ov-offline-map" type="button">Tampilkan koordinat offline</button>
    <div class="interpretation">Peta menggunakan <strong>titik referensi provinsi</strong>. Geometri kandidat GeoJSON telah hadir dari paket sumber; finalisasi pemadaman, lisensi, dan pemadanan batas administratif masih menunggu proses verifikasi publikasi. ${o.reconciliation_differences} tahun pada rekonsiliasi 2010–2024 memiliki selisih nasional–provinsi. Observasi bernilai nol tidak membuktikan cakupan administratif yang setara. Filter jenis tidak diterapkan pada agregat historis ini.</div>

    ${section('04 / MONTHLY PUBLICATIONS','Statistik Publikasi Bulanan BNPB','34 edisi 2024–2026 · kandidat publikasi terpisah dari rekap tahunan.','monthly')}
    <div class="grid overview-pair">
      ${panel('PUBLIKASI BULANAN','Kandidat kejadian 2024–2026','Frekuensi bulanan dari buletin asli; November–Desember 2026 belum tersedia.','ov-monthly','Sumber: monthly_candidates_v2.csv · kandidat publikasi, bukan rekap tahunan definitif',true)}
      <article class="card chart-card"><span class="badge amber">STATUS AUDIT</span><h3>29 kandidat menunggu audit lanjutan</h3><p>Empat kandidat telah direkonsiliasi secara internal; satu periode mengandung konflik.</p><div class="stat-strip">${mini('Total periode',fmt((D.monthly||[]).length),'2024–2026')}${mini('Rekonsiliasi internal','4','Belum tentu validasi eksternal')}${mini('Konflik periode','1','Juli 2026')}${mini('Rekonsiliasi tahunan','3/3','Belum setara')}</div><p>Rekap tahunan 2024 dan 2025 berbeda lebih dari 40% dari penjumlahan kandidat bulanan. Statistik bulanan tidak digunakan sebagai input model tahunan.</p><a href="#monthly">Buka Monthly Trends →</a></article>
    </div>
    <div class="interpretation"><strong>Kandidat bulanan bukan rincian lengkap rekap tahunan.</strong> Selisih 2024 (40,78%) dan 2025 (41,23%) masih berstatus <em>NOT_RECONCILED</em>. Halaman Monthly Trends menampilkan konflik versi, status audit, dan sensitivitas Juli 2026 secara terpisah.</div>

    ${section('05 / IMPACT INTELLIGENCE','Dampak bencana yang tercatat','Pilih satu indikator dan tahun; satuan manusia dan infrastruktur tetap terpisah.','impact')}
    <article class="card chart-card"><span class="badge teal">INDIKATOR DAMPAK NASIONAL</span><div class="overview-toolbar"><label>Indikator<select id="ov-impact-metric">${impactMetrics.map(m=>`<option value="${esc(m)}" ${m===impactDefault?'selected':''}>${esc(impactNames[m]||m.replaceAll('_',' '))}</option>`).join('')}</select></label>${select('ov-impact-year','Tahun',impactYears,impactYears.includes(2025)?2025:impactYears.at(-1))}</div><div id="ov-impact-meta" class="impact-meta" aria-live="polite"></div><div id="ov-impact" class="chart" role="img" aria-label="Distribusi dampak menurut jenis bencana"></div><div class="chart-source" id="ov-impact-source"></div></article>
    <div class="interpretation">Nilai kosong tidak dianggap nol; jumlah yang ditampilkan adalah subtotal nilai teramati. Indikator korban, rumah, dan fasilitas tidak dijumlahkan. Terdampak dan mengungsi tidak digabung menjadi jumlah individu unik.</div>

    ${section('06 / PREDICTIVE INTELLIGENCE','Proyeksi hidrometeorologi nasional 2026','Pemilihan model berdasarkan evaluasi kronologis pada data tahunan.','forecast')}
    <div class="model-summary"><span class="badge amber">ESTIMASI TITIK · HORIZON SATU TAHUN</span><h2 style="margin-top:12px"><strong>${fmt(Math.round(o.projection.prediction))} kejadian</strong> — ${esc(best.model)}</h2><p>${years.length} observasi tahunan · ${D.metrics.length} metode pembanding · ${o.folds} fold validasi · holdout 2025 · refit 2010–2025.</p></div>
    <div class="stat-strip">${mini('MAE walk-forward',fmt(best.MAE),'Kejadian per tahun')}${mini('RMSE walk-forward',fmt(best.RMSE),'Kejadian per tahun')}${mini('WAPE',fmt(best.WAPE)+'%','Galat absolut tertimbang')}${mini('Penurunan MAE vs Naive',fmt(o.improvement)+'%','Keunggulan relatif pada evaluasi')}</div>
    <div class="grid">
      ${panel('HISTORIS → PROYEKSI','Historis dan estimasi tahun penuh','Target hidrometeorologi nasional; titik proyeksi bukan realisasi.','ov-forecast',source+' · model refit 2010–2025')}
      ${panel('EVALUASI MODEL','Perbandingan MAE tiga model','MAE lebih rendah menunjukkan kesalahan absolut rata-rata lebih kecil.','ov-mae',forecastSource)}
      ${panel('ESTIMASI KANDIDAT','Proyeksi tahun penuh tiga metode','Semua estimasi memiliki target dan horizon yang sama.','ov-predictions','Sumber: hasil refit tiga metode pada 2010–2025 · kejadian hidrometeorologi')}
      <article class="card"><span class="badge amber">INTERPRETASI HASIL MODEL</span><h3>Terbaik di antara kandidat, dengan keunggulan terbatas</h3><p>${esc(best.model)} dipilih karena MAE terkecil pada ${o.folds} target validasi. Penurunan terhadap Naive sebesar ${fmt(o.improvement)}% menunjukkan perbaikan relatif yang terbatas.</p><div class="interpretation">WAPE ${fmt(best.WAPE)}% adalah ukuran galat, bukan klaim akurasi. MAE tidak dinyatakan sebagai batas ± ketidakpastian. Penelitian belum membentuk interval prediksi formal.</div><p>Proyeksi ini berskala nasional dan tidak memprediksi lokasi, waktu, ataupun bahaya kejadian individu.</p><a href="#forecast">Lihat evaluasi holdout dan seluruh fold →</a></article>
    </div>

    ${section('07 / PROVISIONAL SNAPSHOT','Actual 2026 — BencanaLens Indonesia','Halaman Actual 2026 menyajikan eksplorasi catatan aktual sementara bencana di Indonesia berdasarkan snapshot 1 Januari–12 November 2026.','actual')}
    <div class="stat-strip">${mini('Total catatan sumber',fmt(o.actual_total),'1 Januari–12 November 2026')}${mini('Catatan hidrometeorologi',fmt(o.actual_hydro),'97,85% dari total catatan')}${mini('Provinsi terwakili',fmt(o.actual_province_count),'38 provinsi terwakili dalam snapshot')}${mini('Kategori tercatat',fmt(o.actual_categories),'8 kategori (6 hidro, 2 nonhydro)')}</div>
    <div class="grid">
      ${panel('DISTRIBUSI BULANAN','Perkembangan catatan aktual bulanan','Distribusi catatan sumber dari Januari–November 2026.','ov-actual-month',actualSource)}
      ${panel('KOMPOSITI AKTUAL SEMENTARA','Komposisi catatan berdasarkan kategori','Distribusi 8 kategori bencana pada snapshot 2026.','ov-actual-type',actualSource)}
    </div>
    <div class="interpretation">Dataset tersebut bukan data real-time. Tanggal terakhir pada snapshot adalah 12 November 2026, sehingga website tidak boleh menampilkan status seolah-olah data diperbarui setiap hari secara otomatis. Prinsip utama halaman ini adalah membedakan catatan aktual sementara dari jumlah kejadian unik yang telah terverifikasi.</div>

    ${section('08 / RESEARCH FINDINGS','Temuan utama penelitian','Dihitung oleh pipeline Python dari dataset analitik yang sama dengan grafik.','quality')}
    <div class="insight-grid">${o.insights.map(r=>`<article class="insight-card"><span class="tag">${esc(r.label)}</span><p>${esc(r.text)}</p></article>`).join('')}</div>

    ${section('09 / DATA QUALITY','Kualitas dan keandalan data','Status ketersediaan serta konsistensi pengolahan, tanpa skor kualitas komposit.','quality')}
    <div class="stat-strip">${mini('Inventaris paket',o.sources,'Sumber CSV historis dengan checksum')}${mini('Publikasi bulanan',fmt((D.monthly||[]).length),'34 edisi asli 2024–2026')}${mini('Bulanan historis',fmt((D.monthly||[]).filter(r=>r.year<=2025).length),'Observasi 2024–2025')}${mini('Tahun berselisih',o.reconciliation_differences,'Rekonsiliasi nasional–provinsi 2010–2024')}</div>
    <article class="card quality-list"><div class="quality-row"><span>Data historis nasional &amp; target peramalan</span><b>${years.length} observasi tahunan tersedia</b></div><div class="quality-row"><span>Geometri provinsi &amp; lisensi</span><b>Tersedia sebagai fitur kandidat · verifikasi lisensi</b></div><div class="quality-row"><span>Bulanan historis 2024–2025</span><b>24 observasi kandidat · 3 periode belum direkonsiliasi</b></div><div class="quality-row"><span>Konflik versi publikasi</span><b>3 kasus · 1 konflik internal Juli 2026</b></div><div class="quality-row"><span>Statistik bulanan dalam model tahunan</span><b>Tidak digunakan</b></div><div class="quality-row"><span>Snapshot aktual 2026</span><b>12 kelompok / 24 baris kandidat duplikasi</b></div><div class="quality-row"><span>Dampak historis</span><b>Nilai kosong dipertahankan</b></div><div class="chart-source">Kontrol numerik internal menunjukkan konsistensi pengolahan terhadap acuan, bukan jaminan kelengkapan dan akurasi seluruh kejadian pada sumber.</div></article>

    ${section('LANJUTKAN EKSPLORASI','Modul analisis khusus','Detail tabel, audit, dan hasil evaluasi tersedia pada modul terkait.','historical')}
    <div class="module-grid">${pages.filter(p=>['historical','monthly','spatial','forecast','actual','quality'].includes(p[0])).map(p=>`<a class="module-link" href="#${p[0]}"><span class="glyph">${p[1]}</span><b>${p[2]}</b><small>${p[3]}</small><span>Buka modul →</span></a>`).join('')}</div>`;

  const peak = o.peak, low = o.low;
  plot('ov-trend', [line(years,A.map(r=>r.events),'Semua bencana',palette[2]),line(years,A.map(r=>r.hydro_events),'Hidrometeorologi',palette[0])], {
    shapes:[{type:'line',xref:'paper',x0:0,x1:1,y0:o.mean,y1:o.mean,line:{color:palette[3],dash:'dot',width:1}}],
    annotations:[peak,low].map((r,i)=>({x:r.year,y:r.events,text:`${i?'Terendah':'Tertinggi'} ${r.year}<br>${fmt(r.events)}`,showarrow:true,arrowcolor:palette[i],ax:0,ay:i?-35:-40,font:{size:10},bgcolor:theme.getPropertyValue('--panel')})),
    margin:{l:50,r:15,t:45,b:60},yaxis:{gridcolor:theme.getPropertyValue('--line'),rangemode:'tozero'},
    hovermode:'x unified'
  });
  plot('ov-yoy',[{...bars(o.changes.map(r=>({name:r.year,value:r.delta}))),marker:{color:o.changes.map(r=>r.delta>=0?palette[0]:palette[1])},customdata:o.changes.map(r=>r.percent),hovertemplate:'%{x}<br>Perubahan: %{y:,} kejadian<br>%{customdata:.2f}%<extra></extra>'}]);
  plot('ov-composition',[{...pie(types),marker:{colors:palette},textinfo:'none',sort:false}],{margin:{l:10,r:10,t:15,b:80},legend:{font:{size:10},orientation:'h',y:-.05},annotations:[{text:`<b>${fmt(o.total)}</b><br>Kejadian`,showarrow:false,x:.5,y:.5,font:{size:17}}]});
  plot('ov-provinces',[horizontal(top.slice(0,10),palette[0])],{margin:{l:145,r:15,t:10,b:45}});
  const mapped=top.filter(r=>Number.isFinite(r.latitude)&&Number.isFinite(r.longitude));
  const mapTrace={lat:mapped.map(r=>r.latitude),lon:mapped.map(r=>r.longitude),text:mapped.map(r=>`${r.name}<br>${fmt(r.value)} kejadian<br>${r.observed_years} tahun teramati · ${r.start}–${r.end}<br>${r.matching}`),hovertemplate:'%{text}<extra></extra>',marker:{size:mapped.map(r=>8+27*Math.sqrt(r.value/top[0].value)),color:palette[0],opacity:.75},showlegend:false};
  const mapOffline=()=>{Plotly.purge('ov-map');plot('ov-map',[{...mapTrace,type:'scatter',mode:'markers',x:mapTrace.lon,y:mapTrace.lat}],{margin:{l:45,r:15,t:15,b:45},xaxis:{title:'Bujur (°)',range:[94,142],gridcolor:theme.getPropertyValue('--line')},yaxis:{title:'Lintang (°)',range:[-12,8],gridcolor:theme.getPropertyValue('--line')},annotations:[{xref:'paper',yref:'paper',x:0,y:1.12,text:'Koordinat referensi · tanpa basemap',showarrow:false,font:{size:10}}]});$('ov-offline-map').textContent='Koordinat offline ditampilkan';};
  plot('ov-map',[{...mapTrace,type:'scattermap'}],{map:{style:'open-street-map',center:{lat:-2,lon:118},zoom:3.1},margin:{l:0,r:0,t:0,b:0}}).catch(()=>{if($('ov-map'))mapOffline();});
  $('ov-offline-map').onclick=mapOffline;

  function updateImpact() {
    const metric=$('ov-impact-metric').value, year=+$('ov-impact-year').value;
    const rows=I.filter(r=>r.metric===metric&&r.year===year), present=rows.filter(r=>r.value!=null);
    const label=impactNames[metric]||metric.replaceAll('_',' ');
    $('ov-impact-meta').textContent=`${year} · ${label} · ${present.length}/${rows.length} nilai kategori terisi · Subtotal teramati: ${present.length?fmt(sum(present,'value')):'tidak tersedia'}`;
    $('ov-impact-source').textContent=`Sumber: fact_impact_national_type · ${[...new Set(rows.map(r=>r.source_key))].join(', ')||'tidak ada sumber untuk pilihan ini'}`;
    Plotly.purge('ov-impact');
    if(!present.length){$('ov-impact').innerHTML='<div class="empty-state">Indikator ini tidak tersedia pada tahun terpilih. Nilai tidak ditampilkan sebagai nol.</div>';return;}
    $('ov-impact').innerHTML='';
    plot('ov-impact',[horizontal(rank(present,'disaster_type','value'),palette[2])],{margin:{l:145,r:20,t:15,b:45},xaxis:{title:label,gridcolor:theme.getPropertyValue('--line')}});
  }
  $('ov-impact-metric').onchange=updateImpact;
  $('ov-impact-year').onchange=updateImpact;
  updateImpact();
  plot('ov-forecast',[line(years,A.map(r=>r.hydro_events),'Historis',palette[0]),line([years.at(-1),2026],[A.at(-1).hydro_events,o.projection.prediction],'Proyeksi',palette[1],'dot')]);
  plot('ov-mae',[horizontal(D.metrics.map(r=>({name:r.model,value:r.MAE})),palette[1])],{margin:{l:135,r:20,t:20,b:45},xaxis:{title:'MAE (kejadian per tahun)',gridcolor:theme.getPropertyValue('--line')}});
  plot('ov-predictions',[horizontal(D.projection.map(r=>({name:r.model,value:r.prediction})),palette[2])],{margin:{l:135,r:20,t:20,b:45},xaxis:{title:'Estimasi kejadian tahun 2026',gridcolor:theme.getPropertyValue('--line')}});
  plot('ov-actual-month',[{...bars(D.actual_monthly.map(r=>({name:months[r.month-1]+(r.month===11?'*':''),value:r.rows}))),marker:{color:D.actual_monthly.map(r=>r.month===11?palette[3]:palette[0])}}]);
  plot('ov-actual-type',[{...pie(actualTypes),marker:{colors:palette},textinfo:'none'}],{margin:{l:10,r:10,t:10,b:75},legend:{font:{size:10},orientation:'h',y:-.05}});
  const monthlyRows=D.monthly||[];
  const monthlySeries=year=>months.map((_,i)=>{const row=monthlyRows.find(r=>r.year===year&&r.month===i+1);return row?row.total_candidate:null});
  plot('ov-monthly',[2024,2025,2026].map((year,i)=>({...line(months,monthlySeries(year),String(year),palette[i]),connectgaps:false})),{margin:{l:50,r:15,t:25,b:55},yaxis:{gridcolor:theme.getPropertyValue('--line'),rangemode:'tozero'},hovermode:'x unified',annotations:monthlyRows.some(r=>r.year===2026&&r.month===7)?[{x:'Jul',y:monthlySeries(2026)[6],text:'Konflik Juli 2026',showarrow:true,arrowcolor:palette[1],ax:0,ay:-35,font:{size:10},bgcolor:theme.getPropertyValue('--panel')}]:[]});
}

document.addEventListener('DOMContentLoaded',()=>{
  const collapse=document.getElementById('collapse');
  function syncRail(){
    const collapsed=document.body.classList.contains('rail');
    collapse.textContent=collapsed?'»':'«';
    collapse.setAttribute('aria-expanded',String(!collapsed));
    collapse.setAttribute('aria-label',collapsed?'Lebarkan navigasi':'Ciutkan navigasi');
  }
  try{document.body.classList.toggle('rail',localStorage.getItem('bl-rail')==='true');}catch{}
  syncRail();
  collapse.addEventListener('click',()=>{
    document.body.classList.toggle('rail');syncRail();
    try{localStorage.setItem('bl-rail',String(document.body.classList.contains('rail')));}catch{}
  });
  // Resizes existing charts for sidebar transitions as well as viewport changes.
  let resizeFrame;
  const observer=new ResizeObserver(()=>{
    cancelAnimationFrame(resizeFrame);
    resizeFrame=requestAnimationFrame(()=>document.querySelectorAll('.chart').forEach(el=>{if(el.data)Plotly.Plots.resize(el);}));
  });
  observer.observe(document.getElementById('main'));
  document.getElementById('menu').addEventListener('click',()=>document.getElementById('menu').setAttribute('aria-expanded',String(document.getElementById('sidebar').classList.contains('open'))));
  document.addEventListener('keydown',event=>{if(event.key==='Escape'){document.getElementById('sidebar').classList.remove('open');document.getElementById('menu').setAttribute('aria-expanded','false');}});
});