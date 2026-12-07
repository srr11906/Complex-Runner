/**
 * COMPLEX RUNNER - Next-Gen 3D Sci-Fi Runner
 * High-Performance 3D GLB Asset Preloader, Instance Cloner & Rig Binder
 * Loads Blender-exported PBR .glb assets with automatic bounds caching,
 * shared GPU geometries, shadow tuning, and ready-callback hooks.
 */

import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import * as BufferGeometryUtils from "three/addons/utils/BufferGeometryUtils.js";

const ASSET_VERSION = "20261127_real3d_v87";

/**
 * Registered production .glb assets inside assets/models/.
 * Keys are populated as each sculpted/modeled Blender GLB is exported and verified,
 * ensuring zero 404 console errors during progressive deployment or runtime startup.
 */
export const ASSET_MANIFEST = {
  // Hero & Companion
  hero_bhairava: './assets/models/hero_bhairava.glb',
  companion_bujji: './assets/models/companion_bujji.glb',

  // Harvester Mechs
  robot_security_patrol: './assets/models/robot_security_patrol.glb',
  robot_quadruped_scout: './assets/models/robot_quadruped_scout.glb',

  // Maglev Trains & Barriers
  train_high_speed_nose: './assets/models/train_high_speed_nose.glb',
  train_metro_car: './assets/models/train_metro_car.glb',
  train_metro_coach: './assets/models/train_metro_coach.glb',
  train_freight_locomotive: './assets/models/train_freight_locomotive.glb',
  train_container_wagon: './assets/models/train_container_wagon.glb',
  barrier_blast_gate: './assets/models/barrier_blast_gate.glb',
  barrier_road_barricade: './assets/models/barrier_road_barricade.glb',
  barrier_container_wall: './assets/models/barrier_container_wall.glb',

  // Collectibles & Power-Ups
  collectible_unit_coin: './assets/models/collectible_unit_coin.glb',
  pickup_magnet_orb: './assets/models/pickup_magnet_orb.glb',
  pickup_battery_cell: './assets/models/pickup_battery_cell.glb',
  pickup_shield_bubble: './assets/models/pickup_shield_bubble.glb',
  pickup_multiplier_star: './assets/models/pickup_multiplier_star.glb',
  pickup_harpoon_spear: './assets/models/pickup_harpoon_spear.glb',

  // Bounty Mode Vessels & Cache
  bounty_scavenger_skiff: './assets/models/bounty_scavenger_skiff.glb',
  bounty_smuggler_speeder: './assets/models/bounty_smuggler_speeder.glb',
  bounty_rogue_droid: './assets/models/bounty_rogue_droid.glb',
  bounty_enforcer_boss: './assets/models/bounty_enforcer_boss.glb',
  bounty_stash_crate: './assets/models/bounty_stash_crate.glb',

  // World Landmark, Wasteland Structures & Complex Biome
  env_complex_pyramid: './assets/models/env_complex_pyramid.glb',
  env_diesel_generator: './assets/models/env_diesel_generator.glb',
  env_transmission_antenna: './assets/models/env_transmission_antenna.glb',
  env_broadcast_tower: './assets/models/env_broadcast_tower.glb',
  env_station_hub: './assets/models/env_station_hub.glb',
  env_station_lab: './assets/models/env_station_lab.glb',
  arch_shanty_bazaar: './assets/models/arch_shanty_bazaar.glb',
  arch_salvage_tower: './assets/models/arch_salvage_tower.glb',
  arch_cargo_stack: './assets/models/arch_cargo_stack.glb',
  arch_overhead_gantry: './assets/models/arch_overhead_gantry.glb',
  complex_colonnade_arch: './assets/models/complex_colonnade_arch.glb',
  complex_elysian_tree: './assets/models/complex_elysian_tree.glb',
  complex_cypress_tree: './assets/models/complex_cypress_tree.glb',
  complex_cliff_terrace: './assets/models/complex_cliff_terrace.glb',
  complex_fountain_monument: './assets/models/complex_fountain_monument.glb',
};

const NON_SHADOW_MAT_HINTS = ["flame", "halo", "plasma", "beam", "laser", "glow", "eye", "visor", "mist", "water", "aura", "thruster"];
const NO_CAST_SHADOW_PREFIXES = ["pickup_", "env_"];
const NO_CAST_SHADOW_KEYS = new Set(["collectible_unit_coin"]);
const RIGGED_STATIC_KEYS = new Set([
  "hero_bhairava",
  "companion_bujji",
  "robot_security_patrol",
  "robot_quadruped_scout"
]);

class AssetLoader3D {
  constructor() {
    this.cache = new Map();
    this.meta = new Map();
    this.isLoaded = false;
    this.loadProgress = 0;
    this._readyCallbacks = [];
    this._preloadPromise = null;
    this.loader = new GLTFLoader();
  }

  /**
   * Register callback to upgrade models that instantiated before preload finished
   */
  onReady(callback) {
    if (typeof callback !== "function") return;
    if (this.isLoaded) {
      try { callback(this); } catch (_) {}
      return;
    }
    this._readyCallbacks.push(callback);
  }

  _notifyReady() {
    const callbacks = this._readyCallbacks.splice(0, this._readyCallbacks.length);
    for (let i = 0; i < callbacks.length; i++) {
      try { callbacks[i](this); } catch (_) {}
    }
  }

  /**
   * Tune PBR material flags, shadow properties, and batch static sub-meshes by material once per loaded GLB
   */
  _optimizeSourceModel(root, key, animations = []) {
    root.updateMatrixWorld(true);
    const meshes = [];
    let hasSkinnedOrMorph = false;

    root.traverse((obj) => {
      if (obj.isSkinnedMesh || (obj.morphTargetInfluences && obj.morphTargetInfluences.length > 0)) {
        hasSkinnedOrMorph = true;
      }
      if (obj.isMesh) {
        obj.frustumCulled = true;
        const matName = (obj.material && obj.material.name ? obj.material.name : obj.name || "").toLowerCase();
        const isTransparent = !!(obj.material && obj.material.transparent);
        const isFx = isTransparent || NON_SHADOW_MAT_HINTS.some((h) => matName.includes(h));

        const skipCast = NO_CAST_SHADOW_KEYS.has(key) || NO_CAST_SHADOW_PREFIXES.some((p) => key.startsWith(p));
        obj.castShadow = !isFx && !skipCast;
        obj.receiveShadow = !isFx && !skipCast;

        // Eliminate coplanar Z-fighting on Complex waterfall terraces before static batching
        if (key === "complex_cliff_terrace" && obj.name) {
          if (obj.name.startsWith("TerraceMoss_")) {
            obj.position.y += 0.24;
            obj.scale.x *= 0.94;
            obj.scale.z *= 0.94;
            obj.updateMatrixWorld(true);
          } else if (obj.name === "TerraceLedge_15") {
            obj.position.y += 0.16;
            obj.updateMatrixWorld(true);
          }
        }

        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (let i = 0; i < mats.length; i++) {
            const m = mats[i];
            if (m.map) m.map.colorSpace = THREE.SRGBColorSpace;
            if (m.emissiveMap) m.emissiveMap.colorSpace = THREE.SRGBColorSpace;
            if (m.envMapIntensity === undefined || m.envMapIntensity === 1.0) {
              m.envMapIntensity = 1.25;
            }
            // Crisp Alabaster White-Blue, 24K Gold & Vivid Emerald Finish for Complex GLBs
            if (key.startsWith("complex_") && m.name) {
              if (m.name.startsWith("Cx_Marble")) {
                m.color.setHex(0xF6F9FD);
                m.roughness = 0.24;
                m.metalness = 0.10;
              } else if (m.name.startsWith("Cx_Gold")) {
                m.color.setHex(0xFFB800);
                m.roughness = 0.18;
                m.metalness = 0.90;
              } else if (m.name.startsWith("Cx_Moss")) {
                m.color.setHex(0x10B981);
                m.polygonOffset = true;
                m.polygonOffsetFactor = -1;
                m.polygonOffsetUnits = -1;
              } else if (m.name.startsWith("Cx_LushLeaf")) {
                m.color.setHex(0x10B981);
              }
            }
          }
        }
        meshes.push(obj);
      }
    });

    // Batch non-rigged static GLBs by shared material & vertex layout (65-80% fewer draw calls)
    if (
      RIGGED_STATIC_KEYS.has(key) ||
      hasSkinnedOrMorph ||
      (animations && animations.length > 0) ||
      meshes.length <= 3
    ) {
      return root;
    }

    const buckets = new Map();
    for (let i = 0; i < meshes.length; i++) {
      const m = meshes[i];
      if (!m.geometry || !m.material || Array.isArray(m.material)) {
        return root;
      }
      const attrKeys = Object.keys(m.geometry.attributes || {}).sort().join(",");
      if (!attrKeys) return root;
      const isIndexed = m.geometry.index ? 1 : 0;
      const bucketKey = `${m.material.uuid}|${m.castShadow ? 1 : 0}|${m.receiveShadow ? 1 : 0}|${isIndexed}|${attrKeys}`;
      let bucket = buckets.get(bucketKey);
      if (!bucket) {
        bucket = {
          material: m.material,
          castShadow: m.castShadow,
          receiveShadow: m.receiveShadow,
          name: m.material.name || m.name || `${key}_part`,
          meshes: []
        };
        buckets.set(bucketKey, bucket);
      }
      bucket.meshes.push(m);
    }

    // Only replace hierarchy if merging actually shrinks draw calls
    if (buckets.size >= meshes.length) {
      return root;
    }

    const mergedRoot = new THREE.Group();
    mergedRoot.name = root.name || key;
    const tempBaked = [];

    for (const bucket of buckets.values()) {
      const geosToMerge = [];
      for (let i = 0; i < bucket.meshes.length; i++) {
        const srcMesh = bucket.meshes[i];
        const clonedGeo = srcMesh.geometry.clone();
        clonedGeo.applyMatrix4(srcMesh.matrixWorld);
        geosToMerge.push(clonedGeo);
        tempBaked.push(clonedGeo);
      }

      let finalGeo = null;
      if (geosToMerge.length === 1) {
        finalGeo = geosToMerge[0];
        // Retain the single baked geometry cleanly
        tempBaked.pop();
      } else {
        finalGeo = BufferGeometryUtils.mergeGeometries(geosToMerge, false);
        if (!finalGeo) {
          // Graceful bailout: dispose baked temps and keep original unmerged root
          for (let j = 0; j < tempBaked.length; j++) tempBaked[j].dispose();
          return root;
        }
      }

      const mergedMesh = new THREE.Mesh(finalGeo, bucket.material);
      mergedMesh.name = bucket.name;
      mergedMesh.castShadow = bucket.castShadow;
      mergedMesh.receiveShadow = bucket.receiveShadow;
      mergedMesh.frustumCulled = true;
      mergedRoot.add(mergedMesh);
    }

    // Dispose unmerged temporary cloned geometries (not shared source geometries)
    for (let j = 0; j < tempBaked.length; j++) {
      tempBaked[j].dispose();
    }

    mergedRoot.updateMatrixWorld(true);
    return mergedRoot;
  }

  /**
   * Load a single GLB file into cache with bounds metadata
   */
  loadAsset(key, url) {
    return new Promise((resolve) => {
      const versionedUrl = `${url}?v=${ASSET_VERSION}`;
      this.loader.load(
        versionedUrl,
        (gltf) => {
          let scene = gltf && (gltf.scene || (gltf.scenes && gltf.scenes[0]));
          if (scene) {
            const anims = gltf.animations || [];
            scene = this._optimizeSourceModel(scene, key, anims);
            scene.updateMatrixWorld(true);
            const bbox = new THREE.Box3().setFromObject(scene);
            const size = new THREE.Vector3();
            const center = new THREE.Vector3();
            bbox.getSize(size);
            bbox.getCenter(center);

            this.cache.set(key, scene);
            this.meta.set(key, { bbox, size, center, animations: anims });
          }
          resolve(true);
        },
        undefined,
        () => resolve(false)
      );
    });
  }

  /**
   * Preload all registered 3D GLB assets with bounded concurrency (6 parallel sockets)
   */
  preloadAll(onProgress = null) {
    if (this._preloadPromise) return this._preloadPromise;

    const entries = Object.entries(ASSET_MANIFEST);
    const total = entries.length;

    if (total === 0) {
      this.isLoaded = true;
      this.loadProgress = 1.0;
      if (onProgress) onProgress(1, 1, "PROCEDURAL_PIPELINE");
      this._notifyReady();
      this._preloadPromise = Promise.resolve();
      return this._preloadPromise;
    }

    let completed = 0;
    let cursor = 0;
    const concurrency = Math.min(6, total);

    const runWorker = async () => {
      while (cursor < total) {
        const idx = cursor++;
        const [key, url] = entries[idx];
        await this.loadAsset(key, url);
        completed++;
        this.loadProgress = completed / total;
        if (onProgress) onProgress(completed, total, key);
      }
    };

    const workers = Array.from({ length: concurrency }, () => runWorker());
    this._preloadPromise = Promise.all(workers).then(() => {
      this.isLoaded = true;
      this.loadProgress = 1.0;
      this._notifyReady();
    });

    return this._preloadPromise;
  }

  /**
   * Check if an asset is cached
   */
  has(key) {
    return this.cache.has(key);
  }

  /**
   * Retrieve cached metadata (bounds, size, center)
   */
  getMeta(key) {
    return this.meta.get(key) || null;
  }

  /**
   * Clone a cached GLB hierarchy preserving exact Blender node origins and named sub-parts.
   * Ideal for articulated rigs (Bhairava, Bujji, Mechs) where pivots are authored in Blender.
   */
  cloneRigged(key) {
    if (!this.cache.has(key)) return null;
    return this.cache.get(key).clone(true);
  }

  /**
   * Get an instanced clone of a model, centered at bottom-center (y = 0)
   * Solves coordinate scaling and centering cleanly with a two-level pivot
   */
  createInstance(key, options = {}) {
    if (!this.cache.has(key)) return null;

    const source = this.cache.get(key);
    const meta = this.meta.get(key);
    const clone = source.clone(true);

    const wrapper = new THREE.Group();
    wrapper.name = `Instance_${key}`;

    const pivot = new THREE.Group();
    pivot.name = `Pivot_${key}`;

    // 1. Center raw clone inside pivot so its origin (0,0,0) sits at bottom-center
    if (!options.preserveOrigin) {
      clone.position.set(-meta.center.x, -meta.bbox.min.y, -meta.center.z);
    }
    pivot.add(clone);

    // 2. Compute proper scaling
    let scaleX = options.scale || 1.0;
    let scaleY = options.scale || 1.0;
    let scaleZ = options.scale || 1.0;

    if (options.nonUniform) {
      if (options.targetWidth && meta.size.x > 0) scaleX = options.targetWidth / meta.size.x;
      if (options.targetHeight && meta.size.y > 0) scaleY = options.targetHeight / meta.size.y;
      if (options.targetLength && meta.size.z > 0) scaleZ = options.targetLength / meta.size.z;
    } else {
      // Aspect-ratio preserved fitting
      const scaleCandidates = [];
      if (options.targetHeight && meta.size.y > 0) {
        scaleCandidates.push(options.targetHeight / meta.size.y);
      }
      if (options.targetWidth && meta.size.x > 0) {
        scaleCandidates.push(options.targetWidth / meta.size.x);
      }
      if (options.targetLength && meta.size.z > 0) {
        scaleCandidates.push(options.targetLength / meta.size.z);
      }
      if (options.maxHeight && meta.size.y > 0) {
        scaleCandidates.push(options.maxHeight / meta.size.y);
      }
      if (options.maxWidth && meta.size.x > 0) {
        scaleCandidates.push(options.maxWidth / meta.size.x);
      }
      if (options.maxLength && meta.size.z > 0) {
        scaleCandidates.push(options.maxLength / meta.size.z);
      }

      if (scaleCandidates.length > 0) {
        const uniformScale = Math.min(...scaleCandidates);
        scaleX = uniformScale;
        scaleY = uniformScale;
        scaleZ = uniformScale;
      }
    }

    // Optional lane width clamping (lane is 3.0m wide; max in-lane width is 2.65m)
    if (options.clampLaneWidth) {
      const currentWidth = meta.size.x * scaleX;
      if (currentWidth > 2.65) {
        const factor = 2.65 / currentWidth;
        scaleX *= factor;
        scaleY *= factor;
        scaleZ *= factor;
      }
    }

    pivot.scale.set(scaleX, scaleY, scaleZ);

    // 3. Rotation around centered vertical axis
    if (options.rotationY) {
      pivot.rotation.y = options.rotationY;
    }

    wrapper.add(pivot);
    wrapper.userData.originalSize = meta.size;
    wrapper.userData.scaledSize = new THREE.Vector3(
      meta.size.x * scaleX,
      meta.size.y * scaleY,
      meta.size.z * scaleZ
    );

    if (options.freezeStatic || options.noCastShadow) {
      wrapper.traverse((child) => {
        if (options.noCastShadow && child.isMesh) {
          child.castShadow = false;
        }
        if (options.freezeStatic && child !== wrapper) {
          child.updateMatrix();
          child.matrixAutoUpdate = false;
        }
      });
    }

    return wrapper;
  }
}

export const assetLoader = new AssetLoader3D();
