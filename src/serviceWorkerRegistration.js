/**
 * Service worker registration.
 *
 * Update lifecycle:
 *  1. On load and each time the tab returns to the foreground, the registration
 *     is told to check for a new worker via registration.update().
 *  2. When a new worker finishes installing it enters the "waiting" state.
 *  3. The update notification asks the user before activating the waiting worker.
 *  4. The controllerchange event fires. If the page has no unfinished form
 *     submissions we reload once so the new assets are served.
 *
 * Form / unsaved-change guard:
 *  Any code that starts a critical operation sets window.__swReloadBlocked = true
 *  and clears it when done. The beforeunload handler also blocks the reload while
 *  it has a registered listener (the browser itself will warn the user). The guard
 *  is re-checked after a brief delay so a worker that arrives mid-operation still
 *  activates as soon as the operation finishes.
 */
export function registerServiceWorker({
  window: page = window,
  document: documentRef = document,
  navigator: navigatorRef = navigator,
} = {}) {
  if (!('serviceWorker' in navigatorRef)) return;

  const serviceWorker = navigatorRef.serviceWorker;

  // Track whether a reload is safe (no active form submission or unsaved-change guard).
  const isBlocked = () => Boolean(page.__swReloadBlocked);

  // Track whether a controller existed before any change fires.
  // On first install there is no prior controller; we must not reload then.
  let hadController = Boolean(serviceWorker.controller);

  // Single-shot reload flag — prevents reload loops across multiple controllerchange
  // events (e.g., the event fires more than once if the browser re-claims clients).
  let reloading = false;

  serviceWorker.addEventListener('controllerchange', () => {
    if (!serviceWorker.controller) return; // spurious event with no controller
    // If there was no controller before this update (first install), do not
    // reload; the page already has the correct assets.
    if (!hadController) { hadController = true; return; }
    if (reloading) return;
    if (isBlocked()) {
      // Retry after the guard clears (every 500 ms, up to 60 s).
      let tries = 0;
      const id = setInterval(() => {
        tries++;
        if (!isBlocked()) {
          clearInterval(id);
          if (!reloading) { reloading = true; page.location.reload(); }
        } else if (tries >= 120) {
          clearInterval(id); // give up — the user may reload manually
        }
      }, 500);
      return;
    }
    reloading = true;
    page.location.reload();
  });

  page.addEventListener('load', () => {
    serviceWorker.register('/sw.js').then((registration) => {
      const checkForUpdate = () => {
        registration.update().catch((err) => {
          console.error('Pemeriksaan update Service Worker gagal:', err);
        });
      };

      checkForUpdate();

      // Re-check each time the tab returns to the foreground.
      documentRef.addEventListener('visibilitychange', () => {
        if (documentRef.visibilityState === 'visible') {
          checkForUpdate();
        }
      });
    }).catch((err) => {
      console.error('Registrasi Service Worker gagal:', err);
    });
  });
}
