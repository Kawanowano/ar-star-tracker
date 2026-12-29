"""Small CelesTrak TLE cache and SGP4 live position tracker."""

from __future__ import annotations

import json
import logging
import math
import threading
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

try:
    from sgp4.api import Satrec
    from sgp4.earth_gravity import wgs72
    SGP4_AVAILABLE = True
except ImportError:  # Keep offline/dev startup usable if dependencies could not be downloaded.
    Satrec = None
    wgs72 = None
    SGP4_AVAILABLE = False

log = logging.getLogger("star-tracker.satellites")
EARTH_RADIUS_KM = 6378.137
TLE_MAX_AGE = timedelta(hours=6)
CATALOG = {
    25544: {"name": "ISS (ZARYA)", "display_name": "ISS (ZARYA)", "category": "Satelit"},
    48274: {"name": "CSS (TIANHE)", "display_name": "CSS (TIANHE / Tiangong)", "category": "Satelit"},
    20580: {"name": "HST", "display_name": "HUBBLE SPACE TELESCOPE", "category": "Satelit"},
}

# Current CelesTrak sets provide an offline startup path; the cache refreshes
# automatically when it is older than six hours.
BUILTIN_TLES = {
    25544: {
        "name": "ISS (ZARYA)",
        "line1": "1 25544U 98067A   26361.63677579  .00005241  00000+0  99677-4 0  9991",
        "line2": "2 25544  51.6323  62.5970 0006518 173.8499 186.2571 15.50019224601749",
    },
    48274: {
        "name": "CSS (TIANHE)",
        "line1": "1 48274U 21035A   26361.77957258  .00008630  00000+0  10975-3 0  9995",
        "line2": "2 48274  41.4677 225.5069 0005985 152.8079 207.3073 15.59486901323406",
    },
    20580: {
        "name": "HST",
        "line1": "1 20580U 90037B   26362.88652070  .00003444  00000+0  98696-4 0  9995",
        "line2": "2 20580  28.4713 187.8638 0002268 141.9706 218.1051 15.32709318818452",
    },
}


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


def _parse_tle_text(text: str) -> dict[int, dict]:
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    found: dict[int, dict] = {}
    index = 0
    while index < len(lines):
        if lines[index].startswith("1 "):
            line1 = lines[index]
            line2 = lines[index + 1] if index + 1 < len(lines) else ""
            name = f"NORAD {line1[2:7].strip()}"
            index += 2
        elif index + 2 < len(lines) and lines[index + 1].startswith("1 "):
            name, line1, line2 = lines[index], lines[index + 1], lines[index + 2]
            index += 3
        else:
            index += 1
            continue
        if not (line1.startswith("1 ") and line2.startswith("2 ")):
            continue
        try:
            norad_id = int(line1[2:7])
        except ValueError:
            continue
        if norad_id in CATALOG:
            found[norad_id] = {"name": name, "line1": line1, "line2": line2}
    return found


class TLEStore:
    URLS = (
        "https://celestrak.org/NORAD/elements/gp.php?GROUP=stations&FORMAT=tle",
        "https://celestrak.org/NORAD/elements/gp.php?GROUP=visual&FORMAT=tle",
    )

    def __init__(self, path: Path):
        self.path = path
        self.records = dict(BUILTIN_TLES)
        self.last_success: datetime | None = None
        self.last_attempt: datetime | None = None
        self.lock = threading.Lock()
        self._load()

    def _load(self):
        try:
            payload = json.loads(self.path.read_text(encoding="utf-8"))
            for item in payload.get("satellites", []):
                norad_id = int(item["norad_id"])
                if norad_id in CATALOG and item["line1"].startswith("1 ") and item["line2"].startswith("2 "):
                    self.records[norad_id] = {"name": item.get("name", CATALOG[norad_id]["name"]),
                                              "line1": item["line1"], "line2": item["line2"]}
            stamp = payload.get("updated_at")
            if stamp:
                self.last_success = datetime.fromisoformat(stamp.replace("Z", "+00:00"))
        except (OSError, ValueError, KeyError, TypeError, json.JSONDecodeError):
            pass
        if not self.path.exists():
            self._save(source="builtin-fallback")

    def _save(self, source: str):
        self.path.parent.mkdir(parents=True, exist_ok=True)
        payload = {
            "updated_at": self.last_success.isoformat() if self.last_success else None,
            "source": source,
            "satellites": [
                {"norad_id": norad_id, "name": record["name"], "line1": record["line1"], "line2": record["line2"]}
                for norad_id, record in sorted(self.records.items())
            ],
        }
        temporary = self.path.with_suffix(self.path.suffix + ".tmp")
        temporary.write_text(json.dumps(payload, indent=2), encoding="utf-8")
        temporary.replace(self.path)

    def refresh_if_due(self, force: bool = False) -> bool:
        with self.lock:
            now = _utc_now()
            if not force and self.last_success and now - self.last_success < TLE_MAX_AGE:
                return False
            if not force and self.last_attempt and now - self.last_attempt < timedelta(minutes=15):
                return False
            self.last_attempt = now
            found: dict[int, dict] = {}
            succeeded = False
            for url in self.URLS:
                request = urllib.request.Request(url, headers={"User-Agent": "StarTrackerAR/1.0"})
                try:
                    with urllib.request.urlopen(request, timeout=8) as response:
                        found.update(_parse_tle_text(response.read().decode("utf-8", errors="replace")))
                        succeeded = True
                except (urllib.error.URLError, TimeoutError, OSError, UnicodeDecodeError) as error:
                    log.warning("CelesTrak TLE fetch failed; retaining cached/fallback elements: %s", error)
            if not succeeded or len(found) < 2:
                return False
            self.records.update(found)
            self.last_success = now
            try:
                self._save(source="celestrak")
            except OSError:
                log.exception("Could not write TLE cache %s", self.path)
            return True

    def snapshot(self) -> dict[int, dict]:
        with self.lock:
            return {norad_id: dict(record) for norad_id, record in self.records.items()}


def _jd_for(moment: datetime) -> tuple[float, float]:
    moment = moment.astimezone(timezone.utc)
    year, month = moment.year, moment.month
    if month <= 2:
        year -= 1
        month += 12
    century = year // 100
    correction = 2 - century + century // 4
    whole = math.floor(365.25 * (year + 4716)) + math.floor(30.6001 * (month + 1)) + moment.day + correction - 1524
    fraction = (moment.hour + (moment.minute + (moment.second + moment.microsecond / 1_000_000) / 60) / 60) / 24 - 0.5
    whole += math.floor(fraction)
    return float(whole), fraction - math.floor(fraction)


def _gmst(jd: float, fraction: float) -> float:
    days = jd + fraction - 2451545.0
    centuries = days / 36525
    degrees = 280.46061837 + 360.98564736629 * days + 0.000387933 * centuries**2 - centuries**3 / 38710000
    return math.radians(degrees % 360)


def _kepler_j2_position(line1: str, line2: str, jd: float, fraction: float) -> tuple[float, float, float]:
    """Two-body plus secular J2 propagation used only when the sgp4 wheel is absent."""
    year = int(line1[18:20])
    year += 2000 if year < 57 else 1900
    epoch_day = float(line1[20:32])
    epoch = datetime(year, 1, 1, tzinfo=timezone.utc) + timedelta(days=epoch_day - 1)
    current_jd = jd + fraction
    epoch_jd, epoch_fraction = _jd_for(epoch)
    elapsed = ((current_jd - epoch_jd) - epoch_fraction) * 86400

    inclination = math.radians(float(line2[8:16]))
    node = math.radians(float(line2[17:25]))
    eccentricity = float("0." + line2[26:33].strip())
    argument = math.radians(float(line2[34:42]))
    mean_anomaly = math.radians(float(line2[43:51]))
    motion = float(line2[52:63]) * 2 * math.pi / 86400
    earth_mu, earth_j2 = 398600.8, 1.08262668e-3
    semimajor = (earth_mu / motion**2) ** (1 / 3)
    p = semimajor * (1 - eccentricity**2)
    factor = 1.5 * earth_j2 * motion * (EARTH_RADIUS_KM / p) ** 2
    cos_i = math.cos(inclination)
    node += -factor * cos_i * elapsed
    argument += 0.5 * factor * (5 * cos_i**2 - 1) * elapsed
    mean_motion = motion + 0.5 * factor * math.sqrt(1 - eccentricity**2) * (3 * cos_i**2 - 1)
    mean_anomaly = (mean_anomaly + mean_motion * elapsed) % (2 * math.pi)
    eccentric_anomaly = mean_anomaly
    for _ in range(8):
        eccentric_anomaly -= (eccentric_anomaly - eccentricity * math.sin(eccentric_anomaly) - mean_anomaly) / (1 - eccentricity * math.cos(eccentric_anomaly))
    x_orbit = semimajor * (math.cos(eccentric_anomaly) - eccentricity)
    y_orbit = semimajor * math.sqrt(1 - eccentricity**2) * math.sin(eccentric_anomaly)
    c_node, s_node = math.cos(node), math.sin(node)
    c_arg, s_arg = math.cos(argument), math.sin(argument)
    c_inc, s_inc = math.cos(inclination), math.sin(inclination)
    return (
        (c_node * c_arg - s_node * s_arg * c_inc) * x_orbit + (-c_node * s_arg - s_node * c_arg * c_inc) * y_orbit,
        (s_node * c_arg + c_node * s_arg * c_inc) * x_orbit + (-s_node * s_arg + c_node * c_arg * c_inc) * y_orbit,
        s_arg * s_inc * x_orbit + c_arg * s_inc * y_orbit,
    )


def _sun_vector(jd: float, fraction: float) -> tuple[float, float, float]:
    """Low-precision geocentric Sun direction, sufficient for eclipse checks."""
    days = jd + fraction - 2451545.0
    mean_longitude = math.radians((280.460 + 0.9856474 * days) % 360)
    anomaly = math.radians((357.528 + 0.9856003 * days) % 360)
    longitude = mean_longitude + math.radians(1.915) * math.sin(anomaly) + math.radians(0.020) * math.sin(2 * anomaly)
    obliquity = math.radians(23.439 - 0.0000004 * days)
    return (math.cos(longitude), math.cos(obliquity) * math.sin(longitude),
            math.sin(obliquity) * math.sin(longitude))


def _propagate(record: dict, latitude: float, longitude: float, altitude_m: float,
               moment: datetime) -> dict | None:
    jd, fraction = _jd_for(moment)
    if SGP4_AVAILABLE:
        satellite = Satrec.twoline2rv(record["line1"], record["line2"], wgs72)
        error, position, _velocity = satellite.sgp4(jd, fraction)
        if error:
            return None
    else:
        try:
            position = _kepler_j2_position(record["line1"], record["line2"], jd, fraction)
        except (ValueError, IndexError, ZeroDivisionError):
            return None

    x, y, z = position
    theta = _gmst(jd, fraction)
    cos_theta, sin_theta = math.cos(theta), math.sin(theta)
    # TEME to Earth-fixed, then observer-relative ENU.
    x_ecef, y_ecef = cos_theta * x + sin_theta * y, -sin_theta * x + cos_theta * y
    lat, lon = math.radians(latitude), math.radians(longitude)
    flattening = 1 / 298.257223563
    eccentricity_sq = flattening * (2 - flattening)
    n = EARTH_RADIUS_KM / math.sqrt(1 - eccentricity_sq * math.sin(lat) ** 2)
    obs_x = (n + altitude_m / 1000) * math.cos(lat) * math.cos(lon)
    obs_y = (n + altitude_m / 1000) * math.cos(lat) * math.sin(lon)
    obs_z = (n * (1 - eccentricity_sq) + altitude_m / 1000) * math.sin(lat)
    dx, dy, dz = x_ecef - obs_x, y_ecef - obs_y, z - obs_z
    east = -math.sin(lon) * dx + math.cos(lon) * dy
    north = -math.sin(lat) * math.cos(lon) * dx - math.sin(lat) * math.sin(lon) * dy + math.cos(lat) * dz
    up = math.cos(lat) * math.cos(lon) * dx + math.cos(lat) * math.sin(lon) * dy + math.sin(lat) * dz
    slant_range = math.sqrt(east * east + north * north + up * up)
    azimuth = math.degrees(math.atan2(east, north)) % 360
    altitude = math.degrees(math.asin(max(-1.0, min(1.0, up / slant_range))))
    orbit_altitude = math.sqrt(x * x + y * y + z * z) - EARTH_RADIUS_KM
    sun = _sun_vector(jd, fraction)
    sun_dot = x * sun[0] + y * sun[1] + z * sun[2]
    perpendicular = math.sqrt(max(0.0, x * x + y * y + z * z - sun_dot * sun_dot))
    sunlit = not (sun_dot < 0 and perpendicular < EARTH_RADIUS_KM)
    return {"azimuth": round(azimuth, 2), "altitude": round(altitude, 2),
            "orbit_altitude_km": round(orbit_altitude, 1), "distance_km": round(slant_range, 1),
            "sunlit": sunlit}


def visible_satellites(store: TLEStore, latitude: float, longitude: float,
                       altitude_m: float = 0, moment: datetime | None = None) -> list[dict]:
    now = moment or _utc_now()
    result = []
    for norad_id, record in store.snapshot().items():
        meta = CATALOG[norad_id]
        position = _propagate(record, latitude, longitude, altitude_m, now)
        if position and position["altitude"] > 0:
            result.append({"name": meta["display_name"], "kind": "satellite", "category": meta["category"],
                           "norad_id": norad_id, **position})
    return result


def satellite_target(store: TLEStore, name: str, latitude: float, longitude: float,
                     altitude_m: float = 0, moment: datetime | None = None) -> dict | None:
    now = moment or _utc_now()
    meta_pair = next(((norad_id, meta) for norad_id, meta in CATALOG.items() if meta["display_name"] == name), None)
    if not meta_pair:
        return None
    norad_id, meta = meta_pair
    record = store.snapshot().get(norad_id)
    if not record:
        return None
    current = _propagate(record, latitude, longitude, altitude_m, now)
    if not current:
        return None
    trajectory = []
    for seconds in range(0, 31, 5):
        future = _propagate(record, latitude, longitude, altitude_m, now + timedelta(seconds=seconds))
        if future:
            trajectory.append({"seconds": seconds, "azimuth": future["azimuth"], "altitude": future["altitude"]})
    return {"name": meta["display_name"], "kind": "satellite", "category": meta["category"],
            "norad_id": norad_id, **current, "trajectory": trajectory}
