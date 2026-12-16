(() => {
  const STORAGE_KEY = "pelckmans-portaal-plus-plus:pinned-method-order";
  const ACTIVE_STORAGE_KEY = "pelckmans-portaal-plus-plus:active-method-order";
  const status = document.getElementById("saved-status");
  const resetButton = document.getElementById("reset-order");

  function showSavedOrder() {
    chrome.storage.local.get([STORAGE_KEY, ACTIVE_STORAGE_KEY], (result) => {
      if (chrome.runtime.lastError) {
        status.textContent = "Opgeslagen volgorde kon niet worden geladen.";
        resetButton.disabled = true;
        console.error("Pelckmans Portaal++ kon de opgeslagen volgorde niet laden:", chrome.runtime.lastError.message);
        return;
      }

      const count = [STORAGE_KEY, ACTIVE_STORAGE_KEY].reduce((total, key) => {
        return total + (Array.isArray(result[key]) ? result[key].length : 0);
      }, 0);
      status.textContent = count
        ? `${count} lesmethodes opgeslagen op dit apparaat.`
        : "Nog geen aangepaste volgorde opgeslagen.";
      resetButton.disabled = count === 0;
    });
  }

  resetButton.addEventListener("click", () => {
    resetButton.disabled = true;
    chrome.storage.local.remove([STORAGE_KEY, ACTIVE_STORAGE_KEY], () => {
      if (chrome.runtime.lastError) {
        status.textContent = "De opgeslagen volgorde kon niet worden gewist.";
        console.error("Pelckmans Portaal++ kon de opgeslagen volgorde niet wissen:", chrome.runtime.lastError.message);
        showSavedOrder();
        return;
      }

      status.textContent = "Volgorde gewist. Vernieuw Pelckmans Portaal voor de standaardvolgorde.";
    });
  });

  showSavedOrder();
})();
