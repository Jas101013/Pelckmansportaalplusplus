(() => {
  const STORAGE_KEY = "pelckmans-portaal-plus-plus:pinned-method-order";
  const LAYOUT_STORAGE_KEY = "pelckmans-portaal-plus-plus:home-layout";
  const status = document.getElementById("saved-status");
  const resetButton = document.getElementById("reset-order");
  const layoutButtons = Array.from(document.querySelectorAll(".layout-option"));
  const validLayouts = new Set(["big-grid", "small-grid", "list"]);

  function selectLayout(layout) {
    const selected = validLayouts.has(layout) ? layout : "big-grid";
    layoutButtons.forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.layout === selected));
    });
  }

  function showSavedOrder() {
    chrome.storage.local.get(STORAGE_KEY, (result) => {
      if (chrome.runtime.lastError) {
        status.textContent = "Opgeslagen volgorde kon niet worden geladen.";
        resetButton.disabled = true;
        console.error("Pelckmans Portaal++ could not load the saved order:", chrome.runtime.lastError.message);
        return;
      }

      const order = result[STORAGE_KEY];
      const count = Array.isArray(order) ? order.length : 0;
      status.textContent = count
        ? `${count} lesmethodes opgeslagen op dit apparaat.`
        : "Nog geen aangepaste volgorde opgeslagen.";
      resetButton.disabled = count === 0;
    });
  }

  resetButton.addEventListener("click", () => {
    resetButton.disabled = true;
    chrome.storage.local.remove(STORAGE_KEY, () => {
      if (chrome.runtime.lastError) {
        status.textContent = "De opgeslagen volgorde kon niet worden gewist.";
        console.error("Pelckmans Portaal++ could not reset the saved order:", chrome.runtime.lastError.message);
        showSavedOrder();
        return;
      }

      status.textContent = "Volgorde gewist. Vernieuw Pelckmans Portaal voor de standaardvolgorde.";
    });
  });

  layoutButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const layout = button.dataset.layout;
      if (!validLayouts.has(layout)) return;

      selectLayout(layout);
      chrome.storage.local.set({ [LAYOUT_STORAGE_KEY]: layout }, () => {
        if (chrome.runtime.lastError) {
          status.textContent = "De startschermindeling kon niet worden opgeslagen.";
          console.error("Pelckmans Portaal++ kon de startschermindeling niet opslaan:", chrome.runtime.lastError.message);
        }
      });
    });
  });

  chrome.storage.local.get(LAYOUT_STORAGE_KEY, (result) => {
    if (chrome.runtime.lastError) {
      console.error("Pelckmans Portaal++ kon de startschermindeling niet laden:", chrome.runtime.lastError.message);
      selectLayout("big-grid");
      return;
    }
    selectLayout(result[LAYOUT_STORAGE_KEY]);
  });

  showSavedOrder();
})();
