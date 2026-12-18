"""Date -> cropping season.

Two views of the same date:
- `data_season`: the season names in the Tamil Nadu crop-production data ('Kharif' or 'Rabi').
  Crops recorded as 'Whole Year' (sugarcane, banana, coconut, ...) are considered in every season.
- `local`: the Tamil Nadu season a farmer would name (Kuruvai, Samba, Navarai, summer).

Recommendations are for sowing now. In April-May (summer, little sowing in the data) the
upcoming Kharif season is used.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date

# month -> (data season, local season id)
_BY_MONTH = {
    1: ('Rabi', 'navarai'), 2: ('Rabi', 'navarai'), 3: ('Rabi', 'navarai'),
    4: ('Kharif', 'summer'), 5: ('Kharif', 'summer'),
    6: ('Kharif', 'kuruvai'), 7: ('Kharif', 'kuruvai'),
    8: ('Kharif', 'samba'), 9: ('Kharif', 'samba'),
    10: ('Rabi', 'thaladi'), 11: ('Rabi', 'thaladi'), 12: ('Rabi', 'navarai'),
}

LOCAL_NAMES = {
    'kuruvai': ('குறுவை', 'Kuruvai (June–September)'),
    'samba': ('சம்பா', 'Samba (August–January)'),
    'thaladi': ('தாளடி', 'Thaladi (October–February)'),
    'navarai': ('நவரை', 'Navarai (December–March)'),
    'summer': ('கோடை', 'Summer (April–May), planning for Kuruvai'),
}


@dataclass(frozen=True)
class Season:
    date: date
    data_season: str
    local_id: str
    local_ta: str
    local_en: str


def season_for(day: date) -> Season:
    data_season, local_id = _BY_MONTH[day.month]
    ta, en = LOCAL_NAMES[local_id]
    return Season(day, data_season, local_id, ta, en)
