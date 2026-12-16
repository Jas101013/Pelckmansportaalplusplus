(() => {
  const STORAGE_KEY = "pelckmans-portaal-plus-plus:pinned-method-order";
  const status = document.getElementById("saved-status");
  const resetButton = document.getElementById("reset-order");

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

  showSavedOrder();
})();
