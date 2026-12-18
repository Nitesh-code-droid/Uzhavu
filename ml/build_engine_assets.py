"""Package the trained models and Tamil Nadu data into engine1/crop_engine/assets/.

Run from the repo root with the training environment:
    ml\\.venv\\Scripts\\python ml\\build_engine_assets.py [--soil-version v1]

Produces (all loaded by the crop engine at runtime, no scikit-learn or PyTorch needed):
    crop_model.onnx, crop_meta.json   crop model (Random Forest) converted to ONNX + its rules
    soil_model.onnx, soil_meta.json   soil photo model
    tn_district_crops.json            average hectares per crop, per district and season (Tamil Nadu)
    crop_feature_quantiles.json       N/P/K percentiles of the training data (to read Soil Health Cards)
"""
from __future__ import annotations

import argparse
import json
import shutil
from pathlib import Path

import joblib
import numpy as np
import onnxruntime as ort
import pandas as pd
from skl2onnx import to_onnx

ROOT = Path(__file__).resolve().parent.parent
ML = ROOT / 'ml'
OUT = ROOT / 'engine1' / 'crop_engine' / 'assets'

# Tamil Nadu crop-production names -> engine crop ids. Crops not listed are ignored
# (totals like "Total foodgrain", catch-alls like "Other Vegetables", and minor crops).
TN_CROP_IDS = {
    'Rice': 'rice', 'Maize': 'maize', 'Moong(Green Gram)': 'mungbean', 'Urad': 'blackgram',
    'Arhar/Tur': 'pigeonpeas', 'Gram': 'chickpea', 'Banana': 'banana', 'Coconut': 'coconut',
    'Cotton(lint)': 'cotton', 'Mango': 'mango', 'Grapes': 'grapes', 'Papaya': 'papaya',
    'Pome Granet': 'pomegranate', 'Water Melon': 'watermelon', 'Orange': 'orange',
    'Sugarcane': 'sugarcane', 'Groundnut': 'groundnut', 'Ragi': 'ragi', 'Bajra': 'bajra',
    'Jowar': 'jowar', 'Sesamum': 'sesamum', 'Turmeric': 'turmeric', 'Tapioca': 'tapioca',
    'Cashewnut': 'cashewnut', 'Sunflower': 'sunflower', 'Horse-gram': 'horsegram',
    'Samai': 'samai', 'Varagu': 'varagu', 'Korra': 'korra', 'Dry chillies': 'chillies',
    'Onion': 'onion', 'Tomato': 'tomato', 'Brinjal': 'brinjal', 'Bhindi': 'bhindi',
    'Black pepper': 'pepper', 'Arecanut': 'arecanut', 'Lab-Lab': 'lablab',
}
RECENT_YEARS = 5   # average the latest years of the production data


def build_crop_model(src: Path) -> None:
    model = joblib.load(src / 'crop_model.joblib')
    meta = json.loads((src / 'crop_meta.json').read_text(encoding='utf-8'))
    features = meta['features']
    sample = np.array([[90, 42, 43, 20.9, 82.0, 6.5, 202.9]], dtype=np.float32)
    onx = to_onnx(model, sample, options={id(model): {'zipmap': False}}, target_opset=17)
    path = OUT / 'crop_model.onnx'
    path.write_bytes(onx.SerializeToString())

    # The ONNX copy must give the same probabilities as scikit-learn.
    rng = np.random.default_rng(0)
    df = pd.read_csv(ML / 'data' / 'crop' / 'Crop_recommendation.csv')
    X = df[features].sample(200, random_state=0).to_numpy(dtype=np.float32)
    X += rng.normal(0, 0.5, X.shape).astype(np.float32)
    sess = ort.InferenceSession(str(path))
    onnx_proba = sess.run(None, {sess.get_inputs()[0].name: X})[1]
    sk_proba = model.predict_proba(pd.DataFrame(X, columns=features))
    diff = float(np.abs(onnx_proba - sk_proba).max())
    assert diff < 1e-4, f'ONNX crop model differs from scikit-learn by {diff}'
    meta['onnx_classes'] = [str(c) for c in model.classes_]
    (OUT / 'crop_meta.json').write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding='utf-8')
    print(f'crop model -> ONNX ({path.stat().st_size // 1024} KB), max probability difference {diff:.1e}')

    q = {f: {str(p): float(df[f].quantile(p / 100)) for p in (10, 25, 50, 75, 90)} for f in ('N', 'P', 'K')}
    (OUT / 'crop_feature_quantiles.json').write_text(json.dumps(q, indent=2), encoding='utf-8')


def build_soil_model(src: Path) -> None:
    for name in ('soil_model.onnx', 'soil_meta.json'):
        shutil.copy2(src / name, OUT / name)
    meta = json.loads((src / 'soil_meta.json').read_text())
    print(f'soil model copied from {src.relative_to(ROOT)}: classes {meta["classes"]}')


def build_tn_district_crops() -> None:
    df = pd.read_csv(ML / 'data' / 'tn' / 'tamilnadu_crop_production.csv')
    df = df[df['Crop'].isin(TN_CROP_IDS)].copy()
    df['crop'] = df['Crop'].map(TN_CROP_IDS)
    recent = sorted(df['Crop_Year'].unique())[-RECENT_YEARS:]
    df = df[df['Crop_Year'].isin(recent)]
    # Average yearly area per district, season and crop, then each crop's share of the district-season.
    area = (df.groupby(['District_Name', 'Season', 'crop', 'Crop_Year'])['Area'].sum()
              .groupby(['District_Name', 'Season', 'crop']).mean())
    out: dict[str, dict[str, dict[str, float]]] = {}
    for (district, season, crop), ha in area.items():
        if ha >= 1:
            out.setdefault(district, {}).setdefault(season, {})[crop] = round(float(ha), 1)
    for seasons in out.values():
        for season, table in seasons.items():
            seasons[season] = dict(sorted(table.items(), key=lambda kv: -kv[1]))
    payload = {'source': 'OpenML 43461 Tamilnadu-Crop-production (CC BY 4.0)',
               'unit': 'hectares, yearly average', 'years': [int(y) for y in recent], 'districts': out}
    (OUT / 'tn_district_crops.json').write_text(json.dumps(payload, indent=1), encoding='utf-8')
    top = out.get('THANJAVUR', {}).get('Kharif', {})
    print(f'Tamil Nadu data: {len(out)} districts, years {recent[0]}-{recent[-1]}; '
          f'Thanjavur Kharif top: {list(top.items())[:3]}')


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument('--soil-version', default='v1', help='soil model in ml/models/archive/<version>')
    ap.add_argument('--crop-dir', default=str(ML / 'models'), help='folder with crop_model.joblib')
    args = ap.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    build_crop_model(Path(args.crop_dir))
    build_soil_model(ML / 'models' / 'archive' / args.soil_version)
    build_tn_district_crops()
    print('assets written to', OUT.relative_to(ROOT))


if __name__ == '__main__':
    main()
