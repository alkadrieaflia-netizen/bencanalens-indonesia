"""Derived overview findings from the same analytic tables as the detail pages."""
from collections import defaultdict


def build_overview(data):
    annual = sorted(data['annual_summary_2010_2025'], key=lambda r: r['year'])
    total = sum(r['events'] for r in annual)
    hydro = sum(r['hydro_events'] for r in annual)
    categories = defaultdict(float)
    for row in data['fact_events_national_type_2010_2025']:
        if row['value'] is not None:
            categories[row['disaster_type']] += row['value']
    types = sorted((dict(name=k, value=v, share=v / total * 100)
                    for k, v in categories.items()), key=lambda r: -r['value'])
    provinces = {}
    rows = [dict(r, value=r['events']) for r in data['fact_events_province_year_2010_2024']]
    rows += [r for r in data['fact_province_type_2024_2025']
             if r['year'] == 2025 and r['metric'] == 'events']
    for row in rows:
        if row['value'] is None:
            continue
        item = provinces.setdefault(row['province'], dict(
            name=row['province'], value=0, years=set(), latitude=row['latitude'],
            longitude=row['longitude'], sources=set()))
        item['value'] += row['value']
        item['years'].add(row['year'])
        item['sources'].add(row['source_key'])
    for item in provinces.values():
        item['start'] = min(item['years'])
        item['end'] = max(item['years'])
        item['observed_years'] = len(item.pop('years'))
        item['sources'] = sorted(item['sources'])
        item['matching'] = 'Nama sumber; pemadanan geometri belum tersedia'
    provinces = sorted(provinces.values(), key=lambda r: -r['value'])
    best = min(data['metrics'], key=lambda r: r['MAE'])
    naive = next(r for r in data['metrics'] if r['model'] == 'Naive Forecast')
    improvement = (naive['MAE'] - best['MAE']) / naive['MAE'] * 100
    actual_types = sorted(data['actual_category'], key=lambda r: -r['rows'])
    actual_total = sum(r['rows'] for r in actual_types)
    actual_hydro = sum(r['rows'] for r in actual_types if r['category'] not in ('Gempa bumi', 'Erupsi'))
    actual_province_count = len(data.get('actual_2026_province', []))
    change = []
    for previous, row in zip(annual, annual[1:]):
        change.append(dict(year=row['year'], delta=row['events'] - previous['events'],
                           percent=(row['events'] / previous['events'] - 1) * 100 if previous['events'] else None))
    return dict(total=total, hydro=hydro, hydro_share=hydro / total * 100,
                mean=total / len(annual), categories=types, provinces=provinces,
                province_total=sum(r['value'] for r in provinces),
                peak=max(annual, key=lambda r: r['events']), low=min(annual, key=lambda r: r['events']),
                changes=change, top_three_share=sum(r['share'] for r in types[:3]),
                best_model=best, improvement=improvement,
                projection=next(r for r in data['projection'] if r['model'] == best['model']),
                folds=len({r['year'] for r in data['validation'] if r['phase'] == 'Walk-forward'}),
                actual_total=actual_total, actual_hydro=actual_hydro, actual_province_count=actual_province_count,
                actual_categories=len(actual_types), actual_dominant=actual_types[0],
                sources=len(data['source_inventory']),
                reconciliation_differences=sum(r['difference_province_minus_national'] != 0
                                               for r in data['reconciliation_2010_2024']),
                insights=[
                    dict(label='Komposisi historis', text=f'Hidrometeorologi mencakup {hydro / total * 100:.2f}% frekuensi historis.'),
                    dict(label='Jenis dominan', text=f"{types[0]['name']} menempati peringkat pertama dari {len(types)} kategori historis."),
                    dict(label='Konsentrasi spasial', text=', '.join(r['name'].title() for r in provinces[:3]) + ' merupakan tiga agregat provinsi tertinggi.'),
                    dict(label='Pemodelan', text=f"{best['model']} memperoleh MAE terendah; penurunan terhadap Naive sebesar {improvement:.2f}%."),
                    dict(label='Aktual sementara', text=f"{actual_types[0]['category']} memiliki catatan sumber terbanyak pada snapshot 2026."),
                    dict(label='Rekonsiliasi bulanan', text=f"{len(data.get('monthly', []))} kandidat publikasi bulanan 2024–2026; seluruh periode rekonsiliasi tahunan belum setara dan Juli 2026 mengandung konflik angka. Geometri provinsi belum tersedia.")])
