const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const context={window:{}};
vm.createContext(context);
for(const file of ['assets/data.js','assets/history-model.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),context);
const D=context.window.BL_DATA,H=context.window.BL_HISTORY,E=D.fact_events_national_type_2010_2025;
const filter={from:2010,to:2025,group:'Semua',category:'Semua'};
const near=(actual,expected,tolerance=.01)=>assert.ok(Math.abs(actual-expected)<tolerance,`${actual} != ${expected}`);

test('historical totals and descriptive statistics match national source',()=>{
  const a=H.analyze(E,filter);
  assert.equal(a.rows.length,144);assert.equal(a.total,50242);assert.equal(a.hydroTotal,49765);assert.equal(a.nonhydroTotal,477);
  for(const year of D.annual_summary_2010_2025){const derived=a.annual.find(r=>r.year===year.year);assert.equal(derived.value,year.events);assert.equal(derived.hydro,year.hydro_events);}
  assert.equal(a.peak.year,2021);assert.equal(a.low.year,2011);
  near(a.summary.mean,3140.125);near(a.summary.median,3131.5);near(a.summary.q1,1903.75);near(a.summary.q3,4022.75);near(a.summary.sd,1362.08);near(a.summary.cv,43.38);
  assert.equal(a.changes[0].percent,null);assert.equal(a.changes.at(-1).delta,1255);near(a.changes.at(-1).percent,36.146313);
  assert.equal(a.changes.filter(r=>r.delta>0).length,10);assert.equal(a.changes.filter(r=>r.delta<0).length,5);
});
test('all group and category selections reconcile with their rows',()=>{
  for(const group of ['Semua','Hidrometeorologi','Nonhidrometeorologi']){
    const a=H.analyze(E,{...filter,group});
    assert.equal(a.total,a.rows.reduce((s,r)=>s+r.value,0));
    assert.equal(a.total,a.hydroTotal+a.nonhydroTotal);
  }
  const a=H.analyze(E,{...filter,category:'Banjir'});
  assert.equal(a.total,17048);assert.equal(a.peak.year,2025);assert.equal(a.peak.value,2009);assert.equal(a.low.year,2015);assert.equal(a.low.value,525);near(a.summary.mean,1065.5);near(a.changes.at(-1).percent,41.47887);
});
test('range changes, single-year and zero-denominator cases',()=>{
  const a=H.analyze(E,{...filter,from:2025,to:2024});
  assert.equal(a.from,2024);assert.equal(a.to,2025);assert.equal(a.total,8199);assert.equal(a.changes[0].percent,null);
  const one=H.analyze(E,{...filter,from:2025,to:2025});
  assert.equal(one.total,4727);assert.equal(one.summary.sd,null);assert.equal(one.changes[0].delta,null);
  const zero=H.analyze(E,{...filter,from:2024,to:2024,category:'Tsunami'});
  assert.equal(zero.total,0);assert.equal(zero.hydroShare,null);assert.equal(zero.summary.cv,null);
  assert.equal(H.change(5,0).delta,5);assert.equal(H.change(5,0).percent,null);
});
test('missing category-years remain distinct from observed zero',()=>{
  const synthetic=[{year:2020,disaster_type:'Banjir',value:0},{year:2021,disaster_type:'Banjir',value:null},{year:2022,disaster_type:'Banjir',value:4}];
  const a=H.analyze(synthetic,{...filter,from:2020,to:2022});
  assert.equal(a.missing,1);assert.equal(a.cell(2020,'Banjir'),0);assert.equal(a.cell(2021,'Banjir'),null);
  assert.equal(a.annual[1].value,null);assert.equal(a.summary.n,2);assert.equal(a.total,4);assert.equal(a.changes.at(-1).delta,null);
});
test('category deltas explain total year change and period means reconcile',()=>{
  const a=H.analyze(E,filter);
  assert.equal(a.categories.reduce((sum,c)=>sum+a.cell(2025,c)-a.cell(2024,c),0),1255);
  for(const [from,to,total,mean] of [[2010,2015,10665,1777.5],[2016,2020,17032,3406.4],[2021,2025,22545,4509]]){
    const p=H.analyze(E,{...filter,from,to});assert.equal(p.total,total);near(p.summary.mean,mean);
  }
});
