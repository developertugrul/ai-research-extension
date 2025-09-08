// Background service worker (MV3)
importScripts('../lib/storage.js');
importScripts('../lib/providers.js');
importScripts('../lib/search.js');
importScripts('../lib/ai.js');

const MESSAGE_TYPES = {
  RUN_SEARCH: 'RUN_SEARCH',
  RUN_SEARCH_WITH_AI: 'RUN_SEARCH_WITH_AI',
  GET_SETTINGS: 'GET_SETTINGS',
  SAVE_SETTINGS: 'SAVE_SETTINGS',
  GET_RECENTS: 'GET_RECENTS'
};

self.addEventListener('install', () => {
  // noop
});

self.addEventListener('activate', () => {
  // noop
});

self.addEventListener('message', () => {
  // noop: using chrome.runtime.onMessage
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  (async () => {
    try {
      if (message?.type === MESSAGE_TYPES.GET_SETTINGS) {
        const settings = await getSettings();
        sendResponse({ ok: true, settings });
        return;
      }
      if (message?.type === MESSAGE_TYPES.SAVE_SETTINGS) {
        await saveSettings(message.payload || {});
        const settings = await getSettings();
        sendResponse({ ok: true, settings });
        return;
      }
      if (message?.type === MESSAGE_TYPES.RUN_SEARCH) {
        const { query, filters, sort } = message.payload || {};
        const settings = await getSettings();
        const results = await runUnifiedSearch({ query, filters, sort, settings });
        try { await addRecentSearch({ q: query, f: filters, s: sort }); } catch (e) {}
        sendResponse({ ok: true, results });
        return;
      }
      if (message?.type === MESSAGE_TYPES.RUN_SEARCH_WITH_AI) {
        const { query, filters, sort, aiProviders } = message.payload || {};
        const settings = await getSettings();
        const results = await runUnifiedSearch({ query, filters, sort, settings });
        try { await addRecentSearch({ q: query, f: filters, s: sort }); } catch (e) {}
        const summaries = {};
        const prompt = `Summarize the following academic search context for the user. Query: ${query}\nReturn a 3-5 bullet list of key insights.`;
        const tasks = [];
        if (aiProviders?.includes('openai')) {
          tasks.push(self.aiHelpers.summarizeWithOpenAI(settings?.provider?.openai?.apiKey, prompt).then(t => summaries.openai = t).catch(() => summaries.openai = null));
        }
        if (aiProviders?.includes('gemini')) {
          tasks.push(self.aiHelpers.summarizeWithGemini(settings?.provider?.gemini?.apiKey, prompt).then(t => summaries.gemini = t).catch(() => summaries.gemini = null));
        }
        if (tasks.length) await Promise.all(tasks);
        sendResponse({ ok: true, results, summaries });
        return;
      }
      if (message?.type === MESSAGE_TYPES.GET_RECENTS) {
        const recents = await getRecentSearches(10);
        sendResponse({ ok: true, recents });
        return;
      }
      sendResponse({ ok: false, error: 'UNKNOWN_MESSAGE' });
    } catch (error) {
      sendResponse({ ok: false, error: error?.message || String(error) });
    }
  })();
  // Keep the message channel open for async response
  return true;
});


