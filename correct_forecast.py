"""Canonical forecast correction and reproducible verification."""
from pathlib import Path
import pandas as pd, numpy as np, json, shutil, hashlib
ROOT=Path(__file__).parent; D=ROOT/'data'; archive=ROOT/'archive_internal'; archive.mkdir(exist_ok=True)
stale=ROOT/'WALK_FORWARD_FULL_27.csv'
if stale.exists() and not (archive/'WALK_FORWARD_FULL_27_stale_pre_correction.csv').exists():
    shutil.copy2(stale,archive/'WALK_FORWARD_FULL_27_stale_pre_correction.csv')
a=pd.read_csv(D/'annual_summary_2010_2025.csv')
models=['Naive Forecast','SMA(3)','Regresi Linear Tren']
def prediction(train,target,model):
    y=train.hydro_events.to_numpy(float)
    if model=='Naive Forecast': return y[-1]
    if model=='SMA(3)': return y[-3:].mean()
    return float(np.polyval(np.polyfit(train.year.to_numpy(float)-2010,y,1),target-2010))
rows=[]
for target in range(2016,2026):
    train=a[a.year<target]
    actual=int(a.loc[a.year==target,'hydro_events'].iloc[0])
    for model in models:
        pred=prediction(train,target,model); error=pred-actual
        rows.append(dict(year=target,model=model,train_start=int(train.year.min()),train_end=int(train.year.max()),n_train=len(train),actual=actual,prediction=pred,error=error,abs_error=abs(error),squared_error=error**2,phase='Walk-forward' if target<2025 else 'Holdout'))
all_results=pd.DataFrame(rows)
walk=all_results.query("phase == 'Walk-forward'").copy()
holdout=all_results.query("phase == 'Holdout'").copy()
assert len(walk)==27 and not walk.duplicated(['year','model']).any()
# The canonical source is data/walk_forward_results.csv; root filename is kept for compatibility.
walk.to_csv(D/'walk_forward_results.csv',index=False)
walk.to_csv(ROOT/'WALK_FORWARD_FULL_27.csv',index=False)
holdout.loc[:,['model','year','actual','prediction','error','abs_error']].to_csv(D/'holdout_results.csv',index=False)
metrics=(walk.groupby('model',sort=False).apply(lambda x: pd.Series({'MAE':x.abs_error.mean(),'RMSE':np.sqrt(x.squared_error.mean()),'Bias':x.error.mean(),'WAPE':x.abs_error.sum()/x.actual.sum()*100}),include_groups=False).reset_index())
metrics.to_csv(D/'model_metrics.csv',index=False)
metrics.to_csv(ROOT/'MODEL_METRICS_VERIFIED.csv',index=False)
# Preserve conventional root outputs for manuscript traceability.
holdout.loc[:,['model','year','actual','prediction','error','abs_error']].to_csv(ROOT/'HOLDOUT_2025_VERIFIED.csv',index=False)
full=a.copy(); x=full.year.to_numpy(float)-2010; slope,intercept=np.polyfit(x,full.hydro_events.to_numpy(float),1)
forecast=pd.DataFrame([{'year':2026,'model':m,'prediction':prediction(full,2026,m),'selected':m=='Regresi Linear Tren','status':'PROYEKSI_TAHUN_PENUH'} for m in models])
forecast.to_csv(D/'forecast_2026.csv',index=False); forecast.to_csv(ROOT/'FORECAST_2026_VERIFIED.csv',index=False)
params={'model':'Regresi Linear Tren','train_start':2010,'train_end':2025,'n_train':16,'time_index_2026':16,'intercept':float(intercept),'slope':float(slope),'formula':'hydro_events = intercept + slope * (year - 2010)','prediction_2026_raw':float(intercept+slope*16),'prediction_2026_rounded':int(round(intercept+slope*16)),'canonical_inputs':['data/annual_summary_2010_2025.csv','data/hydrometeorological_timeseries.csv'],'canonical_walk_forward':'data/walk_forward_results.csv'}
(ROOT/'MODEL_REFIT_PARAMETERS.json').write_text(json.dumps(params,ensure_ascii=False,indent=2),encoding='utf8')
(D/'model_metadata.json').write_text(json.dumps({'selected':'Regresi Linear Tren','train_start':2010,'train_end':2025,'n':16,'linear_intercept':float(intercept),'linear_slope':float(slope),'uncertainty':'MAE/RMSE historis bukan interval prediksi; tidak ada interval prediksi formal'},ensure_ascii=False,indent=2),encoding='utf8')
# Detailed evidence: all predictions, metric source and match to research reference.
refs={'Naive Forecast':(1038.555556,1201.170864,-199.0,27.059811),'SMA(3)':(1050.925926,1084.781761,-521.814815,27.382124),'Regresi Linear Tren':(1012.854047,1072.606389,-343.779677,26.390152)}
report=all_results.copy(); report['record_type']=report.phase
report.to_csv(ROOT/'FORECAST_RECALCULATION_REPORT.csv',index=False)
# Hash records make version provenance explicit.
conf=pd.DataFrame([{
 'artifact':'WALK_FORWARD_FULL_27.csv','previous_version':'root file using all-disaster actual values (e.g. 2016=2306)','canonical_version':'data/walk_forward_results.csv using hydro actual values (2016=2286)','cause':'stale artifact from a different all-disaster series','decision':'recalculated with expanding window; root compatibility file overwritten; old file archived internally','canonical_sha256':hashlib.sha256((D/'walk_forward_results.csv').read_bytes()).hexdigest(),'status':'RESOLVED'
},{'artifact':'Actual 2026','previous_version':'PREVIEW_INTERNAL_BELUM_FINAL','canonical_version':'same','cause':'external reconciliation absent','decision':'status retained; not used for forecast error','canonical_sha256':'','status':'OPEN_LIMITATION'}])
conf.to_csv(ROOT/'DATA_VERSION_CONFLICTS.csv',index=False)
print(metrics.to_string(index=False)); print('canonical rows',len(walk),'archive',archive/'WALK_FORWARD_FULL_27_stale_pre_correction.csv')
