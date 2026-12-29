from __future__ import annotations

import asyncio
import logging
import math
from contextlib import asynccontextmanager, suppress
from datetime import datetime, timezone
from pathlib import Path

from astropy import units as u
import numpy as np
from astropy.coordinates import AltAz, EarthLocation, SkyCoord, get_body, get_body_barycentric, solar_system_ephemeris
from astropy.time import Time
from astropy.utils import iers
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from .catalog import CONSTELLATION_DISTANCE_LY, CONSTELLATIONS, PLANETS, STAR_DISTANCE_LY, STARS
from .satellite_tracker import TLEStore, satellite_target, visible_satellites
from .satellite_tracker import SGP4_AVAILABLE

logging.basicConfig(level=logging.INFO)
log = logging.getLogger("star-tracker")
BASE = Path(__file__).resolve().parent.parent
iers.conf.auto_download = False


def planet_magnitude(name: str, obstime: Time) -> float:
    """Estimate visual magnitude using standard phase-polynomial models."""
    sun = get_body_barycentric("sun", obstime)
    earth = get_body_barycentric("earth", obstime)
    planet = get_body_barycentric(name.lower(), obstime)
    heliocentric = (planet.xyz - sun.xyz).to_value(u.au)
    geocentric = (planet.xyz - earth.xyz).to_value(u.au)
    earth_sun = np.linalg.norm((earth.xyz - sun.xyz).to_value(u.au))
    r, delta = np.linalg.norm(heliocentric), np.linalg.norm(geocentric)
    cosine = (r * r + delta * delta - earth_sun * earth_sun) / (2 * r * delta)
    phase = math.degrees(math.acos(max(-1.0, min(1.0, cosine))))
    distance_term = 5 * math.log10(r * delta)
    if name == "Mercury":
        mag = -0.613 + distance_term + 0.06328 * phase - 0.001633 * phase**2 + 0.0000336 * phase**3
    elif name == "Venus":
        mag = -4.384 + distance_term + 0.0009 * phase + 0.000239 * phase**2 - 0.00000065 * phase**3
    elif name == "Mars":
        mag = -1.601 + distance_term + 0.02267 * phase - 0.0001302 * phase**2
    elif name == "Jupiter":
        mag = -9.395 + distance_term + 0.005 * phase
    else:  # Saturn, including a compact approximation for its ring brightness.
        mag = -8.914 + distance_term + 0.044 * phase - 0.0004 * phase**2
    return round(float(mag), 2)


def calculate_sky(latitude: float, longitude: float, altitude_m: float = 0) -> dict:
    """Calculate topocentric positions using Astropy's builtin solar ephemeris."""
    now = datetime.now(timezone.utc)
    obstime = Time(now)
    location = EarthLocation(lat=latitude * u.deg, lon=longitude * u.deg, height=altitude_m * u.m)
    frame = AltAz(obstime=obstime, location=location, pressure=0 * u.hPa)
    objects = []
    stars = {}
    for name, ra_hours, dec_degrees, magnitude in STARS:
        horizontal = SkyCoord(ra=ra_hours * u.hourangle, dec=dec_degrees * u.deg, frame="icrs").transform_to(frame)
        item = {"name": name, "kind": "star", "azimuth": round(float(horizontal.az.deg) % 360, 2),
                "altitude": round(float(horizontal.alt.deg), 2), "magnitude": magnitude,
                "distance_ly": STAR_DISTANCE_LY[name]}
        stars[name] = item
        if item["altitude"] > 0:
            objects.append(item)

    for name, edges in CONSTELLATIONS.items():
        segments, visible = [], False
        for start, end in edges:
            a, b = stars[start], stars[end]
            segments.append({"from": start, "to": end, "from_azimuth": a["azimuth"],
                             "from_altitude": a["altitude"], "to_azimuth": b["azimuth"],
                             "to_altitude": b["altitude"]})
            visible |= a["altitude"] > 0 or b["altitude"] > 0
        if visible:
            visible_points = [stars[star] for edge in edges for star in edge if stars[star]["altitude"] > 0]
            azimuth = math.degrees(math.atan2(
                sum(math.sin(math.radians(p["azimuth"])) for p in visible_points),
                sum(math.cos(math.radians(p["azimuth"])) for p in visible_points))) % 360
            altitude = sum(p["altitude"] for p in visible_points) / len(visible_points)
            objects.append({"name": name, "kind": "constellation", "azimuth": round(azimuth, 2),
                            "altitude": round(altitude, 2), "segments": segments,
                            "distance_ly": CONSTELLATION_DISTANCE_LY[name]})

    with solar_system_ephemeris.set("builtin"):
        for name in PLANETS:
            horizontal = get_body(name.lower(), obstime, location).transform_to(frame)
            altitude = round(float(horizontal.alt.deg), 2)
            if altitude > 0:
                distance_km = float(horizontal.distance.to_value(u.km))
                distance_au = float(horizontal.distance.to_value(u.au))
                objects.append({"name": name, "kind": "planet",
                                "azimuth": round(float(horizontal.az.deg) % 360, 2), "altitude": altitude,
                                "magnitude": planet_magnitude(name, obstime),
                                "distance_km": round(distance_km, 1), "distance_au": round(distance_au, 5)})

        sun_horizontal = get_body("sun", obstime, location).transform_to(frame)
        sun_altitude = round(float(sun_horizontal.alt.deg), 2)
        sun_distance_km = float(sun_horizontal.distance.to_value(u.km))
        if sun_altitude > 0:
            objects.append({"name": "Sun", "kind": "sun", "azimuth": round(float(sun_horizontal.az.deg) % 360, 2),
                            "altitude": sun_altitude, "magnitude": -26.74,
                            "distance_km": round(sun_distance_km, 1),
                            "distance_au": round(float(sun_horizontal.distance.to_value(u.au)), 5)})

        moon_horizontal = get_body("moon", obstime, location).transform_to(frame)
        moon_altitude = round(float(moon_horizontal.alt.deg), 2)
        if moon_altitude > 0:
            moon_distance_km = float(moon_horizontal.distance.to_value(u.km))
            moon_vector = get_body("moon", obstime).cartesian.xyz.to_value(u.km)
            sun_vector = get_body("sun", obstime).cartesian.xyz.to_value(u.km)
            to_earth = -moon_vector
            to_sun = sun_vector - moon_vector
            cos_phase = float(np.dot(to_earth, to_sun) / (np.linalg.norm(to_earth) * np.linalg.norm(to_sun)))
            illuminated_fraction = max(0.001, (1 + max(-1.0, min(1.0, cos_phase))) / 2)
            moon_magnitude = -12.74 + 5 * math.log10(moon_distance_km / 384400) - 2.5 * math.log10(illuminated_fraction)
            objects.append({"name": "Moon", "kind": "moon", "azimuth": round(float(moon_horizontal.az.deg) % 360, 2),
                            "altitude": moon_altitude, "magnitude": round(moon_magnitude, 2),
                            "distance_km": round(moon_distance_km, 1),
                            "distance_au": round(float(moon_horizontal.distance.to_value(u.au)), 6)})

    for constellation in objects:
        if constellation["kind"] == "constellation":
            member_names = {star for start, end in CONSTELLATIONS[constellation["name"]] for star in (start, end)}
            visible_magnitudes = [stars[name]["magnitude"] for name in member_names if stars[name]["altitude"] > 0]
            constellation["magnitude"] = min(visible_magnitudes) if visible_magnitudes else None

    objects.sort(key=lambda obj: (obj["kind"] != "planet", obj["kind"] != "star", obj["name"]))
    sky_state = "Siang" if sun_altitude > 0 else "Senja" if sun_altitude > -18 else "Malam"
    return {"type": "sky", "timestamp": now.isoformat(), "latitude": latitude,
            "longitude": longitude, "objects": objects,
            "sky_state": {"name": sky_state, "sun_altitude": sun_altitude}}


class Hub:
    def __init__(self):
        self.clients: set[WebSocket] = set()
        self.location: tuple[float, float, float] | None = None
        self.target: str | None = None
        self.sky: dict | None = None

    async def send_all(self, payload: dict):
        dead = []
        for client in tuple(self.clients):
            try:
                await client.send_json(payload)
            except Exception:
                dead.append(client)
        for client in dead:
            self.clients.discard(client)


hub = Hub()
tle_store = TLEStore(BASE / "tle_cache.json")


async def sky_loop():
    while True:
        if hub.location:
            try:
                sky, satellites = await asyncio.gather(
                    asyncio.to_thread(calculate_sky, *hub.location),
                    asyncio.to_thread(visible_satellites, tle_store, *hub.location),
                )
                sky["objects"].extend(satellites)
                sky["objects"].sort(key=lambda obj: (obj["kind"] != "sun", obj["kind"] != "moon",
                                                     obj["kind"] != "satellite", obj["name"]))
                hub.sky = sky
                await hub.send_all(sky)
                if hub.target:
                    target = await asyncio.to_thread(satellite_target, tle_store, hub.target, *hub.location)
                    if target is None:
                        target = next((o for o in sky["objects"] if o["name"] == hub.target), None)
                    if target and "azimuth" in target:
                        await hub.send_all({"type": "target_position", "target": target})
            except Exception:
                log.exception("Sky calculation failed")
        await asyncio.sleep(1)


async def tle_refresh_loop():
    while True:
        await asyncio.to_thread(tle_store.refresh_if_due)
        await asyncio.sleep(15 * 60)


@asynccontextmanager
async def lifespan(_: FastAPI):
    task = asyncio.create_task(sky_loop())
    tle_task = asyncio.create_task(tle_refresh_loop())
    yield
    task.cancel()
    tle_task.cancel()
    with suppress(asyncio.CancelledError):
        await task
    with suppress(asyncio.CancelledError):
        await tle_task


app = FastAPI(title="Star Tracker AR", lifespan=lifespan)
app.mount("/static", StaticFiles(directory=BASE / "static"), name="static")


@app.get("/")
async def dashboard():
    return FileResponse(BASE / "static" / "index.html")


@app.get("/ar")
async def ar_page():
    return FileResponse(BASE / "static" / "ar.html")


@app.get("/api/health")
async def health():
    return {"status": "ok", "connected_clients": len(hub.clients), "location_ready": hub.location is not None,
            "satellite_propagator": "SGP4" if SGP4_AVAILABLE else "Kepler/J2 fallback"}


@app.get("/api/objects")
async def objects_api():
    return hub.sky or {"type": "sky", "objects": [], "message": "Menunggu lokasi GPS dari dashboard atau perangkat AR."}


@app.websocket("/ws")
async def websocket_endpoint(ws: WebSocket):
    await ws.accept()
    hub.clients.add(ws)
    await ws.send_json({"type": "hello", "target": hub.target})
    if hub.sky:
        await ws.send_json(hub.sky)
    try:
        while True:
            message = await ws.receive_json()
            if message.get("type") == "location":
                try:
                    lat, lon = float(message["latitude"]), float(message["longitude"])
                    height = float(message.get("altitude", 0))
                    if -90 <= lat <= 90 and -180 <= lon <= 180:
                        hub.location = (lat, lon, height)
                except (KeyError, TypeError, ValueError):
                    await ws.send_json({"type": "error", "message": "Koordinat GPS tidak valid."})
            elif message.get("type") == "select_target":
                name = message.get("name")
                visible = {o["name"] for o in (hub.sky or {}).get("objects", []) if "azimuth" in o}
                if name is None or name in visible:
                    hub.target = name
                    await hub.send_all({"type": "target", "name": name})
                else:
                    await ws.send_json({"type": "error", "message": "Objek tidak sedang terlihat di lokasi ini."})
    except WebSocketDisconnect:
        pass
    finally:
        hub.clients.discard(ws)
