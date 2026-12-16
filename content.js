(() => {
  const STORAGE_KEY = "pelckmans-portaal-plus-plus:pinned-method-order";
  const LAYOUT_STORAGE_KEY = "pelckmans-portaal-plus-plus:home-layout";
  const PINNED_HEADING = "Gepinde lesmethodes";
  const LAYOUTS = new Set(["big-grid", "small-grid", "list"]);
  let savedOrder = [];
  let storageReady = false;
  let savedLayout = "big-grid";
  let refreshTimer;

  function findPinnedSection() {
    return Array.from(document.querySelectorAll("main section")).find((section) => {
      const heading = section.querySelector("h2");
      return heading?.textContent.trim() === PINNED_HEADING;
    });
  }

  function getItems(section) {
    const cards = Array.from(section.querySelectorAll("article")).filter((card) =>
      card.querySelector("a[href]")
    );
    const items = cards.map((card) => card.parentElement);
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

  function orderItems(container, items) {
    if (!savedOrder.length || items.length < 2) {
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
    if (!header || !heading) return;

    let toggle = section.querySelector(".pplus-order-toggle");
    if (!toggle) {
      toggle = createButton(
        "Volgorde van gepinde lesmethodes aanpassen",
        "toggle",
        "pplus-order-toggle",
        "Volgorde aanpassen"
      );
      header.append(toggle);
    }

    const isReordering = section.dataset.pplusReordering === "true";
    toggle.setAttribute("aria-pressed", String(isReordering));
    toggle.textContent = isReordering ? "Klaar" : "Volgorde aanpassen";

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

  function saveOrder(items) {
    savedOrder = items.map(getItemKey);
    chrome.storage.local.set({ [STORAGE_KEY]: savedOrder }, () => {
      if (chrome.runtime.lastError) {
        console.error("Pelckmans Portaal++ could not save the method order:", chrome.runtime.lastError.message);
      }
    });
  }

  function refresh() {
    const main = document.querySelector("main");
    if (main) {
      main.dataset.pplusLayout = LAYOUTS.has(savedLayout) ? savedLayout : "big-grid";
    }

    const section = findPinnedSection();
    if (!section) return;

    const { container, items } = getItems(section);
    if (!container || !items.length) return;

    const orderedItems = storageReady ? orderItems(container, items) : items;
    ensureControls(section, orderedItems);
  }

  function scheduleRefresh() {
    window.clearTimeout(refreshTimer);
    refreshTimer = window.setTimeout(refresh, 80);
  }

  document.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest("button[data-pplus-action]");
    if (!button) return;

    const section = button.closest("section");
    if (!section || section.querySelector("h2")?.textContent.trim() !== PINNED_HEADING) return;

    event.preventDefault();
    event.stopPropagation();

    const action = button.dataset.pplusAction;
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
    saveOrder(reordered);
    ensureControls(section, reordered);
  });

  chrome.storage.local.get(STORAGE_KEY, (result) => {
    if (chrome.runtime.lastError) {
      console.error("Pelckmans Portaal++ could not load the method order:", chrome.runtime.lastError.message);
    } else if (Array.isArray(result[STORAGE_KEY])) {
      savedOrder = result[STORAGE_KEY].filter((key) => typeof key === "string");
    }

    storageReady = true;
    scheduleRefresh();
  });

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== "local") return;
    if (changes[STORAGE_KEY]) {
      const nextOrder = changes[STORAGE_KEY].newValue;
      savedOrder = Array.isArray(nextOrder)
        ? nextOrder.filter((key) => typeof key === "string")
        : [];
    }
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
