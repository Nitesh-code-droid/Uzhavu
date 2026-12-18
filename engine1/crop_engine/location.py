"""GPS -> Tamil Nadu district, worked out on the server (the location is not sent anywhere).

Each point is matched to the nearest district headquarters. Districts follow the 31-district
map used by the Tamil Nadu crop-production data, so newer districts map to the district they
were carved out of (for example Mayiladuthurai -> Nagapattinam or Thiruvarur). Near a district
boundary the match can be the neighbouring district, whose cropping is usually similar.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Optional

# District name (as in the crop data) -> (headquarters lat, lon, Tamil name, English display name)
DISTRICTS: dict[str, tuple[float, float, str, str]] = {
    'ARIYALUR': (11.14, 79.08, 'அரியலூர்', 'Ariyalur'),
    'COIMBATORE': (11.02, 76.96, 'கோயம்புத்தூர்', 'Coimbatore'),
    'CUDDALORE': (11.75, 79.75, 'கடலூர்', 'Cuddalore'),
    'DHARMAPURI': (12.13, 78.16, 'தர்மபுரி', 'Dharmapuri'),
    'DINDIGUL': (10.36, 77.98, 'திண்டுக்கல்', 'Dindigul'),
    'ERODE': (11.34, 77.72, 'ஈரோடு', 'Erode'),
    'KANCHIPURAM': (12.83, 79.70, 'காஞ்சிபுரம்', 'Kanchipuram'),
    'KANNIYAKUMARI': (8.18, 77.41, 'கன்னியாகுமரி', 'Kanniyakumari'),
    'KARUR': (10.96, 78.08, 'கரூர்', 'Karur'),
    'KRISHNAGIRI': (12.52, 78.21, 'கிருஷ்ணகிரி', 'Krishnagiri'),
    'MADURAI': (9.93, 78.12, 'மதுரை', 'Madurai'),
    'NAGAPATTINAM': (10.77, 79.84, 'நாகப்பட்டினம்', 'Nagapattinam'),
    'NAMAKKAL': (11.22, 78.17, 'நாமக்கல்', 'Namakkal'),
    'PERAMBALUR': (11.23, 78.88, 'பெரம்பலூர்', 'Perambalur'),
    'PUDUKKOTTAI': (10.38, 78.82, 'புதுக்கோட்டை', 'Pudukkottai'),
    'RAMANATHAPURAM': (9.37, 78.83, 'இராமநாதபுரம்', 'Ramanathapuram'),
    'SALEM': (11.66, 78.15, 'சேலம்', 'Salem'),
    'SIVAGANGA': (9.85, 78.48, 'சிவகங்கை', 'Sivaganga'),
    'THANJAVUR': (10.79, 79.14, 'தஞ்சாவூர்', 'Thanjavur'),
    'THENI': (10.01, 77.48, 'தேனி', 'Theni'),
    'THE NILGIRIS': (11.41, 76.70, 'நீலகிரி', 'The Nilgiris'),
    'THIRUVALLUR': (13.14, 79.91, 'திருவள்ளூர்', 'Thiruvallur'),
    'THIRUVARUR': (10.77, 79.64, 'திருவாரூர்', 'Thiruvarur'),
    'TIRUCHIRAPPALLI': (10.80, 78.69, 'திருச்சிராப்பள்ளி', 'Tiruchirappalli'),
    'TIRUNELVELI': (8.71, 77.76, 'திருநெல்வேலி', 'Tirunelveli'),
    'TIRUPPUR': (11.11, 77.34, 'திருப்பூர்', 'Tiruppur'),
    'TIRUVANNAMALAI': (12.23, 79.07, 'திருவண்ணாமலை', 'Tiruvannamalai'),
    'TUTICORIN': (8.76, 78.13, 'தூத்துக்குடி', 'Thoothukudi'),
    'VELLORE': (12.92, 79.13, 'வேலூர்', 'Vellore'),
    'VILLUPURAM': (11.94, 79.49, 'விழுப்புரம்', 'Villupuram'),
    'VIRUDHUNAGAR': (9.58, 77.96, 'விருதுநகர்', 'Virudhunagar'),
}

# Farther than this from every headquarters -> treated as outside Tamil Nadu.
MAX_DISTANCE_KM = 75.0


@dataclass(frozen=True)
class Location:
    lat: float
    lon: float
    district: Optional[str]          # key into the crop data, None when outside coverage
    district_en: Optional[str]
    district_ta: Optional[str]
    distance_km: Optional[float]     # to the matched district's headquarters
    in_tamil_nadu: bool


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp, dl = p2 - p1, math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


def locate(lat: float, lon: float) -> Location:
    if not (-90 <= lat <= 90 and -180 <= lon <= 180):
        raise ValueError('Latitude must be -90..90 and longitude -180..180.')
    best, best_km = None, float('inf')
    for key, (dlat, dlon, _, _) in DISTRICTS.items():
        km = haversine_km(lat, lon, dlat, dlon)
        if km < best_km:
            best, best_km = key, km
    if best is None or best_km > MAX_DISTANCE_KM:
        return Location(lat, lon, None, None, None, None, False)
    _, _, ta, en = DISTRICTS[best]
    return Location(lat, lon, best, en, ta, round(best_km, 1), True)
