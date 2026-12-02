export function registerServiceWorker({ window: page = window, document: documentRef = document, navigator: navigatorRef = navigator } = {}) {
  if (!("serviceWorker" in navigatorRef)) return;

  const serviceWorker = navigatorRef.serviceWorker;
  let hadController = Boolean(serviceWorker.controller);
  let reloading = false;

  serviceWorker.addEventListener("controllerchange", () => {
    if (!serviceWorker.controller) return;
    if (hadController && !reloading) {
      reloading = true;
      page.location.reload();
    }
    hadController = true;
  });

  page.addEventListener("load", () => {
    serviceWorker.register("/sw.js").then((registration) => {
      const activateWaitingWorker = () => {
        if (serviceWorker.controller && registration.waiting) {
          registration.waiting.postMessage({ type: "SKIP_WAITING" });
        }
      };
      const watchInstallingWorker = () => {
        const worker = registration.installing;
        if (worker) {
          worker.addEventListener("statechange", () => {
            if (worker.state === "installed") activateWaitingWorker();
          });
        }
      };
      const checkForUpdate = () => {
        registration.update().catch((err) => {
          console.error("Pemeriksaan update Service Worker gagal:", err);
        });
      };

      registration.addEventListener("updatefound", watchInstallingWorker);
      watchInstallingWorker();
      activateWaitingWorker();
      checkForUpdate();
      documentRef.addEventListener("visibilitychange", () => {
        if (documentRef.visibilityState === "visible") {
          activateWaitingWorker();
          checkForUpdate();
        }
      });
    }).catch((err) => {
      console.error("Registrasi Service Worker gagal:", err);
    });
  });
}
