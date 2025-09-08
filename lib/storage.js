const DEFAULT_SETTINGS = {
  provider: {
    openai: { apiKey: '' },
    gemini: { apiKey: '' }
  },
  ui: {
    language: 'en',
    profession: 'general'
  }
};

async function getSettings() {
  return new Promise((resolve) => {
    chrome.storage.sync.get(['settings'], (data) => {
      const settings = data?.settings || DEFAULT_SETTINGS;
      resolve(settings);
    });
  });
}

async function saveSettings(settings) {
  const next = await getSettings();
  const merged = deepMerge(next, settings || {});
  return new Promise((resolve) => {
    chrome.storage.sync.set({ settings: merged }, () => resolve(merged));
  });
}

function deepMerge(target, source) {
  if (!source) return target;
  const output = { ...target };
  Object.keys(source).forEach((key) => {
    if (
      Object.prototype.toString.call(source[key]) === '[object Object]' &&
      Object.prototype.toString.call(output[key]) === '[object Object]'
    ) {
      output[key] = deepMerge(output[key], source[key]);
    } else {
      output[key] = source[key];
    }
  });
  return output;
}

self.getSettings = getSettings;
self.saveSettings = saveSettings;

// Recent searches
async function getRecentSearches(limit = 10) {
  return new Promise((resolve) => {
    chrome.storage.sync.get(['recentSearches'], (data) => {
      const list = Array.isArray(data?.recentSearches) ? data.recentSearches : [];
      resolve(list.slice(0, limit));
    });
  });
}

async function addRecentSearch(entry) {
  const current = await getRecentSearches(50);
  const next = [
    { ...entry, ts: Date.now() },
    ...current.filter((e) => JSON.stringify({ q: e.q, f: e.f, s: e.s }) !== JSON.stringify({ q: entry.q, f: entry.f, s: entry.s }))
  ].slice(0, 10);
  return new Promise((resolve) => {
    chrome.storage.sync.set({ recentSearches: next }, () => resolve(next));
  });
}

self.getRecentSearches = getRecentSearches;
self.addRecentSearch = addRecentSearch;


