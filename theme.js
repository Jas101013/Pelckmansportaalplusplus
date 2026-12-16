(() => {
  const ACCENT_STORAGE_KEY = "pelckmans-portaal-plus-plus:accent-color";

  function getLuminance(color) {
    const channels = [1, 3, 5].map((offset) => parseInt(color.slice(offset, offset + 2), 16) / 255);
    const linearChannels = channels.map((channel) =>
      channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
    );
    return (
      linearChannels[0] * 0.2126 +
      linearChannels[1] * 0.7152 +
      linearChannels[2] * 0.0722
    );
  }

  function getContrastColor(color) {
    const luminance = getLuminance(color);
    const whiteContrast = 1.05 / (luminance + 0.05);
    const blackContrast = (luminance + 0.05) / 0.05;
    return whiteContrast >= blackContrast ? "#ffffff" : "#000000";
  }

  function applyAccentColor(color) {
    const root = document.documentElement;
    if (/^#[0-9a-f]{6}$/i.test(color || "")) {
      root.style.setProperty("--pplus-accent", color);
      root.style.setProperty("--pplus-contrast-color", getContrastColor(color));
      root.dataset.pplusCustomTheme = "true";
    } else {
      root.style.removeProperty("--pplus-accent");
      root.style.removeProperty("--pplus-contrast-color");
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
