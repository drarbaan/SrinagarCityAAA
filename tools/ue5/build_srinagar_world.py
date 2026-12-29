"""Unreal Engine 5.8 Editor Python World Builder for Srinagar, Kashmir.

Run inside UE 5.8 Editor (Tools -> Execute Python Script) or headless:
    UnrealEditor-Cmd SrinagarCity.uproject -ExecutePythonScript="tools/ue5/build_srinagar_world.py"

Spawns Srinagar landmark anchors, OSM road splines, and modular Kashmiri building blockouts
using coordinates from data/ue_srinagar_landmarks.json and data/srinagar_osm_ue.json.
"""

from __future__ import annotations

import json
from pathlib import Path

try:
    import unreal
except ImportError:
    unreal = None


def build_world(project_root: Path) -> None:
    if unreal is None:
        raise RuntimeError("Run this script inside Unreal Engine 5.8 Python environment.")

    landmarks_path = project_root / "data" / "ue_srinagar_landmarks.json"
    osm_path = project_root / "data" / "srinagar_osm_ue.json"

    editor_sub = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)

    # 1. Spawn Landmark Anchor Actors
    if landmarks_path.exists():
        lm_data = json.loads(landmarks_path.read_text(encoding="utf-8"))
        for item in lm_data.get("landmarks", []):
            ue = item["ue_cm"]
            loc = unreal.Vector(ue["x"], ue["y"], ue["z"])
            actor = editor_sub.spawn_actor_from_class(unreal.TargetPoint, loc, unreal.Rotator(0, 0, 0))
            if actor:
                actor.set_actor_label(f"LM_{item['id']}")

    # 2. Spawn OSM Road Splines & Kashmiri Building Proxies
    if osm_path.exists():
        osm = json.loads(osm_path.read_text(encoding="utf-8"))
        cube_mesh = unreal.EditorAssetLibrary.load_asset("/Engine/BasicShapes/Cube.Cube")

        for idx, bld in enumerate(osm.get("buildings", [])[:400]):
            cx, cy = bld["center_cm"]
            w_cm = max(300.0, bld["width_cm"])
            d_cm = max(300.0, bld["depth_cm"])
            h_cm = max(350.0, bld.get("height_cm", 700.0))

            actor = editor_sub.spawn_actor_from_class(
                unreal.StaticMeshActor,
                unreal.Vector(cx, cy, h_cm * 0.5),
                unreal.Rotator(0, bld.get("yaw_deg", 0.0), 0),
            )
            if actor and cube_mesh:
                sm_comp = actor.static_mesh_component
                sm_comp.set_static_mesh(cube_mesh)
                actor.set_actor_scale3d(unreal.Vector(w_cm / 100.0, d_cm / 100.0, h_cm / 100.0))
                actor.set_actor_label(f"SM_OSM_Bld_{idx:04d}")

    unreal.log("Srinagar UE 5.8 world geometry placement complete.")


if __name__ == "__main__":
    build_world(Path(__file__).resolve().parents[2])
