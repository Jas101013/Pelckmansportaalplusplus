(() => {
  const ACCENT_STORAGE_KEY = "pelckmans-portaal-plus-plus:accent-color";

  function applyAccentColor(color) {
    const root = document.documentElement;
    if (/^#[0-9a-f]{6}$/i.test(color || "")) {
      root.style.setProperty("--pplus-accent", color);
      root.dataset.pplusCustomTheme = "true";
    } else {
      root.style.removeProperty("--pplus-accent");
      delete root.dataset.pplusCustomTheme;
    }
  }

  chrome.storage.local.get(ACCENT_STORAGE_KEY, (result) => {
    if (chrome.runtime.lastError) {
      console.error("Pelckmans Portaal++ kon de themakleur niet laden:", chrome.runtime.lastError.message);
      return;
    }
    applyAccentColor(result[ACCENT_STORAGE_KEY]);
  });

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== "local" || !changes[ACCENT_STORAGE_KEY]) return;
    applyAccentColor(changes[ACCENT_STORAGE_KEY].newValue);
  });
})();
