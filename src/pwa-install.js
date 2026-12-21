const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches ||
  window.navigator.standalone === true;

const isAppleMobile = () =>
  /iphone|ipad|ipod/i.test(window.navigator.userAgent) ||
  (window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1);

const isAndroid = () => /android/i.test(window.navigator.userAgent);

export function initPwaInstall() {
  const button = document.getElementById("install-app");
  const dialog = document.getElementById("install-dialog");
  const close = document.getElementById("install-close");

  if (!button || !dialog || !close) return;

  let deferredPrompt = null;

  const openHelp = (platform) => {
    dialog.querySelectorAll("[data-install-platform]").forEach((section) => {
      section.hidden = section.dataset.installPlatform !== platform;
    });
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
  };

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredPrompt = event;
    button.hidden = false;
    button.textContent = "Install Ancient Rhythm";
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    button.hidden = true;
  });

  button.hidden = isStandalone();
  button.addEventListener("click", async () => {
    if (deferredPrompt) {
      const promptEvent = deferredPrompt;
      deferredPrompt = null;
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice && choice.outcome === "accepted") button.hidden = true;
      return;
    }

    openHelp(isAppleMobile() ? "apple" : isAndroid() ? "android" : "other");
  });

  close.addEventListener("click", () => {
    if (typeof dialog.close === "function") dialog.close();
    else dialog.removeAttribute("open");
  });

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) {
      if (typeof dialog.close === "function") dialog.close();
      else dialog.removeAttribute("open");
    }
  });

  if ("serviceWorker" in navigator && window.isSecureContext) {
    const workerUrl = new URL("../sw.js", import.meta.url);
    const workerScope = new URL("../", import.meta.url);
    navigator.serviceWorker.register(workerUrl, { scope: workerScope.pathname })
      .catch((error) => console.warn("Ancient Rhythm offline shell was not registered:", error));
  }
}
