#!/usr/bin/env python3
"""Process raw Overpass OSM JSON into UE5 centimeter data and WebGL city data."""

from __future__ import annotations

import json
import math
from pathlib import Path

ORIGIN_LAT = 34.0747444
ORIGIN_LON = 74.8204443
EARTH_R = 6378137.0


def latlon_to_meters(lat: float, lon: float) -> tuple[float, float]:
    """Return (east_m, south_z_m) where +X is East and -Z is North (Three.js convention)."""
    east_m = math.radians(lon - ORIGIN_LON) * EARTH_R * math.cos(math.radians(ORIGIN_LAT))
    north_m = math.radians(lat - ORIGIN_LAT) * EARTH_R
    return east_m, -north_m


def building_obb(pts: list[tuple[float, float]]) -> tuple[float, float, float, float, float]:
    if len(pts) < 3:
        return (0.0, 0.0, 6.0, 6.0, 0.0)
    cx = sum(p[0] for p in pts) / len(pts)
    cz = sum(p[1] for p in pts) / len(pts)
    # Estimate dominant edge angle from longest segment
    best_len = -1.0
    ang = 0.0
    for i in range(len(pts) - 1):
        dx = pts[i + 1][0] - pts[i][0]
        dz = pts[i + 1][1] - pts[i][1]
        l = math.hypot(dx, dz)
        if l > best_len:
            best_len = l
            ang = math.atan2(dz, dx)
    ca, sa = math.cos(-ang), math.sin(-ang)
    lxs = []
    lzs = []
    for px, pz in pts:
        rx = (px - cx) * ca - (pz - cz) * sa
        rz = (px - cx) * sa + (pz - cz) * ca
        lxs.append(rx)
        lzs.append(rz)
    w = max(4.0, min(48.0, max(lxs) - min(lxs)))
    d = max(4.0, min(48.0, max(lzs) - min(lzs)))
    return (cx, cz, w, d, -ang)


def main() -> None:
    root = Path(__file__).resolve().parents[2]
    raw_path = root / "data" / "srinagar_osm_raw.json"
    raw = json.loads(raw_path.read_text(encoding="utf-8"))

    nodes = {e["id"]: (e["lat"], e["lon"]) for e in raw["elements"] if e["type"] == "node"}
    ways = [e for e in raw["elements"] if e["type"] == "way"]

    ue_buildings = []
    ue_roads = []
    web_roads = []
    web_buildings = []
    jhelum_pts = []

    WEB_SCALE = 0.22  # 1m real = 0.22 scene units -> 1.8km Lal Chowk..Zero Bridge = ~400 units

    for w in ways:
        tags = w.get("tags", {})
        pts = [latlon_to_meters(*nodes[nid]) for nid in w.get("nodes", []) if nid in nodes]
        if len(pts) < 2:
            continue

        if "building" in tags and len(pts) >= 3:
            cx, cz, bw, bd, yaw = building_obb(pts)
            levels = 3
            if "building:levels" in tags:
                try:
                    levels = max(1, min(7, int(float(tags["building:levels"]))))
                except ValueError:
                    pass
            height_m = levels * 3.4
            ue_buildings.append(
                {
                    "center_cm": [round(cx * 100.0, 1), round(-cz * 100.0, 1)],
                    "width_cm": round(bw * 100.0, 1),
                    "depth_cm": round(bd * 100.0, 1),
                    "height_cm": round(height_m * 100.0, 1),
                    "yaw_deg": round(math.degrees(yaw), 2),
                    "name": tags.get("name", ""),
                }
            )
            wx, wz = cx * WEB_SCALE, cz * WEB_SCALE
            if -320 <= wx <= 220 and -260 <= wz <= 240:
                web_buildings.append(
                    [
                        round(wx, 2),
                        round(wz, 2),
                        round(max(3.6, bw * WEB_SCALE * 1.4), 2),
                        round(max(3.6, bd * WEB_SCALE * 1.4), 2),
                        levels,
                        round(yaw, 3),
                        1 if (len(ue_buildings) % 2 == 0) else 0,
                    ]
                )

        elif "highway" in tags:
            hw = tags["highway"]
            pts_clipped = [(round(x * WEB_SCALE, 2), round(z * WEB_SCALE, 2)) for x, z in pts]
            in_bounds = [p for p in pts_clipped if -380 <= p[0] <= 320 and -320 <= p[1] <= 300]
            if hw in ("primary", "secondary", "trunk", "tertiary") and len(in_bounds) >= 2:
                web_roads.append({"hw": hw, "name": tags.get("name", ""), "pts": in_bounds})
            if hw in ("primary", "secondary", "trunk"):
                ue_roads.append(
                    {
                        "name": tags.get("name", ""),
                        "highway": hw,
                        "pts_cm": [[round(x * 100.0, 1), round(-z * 100.0, 1)] for x, z in pts],
                    }
                )

        elif tags.get("waterway") == "river" and "Jhelum" in tags.get("name", ""):
            pts_clipped = [(round(x * WEB_SCALE, 2), round(z * WEB_SCALE, 2)) for x, z in pts]
            sub = [p for p in pts_clipped if -420 <= p[0] <= 380 and -350 <= p[1] <= 350]
            if len(sub) > len(jhelum_pts):
                jhelum_pts = sub

    ue_out = root / "data" / "srinagar_osm_ue.json"
    ue_out.write_text(json.dumps({"buildings": ue_buildings, "roads": ue_roads}, indent=2), encoding="utf-8")

    web_out = root / "web" / "src" / "world" / "srinagarOsmData.js"
    web_out.write_text(
        "// Auto-generated from real OpenStreetMap Srinagar data (ODbL)\n"
        f"export const OSM_ROADS = {json.dumps(web_roads)};\n"
        f"export const OSM_BUILDINGS = {json.dumps(web_buildings[:260])};\n"
        f"export const OSM_JHELUM = {json.dumps(jhelum_pts)};\n",
        encoding="utf-8",
    )

    print(
        f"UE5 -> {len(ue_buildings)} buildings, {len(ue_roads)} major roads -> {ue_out}\n"
        f"Web -> {len(web_roads)} road polylines, {min(len(web_buildings), 260)} buildings, {len(jhelum_pts)} Jhelum pts -> {web_out}"
    )


if __name__ == "__main__":
    main()
