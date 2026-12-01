"""
Shared Blender 5.1.2 utilities for building, texturing, inspecting, and exporting
game-ready PBR .glb assets for Complex Runner (Three.js r160 compatible).

Coordinate convention with Three.js (export_yup=True):
  Blender +X  -> Three.js +X
  Blender +Z  -> Three.js +Y (Up)
  Blender -Y  -> Three.js +Z (Forward)
"""

import os
import math
import bpy
import bmesh
import numpy as np
from mathutils import Vector, Euler, Matrix

ASSET_OUT_DIR = "/Users/srr11906/Documents/Prabhas Movie Runner/Complex_Runner/assets/models"


def clear_scene():
    if bpy.context.active_object and bpy.context.active_object.mode != "OBJECT":
        try:
            bpy.ops.object.mode_set(mode="OBJECT")
        except Exception:
            pass
    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    for col in [bpy.data.meshes, bpy.data.materials,
                bpy.data.images, bpy.data.lights, bpy.data.cameras,
                bpy.data.curves]:
        for item in list(col):
            if item.users == 0:
                col.remove(item)


def ensure_studio_lights():
    """Add balanced warm sunlit key, neutral sky fill, and rim lighting for previews."""
    def add_light(name, ltype, energy, color, loc, rot_deg, size=3.0, cast_shadow=True):
        ldata = bpy.data.lights.new(name=name, type=ltype)
        ldata.energy = energy
        ldata.color = color
        if hasattr(ldata, "use_shadow"):
            ldata.use_shadow = cast_shadow
        if ltype == "AREA":
            ldata.size = size
        lobj = bpy.data.objects.new(name, ldata)
        bpy.context.collection.objects.link(lobj)
        lobj.location = loc
        lobj.rotation_euler = tuple(math.radians(a) for a in rot_deg)
        return lobj

    add_light("KeySun", "AREA", 520.0, (1.0, 0.95, 0.88), (4.5, -5.5, 7.0), (42, 18, -32), size=4.5, cast_shadow=True)
    add_light("FillSky", "AREA", 130.0, (0.78, 0.88, 1.0), (-5, -6, 5), (65, 0, -35), size=8.0, cast_shadow=False)
    add_light("RimGold", "AREA", 160.0, (1.0, 0.82, 0.45), (3, 7, 5), (-60, 0, 160), size=6.0, cast_shadow=False)


def new_empty(name, location=(0, 0, 0), parent=None):
    empty = bpy.data.objects.new(name, None)
    empty.empty_display_type = "PLAIN_AXES"
    empty.empty_display_size = 0.08
    bpy.context.collection.objects.link(empty)
    empty.location = location
    if parent is not None:
        empty.parent = parent
    return empty


def link_obj(obj, parent=None):
    if obj.name not in bpy.context.collection.objects:
        bpy.context.collection.objects.link(obj)
    if parent is not None:
        obj.parent = parent
    return obj


def set_smooth(obj, angle_deg=38.0):
    if obj.type != "MESH" or not obj.data:
        return
    for poly in obj.data.polygons:
        poly.use_smooth = True


def add_bevel(obj, width=0.008, segments=2):
    mod = obj.modifiers.new(name="Bevel", type="BEVEL")
    mod.width = width
    mod.segments = segments
    mod.limit_method = "ANGLE"
    mod.angle_limit = math.radians(32.0)
    return mod


def add_subsurf(obj, levels=1):
    mod = obj.modifiers.new(name="Subsurf", type="SUBSURF")
    mod.levels = levels
    mod.render_levels = levels
    return mod


def smart_uv(obj):
    """Apply fast deterministic Box/Smart UV projection in bmesh/view layer."""
    if obj.type != "MESH" or not obj.data or len(obj.data.polygons) == 0:
        return
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    try:
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.uv.smart_project(angle_limit=math.radians(66.0), island_margin=0.02)
        bpy.ops.object.mode_set(mode="OBJECT")
    except Exception:
        try:
            bpy.ops.object.mode_set(mode="OBJECT")
        except Exception:
            pass


def make_numpy_image(name, rgba_array, srgb=True):
    """Create and pack a Blender Image directly from an HxWx4 float32 RGBA NumPy array."""
    h, w, _ = rgba_array.shape
    img = bpy.data.images.new(name=name, width=w, height=h, alpha=True)
    img.colorspace_settings.name = "sRGB" if srgb else "Non-Color"
    flat = np.clip(rgba_array, 0.0, 1.0).astype(np.float32).ravel()
    img.pixels.foreach_set(flat)
    img.update()
    img.pack()
    return img


def make_pbr_mat(
    name,
    base_color=(0.5, 0.5, 0.5, 1.0),
    metallic=0.0,
    roughness=0.5,
    emission=None,
    emission_strength=0.0,
    alpha=1.0,
    double_sided=False,
    color_img=None,
    roughness_img=None,
    normal_img=None,
    normal_strength=0.8,
):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    mat.use_backface_culling = not double_sided
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links

    bsdf = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = (*base_color[:3], 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness

    if alpha < 1.0:
        mat.blend_method = "BLEND" if hasattr(mat, "blend_method") else "BLEND"
        bsdf.inputs["Alpha"].default_value = alpha

    if emission is not None and emission_strength > 0.0:
        if "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = (*emission[:3], 1.0)
        if "Emission Strength" in bsdf.inputs:
            bsdf.inputs["Emission Strength"].default_value = emission_strength

    if color_img is not None:
        tex = nodes.new("ShaderNodeTexImage")
        tex.image = color_img
        links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])

    if roughness_img is not None:
        rtex = nodes.new("ShaderNodeTexImage")
        rtex.image = roughness_img
        links.new(rtex.outputs["Color"], bsdf.inputs["Roughness"])

    if normal_img is not None:
        ntex = nodes.new("ShaderNodeTexImage")
        ntex.image = normal_img
        nmap = nodes.new("ShaderNodeNormalMap")
        nmap.inputs["Strength"].default_value = normal_strength
        links.new(ntex.outputs["Color"], nmap.inputs["Color"])
        links.new(nmap.outputs["Normal"], bsdf.inputs["Normal"])

    return mat


def generate_weathered_metal_maps(name_prefix, base_rgb, rust_rgb=(0.35, 0.14, 0.05), w=256, h=256, seed=42, hazard_band=False):
    """Generate tiled metallic panel albedo, roughness & normal textures with rivets and grime."""
    rng = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)

    albedo = np.ones((h, w, 4), dtype=np.float32)
    albedo[:, :, 0] = base_rgb[0]
    albedo[:, :, 1] = base_rgb[1]
    albedo[:, :, 2] = base_rgb[2]

    rough = np.full((h, w), 0.38, dtype=np.float32)
    height = np.full((h, w), 0.5, dtype=np.float32)

    # Brushed subtle grain & streaks
    grain = rng.normal(0.0, 0.025, (h, w)) + np.sin(yy * 0.6) * 0.012
    for c in range(3):
        albedo[:, :, c] += grain
    rough += grain * 1.4

    # Fine machined panel seams (crisp hairline grooves, no chunky stripes)
    seam = ((yy % 64) < 1.5) | ((xx % 64) < 1.5)
    albedo[seam, :3] *= 0.72
    rough[seam] = 0.68
    height[seam] -= 0.14

    # Subtle micro-rivets along panel borders
    ry = yy % 64
    rx = xx % 16
    rivet = (((ry - 6) ** 2 + (rx - 8) ** 2) < 2.2) | (((ry - 58) ** 2 + (rx - 8) ** 2) < 2.2)
    albedo[rivet, :3] = np.clip(albedo[rivet, :3] * 1.14 + 0.02, 0.0, 1.0)
    rough[rivet] = 0.24
    height[rivet] += 0.10

    # Subtle weathering / oxide smudges (preserve primary silhouette paint hue)
    for _ in range(14):
        cx, cy = rng.uniform(0, w), rng.uniform(0, h)
        rad = rng.uniform(12, 30)
        dist = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2)
        mask = np.clip(1.0 - dist / rad, 0.0, 1.0) ** 2 * rng.uniform(0.10, 0.24)
        for c in range(3):
            albedo[:, :, c] = albedo[:, :, c] * (1.0 - mask) + rust_rgb[c] * mask
        rough = np.clip(rough + mask * 0.25, 0.14, 0.88)
        height -= mask * 0.05

    if hazard_band:
        band = (yy >= 0) & (yy < int(h * 0.14))
        stripe = ((xx + yy * 1.1) % 32) < 16
        yb = band & stripe
        db = band & (~stripe)
        albedo[yb, :3] = [0.95, 0.62, 0.04]
        albedo[db, :3] = [0.06, 0.07, 0.09]
        rough[band] = 0.48

    rough_rgba = np.ones((h, w, 4), dtype=np.float32)
    rough_rgba[:, :, 0] = rough
    rough_rgba[:, :, 1] = rough
    rough_rgba[:, :, 2] = rough

    # Compute tangent-space normal map from height
    dx = np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)
    dy = np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)
    nx, ny, nz = -dx * 2.4, -dy * 2.4, np.ones_like(height)
    nlen = np.sqrt(nx * nx + ny * ny + nz * nz) + 1e-6
    norm_rgba = np.ones((h, w, 4), dtype=np.float32)
    norm_rgba[:, :, 0] = (nx / nlen) * 0.5 + 0.5
    norm_rgba[:, :, 1] = (ny / nlen) * 0.5 + 0.5
    norm_rgba[:, :, 2] = (nz / nlen) * 0.5 + 0.5

    return (
        make_numpy_image(f"{name_prefix}_alb", albedo, srgb=True),
        make_numpy_image(f"{name_prefix}_rgh", rough_rgba, srgb=False),
        make_numpy_image(f"{name_prefix}_nrm", norm_rgba, srgb=False),
    )


def generate_fabric_maps(name_prefix, base_rgb, w=256, h=256, weave_scale=1.0, seed=11):
    """Generate crisp woven fabric albedo and tangent normal map."""
    rng = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    warp = np.sin(xx * 1.4 * weave_scale) * 0.5 + 0.5
    weft = np.sin(yy * 1.4 * weave_scale) * 0.5 + 0.5
    weave = (warp * 0.5 + weft * 0.5) - 0.5
    noise = rng.normal(0.0, 0.02, (h, w))

    albedo = np.ones((h, w, 4), dtype=np.float32)
    for c in range(3):
        albedo[:, :, c] = base_rgb[c] + weave * 0.04 + noise

    height = 0.5 + weave * 0.28 + noise * 0.5
    dx = np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)
    dy = np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)
    nx, ny, nz = -dx * 1.8, -dy * 1.8, np.ones_like(height)
    nlen = np.sqrt(nx * nx + ny * ny + nz * nz) + 1e-6
    norm_rgba = np.ones((h, w, 4), dtype=np.float32)
    norm_rgba[:, :, 0] = (nx / nlen) * 0.5 + 0.5
    norm_rgba[:, :, 1] = (ny / nlen) * 0.5 + 0.5
    norm_rgba[:, :, 2] = (nz / nlen) * 0.5 + 0.5

    return (
        make_numpy_image(f"{name_prefix}_alb", albedo, srgb=True),
        make_numpy_image(f"{name_prefix}_nrm", norm_rgba, srgb=False),
    )


def assign_mat(obj, mat):
    if obj.type not in ("MESH", "CURVE"):
        return
    if len(obj.data.materials) == 0:
        obj.data.materials.append(mat)
    else:
        obj.data.materials[0] = mat


def make_bmesh_box(name, size=(1, 1, 1), location=(0, 0, 0), rotation=(0, 0, 0),
                   bevel=0.0, bevel_segs=2, mat=None, parent=None, uv=False):
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    link_obj(obj, parent)
    obj.location = location
    obj.rotation_euler = rotation
    if bevel > 0:
        add_bevel(obj, width=bevel, segments=bevel_segs)
    set_smooth(obj)
    if mat:
        assign_mat(obj, mat)
    if uv:
        smart_uv(obj)
    return obj


def make_lathe(name, profile_rz, segments=24, location=(0, 0, 0), rotation=(0, 0, 0),
               mat=None, parent=None, smooth=True, cap_bottom=True, cap_top=True, uv=False):
    """Create cleanly revolved mesh around local Z axis from list of (r, z) points."""
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm = bmesh.new()

    rings = []
    for r, z in profile_rz:
        if r <= 1e-5:
            v = bm.verts.new((0.0, 0.0, z))
            rings.append([v])
        else:
            ring = []
            for s in range(segments):
                ang = (s / segments) * 2.0 * math.pi
                ring.append(bm.verts.new((r * math.cos(ang), r * math.sin(ang), z)))
            rings.append(ring)

    for i in range(len(rings) - 1):
        r0, r1 = rings[i], rings[i + 1]
        if len(r0) == 1 and len(r1) > 1:
            c = r0[0]
            for s in range(segments):
                ns = (s + 1) % segments
                bm.faces.new((c, r1[ns], r1[s]))
        elif len(r0) > 1 and len(r1) == 1:
            c = r1[0]
            for s in range(segments):
                ns = (s + 1) % segments
                bm.faces.new((r0[s], r0[ns], c))
        elif len(r0) > 1 and len(r1) > 1:
            for s in range(segments):
                ns = (s + 1) % segments
                bm.faces.new((r0[s], r0[ns], r1[ns], r1[s]))

    if cap_bottom and len(rings[0]) > 1:
        bm.faces.new(list(reversed(rings[0])))
    if cap_top and len(rings[-1]) > 1:
        bm.faces.new(rings[-1])

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    link_obj(obj, parent)
    obj.location = location
    obj.rotation_euler = rotation
    if smooth:
        set_smooth(obj)
    if mat:
        assign_mat(obj, mat)
    if uv:
        smart_uv(obj)
    return obj


def make_sculpted_tube(name, points_radii, segments=14, cap_ends=True, mat=None, parent=None, uv=False):
    """Create smoothly lofted organic tube/strand/limb along [(Vector, rx, ry), ...]."""
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm = bmesh.new()
    rings = []

    n = len(points_radii)
    for idx, item in enumerate(points_radii):
        pos = Vector(item[0])
        rx = item[1]
        ry = item[2] if len(item) > 2 else rx

        if idx == 0:
            tangent = (Vector(points_radii[1][0]) - pos).normalized()
        elif idx == n - 1:
            tangent = (pos - Vector(points_radii[n - 2][0])).normalized()
        else:
            tangent = (Vector(points_radii[idx + 1][0]) - Vector(points_radii[idx - 1][0])).normalized()

        if tangent.length < 1e-6:
            tangent = Vector((0, 0, 1))

        ref = Vector((0, 1, 0)) if abs(tangent.y) < 0.9 else Vector((1, 0, 0))
        binorm = tangent.cross(ref).normalized()
        norm = binorm.cross(tangent).normalized()

        ring = []
        for s in range(segments):
            ang = (s / segments) * 2.0 * math.pi
            offset = norm * (math.cos(ang) * rx) + binorm * (math.sin(ang) * ry)
            ring.append(bm.verts.new(pos + offset))
        rings.append(ring)

    for i in range(len(rings) - 1):
        r0, r1 = rings[i], rings[i + 1]
        for s in range(segments):
            ns = (s + 1) % segments
            bm.faces.new((r0[s], r0[ns], r1[ns], r1[s]))

    if cap_ends:
        bm.faces.new(list(reversed(rings[0])))
        bm.faces.new(rings[-1])

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    link_obj(obj, parent)
    set_smooth(obj)
    if mat:
        assign_mat(obj, mat)
    if uv:
        smart_uv(obj)
    return obj


def select_hierarchy(root_objs):
    bpy.ops.object.select_all(action="DESELECT")
    stack = list(root_objs)
    while stack:
        obj = stack.pop()
        obj.select_set(True)
        for child in obj.children:
            stack.append(child)
    if root_objs:
        bpy.context.view_layer.objects.active = root_objs[0]


def render_turntable_preview(name, focus_center=(0, 0, 1.0), cam_dist=2.8, res=384):
    """Render a quick 2x1 Front + 3/4 Back preview PNG into scratch dir for visual QA."""
    scratch_dir = "/Users/srr11906/.gemini/antigravity/brain/d4244bb1-3603-4723-bcf1-b0dc635afb82/scratch"
    os.makedirs(scratch_dir, exist_ok=True)
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = res
    scene.render.resolution_y = res
    scene.render.film_transparent = False
    if scene.world is None:
        scene.world = bpy.data.worlds.new("PreviewWorld")
    scene.world.use_nodes = True
    nt = scene.world.node_tree
    bg = next((n for n in nt.nodes if n.type == "BACKGROUND"), None)
    if bg:
        # Calibrated neutral desert-to-sky studio dome (avoids Nishita 30x luminance washout)
        tex_coord = nt.nodes.new("ShaderNodeTexCoord")
        sep_xyz = nt.nodes.new("ShaderNodeSeparateXYZ")
        ramp = nt.nodes.new("ShaderNodeValToRGB")
        ramp.color_ramp.elements[0].position = 0.0
        ramp.color_ramp.elements[0].color = (0.28, 0.22, 0.16, 1.0)
        mid = ramp.color_ramp.elements.new(0.50)
        mid.color = (0.58, 0.56, 0.52, 1.0)
        ramp.color_ramp.elements[-1].position = 0.82
        ramp.color_ramp.elements[-1].color = (0.36, 0.50, 0.72, 1.0)
        map_range = nt.nodes.new("ShaderNodeMapRange")
        map_range.inputs["From Min"].default_value = -0.35
        map_range.inputs["From Max"].default_value = 0.65
        nt.links.new(tex_coord.outputs["Generated"], sep_xyz.inputs["Vector"])
        nt.links.new(sep_xyz.outputs["Z"], map_range.inputs["Value"])
        nt.links.new(map_range.outputs["Result"], ramp.inputs["Fac"])
        nt.links.new(ramp.outputs["Color"], bg.inputs["Color"])
        bg.inputs["Strength"].default_value = 0.75
    scene.view_settings.exposure = -0.15

    cam_data = bpy.data.cameras.new("PreviewCam")
    cam_obj = bpy.data.objects.new("PreviewCam", cam_data)
    bpy.context.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    cx, cy, cz = focus_center
    views = [
        ("front", (cx, cy - cam_dist, cz + cam_dist * 0.14)),
        ("back3q", (cx - cam_dist * 0.55, cy + cam_dist * 0.85, cz + cam_dist * 0.25)),
    ]
    out_paths = []
    for vname, loc in views:
        cam_obj.location = loc
        direction = Vector((cx, cy, cz)) - Vector(loc)
        cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        path = os.path.join(scratch_dir, f"preview_{name}_{vname}.png")
        scene.render.filepath = path
        bpy.ops.render.render(write_still=True)
        out_paths.append(path)
    return out_paths


def export_glb(root_objs, filename, apply_modifiers=True, draco=False):
    os.makedirs(ASSET_OUT_DIR, exist_ok=True)
    out_path = os.path.join(ASSET_OUT_DIR, filename)
    select_hierarchy(root_objs)
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=apply_modifiers,
        export_materials="EXPORT",
        export_texcoords=True,
        export_normals=True,
        export_image_format="AUTO",
        export_draco_mesh_compression_enable=draco,
    )
    size_kb = os.path.getsize(out_path) / 1024.0
    print(f"EXPORTED {filename}: {size_kb:.1f} KB -> {out_path}")
    return out_path
