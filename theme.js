(() => {
  const ACCENT_STORAGE_KEY = "pelckmans-portaal-plus-plus:accent-color";
  const CONTRAST_COLOR_STORAGE_KEY = "pelckmans-portaal-plus-plus:contrast-color";
  const ACTIVE_THEME_STORAGE_KEY = "pelckmans-portaal-plus-plus:active-theme";
  const THEMES_STORAGE_KEY = "pelckmans-portaal-plus-plus:imported-themes";
  const CONTRAST_COLORS = new Set(["auto", "black", "white"]);
  let savedAccentColor = null;
  let savedContrastColor = "auto";
  let savedActiveThemeId = null;
  let importedThemes = [];

  function getActiveTheme() {
    const themes = [...(globalThis.PplusThemePresets || []), ...importedThemes];
    return themes.find((item) => item.id === savedActiveThemeId);
  }

  function getActiveThemeAccent(theme) {
    const activeTheme = theme || getActiveTheme();
    const accent = activeTheme?.cssProperties?.["--color-accent"];
    return globalThis.PplusThemeSync?.isSafeColor(accent) ? accent : null;
  }

  function colorToHex(color) {
    const probe = document.createElement("span");
    probe.style.color = color;
    if (!probe.style.color) return null;
    document.documentElement.append(probe);
    const computedColor = getComputedStyle(probe).color;
    probe.remove();
    const channels = computedColor.match(/\d+(?:\.\d+)?/g);
    if (!channels || channels.length < 3) return null;
    return `#${channels.slice(0, 3).map((value) =>
      Math.round(Number(value)).toString(16).padStart(2, "0")
    ).join("")}`;
  }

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

  function getContrastColor(color, preference) {
    const normalizedColor = colorToHex(color);
    if (!normalizedColor) return "#ffffff";
    const luminance = getLuminance(normalizedColor);
    const whiteContrast = 1.05 / (luminance + 0.05);
    const blackContrast = (luminance + 0.05) / 0.05;
    if (preference === "black") return luminance < 0.02 ? "#ffffff" : "#000000";
    if (preference === "white") return luminance > 0.98 ? "#000000" : "#ffffff";
    return whiteContrast >= blackContrast ? "#ffffff" : "#000000";
  }

  function getMenuForegroundColor(color, preference) {
    if (preference === "black") return "#000000";
    const normalizedColor = colorToHex(color);
    return normalizedColor && getLuminance(normalizedColor) > 0.98 ? "#000000" : color;
  }

  function applyTheme() {
    const root = document.documentElement;
    const activeTheme = getActiveTheme();
    globalThis.PplusThemeSync?.applyPalette(root, activeTheme);
    const accentColor =
      /^#[0-9a-f]{6}$/i.test(savedAccentColor || "")
        ? savedAccentColor
        : getActiveThemeAccent(activeTheme);
    if (accentColor) {
      root.style.setProperty("--pplus-accent", accentColor);
      root.style.setProperty("--pplus-contrast-color", getContrastColor(accentColor, savedContrastColor));
      root.style.setProperty(
        "--pplus-menu-foreground",
        getMenuForegroundColor(accentColor, savedContrastColor)
      );
      root.dataset.pplusCustomTheme = "true";
    } else {
      root.style.removeProperty("--pplus-accent");
      root.style.removeProperty("--pplus-contrast-color");
      root.style.removeProperty("--pplus-menu-foreground");
      delete root.dataset.pplusCustomTheme;
    }
  }

  chrome.storage.local.get(
    [ACCENT_STORAGE_KEY, CONTRAST_COLOR_STORAGE_KEY, ACTIVE_THEME_STORAGE_KEY, THEMES_STORAGE_KEY],
    (result) => {
      if (chrome.runtime.lastError) {
        console.error("Pelckmans Portaal++ kon de themakleur niet laden:", chrome.runtime.lastError.message);
        return;
      }
      savedAccentColor = result[ACCENT_STORAGE_KEY];
      savedContrastColor = CONTRAST_COLORS.has(result[CONTRAST_COLOR_STORAGE_KEY])
        ? result[CONTRAST_COLOR_STORAGE_KEY]
        : "auto";
      savedActiveThemeId = result[ACTIVE_THEME_STORAGE_KEY] || null;
      importedThemes = Array.isArray(result[THEMES_STORAGE_KEY]) ? result[THEMES_STORAGE_KEY] : [];
      applyTheme();
    }
  );

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== "local") return;
    if (changes[ACCENT_STORAGE_KEY]) {
      savedAccentColor = changes[ACCENT_STORAGE_KEY].newValue;
    }
    if (changes[CONTRAST_COLOR_STORAGE_KEY]) {
      const nextPreference = changes[CONTRAST_COLOR_STORAGE_KEY].newValue;
      savedContrastColor = CONTRAST_COLORS.has(nextPreference) ? nextPreference : "auto";
    }
    if (changes[ACTIVE_THEME_STORAGE_KEY]) {
      savedActiveThemeId = changes[ACTIVE_THEME_STORAGE_KEY].newValue || null;
    }
    if (changes[THEMES_STORAGE_KEY]) {
      importedThemes = Array.isArray(changes[THEMES_STORAGE_KEY].newValue)
        ? changes[THEMES_STORAGE_KEY].newValue
        : [];
    }
    if (
      changes[ACCENT_STORAGE_KEY] ||
      changes[CONTRAST_COLOR_STORAGE_KEY] ||
      changes[ACTIVE_THEME_STORAGE_KEY] ||
      changes[THEMES_STORAGE_KEY]
    ) applyTheme();
  });
})();
