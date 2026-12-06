'use strict';

// Pure calculations shared by every historical panel and the CSV export.
window.BL_HISTORY = (() => {
  const hydroTypes = new Set(['Banjir','Cuaca ekstrem','Tanah longsor','Karhutla','Kekeringan','Gelombang pasang/abrasi']);
  const groupOf = name => hydroTypes.has(name) ? 'Hidrometeorologi' : 'Nonhidrometeorologi';
  const valid = value => typeof value === 'number' && Number.isFinite(value);
  const total = values => values.some(valid) ? values.filter(valid).reduce((a,b)=>a+b,0) : null;
  const percent = (value,base) => valid(value) && valid(base) && base !== 0 ? value/base*100 : null;
  const change = (value,base) => ({delta:valid(value)&&valid(base)?value-base:null, percent:valid(value)&&valid(base)&&base!==0?(value-base)/base*100:null});
  function stats(values) {
    const a=values.filter(valid).sort((a,b)=>a-b), n=a.length;
    const quantile=p=>{if(!n)return null;const pos=(n-1)*p,lo=Math.floor(pos);return a[lo]+(a[Math.ceil(pos)]-a[lo])*(pos-lo);};
    const sum=total(a),mean=n?sum/n:null;
    const sd=n>1?Math.sqrt(a.reduce((s,x)=>s+(x-mean)**2,0)/(n-1)):null;
    return {n,total:sum,mean,median:quantile(.5),min:n?a[0]:null,max:n?a.at(-1):null,range:n?a.at(-1)-a[0]:null,q1:quantile(.25),q3:quantile(.75),sd,cv:percent(sd,mean)};
  }
  function analyze(source,filter) {
    const from=Math.min(filter.from,filter.to),to=Math.max(filter.from,filter.to);
    const categories=[...new Set(source.map(r=>r.disaster_type))].filter(c=>(filter.group==='Semua'||groupOf(c)===filter.group)&&(filter.category==='Semua'||c===filter.category));
    const years=[...new Set(source.map(r=>r.year))].filter(y=>y>=from&&y<=to).sort((a,b)=>a-b);
    const rows=source.filter(r=>years.includes(r.year)&&categories.includes(r.disaster_type));
    const lookup=new Map(rows.map(r=>[`${r.year}|${r.disaster_type}`,r.value]));
    const cell=(year,category)=>lookup.get(`${year}|${category}`)??null;
    const annual=years.map(year=>{
      const values=categories.map(c=>cell(year,c)),complete=values.every(valid)&&values.length>0;
      const hydro=total(categories.filter(c=>hydroTypes.has(c)).map(c=>cell(year,c)));
      const nonhydro=total(categories.filter(c=>!hydroTypes.has(c)).map(c=>cell(year,c)));
      return {year,value:complete?total(values):null,subtotal:total(values),complete,
        hydro:categories.some(c=>hydroTypes.has(c))?hydro:0,
        nonhydro:categories.some(c=>!hydroTypes.has(c))?nonhydro:0};
    });
    const summary=stats(annual.map(r=>r.value));
    const changes=annual.map((r,i)=>({year:r.year,...change(r.value,i&&annual[i-1].year===r.year-1?annual[i-1].value:null)}));
    const categoryStats=categories.map(name=>{
      const series=years.map(year=>({year,value:cell(year,name)}));
      const values=series.filter(r=>valid(r.value));
      const description=stats(series.map(r=>r.value));
      return {name,group:groupOf(name),series,...description,
        peak:values.length?values.reduce((a,b)=>b.value>a.value?b:a):null,
        low:values.length?values.reduce((a,b)=>b.value<a.value?b:a):null,
        latest:series.at(-1),change:change(series.at(-1)?.value,series.length>1?series.at(-2).value:null)};
    }).sort((a,b)=>(b.total??-1)-(a.total??-1));
    const observed=annual.filter(r=>valid(r.value));
    const hydroTotal=total(rows.filter(r=>hydroTypes.has(r.disaster_type)).map(r=>r.value))??(categories.every(c=>!hydroTypes.has(c))?0:null);
    const nonhydroTotal=total(rows.filter(r=>!hydroTypes.has(r.disaster_type)).map(r=>r.value))??(categories.every(c=>hydroTypes.has(c))?0:null);
    return {from,to,rows,categories,years,annual,summary,changes,categoryStats,cell,hydroTotal,nonhydroTotal,
      total:total(rows.map(r=>r.value)),hydroShare:percent(hydroTotal,total(rows.map(r=>r.value))),
      missing:years.length*categories.length-rows.filter(r=>valid(r.value)).length,
      peak:observed.length?observed.reduce((a,b)=>b.value>a.value?b:a):null,
      low:observed.length?observed.reduce((a,b)=>b.value<a.value?b:a):null};
  }
  return {hydroTypes,groupOf,valid,total,percent,change,stats,analyze};
})();
