'use strict';

/* Monthly Trends uses publication-level candidates, never annual totals divided into months. */
const monthlyState={year:2025,compare:2024,from:1,to:12,group:'all',category:'all',representation:'candidate',status:'Semua',mode:'year',composition:'absolute',sensitivity:232};

function researchMonthly(){
  const D=window.BL_DATA||{};
  const PUB=Array.isArray(D.monthly)?D.monthly:[];
  const RET=Array.isArray(D.monthly_2023)?D.monthly_2023:[];
  const REC=Array.isArray(D.monthly_reconciliation)?D.monthly_reconciliation:[];
  const CATREC=Array.isArray(D.monthly_category_reconciliation)?D.monthly_category_reconciliation:[];
  const CONF=Array.isArray(D.monthly_conflicts)?D.monthly_conflicts:[];
  const s=monthlyState;
  const MONTHS=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
  const FULL_MONTHS=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
  const HYDRO=[
    {key:'banjir',name:'Banjir'},{key:'cuaca_ekstrem',name:'Cuaca ekstrem'},
    {key:'tanah_longsor',name:'Tanah longsor'},{key:'karhutla',name:'Karhutla'},
    {key:'kekeringan',name:'Kekeringan'},{key:'gelombang_pasang_abrasi',name:'Gelombang pasang/abrasi'}
  ];
  const GEO=[{key:'gempa_bumi',name:'Gempa bumi'},{key:'erupsi',name:'Erupsi'},{key:'tsunami',name:'Tsunami'}];
  const CATS=[...HYDRO,...GEO];
  const CAT_BY_KEY=Object.fromEntries(CATS.map(c=>[c.key,c]));
  const STATUS_LABELS={
    'PREVIOUS_CANDIDATE_NOT_REAUDITED':'Kandidat sebelumnya',
    'CANDIDATE_INTERNAL_RECONCILIATION':'Rekonsiliasi internal',
    'CANDIDATE_PERIOD_CONFLICT':'Konflik periode',
    'COMPARISON_ONLY':'Pembanding retrospektif'
  };
  const GROUP_LABELS={all:'Semua bencana',hydro:'Hidrometeorologi',nonhydro:'Nonhidrometeorologi'};
  const REP_LABELS={candidate:'Kandidat hasil audit',summary:'Ringkasan asli'};
  const MODE_LABELS={month:'Antarbulan',year:'Antartahun',equal:'Periode setara'};
  const MONTHLY_SOURCE='Sumber: monthly_candidates_v2.csv · kandidat publikasi, bukan rekap tahunan definitif.';
  const RETRO_SOURCE='Sumber: comparison_2023_categories.csv · angka retrospektif dalam buletin 2024.';
  const num=v=>{const n=typeof v==='number'?v:Number(v);return Number.isFinite(n)?n:null};
  const totalOf=(rows,key)=>rows.length&&rows.every(r=>num(r[key])!=null)?rows.reduce((a,r)=>a+num(r[key]),0):null;
  const monthList=(from=s.from,to=s.to)=>Array.from({length:to-from+1},(_,i)=>from+i);
  const monthLabel=m=>MONTHS[m-1];
  const fullMonth=m=>FULL_MONTHS[m-1];
  const signed=(n,suffix='')=>n==null?'—':`${n>0?'+':''}${fmt(n)}${suffix}`;
  const share=(a,b)=>a==null||b==null||b===0?null:a/b*100;
  const statusLabel=v=>STATUS_LABELS[v]||v||'—';
  const categoryName=v=>v==='all'?'Semua jenis':(CAT_BY_KEY[v]?.name||v);
  const groupName=v=>GROUP_LABELS[v]||v;
  const repName=v=>REP_LABELS[v]||v;
  const modeName=v=>MODE_LABELS[v]||v;
  const catOptions=()=>{
    const list=s.group==='hydro'?HYDRO:s.group==='nonhydro'?GEO:CATS;
    return '<option value="all">Semua jenis</option>'+list.map(c=>`<option value="${c.key}" ${s.category===c.key?'selected':''}>${esc(c.name)}</option>`).join('');
  };
  const choice=(id,label,options,value)=>`<label>${label}<select id="${id}">${options.map(([v,t])=>`<option value="${esc(v)}" ${String(v)===String(value)?'selected':''}>${esc(t)}</option>`).join('')}</select></label>`;
  const section=(id,n,title,desc)=>`<div id="${id}" class="section-heading"><div><div class="eyebrow">${n}</div><h2>${title}</h2><p>${desc}</p></div></div>`;
  const panel=(tag,title,desc,id,source=MONTHLY_SOURCE,tall=false)=>`<article class="card chart-card"><span class="badge teal">${tag}</span><h3>${title}</h3><p>${desc}</p><div id="${id}" class="chart ${tall?'tall':''}" role="img" aria-label="${esc(title)}"></div><div class="chart-source">${source}</div></article>`;
  const mini=(tag,value,desc)=>`<div class="mini-stat"><span class="tag">${tag}</span><strong>${value}</strong><small>${desc}</small></div>`;

  function rowsFor(year,respectRange=true){
    const base=year===2023?RET:PUB.filter(r=>r.year===year);
    return base.filter(r=>(!respectRange||(r.month>=s.from&&r.month<=s.to))&&(year===2023||s.status==='Semua'||r.selection_status===s.status));
  }
  function rowAt(year,month,respectRange=true){return rowsFor(year,respectRange).find(r=>r.month===month)}
  function pick(row,group=s.group,category=s.category,representation=s.representation){
    if(!row)return null;
    if(category!=='all'){
      if(representation==='summary')return null;
      const c=CAT_BY_KEY[category];return c?num(row[c.key]):null;
    }
    if(group==='hydro')return representation==='summary'?null:num(row.hydro_candidate);
    if(group==='nonhydro')return representation==='summary'?null:num(row.nonhydro_candidate);
    return num(row[representation==='summary'?'total_summary':'total_candidate']);
  }
  const valueAt=(year,month,respectRange=true)=>pick(rowAt(year,month,respectRange));
  const seriesFor=(year,monthsList=monthList(),respectRange=true)=>monthsList.map(m=>valueAt(year,m,respectRange));

  // Static publication scope; all figures come from the same two audit tables.
  const scopeRows=[
    {periode:'2023',cakupan:'Januari–Desember',asal:'Angka retrospektif dalam buletin 2024',fungsi:'Pembanding',status:'Pembanding retrospektif'},
    {periode:'2024',cakupan:'Januari–Desember',asal:'12 buletin asli',fungsi:'Analisis eksploratif historis',status:'24 observasi historis'},
    {periode:'2025',cakupan:'Januari–Desember',asal:'12 buletin asli',fungsi:'Analisis eksploratif historis',status:'24 observasi historis'},
    {periode:'2026',cakupan:'Januari–Oktober',asal:'10 buletin asli',fungsi:'Informasi tahun berjalan',status:'Tahun berjalan'}
  ];

  $('main').innerHTML=`<div class="monthly-page">
    <section class="overview-hero"><div>
      <div class="badges"><span class="badge teal">BencanaLens / Monthly Trends</span><span class="badge amber">Eksploratif · agregat nasional</span></div>
      <h1>Membaca ritme bulanan.<br><span class="gradient-title">Menjaga jejak auditnya.</span></h1>
      <p>Eksplorasi temporal publikasi InfoBencana BNPB pada resolusi bulan. Frekuensi, komposisi, konflik versi, dan rekonsiliasi dibaca bersama status sumbernya.</p>
    </div><div class="hero-total"><span class="glyph">▤</span><small>INVENTARIS PUBLIKASI</small><strong>34 edisi</strong><small>Januari 2024–Oktober 2026</small></div></section>
    <div class="monthly-scope"><span><b>Sumber</b> Buletin InfoBencana BNPB</span><span><b>Cakupan</b> Nasional</span><span><b>Resolusi</b> Bulan × kategori</span><span><b>Status</b> Kandidat publikasi</span><span><b>Forecasting</b> Tidak digunakan</span></div>
    <div class="monthly-nav" aria-label="Navigasi bagian Monthly Trends"><button type="button" data-scroll="mt-scope">Cakupan</button><button type="button" data-scroll="mt-filters">Filter</button><button type="button" data-scroll="mt-kpi">KPI</button><button type="button" data-scroll="mt-frequency">Tren</button><button type="button" data-scroll="mt-composition">Komposisi</button><button type="button" data-scroll="mt-audit">Rekonsiliasi</button><button type="button" data-scroll="mt-data">Data explorer</button></div>

    ${section('mt-scope','01 / MONTHLY DATA SCOPE','Publikasi bulanan, konteks yang berbeda','Angka retrospektif 2023 bukan 12 berkas buletin asli tahun 2023; seluruh statistik bulanan dikecualikan dari pelatihan model tahunan.')}
    <div class="stat-strip">${mini('Buletin asli',fmt(PUB.length),'Jan 2024–Okt 2026')}${mini('Observasi historis',fmt(PUB.filter(r=>r.year<=2025).length),'Dua siklus: 2024–2025')}${mini('Tahun berjalan',fmt(PUB.filter(r=>r.year===2026).length),'Januari–Oktober 2026')}${mini('Pembanding retrospektif',fmt(RET.length),'Dikutip dalam buletin 2024')}</div>
    ${table('Cakupan dan kedudukan sumber',scopeRows,[['periode','Periode'],['cakupan','Cakupan'],['asal','Asal informasi'],['fungsi','Fungsi'],['status','Kedudukan']],'mt-scope-table')}
    <div class="interpretation"><strong>Statistik bulanan bukan pemecahan rekap tahunan.</strong> Publikasi bulanan diekstraksi, ditranskripsi, dan diaudit tersendiri. Kesamaan angka tidak boleh dipaksakan, dan observasi yang tidak tersedia tidak diisi dengan nol.</div>

    ${section('mt-filters','02 / MONTHLY FILTERS','Filter analisis bulanan','Filter provinsi tidak disediakan karena dataset bulanan berupa agregat nasional. Filter jenis mengikuti kelompok yang dipilih.')}
    <article class="card monthly-filter-card"><div class="panelhead"><div><span class="badge teal">RUANG EKSPLORASI</span><h2>Pilih konteks publikasi</h2></div><button id="mt-reset" type="button">↺ Reset filter</button></div>
      <div class="monthly-filters">
        ${choice('mt-year','Tahun publikasi',[[2024,'2024'],[2025,'2025'],[2026,'2026']],s.year)}
        ${choice('mt-compare','Tahun pembanding',[[2023,'2023'],[2024,'2024'],[2025,'2025'],[2026,'2026']],s.compare)}
        ${choice('mt-from','Bulan awal',Array.from({length:12},(_,i)=>[i+1,FULL_MONTHS[i]]),s.from)}
        ${choice('mt-to','Bulan akhir',Array.from({length:12},(_,i)=>[i+1,FULL_MONTHS[i]]),s.to)}
        ${choice('mt-group','Kelompok bencana',[['all','Semua'],['hydro','Hidrometeorologi'],['nonhydro','Nonhidrometeorologi']],s.group)}
        <label>Jenis bencana<select id="mt-category">${catOptions()}</select></label>
        ${choice('mt-representation','Representasi angka',[['candidate','Kandidat hasil audit'],['summary','Ringkasan asli']],s.representation)}
        ${choice('mt-audit-status','Status audit',[['Semua','Semua status'],...Object.entries(STATUS_LABELS).filter(([k])=>k!=='COMPARISON_ONLY')],s.status)}
        ${choice('mt-mode','Mode perbandingan',[['month','Antarbulan'],['year','Antartahun'],['equal','Periode setara']],s.mode)}
      </div>
      <p id="mt-filter-summary" class="monthly-filter-summary" aria-live="polite"></p>
      <small>Status audit berlaku pada publikasi 2024–2026. Pembanding retrospektif 2023 selalu ditandai sebagai pembanding dan tidak diimputasi. Ringkasan asli tidak menyediakan rincian kategori.</small>
    </article>
    <div id="mt-results"></div>
  </div>`;

  function bindFilters(){
    const updateKey=(id,key,numeric=false)=>{const el=$(id);if(!el)return;el.onchange=()=>{s[key]=numeric?+el.value:el.value;if(key==='group'){const allowed=s.group==='hydro'?HYDRO:s.group==='nonhydro'?GEO:CATS;if(s.category!=='all'&&!allowed.some(c=>c.key===s.category))s.category='all';}if(key==='representation'&&s.representation==='summary')s.category='all';if(s.from>s.to){[s.from,s.to]=[s.to,s.from];$('mt-from').value=s.from;$('mt-to').value=s.to;}update();};};
    updateKey('mt-year','year',true);updateKey('mt-compare','compare',true);updateKey('mt-from','from',true);updateKey('mt-to','to',true);updateKey('mt-group','group');updateKey('mt-representation','representation');updateKey('mt-audit-status','status');updateKey('mt-mode','mode');
    $('mt-category').onchange=()=>{s.category=$('mt-category').value;update();};
    $('mt-reset').onclick=()=>{Object.assign(s,{year:2025,compare:2024,from:1,to:12,group:'all',category:'all',representation:'candidate',status:'Semua',mode:'year',composition:'absolute',sensitivity:232});researchMonthly();};
    document.querySelectorAll('[data-scroll]').forEach(b=>b.onclick=()=>$(b.dataset.scroll)?.scrollIntoView({behavior:'smooth',block:'start'}));
  }
  bindFilters();

  function update(){
    const results=$('mt-results');
    if(!results)return;
    results.querySelectorAll('.chart').forEach(el=>{if(el.data)Plotly.purge(el)});
    const monthsList=monthList(), labels=monthsList.map(monthLabel), monthCount=labels.length;
    if(s.representation==='summary')s.category='all';
    const categoryControl=$('mt-category');
    if(categoryControl){categoryControl.innerHTML=catOptions();categoryControl.value=s.category;categoryControl.disabled=s.representation==='summary';}
    const primaryRows=rowsFor(s.year).slice().sort((a,b)=>a.month-b.month);
    const selected=monthsList.map(m=>({month:m,row:rowAt(s.year,m),value:valueAt(s.year,m)}));
    const present=selected.filter(r=>r.value!=null);
    const total=present.length?present.reduce((a,r)=>a+r.value,0):null;
    const mean=total!=null?total/present.length:null;
    const hydroValues=s.representation==='summary'?[]:primaryRows.map(r=>num(r.hydro_candidate)).filter(v=>v!=null);
    const hydroTotal=hydroValues.length?hydroValues.reduce((a,v)=>a+v,0):null;
    const totalAll=primaryRows.length?primaryRows.reduce((a,r)=>a+(num(r.total_candidate)||0),0):null;
    const hydroShare=hydroValues.length&&totalAll?share(hydroTotal,totalAll):null;
    const top=[...present].sort((a,b)=>b.value-a.value)[0]||null;
    const low=[...present].sort((a,b)=>a.value-b.value)[0]||null;
    const complete=present.length===monthCount;
    const period=s.year===2026?`Januari–Oktober ${s.year}`:`Historis Januari–Desember ${s.year}`;
    const coverageNote=complete?'Seluruh bulan pada rentang aktif memiliki angka.':`${monthCount-present.length} bulan pada rentang aktif tidak memiliki angka terpilih.`;
    const filterContext=`${s.year} · ${fullMonth(s.from)}–${fullMonth(s.to)} · ${groupName(s.group)} · ${categoryName(s.category)} · ${repName(s.representation)} · ${statusLabel(s.status)}`;
    const summary=`${filterContext} · ${primaryRows.length} observasi publikasi · ${present.length}/${monthCount} bulan berangka · ${statusLabel(s.status)}`;
    const filterSummary=$('mt-filter-summary');if(filterSummary)filterSummary.textContent=summary;

    // Year-over-year changes; zero or missing bases never become 100% declines.
    const yoy=monthsList.map((m,i)=>{
      const current=valueAt(s.year,m),base=valueAt(s.compare,m);
      if(current==null||base==null)return {month:m,name:labels[i],current,base,value:null,delta:null,reason:'Tidak tersedia'};
      if(base===0)return {month:m,name:labels[i],current,base,value:null,delta:current-base,reason:'Pembanding nol; persentase tidak terdefinisi'};
      return {month:m,name:labels[i],current,base,value:(current-base)/base*100,delta:current-base,reason:''};
    });
    const yoyValid=yoy.filter(r=>r.value!=null);
    const yoyUp=yoyValid.filter(r=>r.value>0).length,yoyDown=yoyValid.filter(r=>r.value<0).length;
    const yoyPeak=[...yoyValid].sort((a,b)=>b.value-a.value)[0]||null;
    const yoyLow=[...yoyValid].sort((a,b)=>a.value-b.value)[0]||null;

    // Equal-period comparison uses only months available in all three publication years.
    const equalMonths=monthsList.filter(m=>[2024,2025,2026].every(y=>num(rowAt(y,m)?.total_candidate)!=null));
    const equalSum=(year,group)=>{
      const rows=equalMonths.map(m=>rowAt(year,m));
      const vals=rows.map(r=>pick(r,group,'all',s.representation));
      return vals.length&&vals.every(v=>v!=null)?vals.reduce((a,v)=>a+v,0):null;
    };
    const eqAll=[2024,2025,2026].map(y=>({year:y,value:equalSum(y,'all'),hydro:equalSum(y,'hydro')}));
    const eq2026=eqAll.find(r=>r.year===2026),eq2025=eqAll.find(r=>r.year===2025),eq2024=eqAll.find(r=>r.year===2024);
    const eqChange=eq2026?.value!=null&&eq2025?.value?((eq2026.value-eq2025.value)/eq2025.value*100):null;
    const equalLabel=equalMonths.length?`${monthLabel(equalMonths[0])}–${monthLabel(equalMonths.at(-1))}`:'Tidak ada';

    // Composition is shown only when all six hydro categories are present.
    const compRows=s.representation==='summary'?[]:primaryRows.filter(r=>HYDRO.every(c=>num(r[c.key])!=null));
    const peakCategory=key=>{
      let best=null;for(const r of compRows){const v=num(r[key]);if(v!=null&&(!best||v>best.value))best={month:r.month,value:v};}
      return best;
    };
    const peakFlood=peakCategory('banjir'),peakFire=peakCategory('karhutla'),peakWeather=peakCategory('cuaca_ekstrem');
    const dominantRows=compRows.map(r=>{
      const topCat=HYDRO.map(c=>({name:c.name,value:num(r[c.key])})).sort((a,b)=>b.value-a.value)[0];
      const hydro=num(r.hydro_candidate);
      return {bulan:fullMonth(r.month),kategori:topCat?.name||'—',kandidat:topCat?.value,porsi:share(topCat?.value,hydro)};
    });

    // Individual category explorer default.
    const defaultCategory=s.group==='nonhydro'?'gempa_bumi':'banjir';
    const expCategory=s.category!=='all'?s.category:defaultCategory;
    const expName=CAT_BY_KEY[expCategory]?.name||expCategory;
    const expValues=monthsList.map(m=>({month:m,value:s.representation==='summary'?null:num(rowAt(s.year,m)?.[expCategory]),compare:s.representation==='summary'?null:num(rowAt(s.compare,m)?.[expCategory])}));
    const expPresent=expValues.filter(r=>r.value!=null);
    const expTotal=expPresent.length?expPresent.reduce((a,r)=>a+r.value,0):null;
    const expMean=expTotal!=null?expTotal/expPresent.length:null;
    const expTop=[...expPresent].sort((a,b)=>b.value-a.value)[0]||null;
    const expLow=[...expPresent].sort((a,b)=>a.value-b.value)[0]||null;

    // Calendar pattern: two cycles only, so this is exploration, not seasonality detection.
    const patternMonths=Array.from({length:12},(_,i)=>i+1);
    const pattern=patternMonths.map(m=>{
      const v24=valueAt(2024,m,false),v25=valueAt(2025,m,false);
      const avg=v24!=null&&v25!=null?(v24+v25)/2:null;
      return {month:m,name:MONTHS[m-1],v24,v25,avg,min:avg==null?null:Math.min(v24,v25),max:avg==null?null:Math.max(v24,v25)};
    });
    const patternValid=pattern.filter(r=>r.avg!=null);
    const patternTop=[...patternValid].sort((a,b)=>b.avg-a.avg)[0]||null;
    const patternLow=[...patternValid].sort((a,b)=>a.avg-b.avg)[0]||null;

    const retroTotal=RET.reduce((a,r)=>a+(num(r.total_candidate)||0),0);
    const retroPeak=[...RET].sort((a,b)=>(b.total_candidate||0)-(a.total_candidate||0))[0]||null;
    const retroComplete=RET.filter(r=>HYDRO.every(c=>num(r[c.key])!=null)).length;
    const retroIncomplete=RET.filter(r=>!HYDRO.every(c=>num(r[c.key])!=null)).map(r=>fullMonth(r.month));
    const hydroLower=RET.reduce((a,r)=>a+(num(r.hydro_lower)||0),0);
    const hydroUpper=RET.reduce((a,r)=>a+(num(r.hydro_upper)||0),0);
    const hydro2023=RET.reduce((a,r)=>a+(num(r.hydro_candidate)||0),0);
    const reconGap2024=REC.find(r=>r.year===2024),reconGap2025=REC.find(r=>r.year===2025);
    const auditCounts=['PREVIOUS_CANDIDATE_NOT_REAUDITED','CANDIDATE_INTERNAL_RECONCILIATION','CANDIDATE_PERIOD_CONFLICT'].map(k=>({status:k,label:statusLabel(k),value:PUB.filter(r=>r.selection_status===k).length}));

    const style=getComputedStyle(document.body);
    const palette=['--cyan','--amber','--blue','--yellow'].map(v=>style.getPropertyValue(v).trim()).concat(['#a78bfa','#43b692','#e67191','#8ca4ba','#8897db']);
    const ink=style.getPropertyValue('--ink'),grid=style.getPropertyValue('--line');
    const showYears=()=>{
      if(s.mode==='month')return [...new Set([s.year,s.compare])].sort((a,b)=>a-b);
      return [...new Set([2024,2025,2026,...(s.compare===2023?[2023]:[])])].sort((a,b)=>a-b);
    };
    const trendYears=showYears();
    const trendTraces=trendYears.map((year,i)=>{
      const vals=seriesFor(year,monthsList).map((v,j)=>s.mode==='equal'&&!equalMonths.includes(monthsList[j])?null:v);
      const symbols=monthsList.map(m=>year===2026&&m===7?'diamond':'circle');
      return {...line(labels,vals,String(year),palette[i%palette.length],year===s.compare&&s.mode==='month'?'dash':'solid'),connectgaps:false,marker:{size:8,symbol:symbols}};
    });
    const conflictValue=s.representation==='candidate'?valueAt(2026,7):null;
    const trendAnnotations=conflictValue!=null&&monthsList.includes(7)?[{x:'Jul',y:conflictValue,text:'Konflik Juli 2026',showarrow:true,arrowcolor:palette[1],ax:0,ay:-35,font:{size:10},bgcolor:style.getPropertyValue('--panel')}]:[];

    results.innerHTML=`
      ${section('mt-kpi','03 / MONTHLY KPI','Indikator statistik publikasi','Dihitung dari filter aktif; bulan kosong tidak dihitung sebagai nol.')}
      <div class="kpis monthly-kpis">
        ${kpi(`TAHUN ${s.year}`,total!=null?fmt(total):'—','Total kandidat kejadian',`${present.length}/${monthCount} bulan berangka · ${groupName(s.group)}`,'var(--cyan)')}
        ${kpi('HIDROMETEOROLOGI',hydroTotal!=null?fmt(hydroTotal):'—','Kandidat enam kategori',hydroShare!=null?`${fmt(hydroShare)}% dari total semua bencana`:'Proporsi tidak dapat dihitung')}
        ${kpi('RATA-RATA BULANAN',mean!=null?fmt(mean):'—','Kandidat per bulan tersedia','Bulan kosong tidak diimputasi','var(--blue)')}
        ${kpi('PUNCAK TERAMATI',top?fullMonth(top.month):'—',top?`${fmt(top.value)} kandidat`:'Tidak tersedia',complete?'Tertinggi pada periode lengkap':'Tertinggi di antara bulan teramati','var(--amber)')}
      </div>
      <div class="stat-strip">${mini('Proporsi hidro',hydroShare!=null?fmt(hydroShare)+'%':'—',`${hydroValues.length}/${monthCount} bulan memiliki agregat hidro`)}${mini('Cakupan publikasi',`${present.length}/${monthCount}`,'Bulan berangka pada rentang aktif')}${mini('Bulan terendah',low?fullMonth(low.month):'—',low?`${fmt(low.value)} kandidat`:'Tidak tersedia')}${mini('Status periode',s.year===2026?'Tahun berjalan':'Historis',period)}</div>
      <div class="interpretation">${coverageNote} <strong>${s.year===2026?'November–Desember 2026 belum tersedia dalam inventaris buletin.':'Dua siklus historis belum cukup untuk klaim musiman.'}</strong> ${s.category==='all'?'KPI mengikuti kelompok dan representasi yang dipilih.':'KPI mengikuti jenis bencana yang dipilih.'} Nilai nol yang tercatat tetap ditampilkan sebagai nol.</div>

      ${section('mt-frequency','04 / MONTHLY FREQUENCY TREND','Perbandingan frekuensi publikasi bulanan',`${groupName(s.group)} · ${s.year}${s.mode==='month'?` dan ${s.compare}`:' · 2024–2026'}. Garis putus-putus menandai pembanding pada mode antarbulan.`)}
      ${panel('MULTI-SERIES','Dinamika kandidat bulanan',`${groupName(s.group)} · ${categoryName(s.category)} · ${repName(s.representation)}. Penanda berlian menunjukkan konflik periode Juli 2026.`,'mt-trend',MONTHLY_SOURCE,true)}
      <div class="interpretation">${top?`Pada ${s.year}, nilai tertinggi teramati adalah <strong>${fullMonth(top.month)} (${fmt(top.value)})</strong> dan terendah <strong>${fullMonth(low.month)} (${fmt(low.value)})</strong>. `:''}${yoyValid.length?`${yoyUp} bulan naik dan ${yoyDown} bulan turun dibanding ${s.compare} pada bulan yang sama.`:''} Variasi ini adalah deskripsi kandidat publikasi; belum membuktikan pola musiman atau hubungan kausal.</div>

      ${section('mt-sec-yoy','05 / YEAR-OVER-YEAR MONTHLY','Bulan yang sama, tahun berbeda','Perubahan dihitung hanya jika kedua nilai tersedia. Pembanding nol menghasilkan nilai tidak terdefinisi; bulan yang belum tersedia bukan penurunan 100%.')}
      ${panel('DIVERGING BAR',`Perubahan kandidat ${s.compare} → ${s.year}`,'Persentase perubahan terhadap bulan yang sama pada tahun pembanding.','mt-yoy',MONTHLY_SOURCE)}
      ${table('Perubahan bulanan',yoy.map(r=>({bulan:r.name,pembanding:r.base,terpilih:r.current,selisih:r.delta,persen:r.value,catatan:r.reason||'Dapat dibandingkan'})),[['bulan','Bulan'],['pembanding',String(s.compare)],['terpilih',String(s.year)],['selisih','Selisih'],['persen','Perubahan (%)'],['catatan','Catatan']],'mt-yoy-table')}
      <div class="interpretation">${yoyValid.length?`Perubahan terbesar adalah <strong>${yoyPeak?`${yoyPeak.name} ${signed(yoyPeak.value,'%')}`:'—'}</strong>; penurunan terbesar <strong>${yoyLow?`${yoyLow.name} ${signed(yoyLow.value,'%')}`:'—'}</strong>. `:''}${yoy.some(r=>r.reason.includes('nol'))?'Terdapat pembanding bernilai nol sehingga persentase tidak ditampilkan. ':''}${yoy.some(r=>r.current==null||r.base==null)?'Bulan tanpa salah satu nilai ditandai tidak tersedia, bukan nol.':''}</div>

      ${section('mt-sec-equal','06 / EQUAL-PERIOD COMPARISON','Perbandingan periode setara',`Hanya bulan yang tersedia pada 2024, 2025, dan 2026: ${equalLabel}. Kesetaraan rentang tidak menjamin kesetaraan definisi maupun versi pencatatan.`)}
      ${panel('GROUPED BAR',`Akumulasi ${equalLabel}`,equalMonths.length?`${equalMonths.length} bulan publikasi yang sama pada setiap tahun.`:'Tidak ada rentang bulan yang lengkap pada ketiga tahun.','mt-equal',MONTHLY_SOURCE,true)}
      ${table('Akumulasi periode setara',eqAll.map(r=>({tahun:r.year,semua:r.value,hidro:r.hydro,perubahan:r.year===2026?eqChange:null})),[['tahun','Tahun'],['semua','Semua bencana'],['hidro','Hidrometeorologi'],['perubahan','Perubahan vs 2025 (%)']],'mt-equal-table')}
      <div class="interpretation">${eqChange!=null?`Akumulasi ${equalLabel} 2026 <strong>${signed(eqChange,'%')}</strong> dibandingkan periode yang sama pada 2025 (${fmt(eq2026?.value)} vs ${fmt(eq2025?.value)} kandidat). `:''}<strong>Juli 2026 masih mengandung konflik publikasi (165 vs 232).</strong> Angka ini adalah perbandingan eksploratif statistik publikasi, bukan kesimpulan definitif perubahan frekuensi nasional.</div>

      ${section('mt-composition','07 / MONTHLY DISASTER COMPOSITION','Komposisi jenis bencana per bulan','Enam kategori hidrometeorologi; hanya bulan dengan rincian lengkap yang masuk komposisi. Sebagian nilai nol merupakan inferensi konsistensi total publikasi, bukan konfirmasi independen.')}
      <article class="card chart-card"><div class="panelhead"><div><span class="badge teal">STACKED BAR</span><h3>Komposisi hidrometeorologi ${s.year}</h3><p>${compRows.length} bulan dengan rincian enam kategori lengkap.</p></div><div class="overview-toolbar">${choice('mt-composition','Tampilan',[['absolute','Jumlah absolut'],['percent','Proporsi 100%']],s.composition)}</div></div><div id="mt-stack" class="chart tall" role="img" aria-label="Komposisi hidrometeorologi bulanan"></div><div class="chart-source">${MONTHLY_SOURCE} · kategori kosong tidak diimputasi.</div></article>
      <div class="monthly-split">${panel('HEATMAP KATEGORI','Kategori × bulan',`Nilai kategori pada ${s.year}; sel kosong berarti tidak tersedia.`,'mt-cat-heat',MONTHLY_SOURCE,true)}<article class="card"><span class="badge amber">TEMUAN KOMPOSISI</span><h3>Perubahan kontribusi kategori</h3><ul class="monthly-finding"><li>${peakFlood?`Banjir tertinggi pada <b>${fullMonth(peakFlood.month)} ${s.year}</b> dengan <em>${fmt(peakFlood.value)}</em> kandidat.`:'Tidak ada nilai banjir.'}</li><li>${peakFire?`Karhutla tertinggi pada <b>${fullMonth(peakFire.month)} ${s.year}</b> dengan <em>${fmt(peakFire.value)}</em> kandidat.`:'Tidak ada nilai karhutla.'}</li><li>${peakWeather?`Cuaca ekstrem tertinggi pada <b>${fullMonth(peakWeather.month)} ${s.year}</b> dengan <em>${fmt(peakWeather.value)}</em> kandidat.`:'Tidak ada nilai cuaca ekstrem.'}</li></ul><div class="chart-source">Puncak dihitung dari bulan dengan rincian lengkap. Kategori dominan tidak menunjukkan sebab meteorologis.</div></article></div>
      <details><summary>Lihat kategori dominan setiap bulan</summary>${table('Kategori dominan bulanan',dominantRows,[['bulan','Bulan'],['kategori','Kategori dominan'],['kandidat','Kandidat'],['porsi','Porsi hidro (%)']],'mt-dominant-table')}</details>

      ${section('mt-explorer','08 / DISASTER TYPE EXPLORER','Eksplorasi kategori bulanan','Pilih jenis bencana untuk melihat seri individual, perbandingan tahun, dan status kelengkapan sumber.')}
      <article class="card"><div class="overview-toolbar"><label>Jenis bencana<select id="mt-explorer-type">${['all',...(s.group==='hydro'?HYDRO:s.group==='nonhydro'?GEO:CATS).map(c=>c.key)].map(k=>`<option value="${k}" ${k===expCategory?'selected':''}>${k==='all'?'Semua jenis':esc(CAT_BY_KEY[k].name)}</option>`).join('')}</select></label></div><div class="kpis">${kpi('TOTAL KATEGORI',expTotal!=null?fmt(expTotal):'—',expName,`${expPresent.length}/${monthCount} bulan berangka`,'var(--cyan)')}${kpi('RATA-RATA',expMean!=null?fmt(expMean):'—','Kandidat per bulan','Bulan kosong tidak dihitung')}${kpi('TERTINGGI',expTop?fullMonth(expTop.month):'—',expTop?`${fmt(expTop.value)} kandidat`:'Tidak tersedia','var(--amber)')}${kpi('TERENDAH',expLow?fullMonth(expLow.month):'—',expLow?`${fmt(expLow.value)} kandidat`:'Tidak tersedia','var(--blue)')}</div><div id="mt-type" class="chart" role="img" aria-label="Eksplorasi kategori bulanan"></div><div class="chart-source">${MONTHLY_SOURCE} · pembanding ${s.compare}; kategori 2023 yang tidak tersedia tidak diimputasi.</div></article>

      ${section('mt-heatmap','09 / MONTHLY HEATMAP','Tahun × bulan dan kategori × bulan','Heatmap tahun–bulan menunjukkan variasi temporal keseluruhan; heatmap kategori–bulan memperlihatkan distribusi setiap jenis.')}
      <div class="grid">${panel('TAHUN × BULAN','Frekuensi publikasi bulanan',`${groupName(s.group)} · ${categoryName(s.category)} · ${repName(s.representation)}. Sel kosong berarti tidak tersedia.`,'mt-heat',MONTHLY_SOURCE,true)}${panel('KATEGORI × BULAN','Distribusi jenis bencana',`Enam kategori hidrometeorologi pada ${s.year}.`,'mt-cat-heat-main',MONTHLY_SOURCE,true)}</div>

      ${section('mt-sec-pattern','10 / MONTHLY PATTERN EXPLORATION','Indikasi pola bulan kalender','Dua siklus historis (2024–2025) hanya cukup untuk eksplorasi. Rata-rata, minimum, dan maksimum ditampilkan tanpa klaim musiman jangka panjang.')}
      ${panel('AVERAGE BAR',`Rata-rata kandidat bulanan 2024–2025`,`${categoryName(s.category)} · ${groupName(s.group)}. Error bar menunjukkan rentang dua observasi, bukan interval kepercayaan.`,'mt-pattern',MONTHLY_SOURCE,true)}
      <details><summary>Lihat nilai minimum dan maksimum antartahun</summary>${table('Pola bulan kalender',pattern.map(r=>({bulan:r.name,tahun2024:r.v24,tahun2025:r.v25,rata_rata:r.avg,minimum:r.min,maksimum:r.max})),[['bulan','Bulan'],['tahun2024','2024'],['tahun2025','2025'],['rata_rata','Rata-rata'],['minimum','Minimum'],['maksimum','Maksimum']],'mt-pattern-table')}</details>
      <div class="interpretation">${patternTop?`Rata-rata tertinggi terdapat pada <strong>${fullMonth(patternTop.month)} (${fmt(patternTop.avg)})</strong>; terendah pada <strong>${fullMonth(patternLow.month)} (${fmt(patternLow.avg)})</strong>. `:''}Pola ini hanya menggambarkan dua observasi. Penyebab meteorologis seperti curah hujan atau musim kemarau tidak dapat dipastikan tanpa variabel pendukung.</div>

      ${section('mt-sec-retro','11 / RETROSPECTIVE ANALYSIS 2023','Pembanding retrospektif 2023','Angka ini diterbitkan dalam buletin tahun 2024, bukan deret 12 berkas buletin asli 2023. Kedudukannya berbeda dari observasi historis 2024–2025.')}
      <div class="stat-strip">${mini('Total pembanding',fmt(retroTotal),'comparison_2023_categories.csv')}${mini('Bulan tertinggi',retroPeak?fullMonth(retroPeak.month):'—',retroPeak?`${fmt(retroPeak.total_candidate)} kejadian`:'Tidak tersedia')}${mini('TotalSemua',`12/12`,'Semua bencana per bulan')}${mini('HydroLengkap',`8/12`,'Enam kategori hidrometeorologi per bulan')}${mini('Batas hidro',`${fmt(hydroLower)}–${fmt(hydroUpper)}`,'Batas aritmetika, bukan interval prediksi')}</div>
      ${panel('RETROSPECTIVE BAR','Frekuensi pembanding 2023','Batang menampilkan total semua bencana; rincian kategori belum lengkap pada beberapa bulan.','mt-retro',RETRO_SOURCE,true)}
      ${table('Observasi retrospektif 2023',RET.map(r=>({bulan:fullMonth(r.month),total:r.total_candidate,hidro:r.hydro_candidate,batas_bawah:r.hydro_lower,batas_atas:r.hydro_upper,status:r.selection_status})),[['bulan','Bulan'],['total','Total'],['hidro','Hidro'],['batas_bawah','Batas bawah'],['batas_atas','Batas atas'],['status','Status']],'mt-retro-table')}
      <div class="interpretation">Empat bulan belum memiliki rincian enam kategori lengkap: <strong>${retroIncomplete.join(', ')||'—'}</strong>. Total hidrometeorologi berdasarkan batas aritmetika berada pada <strong>${fmt(hydroLower)}–${fmt(hydroUpper)}</strong>; nilai titik yang diketahui saja (${fmt(hydro2023)}) bukan total lengkap. Batas ini bukan interval kepercayaan statistik.</div>

      ${section('mt-audit','12 / ANNUAL–MONTHLY RECONCILIATION','Rekonsiliasi statistik bulanan dan tahunan','Referensi di bawah tidak mengikuti filter eksplorasi di atas. Seluruh periode yang diperiksa masih berstatus NOT_RECONCILED.')}
      <div class="grid">${panel('GROUPED BAR','Rekap tahunan vs kandidat bulanan','Perbedaan representasi statistik, bukan jumlah kejadian hilang.', 'mt-reconcile',MONTHLY_SOURCE,true)}${panel('GAP CHART','Selisih terhadap rekap tahunan','Persentase dihitung terhadap rekap tahunan; bukan tingkat kesalahan BNPB.','mt-recon-gap',MONTHLY_SOURCE,true)}</div>
      ${table('Rekonsiliasi frekuensi bulanan–tahunan',REC.map(r=>({tahun:r.year,rekap_tahunan:r.annual_all,kandidat_bulanan:r.bulletin_all,selisih:r.gap_all,persen:r.percent,status:r.status})),[['tahun','Tahun'],['rekap_tahunan','Rekap tahunan'],['kandidat_bulanan','Kandidat bulanan'],['selisih','Selisih'],['persen','Selisih (%)'],['status','Status']],'mt-recon-table')}
      <div class="interpretation">Selisih 2024 (${fmt(reconGap2024?.gap_all)} kejadian; ${fmt(reconGap2024?.percent)}%) dan 2025 (${fmt(reconGap2025?.gap_all)}; ${fmt(reconGap2025?.percent)}%) melebihi 40%. <strong>Data bulanan tidak dapat dianggap sebagai rincian lengkap rekap tahunan.</strong> Penyebab pasti perbedaan versi dan mekanisme pemutakhiran belum terkonfirmasi; dashboard tidak menyebutnya sebagai kejadian hilang atau kesalahan sumber.</div>

      ${section('mt-hydro-recon','13 / HYDROMETEOROLOGICAL RECONCILIATION','Rekonsiliasi khusus hidrometeorologi','Enam kategori target penelitian; 2023 ditampilkan sebagai batas aritmetika karena rincian belum lengkap.')}
      <div class="grid">${panel('GROUPED BAR','Historis tahunan vs kandidat bulanan hidro','Tahun 2023 memakai batas bawah–atas, bukan nilai titik pasti.','mt-hydro-reconcile',MONTHLY_SOURCE,true)}${panel('CATEGORY GAP','Selisih berdasarkan kategori',`category_reconciliation.csv · ${CATREC.length} baris kategori–tahun.`,'mt-cat-gap',MONTHLY_SOURCE,true)}</div>
      ${table('Rekonsiliasi kategori',CATREC.map(r=>({tahun:r.year,kategori:r.category,historis_tahunan:r.annual,kandidat_bulanan:r.monthly_known_sum,bulan_diketahui:r.months_known,selisih:r.difference_vs_known,status:r.status})),[['tahun','Tahun'],['kategori','Kategori'],['historis_tahunan','Historis tahunan'],['kandidat_bulanan','Kandidat bulanan'],['bulan_diketahui','Bulan diketahui'],['selisih','Selisih'],['status','Status']],'mt-cat-gap-table')}
      <div class="interpretation">Grafik kategori membantu melihat kategori mana yang menyumbangkan perbedaan terbesar, bukan untuk mengoreksi nilai secara otomatis. Seluruh baris masih <strong>NOT_RECONCILED</strong>; kategori dengan jumlah kategori lengkap dan versi publikasi berbeda tidak boleh disamakan tanpa audit lanjutan.</div>

      ${section('mt-sec-conflicts','14 / PUBLICATION VERSION CONFLICTS','Konflik angka dan versi publikasi','Konflik dalam satu publikasi dibedakan dari perubahan angka pada publikasi berbeda. Juli 2026 adalah kasus internal yang paling perlu perhatian.')}
      <div class="monthly-conflict-grid">${CONF.map(r=>{const p=r.period.split('-'),diff=Math.abs(r.value_b-r.value_a);return `<div class="monthly-conflict"><span class="tag">${fullMonth(+p[1])} ${p[0]}</span><strong>${fmt(r.value_a)} <small style="display:inline;color:var(--muted)">vs</small> ${fmt(r.value_b)}</strong><small>${esc(r.source_a)} · ${esc(r.source_b)}</small><div class="delta">Selisih ${fmt(diff)} kejadian · ${r.status.includes('same publication')?'konflik internal':'antarversi publikasi'}</div></div>`}).join('')}</div>
      ${panel('CONFLICT CHART','Dua representasi dalam publikasi','Nilai A dan nilai B tidak boleh dirata-ratakan tanpa keputusan audit.','mt-conflicts',MONTHLY_SOURCE,true)}
      ${table('Catatan konflik versi',CONF.map(r=>{const p=r.period.split('-');return {periode:`${fullMonth(+p[1])} ${p[0]}`,nilai_a:r.value_a,nilai_b:r.value_b,selisih:Math.abs(r.value_b-r.value_a),sumber_a:r.source_a,sumber_b:r.source_b,status:r.status}}),[['periode','Periode'],['nilai_a','Nilai A'],['nilai_b','Nilai B'],['selisih','Selisih'],['sumber_a','Sumber A'],['sumber_b','Sumber B'],['status','Status']],'mt-conflicts-table')}
      <div class="interpretation"><strong>Juli 2026:</strong> ringkasan mencantumkan 165, sedangkan narasi dan grafik menghasilkan kandidat 232; terdapat pula ketidaksesuaian label periode. Angka 232 ditampilkan sebagai kandidat deskriptif dengan penanda konflik, bukan nilai final terverifikasi.</div>

      ${section('mt-sec-status','15 / AUDIT STATUS','Status kandidat bulanan','Kolom selection_status pada monthly_candidates_v2.csv untuk 34 periode 2024–2026.')}
      <div class="grid">${panel('AUDIT DONUT','Distribusi status pemeriksaan','29 kandidat sebelumnya, 4 rekonsiliasi internal, 1 konflik periode.','mt-status',MONTHLY_SOURCE,true)}<article class="card"><span class="badge amber">KEDUDUKAN AUDIT</span><h3>Bukan skor kualitas</h3><p>Status menunjukkan tahap audit lanjutan, bukan penilaian bahwa publikasi benar atau salah.</p><div class="monthly-audit-note"><b>Catatan.</b><span>Empat kandidat yang direkonsiliasi secara internal belum tentu memperoleh validasi eksternal. Sebanyak 29 kandidat sebelumnya belum diaudit ulang, bukan berarti belum pernah diperiksa.</span></div><div class="chart-source">Sumber: kolom selection_status · 34 observasi publikasi.</div></article></div>
      ${table('Ringkasan status',auditCounts.map(r=>({status:r.label,jumlah:r.value,porsi:r.value/PUB.length*100,tahun:[2024,2025,2026].filter(y=>PUB.some(x=>x.year===y&&x.selection_status===r.status)).join(', ')})),[['status','Status'],['jumlah','Jumlah periode'],['porsi','Porsi (%)'],['tahun','Tahun']],'mt-status-table')}

      ${section('mt-sensitivity','16 / CONFLICT SENSITIVITY','Sensitivitas terhadap kandidat Juli 2026','Simulasi deskriptif dua representasi dalam publikasi yang sama; tidak mengubah dataset asli dan tidak menetapkan nilai yang benar.')}
      <article class="card"><div class="monthly-sensitivity"><div><label for="mt-sensitivity-range">Kandidat Juli 2026 yang dipakai</label><input id="mt-sensitivity-range" type="range" min="165" max="232" step="1" value="${s.sensitivity}"><div class="monthly-answer-grid"><div><b>Kandidat narasi dan grafik</b>232 kandidat</div><div><b>Angka ringkasan</b>165 kandidat</div></div></div><div><small>Agregat Jan–Okt 2026</small><output id="mt-sensitivity-value">—</output><small id="mt-sensitivity-change">—</small></div></div><div id="mt-sensitivity-chart" class="chart"></div><div class="chart-source">Basis referensi 2.207 kandidat; pembanding Jan–Okt 2025: 2.259. Selisih 67 tidak langsung dikurangkan dari hidrometeorologi karena komposisi alternatif belum diketahui.</div></article>

      ${section('mt-insights','17 / MONTHLY INSIGHTS','Temuan utama','Dihitung dari dataset kandidat; angka filter aktif tidak menggantikan temuan referensi di bawah.')}
      <div class="insight-grid">
        <article class="insight-card"><span class="tag">CAKUPAN HISTORIS</span><p>${fmt(PUB.filter(r=>r.year<=2025).length)} observasi publikasi 2024–2025; 2026 menyediakan ${fmt(PUB.filter(r=>r.year===2026).length)} bulan berjalan.</p></article>
        <article class="insight-card"><span class="tag">AKUMULASI 2024</span><p>${fmt(PUB.filter(r=>r.year===2024).reduce((a,r)=>a+(num(r.total_candidate)||0),0))} kandidat kejadian. Rekap tahunan pembanding: 3.472; selisih belum direkonsiliasi.</p></article>
        <article class="insight-card"><span class="tag">AKUMULASI 2025</span><p>${fmt(PUB.filter(r=>r.year===2025).reduce((a,r)=>a+(num(r.total_candidate)||0),0))} kandidat kejadian; hidrometeorologi ${fmt(PUB.filter(r=>r.year===2025).reduce((a,r)=>a+(num(r.hydro_candidate)||0),0))}.</p></article>
        <article class="insight-card"><span class="tag">PERUBAHAN 2024→2025</span><p>${signed(share(2778-2056,2056),'%')} berdasarkan akumulasi kandidat. Perubahan ini belum direkonsiliasi dengan rekap tahunan.</p></article>
        <article class="insight-card"><span class="tag">JAN–OKT 2026</span><p>${fmt(PUB.filter(r=>r.year===2026).reduce((a,r)=>a+(num(r.total_candidate)||0),0))} kandidat, termasuk konflik Juli. ${eqChange!=null?signed(eqChange,'%')+' dibanding periode setara 2025.':'Perbandingan setara belum tersedia.'}</p></article>
        <article class="insight-card"><span class="tag">KOMPOSISI</span><p>${peakFlood?`Banjir dominan pada ${fullMonth(peakFlood.month)} ${s.year} (${fmt(peakFlood.value)});`:''}${peakFire?` karhutla pada ${fullMonth(peakFire.month)} (${fmt(peakFire.value)}).`:''}</p></article>
        <article class="insight-card"><span class="tag">REKONSILIASI</span><p>Seluruh periode yang diperiksa berstatus NOT_RECONCILED. Selisih 2024 ${fmt(reconGap2024?.percent)}% dan 2025 ${fmt(reconGap2025?.percent)}% terhadap rekap tahunan.</p></article>
        <article class="insight-card"><span class="tag">POLA MUSIMAN</span><p>Belum dapat disimpulkan definitif dari dua siklus lengkap. Rata-rata kalender hanya eksploratif.</p></article>
        <article class="insight-card"><span class="tag">FORECASTING</span><p>Statistik bulanan tidak digunakan sebagai input model peramalan tahunan utama; status kelayakan model tetap <b>Tidak</b>.</p></article>
      </div>

      ${section('mt-data','18 / MONTHLY DATA EXPLORER','Telusuri angka hingga sumbernya','Tabel mengikuti filter aktif. CSV mempertahankan nilai kosong, catatan audit, nama berkas, halaman, tanggal batas, dan status kelayakan model.')}
      <article class="card"><div class="panelhead"><div><span class="badge teal">MONTHLY DATA EXPLORER</span><h2>Observasi publikasi terfilter</h2><p>${esc(filterContext)} · ${primaryRows.length} baris</p></div></div><label class="monthly-upload">Cari periode, nama sumber, atau catatan audit<input id="mt-search" type="search" placeholder="Contoh: 2026, konflik, banjir, nama PDF" aria-label="Cari data bulanan"></label><div id="mt-table"></div></article>
      <div class="interpretation">Indikator dampak bulanan tidak dijadikan KPI utama karena definisi dan status pemeriksaan ringkasan buletin belum setara dengan audit dampak aktual. Analisis dampak lebih dalam tersedia di <a href="#impact">Impact Analysis</a>.</div>`;
    // The section IDs are rebuilt inside results; keep in-page navigation working.
    document.querySelectorAll('[data-scroll]').forEach(b=>b.onclick=()=>$(b.dataset.scroll)?.scrollIntoView({behavior:'smooth',block:'start'}));

    const draw=(id,traces,layout={})=>{
      const el=$(id);if(!el)return;
      const has=traces.some(t=>{
        const arrays=t.z?[t.z.flat(2)]:[t.y,t.x,t.values].filter(Array.isArray);
        return arrays.some(arr=>arr.some(v=>typeof v==='number'&&Number.isFinite(v)));
      });
      if(!has){el.innerHTML='<div class="empty-state">Data belum tersedia untuk pilihan ini. Nilai tidak ditampilkan sebagai nol.</div>';return;}
      plot(id,traces,layout);
    };

    draw('mt-trend',trendTraces,{margin:{l:52,r:18,t:35,b:50},yaxis:{title:'Kandidat kejadian',gridcolor:grid,rangemode:'tozero'},xaxis:{gridcolor:grid},hovermode:'x unified',annotations:trendAnnotations});

    draw('mt-yoy',[{...bars(yoy.map(r=>({name:r.name,value:r.value}))),marker:{color:yoy.map(r=>r.value==null?grid:r.value>=0?palette[0]:palette[1])},customdata:yoy.map(r=>[r.delta,r.reason]),hovertemplate:'%{x}<br>Perubahan: %{y:.2f}%<br>Selisih: %{customdata[0]:,} kejadian<br>%{customdata[1]}<extra></extra>'}],{margin:{l:52,r:18,t:20,b:45},yaxis:{title:'Perubahan (%)',gridcolor:grid,zeroline:true,zerolinecolor:grid},xaxis:{gridcolor:grid}});

    draw('mt-equal',[{type:'bar',name:'Semua bencana',x:eqAll.map(r=>String(r.year)),y:eqAll.map(r=>r.value),marker:{color:palette[0]}},{type:'bar',name:'Hidrometeorologi',x:eqAll.map(r=>String(r.year)),y:eqAll.map(r=>r.hydro),marker:{color:palette[2]}}],{barmode:'group',margin:{l:55,r:18,t:20,b:45},yaxis:{title:'Kandidat kejadian',gridcolor:grid,rangemode:'tozero'},xaxis:{gridcolor:grid}});

    draw('mt-stack',HYDRO.map((c,i)=>({type:'bar',name:c.name,x:compRows.map(r=>monthLabel(r.month)),y:compRows.map(r=>num(r[c.key])),marker:{color:palette[i]},hovertemplate:'%{x} · '+esc(c.name)+'<br>%{y:,}<extra></extra>'})),{barmode:'stack',barnorm:s.composition==='percent'?'percent':'',margin:{l:55,r:18,t:20,b:45},yaxis:{title:s.composition==='percent'?'Proporsi (%)':'Kandidat',gridcolor:grid},xaxis:{gridcolor:grid},legend:{orientation:'h',y:-.2}});

    draw('mt-cat-heat',[{type:'heatmap',x:labels,y:HYDRO.map(c=>c.name),z:HYDRO.map(c=>monthsList.map(m=>s.representation==='summary'?null:num(rowAt(s.year,m)?.[c.key]))),colorscale:'Teal',hoverongaps:false,colorbar:{title:'Kandidat'}}],{margin:{l:145,r:20,t:15,b:50},xaxis:{gridcolor:grid},yaxis:{gridcolor:grid}});

    draw('mt-type',s.representation==='summary'?[]:[line(labels,expValues.map(r=>r.value),String(s.year),palette[0]),line(labels,expValues.map(r=>r.compare),String(s.compare),palette[2],'dash')],{margin:{l:55,r:18,t:20,b:50},yaxis:{title:'Kandidat',gridcolor:grid,rangemode:'tozero'},xaxis:{gridcolor:grid},hovermode:'x unified'});

    draw('mt-heat',[{type:'heatmap',x:MONTHS,y:['2023','2024','2025','2026'],z:[2023,2024,2025,2026].map(y=>MONTHS.map((_,i)=>valueAt(y,i+1,false))),colorscale:'Teal',hoverongaps:false,colorbar:{title:'Kandidat'}}],{margin:{l:55,r:20,t:15,b:50},annotations:conflictValue!=null?[{x:'Jul',y:'2026',text:'×',showarrow:false,font:{color:palette[1],size:24}}]:[]});

    draw('mt-cat-heat-main',[{type:'heatmap',x:labels,y:HYDRO.map(c=>c.name),z:HYDRO.map(c=>monthsList.map(m=>s.representation==='summary'?null:num(rowAt(s.year,m)?.[c.key]))),colorscale:'Teal',hoverongaps:false,colorbar:{title:'Kandidat'}}],{margin:{l:145,r:20,t:15,b:50}});

    draw('mt-pattern',[{type:'bar',x:pattern.map(r=>r.name),y:pattern.map(r=>r.avg),marker:{color:palette[0]},error_y:{type:'data',symmetric:false,array:pattern.map(r=>r.avg==null?null:r.max-r.avg),arrayminus:pattern.map(r=>r.avg==null?null:r.avg-r.min),color:palette[1],thickness:1.2},hovertemplate:'%{x}<br>Rata-rata: %{y:.2f}<extra></extra>'}],{margin:{l:55,r:18,t:20,b:45},yaxis:{title:'Kandidat',gridcolor:grid,rangemode:'tozero'},xaxis:{gridcolor:grid}});

    draw('mt-retro',[{type:'bar',x:RET.map(r=>monthLabel(r.month)),y:RET.map(r=>num(r.total_candidate)),marker:{color:palette[3]},hovertemplate:'%{x}<br>%{y:,} kejadian<extra></extra>'}],{margin:{l:55,r:18,t:20,b:45},yaxis:{title:'Kejadian',gridcolor:grid,rangemode:'tozero'},xaxis:{gridcolor:grid}});

    draw('mt-reconcile',[{type:'bar',name:'Rekap tahunan',x:REC.map(r=>String(r.year)),y:REC.map(r=>r.annual_all),marker:{color:palette[1]}},{type:'bar',name:'Kandidat bulanan',x:REC.map(r=>String(r.year)),y:REC.map(r=>r.bulletin_all),marker:{color:palette[0]}}],{barmode:'group',margin:{l:55,r:18,t:20,b:45},yaxis:{title:'Kejadian',gridcolor:grid,rangemode:'tozero'},xaxis:{gridcolor:grid}});

    draw('mt-recon-gap',[{type:'bar',x:REC.map(r=>String(r.year)),y:REC.map(r=>r.percent),marker:{color:palette[1]},text:REC.map(r=>fmt(r.percent)+'%'),textposition:'outside',hovertemplate:'%{x}<br>Selisih %{y:.2f}%<extra></extra>'}],{margin:{l:55,r:18,t:35,b:45},yaxis:{title:'Selisih (%)',gridcolor:grid,rangemode:'tozero'},xaxis:{gridcolor:grid}});

    draw('mt-hydro-reconcile',[{type:'bar',name:'Historis tahunan',x:REC.map(r=>String(r.year)),y:REC.map(r=>r.annual_hydro),marker:{color:palette[1]}},{type:'bar',name:'Kandidat bulanan',x:REC.map(r=>String(r.year)),y:REC.map(r=>r.bulletin_hydro_min),marker:{color:palette[0]},error_y:{type:'data',symmetric:false,array:REC.map(r=>r.bulletin_hydro_max-r.bulletin_hydro_min),arrayminus:REC.map(()=>0),color:palette[3],thickness:1.2}}],{barmode:'group',margin:{l:55,r:18,t:20,b:45},yaxis:{title:'Kejadian',gridcolor:grid,rangemode:'tozero'},xaxis:{gridcolor:grid}});

    const catYears=[2023,2024,2025],catOrder=[...new Set(CATREC.map(r=>r.category))].sort((a,b)=>(CATREC.find(x=>x.year===2025&&x.category===b)?.difference_vs_known||0)-(CATREC.find(x=>x.year===2025&&x.category===a)?.difference_vs_known||0));
    draw('mt-cat-gap',catYears.map((y,i)=>({type:'bar',orientation:'h',name:String(y),y:catOrder,x:catOrder.map(c=>CATREC.find(r=>r.year===y&&r.category===c)?.difference_vs_known??null),marker:{color:palette[i]}})),{barmode:'group',margin:{l:150,r:20,t:20,b:45},xaxis:{title:'Selisih',gridcolor:grid},yaxis:{gridcolor:grid}});

    draw('mt-conflicts',[{type:'bar',name:'Nilai A',x:CONF.map(r=>{const p=r.period.split('-');return monthLabel(+p[1])+' '+p[0]}),y:CONF.map(r=>r.value_a),marker:{color:palette[2]}},{type:'bar',name:'Nilai B',x:CONF.map(r=>{const p=r.period.split('-');return monthLabel(+p[1])+' '+p[0]}),y:CONF.map(r=>r.value_b),marker:{color:palette[1]}}],{barmode:'group',margin:{l:55,r:18,t:20,b:50},yaxis:{title:'Kejadian',gridcolor:grid,rangemode:'tozero'},xaxis:{gridcolor:grid}});

    draw('mt-status',[pie(auditCounts.map(r=>({name:r.label,value:r.value})))],{margin:{l:10,r:10,t:15,b:65},legend:{font:{size:10},orientation:'h',y:-.08}});

    // Explorer control is local but synchronises the global category filter.
    const explorerType=$('mt-explorer-type');
    if(explorerType)explorerType.onchange=()=>{s.category=explorerType.value;const global=$('mt-category');if(global)global.value=s.category;update();};

    const compSelect=$('mt-composition');if(compSelect)compSelect.onchange=()=>{s.composition=compSelect.value;update();};

    // Sensitivity keeps the rest of the page stable.
    const sensitivity=()=>{
      const range=$('mt-sensitivity-range');if(!range)return;
      const candidate=+range.value;s.sensitivity=candidate;
      const aggregate=2207-232+candidate,change=share(aggregate-2259,2259);
      const valueEl=$('mt-sensitivity-value'),changeEl=$('mt-sensitivity-change');
      if(valueEl)valueEl.textContent=fmt(aggregate);if(changeEl)changeEl.textContent=`${signed(change,'%')} dibanding Jan–Okt 2025`;
      Plotly.purge('mt-sensitivity-chart');
      plot('mt-sensitivity-chart',[{type:'bar',x:['Jan–Okt 2025','Jan–Okt 2026 simulasi'],y:[2259,aggregate],marker:{color:[palette[2],palette[0]]},text:[fmt(2259),fmt(aggregate)],textposition:'outside'}],{margin:{l:55,r:18,t:30,b:45},yaxis:{title:'Kandidat',gridcolor:grid,rangemode:'tozero'},showlegend:false});
    };
    const range=$('mt-sensitivity-range');if(range)range.oninput=sensitivity;sensitivity();

    // Data explorer keeps its own search state while filters remain global.
    const dataRows=primaryRows.map(r=>({
      tahun:r.year,bulan:fullMonth(r.month),bulan_singkat:monthLabel(r.month),
      ringkasan:num(r.total_summary),kandidat:num(r.total_candidate),hidro:num(r.hydro_candidate),
      banjir:num(r.banjir),cuaca_ekstrem:num(r.cuaca_ekstrem),tanah_longsor:num(r.tanah_longsor),
      karhutla:num(r.karhutla),kekeringan:num(r.kekeringan),gelombang_pasang_abrasi:num(r.gelombang_pasang_abrasi),
      gempa_bumi:num(r.gempa_bumi),erupsi:num(r.erupsi),tsunami:num(r.tsunami),
      selisih:num(r.difference),status:statusLabel(r.selection_status),berkas:r.source_file,halaman:r.source_page,
      tanggal_batas:r.cutoff_date,catatan_audit:r.audit_notes||'',catatan_pemilihan:r.selection_notes||'',
      asal_data:r.selected_source||'',input_model:'Tidak',konteks_filter:filterContext
    }));
    const dataTable=()=>{
      const query=($('mt-search')?.value||'').toLowerCase();
      const filtered=dataRows.filter(r=>Object.values(r).join(' ').toLowerCase().includes(query));
      $('mt-table').innerHTML=table('Observasi publikasi terfilter',filtered,[['tahun','Tahun'],['bulan','Bulan'],['ringkasan','Ringkasan'],['kandidat','Kandidat'],['hidro','Hidro'],['banjir','Banjir'],['cuaca_ekstrem','Cuaca ekstrem'],['tanah_longsor','Tanah longsor'],['karhutla','Karhutla'],['kekeringan','Kekeringan'],['gelombang_pasang_abrasi','Gelombang/abrasi'],['selisih','Selisih'],['status','Status'],['berkas','Berkas sumber'],['halaman','Halaman'],['tanggal_batas','Tanggal batas'],['catatan_audit','Catatan audit'],['catatan_pemilihan','Catatan pemilihan'],['input_model','Input model'],['konteks_filter','Konteks filter']],'mt-observations');
    };
    const search=$('mt-search');if(search)search.oninput=dataTable;dataTable();
  }
  update();
}
