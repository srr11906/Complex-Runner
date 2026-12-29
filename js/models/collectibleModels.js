/**
 * COMPLEX RUNNER - Next-Gen 3D Sci-Fi Runner
 * High-Resolution 3D Collectible & Color-Coded Power-Up Models
 * - 3D Royal Gold & Neon Cyan Delta Coin (commit 6b7a03c heritage, merged to 5 draw calls)
 *   with theme-adaptive palette: icy Royal Gold + Electric Cyan in The Complex,
 *   burnished warm desert Gold + Turquoise/Sunlit Core in The Wasteland.
 * - Zero-text iconic power-up silhouettes: unique color theme, unique geometric floor halo
 *   (Circle / Dual-Ring / Hexagon / Octagon), sleek vertical sky beacon, and pure
 *   translucent icon-only holographic crest floating above each bubble.
 */

import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import * as BufferGeometryUtils from "three/addons/utils/BufferGeometryUtils.js";
import { CONFIG } from "../config.js?v=20261109_landing_recovery_v85";
import { assetLoader } from "./assetLoader3D.js?v=20261228_batch3_v98";

const POWERUP_THEMES = {
  magnet: {
    hex: 0xFF2A4D,
    css: "#FF2A4D",
    glow: "#FF6B81",
    ringHex: 0xFF8FA3,
    sphereOpacity: 0.22,
    floorGeoKey: "floorRingCircle"
  },
  jetpack: {
    hex: 0xFF7A00,
    css: "#FF7A00",
    glow: "#FFB347",
    ringHex: 0xFFD08A,
    sphereOpacity: 0.22,
    floorGeoKey: "floorRingCircle"
  },
  shield: {
    hex: 0x00E5FF,
    css: "#00E5FF",
    glow: "#7CEFFF",
    ringHex: 0xE0FFFF,
    sphereOpacity: 0.22,
    floorGeoKey: "floorRingHex"
  },
  multiplier: {
    hex: 0x10E86A,
    css: "#10E86A",
    glow: "#FDE047",
    ringHex: 0xFDE047,
    sphereOpacity: 0.22,
    floorGeoKey: "floorRingOct"
  }
};

const COIN_THEME_PALETTES = {
  complex: {
    goldArmor: 0xFFD426,
    goldArmorEmissive: 0xB45309,
    goldArmorEmissiveInt: 0.42,
    goldArmorRough: 0.16,
    goldArmorMetal: 0.88,
    goldSatin: 0xF5A800,
    goldSatinEmissive: 0xC26204,
    goldSatinEmissiveInt: 0.34,
    goldSatinRough: 0.24,
    goldSatinMetal: 0.84,
    goldTrim: 0xFFF3B0,
    goldTrimEmissive: 0xFACC15,
    goldTrimEmissiveInt: 0.30,
    goldTrimRough: 0.08,
    goldTrimMetal: 0.94,
    neonCyan: 0x00FFFF,
    neonCyanCore: 0xECFFFF
  },
  wasteland: {
    goldArmor: 0xEDAE28,
    goldArmorEmissive: 0x8F4008,
    goldArmorEmissiveInt: 0.38,
    goldArmorRough: 0.22,
    goldArmorMetal: 0.84,
    goldSatin: 0xC97A12,
    goldSatinEmissive: 0x8A340E,
    goldSatinEmissiveInt: 0.28,
    goldSatinRough: 0.30,
    goldSatinMetal: 0.78,
    goldTrim: 0xFFE094,
    goldTrimEmissive: 0xD97706,
    goldTrimEmissiveInt: 0.26,
    goldTrimRough: 0.14,
    goldTrimMetal: 0.90,
    neonCyan: 0x22DFCC,
    neonCyanCore: 0xFFF0BE
  }
};

function normalizeForMerge(rawGeo) {
  const g = rawGeo.index ? rawGeo.toNonIndexed() : rawGeo.clone();
  if (!g.attributes.normal) g.computeVertexNormals();
  // Strip extra attributes (uv, color, etc.) so all merged sub-geometries share exact layout
  for (const attrName of Object.keys(g.attributes)) {
    if (attrName !== "position" && attrName !== "normal") {
      g.deleteAttribute(attrName);
    }
  }
  return g;
}

function mergeGroupParts(list) {
  const normalized = list.map(normalizeForMerge);
  const merged = BufferGeometryUtils.mergeGeometries(normalized, false);
  for (let i = 0; i < normalized.length; i++) normalized[i].dispose();
  for (let i = 0; i < list.length; i++) list[i].dispose();
  if (merged) merged.computeBoundingSphere();
  return merged;
}

function createDeltaShape(radius) {
  const s = new THREE.Shape();
  for (let i = 0; i < 3; i++) {
    // Point upright (apex at top +Y) matching commit 6b7a03c's Delta coin emblem
    const ang = Math.PI / 2 + (i * 2 * Math.PI) / 3;
    const x = Math.cos(ang) * radius;
    const y = Math.sin(ang) * radius;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  return s;
}

function drawBadgeIcon(ctx, type, cx, cy, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (type === "magnet") {
    // High-contrast bold horseshoe magnet (pure silhouette, zero text)
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(0, 4, 22, Math.PI, 0, true);
    ctx.lineTo(22, -22);
    ctx.moveTo(-22, 4);
    ctx.lineTo(-22, -22);
    ctx.stroke();

    ctx.strokeStyle = color;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(0, 4, 22, Math.PI, 0, true);
    ctx.lineTo(22, -22);
    ctx.moveTo(-22, 4);
    ctx.lineTo(-22, -22);
    ctx.stroke();

    ctx.fillStyle = "#F8FAFC";
    ctx.fillRect(-29, -28, 14, 11);
    ctx.fillRect(15, -28, 14, 11);
    // Tiny cyan spark arc between tips
    ctx.strokeStyle = "#7CEFFF";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-11, -24);
    ctx.lineTo(-3, -31);
    ctx.lineTo(3, -21);
    ctx.lineTo(11, -28);
    ctx.stroke();
  } else if (type === "jetpack") {
    // Bold dual rocket thruster silhouette + cream/orange plasma exhausts
    for (const dx of [-13, 13]) {
      ctx.fillStyle = "#FFF7ED";
      ctx.beginPath();
      ctx.moveTo(dx - 8, -14);
      ctx.lineTo(dx, -29);
      ctx.lineTo(dx + 8, -14);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = color;
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(dx - 9, -15, 18, 30, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#FEF08A";
      ctx.beginPath();
      ctx.moveTo(dx - 7, 15);
      ctx.lineTo(dx + 7, 15);
      ctx.lineTo(dx, 33);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = "#E2E8F0";
    ctx.fillRect(-16, -4, 32, 8);
  } else if (type === "shield") {
    // Bold hexagonal Aegis shield with luminous inner star core
    ctx.beginPath();
    ctx.moveTo(0, -30);
    ctx.lineTo(25, -15);
    ctx.lineTo(25, 9);
    ctx.lineTo(0, 30);
    ctx.lineTo(-25, 9);
    ctx.lineTo(-25, -15);
    ctx.closePath();
    ctx.fillStyle = "rgba(0, 229, 255, 0.38)";
    ctx.fill();
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 6.5;
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = 3.5;
    ctx.stroke();

    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2;
      ctx.lineTo(Math.cos(ang) * 10, Math.sin(ang) * 10);
      ctx.lineTo(Math.cos(ang + Math.PI / 4) * 3.5, Math.sin(ang + Math.PI / 4) * 3.5);
    }
    ctx.closePath();
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
  } else {
    // Pure radiant starburst + bold golden "2×" numeral symbol (no word label)
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI) / 4 - Math.PI / 2;
      const r = i % 2 === 0 ? 32 : 20;
      const px = Math.cos(ang) * r;
      const py = Math.sin(ang) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = "rgba(16, 232, 106, 0.30)";
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.font = "900 38px 'Orbitron', 'Inter', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 6;
    ctx.strokeStyle = "rgba(8, 22, 14, 0.90)";
    ctx.strokeText("2×", 0, 2);
    ctx.fillStyle = "#FEF08A";
    ctx.fillText("2×", 0, 2);
  }
  ctx.restore();
}

export class CollectibleFactory3D {
  constructor() {
    this.materials = {
      // 1. Gleaming Minted Royal Gold Body
      goldArmor: new THREE.MeshStandardMaterial({
        color: 0xFFD426,
        metalness: 0.88,
        roughness: 0.16,
        emissive: 0xB45309,
        emissiveIntensity: 0.42
      }),

      // 2. Warm Satin Gold Inner Medallion Inset
      goldSatin: new THREE.MeshStandardMaterial({
        color: 0xF5A800,
        metalness: 0.84,
        roughness: 0.24,
        emissive: 0xC26204,
        emissiveIntensity: 0.34
      }),

      // 3. Champagne Gold Raised Beveled Rim, Milled Ribs & Delta Casing
      goldTrim: new THREE.MeshStandardMaterial({
        color: 0xFFF3B0,
        metalness: 0.94,
        roughness: 0.08,
        emissive: 0xFACC15,
        emissiveIntensity: 0.30
      }),

      // 4. Ultra-Vibrant Unlit Neon Cyan (Instant visibility from all angles/distances)
      neonCyan: new THREE.MeshBasicMaterial({
        color: 0x00FFFF
      }),

      // 4b. Hot-White Neon Core
      neonCyanCore: new THREE.MeshBasicMaterial({
        color: 0xECFFFF
      }),

      // 4c. Backwards-compat alias
      emblemCore: new THREE.MeshBasicMaterial({
        color: 0x00FFFF
      }),

      // Power-up procedural fallback materials
      magnetRed: new THREE.MeshStandardMaterial({
        color: 0xFF2A4D,
        metalness: 0.86,
        roughness: 0.20,
        emissive: 0x7F1D1D,
        emissiveIntensity: 0.35
      }),
      chromeSilver: new THREE.MeshStandardMaterial({
        color: 0xF1F5F9,
        metalness: 0.96,
        roughness: 0.12
      }),
      inductionCopper: new THREE.MeshStandardMaterial({
        color: 0xF59E0B,
        metalness: 0.90,
        roughness: 0.20
      }),
      jetpackTitanium: new THREE.MeshStandardMaterial({
        color: 0x475569,
        metalness: 0.88,
        roughness: 0.26,
        emissive: 0x0F172A,
        emissiveIntensity: 0.20
      }),
      jetpackGold: new THREE.MeshStandardMaterial({
        color: 0xFF7A00,
        metalness: 0.88,
        roughness: 0.20,
        emissive: 0x9A3412,
        emissiveIntensity: 0.25
      }),
      jetpackFlame: new THREE.MeshBasicMaterial({
        color: 0xFF8C1A
      }),
      shieldCyan: new THREE.MeshStandardMaterial({
        color: 0x00E5FF,
        roughness: 0.14,
        metalness: 0.90,
        emissive: 0x00E5FF,
        emissiveIntensity: 0.72
      }),
      multiplierEmerald: new THREE.MeshStandardMaterial({
        color: 0x10E86A,
        roughness: 0.16,
        metalness: 0.85,
        emissive: 0x059669,
        emissiveIntensity: 0.55
      })
    };

    // Build unique high-contrast bubble, ring, ground halo, vertical beacon, and billboard materials per power-up
    this.powerupVisuals = {};
    for (const [key, theme] of Object.entries(POWERUP_THEMES)) {
      const badgeTex = this._createBadgeTexture(key, theme);
      this.powerupVisuals[key] = {
        theme,
        bubbleSphere: new THREE.MeshPhongMaterial({
          color: theme.hex,
          emissive: theme.hex,
          emissiveIntensity: 0.25,
          transparent: true,
          opacity: theme.sphereOpacity,
          shininess: 95,
          specular: 0xFFFFFF,
          depthWrite: false,
          side: THREE.DoubleSide
        }),
        ringPrimary: new THREE.MeshBasicMaterial({
          color: theme.hex,
          transparent: true,
          opacity: 0.92,
          side: THREE.DoubleSide
        }),
        ringAccent: new THREE.MeshBasicMaterial({
          color: theme.ringHex,
          transparent: true,
          opacity: 0.86,
          side: THREE.DoubleSide
        }),
        floorRing: new THREE.MeshBasicMaterial({
          color: theme.hex,
          transparent: true,
          opacity: 0.92,
          side: THREE.DoubleSide,
          depthWrite: false
        }),
        floorGlowDisc: new THREE.MeshBasicMaterial({
          color: theme.hex,
          transparent: true,
          opacity: 0.30,
          side: THREE.DoubleSide,
          depthWrite: false
        }),
        beaconBeam: new THREE.MeshBasicMaterial({
          map: this._createBeaconGradientTexture(theme.css),
          transparent: true,
          opacity: 0.38,
          side: THREE.DoubleSide,
          depthWrite: false
        }),
        badgeSpriteMat: new THREE.SpriteMaterial({
          map: badgeTex,
          transparent: true,
          depthWrite: false,
          depthTest: true
        })
      };
    }

    // Build ONE merged set of 5 shared BufferGeometries for the 3D Royal Gold + Cyan Delta Coin
    this.coinGeos = this._buildMerged3DCoinGeometries();

    // Shared power-up geometries (unique floor halo shapes: Circle, Hexagon, Octagon!)
    this.geometries = {
      bubbleSphere: new THREE.SphereGeometry(0.86, 18, 14),
      bubbleRingMajor: new THREE.TorusGeometry(0.92, 0.032, 8, 30),
      bubbleRingMinor: new THREE.TorusGeometry(0.92, 0.022, 8, 30),
      floorRingCircle: new THREE.RingGeometry(0.68, 1.04, 32),
      floorRingHex: new THREE.RingGeometry(0.68, 1.08, 6),
      floorRingOct: new THREE.RingGeometry(0.68, 1.06, 8),
      floorGlowDisc: new THREE.CircleGeometry(0.72, 24),
      beaconBeam: new THREE.CylinderGeometry(0.14, 0.58, 6.6, 16, 1, true),

      // Fallbacks (used only if GLB fails to load)
      magnetArch: new THREE.TorusGeometry(0.36, 0.095, 12, 28, Math.PI),
      magnetTip: new THREE.BoxGeometry(0.19, 0.19, 0.19),
      magnetCoil: new THREE.TorusGeometry(0.11, 0.024, 6, 16),
      magnetArc: new THREE.TorusGeometry(0.36, 0.026, 6, 20, Math.PI),
      magnetSpark: new THREE.SphereGeometry(0.065, 8, 8),

      jetpackRocket: new THREE.CylinderGeometry(0.13, 0.13, 0.56, 16),
      jetpackCone: new THREE.ConeGeometry(0.13, 0.20, 16),
      jetpackNozzle: new THREE.ConeGeometry(0.15, 0.18, 14),
      jetpackFlare: new THREE.ConeGeometry(0.11, 0.32, 12),
      jetpackHarness: new THREE.BoxGeometry(0.32, 0.22, 0.14),
      jetpackManifold: new THREE.CylinderGeometry(0.045, 0.045, 0.34, 8),

      shieldHex: new THREE.CylinderGeometry(0.45, 0.45, 0.10, 6),
      shieldStar: new THREE.OctahedronGeometry(0.24, 0),
      shieldRing: new THREE.TorusGeometry(0.47, 0.036, 8, 24),
      shieldTrace: new THREE.BoxGeometry(0.034, 0.045, 0.84),
      coinCenterDot: new THREE.SphereGeometry(0.055, 8, 8),

      multiplierCrest: new THREE.CylinderGeometry(0.44, 0.44, 0.10, 8),
      multiplierRing: new THREE.TorusGeometry(0.47, 0.038, 8, 24),
      multiplierRib: new THREE.BoxGeometry(0.045, 0.075, 0.94),
      numBarH: new THREE.BoxGeometry(0.16, 0.05, 0.08),
      numBarV: new THREE.BoxGeometry(0.05, 0.09, 0.08),
      numBarDiag: new THREE.BoxGeometry(0.17, 0.05, 0.08),
      xBarDiag: new THREE.BoxGeometry(0.22, 0.05, 0.08)
    };
  }

  _buildMerged3DCoinGeometries() {
    const armorParts = [];
    const satinParts = [];
    const trimParts = [];
    const cyanParts = [];
    const coreParts = [];

    // 1. Thick Minted Gold Base Plate + Edge Groove Ring
    const plate = new THREE.CylinderGeometry(0.375, 0.375, 0.105, 28);
    plate.rotateX(Math.PI / 2);
    armorParts.push(plate);

    const midGroove = new THREE.TorusGeometry(0.388, 0.034, 10, 28);
    armorParts.push(midGroove);

    // 2. Stepped Warm Satin Gold Inner Medallion Disc (recessed inside rims)
    const innerDisc = new THREE.CylinderGeometry(0.285, 0.285, 0.108, 28);
    innerDisc.rotateX(Math.PI / 2);
    satinParts.push(innerDisc);

    // 3. Double Raised Beveled Champagne Gold Outer Rims (Front & Back) + Inner Bezels
    for (const side of [-1, 1]) {
      const outerLip = new THREE.TorusGeometry(0.352, 0.032, 10, 28);
      outerLip.translate(0, 0, side * 0.050);
      trimParts.push(outerLip);

      const innerBezel = new THREE.TorusGeometry(0.275, 0.017, 8, 28);
      innerBezel.translate(0, 0, side * 0.056);
      trimParts.push(innerBezel);
    }

    // 4. 16 Properly Seated Radial Milled Edge Notches (No piercing rods!)
    for (let i = 0; i < 16; i++) {
      const ang = (i * Math.PI * 2) / 16;
      const notch = new THREE.BoxGeometry(0.030, 0.040, 0.098);
      notch.rotateZ(ang);
      notch.translate(Math.cos(ang) * 0.405, Math.sin(ang) * 0.405, 0);
      trimParts.push(notch);
    }

    // 5. True Extruded Beveled 3D Delta Emblem on BOTH Faces (Front +Z and Back -Z)
    const frameShape = createDeltaShape(0.194);
    const triShape = createDeltaShape(0.152);
    const coreShape = createDeltaShape(0.088);

    const frameOpts = { depth: 0.022, bevelEnabled: true, bevelThickness: 0.011, bevelSize: 0.009, bevelSegments: 2 };
    const triOpts = { depth: 0.026, bevelEnabled: true, bevelThickness: 0.009, bevelSize: 0.007, bevelSegments: 2 };
    const coreOpts = { depth: 0.018, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.005, bevelSegments: 1 };

    const vertexAngles = [Math.PI / 2, Math.PI / 2 + (2 * Math.PI) / 3, Math.PI / 2 + (4 * Math.PI) / 3];

    for (const side of [-1, 1]) {
      // Glowing Neon Cyan Cyber Ring framing the Delta
      const neonRing = new THREE.TorusGeometry(0.228, 0.015, 8, 28);
      neonRing.translate(0, 0, side * 0.062);
      cyanParts.push(neonRing);

      // Chiseled Gold Extruded Delta Frame
      const frame = new THREE.ExtrudeGeometry(frameShape, frameOpts);
      if (side === 1) frame.translate(0, 0, 0.048);
      else frame.translate(0, 0, -0.048 - frameOpts.depth);
      trimParts.push(frame);

      // Raised Solid Neon Cyan Delta Prism
      const tri = new THREE.ExtrudeGeometry(triShape, triOpts);
      if (side === 1) tri.translate(0, 0, 0.058);
      else tri.translate(0, 0, -0.058 - triOpts.depth);
      cyanParts.push(tri);

      // Hot-White Center Delta Relief Core
      const core = new THREE.ExtrudeGeometry(coreShape, coreOpts);
      if (side === 1) core.translate(0, 0, 0.072);
      else core.translate(0, 0, -0.072 - coreOpts.depth);
      coreParts.push(core);

      // 3 Corner Glow Capacitors + 3 Micro-Conduit Traces connecting to the neon ring
      for (const ang of vertexAngles) {
        const cap = new THREE.SphereGeometry(0.025, 6, 6);
        cap.translate(Math.cos(ang) * 0.156, Math.sin(ang) * 0.156, side * 0.076);
        coreParts.push(cap);

        const conduit = new THREE.BoxGeometry(0.078, 0.020, 0.018);
        conduit.rotateZ(ang);
        conduit.translate(Math.cos(ang) * 0.192, Math.sin(ang) * 0.192, side * 0.064);
        cyanParts.push(conduit);
      }
    }

    return {
      goldArmor: mergeGroupParts(armorParts),
      goldSatin: mergeGroupParts(satinParts),
      goldTrim: mergeGroupParts(trimParts),
      neonCyan: mergeGroupParts(cyanParts),
      neonCyanCore: mergeGroupParts(coreParts)
    };
  }

  _createBeaconGradientTexture(hexCss) {
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 128;
    const ctx = canvas.getContext("2d");
    const grad = ctx.createLinearGradient(0, 128, 0, 0);
    grad.addColorStop(0.0, hexCss);
    grad.addColorStop(0.35, hexCss);
    grad.addColorStop(0.85, "rgba(0, 0, 0, 0)");
    grad.addColorStop(1.0, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 128);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  /**
   * Adapt coin material tone seamlessly to the active map:
   * - complex: keeps the exact crisp Royal Gold + Electric Cyan palette
   * - wasteland: shifts slightly warmer into burnished desert Gold + Turquoise/Sunlit Core
   */
  setTheme(theme = "wasteland") {
    const isComplex = theme === "complex" || theme === "complex_beta";
    const pal = isComplex ? COIN_THEME_PALETTES.complex : COIN_THEME_PALETTES.wasteland;

    this.materials.goldArmor.color.setHex(pal.goldArmor);
    this.materials.goldArmor.emissive.setHex(pal.goldArmorEmissive);
    this.materials.goldArmor.emissiveIntensity = pal.goldArmorEmissiveInt;
    this.materials.goldArmor.roughness = pal.goldArmorRough;
    this.materials.goldArmor.metalness = pal.goldArmorMetal;

    this.materials.goldSatin.color.setHex(pal.goldSatin);
    this.materials.goldSatin.emissive.setHex(pal.goldSatinEmissive);
    this.materials.goldSatin.emissiveIntensity = pal.goldSatinEmissiveInt;
    this.materials.goldSatin.roughness = pal.goldSatinRough;
    this.materials.goldSatin.metalness = pal.goldSatinMetal;

    this.materials.goldTrim.color.setHex(pal.goldTrim);
    this.materials.goldTrim.emissive.setHex(pal.goldTrimEmissive);
    this.materials.goldTrim.emissiveIntensity = pal.goldTrimEmissiveInt;
    this.materials.goldTrim.roughness = pal.goldTrimRough;
    this.materials.goldTrim.metalness = pal.goldTrimMetal;

    this.materials.neonCyan.color.setHex(pal.neonCyan);
    this.materials.neonCyanCore.color.setHex(pal.neonCyanCore);
  }

  _createBadgeTexture(type, theme) {
    // Pure translucent icon-only holographic crest (ZERO text, ZERO bulky pill box!)
    const size = 128;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    const cx = size / 2;
    const cy = size / 2;

    ctx.clearRect(0, 0, size, size);

    // Subtle soft glowing halo disc behind the icon for instant readability on bright sky/sand
    const halo = ctx.createRadialGradient(cx, cy, 10, cx, cy, 58);
    halo.addColorStop(0.0, "rgba(10, 15, 28, 0.72)");
    halo.addColorStop(0.58, "rgba(10, 15, 28, 0.34)");
    halo.addColorStop(1.0, "rgba(10, 15, 28, 0.0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, 58, 0, Math.PI * 2);
    ctx.fill();

    // Sleek distinct outer emblem ring shape per power-up (Circle / Up-Triangle / Hex / Diamond!)
    ctx.save();
    ctx.shadowColor = theme.css;
    ctx.shadowBlur = 12;
    ctx.strokeStyle = theme.css;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    if (type === "magnet") {
      ctx.arc(cx, cy, 50, 0, Math.PI * 2);
    } else if (type === "jetpack") {
      ctx.moveTo(cx, 12);
      ctx.lineTo(114, 102);
      ctx.lineTo(14, 102);
      ctx.closePath();
    } else if (type === "shield") {
      for (let i = 0; i < 6; i++) {
        const ang = (i * Math.PI) / 3 - Math.PI / 2;
        const px = cx + Math.cos(ang) * 51;
        const py = cy + Math.sin(ang) * 51;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else {
      ctx.moveTo(cx, 10);
      ctx.lineTo(118, cy);
      ctx.lineTo(cx, 118);
      ctx.lineTo(10, cy);
      ctx.closePath();
    }
    ctx.stroke();
    ctx.restore();

    drawBadgeIcon(ctx, type, cx, type === "jetpack" ? cy + 8 : cy, theme.css);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return tex;
  }

  _buildPowerupShell(group, typeKey, floorOffsetY = -1.14) {
    const vis = this.powerupVisuals[typeKey] || this.powerupVisuals.shield;

    // 1. Stationary vertical beacon pillar & unique geometric floor halo ring
    const beaconGroup = new THREE.Group();

    const floorGeo = this.geometries[vis.theme.floorGeoKey] || this.geometries.floorRingCircle;
    const floorRing = new THREE.Mesh(floorGeo, vis.floorRing);
    floorRing.rotation.x = -Math.PI / 2;
    floorRing.position.y = floorOffsetY;
    beaconGroup.add(floorRing);

    if (typeKey === "jetpack") {
      // Extra concentric inner ring instantly distinguishes orange Jetpack floor ring from red Magnet!
      const innerRing = new THREE.Mesh(this.geometries.floorRingCircle, vis.ringAccent);
      innerRing.rotation.x = -Math.PI / 2;
      innerRing.scale.set(0.58, 0.58, 1);
      innerRing.position.y = floorOffsetY + 0.005;
      beaconGroup.add(innerRing);
    }

    const floorDisc = new THREE.Mesh(this.geometries.floorGlowDisc, vis.floorGlowDisc);
    floorDisc.rotation.x = -Math.PI / 2;
    floorDisc.position.y = floorOffsetY - 0.01;
    beaconGroup.add(floorDisc);

    const beam = new THREE.Mesh(this.geometries.beaconBeam, vis.beaconBeam);
    beam.position.y = floorOffsetY + 3.3;
    beaconGroup.add(beam);

    // 2. Sleek pure icon-only holographic crest (ZERO text, ZERO boxy banner!)
    const badge = new THREE.Sprite(vis.badgeSpriteMat);
    badge.scale.set(1.42, 1.42, 1);
    badge.position.set(0, 1.72, 0);
    badge.renderOrder = 10;
    beaconGroup.add(badge);

    group.add(beaconGroup);

    // 3. Spinning inner container (bubble + gyro rings + 3D icon model spin independently!)
    const spinRoot = new THREE.Group();

    const bubble = new THREE.Mesh(this.geometries.bubbleSphere, vis.bubbleSphere);
    spinRoot.add(bubble);

    const ring1 = new THREE.Mesh(this.geometries.bubbleRingMajor, vis.ringPrimary);
    ring1.rotation.x = Math.PI / 4;
    ring1.rotation.y = 0.2;
    spinRoot.add(ring1);

    const ring2 = new THREE.Mesh(this.geometries.bubbleRingMinor, vis.ringAccent);
    ring2.rotation.x = -Math.PI / 4;
    ring2.rotation.y = -0.2;
    spinRoot.add(ring2);

    group.add(spinRoot);
    group.userData.spinRoot = spinRoot;
    group.userData.floorRing = floorRing;
    group.userData.beaconGroup = beaconGroup;
    group.userData.themeColor = vis.theme.hex;
    return spinRoot;
  }

  /**
   * True 3D Royal Gold & Neon Cyan Delta Coin (restored & elevated from commit 6b7a03c)
   * Only 5 draw calls per coin via merged shared BufferGeometries.
   */
  createCoin() {
    const group = new THREE.Group();
    group.userData.type = "coin";
    group.userData.points = CONFIG.UNITS_PER_COIN;

    group.add(new THREE.Mesh(this.coinGeos.goldArmor, this.materials.goldArmor));
    group.add(new THREE.Mesh(this.coinGeos.goldSatin, this.materials.goldSatin));
    group.add(new THREE.Mesh(this.coinGeos.goldTrim, this.materials.goldTrim));
    group.add(new THREE.Mesh(this.coinGeos.neonCyan, this.materials.neonCyan));
    group.add(new THREE.Mesh(this.coinGeos.neonCyanCore, this.materials.neonCyanCore));

    group.userData.radius = 0.55;
    return group;
  }

  /**
   * High-Tech 3D Horseshoe Magnet — Crimson Red Theme + MAGNET Billboard Beacon
   */
  createMagnet(floorOffsetY = -1.14) {
    const group = new THREE.Group();
    group.userData.type = "powerup";
    group.userData.powerupType = "magnet";
    group.userData.duration = CONFIG.MAGNET_DURATION;

    const spinRoot = this._buildPowerupShell(group, "magnet", floorOffsetY);

    if (assetLoader.has("pickup_magnet_orb")) {
      const magnetModel = assetLoader.createInstance("pickup_magnet_orb", {
        targetHeight: 1.32,
        targetWidth: 1.18
      });
      if (magnetModel) {
        const h = magnetModel.userData?.scaledSize?.y || 1.32;
        magnetModel.position.set(0, -h * 0.5, 0);
        spinRoot.add(magnetModel);
      }
    } else {
      const arch = new THREE.Mesh(this.geometries.magnetArch, this.materials.magnetRed);
      arch.rotation.z = Math.PI;
      spinRoot.add(arch);

      for (const x of [-0.36, 0.36]) {
        const tip = new THREE.Mesh(this.geometries.magnetTip, this.materials.chromeSilver);
        tip.position.set(x, -0.1, 0);
        spinRoot.add(tip);

        const coil = new THREE.Mesh(this.geometries.magnetCoil, this.materials.inductionCopper);
        coil.position.set(x, 0.05, 0);
        coil.rotation.x = Math.PI / 2;
        spinRoot.add(coil);

        const spark = new THREE.Mesh(this.geometries.magnetSpark, this.materials.emblemCore);
        spark.position.set(x, -0.22, 0);
        spinRoot.add(spark);
      }

      const arc = new THREE.Mesh(this.geometries.magnetArc, this.materials.emblemCore);
      arc.position.set(0, -0.1, 0);
      spinRoot.add(arc);
    }

    group.userData.radius = 0.85;
    return group;
  }

  /**
   * Dual Titanium Rocket Jetpack — Rocket Orange Theme + JETPACK Billboard Beacon
   */
  createJetpack(floorOffsetY = -1.14) {
    const group = new THREE.Group();
    group.userData.type = "powerup";
    group.userData.powerupType = "jetpack";
    group.userData.duration = CONFIG.JETPACK_DURATION;

    const spinRoot = this._buildPowerupShell(group, "jetpack", floorOffsetY);

    if (assetLoader.has("pickup_battery_cell")) {
      const jetpackModel = assetLoader.createInstance("pickup_battery_cell", {
        targetHeight: 1.38,
        targetWidth: 1.18
      });
      if (jetpackModel) {
        const h = jetpackModel.userData?.scaledSize?.y || 1.38;
        jetpackModel.position.set(0, -h * 0.5, 0);
        spinRoot.add(jetpackModel);
      }
    } else {
      for (const x of [-0.22, 0.22]) {
        const rocket = new THREE.Mesh(this.geometries.jetpackRocket, this.materials.jetpackTitanium);
        rocket.position.x = x;
        spinRoot.add(rocket);

        const shroud = new THREE.Mesh(this.geometries.jetpackCone, this.materials.jetpackGold);
        shroud.position.set(x, 0.36, 0);
        spinRoot.add(shroud);

        const nozzle = new THREE.Mesh(this.geometries.jetpackNozzle, this.materials.chromeSilver);
        nozzle.rotation.x = Math.PI;
        nozzle.position.set(x, -0.35, 0);
        spinRoot.add(nozzle);

        const flame = new THREE.Mesh(this.geometries.jetpackFlare, this.materials.jetpackFlame);
        flame.rotation.x = Math.PI;
        flame.position.set(x, -0.54, 0);
        spinRoot.add(flame);
      }

      const harness = new THREE.Mesh(this.geometries.jetpackHarness, this.materials.chromeSilver);
      spinRoot.add(harness);

      const manifold = new THREE.Mesh(this.geometries.jetpackManifold, this.materials.inductionCopper);
      manifold.rotation.z = Math.PI / 2;
      manifold.position.set(0, 0.12, 0.04);
      spinRoot.add(manifold);
    }

    group.userData.radius = 0.85;
    return group;
  }

  /**
   * Hexagonal Aegis Force Shield — Electric Cyan Theme + SHIELD Billboard Beacon
   */
  createShield(floorOffsetY = -1.14) {
    const group = new THREE.Group();
    group.userData.type = "powerup";
    group.userData.powerupType = "shield";

    const spinRoot = this._buildPowerupShell(group, "shield", floorOffsetY);

    if (assetLoader.has("pickup_shield_bubble")) {
      const shieldModel = assetLoader.createInstance("pickup_shield_bubble", {
        targetHeight: 1.30,
        targetWidth: 1.18
      });
      if (shieldModel) {
        const h = shieldModel.userData?.scaledSize?.y || 1.30;
        shieldModel.position.set(0, -h * 0.5, 0);
        spinRoot.add(shieldModel);
      }
    } else {
      const shieldMesh = new THREE.Mesh(this.geometries.shieldHex, this.materials.shieldCyan);
      shieldMesh.rotation.x = Math.PI / 2;
      spinRoot.add(shieldMesh);

      const ring = new THREE.Mesh(this.geometries.shieldRing, this.materials.chromeSilver);
      spinRoot.add(ring);

      for (const angle of [0, Math.PI / 3, (2 * Math.PI) / 3]) {
        const trace = new THREE.Mesh(this.geometries.shieldTrace, this.materials.chromeSilver);
        trace.rotation.z = angle;
        spinRoot.add(trace);
      }

      const star = new THREE.Mesh(this.geometries.shieldStar, this.materials.chromeSilver);
      star.position.z = 0.07;
      spinRoot.add(star);

      const coreNode = new THREE.Mesh(this.geometries.coinCenterDot, this.materials.emblemCore);
      coreNode.position.z = 0.09;
      spinRoot.add(coreNode);
    }

    group.userData.radius = 0.85;
    return group;
  }

  /**
   * Emerald-Gold 2X Score Multiplier — Emerald/Gold Theme + 2X UNITS Billboard Beacon
   */
  createMultiplier(floorOffsetY = -1.14) {
    const group = new THREE.Group();
    group.userData.type = "powerup";
    group.userData.powerupType = "multiplier";
    group.userData.duration = CONFIG.DOUBLE_POINTS_DURATION;

    const spinRoot = this._buildPowerupShell(group, "multiplier", floorOffsetY);

    if (assetLoader.has("pickup_multiplier_star")) {
      const starModel = assetLoader.createInstance("pickup_multiplier_star", {
        targetHeight: 1.30,
        targetWidth: 1.25
      });
      if (starModel) {
        const h = starModel.userData?.scaledSize?.y || 1.30;
        starModel.position.set(0, -h * 0.5, 0);
        spinRoot.add(starModel);
      }
    } else {
      const crest = new THREE.Mesh(this.geometries.multiplierCrest, this.materials.multiplierEmerald);
      crest.rotation.x = Math.PI / 2;
      spinRoot.add(crest);

      const ring = new THREE.Mesh(this.geometries.multiplierRing, this.materials.goldTrim);
      spinRoot.add(ring);

      for (const angle of [0, Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4]) {
        const rib = new THREE.Mesh(this.geometries.multiplierRib, this.materials.goldArmor);
        rib.rotation.z = angle;
        spinRoot.add(rib);
      }

      const bar2Top = new THREE.Mesh(this.geometries.numBarH, this.materials.goldTrim);
      bar2Top.position.set(-0.14, 0.12, 0.08);
      spinRoot.add(bar2Top);

      const bar2Right = new THREE.Mesh(this.geometries.numBarV, this.materials.goldTrim);
      bar2Right.position.set(-0.065, 0.06, 0.08);
      spinRoot.add(bar2Right);

      const bar2Diag = new THREE.Mesh(this.geometries.numBarDiag, this.materials.goldTrim);
      bar2Diag.position.set(-0.14, -0.01, 0.08);
      bar2Diag.rotation.z = 0.55;
      spinRoot.add(bar2Diag);

      const bar2Base = new THREE.Mesh(this.geometries.numBarH, this.materials.goldTrim);
      bar2Base.position.set(-0.14, -0.10, 0.08);
      spinRoot.add(bar2Base);

      const barX1 = new THREE.Mesh(this.geometries.xBarDiag, this.materials.goldTrim);
      barX1.position.set(0.14, 0.01, 0.08);
      barX1.rotation.z = Math.PI / 4;
      spinRoot.add(barX1);

      const barX2 = new THREE.Mesh(this.geometries.xBarDiag, this.materials.goldTrim);
      barX2.position.set(0.14, 0.01, 0.08);
      barX2.rotation.z = -Math.PI / 4;
      spinRoot.add(barX2);
    }

    group.userData.radius = 0.85;
    return group;
  }
}
