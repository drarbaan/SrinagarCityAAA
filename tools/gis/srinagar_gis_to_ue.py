#!/usr/bin/env python3
"""Convert Srinagar WGS84 GIS coordinates and GeoJSON features to Unreal Engine 5 world cm."""

from __future__ import annotations

import argparse
import json
import math
from pathlib import Path
from typing import Any

ORIGIN_LAT = 34.0747444
ORIGIN_LON = 74.8204443
ORIGIN_ALT_M = 1585.0
EARTH_RADIUS_M = 6378137.0


def latlon_to_ue_cm(
    lat: float,
    lon: float,
    alt_m: float = ORIGIN_ALT_M,
    origin_lat: float = ORIGIN_LAT,
    origin_lon: float = ORIGIN_LON,
    origin_alt_m: float = ORIGIN_ALT_M,
) -> tuple[float, float, float]:
    """Project (lat, lon, alt_m) into local UE5 (X=East, Y=North, Z=Up) in centimeters."""
    lat_rad = math.radians(origin_lat)
    d_lat = math.radians(lat - origin_lat)
    d_lon = math.radians(lon - origin_lon)

    east_m = d_lon * EARTH_RADIUS_M * math.cos(lat_rad)
    north_m = d_lat * EARTH_RADIUS_M
    up_m = alt_m - origin_alt_m
    return (round(east_m * 100.0, 2), round(north_m * 100.0, 2), round(up_m * 100.0, 2))


def convert_landmarks(input_path: Path, output_path: Path | None = None) -> dict[str, Any]:
    data = json.loads(input_path.read_text(encoding="utf-8"))
    origin = data["origin"]
    converted = []
    for item in data["landmarks"]:
        x_cm, y_cm, z_cm = latlon_to_ue_cm(
            item["lat"],
            item["lon"],
            item.get("altitude_m", origin["altitude_m"]),
            origin["lat"],
            origin["lon"],
            origin["altitude_m"],
        )
        converted.append(
            {
                **item,
                "ue_cm": {"x": x_cm, "y": y_cm, "z": z_cm},
                "ue_m": {"x": round(x_cm / 100.0, 2), "y": round(y_cm / 100.0, 2), "z": round(z_cm / 100.0, 2)},
            }
        )
    result = {"origin": origin, "landmarks": converted}
    if output_path is not None:
        output_path.parent.mkdir(parents=True, exist_ok=True)
        output_path.write_text(json.dumps(result, indent=2), encoding="utf-8")
    return result


def convert_geojson(geojson_path: Path, output_path: Path) -> int:
    fc = json.loads(geojson_path.read_text(encoding="utf-8"))
    out_features = []
    for feat in fc.get("features", []):
        geom = feat.get("geometry") or {}
        gtype = geom.get("type")
        coords = geom.get("coordinates")
        if gtype == "Point" and coords:
            lon, lat = coords[0], coords[1]
            alt = coords[2] if len(coords) > 2 else ORIGIN_ALT_M
            ue_coords: Any = list(latlon_to_ue_cm(lat, lon, alt))
        elif gtype == "LineString" and coords:
            ue_coords = [
                list(latlon_to_ue_cm(c[1], c[0], c[2] if len(c) > 2 else ORIGIN_ALT_M))
                for c in coords
            ]
        elif gtype == "Polygon" and coords:
            ue_coords = [
                [
                    list(latlon_to_ue_cm(c[1], c[0], c[2] if len(c) > 2 else ORIGIN_ALT_M))
                    for c in ring
                ]
                for ring in coords
            ]
        else:
            continue
        out_features.append(
            {
                "properties": feat.get("properties", {}),
                "geometry_type": gtype,
                "ue_cm_coordinates": ue_coords,
            }
        )
    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(json.dumps({"features": out_features}, indent=2), encoding="utf-8")
    return len(out_features)


def main() -> None:
    parser = argparse.ArgumentParser(description="Convert Srinagar GIS data to UE5 world centimeters.")
    parser.add_argument("--landmarks", type=Path, default=Path(__file__).with_name("srinagar_landmarks.json"))
    parser.add_argument("--geojson", type=Path, default=None, help="Optional OSM GeoJSON export to convert")
    parser.add_argument("--out", type=Path, default=Path("data/ue_srinagar_landmarks.json"))
    args = parser.parse_args()

    if args.geojson:
        count = convert_geojson(args.geojson, args.out)
        print(f"Converted {count} GeoJSON features -> {args.out}")
    else:
        res = convert_landmarks(args.landmarks, args.out)
        print(f"Converted {len(res['landmarks'])} landmarks -> {args.out}")


if __name__ == "__main__":
    main()
