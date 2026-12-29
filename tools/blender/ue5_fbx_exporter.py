"""Validate and export Blender static/collision meshes to Unreal Engine 5 FBX.

Run headless:
    blender -b exports/srinagar_modular_kit.blend --python tools/blender/ue5_fbx_exporter.py -- --out exports/fbx
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

try:
    import bpy
except ImportError:
    bpy = None


def validate_scene_for_ue5() -> list[str]:
    errors: list[str] = []
    if bpy.context.scene.unit_settings.scale_length != 1.0:
        errors.append("Scene unit scale_length must be 1.0 meters.")

    render_names = {obj.name for obj in bpy.data.objects if obj.name.startswith("SM_")}
    for obj in bpy.data.objects:
        if obj.name.startswith("UCX_"):
            # UCX_SM_Name_01 -> SM_Name
            parts = obj.name[4:].rsplit("_", 1)
            base_name = parts[0] if len(parts) == 2 else obj.name[4:]
            if base_name not in render_names:
                errors.append(f"Collision mesh {obj.name} has no matching render mesh {base_name}.")
        if obj.scale != (1.0, 1.0, 1.0) and (
            abs(obj.scale.x - 1.0) > 1e-4 or abs(obj.scale.y - 1.0) > 1e-4 or abs(obj.scale.z - 1.0) > 1e-4
        ):
            errors.append(f"Object {obj.name} has unapplied scale {tuple(obj.scale)}.")
    return errors


def export_ue5_fbx(out_dir: Path) -> list[Path]:
    if bpy is None:
        raise RuntimeError("This script must be executed inside Blender.")

    errors = validate_scene_for_ue5()
    if errors:
        raise ValueError("UE5 pre-flight validation failed:\n" + "\n".join(errors))

    out_dir.mkdir(parents=True, exist_ok=True)
    exported: list[Path] = []
    render_meshes = [obj for obj in bpy.data.objects if obj.name.startswith("SM_") and obj.type == "MESH"]

    for mesh_obj in render_meshes:
        bpy.ops.object.select_all(action="DESELECT")
        mesh_obj.select_set(True)
        for col_obj in bpy.data.objects:
            if col_obj.name.startswith(f"UCX_{mesh_obj.name}_"):
                col_obj.select_set(True)
        bpy.context.view_layer.objects.active = mesh_obj

        fbx_path = out_dir / f"{mesh_obj.name}.fbx"
        bpy.ops.export_scene.fbx(
            filepath=str(fbx_path),
            use_selection=True,
            apply_scale_options="FBX_SCALE_ALL",
            axis_forward="-Z",
            axis_up="Y",
            mesh_smooth_type="FACE",
            use_mesh_modifiers=True,
        )
        exported.append(fbx_path)
    return exported


def main() -> None:
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", type=Path, default=Path("exports/fbx"))
    args = parser.parse_args(argv)
    files = export_ue5_fbx(args.out)
    print(f"Exported {len(files)} UE5 FBX assets to {args.out}")


if __name__ == "__main__":
    main()
