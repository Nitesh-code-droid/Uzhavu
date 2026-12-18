"""Crop ranking: crop model (soil + weather) + local track record (district + season) + rules.

score = W_MODEL * model_fit + W_LOCAL * local_fit, then soil-type boost and rain-fed penalty.

- model_fit: the crop model's probability for this soil test and weather, relative to its best
  crop (0..1). Crops the model doesn't know (sugarcane, groundnut, millets...) get MODEL_UNKNOWN.
- local_fit: how much of the district's farmland the crop takes up this season (crops sown this
  season plus perennials such as coconut and sugarcane, in one pool), relative to the district's
  main crop, square-rooted so smaller but real crops still count (0..1). Inside Tamil Nadu, crops
  the district doesn't grow at all are scored down (NOT_LOCAL_PENALTY).

The rule lists below are starting points from general agronomy, not field-validated: have them
checked against TNAU guidance or by a local agriculture officer.
"""

from __future__ import annotations

import json
import math
from dataclasses import dataclass, field
from pathlib import Path
from typing import Optional

import numpy as np

W_MODEL, W_LOCAL = 0.5, 0.5
MODEL_UNKNOWN = 0.35        # model_fit for crops outside the crop model
WHOLE_YEAR_WEIGHT = 0.4     # perennials count a little less: they are not a this-season sowing decision
NOT_LOCAL_PENALTY = 0.5     # crop has no record in this district (Tamil Nadu only)
SOIL_BOOST = 1.3
RAINFED_PENALTY = 0.3
MIN_SCORE = 0.05

# crop id -> (Tamil, English)
CROP_NAMES: dict[str, tuple[str, str]] = {
    'rice': ('நெல்', 'Paddy'), 'maize': ('மக்காச்சோளம்', 'Maize'), 'chickpea': ('கொண்டைக்கடலை', 'Chickpea'),
    'kidneybeans': ('ராஜ்மா', 'Kidney beans'), 'pigeonpeas': ('துவரை', 'Pigeon pea (red gram)'),
    'mothbeans': ('மோத் பீன்ஸ்', 'Moth bean'), 'mungbean': ('பாசிப்பயறு', 'Green gram'),
    'blackgram': ('உளுந்து', 'Black gram'), 'lentil': ('மசூர் பருப்பு', 'Lentil'),
    'pomegranate': ('மாதுளை', 'Pomegranate'), 'banana': ('வாழை', 'Banana'), 'mango': ('மா', 'Mango'),
    'grapes': ('திராட்சை', 'Grapes'), 'watermelon': ('தர்பூசணி', 'Watermelon'),
    'muskmelon': ('முலாம்பழம்', 'Muskmelon'), 'apple': ('ஆப்பிள்', 'Apple'), 'orange': ('ஆரஞ்சு', 'Orange'),
    'papaya': ('பப்பாளி', 'Papaya'), 'coconut': ('தென்னை', 'Coconut'), 'cotton': ('பருத்தி', 'Cotton'),
    'jute': ('சணல்', 'Jute'), 'coffee': ('காபி', 'Coffee'),
    'sugarcane': ('கரும்பு', 'Sugarcane'), 'groundnut': ('நிலக்கடலை', 'Groundnut'),
    'ragi': ('கேழ்வரகு', 'Finger millet (ragi)'), 'bajra': ('கம்பு', 'Pearl millet (bajra)'),
    'jowar': ('சோளம்', 'Sorghum (jowar)'), 'sesamum': ('எள்', 'Sesame'), 'turmeric': ('மஞ்சள்', 'Turmeric'),
    'tapioca': ('மரவள்ளிக்கிழங்கு', 'Tapioca'), 'cashewnut': ('முந்திரி', 'Cashew'),
    'sunflower': ('சூரியகாந்தி', 'Sunflower'), 'horsegram': ('கொள்ளு', 'Horse gram'),
    'samai': ('சாமை', 'Little millet (samai)'), 'varagu': ('வரகு', 'Kodo millet (varagu)'),
    'korra': ('தினை', 'Foxtail millet'), 'chillies': ('மிளகாய்', 'Chilli'), 'onion': ('வெங்காயம்', 'Onion'),
    'tomato': ('தக்காளி', 'Tomato'), 'brinjal': ('கத்தரி', 'Brinjal'), 'bhindi': ('வெண்டை', 'Lady\'s finger'),
    'pepper': ('மிளகு', 'Black pepper'), 'arecanut': ('பாக்கு', 'Arecanut'), 'lablab': ('அவரை', 'Field bean (avarai)'),
}

# Extends the notebook's rules with the Tamil Nadu crops.
SOIL_SUITED_EXTRA = {
    'alluvial': ['sugarcane', 'groundnut', 'sesamum', 'turmeric'],
    'black': ['jowar', 'sunflower', 'bajra', 'chillies'],
    'red': ['groundnut', 'ragi', 'bajra', 'samai', 'varagu', 'horsegram', 'tapioca'],
    'laterite': ['cashewnut', 'tapioca', 'arecanut', 'pepper'],
    'clay': ['sugarcane'],
}
NEEDS_IRRIGATION_EXTRA = ['sugarcane', 'turmeric', 'arecanut', 'onion', 'tomato', 'brinjal', 'bhindi']

# Soil Health Card ratings (kg/ha). Common national cut-offs; Tamil Nadu's TNAU chart may differ.
SOIL_CARD_CUTOFFS = {'N': (280.0, 560.0), 'P': (10.0, 25.0), 'K': (108.0, 280.0)}
LEVEL_TO_QUANTILE = {'low': '25', 'medium': '50', 'high': '75'}


@dataclass
class Reason:
    code: str   # local_share | not_local | model_match | soil_suited | rainfed_penalty | not_in_model
    params: dict = field(default_factory=dict)


@dataclass
class CropPick:
    crop: str
    name_ta: str
    name_en: str
    score: float
    model_fit: Optional[float]
    local_fit: Optional[float]
    local_share: Optional[float]
    reasons: list[Reason]


@dataclass(frozen=True)
class SoilTest:
    """Model-scale N, P, K and pH used for the crop model, and where they came from."""
    values: dict[str, float]
    source: str               # 'soil_card' or 'default'
    levels: dict[str, str]    # N/P/K rating from the card, when given


class CropRanker:
    def __init__(self, assets: Path) -> None:
        import onnxruntime as ort

        self.meta = json.loads((assets / 'crop_meta.json').read_text(encoding='utf-8'))
        self.quantiles = json.loads((assets / 'crop_feature_quantiles.json').read_text())
        self.tn = json.loads((assets / 'tn_district_crops.json').read_text())
        self.session = ort.InferenceSession(str(assets / 'crop_model.onnx'), providers=['CPUExecutionProvider'])
        self.input_name = self.session.get_inputs()[0].name
        self.model_classes: list[str] = self.meta['onnx_classes']
        self.soil_suited = {k: set(v) | set(SOIL_SUITED_EXTRA.get(k, [])) for k, v in self.meta['soil_suited'].items()}
        for k, v in SOIL_SUITED_EXTRA.items():
            self.soil_suited.setdefault(k, set(v))
        self.needs_irrigation = set(self.meta['needs_irrigation']) | set(NEEDS_IRRIGATION_EXTRA)
        self.not_for_region = set(self.meta['not_for_region'])

    # ---- soil test -------------------------------------------------------------------------------
    def soil_test(self, card: Optional[dict[str, Optional[float]]]) -> SoilTest:
        """Soil Health Card values (kg/ha, pH) -> the crop model's scale. Missing values use defaults."""
        values = {k: float(v) for k, v in self.meta['default_soil_test'].items()}
        levels: dict[str, str] = {}
        used_card = False
        for nutrient, (low, high) in SOIL_CARD_CUTOFFS.items():
            raw = (card or {}).get(nutrient)
            if raw is None:
                continue
            level = 'low' if raw < low else 'high' if raw > high else 'medium'
            levels[nutrient] = level
            values[nutrient] = self.quantiles[nutrient][LEVEL_TO_QUANTILE[level]]
            used_card = True
        ph = (card or {}).get('ph')
        if ph is not None:
            if not 3.0 <= ph <= 10.5:
                raise ValueError('Soil pH must be between 3 and 10.5.')
            values['ph'] = float(ph)
            used_card = True
        return SoilTest(values, 'soil_card' if used_card else 'default', levels)

    # ---- ranking ---------------------------------------------------------------------------------
    def _model_fit(self, soil: SoilTest, weather: dict[str, float]) -> dict[str, float]:
        row = {**soil.values, **weather}
        x = np.array([[row[f] for f in self.meta['features']]], dtype=np.float32)
        outputs = list(self.session.run(None, {self.input_name: x}))   # [labels, probabilities]
        proba = np.asarray(outputs[1], dtype=np.float32).reshape(-1)
        top = float(proba.max()) or 1.0
        return {c: float(p) / top for c, p in zip(self.model_classes, proba)}

    def _local(self, district: Optional[str], data_season: str) -> tuple[dict[str, float], dict[str, float]]:
        """-> (local_fit 0..1, share of the district's farmland) for the district and season."""
        tables = self.tn['districts'].get(district or '', {})
        area: dict[str, float] = {}
        for season, weight in ((data_season, 1.0), ('Whole Year', WHOLE_YEAR_WEIGHT)):
            for crop, ha in tables.get(season, {}).items():
                area[crop] = max(area.get(crop, 0.0), weight * ha)
        if not area:
            return {}, {}
        total, top = sum(area.values()), max(area.values())
        fit = {c: math.sqrt(a / top) for c, a in area.items()}
        share = {c: a / total for c, a in area.items()}
        return fit, share

    def rank(self, *, weather: dict[str, float], soil: SoilTest, soil_type: Optional[str],
             water_source: Optional[str], district: Optional[str], data_season: str,
             top_k: int = 3) -> list[CropPick]:
        model_fit = self._model_fit(soil, weather)
        local_fit, local_share = self._local(district, data_season)
        has_local = bool(local_fit)
        candidates = (set(model_fit) | set(local_fit)) - self.not_for_region
        picks: list[CropPick] = []
        for crop in candidates:
            if crop not in CROP_NAMES:
                continue
            reasons: list[Reason] = []
            m = model_fit.get(crop)
            if has_local:
                score = W_MODEL * (m if m is not None else MODEL_UNKNOWN) + W_LOCAL * local_fit.get(crop, 0.0)
            else:
                score = m if m is not None else 0.0
            if crop in local_share:
                reasons.append(Reason('local_share', {'pct': round(local_share[crop] * 100, 1)}))
            elif has_local:
                score *= NOT_LOCAL_PENALTY
                reasons.append(Reason('not_local'))
            if m is None:
                reasons.append(Reason('not_in_model'))
            elif m >= 0.5:
                reasons.append(Reason('model_match', {'fit': round(m, 2)}))
            if soil_type and crop in self.soil_suited.get(soil_type, set()):
                score *= SOIL_BOOST
                reasons.append(Reason('soil_suited', {'soil': soil_type}))
            if water_source == 'rainfed' and crop in self.needs_irrigation:
                score *= RAINFED_PENALTY
                reasons.append(Reason('rainfed_penalty'))
            if score < MIN_SCORE:
                continue
            ta, en = CROP_NAMES[crop]
            picks.append(CropPick(crop, ta, en, round(score, 3), None if m is None else round(m, 3),
                                  round(local_fit[crop], 3) if crop in local_fit else None,
                                  None if crop not in local_share else round(local_share[crop], 4), reasons))
        picks.sort(key=lambda p: p.score, reverse=True)
        return picks[:top_k]
