"""Turn a finished recommendation into 2-3 spoken sentences.

Cohere only *explains* the ranking it is given; it never chooses crops. If Cohere is not configured
or fails, a fixed template is used, so the endpoint always answers.

Uses the same COHERE_API_KEY / COHERE_MODEL as the voice engine (engine1/.env), read here directly
so this module doesn't import the speech models.
"""

from __future__ import annotations

import json
import os
import re
import time
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Optional

import requests

ENV_PATH = Path(__file__).resolve().parent.parent / '.env'
COHERE_URL = os.environ.get('COHERE_API_URL', 'https://api.cohere.com/v2/chat')
DEFAULT_MODEL = 'command-a-plus-05-2026'
THINKING_BUDGET = 256   # reasoning tokens; keeps answers quick (this model can't turn thinking off)

SOIL_NAMES = {
    'alluvial': ('வண்டல் மண்', 'alluvial'), 'black': ('கரிசல் மண்', 'black'), 'red': ('செம்மண்', 'red'),
    'clay': ('களிமண்', 'clay'), 'laterite': ('சரளை மண்', 'laterite'),
}

_LATIN = re.compile(r'[A-Za-z]')
# Claims the data can't back. If the LLM makes one, the fixed template is used instead.
_UNBACKED = re.compile(r'yield|profit|income|price|market|earn|விளைச்சல்|மகசூல்|லாபம்|இலாபம்|வருமானம்|விலை|சந்தை',
                       re.IGNORECASE)
_NOISE = re.compile(r'[*_`#•]+')
_SPACES = re.compile(r'\s+')


@dataclass(frozen=True)
class Explanation:
    display: str        # shown on screen, in the requested language
    tts_tamil: str      # always Tamil, for the Tamil voice
    source: str         # 'cohere' or 'template'
    model: Optional[str] = None
    elapsed_seconds: float = 0.0


def _env(name: str, default: str = '') -> str:
    if name not in os.environ and ENV_PATH.exists():
        for line in ENV_PATH.read_text(encoding='utf-8').splitlines():
            line = line.strip()
            if line and not line.startswith('#') and '=' in line:
                k, v = line.split('=', 1)
                os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))
    return os.environ.get(name, default).strip()


def _clean(text: str) -> str:
    return _SPACES.sub(' ', _NOISE.sub(' ', text or '')).strip()


# ---- reasons as text (used in the API response and in the template) --------------------------------
def reason_text(code: str, params: dict[str, Any], lang: str) -> str:
    """One short clause per reason, phrased to follow 'because it ...' / 'ஏனெனில் ...'."""
    soil_ta, soil_en = SOIL_NAMES.get(params.get('soil', ''), (params.get('soil', ''), params.get('soil', '')))
    ta = lang == 'ta'
    if code == 'local_share':
        pct = params['pct']
        return (f'மாவட்டத்தின் விளைநிலத்தில் {pct:g} சதவீதம் இதுவே' if ta
                else f'it covers {pct:g}% of the district\'s farmland this season')
    if code == 'not_local':
        return ('இந்த மாவட்டத்தில் இது அதிகம் பயிரிடப்படுவதில்லை' if ta
                else 'it is rarely grown in this district')
    if code == 'model_match':
        return ('உங்கள் மண்ணுக்கும் சமீபத்திய வானிலைக்கும் பொருந்துகிறது' if ta
                else 'it fits your soil and the recent weather')
    if code == 'soil_suited':
        return f'{soil_ta}க்கு ஏற்றது' if ta else f'it suits {soil_en} soil'
    if code == 'rainfed_penalty':
        return ('இதற்குப் பாசனம் தேவை' if ta else 'it needs irrigation, so it ranks lower on rain-fed land')
    if code == 'not_in_model':
        return ('மாவட்டத்தின் பயிர் வரலாற்றை வைத்து மதிப்பிடப்பட்டது' if ta
                else 'it was judged from the district\'s cropping record')
    return code


# Reasons worth saying out loud for the top crop, in this order.
_SPOKEN = ('local_share', 'soil_suited', 'model_match')


def _why(rec: dict[str, Any], lang: str) -> str:
    codes = sorted((r for r in rec['reasons'] if r['code'] in _SPOKEN), key=lambda r: _SPOKEN.index(r['code']))
    parts = [reason_text(r['code'], r['params'], lang) for r in codes[:2]]
    return ('; '.join(parts)) if lang == 'ta' else ' and '.join(parts)


def template(result: dict[str, Any], lang: str) -> str:
    recs = result['recommendations']
    loc = result['location']
    season = result['season']
    if not recs:
        return ('இப்போது பரிந்துரைக்க போதுமான தகவல் இல்லை. மண் பரிசோதனை அட்டையுடன் மீண்டும் முயற்சிக்கவும்.' if lang == 'ta'
                else 'There is not enough information for a recommendation right now. Please try again with your soil card.')
    first, rest = recs[0], recs[1:]
    if lang == 'ta':
        where = f'{loc["district_ta"]} மாவட்டத்தில் ' if loc.get('district_ta') else ''
        why = _why(first, 'ta')
        out = f'{where}இந்த {season["local_ta"]} பருவத்திற்கு {first["name_ta"]} சிறந்த தேர்வு.'
        if why:
            out += f' காரணம்: {why}.'
        if rest:
            out += ' ' + ', '.join(r['name_ta'] for r in rest) + ' ஆகியவையும் நல்ல வாய்ப்புகள்.'
        if result['soil_test']['source'] == 'default':
            out += ' துல்லியமான பரிந்துரைக்கு மண் பரிசோதனை செய்யுங்கள்.'
        return out
    where = f'In {loc["district_en"]} ' if loc.get('district_en') else ''
    why = _why(first, 'en')
    when = f'this {season["local_en"].split(" (")[0]} season'
    out = f'{where}{when}, {first["name_en"]} is the best choice' if where else f'For {when}, {first["name_en"]} is the best choice'
    out += f' because {why}.' if why else '.'
    if rest:
        out += ' ' + ' and '.join(r['name_en'] for r in rest) + ' are also good options.'
    if result['soil_test']['source'] == 'default':
        out += ' A soil test would make this advice more accurate.'
    return out


# ---- Cohere ---------------------------------------------------------------------------------------
SYSTEM = (
    "You are 'Uzhavu', a warm, experienced Tamil Nadu farmer advising a fellow farmer on what to sow. "
    "You are given a finished crop recommendation as JSON. Explain it in 2 to 3 short spoken sentences: "
    "the first crop and why, then the other options. Use ONLY the facts in the JSON: a crop's reasons come "
    "only from its 'why' list, said in your own words. Never claim anything about yield, profit, income, "
    "price, market demand or disease, never add crops or numbers, and never change the order. If has_soil_card is false, gently "
    "suggest a soil test at the end. Only if soil_photo_unclear is true, say the photo could not be read "
    "clearly and ask for a closer photo of bare soil. No markdown, bullet points or emojis. "
    'Return ONLY valid JSON: {"display": "<the explanation in DISPLAY_LANG>", '
    '"tts_tamil": "<the same explanation in natural spoken Tamil script, no English letters A-Z>"}.'
)


def _spoken_reasons(rec: dict[str, Any]) -> list[str]:
    out = []
    for r in rec['reasons']:
        if r['code'] == 'not_in_model':
            continue
        if r['code'] == 'local_share':
            pct = r['params']['pct']
            amount = ('most of' if pct >= 50 else 'a large part of' if pct >= 25 else
                      'a good share of' if pct >= 10 else 'some of' if pct >= 5 else None)
            out.append(f"it is grown on {amount} the district's farmland this season" if amount
                       else 'it is also grown in this district this season')
        else:
            out.append(reason_text(r['code'], r['params'], 'en'))
    return out


def _facts(result: dict[str, Any]) -> dict[str, Any]:
    """The subset of the result the LLM sees: plain facts, no coordinates or internal scores."""
    soil = result['soil']
    return {
        'district': result['location'].get('district_en'),
        'season': result['season']['local_en'],
        'weather_30_days_to_chosen_date': {k: result['weather'][k] for k in ('temperature', 'humidity', 'rainfall')},
        'weather_kind': result['weather']['source'],
        'soil_type': soil['type'],
        'soil_type_from': soil['source'],
        'soil_photo_unclear': soil['source'] == 'photo' and soil['type'] is None,
        'has_soil_card': result['soil_test']['source'] == 'soil_card',
        'water_source': result['water_source'],
        'recommendations_in_order': [
            {'crop_en': r['name_en'], 'crop_ta': r['name_ta'], 'why': _spoken_reasons(r)}
            for r in result['recommendations']
        ],
    }


def _parse(raw: str) -> tuple[str, str]:
    text = raw.strip()
    if text.startswith('```'):
        text = re.sub(r'^```(?:json)?\s*|\s*```$', '', text, flags=re.IGNORECASE | re.DOTALL).strip()
    match = re.search(r'\{.*\}', text, flags=re.DOTALL)
    data = json.loads(match.group(0) if match else text)
    return _clean(str(data.get('display', ''))), _clean(str(data.get('tts_tamil', '')))


def explain(result: dict[str, Any], lang: str, use_llm: bool = True, timeout: float = 25.0) -> Explanation:
    fallback_display = template(result, lang)
    fallback_ta = fallback_display if lang == 'ta' else template(result, 'ta')
    key = _env('COHERE_API_KEY') if use_llm else ''
    if not key or not result['recommendations']:
        return Explanation(fallback_display, fallback_ta, 'template')
    model = _env('COHERE_MODEL', DEFAULT_MODEL) or DEFAULT_MODEL
    display_lang = 'simple spoken Tamil script (no English letters)' if lang == 'ta' else 'simple spoken English'
    body: dict[str, Any] = {'model': model, 'messages': [
        {'role': 'system', 'content': SYSTEM.replace('DISPLAY_LANG', display_lang)},
        {'role': 'user', 'content': json.dumps(_facts(result), ensure_ascii=False)}]}
    headers = {'Authorization': f'Bearer {key}', 'Content-Type': 'application/json'}
    start = time.perf_counter()
    try:
        r = requests.post(COHERE_URL, timeout=timeout, headers=headers,
                          json={**body, 'thinking': {'type': 'enabled', 'token_budget': THINKING_BUDGET}})
        if r.status_code == 400:   # a model without thinking support
            r = requests.post(COHERE_URL, timeout=timeout, headers=headers, json=body)
        r.raise_for_status()
        blocks = r.json().get('message', {}).get('content', [])
        raw = '\n'.join(b.get('text', '') for b in blocks if isinstance(b, dict) and b.get('type') == 'text')
        display, tts = _parse(raw)
    except Exception:
        return Explanation(fallback_display, fallback_ta, 'template')
    elapsed = round(time.perf_counter() - start, 3)
    if not display or _UNBACKED.search(display) or _UNBACKED.search(tts):
        return Explanation(fallback_display, fallback_ta, 'template')
    if not tts or _LATIN.search(tts):
        tts = display if lang == 'ta' and not _LATIN.search(display) else fallback_ta
    return Explanation(display, tts, 'cohere', model, elapsed)
