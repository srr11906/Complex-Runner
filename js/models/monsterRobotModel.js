/**
 * COMPLEX RUNNER - Next-Gen 3D Sci-Fi Runner
 * Movie-Authentic Wastelands "Apex Rogue Harvester" Rival Mecha
 * - Full Silver Shiny Chrome Armor with Red Minimalist Racing Design
 * - Solid 100% Body Integrity throughout all 25 Laser Hits (No premature disappearance)
 * - Emissive Laser Hit Flash (No color corruption or material bleaching)
 * - 12m High-Power Magnetic Coin Vacuum
 * - Ejects Reclaimable Coins Backward towards Bhairava on Laser Hits
 * - Upon 25-Hit Destruction: Spawns High-Altitude Sky Beacon Beam + 50,000 Bounty Drop
 */

import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import * as BufferGeometryUtils from "three/addons/utils/BufferGeometryUtils.js";
import { CONFIG } from "../config.js?v=20261012_audio_atomic_v70";
import { assetLoader } from "./assetLoader3D.js?v=20261228_batch3_v98";

const _tempVec = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _chunkOffset = new THREE.Vector3();

export class MonsterRobotModel {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.root.name = "WastelandsRogueHarvester";
    this.root.visible = false;

    this.active = false;
    this.hp = CONFIG.MONSTER_ROBOT ? CONFIG.MONSTER_ROBOT.MAX_HITS : 25;
    this.maxHp = this.hp;
    this.laneIndex = 1;
    this.currentLane = 1;
    this.targetX = CONFIG.LANES[1];
    this.position = new THREE.Vector3(0, 0, 0);
    this.velocityY = 0;
    this.isGrounded = true;
    this.groundElevation = 0;
    this.state = "idle"; // "spawning" | "running" | "jumping" | "sliding" | "glitching"
    this.slideTimer = 0;
    this.recoilTimer = 0;
    this.glitchTimer = 0;
    this.spawnTimer = 0;
    this.isGlitching = false;
    this.lifetime = 0;
    this.laneSwitchCooldown = 0;

    this.parts = {};
    this.materials = {};
    this.droppedCoins = [];
    this.hpBarMesh = null;
    this.hpFillMesh = null;
    this.bountyBeacon = null;
    this._hasActiveDroppedCoins = false;
    this.vacuumPulseTimer = 0;
    this.animPhase = Math.random() * Math.PI * 2;
    this._landingRecoverTimer = 0;
    this._prevGrounded = false;

    this.scaleFactor = CONFIG.MONSTER_ROBOT?.SCALE || 1.5;

    this.buildMaterials();
    this.buildModel();
    this.buildHpBar();
    this.buildDroppedCoinsPool();
    this.buildBountyBeacon();

    if (this.scene) {
      this.scene.add(this.root);
    }
  }

  buildMaterials() {
    // 1. Polished Gunmetal Titanium Chrome Armor (High Metalness, Slate-Silver Specular)
    this.materials.silverArmor = new THREE.MeshStandardMaterial({
      color: 0x94A3B8,
      metalness: 0.90,
      roughness: 0.22,
      emissive: 0x1E293B,
      emissiveIntensity: 0.35
    });

    // 2. Dark Titanium Skeletal Joints & Carbon Insets
    this.materials.darkTitanium = new THREE.MeshStandardMaterial({
      color: 0x1E2430,
      metalness: 0.92,
      roughness: 0.32,
      emissive: 0x000000
    });

    // 3. Simple Crisp Red Accent Plating & Stripes
    this.materials.redAccent = new THREE.MeshStandardMaterial({
      color: 0xEF4444,
      metalness: 0.45,
      roughness: 0.28,
      emissive: 0x330000
    });

    // 4. Crimson Glowing Optic Visor
    this.materials.redOptic = new THREE.MeshBasicMaterial({
      color: 0xFF1744
    });

    // 5. Cyan Magnetic Intake Core
    this.materials.cyanVacuum = new THREE.MeshBasicMaterial({
      color: 0x00E5FF
    });

    // 6. Amber Thruster Jet Flames
    this.materials.thrusterFlame = new THREE.MeshBasicMaterial({
      color: 0xFF6D00
    });
  }

  buildModel() {
    const { silverArmor, darkTitanium, redAccent, redOptic, cyanVacuum, thrusterFlame } = this.materials;

    // Main Scaled Group
    const mainGroup = new THREE.Group();
    mainGroup.scale.set(this.scaleFactor, this.scaleFactor, this.scaleFactor);
    this.parts.main = mainGroup;
    this.root.add(mainGroup);

    // Hips / Pelvis
    const hips = new THREE.Group();
    hips.position.y = 1.35;
    mainGroup.add(hips);
    this.parts.hips = hips;

    const pelvisMesh = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.45, 0.65), darkTitanium);
    hips.add(pelvisMesh);

    // Front Red Inset Belt
    const redBelt = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.2, 0.1), redAccent);
    redBelt.position.set(0, -0.05, 0.34);
    hips.add(redBelt);

    // Torso (Shiny Silver with Red Chest Insignia)
    const torso = new THREE.Group();
    torso.position.y = 0.35;
    hips.add(torso);
    this.parts.torso = torso;

    const torsoMesh = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.95, 0.8), silverArmor);
    torso.add(torsoMesh);

    // Red Racing Chest Chevrons
    const redStripeLeft = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.65, 0.04), redAccent);
    redStripeLeft.position.set(-0.35, 0.05, 0.41);
    torso.add(redStripeLeft);

    const redStripeRight = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.65, 0.04), redAccent);
    redStripeRight.position.set(0.35, 0.05, 0.41);
    torso.add(redStripeRight);

    // Central Glowing Cyan Magnetic Intake Vortex
    const vacuumCoreGroup = new THREE.Group();
    vacuumCoreGroup.position.set(0, 0.12, 0.42);

    const vortexRim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.06, 12, 24), redAccent);
    vacuumCoreGroup.add(vortexRim);

    const vortexCore = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.1, 24), cyanVacuum);
    vortexCore.rotation.x = Math.PI / 2;
    vacuumCoreGroup.add(vortexCore);

    // Spinning Fan Blades
    const fanBladeGeo = new THREE.BoxGeometry(0.48, 0.05, 0.02);
    for (let angle = 0; angle < Math.PI; angle += Math.PI / 3) {
      const blade = new THREE.Mesh(fanBladeGeo, darkTitanium);
      blade.rotation.z = angle;
      vacuumCoreGroup.add(blade);
    }

    torso.add(vacuumCoreGroup);
    this.parts.vacuumCore = vacuumCoreGroup;

    // Dual Shoulder Turbine Grinders (Silver & Red Trim)
    for (let side of [-1, 1]) {
      const turbine = new THREE.Group();
      turbine.position.set(side * 0.72, 0.52, -0.15);

      const turbineHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.8, 16), silverArmor);
      turbineHousing.rotation.x = -Math.PI / 2 + 0.2;
      turbine.add(turbineHousing);

      const redRim = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.04, 8, 16), redAccent);
      redRim.position.z = 0.4;
      turbine.add(redRim);

      const exhaustGlow = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.35, 12, 1, true), cyanVacuum);
      exhaustGlow.rotation.x = Math.PI / 2;
      exhaustGlow.position.z = 0.45;
      turbine.add(exhaustGlow);

      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.5, 8), darkTitanium);
      stack.position.set(0, 0.35, -0.2);
      stack.rotation.x = -0.3;
      turbine.add(stack);

      torso.add(turbine);
    }

    // Heavy Mecha Head with Silver Helmet & Red Cyclops Visor
    const head = new THREE.Group();
    head.position.y = 0.72;
    torso.add(head);
    this.parts.head = head;

    const headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.42, 0.55), silverArmor);
    head.add(headMesh);

    // Red Brow Visor Trim
    const redBrow = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.1), redAccent);
    redBrow.position.set(0, 0.16, 0.28);
    head.add(redBrow);

    // Glowing Crimson Cyclops Visor
    const eyeVisor = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 0.1), redOptic);
    eyeVisor.position.set(0, 0.05, 0.28);
    head.add(eyeVisor);

    // Arms (Shiny Silver Upper Arm & Forearm with Red Accent Stripes)
    const buildArm = (side) => {
      const armRoot = new THREE.Group();
      armRoot.position.set(side * 0.8, 0.35, 0);

      const shoulderPad = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 12), silverArmor);
      shoulderPad.scale.set(1.2, 1.0, 1.0);
      armRoot.add(shoulderPad);

      const redShoulderCap = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.35), redAccent);
      redShoulderCap.position.y = 0.16;
      armRoot.add(redShoulderCap);

      const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.65, 8), darkTitanium);
      upperArm.position.y = -0.35;
      armRoot.add(upperArm);

      const elbow = new THREE.Group();
      elbow.position.y = -0.7;
      armRoot.add(elbow);

      const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.65, 0.32), silverArmor);
      forearm.position.y = -0.32;
      elbow.add(forearm);

      // Red Forearm Guard Stripe
      const forearmRed = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.04), redAccent);
      forearmRed.position.set(0, -0.32, 0.17);
      elbow.add(forearmRed);

      // 3 Claws
      for (let c of [-0.1, 0, 0.1]) {
        const claw = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.3, 0.08), redAccent);
        claw.position.set(c, -0.72, 0.05);
        claw.rotation.x = 0.2;
        elbow.add(claw);
      }

      torso.add(armRoot);
      return { armRoot, elbow };
    };

    this.parts.leftArm = buildArm(-1);
    this.parts.rightArm = buildArm(1);

    // Legs (Shiny Silver Thighs, Red Knee Plates, Dark Titanium Shins)
    const buildLeg = (side) => {
      const legRoot = new THREE.Group();
      legRoot.position.set(side * 0.38, -0.22, 0);

      const hipJoint = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), darkTitanium);
      legRoot.add(hipJoint);

      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.8, 8), silverArmor);
      thigh.position.y = -0.4;
      legRoot.add(thigh);

      const knee = new THREE.Group();
      knee.position.y = -0.8;
      legRoot.add(knee);

      // Red Knee Cap Guard
      const redKnee = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.14), redAccent);
      redKnee.position.set(0, 0, 0.15);
      knee.add(redKnee);

      const shin = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.85, 0.32), darkTitanium);
      shin.position.y = -0.42;
      knee.add(shin);

      const shinPlate = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.6, 0.08), silverArmor);
      shinPlate.position.set(0, -0.38, 0.18);
      knee.add(shinPlate);

      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.2, 0.75), silverArmor);
      foot.position.set(0, -0.88, 0.18);
      knee.add(foot);

      const thruster = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.25, 8), thrusterFlame);
      thruster.position.set(0, -0.82, -0.25);
      thruster.rotation.x = Math.PI / 4;
      knee.add(thruster);

      hips.add(legRoot);
      return { legRoot, knee };
    };

    this.parts.leftLeg = buildLeg(-1);
    this.parts.rightLeg = buildLeg(1);

    // GPU Optimization: Cast shadows only on primary structural solids
    pelvisMesh.castShadow = true;
    torsoMesh.castShadow = true;
    headMesh.castShadow = true;
  }

  buildHpBar() {
    const hpGroup = new THREE.Group();
    hpGroup.position.set(0, 4.4, 0);

    const bgMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 0.22),
      new THREE.MeshBasicMaterial({ color: 0x111827, side: THREE.DoubleSide })
    );
    hpGroup.add(bgMesh);

    const borderMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2.28, 0.30),
      new THREE.MeshBasicMaterial({ color: 0xEF4444, side: THREE.DoubleSide })
    );
    borderMesh.position.z = -0.01;
    hpGroup.add(borderMesh);

    const fillGeo = new THREE.PlaneGeometry(2.16, 0.18);
    fillGeo.translate(1.08, 0, 0); // Anchor to left edge
    const fillMesh = new THREE.Mesh(
      fillGeo,
      new THREE.MeshBasicMaterial({ color: 0x10B981, side: THREE.DoubleSide })
    );
    fillMesh.position.set(-1.08, 0, 0.01);
    hpGroup.add(fillMesh);

    this.hpBarMesh = hpGroup;
    this.hpFillMesh = fillMesh;
    this.root.add(hpGroup);
  }

  buildDroppedCoinsPool() {
    this.droppedCoins = [];

    // Polished Dystopian Silver Alloy Material
    const silverMat = new THREE.MeshStandardMaterial({
      color: 0xD8E0E8,
      metalness: 0.95,
      roughness: 0.16,
      emissive: 0x1E293B,
      emissiveIntensity: 0.20
    });

    // Dark Titanium Recessed Core with Cybernetic Energy Glow
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      metalness: 0.88,
      roughness: 0.25,
      emissive: 0x00E5FF,
      emissiveIntensity: 0.38
    });

    const innerGlowMat = new THREE.MeshBasicMaterial({
      color: 0x00E5FF
    });

    // Shared 3D Coin Geometries
    const rimGeo = new THREE.TorusGeometry(0.36, 0.045, 8, 24);
    const plateGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.06, 24);
    const ribGeo = new THREE.BoxGeometry(0.04, 0.075, 0.74);
    const hexHubGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.085, 6);
    const dotGeo = new THREE.SphereGeometry(0.04, 8, 8);

    for (let i = 0; i < 30; i++) {
      const coinGroup = new THREE.Group();

      // 1. Recessed Coin Body Plate
      const plate = new THREE.Mesh(plateGeo, silverMat);
      coinGroup.add(plate);

      // 2. Raised Beveled Outer Rim (Front & Back)
      const rim = new THREE.Mesh(rimGeo, silverMat);
      rim.rotation.x = Math.PI / 2;
      coinGroup.add(rim);

      // 3. Milled Radial Coin Notches (Tactile 3D Ridges)
      for (let angle of [0, Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4]) {
        const rib = new THREE.Mesh(ribGeo, silverMat);
        rib.rotation.y = angle;
        coinGroup.add(rib);
      }

      // 4. Embossed Hexagonal Cybernetic Center Bolt
      const hexHub = new THREE.Mesh(hexHubGeo, coreMat);
      coinGroup.add(hexHub);

      // 5. Central Energy Node
      const dot = new THREE.Mesh(dotGeo, innerGlowMat);
      coinGroup.add(dot);

      coinGroup.rotation.x = Math.PI / 2;
      coinGroup.visible = false;
      coinGroup.userData = {
        active: false,
        velX: 0,
        velY: 0,
        velZ: 0,
        life: 0,
        seed: Math.random() * Math.PI * 2,
        collected: false
      };

      if (this.scene) this.scene.add(coinGroup);
      this.droppedCoins.push(coinGroup);
    }
  }

  /**
   * High-Visibility Quantum Bounty Prism & Triple Gyro Sky Beacon
   */
  buildBountyBeacon() {
    const beaconGroup = new THREE.Group();
    beaconGroup.visible = false;

    // 1. Sleek Radiant Sky Light Ray (Vertical Sci-Fi Pillar)
    const skyRayGeo = new THREE.CylinderGeometry(0.10, 0.24, 38.0, 16, 1, true);
    const skyRayMat = new THREE.MeshBasicMaterial({
      color: 0xF59E0B,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending
    });
    const skyRay = new THREE.Mesh(skyRayGeo, skyRayMat);
    skyRay.position.y = 19.0;
    beaconGroup.add(skyRay);

    // Inner White Core Ray
    const coreRayGeo = new THREE.CylinderGeometry(0.03, 0.06, 38.0, 8, 1, true);
    const coreRayMat = new THREE.MeshBasicMaterial({
      color: 0xFFFFFF,
      transparent: true,
      opacity: 0.60,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending
    });
    const coreRay = new THREE.Mesh(coreRayGeo, coreRayMat);
    coreRay.position.y = 19.0;
    beaconGroup.add(coreRay);

    // 2. High-Impact Floating Golden Octahedral Quantum Core
    const coreGeo = new THREE.OctahedronGeometry(0.62, 0);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0xF59E0B,
      metalness: 0.95,
      roughness: 0.15,
      emissive: 0xD97706,
      emissiveIntensity: 0.38
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    coreMesh.position.y = 1.25;
    beaconGroup.add(coreMesh);

    // Twin Emitter Cones
    const coneGeo = new THREE.ConeGeometry(0.20, 0.38, 6);
    const coneMat = new THREE.MeshStandardMaterial({
      color: 0x1E2430,
      metalness: 0.92,
      roughness: 0.22
    });
    const topCap = new THREE.Mesh(coneGeo, coneMat);
    topCap.position.y = 1.85;
    beaconGroup.add(topCap);

    const bottomCap = new THREE.Mesh(coneGeo, coneMat);
    bottomCap.position.y = 0.65;
    bottomCap.rotation.x = Math.PI;
    beaconGroup.add(bottomCap);

    // 3. Impressive Triple Holographic Counter-Rotating Gyro Rings
    const ringMat1 = new THREE.MeshBasicMaterial({ color: 0x00E5FF, transparent: true, opacity: 0.85 });
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.032, 8, 28), ringMat1);
    ring1.position.y = 1.25;
    beaconGroup.add(ring1);

    const ringMat2 = new THREE.MeshBasicMaterial({ color: 0xFBBF24, transparent: true, opacity: 0.85 });
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.028, 8, 28), ringMat2);
    ring2.position.y = 1.25;
    beaconGroup.add(ring2);

    const ringMat3 = new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.75 });
    const ring3 = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.024, 8, 28), ringMat3);
    ring3.position.y = 1.25;
    beaconGroup.add(ring3);

    beaconGroup.userData = {
      active: false,
      collected: false,
      rewardUnits: 25000,
      baseY: 0,
      skyRay,
      coreMesh,
      topCap,
      bottomCap,
      ring1,
      ring2,
      ring3
    };

    if (this.scene) this.scene.add(beaconGroup);
    this.bountyBeacon = beaconGroup;
  }

  spawn(laneIndex, zPos, variant = "mini") {
    this.active = true;
    this.variant = variant;
    const cfg = CONFIG.MONSTER_ROBOT;

    if (variant === "apex") {
      this.scaleFactor = cfg?.APEX_SCALE || 1.5;
      this.hp = cfg?.APEX_HITS || 25;
      this.maxHp = this.hp;
      this.coinsPerHit = cfg?.APEX_COINS_DROP || 2;
      this.hasMagnet = true;
      this.bountyReward = cfg?.APEX_BOUNTY || 25000;
    } else {
      this.scaleFactor = cfg?.MINI_SCALE || 1.05;
      this.hp = cfg?.MINI_HITS || 10;
      this.maxHp = this.hp;
      this.coinsPerHit = cfg?.MINI_COINS_DROP || 1;
      this.hasMagnet = true;
      this.bountyReward = cfg?.MINI_BOUNTY || 10000;
    }

    this.laneIndex = Math.max(0, Math.min(2, laneIndex));
    this.currentLane = this.laneIndex;
    this.targetX = CONFIG.LANES[this.laneIndex];
    this.position.set(this.targetX, 14.0, zPos);
    this.root.position.copy(this.position);
    this.parts.main.scale.set(this.scaleFactor, this.scaleFactor, this.scaleFactor);

    // Use the FULL 10-bone articulated robot_security_patrol.glb for BOTH Apex and Mini
    // (robot_quadruped_scout.glb is unrigged with 0 bones, causing frozen sliding!).
    // Differentiate Mini vs Apex via scale, posture speed, and distinct armor material tints.
    const glbKey = assetLoader.has("robot_security_patrol") ? "robot_security_patrol" : "robot_quadruped_scout";
    if (assetLoader.has(glbKey)) {
      const desiredVariantKey = `${glbKey}_${variant}`;
      if (!this.parts.customGlbMesh || this.parts.customGlbKey !== desiredVariantKey) {
        if (this.parts.customGlbMesh) {
          this.parts.main.remove(this.parts.customGlbMesh);
        }
        const meshInstance = assetLoader.createInstance(glbKey, {
          targetHeight: 2.4,
          targetWidth: 1.8
        });
        if (meshInstance) {
          meshInstance.position.set(0, 0, 0);
          this.parts.main.add(meshInstance);
          this.parts.customGlbMesh = meshInstance;
          this.parts.customGlbKey = desiredVariantKey;

          // Distinct variant finish: Mini = Gunmetal/Amber Scout, Apex = Dark Obsidian/Crimson Boss
          const clonedMats = new Map();
          meshInstance.traverse((node) => {
            if (!node.isMesh || !node.material || Array.isArray(node.material)) return;
            const srcMat = node.material;
            let mat = clonedMats.get(srcMat.uuid);
            if (!mat) {
              mat = srcMat.clone();
              const mn = (mat.name || node.name || "").toLowerCase();
              if (variant === "mini") {
                if (mn.includes("eye") || mn.includes("visor") || mn.includes("core") || mn.includes("plasma")) {
                  if (mat.emissive) mat.emissive.setHex(0xF59E0B);
                  if (mat.color) mat.color.setHex(0xFBBF24);
                  mat.emissiveIntensity = 1.8;
                } else if (mat.color) {
                  mat.color.multiply(new THREE.Color(0.76, 0.84, 0.96));
                  if ("metalness" in mat) mat.metalness = Math.max(mat.metalness || 0, 0.65);
                  if ("roughness" in mat) mat.roughness = Math.min(mat.roughness || 0.45, 0.34);
                }
              } else {
                if (mn.includes("eye") || mn.includes("visor") || mn.includes("core") || mn.includes("plasma")) {
                  if (mat.emissive) mat.emissive.setHex(0xEF4444);
                  if (mat.color) mat.color.setHex(0xFF4D4D);
                  mat.emissiveIntensity = 2.4;
                } else if (mat.color) {
                  mat.color.multiply(new THREE.Color(0.48, 0.36, 0.38));
                  if ("metalness" in mat) mat.metalness = Math.max(mat.metalness || 0, 0.78);
                  if ("roughness" in mat) mat.roughness = Math.min(mat.roughness || 0.42, 0.28);
                }
              }
              clonedMats.set(srcMat.uuid, mat);
            }
            node.material = mat;
          });

          // Bind articulated sub-nodes inside sculpted patrol sentinel GLB
          const glbHips = meshInstance.getObjectByName("hips");
          this.parts.glbRig = glbHips ? {
            hips: glbHips,
            baseHipsY: glbHips.position.y,
            torso: meshInstance.getObjectByName("torso"),
            head: meshInstance.getObjectByName("head"),
            leftArm: meshInstance.getObjectByName("leftArm"),
            rightArm: meshInstance.getObjectByName("rightArm"),
            leftLeg: meshInstance.getObjectByName("leftLeg"),
            leftCalf: meshInstance.getObjectByName("leftCalf"),
            rightLeg: meshInstance.getObjectByName("rightLeg"),
            rightCalf: meshInstance.getObjectByName("rightCalf"),
            vacuumCore: meshInstance.getObjectByName("vacuumCore")
          } : null;
          // Safe per-bone rigid batching for patrol sentinel (slashes ~31 -> ~14 draw calls)
          if (this.parts.glbRig) {
            const rig = this.parts.glbRig;
            const keepSet = new Set([rig.vacuumCore].filter(Boolean));
            const bones = [rig.hips, rig.torso, rig.head, rig.leftArm, rig.rightArm, rig.leftLeg, rig.leftCalf, rig.rightLeg, rig.rightCalf].filter(Boolean);
            for (let bi = 0; bi < bones.length; bi++) {
              const bone = bones[bi];
              const buckets = new Map();
              const directs = [];
              for (let ci = 0; ci < bone.children.length; ci++) {
                const ch = bone.children[ci];
                if (!ch.isMesh || keepSet.has(ch) || !ch.geometry || !ch.material || Array.isArray(ch.material)) continue;
                const attrs = Object.keys(ch.geometry.attributes || {}).sort().join(",");
                if (!attrs) continue;
                directs.push(ch);
                const k = `${ch.material.uuid}|${ch.castShadow ? 1 : 0}|${ch.receiveShadow ? 1 : 0}|${ch.geometry.index ? 1 : 0}|${attrs}`;
                let b = buckets.get(k);
                if (!b) { b = { material: ch.material, castShadow: ch.castShadow, receiveShadow: ch.receiveShadow, meshes: [] }; buckets.set(k, b); }
                b.meshes.push(ch);
              }
              if (directs.length <= 1 || buckets.size >= directs.length) continue;
              const created = [];
              const temps = [];
              let ok = true;
              for (const b of buckets.values()) {
                if (b.meshes.length === 1) continue;
                const geos = b.meshes.map((src) => {
                  src.updateMatrix();
                  const g = src.geometry.clone();
                  g.applyMatrix4(src.matrix);
                  temps.push(g);
                  return g;
                });
                const merged = BufferGeometryUtils.mergeGeometries(geos, false);
                if (!merged) { ok = false; break; }
                const mesh = new THREE.Mesh(merged, b.material);
                mesh.name = `${bone.name}_${b.material.name || "merged"}`;
                mesh.castShadow = b.castShadow;
                mesh.receiveShadow = b.receiveShadow;
                created.push({ mesh, remove: b.meshes });
              }
              if (ok) {
                for (const c of created) {
                  for (const r of c.remove) bone.remove(r);
                  bone.add(c.mesh);
                }
              } else {
                for (const c of created) c.mesh.geometry.dispose();
              }
              for (const g of temps) g.dispose();
            }
          }
          // Hide procedural body meshes while keeping rigged bones for math
          if (this.parts.hips) this.parts.hips.visible = false;
        }
      }
      if (this.parts.customGlbMesh) {
        this.parts.customGlbMesh.visible = true;
      }
    } else {
      if (this.parts.customGlbMesh) this.parts.customGlbMesh.visible = false;
      if (this.parts.hips) this.parts.hips.visible = true;
    }

    this.root.visible = true;
    this.velocityY = -35.0;
    this.isGrounded = false;
    this.groundElevation = 0;
    this.state = "spawning";
    this.spawnTimer = 0.7;
    this.slideTimer = 0;
    this.recoilTimer = 0;
    this.glitchTimer = 0;
    this.isGlitching = false;
    this.lifetime = 0;

    // Ensure all materials are fully restored
    this.restoreMaterials();
    this.updateHpBar();
    if (this.hpBarMesh) this.hpBarMesh.visible = true;
  }

  restoreMaterials() {
    this.materials.silverArmor.emissive.setHex(0x1E293B);
    this.materials.silverArmor.color.setHex(0x94A3B8);
    this.materials.darkTitanium.emissive.setHex(0x000000);
    this.materials.redAccent.emissive.setHex(0x330000);
    this.materials.redAccent.color.setHex(0xEF4444);

    this.root.traverse((child) => {
      if (child.isMesh && child.material) {
        child.material.transparent = false;
        child.material.opacity = 1.0;
      }
    });
  }

  updateHpBar() {
    if (!this.hpFillMesh) return;
    const pct = Math.max(0, Math.min(1.0, this.hp / this.maxHp));
    this.hpFillMesh.scale.x = pct;
    if (pct > 0.5) {
      this.hpFillMesh.material.color.setHex(0x10B981);
    } else if (pct > 0.25) {
      this.hpFillMesh.material.color.setHex(0xF59E0B);
    } else {
      this.hpFillMesh.material.color.setHex(0xEF4444);
    }
  }

  /**
   * Clean Laser Hit Reaction using Emissive Highlights (Zero Color Corruption)
   */
  takeLaserHit() {
    if (!this.active || this.isGlitching) return { destroyed: false, hp: this.hp, coinsDropped: 0 };

    this.hp--;
    this.recoilTimer = 0.25;
    this.updateHpBar();

    // Recoil Flinch
    this.parts.main.position.x = (Math.random() - 0.5) * 0.3;
    this.parts.main.position.y = (Math.random() - 0.5) * 0.2;

    // Emissive Flash on armor without changing base colors
    this.materials.silverArmor.emissive.setHex(0x94A3B8);
    this.materials.redAccent.emissive.setHex(0x991111);

    setTimeout(() => {
      if (this.parts && this.parts.main) this.parts.main.position.set(0, 0, 0);
      if (this.materials && this.materials.silverArmor) this.materials.silverArmor.emissive.setHex(0x1E293B);
      if (this.materials && this.materials.redAccent) this.materials.redAccent.emissive.setHex(0x330000);
    }, 60);

    // Eject Reclaimable Coins Backward out of the salvage exhaust
    const coinsToDrop = this.coinsPerHit || 1;
    this.ejectCoinsBackward(coinsToDrop);

    if (this.hp <= 0) {
      this.startGlitchDespawn();
      return { destroyed: true, hp: 0, coinsDropped: coinsToDrop };
    }

    return { destroyed: false, hp: this.hp, coinsDropped: coinsToDrop };
  }

  ejectCoinsBackward(count = 3) {
    let droppedCount = 0;
    for (let i = 0; i < this.droppedCoins.length && droppedCount < count; i++) {
      const coin = this.droppedCoins[i];
      if (!coin.userData.active) {
        coin.userData.active = true;
        coin.userData.collected = false;
        coin.userData.isGrounded = false;
        coin.userData.life = 18.0; // Persist on ground for up to 18s
        coin.position.set(
          this.position.x + (Math.random() - 0.5) * 1.6,
          this.position.y + 1.6 + Math.random() * 0.6,
          this.position.z - 1.0
        );
        coin.userData.velX = (Math.random() - 0.5) * 2.2;
        coin.userData.velY = 3.6 + Math.random() * 2.2;
        coin.userData.velZ = -4.0 - Math.random() * 3.0; // Gentle backward arc
        coin.visible = true;
        droppedCount++;
      }
    }
    if (droppedCount > 0) {
      this._hasActiveDroppedCoins = true;
    }
  }

  startGlitchDespawn() {
    this.isGlitching = true;
    this.state = "glitching";
    this.glitchTimer = 0.9;
    if (this.hpBarMesh) this.hpBarMesh.visible = false;
    this.ejectCoinsBackward(6);

    // Spawn High-Altitude Sky Beacon Beam with accurate ground elevation (elevated if on train)
    const baseElevation = this.groundElevation > 1.0 ? 4.15 : 0.0;
    this.spawnBountyBeacon(this.position.x, this.position.z + 2.0, baseElevation);
  }

  spawnBountyBeacon(x, z, baseElevation = 0.0) {
    if (!this.bountyBeacon) return;
    this.bountyBeacon.position.set(x, baseElevation, z);
    this.bountyBeacon.visible = true;
    this.bountyBeacon.userData.active = true;
    this.bountyBeacon.userData.collected = false;
    this.bountyBeacon.userData.baseY = baseElevation;
    this.bountyBeacon.userData.rewardUnits = this.bountyReward || 25000;
  }

  /**
   * Main Autonomous AI & Kinematic Animation Update
   */
  update(dt, playerSpeed, playerZ, obstacles = [], collectibles = [], player = null) {
    const hasActiveBeacon = !!(this.bountyBeacon && this.bountyBeacon.userData && this.bountyBeacon.userData.active);

    // Zero-overhead early exit when robot is completely idle and has no active particles/beacons
    if (!this.active && !this._hasActiveDroppedCoins && !hasActiveBeacon) return;

    // 1. Update Dropped Coin Physics & Player Pickups
    if (this._hasActiveDroppedCoins) {
      this.updateDroppedCoins(dt, player);
    }

    // 2. Update Sky Bounty Beacon Animation & Collision
    if (hasActiveBeacon) {
      this.updateBountyBeacon(dt, player);
    }

    if (!this.active) return;

    this.lifetime += dt;

    if (this.vacuumPulseTimer > 0) {
      this.vacuumPulseTimer -= dt;
      if (this.vacuumPulseTimer <= 0 && this.parts.vacuumCore) {
        this.parts.vacuumCore.scale.set(1, 1, 1);
      }
    }

    // Never auto-despawn while ahead. Only despawn if player bypassed far behind or glitch complete
    if (this.position.z < playerZ - 20) {
      if (!this.isGlitching) {
        this.active = false;
        this.root.visible = false;
        return;
      }
    }

    // 3. Smooth Mechanical Collapse & Disintegration Phase (Zero material glitching)
    if (this.isGlitching) {
      this.glitchTimer -= dt;
      const progress = Math.max(0, Math.min(1.0, 1.0 - (this.glitchTimer / 0.9)));

      // Smooth cinematic mechanical collapse & shrink
      const collapseScale = Math.max(0.001, (1.0 - Math.pow(progress, 2.2))) * this.scaleFactor;
      this.parts.main.scale.set(collapseScale, collapseScale, collapseScale);

      // Smooth recoil tilt & descent
      this.parts.torso.rotation.x = THREE.MathUtils.lerp(this.parts.torso.rotation.x, 0.75, 10 * dt);
      this.position.y = THREE.MathUtils.lerp(this.position.y, -0.4, 6 * dt);
      this.root.position.copy(this.position);

      if (this.glitchTimer <= 0) {
        this.active = false;
        this.root.visible = false;
        this.isGlitching = false;
        this.parts.main.scale.set(this.scaleFactor, this.scaleFactor, this.scaleFactor);
        this.parts.torso.rotation.x = 0;
        this.restoreMaterials();
      }
      return;
    }

    // 4. Kinetic Spawn Animation (Impact Slam)
    if (this.state === "spawning") {
      this.velocityY += CONFIG.GRAVITY * 1.5 * dt;
      this.position.y += this.velocityY * dt;

      if (this.position.y <= this.groundElevation) {
        this.position.y = this.groundElevation;
        this.velocityY = 0;
        this.isGrounded = true;
        this.state = "running";
      }

      this.root.position.copy(this.position);
      return;
    }

    if (this.laneSwitchCooldown > 0) {
      this.laneSwitchCooldown -= dt;
    }

    // 5. Autonomous Speed Control: Keep Mecha within 30m - 42m lead distance
    const minLead = CONFIG.MONSTER_ROBOT?.TARGET_LEAD_MIN || 30.0;
    const maxLead = CONFIG.MONSTER_ROBOT?.TARGET_LEAD_MAX || 42.0;
    const currentLead = this.position.z - playerZ;
    let botSpeed = playerSpeed;

    if (currentLead < minLead) {
      botSpeed = playerSpeed * 1.25;
    } else if (currentLead > maxLead) {
      botSpeed = playerSpeed * 0.78;
    }

    this.position.z += botSpeed * dt;

    this.position.x = THREE.MathUtils.lerp(this.position.x, this.targetX, 16 * dt);

    // AI Obstacle Avoidance (Accurate train ramp climbing, slide avoidance, hurdle leaping)
    this.evaluateAIPathfinding(obstacles);

    // Vertical Physics
    if (!this.isGrounded) {
      this.velocityY += CONFIG.GRAVITY * dt;
      this.position.y += this.velocityY * dt;

      if (this.position.y <= this.groundElevation) {
        this.position.y = this.groundElevation;
        this.velocityY = 0;
        this.isGrounded = true;
        if (this.state === "jumping") this.state = "running";
      }
    } else {
      this.position.y = THREE.MathUtils.lerp(this.position.y, this.groundElevation, 22 * dt);
    }

    if (this.slideTimer > 0) {
      this.slideTimer -= dt;
      if (this.slideTimer <= 0 && this.state === "sliding") {
        this.state = "running";
      }
    }

    // 6. 12-Meter High-Power Magnetic Coin Vacuum
    this.vacuumCoinsWithMagnet(collectibles, dt);

    // 7. Update Transform
    this.root.position.copy(this.position);

    // Keep HP bar facing camera
    if (this.hpBarMesh) {
      this.hpBarMesh.lookAt(this.position.x, this.position.y + 4.4, this.position.z - 10);
    }

    // 8. Kinematic Rigged Animations
    this.animate(dt, botSpeed / CONFIG.INITIAL_SPEED);
  }

  /**
   * Update Sky Bounty Beacon Animation and Player Collision
   */
  updateBountyBeacon(dt, player) {
    if (!this.bountyBeacon || !this.bountyBeacon.userData.active) return;

    const time = performance.now() * 0.001;
    const { skyRay, coreMesh, topCap, bottomCap, ring1, ring2, ring3 } = this.bountyBeacon.userData;

    // Local Levitation within the beacon group (group is placed at ground elevation)
    const localLevitationY = 1.25 + Math.sin(time * 3.2) * 0.18;
    if (coreMesh) {
      coreMesh.rotation.y += 2.8 * dt;
      coreMesh.rotation.x += 1.4 * dt;
      coreMesh.position.y = localLevitationY;
    }
    if (topCap) {
      topCap.position.y = localLevitationY + 0.60;
      topCap.rotation.y += 2.8 * dt;
    }
    if (bottomCap) {
      bottomCap.position.y = localLevitationY - 0.60;
      bottomCap.rotation.y += 2.8 * dt;
    }

    // 3-Axis Gyroscopic Counter-Rotations
    if (ring1) {
      ring1.position.y = localLevitationY;
      ring1.rotation.z += 2.6 * dt;
      ring1.rotation.x += 1.1 * dt;
    }
    if (ring2) {
      ring2.position.y = localLevitationY;
      ring2.rotation.y -= 3.0 * dt;
      ring2.rotation.z += 1.6 * dt;
    }
    if (ring3) {
      ring3.position.y = localLevitationY;
      ring3.rotation.x += 1.8 * dt;
      ring3.rotation.y += 2.2 * dt;
    }

    // Pulse Sky Ray
    if (skyRay) {
      skyRay.position.y = 19.0;
      skyRay.material.opacity = 0.38 + Math.sin(time * 4.0) * 0.12;
    }

    // Check collision with player (100% infallible pickup across ground, jumps, slides, and train roofs)
    if (player && !this.bountyBeacon.userData.collected) {
      const pPos = player.position;
      const bPos = this.bountyBeacon.position;
      
      const laneMatch = Math.abs(pPos.x - bPos.x) < 2.6;
      const zMatch = Math.abs(pPos.z - bPos.z) < 4.8 || (pPos.z >= bPos.z - 2.5 && pPos.z <= bPos.z + 5.5);
      const yMatch = Math.abs(pPos.y - bPos.y) < 8.0; // Covers jump, slide, ground, and train roofs

      if (laneMatch && zMatch && yMatch) {
        this.bountyBeacon.userData.collected = true;
        this.bountyBeacon.userData.active = false;
        this.bountyBeacon.visible = false;

        // Reward Units & Trigger Victory Toast Banner with amount
        if (window.gameEngine3D) {
          const reward = this.bountyBeacon.userData.rewardUnits || 25000;
          window.gameEngine3D.units += reward;
          if (window.gameEngine3D.recordUnitRewardScore) {
            window.gameEngine3D.recordUnitRewardScore(reward, 4);
          } else {
            window.gameEngine3D.score += Math.round(reward * 0.15);
          }
          window.gameEngine3D.showFloatingBountyBanner(`◈ +${reward.toLocaleString()} BOUNTY SECURED!`, "boss");
          window.gameEngine3D.safeAudio("playPowerup");
          window.gameEngine3D.safeAudio("playDialogue", "complex");
          window.gameEngine3D.cameraManager.shake(0.5);
        }
      } else if (pPos.z > bPos.z + 35.0) {
        // Passed far behind player without collecting
        this.bountyBeacon.userData.active = false;
        this.bountyBeacon.visible = false;
      }
    }
  }

  updateDroppedCoins(dt, player) {
    if (!player) return;
    const pX = player.position.x;
    const pY = player.position.y + 0.9;
    const pZ = player.position.z;
    const magnetRadius = player.hasMagnet ? 24.0 : 0;
    let anyActive = false;

    for (let i = 0; i < this.droppedCoins.length; i++) {
      const coin = this.droppedCoins[i];
      if (!coin.userData.active) continue;

      coin.userData.life -= dt;
      if (coin.userData.life <= 0 || coin.userData.collected || coin.position.z < pZ - 18) {
        coin.userData.active = false;
        coin.visible = false;
        continue;
      }

      anyActive = true;

      // Air Arc Physics -> Settle on Ground
      if (!coin.userData.isGrounded) {
        coin.userData.velY += CONFIG.GRAVITY * 0.8 * dt;
        coin.position.x += coin.userData.velX * dt;
        coin.position.y += coin.userData.velY * dt;
        coin.position.z += coin.userData.velZ * dt;

        if (coin.position.y <= 0.85) {
          coin.position.y = 0.85;
          coin.userData.velY = 0;
          coin.userData.velX = 0;
          coin.userData.velZ = 0;
          coin.userData.isGrounded = true;
        }
      } else {
        // Settled on road surface
        coin.position.y = 0.85;
      }

      // Magnet attraction if Bhairava has active magnet
      if (player.hasMagnet) {
        const dist = Math.hypot(pX - coin.position.x, pY - coin.position.y, pZ - coin.position.z);
        if (dist < magnetRadius) {
          const pullSpeed = 36.0 * dt;
          coin.position.x = THREE.MathUtils.lerp(coin.position.x, pX, pullSpeed * 0.25);
          coin.position.y = THREE.MathUtils.lerp(coin.position.y, pY, pullSpeed * 0.25);
          coin.position.z = THREE.MathUtils.lerp(coin.position.z, pZ, pullSpeed * 0.25);
        }
      }

      // Dynamic 3D Multi-Axis Tumbling, Gyroscopic Wobble & Specular Glint Rotation
      const seed = coin.userData.seed || 0;
      const coinTime = (coin.userData.life * 3.0) + seed;
      coin.rotation.y += 4.5 * dt;
      coin.rotation.x = Math.PI / 2 + Math.sin(coinTime * 4.5) * 0.28;
      coin.rotation.z = Math.cos(coinTime * 3.8) * 0.22;

      // Collection collision check
      const distToPlayer = Math.hypot(coin.position.x - pX, coin.position.y - pY, coin.position.z - pZ);
      if (distToPlayer < 2.0) {
        coin.userData.collected = true;
        coin.userData.active = false;
        coin.visible = false;
        if (window.gameEngine3D) {
          window.gameEngine3D.units += CONFIG.UNITS_PER_COIN;
          if (window.gameEngine3D.recordCoinScore) {
            window.gameEngine3D.recordCoinScore(1);
          } else {
            window.gameEngine3D.score += 100;
          }
          window.gameEngine3D.safeAudio("playCoin", 1);
        }
      }
    }

    this._hasActiveDroppedCoins = anyActive;
  }

  evaluateAIPathfinding(obstacles) {
    let targetGround = 0;

    for (let i = 0; i < obstacles.length; i++) {
      const obs = obstacles[i];
      if (!obs || obs.destroyed || !obs.mesh || !obs.mesh.visible) continue;
      const oPos = obs.worldPos;

      const isSameLane = Math.abs(oPos.x - this.targetX) < 1.4;
      if (!isSameLane) continue;

      const distZ = oPos.z - this.position.z;

      // 1. Train Handling (Ramps & Solid Obstacles)
      if (obs.type === "train") {
        const hasRamp = obs.mesh && obs.mesh.userData && obs.mesh.userData.hasRamp;
        const trainHalfLength = (obs.mesh && obs.mesh.userData && obs.mesh.userData.trainLength) ? obs.mesh.userData.trainLength / 2 : 12.0;
        const trainTopY = 4.15;

        if (hasRamp) {
          const rampLength = 9.0;
          const rampStartDist = trainHalfLength + rampLength;
          const rampEndDist = trainHalfLength;

          if (distZ >= rampEndDist && distZ <= rampStartDist) {
            const climbProgress = 1.0 - ((distZ - rampEndDist) / rampLength);
            targetGround = Math.max(targetGround, climbProgress * trainTopY);
          } else if (distZ >= -trainHalfLength && distZ < rampEndDist) {
            targetGround = Math.max(targetGround, trainTopY);
          }
        } else {
          // Flat/Oncoming train: Must change lane!
          if (distZ > 0 && distZ < 28.0) {
            this.switchLaneAvoidance(obstacles);
          } else if (Math.abs(distZ) <= trainHalfLength + 1.2) {
            this.handleObstacleImpact(obs, obstacles);
          }
        }
      }
      // 2. Tall Lane-Change Blocker (Detour Barrier)
      else if (obs.type === "blocker") {
        if (distZ > 0 && distZ < 28.0) {
          this.switchLaneAvoidance(obstacles);
        } else if (Math.abs(distZ) <= 1.8) {
          this.handleObstacleImpact(obs, obstacles);
        }
      }
      // 3. Slide Gate Handling
      else if (obs.type === "laser_gate") {
        if (distZ > -2.0 && distZ < 20.0) {
          this.slide();
        } else if (Math.abs(distZ) < 1.2 && this.state !== "sliding") {
          this.handleObstacleImpact(obs, obstacles);
        }
      }
      // 4. Jump Hurdle Handling
      else if (obs.type === "hurdle") {
        if (distZ > 1.0 && distZ < 16.0 && this.isGrounded && this.state !== "jumping") {
          this.jump();
        } else if (Math.abs(distZ) < 1.0 && this.position.y < 0.95) {
          this.handleObstacleImpact(obs, obstacles);
        }
      }
    }

    this.groundElevation = targetGround;
  }

  handleObstacleImpact(obs, obstacles = []) {
    // Physical Impact: Monster cannot phase through solid barriers!
    this.recoilTimer = 0.35;
    this.position.z -= 1.2; // Halt forward penetration
    if (this.parts && this.parts.torso) {
      this.parts.torso.rotation.x = -0.35; // Recoil backward
    }
    this.takeLaserHit(1); // Takes impact damage
    if (window.gameEngine3D) {
      window.gameEngine3D.safeAudio("playHit");
      window.gameEngine3D.cameraManager.shake(0.25);
    }
    // Immediately evade into open adjacent lane
    this.switchLaneAvoidance(obstacles, true);
  }

  switchLaneAvoidance(obstacles = [], force = false) {
    if (this.laneSwitchCooldown > 0 && !force) return;
    this.laneSwitchCooldown = 0.40;

    // Smart Lane Scouting: Inspect obstacles in left and right lanes ahead (32m window)
    const botZ = this.position.z;
    const currentLane = this.laneIndex;
    const laneHazardScores = [0, 0, 0];

    for (let i = 0; i < obstacles.length; i++) {
      const obs = obstacles[i];
      if (!obs || obs.destroyed || !obs.mesh || !obs.mesh.visible) continue;
      const oPos = obs.worldPos;
      const distZ = oPos.z - botZ;
      if (distZ < -2.0 || distZ > 32.0) continue;

      // Identify lane of obstacle
      for (let l = 0; l < 3; l++) {
        if (Math.abs(oPos.x - CONFIG.LANES[l]) < 1.3) {
          if (obs.type === "blocker") laneHazardScores[l] += 10;
          else if (obs.type === "train" && !obs.mesh.userData?.hasRamp) laneHazardScores[l] += 10;
          else if (obs.type === "train") laneHazardScores[l] += 2;
          else laneHazardScores[l] += 1;
        }
      }
    }

    // Find candidate lane with lowest hazard score
    let bestLane = (currentLane === 1) ? (Math.random() < 0.5 ? 0 : 2) : 1;
    let lowestScore = 999;

    for (let l = 0; l < 3; l++) {
      if (l === currentLane) continue;
      if (laneHazardScores[l] < lowestScore) {
        lowestScore = laneHazardScores[l];
        bestLane = l;
      }
    }

    this.laneIndex = bestLane;
    this.currentLane = this.laneIndex;
    this.targetX = CONFIG.LANES[this.laneIndex];
  }

  jump() {
    if (!this.isGrounded) return;
    this.isGrounded = false;
    this.velocityY = CONFIG.JUMP_VELOCITY * 0.95;
    this.state = "jumping";
  }

  slide() {
    this.state = "sliding";
    this.slideTimer = CONFIG.SLIDE_DURATION;
  }

  vacuumCoinsWithMagnet(collectibles, dt) {
    const isMini = this.variant === "mini";
    const botPos = this.position;

    if (isMini) {
      // Mini Monster: No magnet attraction. Collects coins only on its direct running path
      const directIntakeX = 0.85; // directly within current lane
      const directIntakeY = 1.6;  // body height reach
      const directIntakeZ = 1.35; // direct forward sweep

      for (let i = 0; i < collectibles.length; i++) {
        const item = collectibles[i];
        if (!item || !item.itemRef || item.itemRef.userData.collected || !item.itemRef.visible) continue;
        if (item.type !== "coin") continue;

        const itemPos = item.worldPos;
        const dx = Math.abs(itemPos.x - botPos.x);
        const dy = Math.abs(itemPos.y - (botPos.y + 0.8));
        const dz = Math.abs(itemPos.z - botPos.z);

        if (dx < directIntakeX && dy < directIntakeY && dz < directIntakeZ) {
          item.itemRef.userData.collected = true;
          item.itemRef.visible = false;

          if (this.parts.vacuumCore) {
            this.parts.vacuumCore.scale.set(1.2, 1.2, 1.2);
            this.vacuumPulseTimer = 0.08;
          }
        }
      }
      return;
    }

    // Apex Harvester: 12-Meter High-Power Long-Range Magnetic Vacuum
    const magnetRadius = CONFIG.MONSTER_ROBOT ? CONFIG.MONSTER_ROBOT.COIN_MAGNET_RADIUS : 12.0;
    const eatRadius = CONFIG.MONSTER_ROBOT ? CONFIG.MONSTER_ROBOT.COIN_EAT_RADIUS : 3.2;
    const vortexCenterY = botPos.y + 2.0;

    for (let i = 0; i < collectibles.length; i++) {
      const item = collectibles[i];
      if (!item || !item.itemRef || item.itemRef.userData.collected || !item.itemRef.visible) continue;
      if (item.type !== "coin") continue;

      const itemPos = item.worldPos;
      const dist = Math.hypot(itemPos.x - botPos.x, itemPos.y - vortexCenterY, itemPos.z - botPos.z);

      if (dist < magnetRadius) {
        _tempVec.set(botPos.x, vortexCenterY, botPos.z);
        _dir.subVectors(_tempVec, itemPos).normalize();
        item.itemRef.position.addScaledVector(_dir, 38.0 * dt);

        if (item.chunkRoot) {
          _chunkOffset.set(0, 0, item.chunkRoot.position.z);
          itemPos.copy(item.itemRef.position).add(_chunkOffset);
        }
      }

      if (dist < eatRadius) {
        item.itemRef.userData.collected = true;
        item.itemRef.visible = false;

        if (this.parts.vacuumCore) {
          this.parts.vacuumCore.scale.set(1.4, 1.4, 1.4);
          this.vacuumPulseTimer = 0.08;
        }
      }
    }
  }

  animate(dt, speedRatio = 1.0) {
    const safeDt = Math.max(0.001, Math.min(0.05, dt || 0.016));
    const cadence = this.variant === "apex" ? 9.8 : 12.6;
    this.animPhase = (this.animPhase || 0) + safeDt * cadence * Math.max(0.85, speedRatio);
    const phase = this.animPhase;
    const { hips, torso, head, leftArm, rightArm, leftLeg, rightLeg, vacuumCore } = this.parts;

    // Detect touchdown to play crisp shock-absorbing knee crouch recovery
    if (this.isGrounded && !this._prevGrounded) {
      this._landingRecoverTimer = 0.22;
    }
    this._prevGrounded = this.isGrounded;
    if (this._landingRecoverTimer > 0) {
      this._landingRecoverTimer = Math.max(0, this._landingRecoverTimer - safeDt);
    }
    const landingCrouch = this._landingRecoverTimer > 0
      ? Math.sin((this._landingRecoverTimer / 0.22) * Math.PI)
      : 0;

    if (vacuumCore) {
      vacuumCore.rotation.z += 12.0 * safeDt;
    }

    const blend = 1.0 - Math.exp(-14.0 * safeDt);

    if (this.parts.customGlbMesh && this.parts.customGlbMesh.visible) {
      const rig = this.parts.glbRig;
      if (rig) {
        if (rig.vacuumCore) {
          rig.vacuumCore.rotation.z += 10.0 * safeDt;
          const pulse = 1.0 + Math.sin(phase * 1.4) * 0.12;
          rig.vacuumCore.scale.setScalar(pulse);
        }

        if (this.state === "spawning" && !this.isGrounded) {
          // Dramatic superhero air-drop landing brace
          rig.hips.position.y = THREE.MathUtils.lerp(rig.hips.position.y, rig.baseHipsY * 0.92, blend);
          rig.hips.rotation.x = THREE.MathUtils.lerp(rig.hips.rotation.x, 0.22, blend);
          rig.hips.rotation.z = THREE.MathUtils.lerp(rig.hips.rotation.z, 0, blend);
          if (rig.torso) {
            rig.torso.rotation.x = THREE.MathUtils.lerp(rig.torso.rotation.x, 0.26, blend);
            rig.torso.rotation.y = THREE.MathUtils.lerp(rig.torso.rotation.y, 0, blend);
          }
          if (rig.leftLeg) rig.leftLeg.rotation.x = THREE.MathUtils.lerp(rig.leftLeg.rotation.x, -0.58, blend);
          if (rig.leftCalf) rig.leftCalf.rotation.x = THREE.MathUtils.lerp(rig.leftCalf.rotation.x, 0.92, blend);
          if (rig.rightLeg) rig.rightLeg.rotation.x = THREE.MathUtils.lerp(rig.rightLeg.rotation.x, -0.25, blend);
          if (rig.rightCalf) rig.rightCalf.rotation.x = THREE.MathUtils.lerp(rig.rightCalf.rotation.x, 0.55, blend);
          if (rig.leftArm) {
            rig.leftArm.rotation.x = THREE.MathUtils.lerp(rig.leftArm.rotation.x, -0.55, blend);
            rig.leftArm.rotation.z = THREE.MathUtils.lerp(rig.leftArm.rotation.z, -0.35, blend);
          }
          if (rig.rightArm) {
            rig.rightArm.rotation.x = THREE.MathUtils.lerp(rig.rightArm.rotation.x, -0.55, blend);
            rig.rightArm.rotation.z = THREE.MathUtils.lerp(rig.rightArm.rotation.z, 0.35, blend);
          }
        } else if (this.state === "sliding") {
          rig.hips.position.y = THREE.MathUtils.lerp(rig.hips.position.y, rig.baseHipsY * 0.48, blend);
          rig.hips.rotation.x = THREE.MathUtils.lerp(rig.hips.rotation.x, -0.58, blend);
          rig.hips.rotation.z = THREE.MathUtils.lerp(rig.hips.rotation.z, 0, blend);
          if (rig.torso) {
            rig.torso.rotation.x = THREE.MathUtils.lerp(rig.torso.rotation.x, 0.42, blend);
            rig.torso.rotation.y = THREE.MathUtils.lerp(rig.torso.rotation.y, 0, blend);
          }
          if (rig.leftLeg) rig.leftLeg.rotation.x = THREE.MathUtils.lerp(rig.leftLeg.rotation.x, -1.05, blend);
          if (rig.leftCalf) rig.leftCalf.rotation.x = THREE.MathUtils.lerp(rig.leftCalf.rotation.x, 1.15, blend);
          if (rig.rightLeg) rig.rightLeg.rotation.x = THREE.MathUtils.lerp(rig.rightLeg.rotation.x, -0.92, blend);
          if (rig.rightCalf) rig.rightCalf.rotation.x = THREE.MathUtils.lerp(rig.rightCalf.rotation.x, 1.05, blend);
          if (rig.leftArm) {
            rig.leftArm.rotation.x = THREE.MathUtils.lerp(rig.leftArm.rotation.x, 0.58, blend);
            rig.leftArm.rotation.z = THREE.MathUtils.lerp(rig.leftArm.rotation.z, -0.18, blend);
          }
          if (rig.rightArm) {
            rig.rightArm.rotation.x = THREE.MathUtils.lerp(rig.rightArm.rotation.x, 0.58, blend);
            rig.rightArm.rotation.z = THREE.MathUtils.lerp(rig.rightArm.rotation.z, 0.18, blend);
          }
        } else if (this.state === "jumping") {
          rig.hips.position.y = THREE.MathUtils.lerp(rig.hips.position.y, rig.baseHipsY + 0.08, blend);
          rig.hips.rotation.x = THREE.MathUtils.lerp(rig.hips.rotation.x, -0.18, blend);
          rig.hips.rotation.z = THREE.MathUtils.lerp(rig.hips.rotation.z, 0, blend);
          if (rig.torso) {
            rig.torso.rotation.x = THREE.MathUtils.lerp(rig.torso.rotation.x, 0.20, blend);
            rig.torso.rotation.y = THREE.MathUtils.lerp(rig.torso.rotation.y, 0, blend);
          }
          if (rig.leftLeg) rig.leftLeg.rotation.x = THREE.MathUtils.lerp(rig.leftLeg.rotation.x, -0.78, blend);
          if (rig.leftCalf) rig.leftCalf.rotation.x = THREE.MathUtils.lerp(rig.leftCalf.rotation.x, 0.95, blend);
          if (rig.rightLeg) rig.rightLeg.rotation.x = THREE.MathUtils.lerp(rig.rightLeg.rotation.x, 0.58, blend);
          if (rig.rightCalf) rig.rightCalf.rotation.x = THREE.MathUtils.lerp(rig.rightCalf.rotation.x, 0.42, blend);
          if (rig.leftArm) {
            rig.leftArm.rotation.x = THREE.MathUtils.lerp(rig.leftArm.rotation.x, -1.05, blend);
            rig.leftArm.rotation.z = THREE.MathUtils.lerp(rig.leftArm.rotation.z, -0.22, blend);
          }
          if (rig.rightArm) {
            rig.rightArm.rotation.x = THREE.MathUtils.lerp(rig.rightArm.rotation.x, 0.45, blend);
            rig.rightArm.rotation.z = THREE.MathUtils.lerp(rig.rightArm.rotation.z, 0.22, blend);
          }
        } else {
          // Heavy athletic mech sprint cycle with forward drive, knee bend, torso twist, and arm pump
          const stride = Math.sin(phase);
          const doubleBeat = Math.abs(Math.cos(phase));
          const bounce = doubleBeat * 0.14 - landingCrouch * 0.22;

          rig.hips.position.y = rig.baseHipsY + bounce;
          rig.hips.rotation.x = THREE.MathUtils.lerp(rig.hips.rotation.x, 0.08 + landingCrouch * 0.16, blend);
          rig.hips.rotation.z = THREE.MathUtils.lerp(rig.hips.rotation.z, stride * 0.055, blend);

          if (rig.torso) {
            rig.torso.rotation.x = THREE.MathUtils.lerp(rig.torso.rotation.x, 0.22 + doubleBeat * 0.05 + landingCrouch * 0.18, blend);
            rig.torso.rotation.y = THREE.MathUtils.lerp(rig.torso.rotation.y, -stride * 0.16, blend);
          }

          if (rig.leftLeg) rig.leftLeg.rotation.x = stride * 0.86;
          if (rig.rightLeg) rig.rightLeg.rotation.x = -stride * 0.86;
          if (rig.leftCalf) rig.leftCalf.rotation.x = 0.16 + Math.max(0, -stride) * 0.92;
          if (rig.rightCalf) rig.rightCalf.rotation.x = 0.16 + Math.max(0, stride) * 0.92;

          if (rig.leftArm) {
            rig.leftArm.rotation.x = -stride * 0.82;
            rig.leftArm.rotation.z = -0.14;
          }
          if (rig.rightArm) {
            rig.rightArm.rotation.x = stride * 0.82;
            rig.rightArm.rotation.z = 0.14;
          }
          if (rig.head) {
            rig.head.rotation.y = Math.sin(phase * 0.42) * 0.18 + stride * 0.08;
            rig.head.rotation.x = -0.14;
          }
        }
        this.parts.customGlbMesh.position.y = 0;
        this.parts.customGlbMesh.rotation.set(0, 0, 0);
        this.parts.customGlbMesh.scale.y = 1.0;
      } else {
        // Safety fallback if GLB ever lacks bones
        if (this.state === "sliding") {
          this.parts.customGlbMesh.position.y = 0.2;
          this.parts.customGlbMesh.rotation.x = -0.35;
          this.parts.customGlbMesh.scale.y = 0.65;
        } else if (this.state === "jumping") {
          this.parts.customGlbMesh.position.y = 0.4;
          this.parts.customGlbMesh.rotation.x = -0.15;
          this.parts.customGlbMesh.scale.y = 1.0;
        } else {
          this.parts.customGlbMesh.position.y = Math.abs(Math.sin(phase)) * 0.14;
          this.parts.customGlbMesh.rotation.x = 0.12;
          this.parts.customGlbMesh.rotation.y = Math.sin(phase * 0.5) * 0.08;
          this.parts.customGlbMesh.scale.y = 1.0;
        }
      }
    }

    if (this.state === "sliding") {
      hips.position.y = THREE.MathUtils.lerp(hips.position.y, 0.45, 0.25);
      hips.rotation.x = THREE.MathUtils.lerp(hips.rotation.x, -0.65, 0.25);
      torso.rotation.x = THREE.MathUtils.lerp(torso.rotation.x, 0.4, 0.25);
      leftLeg.legRoot.rotation.x = -1.1;
      rightLeg.legRoot.rotation.x = -0.9;
      leftArm.armRoot.rotation.x = 0.6;
      rightArm.armRoot.rotation.x = 0.6;
      return;
    }

    if (this.state === "jumping") {
      hips.position.y = THREE.MathUtils.lerp(hips.position.y, 1.35, 0.2);
      hips.rotation.x = THREE.MathUtils.lerp(hips.rotation.x, -0.25, 0.2);
      leftLeg.legRoot.rotation.x = 0.75;
      rightLeg.legRoot.rotation.x = -0.55;
      leftArm.armRoot.rotation.x = -1.2;
      rightArm.armRoot.rotation.x = -1.2;
      return;
    }

    hips.position.y = 1.35 + Math.abs(Math.sin(phase)) * 0.14;
    hips.rotation.x = 0.06;
    torso.rotation.x = 0.20;

    const runCycle = Math.sin(phase);
    leftLeg.legRoot.rotation.x = runCycle * 0.92;
    rightLeg.legRoot.rotation.x = -runCycle * 0.92;
    leftLeg.knee.rotation.x = Math.max(0, -runCycle * 0.85);
    rightLeg.knee.rotation.x = Math.max(0, runCycle * 0.85);

    leftArm.armRoot.rotation.x = -runCycle * 0.88;
    rightArm.armRoot.rotation.x = runCycle * 0.88;

    head.rotation.y = Math.sin(phase * 0.42) * 0.15;
  }
}
