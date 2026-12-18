import english from "./locales/en.js";
import german from "./locales/de.js";

const translations = { en: english, de: german };
const defaultLanguage = "en";
const storageKey = "atlas.language";
let currentLanguage = defaultLanguage;

function supportedLanguage(language) {
  if (typeof language !== "string") return null;
  const code = language.toLowerCase().split(/[-_]/)[0];
  return Object.hasOwn(translations, code) ? code : null;
}

function initialLanguage() {
  try {
    const saved = supportedLanguage(localStorage.getItem(storageKey));
    if (saved) return saved;
  } catch {
    // Language switching still works when browser storage is unavailable.
  }

  const preferences = navigator.languages?.length
    ? navigator.languages
    : [navigator.language];
  return preferences.map(supportedLanguage).find(Boolean) ?? defaultLanguage;
}

export function translate(key, language = currentLanguage) {
  const code = supportedLanguage(language) ?? defaultLanguage;
  return translations[code][key] ?? translations[defaultLanguage][key] ?? key;
}

function applyLanguage(language) {
  currentLanguage = supportedLanguage(language) ?? defaultLanguage;
  document.documentElement.lang = currentLanguage;

  document.querySelectorAll("[data-i18n]").forEach((element) => {
    element.textContent = translate(element.dataset.i18n);
  });

  for (const [selector, dataKey, attribute] of [
    ["[data-i18n-placeholder]", "i18nPlaceholder", "placeholder"],
    ["[data-i18n-aria-label]", "i18nAriaLabel", "aria-label"],
  ]) {
    document.querySelectorAll(selector).forEach((element) => {
      element.setAttribute(attribute, translate(element.dataset[dataKey]));
    });
  }

  const selector = document.getElementById("language-select");
  if (selector) selector.value = currentLanguage;
}

export function setLanguage(language) {
  applyLanguage(language);
  try {
    localStorage.setItem(storageKey, currentLanguage);
  } catch {
    // Keep the selected language for this visit even if it cannot be saved.
  }
}

applyLanguage(initialLanguage());
document.getElementById("language-select")?.addEventListener("change", (event) => {
  setLanguage(event.target.value);
});
