'use strict';

// Kept across theme changes and module navigation; never mixes 2026 into history.
const historyState={from:2010,to:2025,group:'Semua',category:'Semua',base:2024,compare:2025,
  composition:'Jumlah kejadian',growth:'Persentase (%)',heat:'Frekuensi absolut',explorer:'Banjir',series:null,trend:['total','hydro']};

function researchHistorical() {
  const H=window.BL_HISTORY,s=historyState;
  const section=(n,title,desc)=>`<div class="section-heading"><div><div class="eyebrow">${n}</div><h2>${title}</h2><p>${desc}</p></div></div>`;
  const signed=(n,suffix='')=>H.valid(n)?`${n>0?'+':''}${fmt(n)}${suffix}`:'—';
  const num=n=>H.valid(n)?fmt(n):'—';
  const source='Sumber: fact_events_national_type_2010_2025.csv · BNPB · satuan kejadian';
  const panel=(tag,title,desc,id,tall=false)=>`<article class="card chart-card"><span class="badge teal">${tag}</span><h3>${title}</h3><p>${desc}</p><div id="${id}" class="chart ${tall?'tall':''}" role="img" aria-label="${esc(title)}"></div><div class="chart-source">${source}</div></article>`;
  const stat=(tag,value,label,desc,accent='var(--cyan)')=>`<article class="card kpi history-kpi" style="--accent:${accent}"><div class="tag">${tag}</div><div class="value">${value}</div><b>${label}</b><p>${desc}</p></article>`;
  const mini=(tag,value,desc)=>`<div class="mini-stat"><span class="tag">${tag}</span><strong>${value}</strong><small>${desc}</small></div>`;
  const options=(values,selected)=>values.map(v=>`<option value="${esc(v)}" ${String(v)===String(selected)?'selected':''}>${esc(v)}</option>`).join('');
  const allYears=[...new Set(E.map(r=>r.year))].sort((a,b)=>a-b);
  const allTypes=[...new Set(E.map(r=>r.disaster_type))];
  const groupTypes=()=>allTypes.filter(c=>s.group==='Semua'||H.groupOf(c)===s.group);
  $('main').innerHTML=`<section class="overview-hero"><div><div class="eyebrow">BENCANALENS / HISTORICAL ANALYSIS</div><h1>Jejak bencana Indonesia.<br><span class="gradient-title">Memahami pola historis.</span></h1><p>Eksplorasi statistik nasional 2010–2025: perkembangan frekuensi, pergeseran komposisi, kontribusi perubahan, dan variasi antarperiode.</p></div><div class="hero-total"><span class="glyph">↗</span><small>RESOLUSI TAHUNAN</small><strong>${allYears.length} tahun</strong><small>${E.length} observasi kategori–tahun</small></div></section>
  <div class="history-scope"><span><b>Sumber</b> BNPB</span><span><b>Cakupan</b> Nasional</span><span><b>Resolusi</b> Tahunan</span><span><b>Kategori</b> ${allTypes.length} jenis / ${allTypes.filter(c=>H.hydroTypes.has(c)).length} hidro</span><span><b>Unit analisis</b> Tahun × jenis</span></div>
  <section class="card history-filter" aria-label="Filter historis"><div class="panelhead"><div><span class="badge teal">CAKUPAN ANALISIS</span><h2>Filter historis nasional</h2></div><button id="hs-reset" type="button">↺ Reset filter</button></div><div class="overview-toolbar">
  ${select('hs-from','Tahun awal',allYears,s.from)}${select('hs-to','Tahun akhir',allYears,s.to)}${select('hs-group','Kelompok',['Semua','Hidrometeorologi','Nonhidrometeorologi'],s.group)}${select('hs-category','Jenis bencana',['Semua',...groupTypes()],s.category)}${select('hs-base','Tahun dasar',allYears,s.base)}${select('hs-compare','Tahun pembanding',allYears,s.compare)}
  </div><p id="hs-scope" class="filter-summary" aria-live="polite"></p><small>Seluruh panel mengikuti tahun, kelompok, dan kategori aktif. Tahun pembanding dibatasi pada rentang pilihan. YoY dihitung hanya jika tahun sebelumnya berada dalam rentang aktif.</small></section><div id="history-body"></div>`;

  function update() {
    if(s.from>s.to)[s.from,s.to]=[s.to,s.from];
    if(!groupTypes().includes(s.category))s.category='Semua';
    $('hs-category').innerHTML=options(['Semua',...groupTypes()],s.category);
    $('hs-from').value=s.from;$('hs-to').value=s.to;
    const a=H.analyze(E,s),ys=a.years,cats=a.categories;
    if(!ys.includes(s.base))s.base=ys.length>1?ys.at(-2):ys[0];
    if(!ys.includes(s.compare))s.compare=ys.at(-1);
    $('hs-base').innerHTML=options(ys,s.base);$('hs-compare').innerHTML=options(ys,s.compare);
    if(!cats.includes(s.explorer))s.explorer=cats[0];
    if(s.series===null)s.series=a.categoryStats.slice(0,3).map(r=>r.name);
    s.series=s.series.filter(c=>cats.includes(c));
    if(!s.series.length)s.series=cats.slice(0,1);
    const label=`${s.from}–${s.to} · ${s.group==='Semua'?'Seluruh kelompok':s.group} · ${s.category==='Semua'?'Seluruh jenis':s.category}`;
    $('hs-scope').textContent=`${label} · ${ys.length} tahun · ${cats.length} kategori · ${a.rows.length} baris agregat${a.missing?` · ${a.missing} nilai tidak tersedia`:''}`;
    document.querySelectorAll('#history-body .chart').forEach(el=>{if(el.data)Plotly.purge(el);});
    const style=getComputedStyle(document.body),palette=['--cyan','--amber','--blue','--yellow'].map(v=>style.getPropertyValue(v).trim()).concat(['#a78bfa','#43b692','#e67191','#8ca4ba','#8897db']);
    const ink=style.getPropertyValue('--ink'),grid=style.getPropertyValue('--line');
    const last=a.annual.at(-1),lastChange=a.changes.at(-1),dom=a.categoryStats[0];
    const changes=a.changes.filter(r=>H.valid(r.percent));
    const maxChange=changes.length?changes.reduce((x,y)=>y.percent>x.percent?y:x):null;
    const minChange=changes.length?changes.reduce((x,y)=>y.percent<x.percent?y:x):null;
    const top3=H.percent(H.total(a.categoryStats.slice(0,3).map(r=>r.total)),a.total);
    const completeNote=a.missing?'Nilai tidak tersedia dikecualikan; statistik tahunan hanya memakai tahun lengkap.':'Seluruh sel pada cakupan aktif terisi.';
    const completeSeries=a.annual.filter(r=>H.valid(r.value));
    const annualLeaders=ys.map(year=>{const rows=cats.map(name=>({name,value:a.cell(year,name)})).filter(r=>H.valid(r.value));return {year,...rows.sort((x,y)=>y.value-x.value)[0]};});
    const leaderChanges=annualLeaders.slice(1).filter((r,i)=>r.name!==annualLeaders[i].name).length;
    const latestLeader=annualLeaders.at(-1);
    const insights=[
      ['Dominasi hidrometeorologi',H.valid(a.hydroShare)?`${fmt(a.hydroShare)}% dari frekuensi pada filter aktif berasal dari kelompok hidrometeorologi.`:'Proporsi tidak dapat dihitung karena total kosong atau nol.'],
      ['Konsentrasi kategori',`${Math.min(3,cats.length)} kategori terbesar menyumbang ${num(top3)}% dari total terpilih. ${dom?esc(dom.name):'—'} berada di peringkat pertama.`],
      ['Puncak historis',a.peak?`${a.peak.year} mencatat ${fmt(a.peak.value)} kejadian, tertinggi pada periode terpilih. Jika ada nilai sama, tahun pertama ditampilkan.`:'Tidak ada tahun dengan observasi lengkap.'],
      ['Fluktuasi tahunan',`${a.changes.filter(r=>r.delta>0).length} kenaikan, ${a.changes.filter(r=>r.delta<0).length} penurunan, dan ${a.changes.filter(r=>r.delta===0).length} perubahan nol pada pasangan tahun yang dapat dibandingkan.`],
      ['Perubahan komposisi',`${leaderChanges} pergantian kategori peringkat pertama antar tahun teramati. Pada ${latestLeader.year}, ${latestLeader.name||'—'} memiliki frekuensi terbesar (${num(latestLeader.value)}).`],
      ['Variabilitas dan pemodelan',H.valid(a.summary.cv)?`Koefisien variasi ${fmt(a.summary.cv)}% pada ${a.summary.n} observasi tahunan. Variasi historis perlu dipertimbangkan dalam evaluasi forecasting; angka ini tidak menguji normalitas atau sebab perubahan.`:'Koefisien variasi tidak terdefinisi untuk satu observasi atau mean nol.']
    ];

    $('history-body').innerHTML=`
      <div class="kpis historical-kpis">
      ${stat('AKUMULASI',num(a.total),'Total kejadian historis',`${s.from}–${s.to} · subtotal nilai tersedia`)}
      ${stat('MEAN TAHUNAN',num(a.summary.mean),'Rata-rata tahunan',`${a.summary.n} observasi lengkap · kejadian/tahun`)}
      ${stat('MAKSIMUM',num(a.peak?.value),'Frekuensi tertinggi',`Tahun ${a.peak?.year??'—'}`)}
      ${stat('MINIMUM',num(a.low?.value),'Frekuensi terendah',`Tahun ${a.low?.year??'—'}`)}
      ${stat('TAHUN TERAKHIR',num(last?.value),`Kejadian ${last?.year??'—'}`,'Dalam cakupan filter aktif')}
      ${stat('PERUBAHAN TERAKHIR',signed(lastChange?.percent,'%'),'YoY tahun terakhir',`${last.year-1} → ${last.year} · ${signed(lastChange?.delta)} kejadian`,'var(--amber)')}
      ${stat('KATEGORI DOMINAN',esc(dom?.name??'—'),'Frekuensi kumulatif terbesar',`${num(dom?.total)} kejadian pada filter aktif`)}
      ${stat('PROPORSI HIDRO',H.valid(a.hydroShare)?fmt(a.hydroShare)+'%':'—','Hidrometeorologi',`${num(a.hydroTotal)} dari ${num(a.total)} kejadian`)}
      </div><div class="interpretation">${completeNote} Persentase tidak dihitung apabila nilai dasar nol atau tidak tersedia. Nilai nol yang tercatat tetap dipertahankan.</div>

      ${section('01 / HISTORICAL TREND','Perkembangan frekuensi nasional',label)}
      <article class="card chart-card"><div class="panelhead"><div><span class="badge teal">SERI TAHUNAN</span><h3>Perkembangan kejadian bencana nasional</h3></div></div><div class="history-checks" id="hs-trend-checks">${[['total','Total terpilih'],['hydro','Hidrometeorologi'],['nonhydro','Nonhidrometeorologi']].map(([key,text])=>`<label><input type="checkbox" value="${key}" ${s.trend.includes(key)?'checked':''}>${text}</label>`).join('')}</div><div id="hs-trend" class="chart" role="img" aria-label="Tren historis nasional"></div><div class="chart-source">${source} · sesuai filter · garis putus-putus: rata-rata total terpilih</div></article>
      <div class="interpretation">${a.peak?`Frekuensi tertinggi tercatat pada <strong>${a.peak.year} (${fmt(a.peak.value)})</strong> dan terendah pada <strong>${a.low.year} (${fmt(a.low.value)})</strong>. `:''}Deret terpilih memuat ${a.changes.filter(r=>r.delta>0).length} kenaikan dan ${a.changes.filter(r=>r.delta<0).length} penurunan tahunan; perubahan tidak selalu searah. Pola ini adalah deskripsi frekuensi tercatat, bukan bukti hubungan kausal.</div>

      ${section('02 / ANNUAL GROWTH','Dinamika perubahan tahunan','Perubahan dihitung terhadap tahun sebelumnya pada cakupan filter yang sama.')}
      <article class="card chart-card"><div class="overview-toolbar">${select('hs-growth-mode','Tampilan',['Persentase (%)','Selisih (kejadian)'],s.growth)}</div><div id="hs-growth" class="chart" role="img" aria-label="Perubahan tahunan"></div><div class="chart-source">${source} · tahun pertama rentang tidak memiliki YoY; pembagi nol menghasilkan nilai tidak terdefinisi</div></article>
      <div class="stat-strip">${mini('YoY tertinggi',signed(maxChange?.percent,'%'),`Tahun ${maxChange?.year??'—'}`)}${mini('YoY terendah',signed(minChange?.percent,'%'),`Tahun ${minChange?.year??'—'}`)}${mini('Selisih terbaru',signed(lastChange.delta),`Kejadian · ${last.year-1} → ${last.year}`)}${mini('Naik / turun',`${a.changes.filter(r=>r.delta>0).length} / ${a.changes.filter(r=>r.delta<0).length}`,'Jumlah pasangan tahun dengan perubahan teramati')}</div>

      ${section('03 / DISASTER COMPOSITION','Distribusi kategori bencana','Kontribusi kumulatif dan karakteristik setiap kategori pada periode terpilih.')}
      ${panel('PERINGKAT KATEGORI','Frekuensi kumulatif menurut jenis','Seluruh kategori yang lolos filter; proporsi menggunakan total cakupan aktif.','hs-rank',true)}
      <div class="grid">${table('Statistik kategori terpilih',a.categoryStats.map(r=>({name:r.name,total:r.total,share:H.percent(r.total,a.total),mean:r.mean,peak:r.peak?`${r.peak.year}: ${fmt(r.peak.value)}`:null,low:r.low?`${r.low.year}: ${fmt(r.low.value)}`:null,latest:r.latest?.value,yoy:r.change.percent})),[['name','Kategori'],['total','Total'],['share','Proporsi (%)'],['mean','Mean / tahun'],['peak','Tertinggi'],['low','Terendah'],['latest',String(last.year)],['yoy','YoY terakhir (%)']],'history_category')}</div>

      ${section('04 / COMPOSITION DYNAMICS','Pergeseran komposisi antar tahun','Jumlah absolut dan proporsi relatif membantu membaca perubahan dominasi kategori.')}
      <article class="card chart-card"><div class="overview-toolbar">${select('hs-composition-mode','Komposisi',['Jumlah kejadian','Proporsi (%)'],s.composition)}</div><div id="hs-composition" class="chart" role="img" aria-label="Komposisi tahunan"></div><div class="chart-source">${source} · penyebut proporsi: total terpilih pada tahun yang sama</div></article>
      <article class="card chart-card history-spacing"><h3>Perkembangan kategori terpilih</h3><div class="history-checks" id="hs-series-checks">${cats.map(c=>`<label><input type="checkbox" value="${esc(c)}" ${s.series.includes(c)?'checked':''}>${esc(c)}</label>`).join('')}</div><div id="hs-series" class="chart" role="img" aria-label="Perbandingan tren kategori"></div><div class="chart-source">${source} · pilih kategori untuk dibandingkan</div></article>

      ${section('05 / DISASTER TYPE EXPLORER','Kenali karakteristik setiap jenis','Eksplorasi satu kategori dalam rentang tahun dan kelompok aktif.')}
      <article class="card chart-card"><div class="overview-toolbar">${select('hs-explorer-select','Jenis yang dieksplorasi',cats,s.explorer)}</div><div id="hs-explorer-stats" class="stat-strip"></div><div id="hs-explorer" class="chart" role="img" aria-label="Tren kategori individual"></div><p id="hs-explorer-latest"></p><div class="chart-source">${source} · jenis mengikuti filter utama apabila satu jenis dipilih</div></article>

      ${section('06 / HISTORICAL HEATMAP','Matriks kategori × tahun','Baca jumlah absolut atau variasi relatif dalam masing-masing kategori.')}
      <article class="card chart-card"><div class="overview-toolbar">${select('hs-heat-mode','Skala warna',['Frekuensi absolut','Relatif per kategori (%)'],s.heat)}</div><div id="hs-heat" class="chart tall" role="img" aria-label="Heatmap historis"></div><div class="chart-source">${source} · warna paling rendah = nol tercatat · tanda × = nilai tidak tersedia</div><p id="hs-heat-note" class="filter-summary"></p></article>

      ${section('07 / YEAR COMPARISON','Kontribusi perubahan antar tahun',`Tahun dasar ${s.base} → pembanding ${s.compare} · pilih tahun melalui filter di atas.`)}
      <div id="hs-comparison-stats" class="stat-strip"></div><div class="grid">${panel('PERBANDINGAN DUA TAHUN','Frekuensi menurut kategori',`${s.base} dan ${s.compare} pada cakupan aktif.`,'hs-year-bars')}${panel('KONTRIBUSI SELISIH','Dekomposisi perubahan total','Waterfall: nilai dasar + selisih tiap kategori = nilai pembanding.','hs-waterfall')}</div><div id="hs-comparison-table" class="grid"></div>

      ${section('08 / PERIOD COMPARISON','Perbandingan kelompok periode','Rata-rata per tahun memungkinkan perbandingan periode dengan panjang berbeda.')}
      ${panel('KELOMPOK EKSPLORATIF','Rata-rata frekuensi antarperiode','Kelompok 2010–2015, 2016–2020, dan 2021–2025 dipotong mengikuti rentang filter.','hs-periods')}
      <div id="hs-period-stats" class="stat-strip"></div><div class="interpretation">Pembagian periode bersifat eksploratif. Perbedaan rata-rata tidak membuktikan titik perubahan struktural tanpa pengujian statistik khusus.</div>

      ${section('09 / DESCRIPTIVE STATISTICS','Statistik deskriptif tahunan','Dihitung dari total terpilih per tahun, bukan dari setiap baris kategori–tahun. Catatan: data terdiri atas 16 tahun pengamatan, sembilan kategori bencana, dan 144 kombinasi tahun–jenis. Model forecasting tahunan menggunakan 16 observasi tahunan, bukan 144 observasi independen.')}
      <div class="grid"><article class="card"><span class="badge teal">UKURAN PEMUSATAN &amp; VARIASI</span><div class="tablewrap history-stat-table"><table><thead><tr><th>Ukuran</th><th>Nilai</th></tr></thead><tbody>${[['Observasi tahunan',a.summary.n],['Total tahun lengkap',a.summary.total],['Mean',a.summary.mean],['Median',a.summary.median],['Minimum',a.summary.min],['Maksimum',a.summary.max],['Range',a.summary.range],['Q1',a.summary.q1],['Q3',a.summary.q3],['Standar deviasi sampel',a.summary.sd],['Koefisien variasi (%)',a.summary.cv]].map(([name,value])=>`<tr><td>${name}</td><td>${num(value)}</td></tr>`).join('')}</tbody></table></div><div class="chart-source">Kuartil: interpolasi linear pada (n−1)p. Simpangan baku sampel: pembagi n−1. CV: SD / mean × 100%; tidak terdefinisi bila mean nol.</div></article>${panel('DISTRIBUSI TAHUNAN','Boxplot frekuensi tahunan',`${a.summary.n} observasi; titik individual menampilkan tahun pengamatan.`,'hs-box')}</div>
      <div class="interpretation">Standar deviasi sampel ${num(a.summary.sd)} kejadian menunjukkan besarnya penyebaran terhadap mean ${num(a.summary.mean)}. Statistik ini tidak membuktikan distribusi normal. SD memerlukan sedikitnya dua observasi tahunan.</div>

      ${section('10 / HYDROMETEOROLOGICAL ANALYSIS','Dominasi hidrometeorologi','Komposisi kelompok pada filter aktif sebagai konteks pembentukan target forecasting.')}
      <div class="stat-strip">${mini('Hidrometeorologi',num(a.hydroTotal),`${cats.filter(c=>H.hydroTypes.has(c)).length} kategori terpilih`)}${mini('Nonhidrometeorologi',num(a.nonhydroTotal),`${cats.filter(c=>!H.hydroTypes.has(c)).length} kategori terpilih`)}</div>
      <div class="grid">${panel('KOMPOSISI KELOMPOK','Hidrometeorologi vs nonhidrometeorologi','Proporsi dari total kejadian dalam cakupan filter.','hs-hydro-donut')}${panel('PROPORSI TAHUNAN','Kontribusi hidrometeorologi per tahun','Sumbu diperbesar sesuai rentang data; perhatikan batas sumbu, bukan hanya bentuk garis.','hs-hydro-share')}</div>
      <div class="interpretation">Dominasi frekuensi hidrometeorologi mendukung pemilihan target enam kategori dalam penelitian. Frekuensi tidak sama dengan tingkat risiko atau tingkat keparahan dampak. Filter satu kelompok dapat menghasilkan proporsi 0% atau 100%.</div>

      ${section('11 / HISTORICAL INSIGHTS','Temuan historis utama','Narasi otomatis mengikuti filter aktif; tanpa inferensi penyebab yang belum diuji.')}
      <div class="insight-grid">${insights.map(([tag,text])=>`<article class="insight-card"><span class="tag">${tag}</span><p>${esc(text)}</p></article>`).join('')}</div>

      ${section('12 / DATA EXPLORER','Data historis & ekspor','Proporsi tiap baris terhadap total kategori terpilih pada tahun yang sama; YoY per jenis dalam rentang aktif.')}
      <div id="hs-data-table" class="grid"></div><div class="chart-source">Versi dataset: ${esc(D.historical_version||'paket historis 2010–2025')}<br>CSV menyertakan periode filter, kelompok, jenis, satuan, sumber, definisi penyebut proporsi, dan versi dataset. Nilai tidak terdefinisi diekspor kosong.</div>`;

    // All visualizations use the exact same derived selection.
    const draw=(id,traces,layout={})=>plot(id,traces,{font:{family:'Plus Jakarta Sans, sans-serif',color:ink,size:11},...layout});
    const empty=(id,text)=>{const el=$(id);if(el.data)Plotly.purge(el);el.innerHTML=`<div class="empty-state">${esc(text)}</div>`;};
    function trend(){
      const defs={total:['Total terpilih','value',palette[2]],hydro:['Hidrometeorologi','hydro',palette[0]],nonhydro:['Nonhidrometeorologi','nonhydro',palette[1]]};
      if(!s.trend.length){empty('hs-trend','Pilih sedikitnya satu seri untuk ditampilkan.');return;}
      $('hs-trend').innerHTML='';
      draw('hs-trend',s.trend.map(key=>{const [name,field,color]=defs[key];return line(ys,a.annual.map(r=>r.complete?r[field]:null),name,color);}),{
        margin:{l:55,r:20,t:45,b:60},hovermode:'x unified',
        shapes:H.valid(a.summary.mean)&&s.trend.includes('total')?[{type:'line',xref:'paper',x0:0,x1:1,y0:a.summary.mean,y1:a.summary.mean,line:{color:palette[3],dash:'dot',width:1}}]:[],
        annotations:s.trend.includes('total')?[a.peak,a.low].filter(Boolean).map((r,i)=>({x:r.year,y:r.value,text:`${i?'Min':'Maks'} ${r.year}: ${fmt(r.value)}`,showarrow:true,ax:i?25:-25,ay:i?35:-30,font:{size:10},bgcolor:style.getPropertyValue('--panel')})):[],
        yaxis:{rangemode:'tozero',gridcolor:grid}});
    }
    $('hs-trend-checks').onchange=()=>{s.trend=[...document.querySelectorAll('#hs-trend-checks input:checked')].map(el=>el.value);trend();};trend();
    function growth(){const key=s.growth==='Persentase (%)'?'percent':'delta';draw('hs-growth',[{type:'bar',x:ys,y:a.changes.map(r=>r[key]),marker:{color:a.changes.map(r=>(r[key]??0)>=0?palette[0]:palette[1])},customdata:a.changes.map(r=>[r.delta,r.percent]),hovertemplate:'%{x}<br>Selisih: %{customdata[0]:,} kejadian<br>YoY: %{customdata[1]:.2f}%<extra></extra>'}],{yaxis:{title:s.growth,gridcolor:grid,zeroline:true,zerolinecolor:grid}});}
    $('hs-growth-mode').onchange=()=>{s.growth=$('hs-growth-mode').value;growth();};growth();
    draw('hs-rank',[{...horizontal(a.categoryStats.map(r=>({name:r.name,value:r.total})),palette[0]),customdata:a.categoryStats.map(r=>H.percent(r.total,a.total)).reverse(),hovertemplate:'%{y}<br>%{x:,} kejadian<br>%{customdata:.2f}% dari total terpilih<extra></extra>'}],{margin:{l:155,r:20,t:10,b:45}});
    function composition(){const relative=s.composition==='Proporsi (%)';draw('hs-composition',cats.map((c,i)=>({type:'bar',name:c,x:ys,y:ys.map(y=>relative?H.percent(a.cell(y,c),a.annual.find(r=>r.year===y).value):a.cell(y,c)),marker:{color:palette[i]},hovertemplate:`%{x}<br>%{y:${relative?'.2f':','}}${relative?'%':' kejadian'}<extra>${esc(c)}</extra>`})),{barmode:'stack',margin:{l:55,r:20,t:15,b:100},yaxis:{title:relative?'Kontribusi (%)':'Kejadian',range:relative?[0,100]:undefined,gridcolor:grid},legend:{orientation:'h',y:-.2,font:{size:10}}});}
    $('hs-composition-mode').onchange=()=>{s.composition=$('hs-composition-mode').value;composition();};composition();
    function multiSeries(){if(!s.series.length){empty('hs-series','Pilih kategori untuk membandingkan perkembangan.');return;}$('hs-series').innerHTML='';draw('hs-series',s.series.map(c=>line(ys,ys.map(y=>a.cell(y,c)),c,palette[cats.indexOf(c)])),{hovermode:'x unified'});}
    $('hs-series-checks').onchange=()=>{s.series=[...document.querySelectorAll('#hs-series-checks input:checked')].map(el=>el.value);multiSeries();};multiSeries();
    function explorer(){const r=a.categoryStats.find(r=>r.name===s.explorer);$('hs-explorer-stats').innerHTML=mini('Total historis',num(r.total),esc(r.name))+mini('Rata-rata tahunan',num(r.mean),'Kejadian / tahun')+mini('Tertinggi',num(r.peak?.value),`Tahun ${r.peak?.year??'—'}`)+mini('Terendah',num(r.low?.value),`Tahun ${r.low?.year??'—'}`);$('hs-explorer-latest').textContent=`${last.year}: ${num(r.latest?.value)} kejadian · YoY: ${signed(r.change.percent,'%')} · Selisih: ${signed(r.change.delta)} kejadian`;draw('hs-explorer',[line(ys,r.series.map(x=>x.value),r.name,palette[0])]);}
    $('hs-explorer-select').onchange=()=>{s.explorer=$('hs-explorer-select').value;explorer();};explorer();
    function heat(){const relative=s.heat!=='Frekuensi absolut';const raw=cats.map(c=>ys.map(y=>a.cell(y,c)));const missing=[];raw.forEach((row,i)=>row.forEach((v,j)=>{if(!H.valid(v))missing.push({x:ys[j],y:cats[i]});}));const z=raw.map(row=>{const maximum=Math.max(0,...row.filter(H.valid));return row.map(v=>!H.valid(v)?null:relative?(maximum?v/maximum*100:0):v);});draw('hs-heat',[{type:'heatmap',x:ys,y:cats,z,customdata:raw,hoverongaps:false,zmin:0,zmax:relative?100:undefined,colorscale:[[0,document.body.classList.contains('light')?'#e8f2f4':'#132f45'],[.5,palette[2]],[1,palette[0]]],colorbar:{title:{text:relative?'% maks':'Kejadian'},thickness:12},hovertemplate:'%{y} · %{x}<br>Frekuensi: %{customdata:,}<br>Skala: %{z:.2f}<extra></extra>'},{type:'scatter',mode:'markers',x:missing.map(r=>r.x),y:missing.map(r=>r.y),marker:{symbol:'x',size:9,color:palette[1]},name:'Tidak tersedia',hovertemplate:'%{y} · %{x}<br>Tidak tersedia<extra></extra>'}],{margin:{l:155,r:70,t:15,b:45},yaxis:{autorange:'reversed'},xaxis:{dtick:1},showlegend:false});$('hs-heat-note').textContent=relative?'Skala per kategori = frekuensi / maksimum kategori pada rentang aktif × 100%. Warna sama tidak berarti jumlah kejadian sama. Kategori yang seluruhnya nol tetap bernilai 0%.':'Satu skala absolut digunakan untuk semua kategori. Sel kosong ditandai ×, berbeda dari nol tercatat.';}
    $('hs-heat-mode').onchange=()=>{s.heat=$('hs-heat-mode').value;heat();};heat();

    const compareRows=cats.map(name=>({name,base:a.cell(s.base,name),comparison:a.cell(s.compare,name),...H.change(a.cell(s.compare,name),a.cell(s.base,name))}));
    const baseYear=a.annual.find(r=>r.year===s.base),comparisonYear=a.annual.find(r=>r.year===s.compare),diff=H.change(comparisonYear.value,baseYear.value);
    $('hs-comparison-stats').innerHTML=mini(`Tahun dasar ${s.base}`,num(baseYear.value),'Kejadian terpilih')+mini(`Pembanding ${s.compare}`,num(comparisonYear.value),'Kejadian terpilih')+mini('Selisih total',signed(diff.delta),'Kejadian')+mini('Perubahan total',signed(diff.percent,'%'),'Terhadap tahun dasar');
    draw('hs-year-bars',[{type:'bar',name:String(s.base),x:cats,y:compareRows.map(r=>r.base),marker:{color:palette[2]}},{type:'bar',name:String(s.compare),x:cats,y:compareRows.map(r=>r.comparison),marker:{color:palette[0]}}],{barmode:'group',margin:{l:50,r:10,t:60,b:120},xaxis:{tickangle:-35},legend:{orientation:'h',x:0,xanchor:'left',y:1.02,yanchor:'bottom',font:{size:10}}});
    if(compareRows.every(r=>H.valid(r.delta)))draw('hs-waterfall',[{type:'waterfall',x:[String(s.base),...cats,String(s.compare)],y:[baseYear.value,...compareRows.map(r=>r.delta),0],measure:['absolute',...cats.map(()=>'relative'),'total'],increasing:{marker:{color:palette[0]}},decreasing:{marker:{color:palette[1]}},totals:{marker:{color:palette[2]}},connector:{line:{color:grid}},hovertemplate:'%{x}<br>%{y:,} kejadian<extra></extra>'}],{margin:{l:50,r:10,t:15,b:120},xaxis:{tickangle:-35}});else empty('hs-waterfall','Waterfall tidak dihitung karena terdapat kategori dengan nilai tidak tersedia.');
    $('hs-comparison-table').innerHTML=table('Kontribusi perubahan per kategori',compareRows,[['name','Kategori'],['base',String(s.base)],['comparison',String(s.compare)],['delta','Selisih (kejadian)'],['percent','Perubahan (%)']],'history_comparison');
    const periods=[[2010,2015],[2016,2020],[2021,2025]].map(([lo,hi])=>{const rows=completeSeries.filter(r=>r.year>=lo&&r.year<=hi);return {name:`${Math.max(lo,s.from)}–${Math.min(hi,s.to)}`,original:`${lo}–${hi}`,years:rows.length,...H.stats(rows.map(r=>r.value))};}).filter(r=>r.n);
    draw('hs-periods',[{type:'bar',x:periods.map(r=>r.name),y:periods.map(r=>r.mean),marker:{color:palette.slice(0,3)},customdata:periods.map(r=>[r.total,r.n]),hovertemplate:'%{x}<br>Mean: %{y:.2f} kejadian/tahun<br>Total: %{customdata[0]:,}<br>%{customdata[1]} tahun lengkap<extra></extra>'}],{yaxis:{title:'Kejadian per tahun',gridcolor:grid}});
    $('hs-period-stats').innerHTML=periods.map(r=>mini(r.name,num(r.mean),`${num(r.total)} kejadian · ${r.n} tahun lengkap · kelompok ${r.original}`)).join('');
    draw('hs-box',[{type:'box',name:'Frekuensi tahunan',y:completeSeries.map(r=>r.value),text:completeSeries.map(r=>String(r.year)),boxpoints:'all',jitter:.25,pointpos:0,quartilemethod:'linear',marker:{color:palette[0],size:7},line:{color:palette[2]},hovertemplate:'Tahun %{text}<br>%{y:,} kejadian<extra></extra>'}],{yaxis:{title:'Kejadian per tahun',gridcolor:grid}});
    if(a.total>0)draw('hs-hydro-donut',[{...pie([{name:'Hidrometeorologi',value:a.hydroTotal},{name:'Nonhidrometeorologi',value:a.nonhydroTotal}]),marker:{colors:[palette[0],palette[1]]}}],{margin:{l:10,r:10,t:15,b:65}});else empty('hs-hydro-donut','Proporsi tidak terdefinisi karena total kejadian nol atau tidak tersedia.');
    const shares=a.annual.map(r=>H.percent(r.hydro,r.value)),validShares=shares.filter(H.valid),floor=validShares.length?Math.max(0,Math.floor(Math.min(...validShares))-1):0;
    draw('hs-hydro-share',[line(ys,shares,'Hidrometeorologi (%)',palette[0])],{yaxis:{title:'Proporsi (%)',range:[floor,100],gridcolor:grid},hovermode:'x unified'});
    const exported=a.rows.map(r=>{const prev=ys.includes(r.year-1)?a.cell(r.year-1,r.disaster_type):null;return {year:r.year,disaster_type:r.disaster_type,group:H.groupOf(r.disaster_type),frequency:r.value,share_percent:H.percent(r.value,a.annual.find(y=>y.year===r.year).value),yoy_percent:H.change(r.value,prev).percent,change_events:H.change(r.value,prev).delta,filter_period:`${s.from}–${s.to}`,filter_group:s.group,filter_category:s.category,unit:'kejadian',share_denominator:'Total kategori terpilih pada tahun yang sama',yoy_scope:'Tahun sebelumnya dalam rentang filter aktif',source_key:r.source_key,source_file:'fact_events_national_type_2010_2025.csv',dataset_version:D.historical_version||'historis-2010-2025'};});
    $('hs-data-table').innerHTML=table('Data hasil penyaringan',exported,[['year','Tahun'],['disaster_type','Jenis bencana'],['group','Kelompok'],['frequency','Frekuensi'],['share_percent','Proporsi tahun (%)'],['yoy_percent','YoY jenis (%)'],['change_events','Selisih jenis'],['source_key','Sumber']],'history_filtered');
  }
  ['from','to','group','category','base','compare'].forEach(key=>{$('hs-'+key).onchange=()=>{s[key]=['from','to','base','compare'].includes(key)?+$('hs-'+key).value:$('hs-'+key).value;update();};});
  $('hs-reset').onclick=()=>{Object.assign(s,{from:allYears[0],to:allYears.at(-1),group:'Semua',category:'Semua',base:allYears.at(-2),compare:allYears.at(-1),series:null});$('hs-group').value=s.group;update();};
  update();
}
