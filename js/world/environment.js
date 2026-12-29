/**
 * PRABHAS: WASTELAND 2898 AD (3D Runner - AAA Next-Gen)
 * Cinematic Desert Environment, Continuous Textured Terrain Floor & Monolithic Inverted Complex
 * Zero Framedrops, High Performance 60 FPS
 */

import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { CONFIG } from "../config.js?v=20261012_audio_atomic_v70";
import { textureGen } from "./textureGenerator.js?v=20261229_ux_sand_v101";
import { assetLoader } from "../models/assetLoader3D.js?v=20261228_batch3_v98";

export class Environment3D {
  constructor(scene) {
    this.scene = scene;
    this.complexGroup = new THREE.Group();
    this.sunGroup = new THREE.Group();
    this.skyDome = null;
    this.groundFloor = null;
    this.sunLight = null;
    this.sunTarget = null;
    this.sceneryNodes = [];
    this._currentTheme = "wasteland";
    this._envMapsBuilt = false;
    this._wastelandEnvMap = null;
    this._complexEnvMap = null;
    this.initEnvironment();
    assetLoader.onReady(() => this.upgradeComplexLandmark());
  }

  initEnvironment() {
    // 1. Radiant World Background & Sunlit Atmospheric Fog
    this.scene.background = new THREE.Color(CONFIG.COLORS.SKY_TOP);
    this.scene.fog = new THREE.Fog(CONFIG.COLORS.FOG, 90, 420);

    // 2. Warm Hemispherical Atmosphere Light
    this.hemiLight = new THREE.HemisphereLight(
      CONFIG.COLORS.HEMI_SKY,
      CONFIG.COLORS.HEMI_GROUND,
      1.95
    );
    this.hemiLight.position.set(0, 50, 0);
    this.scene.add(this.hemiLight);

    // 3. Directional Sun Light Tracking (Tightened 768x768 frustum for crisp, battery-friendly shadows)
    this.sunLight = new THREE.DirectionalLight(CONFIG.COLORS.SUN_LIGHT, 3.35);
    this.sunLight.position.set(30, 60, -25);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 768;
    this.sunLight.shadow.mapSize.height = 768;
    this.sunLight.shadow.camera.near = 1.0;
    this.sunLight.shadow.camera.far = 140.0;
    this.sunLight.shadow.camera.left = -18;
    this.sunLight.shadow.camera.right = 18;
    this.sunLight.shadow.camera.top = 18;
    this.sunLight.shadow.camera.bottom = -18;
    this.sunLight.shadow.bias = -0.0005;

    this.sunTarget = new THREE.Object3D();
    this.sunTarget.position.set(0, 0, 0);
    this.scene.add(this.sunTarget);
    this.sunLight.target = this.sunTarget;
    this.scene.add(this.sunLight);

    this.buildDaylightSkyDome();
    this.buildInfiniteDesertGroundFloor();
    this.buildMovieAccurateComplex();
  }

  buildDaylightSkyDome() {
    const skyGeo = new THREE.SphereGeometry(600, 24, 16, 0, Math.PI * 2, 0, Math.PI);
    const count = skyGeo.attributes.position.count;
    const colors = new Float32Array(count * 3);

    const topColor = new THREE.Color(CONFIG.COLORS.SKY_TOP);
    const midColor = new THREE.Color(0x92400E); // Warm sunset amber transition band
    const horizonColor = new THREE.Color(CONFIG.COLORS.SKY_HORIZON);
    const groundColor = new THREE.Color(CONFIG.COLORS.SAND_GROUND);
    const tmpCol = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const y = skyGeo.attributes.position.getY(i);
      if (y > 0) {
        const ratio = Math.min(1.0, y / 600);
        if (ratio < 0.35) {
          tmpCol.copy(horizonColor).lerp(midColor, ratio / 0.35);
        } else {
          tmpCol.copy(midColor).lerp(topColor, Math.pow((ratio - 0.35) / 0.65, 0.7));
        }
      } else {
        const ratio = Math.min(1.0, -y / 600);
        tmpCol.copy(horizonColor).lerp(groundColor, Math.pow(ratio, 0.7));
      }
      colors[i * 3] = tmpCol.r;
      colors[i * 3 + 1] = tmpCol.g;
      colors[i * 3 + 2] = tmpCol.b;
    }

    skyGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    const skyMat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      side: THREE.BackSide,
      fog: false
    });

    this.skyDome = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(this.skyDome);

    // High-Intensity Sun Orb & Dual Anamorphic Corona Halos
    const sunDisk = new THREE.Mesh(
      new THREE.SphereGeometry(26, 18, 18),
      new THREE.MeshBasicMaterial({ color: 0xFFFDF0, fog: false })
    );
    sunDisk.position.set(130, 240, -420);
    this.sunGroup.add(sunDisk);

    // Inner Radiant Corona Ring
    const innerHaloGeo = new THREE.RingGeometry(26, 85, 24);
    const innerHaloMat = new THREE.MeshBasicMaterial({
      color: 0xF59E0B,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      fog: false
    });
    const innerHalo = new THREE.Mesh(innerHaloGeo, innerHaloMat);
    innerHalo.position.copy(sunDisk.position);
    innerHalo.lookAt(0, 0, 0);
    this.sunGroup.add(innerHalo);

    // Outer Atmospheric Scattering Flare Halo
    const outerHaloGeo = new THREE.RingGeometry(85, 175, 24);
    const outerHaloMat = new THREE.MeshBasicMaterial({
      color: 0xD97706,
      transparent: true,
      opacity: 0.20,
      side: THREE.DoubleSide,
      fog: false
    });
    const outerHalo = new THREE.Mesh(outerHaloGeo, outerHaloMat);
    outerHalo.position.copy(sunDisk.position);
    outerHalo.lookAt(0, 0, 0);
    this.sunGroup.add(outerHalo);

    this.scene.add(this.sunGroup);
  }

  buildInfiniteDesertGroundFloor() {
    const floorGeo = new THREE.PlaneGeometry(1200, 1200, 1, 1);
    const fUv = floorGeo.attributes.uv;
    // Exact 30m x 30m integer square tiles matching track sandPlane density (zero horizon box seams)
    for (let i = 0; i < fUv.count; i++) {
      fUv.setXY(i, fUv.getX(i) * 40, fUv.getY(i) * 40);
    }
    const floorMat = new THREE.MeshPhongMaterial({
      color: 0xFFFFFF,
      map: textureGen.getSandTerrainTexture(),
      normalMap: textureGen.getSandTerrainNormalMap(),
      normalScale: new THREE.Vector2(0.45, 0.45),
      shininess: 4,
      specular: 0x1A1008
    });

    this.groundFloor = new THREE.Mesh(floorGeo, floorMat);
    this.groundFloor.rotation.x = -Math.PI / 2;
    this.groundFloor.position.set(0, -0.7, 0);
    this.groundFloor.receiveShadow = true;
    this.scene.add(this.groundFloor);
  }

  /**
   * Reverted Movie-Accurate Complex (v1 Initial Push State)
   */
  buildMovieAccurateComplex() {
    this.complexGroup.position.set(0, 145, 380);

    const complexMat = new THREE.MeshLambertMaterial({
      map: textureGen.getComplexMonolithTexture()
    });

    const goldenCoreMat = new THREE.MeshBasicMaterial({
      color: 0xFFFBEB,
      fog: false
    });

    const goldenCoronaMat = new THREE.MeshBasicMaterial({
      color: 0xFDE047,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      fog: false
    });

    const cyanTrenchMat = new THREE.MeshBasicMaterial({
      color: 0xF59E0B,
      fog: false
    });

    const pyramidGeo = new THREE.CylinderGeometry(110, 8, 120, 4, 1, false);
    const pyramidMesh = new THREE.Mesh(pyramidGeo, complexMat);
    pyramidMesh.rotation.y = Math.PI / 4;
    this.complexGroup.add(pyramidMesh);

    const coreSphere = new THREE.Mesh(
      new THREE.SphereGeometry(24, 24, 24),
      goldenCoreMat
    );
    coreSphere.position.set(0, 10, 0);
    this.complexGroup.add(coreSphere);

    for (let r of [32, 52]) {
      const corona = new THREE.Mesh(
        new THREE.RingGeometry(24, r, 24),
        goldenCoronaMat
      );
      corona.position.set(0, 10, 0);
      corona.rotation.y = Math.PI / 4;
      this.complexGroup.add(corona);
    }

    const orbitRing = new THREE.Mesh(
      new THREE.TorusGeometry(135, 3.0, 12, 48),
      new THREE.MeshLambertMaterial({
        color: 0x1E293B
      })
    );
    orbitRing.rotation.x = Math.PI / 2;
    orbitRing.position.y = 45;
    this.complexGroup.add(orbitRing);

    for (let i = 1; i <= 3; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(95 - i * 25, 1.2, 6, 24),
        cyanTrenchMat
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 50 - i * 30;
      this.complexGroup.add(ring);
    }

    this.scene.add(this.complexGroup);
  }

  /**
   * Build procedural PMREM equirectangular reflections so metallic PBR armor,
   * vehicles, coins, and weapons reflect realistic Wasteland / Complex skies.
   */
  buildPMREMEnvironments(renderer) {
    if (this._envMapsBuilt || !renderer) return;
    this._envMapsBuilt = true;

    const createEnvTexture = (stops, sunColor, rimGlow) => {
      const canvas = document.createElement("canvas");
      canvas.width = 256;
      canvas.height = 128;
      const ctx = canvas.getContext("2d");

      const grad = ctx.createLinearGradient(0, 0, 0, 128);
      for (const [pos, col] of stops) {
        grad.addColorStop(pos, col);
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 128);

      // Specular solar highlight lobe for crisp metal reflections
      const sunGrad = ctx.createRadialGradient(184, 34, 2, 184, 34, 34);
      sunGrad.addColorStop(0, sunColor);
      sunGrad.addColorStop(0.35, rimGlow);
      sunGrad.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = sunGrad;
      ctx.fillRect(140, 0, 90, 72);

      // Horizon bounce streak
      const bounceGrad = ctx.createLinearGradient(0, 56, 0, 74);
      bounceGrad.addColorStop(0, "rgba(255,255,255,0)");
      bounceGrad.addColorStop(0.5, rimGlow);
      bounceGrad.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = bounceGrad;
      ctx.fillRect(0, 56, 256, 18);

      const eqTex = new THREE.CanvasTexture(canvas);
      eqTex.mapping = THREE.EquirectangularReflectionMapping;
      eqTex.colorSpace = THREE.SRGBColorSpace;
      return eqTex;
    };

    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();

    const wasteEq = createEnvTexture(
      [
        [0.0, "#122347"],
        [0.35, "#78350F"],
        [0.50, "#F59E0B"],
        [0.62, "#8B4513"],
        [1.0, "#3D1F0B"]
      ],
      "rgba(255, 251, 235, 1.0)",
      "rgba(253, 224, 71, 0.55)"
    );
    this._wastelandEnvMap = pmrem.fromEquirectangular(wasteEq).texture;
    wasteEq.dispose();

    const complexEq = createEnvTexture(
      [
        [0.0, "#0284C7"],
        [0.35, "#38BDF8"],
        [0.50, "#F0F9FF"],
        [0.62, "#1E3A8A"],
        [1.0, "#0F172A"]
      ],
      "rgba(255, 255, 255, 1.0)",
      "rgba(56, 189, 248, 0.58)"
    );
    this._complexEnvMap = pmrem.fromEquirectangular(complexEq).texture;
    complexEq.dispose();

    pmrem.dispose();
    this.applyActiveEnvMap();
  }

  applyActiveEnvMap() {
    if (!this._envMapsBuilt) return;
    const isComplex = this._currentTheme === "complex" || this._currentTheme === "complex_beta";
    this.scene.environment = isComplex ? this._complexEnvMap : this._wastelandEnvMap;
  }

  /**
   * Swap monolithic sky Complex citadel to sculpted 3D GLB once preloaded
   */
  upgradeComplexLandmark() {
    if (!assetLoader.has("env_complex_pyramid") || !this.complexGroup) return;
    const model = assetLoader.createInstance("env_complex_pyramid", {
      targetWidth: 270,
      targetHeight: 150,
      preserveOrigin: false,
      freezeStatic: true,
      noCastShadow: true
    });
    if (!model) return;
    // Clear simple procedural primitives cleanly and replace with detailed GLB citadel
    while (this.complexGroup.children.length > 0) {
      this.complexGroup.remove(this.complexGroup.children[0]);
    }
    model.position.set(0, -65, 0);
    this.complexGroup.add(model);
  }

  update(time, playerZ) {
    if (!this._envMapsBuilt && typeof window !== "undefined" && window.gameEngine3D?.renderer) {
      this.buildPMREMEnvironments(window.gameEngine3D.renderer);
    }

    if (this.complexGroup) {
      this.complexGroup.position.z = playerZ + 380;
      this.complexGroup.rotation.y = time * 0.035;
    }

    if (this.sunGroup) {
      this.sunGroup.position.z = playerZ;
    }

    if (this.skyDome) {
      this.skyDome.position.z = playerZ;
    }

    // Step the deep horizon floor in large increments to avoid any sliding visual artifacts
    if (this.groundFloor) {
      this.groundFloor.position.z = Math.floor(playerZ / 200) * 200;
    }

    if (this.sunLight && this.sunTarget) {
      // Snap shadow projection center to ~1m increments to avoid shadow-edge shimmer on every subpixel frame
      const snappedZ = Math.floor(playerZ);
      this.sunLight.position.set(30, 64, snappedZ - 36);
      this.sunTarget.position.set(0, 0, snappedZ + 14);
    }
  }

  setTheme(theme = "wasteland") {
    this._currentTheme = theme;
    this.applyActiveEnvMap();
    const isComplex = theme === "complex" || theme === "complex_beta";
    if (isComplex) {
      // In Complex map: player is ALREADY inside the Complex, remove the floating triangular pyramid
      if (this.complexGroup) {
        this.complexGroup.visible = false;
      }
      // Crisp radiant white-blue utopian sky and atmospheric mist
      this.scene.background = new THREE.Color(0x0EA5E9);
      if (this.scene.fog) {
        this.scene.fog.color.setHex(0x7DD3FC);
        this.scene.fog.near = 130;
        this.scene.fog.far = 520;
      }
      if (this.hemiLight) {
        this.hemiLight.color.setHex(0xE0F2FE);
        this.hemiLight.groundColor.setHex(0x334155);
        this.hemiLight.intensity = 1.85;
      }
      if (this.sunLight) {
        this.sunLight.color.setHex(0xFFF9EC);
        this.sunLight.intensity = 3.10;
      }
      if (this.groundFloor && this.groundFloor.material) {
        this.groundFloor.material.map = textureGen.getComplexWaterTexture();
        this.groundFloor.material.normalMap = null;
        this.groundFloor.material.needsUpdate = true;
      }
      this.updateSkyDomeTheme(true);
    } else {
      // Wasteland: Monolithic inverted Complex pyramid visible in sky
      if (this.complexGroup) {
        this.complexGroup.visible = true;
      }
      this.scene.background = new THREE.Color(CONFIG.COLORS.SKY_TOP);
      if (this.scene.fog) {
        this.scene.fog.color.setHex(CONFIG.COLORS.FOG);
        this.scene.fog.near = 90;
        this.scene.fog.far = 420;
      }
      if (this.hemiLight) {
        this.hemiLight.color.setHex(CONFIG.COLORS.HEMI_SKY);
        this.hemiLight.groundColor.setHex(CONFIG.COLORS.HEMI_GROUND);
        this.hemiLight.intensity = 1.95;
      }
      if (this.sunLight) {
        this.sunLight.color.setHex(CONFIG.COLORS.SUN_LIGHT);
        this.sunLight.intensity = 3.65;
      }
      if (this.groundFloor && this.groundFloor.material) {
        this.groundFloor.material.map = textureGen.getSandTerrainTexture();
        this.groundFloor.material.normalMap = textureGen.getSandTerrainNormalMap();
        this.groundFloor.material.needsUpdate = true;
      }
      this.updateSkyDomeTheme(false);
    }
  }

  updateSkyDomeTheme(isComplex) {
    if (!this.skyDome || !this.skyDome.geometry) return;
    const geo = this.skyDome.geometry;
    const count = geo.attributes.position.count;
    const colors = geo.attributes.color.array;

    const topColor = (this._skyTopCol || (this._skyTopCol = new THREE.Color())).setHex(isComplex ? 0x0369A1 : CONFIG.COLORS.SKY_TOP);
    const midColor = (this._skyMidCol || (this._skyMidCol = new THREE.Color())).setHex(isComplex ? 0x0EA5E9 : 0x92400E);
    const horizonColor = (this._skyHorCol || (this._skyHorCol = new THREE.Color())).setHex(isComplex ? 0xA5F3FC : CONFIG.COLORS.SKY_HORIZON);
    const groundColor = (this._skyGndCol || (this._skyGndCol = new THREE.Color())).setHex(isComplex ? 0x10B981 : CONFIG.COLORS.SAND_GROUND);
    const tmpCol = this._skyTmpCol || (this._skyTmpCol = new THREE.Color());

    for (let i = 0; i < count; i++) {
      const y = geo.attributes.position.getY(i);
      if (y > 0) {
        const ratio = Math.min(1.0, y / 600);
        if (ratio < 0.35) {
          tmpCol.copy(horizonColor).lerp(midColor, ratio / 0.35);
        } else {
          tmpCol.copy(midColor).lerp(topColor, Math.pow((ratio - 0.35) / 0.65, 0.7));
        }
      } else {
        const ratio = Math.min(1.0, -y / 600);
        tmpCol.copy(horizonColor).lerp(groundColor, Math.pow(ratio, 0.7));
      }
      colors[i * 3] = tmpCol.r;
      colors[i * 3 + 1] = tmpCol.g;
      colors[i * 3 + 2] = tmpCol.b;
    }
    geo.attributes.color.needsUpdate = true;
  }
}
