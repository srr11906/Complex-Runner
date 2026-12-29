/**
 * COMPLEX RUNNER - Progressive Web App Service Worker
 * Offline-first app shell, exact versioned JS/CSS/GLB caching, and fallback matching
 */

const CACHE_VERSION = "20261229_coin_powerup_v109";
const SHELL_CACHE = `cr-shell-${CACHE_VERSION}`;
const RUNTIME_CACHE = `cr-runtime-${CACHE_VERSION}`;
const MODEL_ASSET_VERSION = "20261228_batch3_v98";
const AUDIO_ASSET_VERSION = "20261229_fixes_v105";

const CORE_SHELL_URLS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./css/style.css",
  "./js/script.js",
  "./js/game3D.js",
  "./js/config.js",
  "./js/audio.js",
  "./js/input.js",
  "./js/player3D.js",
  "./js/collision3D.js",
  "./js/cameraManager.js",
  "./js/bountyManager.js",
  "./js/world/environment.js",
  "./js/world/segmentPool.js",
  "./js/world/textureGenerator.js",
  "./js/models/assetLoader3D.js",
  "./js/models/bhairavaModel.js",
  "./js/models/bujjiModel.js",
  "./js/models/bountyModels.js",
  "./js/models/collectibleModels.js",
  "./js/models/monsterRobotModel.js",
  "./js/models/obstacleModels.js",
  "./assets/ui/favicon.svg",
  "./assets/ui/logo.svg",
  "./assets/ui/pwa-icon-180.png",
  "./assets/ui/pwa-icon-192.png",
  "./assets/ui/pwa-icon-512.png",
  "./assets/ui/pwa-icon-maskable-512.png",
  "./assets/ui/mode-heist.svg",
  "./assets/ui/mode-endless.svg",
  "./assets/ui/mode-complex.svg",
  "./assets/ui/trophy-star.svg",
  "./assets/ui/unit-coin.svg",
  "./assets/ui/sound-on.svg",
  "./assets/ui/sound-off.svg",
  "./assets/ui/pause.svg",
  "./assets/ui/bujji-drone.svg",
  "./assets/ui/jetpack-powerup.svg",
  "./assets/ui/magnet-powerup.svg",
  "./assets/ui/multiplier-powerup.svg",
  "./assets/ui/shield-powerup.svg",
  "./assets/ui/harpoon-powerup.svg"
];

const EXTERNAL_PREWARM_URLS = [
  "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js",
  "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js",
  "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/utils/BufferGeometryUtils.js"
];

const HEAVY_MEDIA_URLS = [
  `./assets/audio/bgm.mp3?v=${AUDIO_ASSET_VERSION}`,
  `./assets/audio/theme_01_desert_overdrive.mp3?v=${AUDIO_ASSET_VERSION}`,
  `./assets/audio/theme_02_kalki_brass.mp3?v=${AUDIO_ASSET_VERSION}`,
  `./assets/audio/theme_03_complex_utopia.mp3?v=${AUDIO_ASSET_VERSION}`,
  `./assets/audio/theme_04_neon_drift.mp3?v=${AUDIO_ASSET_VERSION}`,
  `./assets/audio/theme_05_bounty_chase.mp3?v=${AUDIO_ASSET_VERSION}`,
  `./assets/audio/train_horn.mp3?v=${AUDIO_ASSET_VERSION}`,
  `./assets/audio/train_pass.mp3?v=${AUDIO_ASSET_VERSION}`,
  "./assets/textures/wasteland_sand_diff.jpg",
  "./assets/textures/wasteland_sand_nor.jpg",
  "./assets/textures/wasteland_metal_diff.jpg",
  "./assets/textures/wasteland_metal_nor.jpg",
  `./assets/models/arch_cargo_stack.glb?v=${MODEL_ASSET_VERSION}`,
  `./assets/models/arch_overhead_gantry.glb?v=${MODEL_ASSET_VERSION}`,
  `./assets/models/arch_salvage_tower.glb?v=${MODEL_ASSET_VERSION}`,
  `./assets/models/arch_shanty_bazaar.glb?v=${MODEL_ASSET_VERSION}`,
  `./assets/models/barrier_blast_gate.glb?v=${MODEL_ASSET_VERSION}`,
  `./assets/models/barrier_container_wall.glb?v=${MODEL_ASSET_VERSION}`,
  `./assets/models/barrier_road_barricade.glb?v=${MODEL_ASSET_VERSION}`,
  `./assets/models/bounty_enforcer_boss.glb?v=${MODEL_ASSET_VERSION}`,
  `./assets/models/bounty_rogue_droid.glb?v=${MODEL_ASSET_VERSION}`,
  `./assets/models/bounty_scavenger_skiff.glb?v=${MODEL_ASSET_VERSION}`,
  `./assets/models/bounty_smuggler_speeder.glb?v=${MODEL_ASSET_VERSION}`,
  `./assets/models/bounty_stash_crate.glb?v=${MODEL_ASSET_VERSION}`,
  `./assets/models/collectible_unit_coin.glb?v=${MODEL_ASSET_VERSION}`,
  `./assets/models/companion_bujji.glb?v=${MODEL_ASSET_VERSION}`,
  `./assets/models/complex_cliff_terrace.glb?v=${MODEL_ASSET_VERSION}`,
  `./assets/models/complex_colonnade_arch.glb?v=${MODEL_ASSET_VERSION}`,
  `./assets/models/complex_cypress_tree.glb?v=${MODEL_ASSET_VERSION}`,
  `./assets/models/complex_elysian_tree.glb?v=${MODEL_ASSET_VERSION}`,
  `./assets/models/complex_fountain_monument.glb?v=${MODEL_ASSET_VERSION}`,
  `./assets/models/env_broadcast_tower.glb?v=${MODEL_ASSET_VERSION}`,
  `./assets/models/env_complex_pyramid.glb?v=${MODEL_ASSET_VERSION}`,
  `./assets/models/env_diesel_generator.glb?v=${MODEL_ASSET_VERSION}`,
  `./assets/models/env_station_hub.glb?v=${MODEL_ASSET_VERSION}`,
  `./assets/models/env_station_lab.glb?v=${MODEL_ASSET_VERSION}`,
  `./assets/models/env_transmission_antenna.glb?v=${MODEL_ASSET_VERSION}`,
  `./assets/models/hero_bhairava.glb?v=${MODEL_ASSET_VERSION}`,
  `./assets/models/pickup_battery_cell.glb?v=${MODEL_ASSET_VERSION}`,
  `./assets/models/pickup_harpoon_spear.glb?v=${MODEL_ASSET_VERSION}`,
  `./assets/models/pickup_magnet_orb.glb?v=${MODEL_ASSET_VERSION}`,
  `./assets/models/pickup_multiplier_star.glb?v=${MODEL_ASSET_VERSION}`,
  `./assets/models/pickup_shield_bubble.glb?v=${MODEL_ASSET_VERSION}`,
  `./assets/models/robot_quadruped_scout.glb?v=${MODEL_ASSET_VERSION}`,
  `./assets/models/robot_security_patrol.glb?v=${MODEL_ASSET_VERSION}`,
  `./assets/models/train_container_wagon.glb?v=${MODEL_ASSET_VERSION}`,
  `./assets/models/train_freight_locomotive.glb?v=${MODEL_ASSET_VERSION}`,
  `./assets/models/train_high_speed_nose.glb?v=${MODEL_ASSET_VERSION}`,
  `./assets/models/train_metro_car.glb?v=${MODEL_ASSET_VERSION}`,
  `./assets/models/train_metro_coach.glb?v=${MODEL_ASSET_VERSION}`
];

function isCacheableResponse(response) {
  return Boolean(
    response &&
    response.status === 200 &&
    (response.type === "basic" || response.type === "cors")
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const shellCache = await caches.open(SHELL_CACHE);
      await Promise.allSettled(
        CORE_SHELL_URLS.map((url) =>
          fetch(url, { cache: "no-cache" }).then((resp) => {
            if (isCacheableResponse(resp)) return shellCache.put(url, resp);
          })
        )
      );

      const runtimeCache = await caches.open(RUNTIME_CACHE);
      await Promise.allSettled(
        EXTERNAL_PREWARM_URLS.map((url) =>
          fetch(url, { mode: "cors" }).then((resp) => {
            if (isCacheableResponse(resp)) return runtimeCache.put(url, resp);
          })
        )
      );
      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((k) => k !== SHELL_CACHE && k !== RUNTIME_CACHE)
          .map((k) => caches.delete(k))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "WARM_OFFLINE_ASSETS") {
    event.waitUntil(
      (async () => {
        const runtimeCache = await caches.open(RUNTIME_CACHE);
        const batchSize = 4;
        for (let i = 0; i < HEAVY_MEDIA_URLS.length; i += batchSize) {
          const slice = HEAVY_MEDIA_URLS.slice(i, i + batchSize);
          await Promise.allSettled(
            slice.map(async (url) => {
              const existing = await runtimeCache.match(url);
              if (existing) return;
              const resp = await fetch(url, { cache: "force-cache" });
              if (isCacheableResponse(resp)) {
                await runtimeCache.put(url, resp);
              }
            })
          );
        }
      })()
    );
  }
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  const isSameOrigin = url.origin === self.location.origin;
  const isAllowedCdn =
    url.hostname === "cdn.jsdelivr.net" ||
    url.hostname === "fonts.googleapis.com" ||
    url.hostname === "fonts.gstatic.com";

  if (!isSameOrigin && !isAllowedCdn) return;

  // 1. HTML App Navigation: Network-first with cached shell fallback
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (isCacheableResponse(response)) {
            const copy = response.clone();
            event.waitUntil(caches.open(SHELL_CACHE).then((c) => c.put("./index.html", copy)));
          }
          return response;
        })
        .catch(async () => {
          return (
            (await caches.match("./index.html")) ||
            (await caches.match("./")) ||
            Response.error()
          );
        })
    );
    return;
  }

  // 2. Same-origin Assets & Scripts: Exact cache hit -> network + waitUntil cache write -> offline ignoreSearch fallback
  if (isSameOrigin) {
    event.respondWith(
      (async () => {
        const exactMatch = await caches.match(request);
        if (exactMatch) return exactMatch;

        if (request.headers.has("range")) {
          return fetch(request).catch(() => caches.match(request, { ignoreSearch: true }));
        }

        try {
          const networkResp = await fetch(request);
          if (isCacheableResponse(networkResp)) {
            const targetCache =
              url.pathname.includes("/assets/models/") || url.pathname.includes("/assets/audio/")
                ? RUNTIME_CACHE
                : SHELL_CACHE;
            const copy = networkResp.clone();
            event.waitUntil(caches.open(targetCache).then((c) => c.put(request, copy)));
          }
          return networkResp;
        } catch (_) {
          const fallback = await caches.match(request, { ignoreSearch: true });
          return fallback || Response.error();
        }
      })()
    );
    return;
  }

  // 3. Trusted Three.js & Font CDNs: Cache-first with waitUntil storage
  event.respondWith(
    (async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      try {
        const resp = await fetch(request);
        if (isCacheableResponse(resp)) {
          const copy = resp.clone();
          event.waitUntil(caches.open(RUNTIME_CACHE).then((c) => c.put(request, copy)));
        }
        return resp;
      } catch (_) {
        return Response.error();
      }
    })()
  );
});
