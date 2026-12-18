(() => {
  function normalizeColor(color) {
    if (/^#[0-9a-f]{6}$/i.test(color)) return color;
    const rgb = color.match(/^rgba?\(\s*(\d+)\s*,?\s*(\d+)\s*,?\s*(\d+)/i);
    if (!rgb) return null;
    return `#${rgb.slice(1, 4).map((value) => Number(value).toString(16).padStart(2, "0")).join("")}`;
  }

  function isDigibookUrl(href) {
    try {
      const url = new URL(href, window.location.href);
      return url.protocol === "https:" && url.hostname === "digiboek.pelckmansportaal.be";
    } catch {
      return false;
    }
  }

  function getContentsLink(cardList) {
    return Array.from(cardList.querySelectorAll("a[href]")).find((link) => {
      const url = new URL(link.href, window.location.href);
      return url.origin === window.location.origin && url.pathname.split("/").includes("leerinhoud");
    });
  }

  function getDigibookLink(cardList, cardLink) {
    const links = Array.from(document.querySelectorAll("a[href]")).filter(
      (link) => !cardList.contains(link) && isDigibookUrl(link.href)
    );
    const cardTitle = cardLink.querySelector("h4")?.textContent.trim().toLowerCase();
    if (cardTitle) {
      const matchingLink = links.find((link) => {
        const label = link.textContent.trim().toLowerCase();
        return label.includes(cardTitle);
      });
      if (matchingLink) return matchingLink;
    }
    return links.length === 1 && cardList.querySelectorAll("a[href]").length === 1
      ? links[0]
      : null;
  }

  function maybeOpenPendingDigibook() {
    if (!window.location.hash.startsWith(DIGIBOOK_OPEN_HASH_PREFIX)) return false;

    const links = Array.from(document.querySelectorAll("a[href]")).filter((link) =>
      isDigibookUrl(link.href)
    );
    let title = "";
    try {
      title = decodeURIComponent(window.location.hash.slice(DIGIBOOK_OPEN_HASH_PREFIX.length))
        .trim()
        .toLowerCase();
    } catch (error) {
      console.error("Pelckmans Portaal++ kon de boeknaam in de nieuwe-tablink niet lezen:", error);
      return false;
    }
    const matchingLink = title
      ? links.find((link) => link.textContent.trim().toLowerCase().includes(title))
      : null;
    const digibookLink = matchingLink || (links.length === 1 ? links[0] : null);
    if (!digibookLink) return false;

    window.history.replaceState(
      window.history.state,
      "",
      `${window.location.pathname}${window.location.search}`
    );
    window.location.assign(digibookLink.href);
    return true;
  }

  function getDigibookControl(cardList) {
    const icon = Array.from(document.querySelectorAll('[data-testid="digibook-icon"]')).find(
      (element) => !cardList.contains(element) && !element.closest(".szh-menu, [role='menu']")
    );
    return icon?.closest("a, button") ?? null;
  }

  function ensureContentsControl(cardList) {
    const control = getDigibookControl(cardList);
    if (!control) return;

    const label = "Inhoudstafelachtig dingen openen";
    control.setAttribute("aria-label", label);
    control.setAttribute("title", label);

    const textWalker = document.createTreeWalker(control, NodeFilter.SHOW_TEXT);
    while (textWalker.nextNode()) {
      const textNode = textWalker.currentNode;
      if (/^\s*digiboek(?: openen)?\s*$/i.test(textNode.textContent)) {
        textNode.textContent = label;
      }
    }

    const icon = control.querySelector('[data-testid="digibook-icon"]');
    if (!icon || icon.dataset.pplusContentsIcon === "true") return;

    const namespace = "http://www.w3.org/2000/svg";
    const lines = document.createElementNS(namespace, "path");
    lines.setAttribute("d", "M10 6h9M10 12h9M10 18h9");
    const bullets = [6, 12, 18].map((y) => {
      const dot = document.createElementNS(namespace, "circle");
      dot.setAttribute("cx", "5.5");
      dot.setAttribute("cy", y);
      dot.setAttribute("r", "1");
      return dot;
    });

    icon.setAttribute("fill", "none");
    icon.setAttribute("stroke", "currentColor");
    icon.setAttribute("stroke-width", "1.8");
    icon.setAttribute("stroke-linecap", "round");
    icon.setAttribute("stroke-linejoin", "round");
    icon.dataset.pplusContentsIcon = "true";
    icon.replaceChildren(lines, ...bullets);
  }

  function handleBookNavigation(event) {
    if (!(event.target instanceof Element)) return;
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const cardList = document.querySelector(".sub-module-selector__card-list");
    if (!cardList) return;

    const cardLink = event.target.closest(".sub-module-selector__card-list a[href]");
    if (cardLink && !isDigibookUrl(cardLink.href)) {
      const digibookLink = getDigibookLink(cardList, cardLink);
      if (!digibookLink) {
        const target = new URL(cardLink.href);
        if (target.origin !== window.location.origin) return;

        const cardTitle = cardLink.querySelector("h4")?.textContent.trim() || "";
        target.hash = `${DIGIBOOK_OPEN_HASH_PREFIX}${encodeURIComponent(cardTitle)}`;
        event.preventDefault();
        event.stopImmediatePropagation();
        window.open(target.href, "_blank", "noopener,noreferrer");
        return;
      }

      event.preventDefault();
      event.stopImmediatePropagation();
      window.open(digibookLink.href, "_blank", "noopener,noreferrer");
      return;
    }

    const digibookControl = getDigibookControl(cardList);
    if (!digibookControl?.contains(event.target)) return;

    const contentsLink = getContentsLink(cardList);
    if (!contentsLink) return;

    event.preventDefault();
    event.stopImmediatePropagation();
    window.location.assign(contentsLink.href);
  }

  const PINNED_STORAGE_KEY = "pelckmans-portaal-plus-plus:pinned-method-order";
  const ACTIVE_STORAGE_KEY = "pelckmans-portaal-plus-plus:active-method-order";
  const LAYOUT_STORAGE_KEY = "pelckmans-portaal-plus-plus:home-layout";
  const ACCENT_STORAGE_KEY = "pelckmans-portaal-plus-plus:accent-color";
  const CONTRAST_COLOR_STORAGE_KEY = "pelckmans-portaal-plus-plus:contrast-color";
  const ACTIVE_THEME_STORAGE_KEY = "pelckmans-portaal-plus-plus:active-theme";
  const THEMES_STORAGE_KEY = "pelckmans-portaal-plus-plus:imported-themes";
  const DIGIBOOK_OPEN_HASH_PREFIX = "#pplus-open-digibook=";
  const DEFAULT_THEME_ID = "pelckmans-default";
  const THEME_PRESETS = globalThis.PplusThemePresets || [];
  const THEME_SYNC = globalThis.PplusThemeSync;
  const SECTION_STORAGE_KEYS = new Map([
    ["Gepinde lesmethodes", PINNED_STORAGE_KEY],
    ["Actieve lesmethodes", ACTIVE_STORAGE_KEY]
  ]);
  const LAYOUTS = new Set(["big-grid", "small-grid", "list"]);
  const CONTRAST_COLORS = new Set(["auto", "black", "white"]);
  const DEFAULT_ACCENT_COLOR =
    normalizeColor(getComputedStyle(document.documentElement).getPropertyValue("--color-teal-blue-600")) ||
    "#027390";
  const ACCENT_COLORS = [
    ["Blauw", "#2563EB"],
    ["Turquoise", "#0F766E"],
    ["Paars", "#7C3AED"],
    ["Oranje", "#C2410C"]
  ];
  const savedOrders = new Map();
  let storageReady = false;
  let savedLayout = "big-grid";
  let savedAccentColor = null;
  let savedContrastColor = "auto";
  let savedActiveThemeId = null;
  let importedThemes = [];
  let refreshTimer;

  function getAllThemes() {
    const themesById = new Map();
    [
      { id: DEFAULT_THEME_ID, displayName: "Default", cssProperties: {} },
      ...THEME_PRESETS,
      ...importedThemes
    ].forEach((theme) => themesById.set(theme.id, theme));
    return Array.from(themesById.values());
  }

  function getTheme(themeId) {
    return getAllThemes().find((theme) => theme.id === themeId);
  }

  function colorToHex(color) {
    if (!color) return null;
    const probe = document.createElement("span");
    probe.style.color = color;
    if (!probe.style.color) return null;
    document.documentElement.append(probe);
    const resolved = normalizeColor(getComputedStyle(probe).color);
    probe.remove();
    return resolved;
  }

  function getSectionKey(section) {
    const heading = section.querySelector("h2")?.textContent.trim();
    return SECTION_STORAGE_KEYS.get(heading);
  }

  function getItems(section) {
    const cards = Array.from(section.querySelectorAll("article")).filter((card) =>
      card.querySelector("a[href]")
    );
    const items = Array.from(new Set(cards.map((card) => card.parentElement)));
    const container = items[0]?.parentElement;

    if (!container || items.some((item) => item.parentElement !== container)) {
      return { container: null, items: [] };
    }

    return { container, items };
  }

  function getItemKey(item) {
    const link = item.querySelector("article a[href]");
    const subject = link?.querySelector("h3")?.textContent.trim() ?? "";
    return `${link?.getAttribute("href") ?? ""}|${subject}`;
  }

  function orderItems(container, items, savedOrder) {
    if (!savedOrder?.length || items.length < 2) {
      return items;
    }

    const byKey = new Map(items.map((item) => [getItemKey(item), item]));
    const ordered = savedOrder
      .map((key) => byKey.get(key))
      .filter((item) => item && items.includes(item));
    const orderedSet = new Set(ordered);
    ordered.push(...items.filter((item) => !orderedSet.has(item)));

    if (!ordered.every((item, index) => item === items[index])) {
      ordered.forEach((item) => container.append(item));
    }

    return ordered;
  }

  function createButton(label, action, className, text) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = className;
    button.dataset.pplusAction = action;
    button.setAttribute("aria-label", label);
    button.textContent = text;
    return button;
  }

  function ensureControls(section, items) {
    const header = section.querySelector("header");
    const heading = section.querySelector("h2");
    const controlsContainer = header || heading?.parentElement;
    if (!controlsContainer || !heading) return;

    let toggle = section.querySelector(".pplus-order-toggle");
    if (!toggle) {
      toggle = createButton(
        `Volgorde van ${heading.textContent.trim().toLowerCase()} aanpassen`,
        "toggle",
        "pplus-order-toggle",
        "Volgorde aanpassen"
      );
      controlsContainer.append(toggle);
    }

    const isReordering = section.dataset.pplusReordering === "true";
    if (toggle.getAttribute("aria-pressed") !== String(isReordering)) {
      toggle.setAttribute("aria-pressed", String(isReordering));
    }
    const toggleText = isReordering ? "Klaar" : "Volgorde aanpassen";
    if (toggle.textContent !== toggleText) toggle.textContent = toggleText;

    items.forEach((item, index) => {
      const card = item.querySelector("article");
      if (!card) return;

      const title = card.querySelector("h3")?.textContent.trim() || "Lesmethode";
      let controls = card.querySelector(".pplus-order-controls");
      if (!controls) {
        controls = document.createElement("div");
        controls.className = "pplus-order-controls";
        controls.append(
          createButton(`${title} omhoog verplaatsen`, "up", "pplus-order-button", "←"),
          createButton(`${title} omlaag verplaatsen`, "down", "pplus-order-button", "→")
        );
        card.append(controls);
      }

      const [up, down] = controls.querySelectorAll("button");
      up.disabled = index === 0;
      down.disabled = index === items.length - 1;
    });
  }

  function saveOrder(section, items) {
    const storageKey = getSectionKey(section);
    const order = items.map(getItemKey);
    savedOrders.set(storageKey, order);
    chrome.storage.local.set({ [storageKey]: order }, () => {
      if (chrome.runtime.lastError) {
        console.error("Pelckmans Portaal++ kon de volgorde niet opslaan:", chrome.runtime.lastError.message);
      }
    });
  }

  function createLayoutIcon(layout) {
    const namespace = "http://www.w3.org/2000/svg";
    const icon = document.createElementNS(namespace, "svg");
    icon.setAttribute("viewBox", "0 0 24 24");
    icon.setAttribute("aria-hidden", "true");

    const addRect = (x, y, width, height) => {
      const rect = document.createElementNS(namespace, "rect");
      rect.setAttribute("x", x);
      rect.setAttribute("y", y);
      rect.setAttribute("width", width);
      rect.setAttribute("height", height);
      rect.setAttribute("rx", "1.5");
      icon.append(rect);
    };

    if (layout === "big-grid") {
      [[3, 3], [13, 3], [3, 13], [13, 13]].forEach(([x, y]) =>
        addRect(x, y, 8, 8)
      );
    } else if (layout === "small-grid") {
      [3, 10, 17].forEach((x) => {
        addRect(x, 4, 4, 4);
        addRect(x, 11, 4, 4);
      });
    } else {
      const lines = document.createElementNS(namespace, "path");
      lines.setAttribute("d", "M9 6h12M9 12h12M9 18h12");
      icon.append(lines);
      [6, 12, 18].forEach((y) => {
        const dot = document.createElementNS(namespace, "circle");
        dot.setAttribute("cx", "4.5");
        dot.setAttribute("cy", y);
        dot.setAttribute("r", "1");
        icon.append(dot);
      });
    }

    return icon;
  }

  function ensureLayoutToolbar(main) {
    const layoutSettings = document.querySelector(".pplus-layout-setting");
    if (!layoutSettings) return;

    let toolbar = layoutSettings.querySelector(".pplus-layout-toolbar");
    if (!toolbar) {
      toolbar = document.createElement("div");
      toolbar.className = "pplus-layout-toolbar";
      toolbar.setAttribute("role", "group");
      toolbar.setAttribute("aria-label", "Startschermindeling");

      const label = document.createElement("span");
      label.className = "pplus-layout-label";
      label.textContent = "Weergave:";
      toolbar.append(label);

      [
        ["big-grid", "Groot raster"],
        ["small-grid", "Klein raster"],
        ["list", "Lijst"]
      ].forEach(([layout, labelText]) => {
        const button = createButton(labelText, "layout", "pplus-layout-button", "");
        button.dataset.layout = layout;
        button.append(createLayoutIcon(layout));
        const text = document.createElement("span");
        text.textContent = labelText;
        button.append(text);
        toolbar.append(button);
      });

    }
    if (toolbar.parentElement !== layoutSettings) layoutSettings.append(toolbar);

    const selectedLayout = LAYOUTS.has(savedLayout) ? savedLayout : "big-grid";
    if (main.dataset.pplusLayout !== selectedLayout) {
      main.dataset.pplusLayout = selectedLayout;
    }

    toolbar.querySelectorAll(".pplus-layout-button").forEach((button) => {
      const selected = button.dataset.layout === selectedLayout;
      if (button.getAttribute("aria-pressed") !== String(selected)) {
        button.setAttribute("aria-pressed", String(selected));
      }
    });
  }

  function applyThemeAppearance() {
    const root = document.documentElement;
    const activeTheme = getTheme(savedActiveThemeId);
    THEME_SYNC.applyPalette(root, activeTheme);
    const themeAccent = activeTheme?.cssProperties?.["--color-accent"];
    const validThemeAccent = THEME_SYNC?.isSafeColor(themeAccent) ? themeAccent : null;
    const accentColor = /^#[0-9a-f]{6}$/i.test(savedAccentColor || "")
      ? savedAccentColor
      : validThemeAccent;

    if (accentColor) {
      root.style.setProperty("--pplus-accent", accentColor);
      root.dataset.pplusCustomTheme = "true";
    } else {
      root.style.removeProperty("--pplus-accent");
      delete root.dataset.pplusCustomTheme;
    }

    const resolvedAccent = colorToHex(accentColor) || DEFAULT_ACCENT_COLOR;
    const colorInput = document.querySelector(".pplus-color-input");
    if (colorInput && colorInput.value.toLowerCase() !== resolvedAccent.toLowerCase()) {
      colorInput.value = resolvedAccent;
    }

    const themeSelect = document.querySelector(".pplus-theme-select");
    const selectedThemeId = savedActiveThemeId || DEFAULT_THEME_ID;
    if (themeSelect) {
      const themes = getAllThemes();
      const optionsChanged =
        themeSelect.options.length !== themes.length ||
        themes.some((theme, index) => {
          const option = themeSelect.options[index];
          return !option || option.value !== theme.id || option.textContent !== theme.displayName;
        });
      if (optionsChanged) {
        themeSelect.replaceChildren(...themes.map((theme) => {
          const option = document.createElement("option");
          option.value = theme.id;
          option.textContent = theme.displayName;
          return option;
        }));
      }
      if (themeSelect.value !== selectedThemeId) themeSelect.value = selectedThemeId;
    }

    const previewSwatch = document.querySelector(".pplus-theme-preview-swatch");
    if (previewSwatch) previewSwatch.style.backgroundColor = accentColor || DEFAULT_ACCENT_COLOR;
    const previewName = document.querySelector(".pplus-theme-preview-name");
    const activeThemeName = getTheme(selectedThemeId)?.displayName || "Default";
    if (previewName) previewName.textContent = activeThemeName;
    const themePreview = document.querySelector(".pplus-theme-preview");
    if (themePreview) {
      themePreview.setAttribute(
        "aria-label",
        `Accentkleurvoorbeeld voor ${activeThemeName}: ${resolvedAccent}`
      );
    }

    document.querySelectorAll(".pplus-color-swatch").forEach((swatch) => {
      const selected =
        /^#[0-9a-f]{6}$/i.test(savedAccentColor || "") &&
        swatch.dataset.color.toLowerCase() === savedAccentColor.toLowerCase();
      if (swatch.getAttribute("aria-pressed") !== String(selected)) {
        swatch.setAttribute("aria-pressed", String(selected));
      }
    });
  }

  function applyAccentColor(color) {
    savedAccentColor = /^#[0-9a-f]{6}$/i.test(color || "") ? color : null;
    applyThemeAppearance();
  }

  function saveAccentColor(color) {
    if (!/^#[0-9a-f]{6}$/i.test(color)) return;
    applyAccentColor(color);
    chrome.storage.local.set({ [ACCENT_STORAGE_KEY]: color }, () => {
      if (chrome.runtime.lastError) {
        console.error("Pelckmans Portaal++ kon de themakleur niet opslaan:", chrome.runtime.lastError.message);
      }
    });
  }

  function applyContrastColorPreference(color) {
    savedContrastColor = CONTRAST_COLORS.has(color) ? color : "auto";
    const contrastSelect = document.querySelector(".pplus-contrast-select");
    if (contrastSelect && contrastSelect.value !== savedContrastColor) {
      contrastSelect.value = savedContrastColor;
    }
  }

  function saveContrastColor(color) {
    if (!CONTRAST_COLORS.has(color)) return;
    applyContrastColorPreference(color);
    chrome.storage.local.set({ [CONTRAST_COLOR_STORAGE_KEY]: color }, () => {
      if (chrome.runtime.lastError) {
        console.error("Pelckmans Portaal++ kon de contrastkleur niet opslaan:", chrome.runtime.lastError.message);
      }
    });
  }

  function resetAccentColor() {
    applyAccentColor(null);
    chrome.storage.local.remove(ACCENT_STORAGE_KEY, () => {
      if (chrome.runtime.lastError) {
        console.error("Pelckmans Portaal++ kon de oorspronkelijke themakleur niet herstellen:", chrome.runtime.lastError.message);
      }
    });
  }

  function saveActiveTheme(themeId) {
    const selectedThemeId = themeId === DEFAULT_THEME_ID ? null : themeId;
    if (selectedThemeId && !getTheme(selectedThemeId)) return;
    savedActiveThemeId = selectedThemeId;
    savedAccentColor = null;
    applyThemeAppearance();
    chrome.storage.local.set(
      { [ACTIVE_THEME_STORAGE_KEY]: selectedThemeId, [ACCENT_STORAGE_KEY]: null },
      () => {
        if (chrome.runtime.lastError) {
          console.error("Pelckmans Portaal++ kon het thema niet opslaan:", chrome.runtime.lastError.message);
        }
      }
    );
  }

  function showThemeMessage(message, isError) {
    const status = document.querySelector(".pplus-theme-status");
    if (!status) return;
    status.textContent = message;
    status.dataset.error = String(Boolean(isError));
  }

  function exportThemeSettings() {
    const bundle = THEME_SYNC.createBundle(getAllThemes(), {
      activeThemeId: savedActiveThemeId,
      accentColor: savedAccentColor,
      contrastColor: savedContrastColor
    });
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: "application/json" });
    const downloadUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = downloadUrl;
    link.download = "pelckmans-portaal-plus-plus-thema-instellingen.json";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
    showThemeMessage("Thema's en uiterlijkinstellingen geëxporteerd.", false);
  }

  async function importThemeSettings(file) {
    if (!file) return;
    try {
      if (file.size > THEME_SYNC.MAX_IMPORT_LENGTH) {
        throw new Error("Het instellingenbestand is te groot (maximaal 256 KB).");
      }
      const bundle = THEME_SYNC.validateBundle(await file.text());
      const presetIds = new Set(THEME_PRESETS.map((theme) => theme.id));
      const importedRecords = bundle.themes.filter(
        (theme) => !presetIds.has(theme.id) && theme.id !== DEFAULT_THEME_ID
      );
      const mergedThemes = THEME_SYNC.mergeThemes(importedThemes, importedRecords);
      const allThemeIds = new Set([
        DEFAULT_THEME_ID,
        ...THEME_PRESETS.map((theme) => theme.id),
        ...mergedThemes.map((theme) => theme.id)
      ]);
      if (allThemeIds.size - 1 > THEME_SYNC.MAX_THEMES) {
        throw new Error(`Het maximum van ${THEME_SYNC.MAX_THEMES} thema's is bereikt.`);
      }
      const availableIds = new Set([
        DEFAULT_THEME_ID,
        ...THEME_PRESETS.map((theme) => theme.id),
        ...mergedThemes.map((theme) => theme.id)
      ]);
      if (bundle.settings.activeThemeId && !availableIds.has(bundle.settings.activeThemeId)) {
        throw new Error("Het geselecteerde thema staat niet in dit instellingenbestand.");
      }
      THEME_SYNC.createBundle([...THEME_PRESETS, ...mergedThemes], bundle.settings);

      const activeThemeId =
        bundle.settings.activeThemeId === DEFAULT_THEME_ID ? null : bundle.settings.activeThemeId;
      const storageValues = {
        [THEMES_STORAGE_KEY]: mergedThemes,
        [ACTIVE_THEME_STORAGE_KEY]: activeThemeId,
        [ACCENT_STORAGE_KEY]: bundle.settings.accentColor,
        [CONTRAST_COLOR_STORAGE_KEY]: bundle.settings.contrastColor
      };
      chrome.storage.local.set(storageValues, () => {
        if (chrome.runtime.lastError) {
          showThemeMessage(`Importeren mislukt: ${chrome.runtime.lastError.message}`, true);
          return;
        }
        importedThemes = mergedThemes;
        savedActiveThemeId = activeThemeId;
        savedAccentColor = bundle.settings.accentColor;
        savedContrastColor = bundle.settings.contrastColor;
        applyThemeAppearance();
        applyContrastColorPreference(savedContrastColor);
        showThemeMessage(
          `${bundle.themes.length} thema('s) en de bijbehorende uiterlijkinstellingen verwerkt.`,
          false
        );
      });
    } catch (error) {
      showThemeMessage(`Importeren mislukt: ${error.message}`, true);
    }
  }

  function createSettingsIcon() {
    const namespace = "http://www.w3.org/2000/svg";
    const icon = document.createElementNS(namespace, "svg");
    icon.setAttribute("viewBox", "0 0 24 24");
    icon.setAttribute("aria-hidden", "true");
    const path = document.createElementNS(namespace, "path");
    path.setAttribute(
      "d",
      "M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Zm8 3.5a8.1 8.1 0 0 0-.1-1.3l1.5-1.2-1.5-2.6-1.8.7a7.7 7.7 0 0 0-2.2-1.3L15.6 4h-3.1l-.4 1.8a7.7 7.7 0 0 0-2.2 1.3l-1.8-.7-1.5 2.6 1.5 1.2a8.1 8.1 0 0 0 0 2.6l-1.5 1.2 1.5 2.6 1.8-.7a7.7 7.7 0 0 0 2.2 1.3l.4 1.8h3.1l.4-1.8a7.7 7.7 0 0 0 2.2-1.3l1.8.7 1.5-2.6-1.5-1.2a8.1 8.1 0 0 0 0-1.3Z"
    );
    icon.append(path);
    return icon;
  }

  function ensureHomeLogo() {
    if (window.location.pathname.replace(/\/+$/, "") !== "/lesmethodes/dashboard") return;

    const logoLink = document.querySelector('.application-navigation nav a[href="/"]');
    const logoIcon = logoLink?.querySelector("svg");
    if (!logoLink || !logoIcon || logoLink.querySelector(".pplus-home-logo")) return;

    const logo = document.createElement("img");
    logo.className = "pplus-home-logo";
    logo.src = chrome.runtime.getURL("icons/icon_full.png");
    logo.alt = "Pelckmans Portaal";
    logoIcon.replaceWith(logo);
  }

  function ensureSettingsPanel() {
    const navigation = document.querySelector(".application-navigation nav");
    if (!navigation) return;

    let settings = document.querySelector(".pplus-settings");
    const shouldApplyInitialColor = !settings;
    if (!settings) {
      settings = document.createElement("div");
      settings.className = "pplus-settings";

      const toggle = createButton(
        "Instellingen openen",
        "settings",
        "pplus-settings-toggle",
        ""
      );
      const navItem =
        navigation.querySelector('[role="menuitem"]:not(.active)') ||
        navigation.querySelector('[role="menuitem"]');
      if (navItem) {
        toggle.classList.add(...Array.from(navItem.classList).filter((name) => name !== "active"));
      }
      toggle.classList.add("pplus-nav-button");
      toggle.setAttribute("role", "menuitem");
      toggle.append(createSettingsIcon());
      const toggleText = document.createElement("span");
      toggleText.textContent = "Instellingen";
      toggle.append(toggleText);
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-controls", "pplus-settings-panel");

      const panel = document.createElement("section");
      panel.className = "pplus-settings-panel";
      panel.id = "pplus-settings-panel";
      panel.setAttribute("aria-label", "Instellingen");
      panel.hidden = true;

      const title = document.createElement("h2");
      title.textContent = "Instellingen";
      const themeSettings = document.createElement("div");
      themeSettings.className = "pplus-setting-group";
      const themeTitle = document.createElement("h3");
      themeTitle.textContent = "Thema en kleuren";
      const description = document.createElement("p");
      description.textContent =
        "Kies een Smartschool++-thema of herstel de standaardweergave met achtergrond-, oppervlak-, rand-, tekst- en accentkleuren.";
      const themeLabel = document.createElement("label");
      themeLabel.className = "pplus-theme-label";
      themeLabel.textContent = "Thema";
      const themeSelect = document.createElement("select");
      themeSelect.className = "pplus-theme-select";
      themeSelect.setAttribute("aria-label", "Thema kiezen");
      getAllThemes().forEach((theme) => {
        const option = document.createElement("option");
        option.value = theme.id;
        option.textContent = theme.displayName;
        themeSelect.append(option);
      });
      themeSelect.value = savedActiveThemeId || DEFAULT_THEME_ID;
      themeLabel.append(themeSelect);

      const themePreview = document.createElement("div");
      themePreview.className = "pplus-theme-preview";
      themePreview.setAttribute("role", "img");
      const previewSwatch = document.createElement("span");
      previewSwatch.className = "pplus-theme-preview-swatch";
      previewSwatch.setAttribute("aria-hidden", "true");
      const previewName = document.createElement("span");
      previewName.className = "pplus-theme-preview-name";
      themePreview.append(previewSwatch, previewName);

      const label = document.createElement("label");
      label.className = "pplus-color-label";
      label.textContent = "Aangepaste accentkleur";
      const colorInput = document.createElement("input");
      colorInput.className = "pplus-color-input";
      colorInput.type = "color";
      colorInput.value = savedAccentColor || colorToHex(
        getTheme(savedActiveThemeId)?.cssProperties?.["--color-accent"]
      ) || DEFAULT_ACCENT_COLOR;
      colorInput.setAttribute("aria-label", "Aangepaste accentkleur kiezen");
      label.append(colorInput);

      const contrastLabel = document.createElement("label");
      contrastLabel.className = "pplus-contrast-label";
      contrastLabel.textContent = "Contrastkleur voor de zijbalk";
      const contrastSelect = document.createElement("select");
      contrastSelect.className = "pplus-contrast-select";
      contrastSelect.setAttribute("aria-label", "Contrastkleur voor de zijbalk");
      [
        ["auto", "Automatisch (aanbevolen)"],
        ["black", "Zwart"],
        ["white", "Wit"]
      ].forEach(([value, text]) => {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = text;
        contrastSelect.append(option);
      });
      contrastSelect.value = savedContrastColor;
      contrastLabel.append(contrastSelect);

      const resetColor = createButton(
        "Aangepaste accentkleur wissen",
        "reset-color",
        "pplus-reset-color",
        "Wis aangepaste accentkleur"
      );

      const swatches = document.createElement("div");
      swatches.className = "pplus-color-swatches";
      swatches.setAttribute("role", "group");
      swatches.setAttribute("aria-label", "Voorinstellingen voor themakleur");
      ACCENT_COLORS.forEach(([name, color]) => {
        const swatch = createButton(
          name,
          "color",
          "pplus-color-swatch",
          ""
        );
        swatch.dataset.color = color;
        swatch.style.setProperty("--pplus-swatch-color", color);
        swatch.title = name;
        swatches.append(swatch);
      });

      const transferDescription = document.createElement("p");
      transferDescription.textContent =
        "Deel thema's en uiterlijkinstellingen veilig tussen extensies met een JSON-bestand.";
      const transferActions = document.createElement("div");
      transferActions.className = "pplus-theme-transfer";
      const importButton = createButton(
        "Thema-instellingen importeren uit JSON",
        "import-themes",
        "pplus-theme-transfer-button",
        "Importeren"
      );
      const exportButton = createButton(
        "Thema-instellingen exporteren naar JSON",
        "export-themes",
        "pplus-theme-transfer-button",
        "Exporteren"
      );
      const importInput = document.createElement("input");
      importInput.className = "pplus-theme-import-input";
      importInput.type = "file";
      importInput.accept = ".json,application/json";
      importInput.setAttribute("aria-label", "JSON-instellingenbestand kiezen");
      transferActions.append(importButton, exportButton, importInput);
      const transferStatus = document.createElement("p");
      transferStatus.className = "pplus-theme-status";
      transferStatus.setAttribute("role", "status");
      transferStatus.setAttribute("aria-live", "polite");

      themeSettings.append(
        themeTitle,
        description,
        themeLabel,
        themePreview,
        label,
        contrastLabel,
        resetColor,
        swatches,
        transferDescription,
        transferActions,
        transferStatus
      );

      const layoutSettings = document.createElement("div");
      layoutSettings.className = "pplus-setting-group pplus-layout-setting";
      const layoutTitle = document.createElement("h3");
      layoutTitle.textContent = "Startschermindeling";

      panel.append(title, themeSettings, layoutSettings);
      layoutSettings.append(layoutTitle);
      settings.append(toggle, panel);
    }

    if (settings.parentElement !== navigation) navigation.append(settings);
    if (shouldApplyInitialColor) applyThemeAppearance();
  }

  function refresh() {
    const main = document.querySelector("main");
    if (!main) return;
    if (maybeOpenPendingDigibook()) return;
    const cardList = document.querySelector(".sub-module-selector__card-list");
    if (cardList) ensureContentsControl(cardList);
    ensureHomeLogo();
    ensureSettingsPanel();
    ensureLayoutToolbar(main);

    Array.from(main.querySelectorAll("section")).forEach((section) => {
      const storageKey = getSectionKey(section);
      if (!storageKey) return;

      const { container, items } = getItems(section);
      if (!container || !items.length) return;

      const orderedItems = storageReady
        ? orderItems(container, items, savedOrders.get(storageKey))
        : items;
      ensureControls(section, orderedItems);
    });
  }

  function scheduleRefresh() {
    window.clearTimeout(refreshTimer);
    refreshTimer = window.setTimeout(refresh, 80);
  }

  document.addEventListener("click", handleBookNavigation, true);

  document.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest("button[data-pplus-action]");
    if (!button) return;

    event.preventDefault();
    event.stopPropagation();

    const action = button.dataset.pplusAction;
    if (action === "layout") {
      const layout = button.dataset.layout;
      if (!LAYOUTS.has(layout)) return;

      savedLayout = layout;
      scheduleRefresh();
      chrome.storage.local.set({ [LAYOUT_STORAGE_KEY]: layout }, () => {
        if (chrome.runtime.lastError) {
          console.error("Pelckmans Portaal++ kon de indeling niet opslaan:", chrome.runtime.lastError.message);
        }
      });
      return;
    }

    if (action === "settings") {
      const panel = document.getElementById("pplus-settings-panel");
      const expanded = button.getAttribute("aria-expanded") === "true";
      if (panel) panel.hidden = expanded;
      button.setAttribute("aria-expanded", String(!expanded));
      button.setAttribute(
        "aria-label",
        expanded ? "Instellingen openen" : "Instellingen sluiten"
      );
      return;
    }

    if (action === "color") {
      saveAccentColor(button.dataset.color);
      return;
    }

    if (action === "reset-color") {
      resetAccentColor();
      return;
    }

    if (action === "import-themes") {
      document.querySelector(".pplus-theme-import-input")?.click();
      return;
    }

    if (action === "export-themes") {
      try {
        exportThemeSettings();
      } catch (error) {
        showThemeMessage(`Exporteren mislukt: ${error.message}`, true);
      }
      return;
    }

    const section = button.closest("section");
    if (!section || !getSectionKey(section)) return;

    if (action === "toggle") {
      section.dataset.pplusReordering =
        section.dataset.pplusReordering === "true" ? "false" : "true";
      scheduleRefresh();
      return;
    }

    if (action !== "up" && action !== "down") return;

    const { container, items } = getItems(section);
    const item = button.closest("article")?.parentElement;
    const index = items.indexOf(item);
    const targetIndex = index + (action === "up" ? -1 : 1);
    if (!container || index < 0 || targetIndex < 0 || targetIndex >= items.length) return;

    if (action === "up") {
      container.insertBefore(item, items[targetIndex]);
    } else {
      container.insertBefore(items[targetIndex], item);
    }

    const reordered = getItems(section).items;
    saveOrder(section, reordered);
    ensureControls(section, reordered);
  });

  document.addEventListener("input", (event) => {
    if (event.target.matches?.(".pplus-color-input")) {
      applyAccentColor(event.target.value);
    }
  });

  document.addEventListener("change", (event) => {
    if (event.target.matches?.(".pplus-color-input")) {
      saveAccentColor(event.target.value);
    } else if (event.target.matches?.(".pplus-theme-select")) {
      saveActiveTheme(event.target.value);
    } else if (event.target.matches?.(".pplus-contrast-select")) {
      saveContrastColor(event.target.value);
    } else if (event.target.matches?.(".pplus-theme-import-input")) {
      const input = event.target;
      const file = input.files?.[0];
      importThemeSettings(file).finally(() => {
        input.value = "";
      });
    }
  });

  document.addEventListener("click", (event) => {
    const settings = document.querySelector(".pplus-settings");
    if (!settings || settings.contains(event.target)) return;
    const toggle = settings.querySelector(".pplus-settings-toggle");
    const panel = settings.querySelector(".pplus-settings-panel");
    if (panel && !panel.hidden) {
      panel.hidden = true;
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Instellingen openen");
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    const settings = document.querySelector(".pplus-settings");
    const toggle = settings?.querySelector(".pplus-settings-toggle");
    const panel = settings?.querySelector(".pplus-settings-panel");
    if (!panel || panel.hidden) return;
    panel.hidden = true;
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Instellingen openen");
    toggle.focus();
  });

  chrome.storage.local.get([PINNED_STORAGE_KEY, ACTIVE_STORAGE_KEY], (result) => {
    if (chrome.runtime.lastError) {
      console.error("Pelckmans Portaal++ kon de volgorde niet laden:", chrome.runtime.lastError.message);
    } else {
      [PINNED_STORAGE_KEY, ACTIVE_STORAGE_KEY].forEach((key) => {
        if (Array.isArray(result[key])) {
          savedOrders.set(key, result[key].filter((value) => typeof value === "string"));
        }
      });
    }

    storageReady = true;
    scheduleRefresh();
  });

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== "local") return;
    [PINNED_STORAGE_KEY, ACTIVE_STORAGE_KEY].forEach((key) => {
      if (!changes[key]) return;
      const nextOrder = changes[key].newValue;
      savedOrders.set(
        key,
        Array.isArray(nextOrder) ? nextOrder.filter((value) => typeof value === "string") : []
      );
    });
    if (changes[LAYOUT_STORAGE_KEY]) {
      const nextLayout = changes[LAYOUT_STORAGE_KEY].newValue;
      savedLayout = LAYOUTS.has(nextLayout) ? nextLayout : "big-grid";
    }
    if (changes[ACCENT_STORAGE_KEY]) {
      const nextColor = changes[ACCENT_STORAGE_KEY].newValue;
      applyAccentColor(nextColor);
    }
    if (changes[ACTIVE_THEME_STORAGE_KEY]) {
      savedActiveThemeId = changes[ACTIVE_THEME_STORAGE_KEY].newValue || null;
      applyThemeAppearance();
    }
    if (changes[THEMES_STORAGE_KEY]) {
      importedThemes = Array.isArray(changes[THEMES_STORAGE_KEY].newValue)
        ? changes[THEMES_STORAGE_KEY].newValue
        : [];
      applyThemeAppearance();
    }
    if (changes[CONTRAST_COLOR_STORAGE_KEY]) {
      applyContrastColorPreference(changes[CONTRAST_COLOR_STORAGE_KEY].newValue);
    }
    scheduleRefresh();
  });

  chrome.storage.local.get(
    [
      LAYOUT_STORAGE_KEY,
      ACCENT_STORAGE_KEY,
      CONTRAST_COLOR_STORAGE_KEY,
      ACTIVE_THEME_STORAGE_KEY,
      THEMES_STORAGE_KEY
    ],
    (result) => {
      if (chrome.runtime.lastError) {
        console.error("Pelckmans Portaal++ kon de thema-instellingen niet laden:", chrome.runtime.lastError.message);
      } else {
        const layout = result[LAYOUT_STORAGE_KEY];
        savedLayout = LAYOUTS.has(layout) ? layout : "big-grid";
        const accentColor = result[ACCENT_STORAGE_KEY];
        savedAccentColor = /^#[0-9a-f]{6}$/i.test(accentColor || "") ? accentColor : null;
        savedActiveThemeId = typeof result[ACTIVE_THEME_STORAGE_KEY] === "string"
          ? result[ACTIVE_THEME_STORAGE_KEY]
          : null;
        importedThemes = Array.isArray(result[THEMES_STORAGE_KEY]) ? result[THEMES_STORAGE_KEY] : [];
        applyContrastColorPreference(result[CONTRAST_COLOR_STORAGE_KEY]);
        applyThemeAppearance();
      }
      scheduleRefresh();
    }
  );

  new MutationObserver(scheduleRefresh).observe(document.documentElement, {
    childList: true,
    subtree: true
  });
  scheduleRefresh();
})();
