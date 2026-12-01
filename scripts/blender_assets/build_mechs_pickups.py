"""
Build and export Kalki 2898 AD Enemy Harvester Mechs, Pickups, Complex Unit Coin & Bounty Vessels:
  - robot_security_patrol.glb (Articulated Apex Harvester Sentinel Mech)
  - robot_quadruped_scout.glb (Quadruped Complex Hunter Drone)
  - collectible_unit_coin.glb (Octagonal Complex Unit Credit Coin)
  - pickup_magnet_orb.glb     (Electromagnetic Flux Coil Core)
  - pickup_battery_cell.glb   (Plasma Fuel Battery Cell)
  - pickup_shield_bubble.glb  (Hex Holographic Force Shield)
  - pickup_multiplier_star.glb(Golden Chakra Star Multiplier)
  - pickup_harpoon_spear.glb  (High-Tech Grapple Harpoon)
  - bounty_scavenger_skiff.glb
  - bounty_smuggler_speeder.glb
  - bounty_rogue_droid.glb
  - bounty_enforcer_boss.glb
  - bounty_stash_crate.glb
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


def build_robot_security_patrol():
    """Articulated Complex Harvester Sentinel Mech (height ~2.40m, width ~1.65m, grounded Z=0)."""
    C.clear_scene()
    C.ensure_studio_lights()

    ivory_alb, ivory_rgh, ivory_nrm = C.generate_weathered_metal_maps(
        "HarvesterArmor", (0.78, 0.80, 0.82), rust_rgb=(0.35, 0.36, 0.38), w=256, h=256, seed=41
    )
    frame_alb, frame_rgh, frame_nrm = C.generate_weathered_metal_maps(
        "HarvesterFrame", (0.12, 0.14, 0.17), rust_rgb=(0.20, 0.14, 0.10), w=256, h=256, seed=43
    )
    mats = {
        "ivory": C.make_pbr_mat(
            "Mech_IvoryCarapace", (0.78, 0.80, 0.82), metallic=0.45, roughness=0.30,
            color_img=ivory_alb, roughness_img=ivory_rgh, normal_img=ivory_nrm, normal_strength=0.45
        ),
        "dark": C.make_pbr_mat(
            "Mech_DarkTiFrame", (0.12, 0.14, 0.17), metallic=0.78, roughness=0.34,
            color_img=frame_alb, roughness_img=frame_rgh, normal_img=frame_nrm, normal_strength=0.4
        ),
        "trim": C.make_pbr_mat("Mech_CopperAccent", (0.84, 0.34, 0.10), metallic=0.72, roughness=0.28),
        "crimson": C.make_pbr_mat(
            "Mech_CrimsonCore", (0.96, 0.05, 0.03), metallic=0.1, roughness=0.12,
            emission=(0.96, 0.05, 0.03), emission_strength=2.2
        ),
        "visor": C.make_pbr_mat("Mech_VisorGlass", (0.04, 0.05, 0.08), metallic=0.88, roughness=0.10),
    }

    root = C.new_empty("robot_security_patrol", (0, 0, 0))
    hips = C.new_empty("hips", (0, 0, 1.06), parent=root)

    # Heavy Pelvis Chassis
    C.make_bmesh_box("PelvisBlock", (0.64, 0.46, 0.24), (0, 0, 0.02), bevel=0.04, mat=mats["dark"], parent=hips)
    C.make_bmesh_box("PelvisCodGuard", (0.28, 0.40, 0.30), (0, -0.10, -0.04), bevel=0.03, mat=mats["ivory"], parent=hips, uv=True)

    # Torso + Vacuum Plasma Core
    torso = C.new_empty("torso", (0, 0, 0.16), parent=hips)
    C.make_bmesh_box("TorsoSpine", (0.58, 0.44, 0.54), (0, 0.04, 0.28), bevel=0.04, mat=mats["dark"], parent=torso)
    C.make_bmesh_box("ChestShell", (0.86, 0.56, 0.48), (0, -0.02, 0.42), bevel=0.06, mat=mats["ivory"], parent=torso, uv=True)
    # Recessed Crimson Vacuum Intake Core (facing forward cleanly at y = -0.32!)
    vc = C.new_empty("vacuumCore", (0, -0.31, 0.40), parent=torso)
    C.make_lathe(
        "VacuumTurbineRing", [(0.11, -0.03), (0.17, -0.02), (0.17, 0.03), (0.11, 0.04), (0.11, -0.03)],
        segments=20, rotation=(math.radians(90), 0, 0), cap_bottom=False, cap_top=False, mat=mats["dark"], parent=vc
    )
    C.make_lathe(
        "VacuumGlowDisc", [(0.0, -0.015), (0.125, 0.0), (0.0, 0.015)],
        segments=18, location=(0, -0.025, 0), rotation=(math.radians(90), 0, 0), mat=mats["crimson"], parent=vc
    )
    # Dorsal Turbine Jetpack Fins
    for s in (-1, 1):
        C.make_bmesh_box(
            f"JetpackPod_{s}", (0.22, 0.24, 0.52), (s * 0.24, 0.30, 0.44),
            rotation=(math.radians(-10), s * math.radians(-8), 0), bevel=0.03, mat=mats["dark"], parent=torso
        )
        C.make_bmesh_box(
            f"PauldronShield_{s}", (0.34, 0.42, 0.32), (s * 0.56, 0.0, 0.58),
            rotation=(0, s * math.radians(-18), 0), bevel=0.04, mat=mats["ivory"], parent=torso, uv=True
        )

    # Angular Hunter Head
    head = C.new_empty("head", (0, -0.04, 0.72), parent=torso)
    C.make_bmesh_box("MechHelmCore", (0.34, 0.38, 0.30), (0, 0, 0.14), bevel=0.05, mat=mats["ivory"], parent=head, uv=True)
    C.make_bmesh_box("MechVisorBand", (0.32, 0.12, 0.11), (0, -0.17, 0.15), bevel=0.02, mat=mats["visor"], parent=head)
    C.make_bmesh_box("MechCyclopsEye", (0.24, 0.04, 0.045), (0, -0.225, 0.15), bevel=0.008, mat=mats["crimson"], parent=head)
    for s in (-1, 1):
        C.make_bmesh_box(
            f"HeadFin_{s}", (0.04, 0.18, 0.26), (s * 0.17, 0.06, 0.24),
            rotation=(math.radians(18), s * math.radians(-12), 0), bevel=0.008, mat=mats["trim"], parent=head
        )

    # Articulated Arms + Wrist Plasma Cannons
    for aname, sx in (("leftArm", -0.66), ("rightArm", 0.66)):
        arm = C.new_empty(aname, (sx, 0, 0.54), parent=torso)
        C.make_lathe("UpperArmCol", [(0.0, -0.34), (0.11, -0.32), (0.13, 0.02), (0.0, 0.04)], segments=16, mat=mats["dark"], parent=arm)
        C.make_bmesh_box("ForearmGauntlet", (0.24, 0.26, 0.40), (0, -0.06, -0.50), bevel=0.03, mat=mats["ivory"], parent=arm, uv=True)
        C.make_bmesh_box("PlasmaBar", (0.06, 0.20, 0.22), ((0.12 if sx > 0 else -0.12), -0.12, -0.54), bevel=0.01, mat=mats["crimson"], parent=arm)
        C.make_bmesh_box("MechClawHand", (0.18, 0.22, 0.16), (0, -0.06, -0.76), bevel=0.02, mat=mats["dark"], parent=arm)

    # Heavy Armored Legs Grounded at Z = 0.0
    for lname, cname, lx in (("leftLeg", "leftCalf", -0.26), ("rightLeg", "rightCalf", 0.26)):
        leg = C.new_empty(lname, (lx, 0, -0.06), parent=hips)
        C.make_bmesh_box(f"{lname}_Thigh", (0.24, 0.28, 0.48), (0, 0, -0.22), bevel=0.03, mat=mats["ivory"], parent=leg, uv=True)
        calf = C.new_empty(cname, (0, 0, -0.48), parent=leg)
        C.make_bmesh_box(f"{cname}_KneePad", (0.20, 0.12, 0.18), (0, -0.13, 0.02), bevel=0.02, mat=mats["trim"], parent=calf)
        C.make_bmesh_box(f"{cname}_Shin", (0.20, 0.24, 0.44), (0, 0.02, -0.24), bevel=0.03, mat=mats["dark"], parent=calf)
        C.make_bmesh_box(f"{cname}_FootClaw", (0.26, 0.44, 0.14), (0, -0.06, -0.45), bevel=0.03, mat=mats["ivory"], parent=calf)

    C.export_glb([root], "robot_security_patrol.glb", apply_modifiers=True)
    C.render_turntable_preview("robot_patrol", focus_center=(0, 0, 1.20), cam_dist=3.8, res=384)


def build_robot_quadruped_scout():
    """Spider/Quadruped Complex Mini Hunter Drone (1.10W x 0.90H, grounded at Z=0)."""
    C.clear_scene()
    C.ensure_studio_lights()
    mats = {
        "shell": C.make_pbr_mat("Scout_Ivory", (0.76, 0.78, 0.80), metallic=0.48, roughness=0.28),
        "dark": C.make_pbr_mat("Scout_DarkFrame", (0.13, 0.15, 0.18), metallic=0.76, roughness=0.36),
        "eye": C.make_pbr_mat("Scout_EyeGlow", (1.0, 0.16, 0.08), metallic=0.1, roughness=0.1, emission=(1.0, 0.16, 0.08), emission_strength=4.5),
    }
    root = C.new_empty("robot_quadruped_scout", (0, 0, 0))
    C.make_lathe("ScoutHull", [(0.0, 0.34), (0.36, 0.36), (0.42, 0.56), (0.30, 0.78), (0.0, 0.84)], segments=24, mat=mats["shell"], parent=root, uv=True)
    C.make_bmesh_box("ScoutVisor", (0.38, 0.16, 0.16), (0, -0.36, 0.58), bevel=0.03, mat=mats["dark"], parent=root)
    C.make_lathe("ScoutEye", [(0.0, -0.02), (0.08, 0.0), (0.0, 0.02)], segments=16, location=(0, -0.44, 0.58), rotation=(math.radians(90), 0, 0), mat=mats["eye"], parent=root)
    for sx in (-1, 1):
        for sy in (-1, 1):
            C.make_lathe(f"KneeCap_{sx}_{sy}", [(0.0, -0.06), (0.065, 0.0), (0.0, 0.06)], segments=12, location=(sx * 0.48, sy * 0.42, 0.62), mat=mats["shell"], parent=root)
            C.make_sculpted_tube(
                f"SpiderLeg_{sx}_{sy}",
                [
                    ((sx * 0.24, sy * 0.22, 0.48), 0.06, 0.06),
                    ((sx * 0.48, sy * 0.42, 0.62), 0.055, 0.055),
                    ((sx * 0.54, sy * 0.48, 0.04), 0.045, 0.045),
                ],
                segments=10, mat=mats["dark"], parent=root
            )
            C.make_bmesh_box(f"FootPad_{sx}_{sy}", (0.14, 0.14, 0.06), (sx * 0.54, sy * 0.48, 0.03), bevel=0.015, mat=mats["shell"], parent=root)
    C.export_glb([root], "robot_quadruped_scout.glb", apply_modifiers=True)
    C.render_turntable_preview("robot_quadruped", focus_center=(0, 0, 0.45), cam_dist=2.2, res=320)


def build_collectibles():
    """Export all 6 collectibles: Unit Coin, Magnet, Battery, Shield, Multiplier, Harpoon."""
    # 1. Complex Unit Coin
    C.clear_scene()
    C.ensure_studio_lights()
    gold_alb, gold_rgh, gold_nrm = C.generate_weathered_metal_maps("UnitCoin", (0.98, 0.74, 0.16), rust_rgb=(0.68, 0.44, 0.08), w=128, h=128, seed=101)
    m_gold = C.make_pbr_mat("Coin_GoldRim", (0.98, 0.74, 0.16), metallic=0.82, roughness=0.22, color_img=gold_alb, roughness_img=gold_rgh, normal_img=gold_nrm, normal_strength=0.4)
    m_core = C.make_pbr_mat("Coin_DarkCore", (0.09, 0.11, 0.14), metallic=0.72, roughness=0.35)
    m_glow = C.make_pbr_mat("Coin_AmberGlow", (1.0, 0.72, 0.12), metallic=0.1, roughness=0.1, emission=(1.0, 0.66, 0.08), emission_strength=3.2)

    root = C.new_empty("collectible_unit_coin", (0, 0, 0))
    # Octagonal Outer Gold Rim + Dark Recessed Inner Medallion (Facing cleanly -Y -> +Z in Three.js!)
    C.make_lathe("CoinOctRim", [(0.34, -0.075), (0.44, -0.065), (0.44, 0.065), (0.34, 0.075), (0.34, -0.075)], segments=8, rotation=(math.radians(90), math.radians(22.5), 0), cap_bottom=False, cap_top=False, mat=m_gold, parent=root, uv=True)
    C.make_lathe("CoinInnerDisc", [(0.0, -0.044), (0.35, -0.042), (0.35, 0.042), (0.0, 0.044)], segments=8, rotation=(math.radians(90), math.radians(22.5), 0), mat=m_core, parent=root)
    # Embossed Symmetric Inverted-Pyramid Complex Emblem on both faces!
    for sy in (-0.056, 0.056):
        C.make_bmesh_box(f"UnitPyramidTop_{sy}", (0.30, 0.024, 0.065), (0, sy, 0.085), bevel=0.008, mat=m_glow, parent=root)
        C.make_bmesh_box(f"UnitPyramidMid_{sy}", (0.19, 0.024, 0.065), (0, sy, 0.0), bevel=0.008, mat=m_glow, parent=root)
        C.make_bmesh_box(f"UnitPyramidTip_{sy}", (0.09, 0.024, 0.065), (0, sy, -0.085), bevel=0.008, mat=m_glow, parent=root)
    C.export_glb([root], "collectible_unit_coin.glb", apply_modifiers=True)
    C.render_turntable_preview("collectible_coin", focus_center=(0, 0, 0), cam_dist=1.45, res=320)

    # 2. Magnet Orb (Unmistakable Crimson U-Horseshoe Magnet with Chrome Tips & Electric Cyan Flux Arc)
    C.clear_scene()
    C.ensure_studio_lights()
    m_mag = C.make_pbr_mat("Mag_Crimson", (0.94, 0.10, 0.12), metallic=0.45, roughness=0.24, emission=(0.75, 0.06, 0.06), emission_strength=0.65)
    m_tip = C.make_pbr_mat("Mag_Silver", (0.92, 0.94, 0.98), metallic=0.88, roughness=0.16, emission=(0.7, 0.78, 0.85), emission_strength=0.35)
    m_copper = C.make_pbr_mat("Mag_Copper", (0.88, 0.45, 0.12), metallic=0.78, roughness=0.25)
    m_arc = C.make_pbr_mat("Mag_CyanFlux", (0.02, 0.92, 1.0), metallic=0.05, roughness=0.1, emission=(0.02, 0.92, 1.0), emission_strength=2.8)
    root = C.new_empty("pickup_magnet_orb", (0, 0, 0))
    # Thick bold inverted-U Horseshoe Magnet facing cleanly forward (silky smooth 11-pt arc!)
    C.make_sculpted_tube(
        "HorseshoeArc",
        [((-0.34, 0, -0.18), 0.115, 0.115), ((-0.34, 0, 0.02), 0.115, 0.115),
         ((-0.33, 0, 0.20), 0.115, 0.115), ((-0.25, 0, 0.34), 0.115, 0.115),
         ((-0.13, 0, 0.42), 0.115, 0.115), ((0.0, 0, 0.445), 0.115, 0.115),
         ((0.13, 0, 0.42), 0.115, 0.115), ((0.25, 0, 0.34), 0.115, 0.115),
         ((0.33, 0, 0.20), 0.115, 0.115), ((0.34, 0, 0.02), 0.115, 0.115), ((0.34, 0, -0.18), 0.115, 0.115)],
        segments=24, mat=m_mag, parent=root
    )
    for sx in (-0.34, 0.34):
        C.make_bmesh_box(f"MagCoilBand_{sx}", (0.26, 0.26, 0.10), (sx, 0, -0.10), bevel=0.02, mat=m_copper, parent=root)
        C.make_bmesh_box(f"MagPoleTip_{sx}", (0.24, 0.24, 0.22), (sx, 0, -0.28), bevel=0.03, mat=m_tip, parent=root)
        C.make_lathe(f"MagPoleSpark_{sx}", [(0.0, -0.06), (0.09, 0.0), (0.0, 0.06)], segments=14, location=(sx, 0, -0.40), mat=m_arc, parent=root)
    # Crackling Cyan Energy Arc connecting the N/S magnet tips!
    C.make_sculpted_tube(
        "FluxLightningArc",
        [((-0.28, 0, -0.32), 0.04, 0.04), ((-0.12, 0.04, -0.42), 0.055, 0.055), ((0.0, -0.02, -0.36), 0.06, 0.06), ((0.14, 0.03, -0.43), 0.055, 0.055), ((0.28, 0, -0.32), 0.04, 0.04)],
        segments=12, mat=m_arc, parent=root
    )
    C.make_lathe("MagOuterRing", [(0.54, -0.025), (0.58, 0.0), (0.54, 0.025), (0.50, 0.0), (0.54, -0.025)], segments=40, rotation=(math.radians(25), math.radians(-18), 0), cap_bottom=False, cap_top=False, mat=m_arc, parent=root)
    C.export_glb([root], "pickup_magnet_orb.glb", apply_modifiers=True)

    # 3. Twin-Rocket Jetpack Powerup (`pickup_battery_cell.glb` — instant JETPACK silhouette!)
    C.clear_scene()
    C.ensure_studio_lights()
    m_cap = C.make_pbr_mat("Jp_GoldShroud", (0.98, 0.68, 0.14), metallic=0.72, roughness=0.24, emission=(0.75, 0.45, 0.05), emission_strength=0.45)
    m_body = C.make_pbr_mat("Jp_Titanium", (0.76, 0.80, 0.86), metallic=0.80, roughness=0.22)
    m_red = C.make_pbr_mat("Jp_Crimson", (0.92, 0.16, 0.10), metallic=0.55, roughness=0.28)
    m_jet = C.make_pbr_mat("Jp_CyanFlame", (0.05, 0.92, 1.0), metallic=0.0, roughness=0.1, emission=(0.05, 0.92, 1.0), emission_strength=2.8, alpha=0.90)
    m_core = C.make_pbr_mat("Jp_AmberCore", (1.0, 0.68, 0.12), metallic=0.0, roughness=0.1, emission=(1.0, 0.60, 0.08), emission_strength=2.5)
    root = C.new_empty("pickup_battery_cell", (0, 0, 0))
    for sx in (-0.25, 0.25):
        C.make_lathe(f"RocketBody_{sx}", [(0.0, -0.22), (0.17, -0.20), (0.18, 0.22), (0.16, 0.26), (0.0, 0.28)], segments=24, location=(sx, 0, 0.02), mat=m_body, parent=root)
        C.make_lathe(f"RocketNose_{sx}", [(0.0, 0.25), (0.175, 0.26), (0.10, 0.44), (0.0, 0.52)], segments=24, location=(sx, 0, 0.02), mat=m_cap, parent=root)
        C.make_lathe(f"RocketBand_{sx}", [(0.182, 0.0), (0.195, 0.02), (0.195, 0.10), (0.182, 0.12)], segments=22, location=(sx, 0, 0.0), mat=m_red, parent=root)
        C.make_lathe(f"RocketNozzle_{sx}", [(0.08, -0.32), (0.14, -0.30), (0.10, -0.20), (0.08, -0.32)], segments=18, location=(sx, 0, 0.02), cap_bottom=False, cap_top=False, mat=m_red, parent=root)
        C.make_lathe(f"RocketFlameOuter_{sx}", [(0.002, -0.66), (0.125, -0.30), (0.0, -0.29)], segments=16, location=(sx, 0, 0.02), cap_bottom=False, mat=m_jet, parent=root)
        C.make_lathe(f"RocketFlameInner_{sx}", [(0.002, -0.52), (0.065, -0.30), (0.0, -0.29)], segments=12, location=(sx, 0, 0.02), cap_bottom=False, mat=m_core, parent=root)
    C.make_bmesh_box("JetpackHarnessBridge", (0.48, 0.22, 0.28), (0, -0.02, 0.06), bevel=0.04, mat=m_red, parent=root)
    C.make_bmesh_box("JetpackTelemetryBar", (0.24, 0.25, 0.08), (0, -0.02, 0.08), bevel=0.015, mat=m_jet, parent=root)
    for sx in (-0.42, 0.42):
        C.make_bmesh_box(f"JetWing_{sx}", (0.16, 0.06, 0.34), (sx, 0, -0.06), rotation=(0, (0.35 if sx > 0 else -0.35), 0), bevel=0.02, mat=m_cap, parent=root)
    C.export_glb([root], "pickup_battery_cell.glb", apply_modifiers=True)

    # 4. Defense Shield (Sci-Fi Kalki Aegis Kite Buckler + Nested Neon Chevrons — NO medical cross!)
    C.clear_scene()
    C.ensure_studio_lights()
    m_frame = C.make_pbr_mat("Shd_Silver", (0.86, 0.90, 0.96), metallic=0.85, roughness=0.20, emission=(0.3, 0.55, 0.8), emission_strength=0.35)
    m_core = C.make_pbr_mat("Shd_DeepBlue", (0.04, 0.22, 0.48), metallic=0.55, roughness=0.25)
    m_hex = C.make_pbr_mat("Shd_CyanGlow", (0.05, 0.86, 1.0), metallic=0.10, roughness=0.10, emission=(0.05, 0.86, 1.0), emission_strength=2.6)
    root = C.new_empty("pickup_shield_bubble", (0, 0, 0))
    # Faceted Sculpted Pentagonal Aegis Kite Shield Body (0.86W x 1.04H x 0.20D)
    C.make_bmesh_box("ShieldUpperShoulder", (0.78, 0.14, 0.44), (0, 0, 0.18), bevel=0.04, mat=m_core, parent=root)
    C.make_bmesh_box("ShieldLowerPoint", (0.55, 0.14, 0.55), (0, 0, -0.04), rotation=(0, math.radians(45), 0), bevel=0.04, mat=m_core, parent=root)
    # Brushed Titanium Angled Wing Rim Borders & Top Crest
    C.make_bmesh_box("ShieldCrownBar", (0.84, 0.18, 0.11), (0, 0, 0.39), bevel=0.03, mat=m_frame, parent=root)
    for sx in (-1, 1):
        C.make_bmesh_box(f"ShieldWingTrim_{sx}", (0.10, 0.17, 0.46), (sx * 0.38, 0, 0.16), bevel=0.02, mat=m_frame, parent=root)
        C.make_bmesh_box(f"ShieldEdgeBevel_{sx}", (0.10, 0.17, 0.46), (sx * 0.20, 0, -0.22), rotation=(0, sx * math.radians(45), 0), bevel=0.02, mat=m_frame, parent=root)
        # Dual Glowing Aegis Energy Chevrons on both faces
        for cz in (0.14, -0.06):
            C.make_bmesh_box(
                f"AegisChevron_{sx}_{cz:.2f}", (0.28, 0.20, 0.085),
                (sx * 0.095, 0, cz), rotation=(0, sx * math.radians(28), 0),
                bevel=0.015, mat=m_hex, parent=root
            )
    C.make_bmesh_box("AegisApexDiamond", (0.18, 0.21, 0.18), (0, 0, 0.27), rotation=(0, math.radians(45), 0), bevel=0.02, mat=m_hex, parent=root)
    C.make_lathe("ShieldOrbitRing", [(0.56, -0.03), (0.60, 0.0), (0.56, 0.03), (0.52, 0.0), (0.56, -0.03)], segments=40, rotation=(math.radians(34), math.radians(24), 0), cap_bottom=False, cap_top=False, mat=m_hex, parent=root)
    C.export_glb([root], "pickup_shield_bubble.glb", apply_modifiers=True)

    # 5. Multiplier 2X Badge (Bold 3D Sculpted "2X" Typography on Emerald-Gold Emblem!)
    C.clear_scene()
    C.ensure_studio_lights()
    m_star = C.make_pbr_mat("Mult_Gold", (1.0, 0.74, 0.10), metallic=0.80, roughness=0.20, emission=(0.95, 0.60, 0.05), emission_strength=0.85)
    m_backing = C.make_pbr_mat("Mult_Dark", (0.06, 0.16, 0.14), metallic=0.55, roughness=0.32)
    m_emerald = C.make_pbr_mat("Mult_Emerald", (0.08, 0.96, 0.56), metallic=0.05, roughness=0.12, emission=(0.08, 0.96, 0.56), emission_strength=2.2)
    m_glyph = C.make_pbr_mat("Mult_WhiteGold", (1.0, 0.96, 0.72), metallic=0.1, roughness=0.1, emission=(1.0, 0.88, 0.35), emission_strength=2.6)
    root = C.new_empty("pickup_multiplier_star", (0, 0, 0))
    # Starburst Outer Gold Halo & Contrasting Dark Octagonal Medallion
    for i in range(4):
        C.make_bmesh_box(f"StarRay_{i}", (0.18, 0.08, 0.96), (0, 0, 0), rotation=(0, math.radians(i * 45), 0), bevel=0.02, mat=m_star, parent=root)
    C.make_lathe("MultMedallion", [(0.0, -0.09), (0.38, -0.08), (0.38, 0.08), (0.0, 0.09)], segments=16, rotation=(math.radians(90), 0, 0), mat=m_backing, parent=root)
    C.make_lathe("MultGlowRing", [(0.36, -0.09), (0.42, 0.0), (0.36, 0.09), (0.32, 0.0), (0.36, -0.09)], segments=24, rotation=(math.radians(90), 0, 0), cap_bottom=False, cap_top=False, mat=m_emerald, parent=root)
    # Sharp 3D Extruded "2X" protruding clearly on BOTH faces (Y = +-0.12)!
    # Digit "2" centered at x = -0.14
    C.make_bmesh_box("Num2_Top", (0.20, 0.24, 0.065), (-0.15, 0, 0.14), bevel=0.01, mat=m_glyph, parent=root)
    C.make_bmesh_box("Num2_TopR", (0.065, 0.24, 0.14), (-0.08, 0, 0.07), bevel=0.01, mat=m_glyph, parent=root)
    C.make_bmesh_box("Num2_Mid", (0.20, 0.24, 0.065), (-0.15, 0, 0.00), bevel=0.01, mat=m_glyph, parent=root)
    C.make_bmesh_box("Num2_BotL", (0.065, 0.24, 0.14), (-0.22, 0, -0.07), bevel=0.01, mat=m_glyph, parent=root)
    C.make_bmesh_box("Num2_Bot", (0.20, 0.24, 0.065), (-0.15, 0, -0.14), bevel=0.01, mat=m_glyph, parent=root)
    # Letter "X" centered at x = +0.16
    C.make_bmesh_box("CharX_A", (0.070, 0.24, 0.36), (0.16, 0, 0.0), rotation=(0, math.radians(38), 0), bevel=0.01, mat=m_glyph, parent=root)
    C.make_bmesh_box("CharX_B", (0.070, 0.24, 0.36), (0.16, 0, 0.0), rotation=(0, math.radians(-38), 0), bevel=0.01, mat=m_glyph, parent=root)
    C.export_glb([root], "pickup_multiplier_star.glb", apply_modifiers=True)
    C.render_turntable_preview("pickup_multiplier", focus_center=(0, 0, 0), cam_dist=1.65, res=320)

    # 6. Harpoon Spear
    C.clear_scene()
    C.ensure_studio_lights()
    m_shaft = C.make_pbr_mat("Harp_Shaft", (0.76, 0.80, 0.86), metallic=0.86, roughness=0.22)
    m_barb = C.make_pbr_mat("Harp_Copper", (0.86, 0.34, 0.10), metallic=0.72, roughness=0.28)
    m_glow = C.make_pbr_mat("Harp_Cyan", (0.0, 0.90, 1.0), metallic=0.1, roughness=0.1, emission=(0.0, 0.90, 1.0), emission_strength=4.0)
    root = C.new_empty("pickup_harpoon_spear", (0, 0, 0))
    C.make_lathe("HarpoonShaft", [(0.0, -0.52), (0.045, -0.50), (0.05, 0.25), (0.085, 0.25), (0.0, 0.56)], segments=12, mat=m_shaft, parent=root)
    for ang in (0, math.pi * 0.5, math.pi, math.pi * 1.5):
        C.make_bmesh_box(f"HarpoonFin_{ang:.1f}", (0.03, 0.20, 0.26), (0.09 * math.cos(ang), 0.09 * math.sin(ang), -0.34), rotation=(0, 0, ang), bevel=0.006, mat=m_barb, parent=root)
    C.make_lathe("HarpoonRing", [(0.06, -0.02), (0.11, 0.0), (0.06, 0.02)], segments=18, location=(0, 0, 0.22), mat=m_glow, parent=root)
    C.export_glb([root], "pickup_harpoon_spear.glb", apply_modifiers=True)


def build_bounties():
    """Export Bounty mode vehicles, rogue droid, boss gunship & stash crate."""
    # 1. Scavenger Skiff
    C.clear_scene()
    C.ensure_studio_lights()
    m_rust = C.make_pbr_mat("Skiff_Rust", (0.48, 0.24, 0.12), metallic=0.65, roughness=0.45)
    m_dark = C.make_pbr_mat("Skiff_Frame", (0.14, 0.15, 0.17), metallic=0.78, roughness=0.38)
    m_flame = C.make_pbr_mat("Skiff_Thruster", (1.0, 0.50, 0.08), metallic=0.0, roughness=0.1, emission=(1.0, 0.45, 0.05), emission_strength=4.5)
    root = C.new_empty("bounty_scavenger_skiff", (0, 0, 0))
    C.make_bmesh_box("SkiffHull", (1.15, 2.55, 0.46), (0, 0, 0.52), bevel=0.06, mat=m_rust, parent=root)
    for sx in (-0.68, 0.68):
        C.make_bmesh_box(f"SkiffProng_{sx}", (0.28, 1.85, 0.34), (sx, -0.75, 0.46), bevel=0.04, mat=m_dark, parent=root)
        C.make_lathe(f"SkiffEngine_{sx}", [(0.0, -0.4), (0.16, -0.38), (0.18, 0.4), (0.0, 0.42)], segments=14, location=(sx * 0.72, 1.15, 0.52), rotation=(math.radians(90), 0, 0), mat=m_dark, parent=root)
        C.make_lathe(f"SkiffGlow_{sx}", [(0.0, 0.0), (0.14, 0.0), (0.0, 0.35)], segments=12, location=(sx * 0.72, 1.56, 0.52), rotation=(math.radians(-90), 0, 0), mat=m_flame, parent=root)
    C.export_glb([root], "bounty_scavenger_skiff.glb", apply_modifiers=True)

    # 2. Smuggler Speeder
    C.clear_scene()
    C.ensure_studio_lights()
    m_crim = C.make_pbr_mat("Smug_Crimson", (0.64, 0.14, 0.12), metallic=0.72, roughness=0.28)
    m_dark = C.make_pbr_mat("Smug_Carbon", (0.12, 0.13, 0.16), metallic=0.80, roughness=0.32)
    m_v = C.make_pbr_mat("Smug_Violet", (0.85, 0.25, 1.0), metallic=0.0, roughness=0.1, emission=(0.85, 0.25, 1.0), emission_strength=4.5)
    root = C.new_empty("bounty_smuggler_speeder", (0, 0, 0))
    C.make_bmesh_box("SmugBody", (1.20, 2.90, 0.42), (0, 0, 0.50), bevel=0.08, mat=m_crim, parent=root)
    C.make_bmesh_box("SmugCanopy", (0.64, 1.15, 0.32), (0, -0.15, 0.74), bevel=0.08, mat=m_dark, parent=root)
    for s in (-1, 1):
        C.make_bmesh_box(f"SmugWing_{s}", (0.76, 1.25, 0.10), (s * 0.86, 0.22, 0.48), rotation=(0, 0, s * math.radians(-22)), bevel=0.02, mat=m_dark, parent=root)
        C.make_lathe(f"SmugJet_{s}", [(0.0, 0.0), (0.14, 0.0), (0.0, 0.36)], segments=12, location=(s * 0.34, 1.48, 0.50), rotation=(math.radians(-90), 0, 0), mat=m_v, parent=root)
    C.export_glb([root], "bounty_smuggler_speeder.glb", apply_modifiers=True)

    # 3. Rogue Droid
    C.clear_scene()
    C.ensure_studio_lights()
    m_orb = C.make_pbr_mat("Droid_Steel", (0.28, 0.32, 0.38), metallic=0.82, roughness=0.25)
    m_eye = C.make_pbr_mat("Droid_Eye", (1.0, 0.18, 0.10), metallic=0.0, roughness=0.1, emission=(1.0, 0.18, 0.10), emission_strength=4.5)
    root = C.new_empty("bounty_rogue_droid", (0, 0, 0))
    C.make_lathe("DroidCore", [(0.0, 0.24), (0.46, 0.38), (0.50, 0.62), (0.44, 0.88), (0.0, 0.98)], segments=24, mat=m_orb, parent=root)
    C.make_lathe("DroidLens", [(0.0, -0.02), (0.16, 0.0), (0.0, 0.02)], segments=18, location=(0, -0.49, 0.62), rotation=(math.radians(90), 0, 0), mat=m_eye, parent=root)
    C.make_lathe("DroidGyro", [(0.62, -0.04), (0.68, 0.0), (0.62, 0.04), (0.59, 0.0), (0.62, -0.04)], segments=28, location=(0, 0, 0.62), rotation=(math.radians(18), math.radians(14), 0), cap_bottom=False, cap_top=False, mat=m_orb, parent=root)
    C.export_glb([root], "bounty_rogue_droid.glb", apply_modifiers=True)

    # 4. Boss Gunship Cruiser
    C.clear_scene()
    C.ensure_studio_lights()
    m_boss = C.make_pbr_mat("Boss_Ivory", (0.82, 0.84, 0.88), metallic=0.58, roughness=0.24)
    m_dark = C.make_pbr_mat("Boss_Ti", (0.12, 0.14, 0.18), metallic=0.84, roughness=0.30)
    m_red = C.make_pbr_mat("Boss_Crimson", (1.0, 0.14, 0.10), metallic=0.1, roughness=0.1, emission=(1.0, 0.14, 0.10), emission_strength=4.5)
    root = C.new_empty("bounty_enforcer_boss", (0, 0, 0))
    C.make_bmesh_box("BossFuselage", (1.65, 3.80, 0.85), (0, 0, 0.92), bevel=0.14, mat=m_boss, parent=root)
    C.make_bmesh_box("BossBridge", (0.95, 1.35, 0.52), (0, -0.45, 1.48), bevel=0.08, mat=m_dark, parent=root)
    C.make_bmesh_box("BossBridgeEye", (0.76, 0.14, 0.14), (0, -1.12, 1.48), bevel=0.02, mat=m_red, parent=root)
    for s in (-1, 1):
        C.make_bmesh_box(f"BossWing_{s}", (1.35, 1.65, 0.18), (s * 1.42, 0.15, 0.98), rotation=(0, s * math.radians(-8), 0), bevel=0.03, mat=m_dark, parent=root)
        C.make_lathe(f"BossPod_{s}", [(0.0, -0.65), (0.28, -0.60), (0.30, 0.60), (0.0, 0.65)], segments=16, location=(s * 1.78, 0.25, 0.92), rotation=(math.radians(90), 0, 0), mat=m_boss, parent=root)
        C.make_lathe(f"BossThruster_{s}", [(0.0, 0.0), (0.22, 0.0), (0.0, 0.45)], segments=12, location=(s * 1.78, 0.92, 0.92), rotation=(math.radians(-90), 0, 0), mat=m_red, parent=root)
    C.export_glb([root], "bounty_enforcer_boss.glb", apply_modifiers=True)
    C.render_turntable_preview("bounty_boss", focus_center=(0, 0, 0.95), cam_dist=5.4, res=384)

    # 5. Bounty Stash Crate
    C.clear_scene()
    C.ensure_studio_lights()
    m_crate = C.make_pbr_mat("Crate_Alloy", (0.22, 0.26, 0.30), metallic=0.72, roughness=0.35)
    m_trim = C.make_pbr_mat("Crate_Gold", (0.94, 0.68, 0.18), metallic=0.82, roughness=0.25)
    m_glow = C.make_pbr_mat("Crate_Cyan", (0.0, 0.92, 0.85), metallic=0.1, roughness=0.1, emission=(0.0, 0.92, 0.85), emission_strength=3.8)
    root = C.new_empty("bounty_stash_crate", (0, 0, 0))
    C.make_bmesh_box("CrateBody", (0.94, 0.94, 0.86), (0, 0, 0.46), bevel=0.05, mat=m_crate, parent=root)
    C.make_bmesh_box("CrateBandH", (1.00, 1.00, 0.14), (0, 0, 0.46), bevel=0.02, mat=m_trim, parent=root)
    C.make_bmesh_box("CrateLock", (0.26, 0.98, 0.26), (0, 0, 0.46), bevel=0.02, mat=m_glow, parent=root)
    C.export_glb([root], "bounty_stash_crate.glb", apply_modifiers=True)


if __name__ == "__main__":
    build_robot_security_patrol()
    build_robot_quadruped_scout()
    build_collectibles()
    build_bounties()
    print("MECHS, COLLECTIBLES & BOUNTIES COMPLETE")
