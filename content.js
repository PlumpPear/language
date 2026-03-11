(() => {
  let tooltip = null;

  function createTooltip() {
    const el = document.createElement("div");
    el.id = "linguasnap-tooltip";
    el.innerHTML = `
      <div class="ls-header">
        <span class="ls-original"></span>
        <button class="ls-close">&times;</button>
      </div>
      <div class="ls-translation"></div>
      <div class="ls-actions">
        <button class="ls-save-btn">+ Save to Vocab</button>
      </div>
      <div class="ls-saved-msg">Saved!</div>
    `;
    document.body.appendChild(el);
    el.querySelector(".ls-close").addEventListener("click", hideTooltip);
    el.querySelector(".ls-save-btn").addEventListener("click", handleSave);
    return el;
  }

  function hideTooltip() {
    if (tooltip) {
      tooltip.classList.remove("ls-visible");
    }
  }

  function showTooltip(x, y, original, translation) {
    if (!tooltip) {
      tooltip = createTooltip();
    }

    tooltip.querySelector(".ls-original").textContent = original;
    tooltip.querySelector(".ls-translation").textContent = translation;
    tooltip.querySelector(".ls-saved-msg").style.display = "none";
    tooltip.querySelector(".ls-save-btn").style.display = "inline-block";
    tooltip.dataset.original = original;
    tooltip.dataset.translation = translation;

    tooltip.classList.add("ls-visible");

    // Position after making visible so we can measure dimensions
    const rect = tooltip.getBoundingClientRect();
    let left = x - rect.width / 2;
    let top = y + 10;

    // Keep within viewport
    left = Math.max(8, Math.min(left, window.innerWidth - rect.width - 8));
    if (top + rect.height > window.innerHeight - 8) {
      top = y - rect.height - 10;
    }

    tooltip.style.left = `${left + window.scrollX}px`;
    tooltip.style.top = `${top + window.scrollY}px`;
  }

  async function handleSave() {
    const original = tooltip.dataset.original;
    const translation = tooltip.dataset.translation;
    const entry = {
      id: Date.now().toString(),
      original,
      translation,
      sourceUrl: window.location.href,
      timestamp: new Date().toISOString(),
    };

    try {
      const { vocabList = [] } = await chrome.storage.local.get("vocabList");
      vocabList.unshift(entry);
      await chrome.storage.local.set({ vocabList });

      tooltip.querySelector(".ls-save-btn").style.display = "none";
      tooltip.querySelector(".ls-saved-msg").style.display = "block";
    } catch (err) {
      console.error("LinguaSnap: failed to save vocab", err);
    }
  }

  document.addEventListener("mouseup", async (e) => {
    // Ignore clicks inside our own tooltip
    if (tooltip && tooltip.contains(e.target)) return;

    const selection = window.getSelection();
    const text = selection.toString().trim();

    if (!text || text.length > 500) {
      hideTooltip();
      return;
    }

    // Get position from selection range
    const range = selection.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.bottom;

    try {
      const { targetLanguage = "en" } = await chrome.storage.local.get("targetLanguage");
      const response = await chrome.runtime.sendMessage({
        type: "translate",
        text,
        targetLanguage,
      });

      if (response && response.translation) {
        showTooltip(x, y, text, response.translation);
      }
    } catch (err) {
      console.error("LinguaSnap: translation error", err);
    }
  });

  // Hide tooltip when clicking outside
  document.addEventListener("mousedown", (e) => {
    if (tooltip && !tooltip.contains(e.target)) {
      hideTooltip();
    }
  });
})();
