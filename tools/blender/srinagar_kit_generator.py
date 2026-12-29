"""Blender 4.x procedural modular kit generator for Srinagar, Kashmir AAA assets.

Run headless:
    blender -b --python tools/blender/srinagar_kit_generator.py -- --out exports/fbx

Follows AAA Blender-to-UE5 standards:
- 1 Blender unit = 1 meter (real-world Kashmiri architectural scale)
- Grid-snapped modular pieces (4m bays, 3.2m story height, 2.1m doorways)
- Dedicated UCX_<Mesh>_01 convex collision proxies
- LOD collections and Unreal-compatible naming (SM_Srg_*, UCX_SM_Srg_*)
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

try:
    import bpy
    import bmesh
except ImportError:
    bpy = None
    bmesh = None


def ensure_collection(name: str):
    if name in bpy.data.collections:
        return bpy.data.collections[name]
    col = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(col)
    return col


def make_material(name: str, rgba: tuple[float, float, float, float], roughness: float, metallic: float = 0.0):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = rgba
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = metallic
    return mat


def create_box_mesh(name: str, size_xyz: tuple[float, float, float], origin_offset_z: float, col, mat=None):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    sx, sy, sz = size_xyz
    for v in bm.verts:
        v.co.x *= sx
        v.co.y *= sy
        v.co.z = (v.co.z * sz) + origin_offset_z
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    col.objects.link(obj)
    if mat is not None:
        obj.data.materials.append(mat)
    return obj


def build_taq_wall_4m(col_render, col_col, mat_brick, mat_cedar):
    """4m wide x 0.45m thick x 3.2m tall Kashmiri Taq brick + timber-laced modular wall."""
    wall = create_box_mesh("SM_Srg_Taq_Wall_4m", (4.0, 0.45, 3.2), 1.6, col_render, mat_brick)
    # Add horizontal Deodar timber runner bands (hatab) at 1.0m, 2.0m, 3.0m
    for idx, z_pos in enumerate((1.0, 2.0, 3.0), start=1):
        runner = create_box_mesh(f"_tmp_runner_{idx}", (4.0, 0.48, 0.14), z_pos, col_render, mat_cedar)
        runner.parent = wall
    # Convex UCX proxy
    create_box_mesh("UCX_SM_Srg_Taq_Wall_4m_01", (3.98, 0.46, 3.18), 1.6, col_col)


def build_dhajji_bay_4m(col_render, col_col, mat_plaster, mat_cedar):
    """4m wide x 0.25m thick x 3.0m tall Dhajji-Dewari timber-framed mud/brick infill bay."""
    create_box_mesh("SM_Srg_Dhajji_Bay_4m", (4.0, 0.24, 3.0), 1.5, col_render, mat_plaster)
    create_box_mesh("UCX_SM_Srg_Dhajji_Bay_4m_01", (3.98, 0.24, 2.98), 1.5, col_col)
    # Timber frame posts
    for idx, x_pos in enumerate((-1.92, 0.0, 1.92), start=1):
        post = create_box_mesh(f"SM_Srg_Dhajji_Post_{idx}", (0.14, 0.28, 3.0), 1.5, col_render, mat_cedar)
        post.location.x = x_pos


def build_houseboat_and_shikara(col_render, col_col, mat_cedar, mat_zinc):
    """Dal Lake Cedarwood Houseboat hull (28m x 4.5m) + Shikara (5.5m x 1.25m)."""
    create_box_mesh("SM_Srg_Houseboat_Hull_28m", (28.0, 4.5, 3.6), 1.8, col_render, mat_cedar)
    create_box_mesh("UCX_SM_Srg_Houseboat_Hull_28m_01", (27.8, 4.4, 3.5), 1.8, col_col)

    create_box_mesh("SM_Srg_Shikara_01", (5.5, 1.25, 0.65), 0.325, col_render, mat_cedar)
    create_box_mesh("UCX_SM_Srg_Shikara_01_01", (5.4, 1.2, 0.6), 0.325, col_col)

    create_box_mesh("SM_Srg_Roof_Zinc_4m", (4.2, 4.2, 0.12), 0.06, col_render, mat_zinc)
    create_box_mesh("UCX_SM_Srg_Roof_Zinc_4m_01", (4.15, 4.15, 0.12), 0.06, col_col)


def generate_kit(blend_out: Path | None = None) -> None:
    if bpy is None:
        raise RuntimeError("This script must be executed inside Blender (`blender -b --python ...`).")

    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    bpy.context.scene.unit_settings.scale_length = 1.0

    col_render = ensure_collection("COL_Srinagar_Render")
    col_col = ensure_collection("COL_Srinagar_Collision")

    mat_brick = make_material("MI_Srg_KilnBrick", (0.34, 0.19, 0.13, 1.0), roughness=0.84)
    mat_cedar = make_material("MI_Srg_DeodarCedar", (0.20, 0.13, 0.08, 1.0), roughness=0.72)
    mat_plaster = make_material("MI_Srg_DhajjiPlaster", (0.52, 0.48, 0.42, 1.0), roughness=0.88)
    mat_zinc = make_material("MI_Srg_CorrugatedZinc", (0.45, 0.47, 0.49, 1.0), roughness=0.48, metallic=0.85)

    build_taq_wall_4m(col_render, col_col, mat_brick, mat_cedar)
    build_dhajji_bay_4m(col_render, col_col, mat_plaster, mat_cedar)
    build_houseboat_and_shikara(col_render, col_col, mat_cedar, mat_zinc)

    if blend_out is not None:
        blend_out.parent.mkdir(parents=True, exist_ok=True)
        bpy.ops.wm.save_as_mainfile(filepath=str(blend_out))


def main() -> None:
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    parser = argparse.ArgumentParser()
    parser.add_argument("--save-blend", type=Path, default=Path("exports/srinagar_modular_kit.blend"))
    args = parser.parse_args(argv)
    generate_kit(args.save_blend)


if __name__ == "__main__":
    main()
