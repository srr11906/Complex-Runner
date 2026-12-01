"""
Build and export Kalki 2898 AD Wasteland & Complex Maglev Vehicles + Road/Blast Barriers:
  - train_high_speed_nose.glb    (2.60W x 3.40H x 22.00L)
  - train_metro_car.glb          (2.60W x 3.40H x 13.50L)
  - train_metro_coach.glb        (2.60W x 3.40H x 13.50L)
  - train_freight_locomotive.glb (2.60W x 3.40H x 11.50L)
  - train_container_wagon.glb    (2.60W x 3.40H x 11.50L)
  - barrier_blast_gate.glb       (3.20W x 3.60H x  0.72L — open 0..1.40m slide arch!)
  - barrier_road_barricade.glb   (2.68W x 1.85H x  0.90L — jumpable!)
  - barrier_container_wall.glb   (2.60W x 3.80H x  0.95L — impassable wall!)

All models grounded at Z = 0, centered on X = 0, Y = 0, facing -Y (+Z in Three.js).
"""

import os
import sys
import math
import bpy
from mathutils import Vector

THIS_DIR = os.path.dirname(os.path.abspath(__file__))
if THIS_DIR not in sys.path:
    sys.path.insert(0, THIS_DIR)

import common as C


def _common_train_mats(prefix, primary_rgb, trim_rgb, rust_rgb=(0.24, 0.12, 0.05), window_rgb=(0.06, 0.78, 0.96), hazard=False):
    hull_alb, hull_rgh, hull_nrm = C.generate_weathered_metal_maps(
        f"{prefix}_Hull", primary_rgb, rust_rgb=rust_rgb, w=256, h=256, seed=hash(prefix) % 997, hazard_band=hazard
    )
    frame_alb, frame_rgh, frame_nrm = C.generate_weathered_metal_maps(
        f"{prefix}_Frame", (0.11, 0.13, 0.15), rust_rgb=(0.16, 0.10, 0.06), w=256, h=256, seed=(hash(prefix) + 7) % 997
    )
    return {
        "hull": C.make_pbr_mat(
            f"{prefix}_PrimaryHull", primary_rgb, metallic=0.62, roughness=0.34,
            color_img=hull_alb, roughness_img=hull_rgh, normal_img=hull_nrm, normal_strength=0.45
        ),
        "trim": C.make_pbr_mat(f"{prefix}_TrimAccent", trim_rgb, metallic=0.72, roughness=0.30),
        "chassis": C.make_pbr_mat(
            f"{prefix}_DarkChassis", (0.11, 0.13, 0.15), metallic=0.74, roughness=0.40,
            color_img=frame_alb, roughness_img=frame_rgh, normal_img=frame_nrm, normal_strength=0.45
        ),
        "roof_deck": C.make_pbr_mat(f"{prefix}_RoofWalk", (0.19, 0.21, 0.23), metallic=0.48, roughness=0.52),
        "glass": C.make_pbr_mat(f"{prefix}_ArmorGlass", (0.04, 0.07, 0.10), metallic=0.85, roughness=0.10),
        "glow": C.make_pbr_mat(
            f"{prefix}_Emissive", window_rgb, metallic=0.1, roughness=0.12,
            emission=window_rgb, emission_strength=1.9
        ),
        "warn": C.make_pbr_mat(
            f"{prefix}_WarnAmber", (1.0, 0.56, 0.06), metallic=0.1, roughness=0.14,
            emission=(1.0, 0.50, 0.04), emission_strength=3.0
        ),
        "headlight": C.make_pbr_mat(
            f"{prefix}_Headlight", (0.95, 0.98, 1.0), metallic=0.0, roughness=0.08,
            emission=(0.90, 0.96, 1.0), emission_strength=4.5
        ),
    }


def _add_maglev_undercarriage(root, length, mats, bogie_xs=(-0.92, 0.92)):
    """Add grounded magnetic repulsor bogies (bottom Z = 0.0 -> 0.44m) cleanly inside width <= 2.48m."""
    # Central spinal torque girder
    C.make_bmesh_box(
        "SpineChassisFrame", (1.88, length * 0.94, 0.34), (0, 0, 0.30),
        bevel=0.025, mat=mats["chassis"], parent=root
    )
    n_pods = 4 if length >= 16.0 else 3
    span = length * 0.72
    for i in range(n_pods):
        py = -span * 0.5 + (i / max(1, n_pods - 1)) * span
        C.make_bmesh_box(
            f"RepulsorPod_{i}", (2.26, 2.15, 0.28), (0, py, 0.14),
            bevel=0.03, mat=mats["chassis"], parent=root
        )
        for sx in bogie_xs:
            C.make_bmesh_box(
                f"MagCoil_{i}_{sx}", (0.28, 1.45, 0.12), (sx, py, 0.08),
                bevel=0.015, mat=mats["glow"], parent=root
            )


def _add_side_windows_and_ribs(root, length, mats, start_y, end_y, z_win=1.98, h_win=0.58, num_windows=6):
    """Add recessed illuminated passenger viewports & armor vertical ribs along both train flanks."""
    usable_l = end_y - start_y
    if num_windows > 0:
        spacing = usable_l / num_windows
        win_l = spacing * 0.62
        for i in range(num_windows):
            wy = start_y + (i + 0.5) * spacing
            for s in (-1, 1):
                C.make_bmesh_box(
                    f"WinFrame_{i}_{s}", (0.06, win_l + 0.12, h_win + 0.12),
                    (s * 1.24, wy, z_win), bevel=0.014, mat=mats["chassis"], parent=root
                )
                C.make_bmesh_box(
                    f"WinGlow_{i}_{s}", (0.04, win_l, h_win),
                    (s * 1.255, wy, z_win), bevel=0.010, mat=mats["glow"], parent=root
                )
    # Structural side armor ribs
    n_ribs = max(4, int(usable_l // 1.9))
    for i in range(n_ribs):
        ry = start_y + (i / max(1, n_ribs - 1)) * usable_l
        for s in (-1, 1):
            C.make_bmesh_box(
                f"ArmorRib_{i}_{s}", (0.12, 0.18, 2.45),
                (s * 1.24, ry, 1.72), bevel=0.02, mat=mats["trim"], parent=root
            )


def _add_roof_walkdeck(root, start_y, end_y, mats):
    """Keep center roof flat and walkable right at Z = 3.40m while framing side HVAC conduits."""
    deck_l = end_y - start_y
    cy = 0.5 * (start_y + end_y)
    C.make_bmesh_box(
        "RoofWalkDeck", (1.62, deck_l, 0.10), (0, cy, 3.35),
        bevel=0.016, mat=mats["roof_deck"], parent=root, uv=True
    )
    for s in (-1, 1):
        C.make_bmesh_box(
            f"RoofSideRail_{s}", (0.14, deck_l * 0.96, 0.14), (s * 0.92, cy, 3.33),
            bevel=0.02, mat=mats["chassis"], parent=root
        )


def build_high_speed_nose():
    """Bullet-nosed Kalki Maglev Engine (2.60W x 3.40H x 22.00L)."""
    C.clear_scene()
    C.ensure_studio_lights()
    mats = _common_train_mats("HSNose", (0.28, 0.34, 0.39), (0.86, 0.42, 0.12), rust_rgb=(0.28, 0.15, 0.06), window_rgb=(0.04, 0.85, 1.0), hazard=True)
    root = C.new_empty("train_high_speed_nose", (0, 0, 0))

    _add_maglev_undercarriage(root, 21.8, mats)

    # Rear/Mid Armored Fuselage (y = -4.2 to +10.95)
    C.make_bmesh_box(
        "FuselageCore", (2.48, 15.20, 2.86), (0, 3.35, 1.88),
        bevel=0.14, bevel_segs=2, mat=mats["hull"], parent=root, uv=True
    )
    # Tapered Aerodynamic Nose Cone Sections toward -Y (front: y = -11.00)
    C.make_bmesh_box(
        "NoseShoulder", (2.34, 4.40, 2.50), (0, -5.80, 1.68),
        rotation=(math.radians(8), 0, 0), bevel=0.22, bevel_segs=3, mat=mats["hull"], parent=root, uv=True
    )
    C.make_bmesh_box(
        "NoseWedge", (2.10, 3.60, 1.65), (0, -8.50, 1.18),
        rotation=(math.radians(15), 0, 0), bevel=0.24, bevel_segs=3, mat=mats["hull"], parent=root, uv=True
    )
    C.make_bmesh_box(
        "NoseRamPlow", (2.38, 1.70, 0.72), (0, -10.12, 0.56),
        rotation=(math.radians(12), 0, 0), bevel=0.06, mat=mats["chassis"], parent=root
    )
    # Copper/Gold Trim Wing Cheeks & Glowing Maglev Side Conduits
    for s in (-1, 1):
        C.make_bmesh_box(
            f"CheekSkirt_{s}", (0.20, 20.4, 0.56), (s * 1.20, 0.30, 0.62),
            bevel=0.03, mat=mats["trim"], parent=root
        )
        C.make_bmesh_box(
            f"HeadlightPod_{s}", (0.34, 0.52, 0.22), (s * 0.78, -10.22, 1.05),
            bevel=0.04, mat=mats["headlight"], parent=root
        )
    # Panoramic Armored Cockpit Canopy Glass + Inner Glow Slit
    C.make_bmesh_box(
        "CockpitCanopy", (1.96, 2.95, 0.88), (0, -6.30, 2.48),
        rotation=(math.radians(18), 0, 0), bevel=0.14, mat=mats["glass"], parent=root
    )
    C.make_bmesh_box(
        "CockpitHudGlow", (1.68, 0.35, 0.22), (0, -7.65, 2.15),
        bevel=0.02, mat=mats["glow"], parent=root
    )
    _add_side_windows_and_ribs(root, 22.0, mats, -3.5, 10.2, num_windows=7)
    _add_roof_walkdeck(root, -4.6, 10.75, mats)
    # Rear gangway bellows at +Y
    C.make_bmesh_box("RearCouplerRing", (2.05, 0.38, 2.48), (0, 10.81, 1.72), bevel=0.04, mat=mats["chassis"], parent=root)

    C.export_glb([root], "train_high_speed_nose.glb", apply_modifiers=True)
    C.render_turntable_preview("train_hs_nose", focus_center=(0, -3.5, 1.7), cam_dist=11.0, res=384)


def build_metro_car(filename="train_metro_car.glb", preview_name="train_metro_car", primary=(0.24, 0.33, 0.38), accent=(0.82, 0.44, 0.14), glow=(0.05, 0.82, 0.96)):
    """Heavy Armored Maglev Car / Complex Coach (2.60W x 3.40H x 13.50L)."""
    C.clear_scene()
    C.ensure_studio_lights()
    mats = _common_train_mats(preview_name, primary, accent, rust_rgb=(0.24, 0.13, 0.06), window_rgb=glow, hazard=False)
    root = C.new_empty(filename.replace(".glb", ""), (0, 0, 0))

    _add_maglev_undercarriage(root, 13.4, mats)
    # Main Beveled Armored Car Shell (exact 2.54 x 13.30 outer span)
    C.make_bmesh_box(
        "CarBodyShell", (2.52, 13.20, 2.86), (0, 0, 1.88),
        bevel=0.14, bevel_segs=2, mat=mats["hull"], parent=root, uv=True
    )
    # Lower Side Skirts & Gangway Ends
    for s in (-1, 1):
        C.make_bmesh_box(
            f"LowerArmorSkirt_{s}", (0.18, 12.80, 0.56), (s * 1.21, 0, 0.62),
            bevel=0.03, mat=mats["chassis"], parent=root
        )
        C.make_bmesh_box(
            f"TrimBand_{s}", (0.08, 13.00, 0.18), (s * 1.27, 0, 1.22),
            bevel=0.015, mat=mats["trim"], parent=root
        )
    for y_end in (-6.62, 6.62):
        C.make_bmesh_box(
            f"EndBulkhead_{y_end:.1f}", (2.14, 0.26, 2.55), (0, y_end, 1.72),
            bevel=0.04, mat=mats["chassis"], parent=root
        )
        C.make_bmesh_box(
            f"EndBeacon_{y_end:.1f}", (0.72, 0.08, 0.16), (0, y_end + (-0.11 if y_end < 0 else 0.11), 2.82),
            bevel=0.01, mat=mats["warn"], parent=root
        )
    _add_side_windows_and_ribs(root, 13.5, mats, -5.8, 5.8, num_windows=6)
    _add_roof_walkdeck(root, -6.55, 6.55, mats)

    C.export_glb([root], filename, apply_modifiers=True)
    C.render_turntable_preview(preview_name, focus_center=(0, 0, 1.7), cam_dist=10.5, res=384)


def build_freight_locomotive():
    """Rugged Kalki Wasteland Armored Raider Locomotive (2.60W x 3.40H x 11.50L)."""
    C.clear_scene()
    C.ensure_studio_lights()
    mats = _common_train_mats("FreightLoco", (0.34, 0.20, 0.12), (0.85, 0.56, 0.16), rust_rgb=(0.40, 0.16, 0.05), window_rgb=(1.0, 0.58, 0.10), hazard=True)
    root = C.new_empty("train_freight_locomotive", (0, 0, 0))

    _add_maglev_undercarriage(root, 11.3, mats)
    # Forward Armored Cab (-Y half) + Sloped Raider Plow
    C.make_bmesh_box(
        "ForwardCab", (2.52, 4.40, 2.90), (0, -2.95, 1.88),
        bevel=0.10, bevel_segs=2, mat=mats["hull"], parent=root, uv=True
    )
    C.make_bmesh_box(
        "RaiderBullPlow", (2.58, 1.45, 0.88), (0, -5.22, 0.70),
        rotation=(math.radians(24), 0, 0), bevel=0.04, mat=mats["chassis"], parent=root
    )
    # Armored Slit Cab Windshield
    C.make_bmesh_box(
        "CabVisorSlit", (2.12, 0.24, 0.44), (0, -5.06, 2.52),
        bevel=0.02, mat=mats["glass"], parent=root
    )
    for sx in (-0.82, 0.82):
        C.make_bmesh_box(
            f"HeadlampLoco_{sx}", (0.32, 0.14, 0.24), (sx, -5.18, 1.32),
            bevel=0.02, mat=mats["headlight"], parent=root
        )
    # Long Rear Engine Generator Carbody (+Y half, top deck matches Z=3.40m)
    C.make_bmesh_box(
        "DieselPlasmaEngineBay", (2.36, 6.75, 2.86), (0, 2.35, 1.88),
        bevel=0.08, mat=mats["hull"], parent=root, uv=True
    )
    # External Radiator Louvers & Side Turbo Manifolds
    for s in (-1, 1):
        C.make_bmesh_box(
            f"EngineRadiator_{s}", (0.14, 4.60, 1.35), (s * 1.20, 2.40, 2.00),
            bevel=0.02, mat=mats["chassis"], parent=root
        )
        for j, ey in enumerate((-0.2, 1.4, 3.0)):
            C.make_lathe(
                f"ExhaustStack_{s}_{j}", [(0.0, 0.0), (0.12, 0.0), (0.14, 0.52), (0.10, 0.56)],
                segments=12, location=(s * 1.06, ey, 2.78), mat=mats["chassis"], parent=root
            )
    _add_roof_walkdeck(root, -4.95, 5.60, mats)
    C.export_glb([root], "train_freight_locomotive.glb", apply_modifiers=True)
    C.render_turntable_preview("train_freight_loco", focus_center=(0, -1.0, 1.7), cam_dist=9.8, res=384)


def build_container_wagon():
    """Corrugated Wasteland Salvage Cargo Container Wagon (2.60W x 3.40H x 11.50L)."""
    C.clear_scene()
    C.ensure_studio_lights()
    mats = _common_train_mats("CargoWagon", (0.20, 0.30, 0.33), (0.80, 0.36, 0.12), rust_rgb=(0.35, 0.16, 0.07), window_rgb=(0.06, 0.85, 0.92), hazard=True)
    root = C.new_empty("train_container_wagon", (0, 0, 0))

    _add_maglev_undercarriage(root, 11.4, mats)
    # Heavy Corner-Cast Iso Container Frame
    C.make_bmesh_box(
        "FlatbedDeck", (2.54, 11.40, 0.32), (0, 0, 0.46),
        bevel=0.03, mat=mats["chassis"], parent=root
    )
    C.make_bmesh_box(
        "CargoContainerBody", (2.44, 10.80, 2.74), (0, 0, 1.98),
        bevel=0.04, mat=mats["hull"], parent=root, uv=True
    )
    # Corrugated Vertical Side Flutes (leaving center roof flat at 3.40m!)
    for i in range(11):
        ry = -4.60 + i * 0.92
        for s in (-1, 1):
            C.make_bmesh_box(
                f"CorrugRib_{i}_{s}", (0.12, 0.24, 2.52), (s * 1.24, ry, 1.96),
                bevel=0.015, mat=mats["hull"], parent=root
            )
    # Structural Orange/Bronze Corner Beams
    for sy in (-5.32, 5.32):
        for sx in (-1.21, 1.21):
            C.make_bmesh_box(
                f"CornerPost_{sx}_{sy}", (0.18, 0.18, 2.90), (sx, sy, 1.94),
                bevel=0.02, mat=mats["trim"], parent=root
            )
    _add_roof_walkdeck(root, -5.50, 5.50, mats)
    C.export_glb([root], "train_container_wagon.glb", apply_modifiers=True)
    C.render_turntable_preview("train_cargo_wagon", focus_center=(0, 0, 1.7), cam_dist=9.5, res=384)


def build_blast_gate():
    """Slide-Under Armored Security Arch Gate (3.20W x 3.60H x 0.72L — OPEN 0..1.40m underneath!)."""
    C.clear_scene()
    C.ensure_studio_lights()
    mats = _common_train_mats("BlastGate", (0.24, 0.27, 0.30), (0.85, 0.35, 0.10), rust_rgb=(0.24, 0.12, 0.06), window_rgb=(0.95, 0.05, 0.04), hazard=False)
    root = C.new_empty("barrier_blast_gate", (0, 0, 0))

    # Left & Right Armored Support Pylons (center opening 2.48m wide!)
    for s in (-1, 1):
        C.make_bmesh_box(
            f"GatePylonBase_{s}", (0.44, 0.72, 0.40), (s * 1.38, 0, 0.20),
            bevel=0.03, mat=mats["chassis"], parent=root
        )
        C.make_bmesh_box(
            f"GatePylonColumn_{s}", (0.34, 0.62, 3.35), (s * 1.40, 0, 1.88),
            bevel=0.03, mat=mats["hull"], parent=root, uv=True
        )
        C.make_bmesh_box(
            f"PylonBeacon_{s}", (0.20, 0.28, 0.24), (s * 1.40, 0, 3.52),
            bevel=0.03, mat=mats["glow"], parent=root
        )
        # Inner red sensor emitter nodes
        for lz in (1.55, 2.25, 2.95):
            C.make_bmesh_box(
                f"EmitterNode_{s}_{lz:.2f}", (0.08, 0.24, 0.16), (s * 1.21, 0, lz),
                bevel=0.01, mat=mats["glow"], parent=root
            )

    # Heavy Upper Blast Door Crossbeam (strictly above Z = 1.42m so sliding underneath clears cleanly!)
    C.make_bmesh_box(
        "BlastHeaderDoor", (2.68, 0.56, 2.08), (0, 0, 2.46),
        bevel=0.04, mat=mats["hull"], parent=root, uv=True
    )
    C.make_bmesh_box(
        "BlastHazardLintel", (2.78, 0.64, 0.28), (0, 0, 1.54),
        bevel=0.025, mat=mats["chassis"], parent=root, uv=True
    )
    C.make_bmesh_box(
        "BlastTopCrown", (3.20, 0.70, 0.28), (0, 0, 3.46),
        bevel=0.03, mat=mats["trim"], parent=root
    )
    # Recessed Crimson Downward Clearance Strip
    C.make_bmesh_box(
        "SlideClearanceStrip", (2.30, 0.20, 0.08), (0, -0.26, 1.42),
        bevel=0.01, mat=mats["warn"], parent=root
    )

    C.export_glb([root], "barrier_blast_gate.glb", apply_modifiers=True)
    C.render_turntable_preview("barrier_blast_gate", focus_center=(0, 0, 1.8), cam_dist=5.4, res=384)


def build_road_barricade():
    """Jumpable Armored Wasteland / Complex Roadblock (2.68W x 1.85H x 0.90L)."""
    C.clear_scene()
    C.ensure_studio_lights()
    mats = _common_train_mats("RoadBlock", (0.34, 0.34, 0.36), (0.88, 0.48, 0.10), rust_rgb=(0.28, 0.16, 0.08), window_rgb=(1.0, 0.45, 0.06), hazard=True)
    root = C.new_empty("barrier_road_barricade", (0, 0, 0))

    # Grounded Jersey Concrete Base (0 .. 0.65m)
    C.make_bmesh_box(
        "JerseyBase", (2.66, 0.88, 0.65), (0, 0, 0.325),
        bevel=0.04, mat=mats["chassis"], parent=root
    )
    # Angled Armored Blast Shield Panel (0.55 .. 1.62m)
    C.make_bmesh_box(
        "ArmorDeflectorShield", (2.56, 0.46, 1.12), (0, 0, 1.08),
        rotation=(math.radians(8), 0, 0), bevel=0.03, mat=mats["hull"], parent=root, uv=True
    )
    # Top Hazard Cross-Bar & Warning Beacons (reaching exact 1.85m top!)
    C.make_bmesh_box(
        "HazardTopRail", (2.68, 0.32, 0.24), (0, 0.05, 1.72),
        bevel=0.025, mat=mats["trim"], parent=root
    )
    for sx in (-1.12, 0.0, 1.12):
        C.make_bmesh_box(
            f"WarningBeacon_{sx:.1f}", (0.22, 0.22, 0.16), (sx, 0.05, 1.77),
            bevel=0.02, mat=mats["warn"], parent=root
        )
    # Forward Gusset Ribs
    for sx in (-0.82, 0.0, 0.82):
        C.make_bmesh_box(
            f"GussetStrut_{sx:.1f}", (0.14, 0.66, 0.92), (sx, -0.08, 0.72),
            rotation=(math.radians(18), 0, 0), bevel=0.02, mat=mats["chassis"], parent=root
        )

    C.export_glb([root], "barrier_road_barricade.glb", apply_modifiers=True)
    C.render_turntable_preview("barrier_road_barricade", focus_center=(0, 0, 0.95), cam_dist=4.2, res=384)


def build_container_wall():
    """Tall Impassable Full-Lane Fortress Barrier Wall (2.60W x 3.80H x 0.95L)."""
    C.clear_scene()
    C.ensure_studio_lights()
    mats = _common_train_mats("WallBarrier", (0.22, 0.24, 0.26), (0.86, 0.22, 0.10), rust_rgb=(0.28, 0.12, 0.06), window_rgb=(0.95, 0.04, 0.03), hazard=True)
    root = C.new_empty("barrier_container_wall", (0, 0, 0))

    C.make_bmesh_box(
        "WallBasePlinth", (2.60, 0.94, 0.45), (0, 0, 0.225),
        bevel=0.04, mat=mats["chassis"], parent=root
    )
    C.make_bmesh_box(
        "FortressWallSlab", (2.52, 0.78, 3.25), (0, 0, 2.02),
        bevel=0.05, mat=mats["hull"], parent=root, uv=True
    )
    # Cross X-Bracing Structural Steel Ribs & Top Crown
    for diag in (-1, 1):
        C.make_bmesh_box(
            f"XBrace_{diag}", (0.20, 0.88, 3.05), (0, 0, 2.00),
            rotation=(0, diag * math.radians(32), 0), bevel=0.02, mat=mats["chassis"], parent=root
        )
    C.make_bmesh_box("WallCrown", (2.60, 0.90, 0.30), (0, 0, 3.65), bevel=0.03, mat=mats["trim"], parent=root)
    # Glowing Red Perimeter Security Bars (signal "NO PASS / SWITCH LANE")
    for vz in (1.10, 2.05, 3.00):
        C.make_bmesh_box(
            f"AlertLaserBar_{vz:.1f}", (2.28, 0.86, 0.10), (0, 0, vz),
            bevel=0.015, mat=mats["glow"], parent=root
        )

    C.export_glb([root], "barrier_container_wall.glb", apply_modifiers=True)
    C.render_turntable_preview("barrier_container_wall", focus_center=(0, 0, 1.9), cam_dist=5.2, res=384)


if __name__ == "__main__":
    build_high_speed_nose()
    build_metro_car("train_metro_car.glb", "train_metro_car", primary=(0.24, 0.33, 0.38), accent=(0.82, 0.44, 0.14), glow=(0.05, 0.82, 0.96))
    build_metro_car("train_metro_coach.glb", "train_metro_coach", primary=(0.76, 0.82, 0.88), accent=(0.14, 0.56, 0.88), glow=(0.15, 0.90, 1.0))
    build_freight_locomotive()
    build_container_wagon()
    build_blast_gate()
    build_road_barricade()
    build_container_wall()
    print("VEHICLES & BARRIERS COMPLETE")
