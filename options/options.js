document.addEventListener('DOMContentLoaded', async () => {
  const res = await chrome.runtime.sendMessage({ type: 'GET_SETTINGS' });
  const settings = res?.settings || {};
  document.getElementById('openaiKey').value = settings?.provider?.openai?.apiKey || '';
  document.getElementById('geminiKey').value = settings?.provider?.gemini?.apiKey || '';
  document.getElementById('profession').value = settings?.ui?.profession || 'general';
  document.getElementById('language').value = settings?.ui?.language || 'en';

  document.getElementById('saveBtn').addEventListener('click', async () => {
    const payload = {
      provider: {
        openai: { apiKey: document.getElementById('openaiKey').value.trim() },
        gemini: { apiKey: document.getElementById('geminiKey').value.trim() }
      },
      ui: {
        profession: document.getElementById('profession').value,
        language: document.getElementById('language').value
      }
    };
    const saveRes = await chrome.runtime.sendMessage({ type: 'SAVE_SETTINGS', payload });
    const status = document.getElementById('status');
    status.textContent = saveRes?.ok ? 'Saved.' : `Error: ${saveRes?.error || 'unknown'}`;
    setTimeout(() => status.textContent = '', 1500);
  });
});


