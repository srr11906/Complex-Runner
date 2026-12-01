"""
Build and export Kalki 2898 AD Sky Landmark, Detailed Wasteland Structures & Complex Paradise Assets:
  Landmark & Wasteland Nodes:
    - env_complex_pyramid.glb
    - env_diesel_generator.glb
    - env_transmission_antenna.glb
    - env_broadcast_tower.glb
    - env_station_hub.glb
    - env_station_lab.glb
  Wasteland Roadside / Track Arches:
    - arch_shanty_bazaar.glb
    - arch_salvage_tower.glb
    - arch_cargo_stack.glb
    - arch_overhead_gantry.glb (tracks X = -6.8..+6.8 & Z < 6.4m 100% open!)
  Complex Utopia Biome:
    - complex_colonnade_arch.glb (tracks X = -6.8..+6.8 & Z < 6.8m 100% open!)
    - complex_elysian_tree.glb
    - complex_cypress_tree.glb
    - complex_cliff_terrace.glb
    - complex_fountain_monument.glb
"""

import os
import sys
import math
import bpy

THIS_DIR = os.path.dirname(os.path.abspath(__file__))
if THIS_DIR not in sys.path:
    sys.path.insert(0, THIS_DIR)

import common as C


def _beam_between(name, p1, p2, thick, mat, parent):
    """Place a beveled structural bar cleanly connecting 3D points p1 -> p2."""
    dx = p2[0] - p1[0]
    dy = p2[1] - p1[1]
    dz = p2[2] - p1[2]
    length = math.sqrt(dx * dx + dy * dy + dz * dz)
    if length < 1e-4:
        return None
    mid = ((p1[0] + p2[0]) * 0.5, (p1[1] + p2[1]) * 0.5, (p1[2] + p2[2]) * 0.5)
    # Orient local Z along (dx, dy, dz)
    rot_y = math.atan2(math.sqrt(dx * dx + dy * dy), dz)
    rot_z = math.atan2(dy, dx)
    # Using sculpt tube for distortion-free angled struts between two arbitrary endpoints
    return C.make_sculpted_tube(
        name,
        [(p1, thick, thick), (mid, thick, thick), (p2, thick, thick)],
        segments=6, mat=mat, parent=parent
    )


def _add_guardrail_rect(prefix, x0, x1, y0, y1, z_base, height, mat, parent, posts_x=3, posts_y=3):
    """Build realistic perimeter safety handrail stanchions + mid & top rails (zero gaps)."""
    corners = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    # Top and mid horizontal rails around all 4 edges
    edges = [((x0, y0), (x1, y0)), ((x1, y0), (x1, y1)), ((x1, y1), (x0, y1)), ((x0, y1), (x0, y0))]
    for ei, ((ax, ay), (bx, by)) in enumerate(edges):
        for rz_frac in (0.52, 1.0):
            rz = z_base + height * rz_frac
            _beam_between(f"{prefix}_Rail_{ei}_{rz_frac:.1f}", (ax, ay, rz), (bx, by, rz), 0.032, mat, parent)
    # Corner + intermediate stanchion posts
    for cx, cy in corners:
        _beam_between(f"{prefix}_PostC_{cx:.1f}_{cy:.1f}", (cx, cy, z_base), (cx, cy, z_base + height), 0.040, mat, parent)
    for i in range(1, posts_x):
        t = i / posts_x
        px = x0 + (x1 - x0) * t
        for yy in (y0, y1):
            _beam_between(f"{prefix}_PostX_{i}_{yy:.1f}", (px, yy, z_base), (px, yy, z_base + height), 0.034, mat, parent)
    for i in range(1, posts_y):
        t = i / posts_y
        py = y0 + (y1 - y0) * t
        for xx in (x0, x1):
            _beam_between(f"{prefix}_PostY_{i}_{xx:.1f}", (xx, py, z_base), (xx, py, z_base + height), 0.034, mat, parent)


def build_complex_pyramid():
    """Massive Inverted Pyramid Sky Citadel (Kalki 2898 AD landmark, ~140W x 100H)."""
    C.clear_scene()
    C.ensure_studio_lights()

    alb, rgh, nrm = C.generate_weathered_metal_maps("ComplexHull", (0.22, 0.25, 0.30), rust_rgb=(0.14, 0.16, 0.20), w=256, h=256, seed=71)
    mats = {
        "dark_hull": C.make_pbr_mat("Pyra_Obsidian", (0.20, 0.23, 0.28), metallic=0.68, roughness=0.35, color_img=alb, roughness_img=rgh, normal_img=nrm, normal_strength=0.4),
        "gold": C.make_pbr_mat("Pyra_GoldTrim", (0.94, 0.72, 0.24), metallic=0.84, roughness=0.22),
        "ivory": C.make_pbr_mat("Pyra_MarbleTop", (0.86, 0.85, 0.80), metallic=0.10, roughness=0.45),
        "flora": C.make_pbr_mat("Pyra_ElysianGreen", (0.16, 0.56, 0.24), metallic=0.0, roughness=0.72),
        "azure": C.make_pbr_mat("Pyra_CoreGlow", (0.12, 0.82, 1.0), metallic=0.1, roughness=0.1, emission=(0.12, 0.82, 1.0), emission_strength=3.6),
    }

    root = C.new_empty("env_complex_pyramid", (0, 0, 0))
    tiers = [
        (-44.0, 8.0, 9.0),
        (-31.0, 22.0, 14.0),
        (-16.0, 42.0, 16.0),
        (1.0, 68.0, 18.0),
        (19.0, 96.0, 18.0),
        (37.0, 128.0, 14.0),
    ]
    for idx, (tz, width, h) in enumerate(tiers):
        C.make_bmesh_box(f"PyramidTier_{idx}", (width, width, h), (0, 0, tz), bevel=1.4, mat=mats["dark_hull"], parent=root, uv=True)
        C.make_bmesh_box(f"TierRim_{idx}", (width * 1.02, width * 1.02, 1.8), (0, 0, tz + h * 0.45), bevel=0.4, mat=mats["gold"], parent=root)
        if idx in (1, 3, 5):
            C.make_bmesh_box(f"GlowBand_{idx}", (width * 1.005, width * 1.005, 1.2), (0, 0, tz - h * 0.30), bevel=0.2, mat=mats["azure"], parent=root)

    for ang in (math.radians(45), math.radians(135), math.radians(225), math.radians(315)):
        C.make_bmesh_box(
            f"Buttress_{ang:.2f}", (6.5, 6.5, 112.0), (26.0 * math.cos(ang), 26.0 * math.sin(ang), -2.0),
            rotation=(-0.44 * math.sin(ang), 0.44 * math.cos(ang), 0), bevel=0.8, mat=mats["gold"], parent=root
        )

    C.make_bmesh_box("TopPlateauDeck", (134.0, 134.0, 4.0), (0, 0, 45.5), bevel=0.8, mat=mats["ivory"], parent=root)
    C.make_bmesh_box("TopGardenPark", (108.0, 108.0, 3.2), (0, 0, 48.2), bevel=0.6, mat=mats["flora"], parent=root)
    C.make_bmesh_box("ApexCitadelPalace", (38.0, 38.0, 14.0), (0, 0, 55.0), bevel=1.5, mat=mats["ivory"], parent=root)
    C.make_bmesh_box("ApexSpireDome", (16.0, 16.0, 18.0), (0, 0, 68.0), bevel=2.0, mat=mats["gold"], parent=root)

    C.make_lathe("BottomPlasmaSpike", [(0.0, -56.0), (7.5, -44.0), (0.0, -34.0)], segments=16, mat=mats["azure"], parent=root)
    C.make_lathe("OrbitalHalo_1", [(46.0, -1.6), (51.0, 0.0), (46.0, 1.6), (43.5, 0.0), (46.0, -1.6)], segments=40, location=(0, 0, -24.0), rotation=(math.radians(6), 0, 0), cap_bottom=False, cap_top=False, mat=mats["gold"], parent=root)
    C.make_lathe("OrbitalHalo_2", [(32.0, -1.2), (36.0, 0.0), (32.0, 1.2), (30.0, 0.0), (32.0, -1.2)], segments=36, location=(0, 0, -36.0), rotation=(math.radians(-8), 0, 0), cap_bottom=False, cap_top=False, mat=mats["azure"], parent=root)

    C.export_glb([root], "env_complex_pyramid.glb", apply_modifiers=True)
    C.render_turntable_preview("world_complex_pyramid", focus_center=(0, 0, 2.0), cam_dist=185.0, res=384)


def _wasteland_mats():
    rust_alb, rust_rgh, rust_nrm = C.generate_weathered_metal_maps("WastelandRust", (0.44, 0.25, 0.15), rust_rgb=(0.38, 0.16, 0.06), w=256, h=256, seed=51)
    steel_alb, steel_rgh, steel_nrm = C.generate_weathered_metal_maps("WastelandSteel", (0.24, 0.27, 0.30), rust_rgb=(0.30, 0.15, 0.07), w=256, h=256, seed=53)
    conc_alb, conc_rgh, conc_nrm = C.generate_weathered_metal_maps("WastelandMudPlaster", (0.58, 0.44, 0.30), rust_rgb=(0.42, 0.28, 0.16), w=256, h=256, seed=57)
    return {
        "rust": C.make_pbr_mat("WL_Rust", (0.44, 0.25, 0.15), metallic=0.62, roughness=0.46, color_img=rust_alb, roughness_img=rust_rgh, normal_img=rust_nrm, normal_strength=0.45),
        "steel": C.make_pbr_mat("WL_Steel", (0.24, 0.27, 0.30), metallic=0.72, roughness=0.40, color_img=steel_alb, roughness_img=steel_rgh, normal_img=steel_nrm, normal_strength=0.45),
        "dark": C.make_pbr_mat("WL_DarkIron", (0.11, 0.12, 0.14), metallic=0.78, roughness=0.42),
        "mud": C.make_pbr_mat("WL_MudBrick", (0.58, 0.44, 0.30), metallic=0.02, roughness=0.86, color_img=conc_alb, normal_img=conc_nrm, normal_strength=0.50),
        "amber": C.make_pbr_mat("WL_AmberGlow", (1.0, 0.56, 0.08), metallic=0.05, roughness=0.12, emission=(1.0, 0.52, 0.06), emission_strength=2.2),
        "cyan": C.make_pbr_mat("WL_CyanGlow", (0.06, 0.85, 1.0), metallic=0.05, roughness=0.12, emission=(0.06, 0.85, 1.0), emission_strength=2.2),
        "red": C.make_pbr_mat("WL_BeaconRed", (0.95, 0.05, 0.04), metallic=0.0, roughness=0.15, emission=(0.95, 0.05, 0.04), emission_strength=2.0),
        "ivory": C.make_pbr_mat("Lab_White", (0.76, 0.78, 0.82), metallic=0.38, roughness=0.34),
        "teal": C.make_pbr_mat("Cargo_Teal", (0.14, 0.36, 0.40), metallic=0.58, roughness=0.44),
        "copper": C.make_pbr_mat("WL_Copper", (0.72, 0.38, 0.16), metallic=0.76, roughness=0.32),
    }


def build_wasteland_nodes():
    """Export detailed architectural Diesel Generator, Lattice Antennas, Broadcast Tower, Maglev Hub & Lab."""
    # 1. Heavy Industrial Diesel Turbine Generator (`env_diesel_generator.glb`)
    C.clear_scene(); C.ensure_studio_lights(); W = _wasteland_mats()
    root = C.new_empty("env_diesel_generator", (0, 0, 0))
    C.make_bmesh_box("GenSkidBase", (5.2, 6.8, 0.48), (0, 0, 0.24), bevel=0.06, mat=W["dark"], parent=root)
    C.make_bmesh_box("GenMainBody", (4.0, 5.4, 2.55), (0, 0, 1.72), bevel=0.10, mat=W["rust"], parent=root, uv=True)
    C.make_bmesh_box("GenUpperCowling", (3.2, 4.4, 0.55), (0, 0.2, 3.25), bevel=0.08, mat=W["steel"], parent=root)
    for ry in (-2.0, 0.0, 2.0):
        C.make_bmesh_box(f"GenRib_{ry}", (4.35, 0.28, 2.70), (0, ry, 1.78), bevel=0.03, mat=W["dark"], parent=root)
    # Side Louvered Radiator Grille Fins
    for rz in (1.1, 1.5, 1.9, 2.3):
        C.make_bmesh_box(f"GenLouverL_{rz}", (0.18, 1.8, 0.18), (-2.06, -0.8, rz), rotation=(0, math.radians(24), 0), bevel=0.02, mat=W["dark"], parent=root)
        C.make_bmesh_box(f"GenLouverR_{rz}", (0.18, 1.8, 0.18), (2.06, -0.8, rz), rotation=(0, math.radians(-24), 0), bevel=0.02, mat=W["dark"], parent=root)
    # Cylindrical Coolant Drum + Twin Exhaust Stacks + Protective Reactor Cage
    C.make_lathe("GenCoolantDrum", [(0.0, -1.8), (0.58, -1.75), (0.58, 1.75), (0.0, 1.8)], segments=16, location=(0, 0.5, 3.65), rotation=(math.radians(90), 0, 0), mat=W["teal"], parent=root)
    for sx in (-1.35, 1.35):
        C.make_lathe(f"GenStack_{sx}", [(0.0, 2.9), (0.28, 2.9), (0.24, 4.45), (0.34, 4.55), (0.0, 4.60)], segments=12, location=(sx, 1.65, 0), mat=W["dark"], parent=root)
    C.make_bmesh_box("GenCoreWindow", (2.4, 0.18, 1.1), (0, -2.72, 1.75), bevel=0.03, mat=W["amber"], parent=root)
    for bx in (-0.8, 0.0, 0.8):
        C.make_bmesh_box(f"GenGrilleBar_{bx}", (0.10, 0.24, 1.25), (bx, -2.76, 1.75), bevel=0.01, mat=W["dark"], parent=root)
    C.export_glb([root], "env_diesel_generator.glb", apply_modifiers=True)

    # 2. Open-Lattice Transmission Antenna Mast (`env_transmission_antenna.glb`)
    C.clear_scene(); C.ensure_studio_lights(); W = _wasteland_mats()
    root = C.new_empty("env_transmission_antenna", (0, 0, 0))
    C.make_bmesh_box("AntPlinth", (3.4, 3.4, 0.65), (0, 0, 0.325), bevel=0.06, mat=W["dark"], parent=root)
    C.make_bmesh_box("AntRelayShelter", (2.2, 2.2, 1.8), (0, 0, 1.55), bevel=0.06, mat=W["rust"], parent=root, uv=True)
    # 4 Battered Steel Truss Legs (1.0m -> 0.28m radius across 5 tiers up to 14.5m)
    tiers = [(0.6, 1.25), (4.0, 0.95), (7.5, 0.68), (11.0, 0.45), (14.4, 0.24)]
    signs = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
    for ti in range(len(tiers) - 1):
        z0, r0 = tiers[ti]
        z1, r1 = tiers[ti + 1]
        for ci, (sx, sy) in enumerate(signs):
            p0 = (sx * r0, sy * r0, z0)
            p1 = (sx * r1, sy * r1, z1)
            _beam_between(f"AntLeg_{ti}_{ci}", p0, p1, 0.09, W["steel"], root)
            nsx, nsy = signs[(ci + 1) % 4]
            np0 = (nsx * r0, nsy * r0, z0)
            np1 = (nsx * r1, nsy * r1, z1)
            _beam_between(f"AntCollar_{ti}_{ci}", p1, np1, 0.055, W["dark"], root)
            _beam_between(f"AntDiagA_{ti}_{ci}", p0, np1, 0.040, W["rust"], root)
            _beam_between(f"AntDiagB_{ti}_{ci}", np0, p1, 0.040, W["rust"], root)
    C.make_bmesh_box("AntTopDeck", (1.6, 1.6, 0.22), (0, 0, 11.1), bevel=0.03, mat=W["dark"], parent=root)
    for dy, dz, rot_z in ((-0.75, 11.4, 0), (0.75, 8.8, math.radians(150))):
        C.make_lathe(f"AntDish_{dy}", [(0.0, -0.28), (1.15, 0.18), (1.22, 0.26), (0.0, -0.20)], segments=18, location=(0, dy, dz), rotation=(math.radians(68), 0, rot_z), mat=W["ivory"], parent=root)
    C.make_lathe("AntBeacon", [(0.0, 14.4), (0.22, 14.65), (0.0, 14.95)], segments=10, mat=W["red"], parent=root)
    C.export_glb([root], "env_transmission_antenna.glb", apply_modifiers=True)

    # 3. High-Output Lattice Broadcast Tower (`env_broadcast_tower.glb`)
    C.clear_scene(); C.ensure_studio_lights(); W = _wasteland_mats()
    root = C.new_empty("env_broadcast_tower", (0, 0, 0))
    C.make_bmesh_box("TowerBunker", (4.6, 4.6, 2.2), (0, 0, 1.1), bevel=0.10, mat=W["rust"], parent=root, uv=True)
    C.make_bmesh_box("TowerDoorGlow", (1.6, 0.2, 1.4), (0, -2.28, 1.0), bevel=0.02, mat=W["amber"], parent=root)
    bt_tiers = [(2.1, 1.65), (6.0, 1.28), (10.0, 0.92), (14.0, 0.58), (17.5, 0.30)]
    for ti in range(len(bt_tiers) - 1):
        z0, r0 = bt_tiers[ti]
        z1, r1 = bt_tiers[ti + 1]
        for ci, (sx, sy) in enumerate(signs):
            p0, p1 = (sx * r0, sy * r0, z0), (sx * r1, sy * r1, z1)
            _beam_between(f"BtLeg_{ti}_{ci}", p0, p1, 0.11, W["steel"], root)
            nsx, nsy = signs[(ci + 1) % 4]
            _beam_between(f"BtCollar_{ti}_{ci}", p1, (nsx * r1, nsy * r1, z1), 0.06, W["dark"], root)
            _beam_between(f"BtDiag_{ti}_{ci}", p0, (nsx * r1, nsy * r1, z1), 0.045, W["rust"], root)
    C.make_bmesh_box("BtControlDeck", (3.2, 3.2, 0.32), (0, 0, 10.0), bevel=0.04, mat=W["dark"], parent=root)
    _add_guardrail_rect("BtDeckRail", -1.5, 1.5, -1.5, 1.5, 10.16, 0.72, W["steel"], root, posts_x=2, posts_y=2)
    for rz, rr in ((7.6, 1.45), (12.2, 1.15), (15.4, 0.85)):
        C.make_lathe(f"BroadcastRing_{rz}", [(rr - 0.14, -0.14), (rr, 0.0), (rr - 0.14, 0.14), (rr - 0.24, 0.0), (rr - 0.14, -0.14)], segments=22, location=(0, 0, rz), cap_bottom=False, cap_top=False, mat=W["cyan"], parent=root)
    C.make_lathe("BroadcastTip", [(0.0, 17.5), (0.28, 17.75), (0.0, 18.0)], segments=10, mat=W["red"], parent=root)
    C.export_glb([root], "env_broadcast_tower.glb", apply_modifiers=True)

    # 4. Kalki Maglev Sector Station Hub (`env_station_hub.glb`, 11.2W x 8.05H x 14.2D)
    C.clear_scene(); C.ensure_studio_lights(); W = _wasteland_mats()
    root = C.new_empty("env_station_hub", (0, 0, 0))
    C.make_bmesh_box("HubFoundation", (11.2, 14.2, 0.65), (0, 0, 0.325), bevel=0.06, mat=W["dark"], parent=root)
    C.make_bmesh_box("HubHall", (9.0, 12.4, 5.1), (0, 0, 3.15), bevel=0.14, mat=W["rust"], parent=root, uv=True)
    # 5 Heavy Angled External Exoskeleton Flying Buttresses along both long walls
    for ry in (-5.0, -2.5, 0.0, 2.5, 5.0):
        for sx in (-1, 1):
            _beam_between(f"HubButtress_{sx}_{ry:.1f}", (sx * 5.25, ry, 0.55), (sx * 4.55, ry, 5.75), 0.24, W["dark"], root)
            C.make_bmesh_box(f"HubPilaster_{sx}_{ry:.1f}", (0.45, 0.52, 5.3), (sx * 4.65, ry, 3.2), bevel=0.04, mat=W["steel"], parent=root)
    # Recessed Clerestory Ribbon Windows + Vertical Structural Mullions on BOTH long sides
    for sx in (-1, 1):
        C.make_bmesh_box(f"HubWindowBayGlow_{sx}", (0.14, 10.6, 1.05), (sx * 4.48, 0, 4.30), bevel=0.02, mat=W["amber"], parent=root)
        C.make_bmesh_box(f"HubWindowSill_{sx}", (0.36, 11.2, 0.18), (sx * 4.62, 0, 3.72), bevel=0.02, mat=W["steel"], parent=root)
        C.make_bmesh_box(f"HubSideConduit_{sx}", (0.28, 11.8, 0.28), (sx * 4.62, 0, 1.55), bevel=0.03, mat=W["copper"], parent=root)
        for my in (-4.0, -3.0, -2.0, -1.0, 0.0, 1.0, 2.0, 3.0, 4.0):
            C.make_bmesh_box(f"HubMullion_{sx}_{my:.0f}", (0.22, 0.14, 1.15), (sx * 4.54, my, 4.30), bevel=0.01, mat=W["dark"], parent=root)
    # Deep Recessed Front Hangar Portal + Armored Double Sliding Blast Doors + Overhang Canopy
    C.make_bmesh_box("HubEntryFrame", (4.6, 0.70, 3.7), (0, -6.28, 2.45), bevel=0.05, mat=W["dark"], parent=root)
    C.make_bmesh_box("HubBlastDoorInnerGlow", (3.6, 0.16, 2.95), (0, -6.62, 2.15), bevel=0.02, mat=W["amber"], parent=root)
    for ds in (-1.08, 1.08):
        C.make_bmesh_box(f"HubBlastWing_{ds}", (1.38, 0.24, 2.85), (ds, -6.66, 2.15), bevel=0.03, mat=W["steel"], parent=root)
    C.make_bmesh_box("HubEntryCanopy", (5.8, 2.1, 0.28), (0, -6.95, 4.45), rotation=(math.radians(-6), 0, 0), bevel=0.04, mat=W["steel"], parent=root)
    for rs in (-2.2, 2.2):
        _beam_between(f"HubCanopyRod_{rs}", (rs, -6.2, 5.75), (rs, -7.7, 4.55), 0.055, W["dark"], root)
    # Multi-tier Stepped Roof Deck + Cooling Fans + Back Utility Cylinders
    C.make_bmesh_box("HubRoofCanopy", (10.8, 13.8, 0.56), (0, 0, 6.02), bevel=0.08, mat=W["steel"], parent=root, uv=True)
    C.make_bmesh_box("HubUpperDeck", (7.6, 10.2, 0.85), (0, 0, 6.72), bevel=0.08, mat=W["dark"], parent=root)
    _add_guardrail_rect("HubRoofRail", -5.1, 5.1, -6.5, 6.5, 6.30, 0.65, W["steel"], root, posts_x=4, posts_y=5)
    C.make_bmesh_box("HubNeonSign", (7.2, 0.35, 0.68), (0, -6.55, 5.20), bevel=0.04, mat=W["cyan"], parent=root)
    for sx in (-2.6, 0.0, 2.6):
        C.make_lathe(f"HubFanHousing_{sx}", [(0.88, 7.12), (1.06, 7.15), (1.06, 7.95), (0.88, 8.02), (0.88, 7.12)], segments=16, location=(sx, 0, 0), cap_bottom=False, cap_top=False, mat=W["steel"], parent=root)
        C.make_lathe(f"HubFanHub_{sx}", [(0.0, 7.15), (0.35, 7.15), (0.28, 7.82), (0.0, 7.85)], segments=12, location=(sx, 0, 0), mat=W["amber"], parent=root)
    for px in (-2.2, 2.2):
        C.make_lathe(f"HubBackTank_{px}", [(0.0, 0.65), (0.65, 0.72), (0.65, 4.6), (0.0, 4.9)], segments=14, location=(px, 6.55, 0), mat=W["teal"], parent=root)
    C.export_glb([root], "env_station_hub.glb", apply_modifiers=True)

    # 5. Elysian Bio-Research Lab (`env_station_lab.glb`, 10.7W x 10.4H x 12.2D)
    C.clear_scene(); C.ensure_studio_lights(); W = _wasteland_mats()
    root = C.new_empty("env_station_lab", (0, 0, 0))
    C.make_bmesh_box("LabDeck", (9.8, 12.2, 0.7), (0, 0, 0.35), bevel=0.08, mat=W["dark"], parent=root)
    C.make_bmesh_box("LabCore", (8.2, 10.6, 4.8), (0, 0, 3.0), bevel=0.22, mat=W["ivory"], parent=root, uv=True)
    for rz in (1.7, 3.3, 4.7):
        C.make_bmesh_box(f"LabBand_{rz}", (8.6, 11.0, 0.22), (0, 0, rz), bevel=0.03, mat=W["dark"], parent=root)
    # Airlock Vestibule on Front Wall + Twin Coolant Silos with Roof Pipes
    C.make_bmesh_box("LabAirlock", (3.6, 1.4, 3.2), (0, -5.6, 2.25), bevel=0.12, mat=W["steel"], parent=root)
    C.make_bmesh_box("LabAirlockGlow", (2.2, 0.18, 2.2), (0, -6.28, 2.15), bevel=0.02, mat=W["cyan"], parent=root)
    for s in (-1, 1):
        C.make_lathe(f"CoolantTank_{s}", [(0.0, 0.65), (0.85, 0.72), (0.85, 4.6), (0.0, 4.95)], segments=16, location=(s * 4.5, 2.2, 0), mat=W["steel"], parent=root)
        _beam_between(f"CoolantElbow_{s}", (s * 4.5, 2.2, 4.85), (s * 2.4, 2.2, 5.45), 0.22, W["copper"], root)
    C.make_lathe("LabBioDome", [(0.0, 5.2), (3.8, 5.4), (3.2, 7.2), (1.8, 8.2), (0.0, 8.4)], segments=24, mat=W["steel"], parent=root)
    for rib_ang in (0, 45, 90, 135):
        C.make_bmesh_box(f"LabDomeRib_{rib_ang}", (0.28, 7.9, 3.2), (0, 0, 6.7), rotation=(0, 0, math.radians(rib_ang)), bevel=0.04, mat=W["dark"], parent=root)
    C.make_lathe("LabSpire", [(0.0, 8.2), (0.28, 8.3), (0.14, 10.2), (0.0, 10.4)], segments=10, mat=W["cyan"], parent=root)
    C.make_bmesh_box("LabViewport", (6.8, 10.85, 0.85), (0, 0, 3.2), bevel=0.04, mat=W["cyan"], parent=root)
    C.export_glb([root], "env_station_lab.glb", apply_modifiers=True)

    # 6. Multi-Tier Scrap Market Bazaar (`arch_shanty_bazaar.glb` — zero floating parts, deep architecture!)
    C.clear_scene(); C.ensure_studio_lights(); W = _wasteland_mats()
    root = C.new_empty("arch_shanty_bazaar", (0, 0, 0))
    C.make_bmesh_box("BazaarPlinth", (7.6, 8.8, 0.45), (0, 0, 0.225), bevel=0.05, mat=W["dark"], parent=root)
    # Ground Adobe + Exposed Steel Corner Frame Columns + Horizontal Ledger Beams
    C.make_bmesh_box("MudGroundHouse", (6.3, 7.4, 3.45), (-0.1, 0.15, 2.15), bevel=0.10, mat=W["mud"], parent=root, uv=True)
    for cx in (-3.22, 3.02):
        for cy in (-3.50, 0.15, 3.80):
            C.make_bmesh_box(f"BazaarCol_{cx:.1f}_{cy:.1f}", (0.36, 0.36, 3.60), (cx, cy, 2.20), bevel=0.03, mat=W["dark"], parent=root)
    # Recessed Market Stall Bay + Rolled-up Corrugated Shutter + Serving Counter + Supply Crates
    C.make_bmesh_box("ShopStallFrame", (4.5, 0.55, 2.3), (-0.4, -3.52, 1.58), bevel=0.04, mat=W["dark"], parent=root)
    C.make_bmesh_box("ShopWarmInterior", (3.9, 0.16, 1.80), (-0.4, -3.62, 1.55), bevel=0.02, mat=W["amber"], parent=root)
    C.make_bmesh_box("ShopShutterRolled", (4.0, 0.30, 0.48), (-0.4, -3.72, 2.42), bevel=0.04, mat=W["steel"], parent=root)
    C.make_bmesh_box("ShopCounterLedge", (4.6, 0.95, 0.22), (-0.4, -3.96, 1.05), bevel=0.03, mat=W["steel"], parent=root)
    C.make_bmesh_box("CrateStackGround", (1.25, 1.15, 0.95), (2.45, -2.95, 0.92), bevel=0.04, mat=W["rust"], parent=root, uv=True)
    # Back Wall Exposed Conduit Pipe Bundle & Junction Locker (so back view is rich too!)
    C.make_bmesh_box("BackFuseBox", (1.4, 0.42, 1.5), (-1.4, 3.85, 1.6), bevel=0.04, mat=W["steel"], parent=root)
    for px in (0.6, 1.1, 1.6):
        _beam_between(f"BackConduit_{px}", (px, 3.90, 0.45), (px, 3.90, 5.8), 0.085, W["copper"], root)
    # Corrugated Teal Canopy Awning with Diagonal Iron Support Struts back into Wall
    C.make_bmesh_box("BazaarAwning", (7.3, 2.8, 0.14), (0, -4.35, 3.05), rotation=(math.radians(16), 0, 0), bevel=0.02, mat=W["teal"], parent=root)
    for sx in (-2.6, 0.0, 2.6):
        _beam_between(f"AwningStrut_{sx}", (sx, -3.55, 2.15), (sx, -5.25, 2.85), 0.05, W["dark"], root)
    # Exterior Steel Staircase + Stringer Beams climbing cleanly on right flank (+X)
    _beam_between("StairStringer", (3.55, -2.55, 0.45), (3.55, 1.45, 3.85), 0.075, W["dark"], root)
    _beam_between("StairHandrail", (3.88, -2.55, 1.25), (3.88, 1.45, 4.65), 0.035, W["steel"], root)
    for st in range(7):
        C.make_bmesh_box(f"StairStep_{st}", (0.95, 0.56, 0.16), (3.50, -2.25 + st * 0.58, 0.65 + st * 0.50), bevel=0.02, mat=W["steel"], parent=root)
    # Cantilevered Corrugated 2nd-Story Shack + Full-Wrap Catwalk Deck & Safety Guardrail!
    C.make_bmesh_box("UpperBalconyDeck", (6.2, 7.8, 0.24), (0.0, 0.0, 3.88), bevel=0.03, mat=W["dark"], parent=root)
    _add_guardrail_rect("UpperBalconyRail", -3.05, 3.05, -3.80, 3.70, 4.00, 0.72, W["steel"], root, posts_x=3, posts_y=4)
    C.make_bmesh_box("ShantySecondStory", (5.1, 5.4, 2.55), (-0.45, 0.55, 5.15), bevel=0.08, mat=W["rust"], parent=root, uv=True)
    for wy in (-1.2, 0.4, 2.0):
        C.make_bmesh_box(f"ShackCorrugRib_{wy}", (5.28, 0.16, 2.45), (-0.45, wy, 5.15), bevel=0.01, mat=W["dark"], parent=root)
    C.make_bmesh_box("UpperWindowGlow", (2.6, 0.16, 0.85), (-0.45, -2.12, 5.25), bevel=0.02, mat=W["cyan"], parent=root)
    C.make_bmesh_box("UpperWindowShutterTop", (2.75, 0.65, 0.12), (-0.45, -2.42, 5.82), rotation=(math.radians(-28), 0, 0), bevel=0.02, mat=W["teal"], parent=root)
    # Wall-Mounted AC Condenser BOLTED FLUSH to +X Wall with L-Brackets & Copper Pipe (zero float!)
    C.make_bmesh_box("WallACPod", (0.78, 1.05, 0.78), (2.42, 0.4, 4.90), bevel=0.04, mat=W["ivory"], parent=root)
    for bsy in (0.05, 0.75):
        _beam_between(f"ACBracket_{bsy}", (2.05, bsy, 4.25), (2.75, bsy, 4.52), 0.045, W["dark"], root)
    _beam_between("ACCopperPipe", (2.42, 0.90, 5.10), (2.05, 1.35, 6.25), 0.04, W["copper"], root)
    # Rooftop 4-Legged Steel Water Cistern + Tilted Solar Array + Antenna Mast
    C.make_bmesh_box("ShantyRoofCap", (5.6, 5.9, 0.22), (-0.45, 0.55, 6.48), bevel=0.03, mat=W["steel"], parent=root)
    for tx in (0.35, 1.45):
        for ty in (0.85, 1.95):
            _beam_between(f"TankLeg_{tx}_{ty}", (tx, ty, 6.50), (tx, ty, 7.12), 0.05, W["dark"], root)
    C.make_lathe("WaterTank", [(0.0, 6.95), (0.82, 7.0), (0.82, 7.90), (0.0, 8.05)], segments=16, location=(0.90, 1.40, 0), mat=W["steel"], parent=root)
    C.make_bmesh_box("SolarRoofArray", (2.8, 2.0, 0.14), (-1.45, -0.45, 6.92), rotation=(math.radians(22), 0, 0), bevel=0.02, mat=W["dark"], parent=root)
    _beam_between("SolarLeg", (-1.45, -0.95, 6.50), (-1.45, -0.95, 6.76), 0.06, W["steel"], root)
    for lx in (-2.2, -0.4, 1.4):
        C.make_lathe(f"Lantern_{lx}", [(0.0, 2.25), (0.18, 2.45), (0.0, 2.65)], segments=10, location=(lx, -4.15, 0), mat=W["amber"], parent=root)
    C.export_glb([root], "arch_shanty_bazaar.glb", apply_modifiers=True)
    C.render_turntable_preview("world_shanty_bazaar", focus_center=(0, 0, 3.6), cam_dist=12.0, res=384)

    # 7. Detailed Salvage Watchtower (`arch_salvage_tower.glb`, 6.2W x 14.5H x 8.0D)
    C.clear_scene(); C.ensure_studio_lights(); W = _wasteland_mats()
    root = C.new_empty("arch_salvage_tower", (0, 0, 0))
    C.make_bmesh_box("TowerConcreteBase", (6.0, 6.0, 0.65), (0, 0, 0.325), bevel=0.08, mat=W["dark"], parent=root)
    for sx in (-2.05, 2.05):
        for sy in (-2.05, 2.05):
            _beam_between(f"StrutLeg_{sx}_{sy}", (sx, sy, 0.60), (sx * 0.88, sy * 0.88, 10.6), 0.18, W["dark"], root)
    # Full X-bracing on ALL 4 sides of lower & mid bays + vertical safety ladder
    for diag in (-1, 1):
        _beam_between(f"LBraceF_{diag}", (-2.0, -2.05, 0.8), (2.0, -2.05, 5.4), 0.065, W["steel"], root) if diag == 1 else _beam_between(f"LBraceF_{diag}", (2.0, -2.05, 0.8), (-2.0, -2.05, 5.4), 0.065, W["steel"], root)
        _beam_between(f"LBraceB_{diag}", (-2.0, 2.05, 0.8), (2.0, 2.05, 5.4), 0.065, W["steel"], root) if diag == 1 else _beam_between(f"LBraceB_{diag}", (2.0, 2.05, 0.8), (-2.0, 2.05, 5.4), 0.065, W["steel"], root)
        _beam_between(f"LBraceL_{diag}", (-2.05, -2.0, 0.8), (-2.05, 2.0, 5.4), 0.065, W["steel"], root) if diag == 1 else _beam_between(f"LBraceL_{diag}", (-2.05, 2.0, 0.8), (-2.05, -2.0, 5.4), 0.065, W["steel"], root)
        _beam_between(f"LBraceR_{diag}", (2.05, -2.0, 0.8), (2.05, 2.0, 5.4), 0.065, W["steel"], root) if diag == 1 else _beam_between(f"LBraceR_{diag}", (2.05, 2.0, 0.8), (2.05, -2.0, 5.4), 0.065, W["steel"], root)
    C.make_bmesh_box("MidPlatform", (6.1, 6.1, 0.42), (0, 0, 5.5), bevel=0.05, mat=W["steel"], parent=root)
    _add_guardrail_rect("MidRail", -2.95, 2.95, -2.95, 2.95, 5.71, 0.85, W["dark"], root, posts_x=3, posts_y=3)
    C.make_bmesh_box("MidContainerBay", (3.8, 4.2, 2.55), (0, 0, 6.98), bevel=0.08, mat=W["teal"], parent=root, uv=True)
    C.make_lathe("MidFuelDrum", [(0.0, 5.72), (0.52, 5.75), (0.52, 7.15), (0.0, 7.20)], segments=12, location=(-2.35, -1.5, 0), mat=W["rust"], parent=root)
    C.make_bmesh_box("UpperCatwalk", (5.9, 5.9, 0.35), (0, 0, 8.85), bevel=0.04, mat=W["dark"], parent=root)
    _add_guardrail_rect("UpperRail", -2.85, 2.85, -2.85, 2.85, 9.02, 0.85, W["steel"], root, posts_x=3, posts_y=3)
    # Caged Access Ladder climbing Front-Left corner up to z=9.0m
    for ls in (-2.45, -1.95):
        _beam_between(f"LadderRail_{ls}", (ls, -2.80, 0.65), (ls, -2.80, 9.5), 0.032, W["steel"], root)
    for lz_i in range(16):
        lz = 1.0 + lz_i * 0.52
        _beam_between(f"LadderRung_{lz_i}", (-2.45, -2.80, lz), (-1.95, -2.80, lz), 0.022, W["steel"], root)
    # Watch Cabin + Sloped Roof Overhang + Mullioned Windows + Hoist Crane Jib
    C.make_bmesh_box("WatchCabin", (4.5, 4.5, 3.1), (0, 0, 10.6), bevel=0.10, mat=W["rust"], parent=root, uv=True)
    C.make_bmesh_box("CabinBeacon", (3.8, 4.68, 0.72), (0, 0, 11.15), bevel=0.04, mat=W["amber"], parent=root)
    for mx in (-1.1, 0.0, 1.1):
        C.make_bmesh_box(f"CabinMullionF_{mx}", (0.14, 4.74, 0.82), (mx, 0, 11.15), bevel=0.01, mat=W["dark"], parent=root)
    C.make_bmesh_box("WatchRoof", (5.3, 5.3, 0.38), (0, 0, 12.35), bevel=0.05, mat=W["steel"], parent=root)
    _beam_between("CraneMainBoom", (1.2, 1.0, 12.6), (1.2, -4.6, 14.0), 0.24, W["steel"], root)
    _beam_between("CraneStayRod", (1.2, 1.2, 13.7), (1.2, -4.4, 14.05), 0.06, W["dark"], root)
    _beam_between("CraneHoistCable", (1.2, -4.5, 13.95), (1.2, -4.5, 11.2), 0.03, W["dark"], root)
    C.make_lathe("CraneBeacon", [(0.0, 14.05), (0.24, 14.25), (0.0, 14.46)], segments=10, location=(1.2, -4.6, 0), mat=W["red"], parent=root)
    C.export_glb([root], "arch_salvage_tower.glb", apply_modifiers=True)

    # 8. Corrugated ISO Freight Container Yard (`arch_cargo_stack.glb`, 6.1W x 6.2H x 8.4D)
    C.clear_scene(); C.ensure_studio_lights(); W = _wasteland_mats()
    root = C.new_empty("arch_cargo_stack", (0, 0, 0))
    def build_container(tag, pos, rot_z, mat_body):
        grp = C.new_empty(tag, pos, parent=root)
        grp.rotation_euler = (0, 0, rot_z)
        C.make_bmesh_box(f"{tag}_Shell", (2.55, 7.6, 3.05), (0, 0, 0), bevel=0.05, mat=mat_body, parent=grp, uv=True)
        # Corrugated side ribs & top stiffeners
        for ry in (-3.0, -2.25, -1.5, -0.75, 0.0, 0.75, 1.5, 2.25, 3.0):
            C.make_bmesh_box(f"{tag}_Corrug_{ry:.2f}", (2.68, 0.16, 2.75), (0, ry, 0), bevel=0.015, mat=mat_body, parent=grp)
        # End double cargo doors + vertical cam locking bars + 8 ISO twistlock corner posts
        for sx in (-1.26, 1.26):
            for sz in (-1.45, 1.45):
                C.make_bmesh_box(f"{tag}_EdgeFrame_{sx}_{sz}", (0.14, 7.72, 0.14), (sx, 0, sz), bevel=0.02, mat=W["dark"], parent=grp)
        for lx in (-0.42, 0.42):
            _beam_between(f"{tag}_DoorCam_{lx}", (lx, -3.86, -1.35), (lx, -3.86, 1.35), 0.036, W["steel"], grp)
        return grp

    build_container("CargoBotRust", (-1.45, 0, 1.55), 0.0, W["rust"])
    build_container("CargoBotTeal", (1.45, 0, 1.55), 0.0, W["teal"])
    build_container("CargoTopSteel", (0.28, 0.15, 4.65), math.radians(8), W["steel"])
    # Heavy Steel Support Cradle + Ground Access Ladder + Spotlights
    C.make_bmesh_box("StackSpotlight", (1.6, 0.35, 0.48), (0.3, -3.9, 5.90), bevel=0.03, mat=W["amber"], parent=root)
    C.make_bmesh_box("StackSideSign", (0.18, 3.4, 0.90), (-2.82, 0.8, 2.15), bevel=0.02, mat=W["cyan"], parent=root)
    for ls in (-2.76, -2.30):
        _beam_between(f"CargoLadder_{ls}", (ls, -1.8, 0.0), (ls, -1.8, 6.1), 0.035, W["steel"], root)
    for lr in range(11):
        _beam_between(f"CargoRung_{lr}", (-2.76, -1.8, 0.5 + lr * 0.52), (-2.30, -1.8, 0.5 + lr * 0.52), 0.022, W["steel"], root)
    C.export_glb([root], "arch_cargo_stack.glb", apply_modifiers=True)

    # 9. Overhead Lattice Track Gantry (`arch_overhead_gantry.glb` — 100% OPEN track span X = -6.8..+6.8 & Z < 6.4m!)
    C.clear_scene(); C.ensure_studio_lights(); W = _wasteland_mats()
    root = C.new_empty("arch_overhead_gantry", (0, 0, 0))
    for s in (-1, 1):
        C.make_bmesh_box(f"GantryFoot_{s}", (1.8, 2.4, 0.7), (s * 7.6, 0, 0.35), bevel=0.06, mat=W["dark"], parent=root)
        C.make_bmesh_box(f"GantryLeg_{s}", (1.1, 1.6, 8.6), (s * 7.6, 0, 4.5), bevel=0.06, mat=W["steel"], parent=root, uv=True)
    C.make_bmesh_box("GantryTrussUpper", (16.4, 1.7, 0.42), (0, 0, 8.55), bevel=0.04, mat=W["rust"], parent=root)
    C.make_bmesh_box("GantryTrussLower", (16.4, 1.7, 0.42), (0, 0, 7.05), bevel=0.04, mat=W["rust"], parent=root)
    for gx in (-6.0, -4.0, -2.0, 0.0, 2.0, 4.0, 6.0):
        _beam_between(f"GantryWebV_{gx:.0f}", (gx, -0.75, 7.1), (gx, -0.75, 8.5), 0.08, W["dark"], root)
        _beam_between(f"GantryWebD_{gx:.0f}", (gx, -0.75, 7.1), (gx + 1.8 if gx < 6 else gx - 1.8, -0.75, 8.5), 0.06, W["steel"], root)
    for lx in (-3.0, 0.0, 3.0):
        C.make_bmesh_box(f"LaneSignal_{lx:.0f}", (1.1, 0.35, 0.55), (lx, -1.0, 7.8), bevel=0.04, mat=W["amber"], parent=root)
    C.export_glb([root], "arch_overhead_gantry.glb", apply_modifiers=True)
    C.render_turntable_preview("world_gantry", focus_center=(0, 0, 4.5), cam_dist=16.5, res=384)


def build_complex_biome():
    """Export Complex Utopia Architecture & Elysian Gardens (Colonnade, Trees, Cliff Terrace, Fountain)."""
    C.clear_scene(); C.ensure_studio_lights()
    m_marble = C.make_pbr_mat("Cx_Marble", (0.95, 0.94, 0.91), metallic=0.08, roughness=0.30)
    m_gold = C.make_pbr_mat("Cx_Gold", (1.0, 0.74, 0.14), metallic=0.86, roughness=0.20)
    m_cyan = C.make_pbr_mat("Cx_Aqua", (0.05, 0.92, 1.0), metallic=0.1, roughness=0.10, emission=(0.05, 0.92, 1.0), emission_strength=3.0)

    # 1. Complex Colonnade Arch (`complex_colonnade_arch.glb` — OPEN X = -6.8..+6.8 & Z < 6.8m!)
    root = C.new_empty("complex_colonnade_arch", (0, 0, 0))
    for s in (-1, 1):
        C.make_bmesh_box(f"CxPillarPlinth_{s}", (2.2, 2.8, 1.0), (s * 7.8, 0, 0.5), bevel=0.08, mat=m_gold, parent=root)
        C.make_lathe(f"CxColumn_{s}", [(0.0, 0.9), (0.82, 1.0), (0.72, 8.6), (0.88, 9.2), (0.0, 9.3)], segments=18, location=(s * 7.8, 0, 0), mat=m_marble, parent=root)
        C.make_lathe(f"CxColumnRing_{s}", [(0.76, -0.15), (0.88, 0.0), (0.76, 0.15), (0.68, 0.0), (0.76, -0.15)], segments=20, location=(s * 7.8, 0, 4.5), cap_bottom=False, cap_top=False, mat=m_cyan, parent=root)
        C.make_lathe(f"CxColumnRingTop_{s}", [(0.80, -0.12), (0.94, 0.0), (0.80, 0.12), (0.70, 0.0), (0.80, -0.12)], segments=20, location=(s * 7.8, 0, 8.6), cap_bottom=False, cap_top=False, mat=m_gold, parent=root)
    C.make_bmesh_box("CxArchitrave", (17.2, 2.6, 1.9), (0, 0, 9.8), bevel=0.14, mat=m_marble, parent=root)
    C.make_bmesh_box("CxCorniceGold", (17.8, 2.9, 0.55), (0, 0, 10.95), bevel=0.06, mat=m_gold, parent=root)
    C.make_bmesh_box("CxArchAquaLine", (13.6, 2.7, 0.28), (0, 0, 9.2), bevel=0.04, mat=m_cyan, parent=root)
    C.export_glb([root], "complex_colonnade_arch.glb", apply_modifiers=True)
    C.render_turntable_preview("world_cx_colonnade", focus_center=(0, 0, 5.5), cam_dist=18.0, res=384)

    # 2. Complex Elysian Canopy Tree (`complex_elysian_tree.glb`)
    C.clear_scene(); C.ensure_studio_lights()
    m_bark = C.make_pbr_mat("Cx_Bark2", (0.36, 0.24, 0.14), metallic=0.0, roughness=0.86)
    m_leaf1 = C.make_pbr_mat("Cx_LushLeaf2", (0.08, 0.72, 0.28), metallic=0.0, roughness=0.62)
    root = C.new_empty("complex_elysian_tree", (0, 0, 0))
    C.make_sculpted_tube("TrunkMain", [((0, 0, 0), 0.52, 0.52), ((0.18, -0.1, 2.2), 0.36, 0.36), ((-0.1, 0.1, 4.4), 0.24, 0.24)], segments=12, mat=m_bark, parent=root)
    for idx, (cx, cy, cz, rad, h) in enumerate(((0, 0, 5.6, 2.5, 2.2), (-1.4, 0.6, 4.7, 1.7, 1.5), (1.5, -0.5, 4.9, 1.8, 1.6), (0.3, 1.2, 6.4, 1.5, 1.4))):
        C.make_lathe(f"CanopyCloud_{idx}", [(0.0, -h * 0.5), (rad * 0.85, -h * 0.25), (rad, 0.1 * h), (rad * 0.65, h * 0.48), (0.0, h * 0.58)], segments=16, location=(cx, cy, cz), mat=m_leaf1, parent=root)
    C.export_glb([root], "complex_elysian_tree.glb", apply_modifiers=True)

    # 3. Complex Cypress Spire Tree (`complex_cypress_tree.glb`)
    C.clear_scene(); C.ensure_studio_lights()
    m_bark = C.make_pbr_mat("Cx_Bark3", (0.34, 0.22, 0.13), metallic=0.0, roughness=0.86)
    m_leaf2 = C.make_pbr_mat("Cx_Cypress3", (0.06, 0.58, 0.24), metallic=0.0, roughness=0.66)
    root = C.new_empty("complex_cypress_tree", (0, 0, 0))
    C.make_lathe("CypTrunk", [(0.0, 0.0), (0.30, 0.0), (0.18, 2.0), (0.0, 2.2)], segments=10, mat=m_bark, parent=root)
    C.make_lathe("CypFoliage", [(0.0, 1.4), (1.15, 2.2), (1.05, 4.5), (0.65, 7.2), (0.22, 8.8), (0.0, 9.2)], segments=16, mat=m_leaf2, parent=root)
    C.export_glb([root], "complex_cypress_tree.glb", apply_modifiers=True)

    # 4. Complex Hanging Waterfall Terrace (`complex_cliff_terrace.glb`)
    C.clear_scene(); C.ensure_studio_lights()
    m_marble = C.make_pbr_mat("Cx_Marble4", (0.95, 0.94, 0.91), metallic=0.08, roughness=0.30)
    m_gold = C.make_pbr_mat("Cx_Gold4", (1.0, 0.74, 0.14), metallic=0.86, roughness=0.20)
    m_leaf1 = C.make_pbr_mat("Cx_Moss4", (0.10, 0.74, 0.30), metallic=0.0, roughness=0.62)
    m_water = C.make_pbr_mat("Cx_Water4", (0.10, 0.90, 1.0), metallic=0.1, roughness=0.08, emission=(0.10, 0.82, 1.0), emission_strength=2.2, alpha=0.84)
    root = C.new_empty("complex_cliff_terrace", (0, 0, 0))
    C.make_bmesh_box("CliffWallMass", (12.8, 17.4, 15.0), (0, 0, 7.5), bevel=0.35, mat=m_marble, parent=root)
    for ay in (-5.5, 0.0, 5.5):
        C.make_bmesh_box(f"CliffPilaster_{ay}", (13.3, 1.1, 14.8), (0, ay, 7.4), bevel=0.08, mat=m_marble, parent=root)
    for tz, tw in ((4.5, 14.0), (10.0, 13.6), (15.0, 13.8)):
        C.make_bmesh_box(f"TerraceLedge_{tz:.0f}", (tw, 17.8, 0.7), (0, 0, tz), bevel=0.08, mat=m_gold, parent=root)
        C.make_bmesh_box(f"TerraceMoss_{tz:.0f}", (tw * 0.95, 17.2, 0.55), (0, 0, tz + 0.5), bevel=0.08, mat=m_leaf1, parent=root)
    C.make_bmesh_box("WaterfallCurtain", (4.2, 0.45, 14.8), (0, -9.0, 7.5), bevel=0.06, mat=m_water, parent=root)
    C.export_glb([root], "complex_cliff_terrace.glb", apply_modifiers=True)

    # 5. Complex Fountain Monument (`complex_fountain_monument.glb`)
    C.clear_scene(); C.ensure_studio_lights()
    m_marble = C.make_pbr_mat("Cx_Marble5", (0.95, 0.94, 0.91), metallic=0.08, roughness=0.30)
    m_gold = C.make_pbr_mat("Cx_Gold5", (1.0, 0.74, 0.14), metallic=0.86, roughness=0.20)
    m_water = C.make_pbr_mat("Cx_Water5", (0.10, 0.90, 1.0), metallic=0.1, roughness=0.08, emission=(0.10, 0.82, 1.0), emission_strength=2.4, alpha=0.86)
    root = C.new_empty("complex_fountain_monument", (0, 0, 0))
    C.make_lathe("BasinOuter", [(0.0, 0.0), (2.7, 0.0), (2.8, 0.7), (2.4, 0.85), (0.0, 0.4)], segments=24, mat=m_marble, parent=root)
    C.make_lathe("BasinWater", [(0.0, 0.65), (2.35, 0.65), (0.0, 0.68)], segments=20, mat=m_water, parent=root)
    C.make_lathe("CenterLotusPillar", [(0.0, 0.4), (0.65, 0.5), (0.45, 3.2), (1.45, 3.8), (0.35, 4.4), (0.0, 6.2)], segments=20, mat=m_gold, parent=root)
    C.make_lathe("JetSpray", [(0.0, 3.8), (0.32, 4.2), (0.18, 6.5), (0.0, 6.5)], segments=14, mat=m_water, parent=root)
    C.export_glb([root], "complex_fountain_monument.glb", apply_modifiers=True)
    C.render_turntable_preview("world_cx_fountain", focus_center=(0, 0, 3.2), cam_dist=8.5, res=384)


if __name__ == "__main__":
    build_complex_pyramid()
    build_wasteland_nodes()
    build_complex_biome()
    print("WASTELAND & COMPLEX WORLDS COMPLETE")
