(() => {
  const PINNED_STORAGE_KEY = "pelckmans-portaal-plus-plus:pinned-method-order";
  const ACTIVE_STORAGE_KEY = "pelckmans-portaal-plus-plus:active-method-order";
  const LAYOUT_STORAGE_KEY = "pelckmans-portaal-plus-plus:home-layout";
  const SECTION_STORAGE_KEYS = new Map([
    ["Gepinde lesmethodes", PINNED_STORAGE_KEY],
    ["Actieve lesmethodes", ACTIVE_STORAGE_KEY]
  ]);
  const LAYOUTS = new Set(["big-grid", "small-grid", "list"]);
  const savedOrders = new Map();
  let storageReady = false;
  let savedLayout = "big-grid";
  let refreshTimer;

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
    const heading = main.querySelector("h1");
    if (!heading) return;

    let toolbar = main.querySelector(".pplus-layout-toolbar");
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

      heading.insertAdjacentElement("afterend", toolbar);
    }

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

  function refresh() {
    const main = document.querySelector("main");
    if (!main) return;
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
    scheduleRefresh();
  });

  chrome.storage.local.get(LAYOUT_STORAGE_KEY, (result) => {
    if (chrome.runtime.lastError) {
      console.error("Pelckmans Portaal++ kon de startschermindeling niet laden:", chrome.runtime.lastError.message);
    } else {
      const layout = result[LAYOUT_STORAGE_KEY];
      savedLayout = LAYOUTS.has(layout) ? layout : "big-grid";
    }
    scheduleRefresh();
  });

  new MutationObserver(scheduleRefresh).observe(document.documentElement, {
    childList: true,
    subtree: true
  });
  scheduleRefresh();
})();
