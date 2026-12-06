import pandas as pd,numpy as np,json,pathlib,hashlib
from overview_data import build_overview
P=pathlib.Path(__file__).parent; D=P/'data'
def read(n):return pd.read_csv(D/(n+'.csv'))
def records(d):return json.loads(d.to_json(orient='records'))
files=['annual_summary_2010_2025','fact_events_national_type_2010_2025','fact_events_province_year_2010_2024','fact_province_type_2024_2025','fact_impact_national_type','quality_summary','reconciliation_2010_2024','reconciliation_province_type','source_inventory','impact_coverage','monthly_candidates_v2','comparison_2023_bounds','annual_monthly_reconciliation','category_reconciliation','version_conflicts','annual_eda','development_series','holdout_2025','hydrometeorological_timeseries','duplicate_candidate_summary','province_heatmap','actual_vs_infographic','geo_audit','province_matching','geometry_audit','impact_reporting_audit','impact','province_year','province_type_2025','data_dictionary','validation_report','monthly_bulletin_candidates','monthly_annual_comparison_base','official_metadata','data_quality_report','all_source_inventory','cleaning_log','dibi_fraction_audit','holdout_results','actual_2026_combined','actual_2026_impact_combined','actual_2026_province','actual_2026_month','actual_2026_type']
a=read(files[0]); assert a.events.sum()==50242 and a.hydro_events.sum()==49765
models=['Naive Forecast','SMA(3)','Regresi Linear Tren']; rows=[]
def predict(y,v,t,m):
 if m==models[0]:return v[-1]
 if m==models[1]:return np.mean(v[-3:])
 return np.polyval(np.polyfit(y-2010,v,1),t-2010)
for t in range(2016,2026):
 h=a[a.year<t]; actual=a.loc[a.year==t,'hydro_events'].iloc[0]
 for m in models:rows.append(dict(year=t,model=m,actual=int(actual),prediction=float(predict(h.year.to_numpy(),h.hydro_events.to_numpy(),t,m))))

b=pd.DataFrame(rows);b['error']=b.prediction-b.actual;b['abs_error']=b.error.abs();b['squared_error']=b.error**2;b['train_start']=2010;b['train_end']=b.year-1;b['n_train']=b.train_end-b.train_start+1;b['phase']=np.where(b.year==2025,'Holdout','Walk-forward'); b.to_csv(D/'forecast_validation.csv',index=False)
w=b[b.year<2025].loc[:,['year','model','train_start','train_end','n_train','actual','prediction','error','abs_error','squared_error','phase']];w.to_csv(D/'walk_forward_results.csv',index=False); metrics=w.groupby('model').apply(lambda g:pd.Series(dict(MAE=g.abs_error.mean(),RMSE=np.sqrt((g.error**2).mean()),bias=g.error.mean(),WAPE=g.abs_error.sum()/g.actual.sum()*100)),include_groups=False).reset_index().sort_values('MAE');metrics.to_csv(D/'forecast_metrics.csv',index=False)
proj=[dict(model=m,prediction=float(predict(a.year.to_numpy(),a.hydro_events.to_numpy(),2026,m))) for m in models]; assert round(proj[-1]['prediction'])==5183
m=read('monthly_candidates_v2'); assert len(m)==34
monthly_pub=pd.DataFrame({
 'year':m.year.astype(int),'month':m.month.astype(int),
 'source_file':m.source_file.fillna(''),'source_page':m.source_page.fillna('').astype(str),
 'sha256':m.sha256.fillna(''),'cutoff_date':m.cutoff_printed.fillna(''),
 'total_summary':m.total_ringkasan,'total_candidate':m.selected_total_all,
 'hydro_candidate':m.selected_total_hydro,
 'nonhydro_candidate':m.selected_total_all-m.selected_total_hydro,
 'banjir':m.banjir,'cuaca_ekstrem':m.cuaca_ekstrem,'tanah_longsor':m.tanah_longsor,
 'karhutla':m.karhutla,'kekeringan':m.kekeringan,'gelombang_pasang_abrasi':m.gelombang_pasang_abrasi,
 'gempa_bumi':m.gempa_bumi,'erupsi':m.erupsi,'tsunami':m.tsunami,
 'difference':m.selected_total_all-m.total_ringkasan,
 'selection_status':m.selection_status,'audit_notes':m.audit_notes.fillna(''),
 'selection_notes':m.selection_notes.fillna(''),'category_source':m.category_source.fillna(''),
 'selected_source':m.selected_source.fillna(''),'count_check':m.count_check.fillna(''),
 'model_eligible':False
})
assert monthly_pub.groupby('year').total_candidate.sum().to_dict()=={2024:2056,2025:2778,2026:2207}
assert monthly_pub.groupby('year').hydro_candidate.sum().to_dict()=={2024:2033,2025:2749,2026:2189}
assert m.selection_status.value_counts().to_dict()=={
 'PREVIOUS_CANDIDATE_NOT_REAUDITED':29,'CANDIDATE_INTERNAL_RECONCILIATION':4,'CANDIDATE_PERIOD_CONFLICT':1}
c=read('comparison_2023_bounds'); assert len(c)==12 and c.total_all_disasters.sum()==5177
monthly_2023=pd.DataFrame({
 'year':2023,'month':c.month.astype(int),'source_file':c.source_file.fillna(''),
 'source_page':c.source_page.fillna('').astype(str),'publication_year':c.publication_year,
 'publication_month':c.publication_month,'total_summary':np.nan,'total_candidate':c.total_all_disasters,
 'hydro_candidate':c.total_hydro_candidate,'hydro_lower':c.hydro_lower_bound,'hydro_upper':c.hydro_upper_bound,
 'nonhydro_candidate':c.total_all_disasters-c.total_hydro_candidate,
 'banjir':c.banjir,'cuaca_ekstrem':c.cuaca_ekstrem,'tanah_longsor':c.tanah_longsor,
 'karhutla':c.karhutla,'kekeringan':c.kekeringan,'gelombang_pasang_abrasi':c.gelombang_pasang_abrasi,
 'selection_status':'COMPARISON_ONLY','audit_notes':c.category_notes.fillna(''),
 'provenance':'Angka retrospektif yang dikutip dalam buletin 2024','model_eligible':False
})
assert monthly_2023.hydro_lower.sum()==5142 and monthly_2023.hydro_upper.sum()==5158
rec=read('annual_monthly_reconciliation');rec['percent']=rec.gap_all/rec.annual_all*100
catrec=read('category_reconciliation');conf=read('version_conflicts');conf['difference']=(conf.value_b-conf.value_a).abs()
# Source: saved executed audit notebook cell 20; report table 4.24 and duplicate audit.
monthly=pd.DataFrame({'month':range(1,12),'rows':[287,183,217,192,166,121,247,319,345,262,75]});assert monthly.rows.sum()==2414
prov=pd.DataFrame({'province':['Jawa Tengah','Jawa Timur','Jawa Barat','Sulawesi Selatan','Sulawesi Tengah','Sumatera Utara','Aceh','Kalimantan Tengah','Nusa Tenggara Barat','Kalimantan Timur','Lampung','Riau','Sulawesi Utara','Sumatera Selatan','Banten'],'rows':[408,294,246,157,122,110,107,73,72,68,59,59,56,49,48]})
cat=pd.DataFrame({'category':['Karhutla','Banjir','Cuaca ekstrem','Kekeringan','Tanah longsor','Gempa bumi','Gelombang/abrasi','Erupsi'],'rows':[1110,626,372,125,115,48,14,4]});assert cat.rows.sum()==2414
for name,df in [('actual_monthly',monthly),('actual_category',cat),('actual_top_province',prov)]:df.to_csv(D/(name+'.csv'),index=False)
obj={n:records(read(n)) for n in files}
obj.update(validation=records(b),metrics=records(metrics),projection=proj,monthly=records(monthly_pub),monthly_2023=records(monthly_2023),monthly_reconciliation=records(rec),monthly_category_reconciliation=records(catrec),monthly_conflicts=records(conf),actual_monthly=records(monthly),actual_category=records(cat),actual_top_province=records(prov))
for n in ['annual_eda','development_series','holdout_2025','hydrometeorological_timeseries','duplicate_candidate_summary','province_heatmap','actual_vs_infographic','geo_audit','province_matching','geometry_audit','impact_reporting_audit']:
 obj[n]=records(read(n))
# Candidate GeoJSON remains a local audit artifact and is intentionally excluded from the public bundle.
# Load additional JSON files from Streamlit ZIP
for jf in ['selected_model','dashboard_manifest','usage_policy','validation_config']:
 jp=D/(jf+'.json')
 if jp.exists(): obj[jf]=json.loads(jp.read_text(encoding='utf-8'))
obj['overview'] = build_overview(obj)
obj['historical_version'] = 'sha256:' + hashlib.sha256((D/'fact_events_national_type_2010_2025.csv').read_bytes()).hexdigest()
(P/'assets/data.js').write_text('window.BL_DATA='+json.dumps(obj,ensure_ascii=False,allow_nan=False)+';',encoding='utf8');print(metrics,proj)
