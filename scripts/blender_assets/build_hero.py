"""
Sculpt and export Bhairava (hero_bhairava.glb) and Bujji AI Core Drone (companion_bujji.glb)
strictly faithful to Kalki 2898 AD (ref_look_bright.jpg + ref_side_back_bright.jpg),
with exact identity-aligned animation pivot hierarchy matching BhairavaModel.
"""

import os
import sys
import math
import bpy
import bmesh
from mathutils import Vector

THIS_DIR = os.path.dirname(os.path.abspath(__file__))
if THIS_DIR not in sys.path:
    sys.path.insert(0, THIS_DIR)

import common as C


def build_bhairava():
    C.clear_scene()
    C.ensure_studio_lights()

    # 1. Procedural PBR Textures (256x256 packed cleanly inside GLB)
    # Brushed Olive-Titanium Armor Plates (ref_look_bright & ref_side_back_bright)
    armor_alb, armor_rgh, armor_nrm = C.generate_weathered_metal_maps(
        "BhairavaArmor", (0.34, 0.37, 0.33), rust_rgb=(0.20, 0.18, 0.14), w=256, h=256, seed=7
    )
    chest_dark_alb, chest_dark_rgh, chest_dark_nrm = C.generate_weathered_metal_maps(
        "BhairavaChestDark", (0.11, 0.12, 0.11), rust_rgb=(0.14, 0.12, 0.10), w=256, h=256, seed=13
    )
    # Burnt-Orange-Copper Bujji Gauntlet Frame (ref_look_bright)
    gaunt_alb, gaunt_rgh, gaunt_nrm = C.generate_weathered_metal_maps(
        "BhairavaGauntlet", (0.86, 0.25, 0.06), rust_rgb=(0.45, 0.12, 0.04), w=256, h=256, seed=21
    )
    # Warm Khaki-Olive Cargo Trousers (ref_look_bright & ref_side_back_bright)
    pants_alb, pants_nrm = C.generate_fabric_maps(
        "BhairavaPants", (0.34, 0.26, 0.16), w=256, h=256, weave_scale=1.6, seed=3
    )
    # Military Olive Draped Neck Cowl Scarf (ref_look_bright)
    scarf_alb, scarf_nrm = C.generate_fabric_maps(
        "BhairavaScarf", (0.18, 0.24, 0.14), w=256, h=256, weave_scale=1.2, seed=5
    )

    # 2. Named PBR Materials (Compatible with Wasteland <-> Complex theme switching)
    mats = {
        "skin": C.make_pbr_mat("Bhairava_Skin", (0.54, 0.31, 0.17), metallic=0.0, roughness=0.48),
        "lip": C.make_pbr_mat("Bhairava_Lip", (0.42, 0.21, 0.14), metallic=0.0, roughness=0.45),
        "hair": C.make_pbr_mat("Bhairava_Hair", (0.028, 0.022, 0.018), metallic=0.04, roughness=0.52),
        "beard": C.make_pbr_mat("Bhairava_Beard", (0.026, 0.020, 0.016), metallic=0.02, roughness=0.72),
        "tattoo": C.make_pbr_mat("Bhairava_Tattoo", (0.07, 0.055, 0.045), metallic=0.0, roughness=0.64),
        "eye_white": C.make_pbr_mat("Bhairava_EyeWhite", (0.90, 0.89, 0.87), metallic=0.0, roughness=0.16),
        "eye_iris": C.make_pbr_mat("Bhairava_EyeIris", (0.18, 0.09, 0.04), metallic=0.05, roughness=0.22),
        "eye_pupil": C.make_pbr_mat("Bhairava_EyePupil", (0.012, 0.01, 0.01), metallic=0.0, roughness=0.08),
        "vest_armor": C.make_pbr_mat(
            "Bhairava_VestArmor", (0.34, 0.37, 0.33), metallic=0.62, roughness=0.34,
            color_img=armor_alb, roughness_img=armor_rgh, normal_img=armor_nrm, normal_strength=0.45
        ),
        "chest_dark": C.make_pbr_mat(
            "Bhairava_ChestDarkPlate", (0.11, 0.12, 0.11), metallic=0.34, roughness=0.44,
            color_img=chest_dark_alb, roughness_img=chest_dark_rgh, normal_img=chest_dark_nrm, normal_strength=0.45
        ),
        "undersuit": C.make_pbr_mat("Bhairava_ChestUndersuit", (0.075, 0.085, 0.078), metallic=0.12, roughness=0.66),
        "cowl": C.make_pbr_mat(
            "Bhairava_CowlScarf", (0.18, 0.24, 0.14), metallic=0.04, roughness=0.76,
            double_sided=True, color_img=scarf_alb, normal_img=scarf_nrm, normal_strength=0.45
        ),
        "pauldron": C.make_pbr_mat("Bhairava_Pauldron", (0.18, 0.19, 0.17), metallic=0.52, roughness=0.38),
        "insignia": C.make_pbr_mat(
            "Bhairava_Insignia", (0.96, 0.08, 0.06), metallic=0.25, roughness=0.26,
            emission=(0.96, 0.08, 0.06), emission_strength=1.15
        ),
        "bronze": C.make_pbr_mat("Bhairava_BronzeTrim", (0.78, 0.54, 0.16), metallic=0.84, roughness=0.26),
        "belt": C.make_pbr_mat("Bhairava_BeltLeather", (0.28, 0.17, 0.09), metallic=0.06, roughness=0.60),
        "gauntlet": C.make_pbr_mat(
            "Bhairava_GauntletCopper", (0.86, 0.25, 0.06), metallic=0.55, roughness=0.28,
            color_img=gaunt_alb, roughness_img=gaunt_rgh, normal_img=gaunt_nrm, normal_strength=0.55
        ),
        # Iconic Emerald-Cyan Bujji Gauntlet Core Panel (ref_look_bright)
        "gauntlet_cell": C.make_pbr_mat(
            "Bhairava_CyanGlow", (0.04, 0.96, 0.68), metallic=0.10, roughness=0.12,
            emission=(0.04, 0.96, 0.68), emission_strength=2.2
        ),
        "dark_ti": C.make_pbr_mat("Bhairava_DarkTitanium", (0.09, 0.10, 0.11), metallic=0.72, roughness=0.34),
        "pants": C.make_pbr_mat(
            "Bhairava_Pants", (0.34, 0.26, 0.16), metallic=0.02, roughness=0.82,
            color_img=pants_alb, normal_img=pants_nrm, normal_strength=0.50
        ),
        "sneaker_upper": C.make_pbr_mat("Bhairava_SneakerUpper", (0.11, 0.105, 0.095), metallic=0.20, roughness=0.52),
        "sneaker_sole": C.make_pbr_mat("Bhairava_SneakerSole", (0.16, 0.15, 0.14), metallic=0.06, roughness=0.68),
        "sneaker_accent": C.make_pbr_mat("Bhairava_SneakerAccent", (0.72, 0.48, 0.15), metallic=0.72, roughness=0.30),
        "flame": C.make_pbr_mat(
            "Bhairava_ThrusterFlame", (0.0, 0.88, 1.0), metallic=0.0, roughness=0.1,
            emission=(0.0, 0.90, 1.0), emission_strength=4.2, alpha=0.88, double_sided=True
        ),
        "thermal": C.make_pbr_mat(
            "Bhairava_ThermalCore", (1.0, 0.99, 0.92), metallic=0.0, roughness=0.1,
            emission=(1.0, 0.98, 0.90), emission_strength=5.5, alpha=0.95, double_sided=True
        ),
    }

    root = C.new_empty("BhairavaRoot", (0, 0, 0))
    hips = C.new_empty("hips", (0, 0, 1.08), parent=root)

    # =========================================================================
    # 1. SLIM ATHLETIC PELVIS, UTILITY BELT, BRASS D-BUCKLE & REAR POCKETS
    # =========================================================================
    pelvis = C.make_lathe(
        "PelvisMesh",
        [(0.0, -0.18), (0.135, -0.16), (0.205, -0.06), (0.220, 0.04), (0.212, 0.13), (0.0, 0.14)],
        segments=28, mat=mats["pants"], parent=hips, uv=True
    )
    pelvis.scale = (1.02, 0.82, 1.0)

    belt = C.make_lathe(
        "UtilityBelt",
        [(0.214, 0.032), (0.232, 0.040), (0.232, 0.118), (0.214, 0.124)],
        segments=28, mat=mats["belt"], parent=hips, uv=True
    )
    belt.scale = (1.02, 0.82, 1.0)

    # Rounded Brass D-Ring Buckle (ref_look_bright)
    C.make_bmesh_box(
        "BeltBuckle", (0.088, 0.028, 0.072), (0, -0.194, 0.078),
        bevel=0.012, mat=mats["bronze"], parent=hips
    )
    C.make_bmesh_box(
        "BeltBuckleCore", (0.056, 0.030, 0.042), (0, -0.196, 0.078),
        bevel=0.006, mat=mats["belt"], parent=hips
    )
    # Twin sculpted rear pockets + belt loops (ref_side_back_bright!)
    for side in (-1, 1):
        C.make_bmesh_box(
            f"RearPocket_{side}", (0.115, 0.025, 0.125),
            (side * 0.095, 0.172, -0.045), rotation=(math.radians(-6), 0, side * math.radians(4)),
            bevel=0.010, mat=mats["pants"], parent=hips, uv=True
        )
        C.make_bmesh_box(
            f"BeltLoopRear_{side}", (0.022, 0.024, 0.090), (side * 0.075, 0.188, 0.078),
            bevel=0.004, mat=mats["belt"], parent=hips
        )
        C.make_bmesh_box(
            f"HipPouch_{side}", (0.052, 0.105, 0.130), (side * 0.228, -0.015, 0.035),
            rotation=(0.04, side * 0.10, 0), bevel=0.014, mat=mats["belt"], parent=hips
        )
        C.make_bmesh_box(
            f"HipPouchFlap_{side}", (0.056, 0.108, 0.042), (side * 0.232, -0.015, 0.088),
            rotation=(0.04, side * 0.10, 0), bevel=0.010, mat=mats["chest_dark"], parent=hips
        )

    # =========================================================================
    # 2. V-TAPER TORSO: OLIVE WINGED CHEST CARAPACE, Y-SPINE EXOSUIT BACK, COWL
    # =========================================================================
    torso = C.new_empty("torso", (0, 0, 0.12), parent=hips)

    # Slimmer waist -> broad athletic heroic chest V-taper
    torso_core = C.make_lathe(
        "TorsoCore",
        [(0.0, -0.01), (0.205, 0.0), (0.214, 0.12), (0.268, 0.26), (0.322, 0.42), (0.292, 0.49), (0.150, 0.545), (0.0, 0.55)],
        segments=28, mat=mats["undersuit"], parent=torso, uv=True
    )
    torso_core.scale = (1.02, 0.74, 1.0)

    # Iconic Winged Pectoral Armor Shells (ref_look_bright — swept brushed metallic olive plates!)
    for side in (-1, 1):
        # Upper diagonal pec armor wing
        C.make_bmesh_box(
            f"ChestWingUpper_{side}", (0.185, 0.044, 0.155),
            (side * 0.118, -0.205, 0.375),
            rotation=(math.radians(-11), side * math.radians(10), side * math.radians(-18)),
            bevel=0.014, bevel_segs=2, mat=mats["vest_armor"], parent=torso, uv=True
        )
        # Side oblique rib-wrap harness plate (wrapping front to back like ref_side_back_bright!)
        C.make_bmesh_box(
            f"SideRibWrap_{side}", (0.088, 0.205, 0.145),
            (side * 0.238, -0.015, 0.320),
            rotation=(math.radians(6), side * math.radians(12), side * math.radians(16)),
            bevel=0.012, mat=mats["vest_armor"], parent=torso, uv=True
        )
        # Shoulder harness strap seated cleanly OVER trapezius/clavicle (ref_look_bright)
        C.make_sculpted_tube(
            f"ShoulderStrap_{side}",
            [
                ((side * 0.185, -0.175, 0.455), 0.036, 0.015),
                ((side * 0.215, -0.010, 0.512), 0.040, 0.015),
                ((side * 0.195, 0.140, 0.455), 0.038, 0.015),
            ],
            segments=12, mat=mats["vest_armor"], parent=torso
        )
        # Back Nested Scapula Chevron Plates & Solid Tech Spine Pack (Bhairava All angles)
        for bi, (bz, bw, bx, by) in enumerate(((0.405, 0.145, 0.125, 0.192), (0.315, 0.125, 0.112, 0.184))):
            C.make_bmesh_box(
                f"BackChevron_{side}_{bi}", (bw, 0.038, 0.088),
                (side * bx, by, bz),
                rotation=(math.radians(12), side * math.radians(-10), side * math.radians(22)),
                bevel=0.010, mat=mats["vest_armor"], parent=torso, uv=True
            )
        # Upper Back Slotted Vent Pods
        C.make_bmesh_box(
            f"BackVentPod_{side}", (0.075, 0.055, 0.140),
            (side * 0.095, 0.210, 0.365),
            rotation=(math.radians(6), 0, side * math.radians(6)),
            bevel=0.010, mat=mats["chest_dark"], parent=torso
        )
        # Iconic Curved Metallic Y-Spine Exosuit Rib Strut (ref_side_back_bright!)
        C.make_sculpted_tube(
            f"BackYStrut_{side}",
            [
                ((side * 0.245, 0.115, 0.435), 0.022, 0.014),
                ((side * 0.145, 0.200, 0.300), 0.024, 0.014),
                ((side * 0.055, 0.185, 0.175), 0.022, 0.014),
            ],
            segments=12, mat=mats["vest_armor"], parent=torso
        )
        # Lower oblique curved side straps (ref_side_back_bright!)
        C.make_sculpted_tube(
            f"LowerBackRib_{side}",
            [
                ((side * 0.220, -0.040, 0.225), 0.016, 0.012),
                ((side * 0.195, 0.120, 0.215), 0.018, 0.012),
                ((side * 0.070, 0.180, 0.165), 0.018, 0.012),
            ],
            segments=10, mat=mats["vest_armor"], parent=torso
        )

    # Central Tech Spine Core Housing + Red Indicator + Lumbar Shield (Bhairava All angles)
    C.make_bmesh_box(
        "BackSpineCore", (0.130, 0.065, 0.230), (0, 0.195, 0.295),
        bevel=0.012, mat=mats["vest_armor"], parent=torso, uv=True
    )
    C.make_bmesh_box(
        "BackSpineRedPip", (0.032, 0.016, 0.026), (0, 0.228, 0.365),
        bevel=0.004, mat=mats["insignia"], parent=torso
    )
    C.make_bmesh_box(
        "BackLumbarShield", (0.125, 0.042, 0.145), (0, 0.182, 0.155),
        rotation=(math.radians(6), 0, math.radians(45)), bevel=0.012, mat=mats["vest_armor"], parent=torso, uv=True
    )
    # Left Shoulder Bujji Docking Puck (Bhairava All angles)
    C.make_lathe(
        "ShoulderDockPuck", [(0.0, -0.015), (0.045, -0.012), (0.045, 0.012), (0.0, 0.015)],
        segments=16, location=(-0.235, 0.01, 0.515), rotation=(0, math.radians(-18), 0),
        mat=mats["vest_armor"], parent=torso
    )
    C.make_lathe(
        "ShoulderDockGlow", [(0.0, -0.006), (0.026, 0.0), (0.0, 0.006)],
        segments=14, location=(-0.240, 0.01, 0.530), rotation=(0, math.radians(-18), 0),
        mat=mats["gauntlet_cell"], parent=torso
    )

    # Central Horizontal Chest Cinch Strap & Brass Mini-Buckle (ref_look_bright)
    C.make_bmesh_box(
        "ChestCinchBand", (0.36, 0.036, 0.032), (0, -0.210, 0.282),
        bevel=0.008, mat=mats["chest_dark"], parent=torso
    )
    C.make_bmesh_box(
        "ChestCinchClasp", (0.042, 0.040, 0.036), (0, -0.216, 0.282),
        bevel=0.005, mat=mats["bronze"], parent=torso
    )

    # 4 Slim Segmented Abdominal Armor Slats (tapered V-corset matching ref_look_bright!)
    for idx, z_rib in enumerate((0.242, 0.192, 0.142, 0.095)):
        w_rib = 0.255 - idx * 0.022
        y_rib = -0.194 + idx * 0.006
        C.make_bmesh_box(
            f"AbPlate_{idx}", (w_rib, 0.034, 0.038), (0, y_rib, z_rib),
            bevel=0.008, mat=mats["vest_armor"], parent=torso, uv=True
        )

    # Flush Dark Vertical Center Sternum Channel + Crimson Inverted-U Crest (NO bulky box!)
    C.make_bmesh_box(
        "SternumChannel", (0.088, 0.028, 0.115), (0, -0.216, 0.378),
        rotation=(math.radians(-10), 0, 0), bevel=0.008, mat=mats["chest_dark"], parent=torso
    )
    for s in (-1, 1):
        C.make_sculpted_tube(
            f"RedCrestProng_{s}",
            [
                ((s * 0.020, -0.228, 0.348), 0.007, 0.005),
                ((s * 0.018, -0.234, 0.392), 0.007, 0.005),
                ((s * 0.005, -0.236, 0.410), 0.007, 0.005),
            ],
            segments=10, mat=mats["insignia"], parent=torso
        )
    C.make_bmesh_box(
        "RedCrestBridge", (0.030, 0.010, 0.013), (0, -0.236, 0.411),
        bevel=0.003, mat=mats["insignia"], parent=torso
    )

    # Tucked Military Olive Bunched Neck Cowl Scarf (ref_look_bright — wraps neck base ONLY, NO hanging tails!)
    collar_ring = C.make_lathe(
        "CowlCollar",
        [(0.152, 0.455), (0.198, 0.478), (0.204, 0.542), (0.150, 0.562)],
        segments=28, mat=mats["cowl"], parent=torso, uv=True
    )
    collar_ring.scale = (1.04, 0.90, 1.0)
    C.make_sculpted_tube(
        "NeckCowlFolds",
        [
            ((-0.17, -0.02, 0.490), 0.044, 0.032),
            ((-0.12, 0.15, 0.478), 0.054, 0.036),
            ((0.0, 0.19, 0.460), 0.056, 0.038),
            ((0.12, 0.15, 0.478), 0.054, 0.036),
            ((0.17, -0.02, 0.490), 0.044, 0.032),
        ],
        segments=14, mat=mats["cowl"], parent=torso, uv=True
    )
    # Short aerodynamic collar-tail pivot (18cm micro cowl flap ONLY so chase-cam Y-armor shines cleanly!)
    cloak = C.new_empty("cloak", (0, 0.185, 0.465), parent=torso)
    for i, x_off in enumerate((-0.075, 0.075)):
        C.make_sculpted_tube(
            f"cloak_seg_{i}",
            [
                ((x_off, 0.0, 0.0), 0.040, 0.012),
                ((x_off * 1.05, 0.022, -0.10), 0.046, 0.010),
                ((x_off * 1.08, 0.038, -0.18), 0.036, 0.008),
            ],
            segments=10, mat=mats["cowl"], parent=cloak, uv=True
        )

    # =========================================================================
    # 3. HEAD, NECK, INTENSE WARRIOR EYES & VOLUMINOUS SWEPT HAIR
    # =========================================================================
    head = C.new_empty("head", (0, 0, 0.50), parent=torso)

    C.make_lathe(
        "NeckMesh",
        [(0.0, -0.02), (0.140, 0.0), (0.112, 0.08), (0.102, 0.16), (0.108, 0.21), (0.0, 0.22)],
        segments=22, location=(0, -0.012, 0.0),
        rotation=(math.radians(-5), 0, 0), mat=mats["skin"], parent=head, uv=True
    )
    cranium_z = 0.240
    cranium_y = -0.018
    bm_head = bmesh.new()
    bmesh.ops.create_uvsphere(bm_head, u_segments=32, v_segments=24, radius=0.120)
    for v in bm_head.verts:
        x, y, z = v.co.x, v.co.y, v.co.z
        z *= 1.32
        if z < -0.02:
            jaw_t = min(1.0, (-z - 0.02) / 0.14)
            x *= (1.0 - 0.36 * jaw_t)
            y *= (1.0 + 0.12 * (1.0 - jaw_t)) if y < 0 else (1.0 - 0.25 * jaw_t)
        if z > 0.0 and abs(x) > 0.07:
            x *= 0.92
        if y < -0.05 and 0.016 < z < 0.065:
            y -= 0.016 * (1.0 - abs(x) / 0.12)
        if y < -0.065 and -0.008 < z < 0.026 and 0.022 < abs(x) < 0.082:
            y += 0.018
        v.co = Vector((x, y + cranium_y, z + cranium_z))
    bmesh.ops.recalc_face_normals(bm_head, faces=bm_head.faces)
    head_mesh = bpy.data.meshes.new("HeadCraniumMesh")
    bm_head.to_mesh(head_mesh)
    bm_head.free()
    head_obj = bpy.data.objects.new("SculptedCranium", head_mesh)
    C.link_obj(head_obj, head); C.set_smooth(head_obj); C.assign_mat(head_obj, mats["skin"]); C.smart_uv(head_obj)

    C.make_sculpted_tube(
        "NoseBridge",
        [((0, cranium_y - 0.116, cranium_z + 0.030), 0.011, 0.013),
         ((0, cranium_y - 0.133, cranium_z + 0.002), 0.013, 0.017),
         ((0, cranium_y - 0.142, cranium_z - 0.022), 0.015, 0.018)],
        segments=12, mat=mats["skin"], parent=head
    )
    for s in (-1, 1):
        C.make_lathe(f"Nostril_{s}", [(0.0, -0.007), (0.010, 0.0), (0.0, 0.007)], segments=10, location=(s * 0.013, cranium_y - 0.131, cranium_z - 0.024), mat=mats["skin"], parent=head)
        ear = C.make_lathe(f"Ear_{s}", [(0.0, -0.025), (0.017, -0.021), (0.023, 0.0), (0.019, 0.025), (0.0, 0.027)], segments=12, location=(s * 0.112, cranium_y + 0.010, cranium_z + 0.004), rotation=(0, s * math.radians(16), s * math.radians(-18)), mat=mats["skin"], parent=head)
        ear.scale = (0.45, 0.72, 1.1)

        ex, ey, ez = s * 0.045, cranium_y - 0.102, cranium_z + 0.012
        eyeball = C.make_lathe(f"EyeSclera_{s}", [(0.0, -0.015), (0.017, -0.008), (0.018, 0.0), (0.017, 0.008), (0.0, 0.015)], segments=14, location=(ex, ey, ez), mat=mats["eye_white"], parent=head)
        eyeball.scale = (1.1, 0.65, 0.66)
        C.make_lathe(f"EyeIris_{s}", [(0.0, -0.003), (0.010, 0.0), (0.0, 0.003)], segments=14, location=(ex, ey - 0.009, ez), rotation=(math.radians(90), 0, 0), mat=mats["eye_iris"], parent=head)
        C.make_lathe(f"EyePupil_{s}", [(0.0, -0.002), (0.005, 0.0), (0.0, 0.002)], segments=12, location=(ex, ey - 0.011, ez), rotation=(math.radians(90), 0, 0), mat=mats["eye_pupil"], parent=head)
        C.make_sculpted_tube(f"UpperLid_{s}", [((ex - s * 0.020, ey - 0.005, ez + 0.002), 0.005, 0.008), ((ex, ey - 0.011, ez + 0.009), 0.006, 0.009), ((ex + s * 0.019, ey - 0.003, ez + 0.005), 0.005, 0.008)], segments=8, mat=mats["skin"], parent=head)
        C.make_sculpted_tube(f"WarriorBrow_{s}", [((s * 0.015, ey - 0.015, ez + 0.019), 0.008, 0.009), ((s * 0.045, ey - 0.013, ez + 0.028), 0.0085, 0.009), ((s * 0.078, ey + 0.002, ez + 0.024), 0.0065, 0.008)], segments=10, mat=mats["hair"], parent=head)

    C.make_sculpted_tube("Mustache", [((-0.042, cranium_y - 0.102, cranium_z - 0.054), 0.009, 0.011), ((0, cranium_y - 0.129, cranium_z - 0.038), 0.011, 0.012), ((0.042, cranium_y - 0.102, cranium_z - 0.054), 0.009, 0.011)], segments=10, mat=mats["beard"], parent=head)
    C.make_sculpted_tube("JawBeardArc", [((-0.098, cranium_y + 0.002, cranium_z + 0.002), 0.014, 0.018), ((-0.092, cranium_y - 0.035, cranium_z - 0.062), 0.020, 0.022), ((-0.058, cranium_y - 0.092, cranium_z - 0.110), 0.024, 0.022), ((0.0, cranium_y - 0.120, cranium_z - 0.124), 0.028, 0.026), ((0.058, cranium_y - 0.092, cranium_z - 0.110), 0.024, 0.022), ((0.092, cranium_y - 0.035, cranium_z - 0.062), 0.020, 0.022), ((0.098, cranium_y + 0.002, cranium_z + 0.002), 0.014, 0.018)], segments=12, mat=mats["beard"], parent=head)
    C.make_sculpted_tube("ChinGoatee", [((0, cranium_y - 0.115, cranium_z - 0.078), 0.026, 0.015), ((0, cranium_y - 0.110, cranium_z - 0.116), 0.035, 0.024), ((0, cranium_y - 0.068, cranium_z - 0.140), 0.028, 0.030)], segments=12, mat=mats["beard"], parent=head)

    bm_cap = bmesh.new()
    bmesh.ops.create_uvsphere(bm_cap, u_segments=28, v_segments=20, radius=0.140)
    for v in bm_cap.verts:
        x, y, z = v.co.x, v.co.y, v.co.z
        z *= 1.18
        y += cranium_y + 0.026
        z += cranium_z + 0.026
        if y < cranium_y - 0.042 and z < cranium_z + 0.056:
            y = cranium_y + 0.02
            x *= 0.85
        v.co = Vector((x, y, z))
    bmesh.ops.recalc_face_normals(bm_cap, faces=bm_cap.faces)
    cap_mesh = bpy.data.meshes.new("HairCoreCap")
    bm_cap.to_mesh(cap_mesh)
    bm_cap.free()
    cap_obj = bpy.data.objects.new("HairCoreCap", cap_mesh)
    C.link_obj(cap_obj, head); C.set_smooth(cap_obj); C.assign_mat(cap_obj, mats["hair"])

    for sname, pts, r0, r1 in [
        ("CrownCenter", [(-0.01, -0.095, 0.095), (-0.015, -0.02, 0.178), (-0.008, 0.088, 0.165), (0.0, 0.145, 0.055), (0.0, 0.120, -0.045)], 0.048, 0.018),
        ("CrownWaveL", [(-0.055, -0.088, 0.090), (-0.074, -0.015, 0.165), (-0.075, 0.088, 0.142), (-0.052, 0.135, 0.035), (-0.032, 0.112, -0.052)], 0.046, 0.018),
        ("CrownWaveR", [(0.055, -0.088, 0.090), (0.074, -0.015, 0.165), (0.075, 0.088, 0.142), (0.052, 0.135, 0.035), (0.032, 0.112, -0.052)], 0.046, 0.018),
        ("FrontCurlL", [(-0.045, -0.105, 0.095), (-0.025, -0.128, 0.078), (-0.015, -0.130, 0.052)], 0.020, 0.012),
        ("FrontCurlR", [(0.028, -0.105, 0.102), (0.055, -0.122, 0.082), (0.072, -0.112, 0.054)], 0.022, 0.012),
        ("SideSweepL", [(-0.098, -0.065, 0.055), (-0.128, 0.005, 0.068), (-0.120, 0.088, 0.015), (-0.078, 0.112, -0.058)], 0.038, 0.014),
        ("SideSweepR", [(0.098, -0.065, 0.055), (0.128, 0.005, 0.068), (0.120, 0.088, 0.015), (0.078, 0.112, -0.058)], 0.038, 0.014),
        ("NapeC", [(0.0, 0.112, 0.075), (0.0, 0.138, -0.015), (0.0, 0.116, -0.082)], 0.044, 0.016),
    ]:
        full_pts = [((p[0], p[1] + cranium_y, p[2] + cranium_z), r0 * (1 - 0.35 * (idx / (len(pts) - 1))) if idx < len(pts) - 1 else r1, (r0 if idx == 0 else r1) * 0.78) for idx, p in enumerate(pts)]
        C.make_sculpted_tube(f"Hair_{sname}", full_pts, segments=12, mat=mats["hair"], parent=head)

    # =========================================================================
    # 4. LEFT ARM: BARE MUSCULAR SHOULDER + TWIN TATTOOS + DARK WRIST WRAP
    # =========================================================================
    left_arm = C.new_empty("leftArm", (-0.42, 0, 0.45), parent=torso)
    left_delt = C.make_lathe("LeftDeltoidCap", [(0.0, -0.10), (0.092, -0.08), (0.108, -0.03), (0.096, 0.025), (0.062, 0.068), (0.0, 0.084)], segments=22, location=(0.062, 0.0, -0.020), mat=mats["skin"], parent=left_arm, uv=True)
    left_delt.scale = (1.16, 0.96, 1.02)
    C.make_sculpted_tube("LeftShoulderToBicep", [((0.0, 0.0, -0.03), 0.100, 0.094), ((0.0, 0.0, -0.12), 0.096, 0.090), ((0.0, 0.0, -0.21), 0.090, 0.086), ((0.0, 0.0, -0.285), 0.080, 0.076)], segments=20, mat=mats["skin"], parent=left_arm, uv=True)
    for z_tat in (-0.138, -0.180):
        C.make_lathe(f"BicepTattoo_{z_tat:.3f}", [(0.093, z_tat - 0.008), (0.095, z_tat), (0.093, z_tat + 0.008)], segments=28, cap_bottom=False, cap_top=False, mat=mats["tattoo"], parent=left_arm)

    left_forearm = C.new_empty("leftForearm", (0, 0, -0.27), parent=left_arm)
    C.make_lathe("LeftElbow", [(0.0, -0.045), (0.078, 0.0), (0.0, 0.045)], segments=16, mat=mats["skin"], parent=left_forearm)
    C.make_lathe("LeftForearmMuscle", [(0.0, -0.26), (0.064, -0.25), (0.082, -0.09), (0.078, 0.0), (0.0, 0.02)], segments=20, mat=mats["skin"], parent=left_forearm)
    for idx in range(5):
        z_br = -0.148 - idx * 0.021
        r_br = 0.076 - idx * 0.0025
        C.make_lathe(f"LeftWrap_{idx}", [(0.0, z_br - 0.010), (r_br, z_br - 0.008), (r_br + 0.004, z_br), (r_br, z_br + 0.008), (0.0, z_br + 0.010)], segments=22, mat=mats["chest_dark"], parent=left_forearm)
    C.make_bmesh_box("LeftGlovePalm", (0.084, 0.052, 0.088), (0, 0, -0.295), bevel=0.014, mat=mats["dark_ti"], parent=left_forearm)
    C.make_bmesh_box("LeftKnucklePlate", (0.080, 0.022, 0.032), (0, -0.020, -0.324), bevel=0.006, mat=mats["pauldron"], parent=left_forearm)

    # =========================================================================
    # 5. RIGHT ARM: BARE SHOULDER + MOVIE-ACCURATE ORANGE/EMERALD GAUNTLET
    # =========================================================================
    right_arm = C.new_empty("rightArm", (0.42, 0, 0.45), parent=torso)
    right_delt = C.make_lathe("RightDeltoidCap", [(0.0, -0.10), (0.092, -0.08), (0.108, -0.03), (0.096, 0.025), (0.062, 0.068), (0.0, 0.084)], segments=22, location=(-0.062, 0.0, -0.020), mat=mats["skin"], parent=right_arm, uv=True)
    right_delt.scale = (1.16, 0.96, 1.02)
    C.make_sculpted_tube("RightShoulderToBicep", [((0.0, 0.0, -0.03), 0.100, 0.094), ((0.0, 0.0, -0.12), 0.096, 0.090), ((0.0, 0.0, -0.21), 0.090, 0.086), ((0.0, 0.0, -0.285), 0.080, 0.076)], segments=20, mat=mats["skin"], parent=right_arm, uv=True)

    right_forearm = C.new_empty("rightForearm", (0, 0, -0.27), parent=right_arm)
    C.make_lathe("RightElbow", [(0.0, -0.045), (0.078, 0.0), (0.0, 0.045)], segments=16, mat=mats["skin"], parent=right_forearm)
    # Burnt-Orange-Red Clamshell Gauntlet Casing (ref_look_bright!)
    C.make_lathe(
        "BujjiGauntletShell",
        [(0.0, -0.265), (0.086, -0.260), (0.098, -0.15), (0.106, -0.05), (0.098, 0.0), (0.0, 0.01)],
        segments=20, mat=mats["gauntlet"], parent=right_forearm, uv=True
    )
    # Flush Contoured Dorsal Armor Housing + Twin Emerald-Cyan Bujji Power Bars (ref_look_bright!)
    C.make_bmesh_box(
        "GauntletRimGuard", (0.056, 0.092, 0.208), (0.056, -0.018, -0.132),
        bevel=0.014, mat=mats["dark_ti"], parent=right_forearm
    )
    for cz_off in (-0.085, -0.175):
        C.make_bmesh_box(
            f"GauntletEmeraldCore_{cz_off:.2f}", (0.034, 0.068, 0.064), (0.072, -0.018, cz_off),
            bevel=0.008, mat=mats["gauntlet_cell"], parent=right_forearm
        )
    C.make_lathe(
        "GauntletBronzeBand",
        [(0.098, -0.068), (0.112, -0.062), (0.112, -0.048), (0.098, -0.042)],
        segments=24, cap_bottom=False, cap_top=False, mat=mats["bronze"], parent=right_forearm
    )
    C.make_lathe("BlasterBarrel", [(0.0, -0.045), (0.032, -0.042), (0.026, 0.035), (0.0, 0.038)], segments=14, location=(0.01, -0.085, -0.24), rotation=(math.radians(90), 0, 0), mat=mats["dark_ti"], parent=right_forearm)
    C.make_lathe("BlasterAperture", [(0.0, -0.008), (0.016, 0.0), (0.0, 0.008)], segments=12, location=(0.01, -0.125, -0.24), mat=mats["gauntlet_cell"], parent=right_forearm)
    C.make_bmesh_box("RightGlovePalm", (0.086, 0.054, 0.092), (0, 0, -0.298), bevel=0.014, mat=mats["dark_ti"], parent=right_forearm)
    C.make_bmesh_box("RightKnuckleGlow", (0.058, 0.014, 0.014), (0, -0.032, -0.326), bevel=0.003, mat=mats["gauntlet_cell"], parent=right_forearm)

    # =========================================================================
    # 6. KHAKI TACTICAL PANTS, LEFT THIGH CARGO POCKET & COMBAT BOOTS
    # =========================================================================
    for side_name, calf_name, px, tname in (
        ("leftLeg", "leftCalf", -0.155, "bootThrusterL"),
        ("rightLeg", "rightCalf", 0.155, "bootThrusterR"),
    ):
        leg = C.new_empty(side_name, (px, 0, -0.10), parent=hips)
        C.make_lathe(
            f"{side_name}_Thigh",
            [(0.0, -0.46), (0.096, -0.43), (0.118, -0.26), (0.128, -0.08), (0.125, 0.04), (0.106, 0.085), (0.0, 0.095)],
            segments=22, mat=mats["pants"], parent=leg, uv=True
        )
        # Twin Bellows Thigh Cargo Pockets (both thighs, Bhairava All angles)
        C.make_bmesh_box(
            f"{side_name}_CargoPocket", (0.042, 0.135, 0.165), ((0.116 if px > 0 else -0.116), -0.008, -0.22),
            rotation=(0, (0.05 if px > 0 else -0.05), 0), bevel=0.012, mat=mats["pants"], parent=leg, uv=True
        )

        calf = C.new_empty(calf_name, (0, 0, -0.44), parent=leg)
        C.make_lathe(f"{calf_name}_KneeCapBase", [(0.0, -0.05), (0.096, 0.0), (0.0, 0.05)], segments=18, mat=mats["pants"], parent=calf)
        C.make_bmesh_box(f"{calf_name}_KneeStrap", (0.122, 0.035, 0.095), (0, -0.088, -0.01), bevel=0.012, mat=mats["belt"], parent=calf)
        C.make_lathe(
            f"{calf_name}_CalfMesh",
            [(0.0, -0.44), (0.074, -0.42), (0.102, -0.24), (0.100, -0.10), (0.094, 0.02), (0.0, 0.04)],
            segments=20, mat=mats["pants"], parent=calf, uv=True
        )

        # Sleek Matte Dark Combat Boots (no oversized clunky sneakers!)
        boot_z = -0.48
        C.make_bmesh_box(f"{calf_name}_BootSole", (0.148, 0.300, 0.045), (0, -0.032, boot_z - 0.036), bevel=0.012, mat=mats["sneaker_sole"], parent=calf)
        C.make_bmesh_box(f"{calf_name}_BootUpper", (0.136, 0.270, 0.105), (0, -0.028, boot_z + 0.032), bevel=0.020, mat=mats["sneaker_upper"], parent=calf)
        C.make_lathe(f"{calf_name}_BootCollar", [(0.0, -0.02), (0.082, -0.01), (0.086, 0.08), (0.0, 0.09)], segments=18, location=(0, 0.01, boot_z + 0.07), mat=mats["sneaker_upper"], parent=calf)
        C.make_bmesh_box(f"{calf_name}_BootStrap", (0.140, 0.095, 0.036), (0, -0.045, boot_z + 0.075), bevel=0.008, mat=mats["belt"], parent=calf)

        bt = C.new_empty(tname, (0, 0.085, boot_z - 0.01), parent=calf)
        C.make_lathe(f"{tname}_Nozzle", [(0.0, -0.04), (0.048, -0.035), (0.034, 0.035), (0.0, 0.038)], segments=14, mat=mats["dark_ti"], parent=bt)
        C.make_lathe(f"{tname}_OuterFlame", [(0.002, -0.54), (0.082, -0.05), (0.0, -0.04)], segments=12, mat=mats["flame"], parent=bt, cap_bottom=False)
        C.make_lathe(f"{tname}_InnerFlame", [(0.002, -0.38), (0.042, -0.05), (0.0, -0.04)], segments=10, mat=mats["thermal"], parent=bt, cap_bottom=False)

    out = C.export_glb([root], "hero_bhairava.glb", apply_modifiers=True)
    return out


def build_bujji():
    """
    Build iconic spherical weathered-silver Bujji AI Companion Bot
    matching Bhairava All angles(one pic).jpeg: brushed titanium sphere,
    equatorial cyan light strips, large front cyan eye, side turbine vents,
    twin lower angled thruster pods, and dual top whip antennas.
    """
    C.clear_scene()
    C.ensure_studio_lights()

    silver_alb, silver_rgh, silver_nrm = C.generate_weathered_metal_maps(
        "BujjiSilver", (0.68, 0.70, 0.72), rust_rgb=(0.42, 0.38, 0.34), w=256, h=256, seed=99
    )

    mats = {
        "silver": C.make_pbr_mat(
            "Bujji_SilverShell", (0.68, 0.70, 0.72), metallic=0.72, roughness=0.32,
            color_img=silver_alb, roughness_img=silver_rgh, normal_img=silver_nrm, normal_strength=0.45
        ),
        "cap": C.make_pbr_mat("Bujji_TopCap", (0.48, 0.49, 0.50), metallic=0.68, roughness=0.36),
        "carbon": C.make_pbr_mat("Bujji_DarkCarbon", (0.12, 0.14, 0.17), metallic=0.65, roughness=0.34),
        "visor": C.make_pbr_mat("Bujji_VisorGlass", (0.03, 0.05, 0.08), metallic=0.72, roughness=0.12),
        "cyan_eye": C.make_pbr_mat(
            "Bujji_CyanEye", (0.08, 0.94, 1.0), metallic=0.05, roughness=0.10,
            emission=(0.08, 0.94, 1.0), emission_strength=4.2
        ),
        "white_rim": C.make_pbr_mat(
            "Bujji_IrisWhite", (0.95, 0.99, 1.0), metallic=0.0, roughness=0.1,
            emission=(0.8, 0.98, 1.0), emission_strength=2.8
        ),
        "flame": C.make_pbr_mat(
            "Bujji_ThrusterFlame", (0.0, 0.86, 0.95), metallic=0.0, roughness=0.1,
            emission=(0.0, 0.88, 0.98), emission_strength=3.8, alpha=0.85, double_sided=True
        ),
    }

    root = C.new_empty("BujjiRoot", (0, 0, 0))
    # Spherical weathered titanium hull
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=32, radius=0.26)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    hull_mesh = bpy.data.meshes.new("BujjiHullMesh")
    bm.to_mesh(hull_mesh)
    bm.free()
    hull = bpy.data.objects.new("BujjiChassis", hull_mesh)
    C.link_obj(hull, root); C.set_smooth(hull); C.assign_mat(hull, mats["silver"]); C.smart_uv(hull)

    # Top dome cap + Equatorial cyan light belt
    C.make_lathe("BujjiTopCap", [(0.0, 0.18), (0.16, 0.20), (0.14, 0.24), (0.0, 0.255)], segments=28, mat=mats["cap"], parent=root)
    C.make_lathe("BujjiEquatorialBelt", [(0.256, -0.018), (0.268, 0.0), (0.256, 0.018)], segments=40, cap_bottom=False, cap_top=False, mat=mats["cyan_eye"], parent=root)

    # Large Front Circular Eye Lens + Dark Bezel
    C.make_lathe("BujjiEyeBezel", [(0.0, -0.02), (0.095, -0.015), (0.095, 0.015), (0.0, 0.02)], segments=28, location=(0, -0.248, 0.0), rotation=(math.radians(90), 0, 0), mat=mats["carbon"], parent=root)
    C.make_lathe("BujjiEyeCore", [(0.0, -0.012), (0.068, -0.008), (0.068, 0.008), (0.0, 0.012)], segments=24, location=(0, -0.260, 0.0), rotation=(math.radians(90), 0, 0), mat=mats["cyan_eye"], parent=root)
    C.make_lathe("BujjiEyeGlint", [(0.0, -0.006), (0.028, 0.0), (0.0, 0.006)], segments=18, location=(0, -0.268, 0.0), rotation=(math.radians(90), 0, 0), mat=mats["white_rim"], parent=root)

    # Rear Sensor/Thruster Port
    C.make_lathe("BujjiRearPort", [(0.0, -0.02), (0.075, -0.015), (0.075, 0.015), (0.0, 0.02)], segments=24, location=(0, 0.248, 0.0), rotation=(math.radians(90), 0, 0), mat=mats["carbon"], parent=root)
    C.make_lathe("BujjiRearGlow", [(0.0, -0.01), (0.048, 0.0), (0.0, 0.01)], segments=20, location=(0, 0.260, 0.0), rotation=(math.radians(90), 0, 0), mat=mats["cyan_eye"], parent=root)

    # Side Circular Turbine Vents & Lower Angled Thruster Pods
    for s in (-1, 1):
        C.make_lathe(f"BujjiSideVent_{s}", [(0.0, -0.022), (0.075, -0.018), (0.075, 0.018), (0.0, 0.022)], segments=20, location=(s * 0.250, 0.0, 0.0), rotation=(0, math.radians(90), 0), mat=mats["carbon"], parent=root)
        C.make_lathe(f"BujjiThrusterPod_{s}", [(0.0, -0.055), (0.048, -0.045), (0.052, 0.035), (0.0, 0.045)], segments=16, location=(s * 0.165, -0.06, -0.195), rotation=(0, s * math.radians(32), 0), mat=mats["carbon"], parent=root)
        C.make_lathe(f"BujjiFlame_{s}", [(0.002, 0.11), (0.034, 0.0), (0.0, 0.0)], segments=12, location=(s * 0.195, -0.06, -0.245), rotation=(math.radians(180), s * math.radians(32), 0), mat=mats["flame"], parent=root, cap_bottom=False)

    # Dual Top Whip Antennas
    for ax, ay, ah in ((-0.035, 0.02, 0.22), (0.025, 0.04, 0.16)):
        C.make_sculpted_tube(
            f"BujjiAntenna_{ax:.2f}",
            [((ax, ay, 0.24), 0.008, 0.008), ((ax + 0.015, ay + 0.03, 0.24 + ah), 0.004, 0.004)],
            segments=8, mat=mats["carbon"], parent=root
        )

    out = C.export_glb([root], "companion_bujji.glb", apply_modifiers=True)
    return out


if __name__ == "__main__":
    build_bhairava()
    C.render_turntable_preview("bhairava", focus_center=(0, 0, 1.00), cam_dist=2.95, res=512)
    build_bujji()
    print("HERO BUILD COMPLETE")
