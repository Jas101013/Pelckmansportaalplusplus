(() => {
  const FORMAT = "education-portal-theme-settings";
  const VERSION = 1;
  const MAX_IMPORT_LENGTH = 256 * 1024;
  const MAX_THEMES = 200;
  const MAX_PROPERTIES = 32;
  const ID_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,63}$/;
  const PROPERTY_PATTERN = /^--[a-zA-Z0-9][a-zA-Z0-9-]{0,63}$/;
  const HEX_COLOR_PATTERN = /^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
  const COLOR_FUNCTION_PATTERN =
    /^(?:rgb|rgba|hsl|hsla|hwb|lab|lch|oklab|oklch|color)\(\s*[a-z0-9.%/,+\s-]+\)$/i;
  const CONTRAST_COLORS = new Set(["auto", "black", "white"]);
  const PALETTE_STYLE_PROPERTIES = [
    "--pplus-page-background",
    "--pplus-surface-background",
    "--pplus-elevated-background",
    "--pplus-border-color",
    "--pplus-text-color",
    "--pplus-secondary-text-color",
    "--pplus-sidebar-background",
    "--pplus-overlay-background"
  ];

  function getByteLength(value) {
    return new TextEncoder().encode(value).length;
  }

  function isSafeColor(value) {
    if (typeof value !== "string" || value.length > 64) return false;
    const matchesColorSyntax = HEX_COLOR_PATTERN.test(value) || COLOR_FUNCTION_PATTERN.test(value);
    if (!matchesColorSyntax) return false;
    return typeof CSS === "undefined" || CSS.supports("color", value);
  }

  function getPaletteVariables(theme) {
    const properties = theme?.cssProperties || {};
    const palette = {};
    const mappings = [
      ["--pplus-page-background", "--color-base00"],
      ["--pplus-surface-background", "--color-base01"],
      ["--pplus-elevated-background", "--color-base02"],
      ["--pplus-border-color", "--color-base03"],
      ["--pplus-sidebar-background", "--color-homepage-sidebars-bg"],
      ["--pplus-overlay-background", "--darken-background"]
    ];

    mappings.forEach(([target, source]) => {
      if (isSafeColor(properties[source])) palette[target] = properties[source];
    });

    const textColor = isSafeColor(properties["--color-text"])
      ? properties["--color-text"]
      : properties["--color-splashtext"];
    const secondaryTextColor = isSafeColor(properties["--color-splashtext"])
      ? properties["--color-splashtext"]
      : textColor;
    if (isSafeColor(textColor)) palette["--pplus-text-color"] = textColor;
    if (isSafeColor(secondaryTextColor)) {
      palette["--pplus-secondary-text-color"] = secondaryTextColor;
    }

    return palette;
  }

  function applyPalette(root, theme) {
    const palette = getPaletteVariables(theme);
    PALETTE_STYLE_PROPERTIES.forEach((property) => {
      if (palette[property]) {
        root.style.setProperty(property, palette[property]);
      } else {
        root.style.removeProperty(property);
      }
    });

    const hasBackgroundPalette = Boolean(
      palette["--pplus-page-background"] ||
      palette["--pplus-surface-background"] ||
      palette["--pplus-elevated-background"]
    );
    if (hasBackgroundPalette) {
      root.dataset.pplusThemePalette = "true";
    } else {
      delete root.dataset.pplusThemePalette;
    }
    return palette;
  }

  function isThemeRecord(theme) {
    if (!theme || typeof theme !== "object" || Array.isArray(theme)) return false;
    if (typeof theme.id !== "string" || !ID_PATTERN.test(theme.id)) return false;
    if (typeof theme.displayName !== "string" || !theme.displayName.trim() || theme.displayName.length > 80) {
      return false;
    }

    const properties = theme.cssProperties;
    if (!properties || typeof properties !== "object" || Array.isArray(properties)) return false;
    const entries = Object.entries(properties);
    if (!entries.length || entries.length > MAX_PROPERTIES) return false;
    if (!entries.every(([name, value]) => PROPERTY_PATTERN.test(name) && isSafeColor(value))) return false;
    return Object.prototype.hasOwnProperty.call(properties, "--color-accent");
  }

  function validateBundle(input) {
    let bundle = input;
    if (typeof input === "string") {
      if (getByteLength(input) > MAX_IMPORT_LENGTH) {
        throw new Error("Het instellingenbestand is te groot (maximaal 256 KB).");
      }
      try {
        bundle = JSON.parse(input);
      } catch {
        throw new Error("Het bestand bevat geen geldige JSON.");
      }
    }

    if (!bundle || typeof bundle !== "object" || Array.isArray(bundle)) {
      throw new Error("Het instellingenbestand heeft geen geldig formaat.");
    }
    if (bundle.format !== FORMAT || bundle.version !== VERSION) {
      throw new Error("Dit instellingenbestand heeft een niet-ondersteund formaat of versienummer.");
    }
    if (!Array.isArray(bundle.themes) || bundle.themes.length > MAX_THEMES) {
      throw new Error("Het instellingenbestand bevat te veel of ongeldige thema's.");
    }

    const seenIds = new Set();
    const themes = bundle.themes.map((theme) => {
      if (!isThemeRecord(theme) || seenIds.has(theme.id)) {
        throw new Error("Een thema is ongeldig of heeft een dubbele ID.");
      }
      seenIds.add(theme.id);
      return {
        id: theme.id,
        displayName: theme.displayName.trim(),
        cssProperties: { ...theme.cssProperties }
      };
    });

    const settings = bundle.settings;
    if (
      !settings ||
      typeof settings !== "object" ||
      Array.isArray(settings) ||
      !(settings.activeThemeId === null ||
        (typeof settings.activeThemeId === "string" && ID_PATTERN.test(settings.activeThemeId))) ||
      !(settings.accentColor === null ||
        (typeof settings.accentColor === "string" && /^#[0-9a-f]{6}$/i.test(settings.accentColor))) ||
      !CONTRAST_COLORS.has(settings.contrastColor)
    ) {
      throw new Error("De thema- of contrastinstellingen zijn ongeldig.");
    }

    return {
      format: FORMAT,
      version: VERSION,
      themes,
      settings: {
        activeThemeId: settings.activeThemeId,
        accentColor: settings.accentColor,
        contrastColor: settings.contrastColor
      }
    };
  }

  function mergeThemes(existingThemes, importedThemes) {
    const merged = new Map();
    [...existingThemes, ...importedThemes].forEach((theme) => {
      if (isThemeRecord(theme)) {
        merged.set(theme.id, {
          id: theme.id,
          displayName: theme.displayName,
          cssProperties: { ...theme.cssProperties }
        });
      }
    });
    return Array.from(merged.values());
  }

  function createBundle(themes, settings) {
    const bundle = validateBundle({
      format: FORMAT,
      version: VERSION,
      themes: themes.filter((theme) => theme.id !== "pelckmans-default"),
      settings: {
        activeThemeId: settings.activeThemeId || null,
        accentColor: settings.accentColor || null,
        contrastColor: settings.contrastColor
      }
    });
    if (getByteLength(JSON.stringify(bundle)) > MAX_IMPORT_LENGTH) {
      throw new Error("De export is te groot om als instellingenbestand te delen (maximaal 256 KB).");
    }
    return bundle;
  }

  const api = Object.freeze({
    FORMAT,
    VERSION,
    MAX_IMPORT_LENGTH,
    MAX_THEMES,
    isSafeColor,
    getPaletteVariables,
    applyPalette,
    isThemeRecord,
    validateBundle,
    mergeThemes,
    createBundle
  });

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof globalThis !== "undefined") globalThis.PplusThemeSync = api;
})();
