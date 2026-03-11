// Uses the free MyMemory translation API (no key required, 5000 chars/day).
// For heavier usage, swap in Google Translate, DeepL, or LibreTranslate.

const TRANSLATE_URL = "https://api.mymemory.translated.net/get";

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === "translate") {
    translate(message.text, message.targetLanguage)
      .then((translation) => sendResponse({ translation }))
      .catch((err) => {
        console.error("LinguaSnap translate error:", err);
        sendResponse({ translation: null, error: err.message });
      });
    // Return true to indicate we will respond asynchronously
    return true;
  }
});

async function translate(text, targetLang) {
  // Auto-detect source language by omitting the source param (MyMemory auto-detects)
  const params = new URLSearchParams({
    q: text,
    langpair: `autodetect|${targetLang}`,
  });

  const res = await fetch(`${TRANSLATE_URL}?${params}`);
  if (!res.ok) {
    throw new Error(`Translation API returned ${res.status}`);
  }

  const data = await res.json();
  if (data.responseStatus !== 200) {
    throw new Error(data.responseDetails || "Translation failed");
  }

  return data.responseData.translatedText;
}
