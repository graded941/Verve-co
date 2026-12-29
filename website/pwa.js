// Verve&Co PWA helper: service worker registration, install prompt (+ iOS guide), offline indicator.
// Zero inline styles, zero innerHTML.

(() => {
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Ignore registration errors in restricted preview contexts.
      });
    });
  }

  const isStandalone = () =>
    Boolean(window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ||
    window.navigator.standalone === true;

  const isIosSafari = () => {
    const ua = window.navigator.userAgent || "";
    const isIos = /iPad|iPhone|iPod/.test(ua);
    const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
    return isIos && isSafari;
  };

  function createOfflineBanner() {
    let banner = document.getElementById("offline-banner");
    if (banner) return banner;
    banner = document.createElement("p");
    banner.id = "offline-banner";
    banner.className = "offline-banner";
    banner.setAttribute("role", "status");
    banner.setAttribute("aria-live", "polite");
    banner.textContent = "Offline — viewing saved pages. Direct submissions and email require a connection.";
    banner.hidden = navigator.onLine !== false;
    document.body.appendChild(banner);
    return banner;
  }

  function createIosDialog() {
    let dialog = document.getElementById("ios-install-dialog");
    if (dialog) return dialog;

    dialog = document.createElement("dialog");
    dialog.id = "ios-install-dialog";
    dialog.className = "ws-dialog";
    dialog.setAttribute("aria-labelledby", "ios-install-title");

    const inner = document.createElement("div");
    inner.className = "ws-dialog-inner";

    const title = document.createElement("h2");
    title.id = "ios-install-title";
    title.textContent = "Install Verve&Co on iPhone or iPad";

    const body = document.createElement("p");
    body.textContent =
      "In Safari, tap the Share button, scroll down and select Add to Home Screen, then tap Add. Verve&Co will open full-screen like an app.";

    const actions = document.createElement("div");
    actions.className = "ws-dialog-actions";

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "button button--gold button--sm";
    closeBtn.textContent = "Got it";
    closeBtn.addEventListener("click", () => {
      if (dialog.open) dialog.close();
    });

    actions.appendChild(closeBtn);
    inner.append(title, body, actions);
    dialog.appendChild(inner);
    document.body.appendChild(dialog);
    return dialog;
  }

  const offlineBanner = createOfflineBanner();
  const updateOnlineState = () => {
    if (offlineBanner) {
      offlineBanner.hidden = navigator.onLine !== false;
    }
  };
  window.addEventListener("online", updateOnlineState);
  window.addEventListener("offline", updateOnlineState);

  const installBtn = document.getElementById("pwa-install-btn");
  if (!installBtn) return;

  let deferredPrompt = null;

  const syncInstallButton = () => {
    if (isStandalone()) {
      installBtn.hidden = true;
      return;
    }
    installBtn.hidden = !(deferredPrompt || isIosSafari());
  };

  window.addEventListener("beforeinstallprompt", (ev) => {
    ev.preventDefault();
    deferredPrompt = ev;
    syncInstallButton();
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    installBtn.hidden = true;
  });

  installBtn.addEventListener("click", async () => {
    if (deferredPrompt) {
      const promptEvent = deferredPrompt;
      deferredPrompt = null;
      promptEvent.prompt();
      try {
        await promptEvent.userChoice;
      } catch {
        // Ignore cancelled prompt errors.
      }
      syncInstallButton();
      return;
    }
    if (isIosSafari()) {
      const dialog = createIosDialog();
      if (typeof dialog.showModal === "function") {
        dialog.showModal();
      }
    }
  });

  syncInstallButton();
})();
