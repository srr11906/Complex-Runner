/**
 * COMPLEX RUNNER - Next-Gen 3D Sci-Fi Runner
 * Main Web Application Entry Point
 */

import { GameEngine3D } from "./game3D.js?v=20261229_coin_powerup_v109";
import { assetLoader } from "./models/assetLoader3D.js?v=20261228_batch3_v98";

function initPwaSupport() {
  const isStandalone =
    window.matchMedia?.("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;

  const installBtn = document.getElementById("btn-install-pwa");
  let deferredInstallPrompt = null;

  if (!isStandalone && installBtn) {
    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      installBtn.style.display = "flex";
    });

    installBtn.addEventListener("click", async () => {
      if (!deferredInstallPrompt) return;
      installBtn.disabled = true;
      try {
        deferredInstallPrompt.prompt();
        await deferredInstallPrompt.userChoice;
      } catch (_) {}
      deferredInstallPrompt = null;
      installBtn.disabled = false;
      installBtn.style.display = "none";
    });

    window.addEventListener("appinstalled", () => {
      deferredInstallPrompt = null;
      installBtn.style.display = "none";
    });
  }

  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
    window.addEventListener("load", () => {
      navigator.serviceWorker
        .register("./sw.js", { scope: "./" })
        .then((reg) => {
          const warmMedia = () => {
            const target = reg.active || navigator.serviceWorker.controller;
            if (target) {
              target.postMessage({ type: "WARM_OFFLINE_ASSETS" });
            }
          };
          assetLoader.onReady(() => {
            setTimeout(() => {
              if (reg.active || navigator.serviceWorker.controller) {
                warmMedia();
              } else {
                navigator.serviceWorker.ready.then(() => {
                  navigator.serviceWorker.controller?.postMessage({ type: "WARM_OFFLINE_ASSETS" });
                }).catch(() => {});
              }
            }, 1200);
          });
        })
        .catch(() => {});
    });
  }
}

window.addEventListener("DOMContentLoaded", () => {
  const game = new GameEngine3D();
  game.init();
  window.gameEngine3D = game; // Expose for testing & debug inspection
  initPwaSupport();
});
