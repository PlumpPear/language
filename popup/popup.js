const langSelect = document.getElementById("target-lang");
const vocabListEl = document.getElementById("vocab-list");
const vocabCount = document.getElementById("vocab-count");
const exportBtn = document.getElementById("export-btn");
const clearBtn = document.getElementById("clear-btn");

// Load saved settings and vocab on open
document.addEventListener("DOMContentLoaded", async () => {
  const { targetLanguage = "en" } = await chrome.storage.local.get("targetLanguage");
  langSelect.value = targetLanguage;
  await renderVocabList();
});

// Save language preference
langSelect.addEventListener("change", async () => {
  await chrome.storage.local.set({ targetLanguage: langSelect.value });
});

// Export vocab as CSV
exportBtn.addEventListener("click", async () => {
  const { vocabList = [] } = await chrome.storage.local.get("vocabList");
  if (vocabList.length === 0) return;

  const header = "Original,Translation,Source URL,Date\n";
  const rows = vocabList.map((item) => {
    const original = `"${item.original.replace(/"/g, '""')}"`;
    const translation = `"${item.translation.replace(/"/g, '""')}"`;
    const url = `"${item.sourceUrl}"`;
    const date = `"${new Date(item.timestamp).toLocaleDateString()}"`;
    return `${original},${translation},${url},${date}`;
  });

  const csv = header + rows.join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = `linguasnap-vocab-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
});

// Clear all vocab
clearBtn.addEventListener("click", async () => {
  if (confirm("Delete all saved words? This cannot be undone.")) {
    await chrome.storage.local.set({ vocabList: [] });
    await renderVocabList();
  }
});

async function renderVocabList() {
  const { vocabList = [] } = await chrome.storage.local.get("vocabList");
  vocabCount.textContent = vocabList.length;

  if (vocabList.length === 0) {
    vocabListEl.innerHTML =
      '<p class="empty-state">No words saved yet. Highlight text on any page to get started!</p>';
    return;
  }

  vocabListEl.innerHTML = vocabList
    .map(
      (item) => `
    <div class="vocab-item" data-id="${item.id}">
      <div class="vocab-text">
        <strong class="vocab-original">${escapeHtml(item.original)}</strong>
        <span class="vocab-arrow">&rarr;</span>
        <span class="vocab-translation">${escapeHtml(item.translation)}</span>
      </div>
      <div class="vocab-meta">
        <span class="vocab-date">${new Date(item.timestamp).toLocaleDateString()}</span>
        <button class="vocab-delete" data-id="${item.id}" title="Delete">&times;</button>
      </div>
    </div>
  `
    )
    .join("");

  // Attach delete handlers
  vocabListEl.querySelectorAll(".vocab-delete").forEach((btn) => {
    btn.addEventListener("click", async (e) => {
      const id = e.target.dataset.id;
      const { vocabList = [] } = await chrome.storage.local.get("vocabList");
      const updated = vocabList.filter((item) => item.id !== id);
      await chrome.storage.local.set({ vocabList: updated });
      await renderVocabList();
    });
  });
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}
