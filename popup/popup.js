const els = (id) => document.getElementById(id);

function collectFilters() {
  const profession = els('profession').value || 'general';
  const filters = {
    authors: els('authors').value.trim(),
    venue: els('venue').value.trim(),
    yearFrom: els('yearFrom').value,
    yearTo: els('yearTo').value,
    type: els('type').value,
    language: els('language').value,
    searchScope: els('searchScope').value,
    citationsMin: els('citationsMin').value,
    citationsMax: els('citationsMax').value,
    institution: els('institution').value.trim(),
    access: els('access').value,
    profession
  };
  if (profession === 'medical') {
    filters.medical = {
      patientGroup: els('patientGroup').value.trim(),
      studyType: els('studyType').value.trim(),
      treatmentName: els('treatmentName').value.trim()
    };
  } else if (profession === 'cs') {
    filters.cs = {
      dataset: els('dataset').value.trim(),
      algorithm: els('algorithm').value.trim(),
      language: els('progLang').value.trim()
    };
  }
  return filters;
}

function setProfessionUI() {
  const p = els('profession').value;
  els('medicalFilters').classList.toggle('hidden', p !== 'medical');
  els('csFilters').classList.toggle('hidden', p !== 'cs');
}

function renderResults(list) {
  const root = els('results');
  root.innerHTML = '';
  if (!list || list.length === 0) {
    root.innerHTML = '<div class="meta">No results</div>';
    return;
  }
  list.forEach((r) => {
    const node = document.createElement('div');
    node.className = 'result card';
    const description = r.abstract ? renderTruncatedDescription(r.abstract) : '';
    const affiliations = Array.isArray(r.affiliations) && r.affiliations.length
      ? `<div class="kv">${r.affiliations.map(a => `<div>${escapeHtml(a)}</div>`).join('')}</div>`
      : '';
    const detailsMetaParts = [];
    if (r.authors) detailsMetaParts.push(`<div>Authors: ${escapeHtml(r.authors)}</div>`);
    if (r.venue) detailsMetaParts.push(`<div>Venue: ${escapeHtml(r.venue)}</div>`);
    if (r.year) detailsMetaParts.push(`<div>Year: ${r.year}</div>`);
    if (r.provider) detailsMetaParts.push(`<div>Provider: ${escapeHtml(r.provider)}</div>`);
    if (r.url) detailsMetaParts.push(`<div><a href="${r.url}" target="_blank" rel="noopener noreferrer">Open link</a></div>`);
    const detailsMeta = detailsMetaParts.length ? `<div class="kv">${detailsMetaParts.join('')}</div>` : '';
    node.innerHTML = `
      <div class="card-body">
        <div class="title card-title"><a href="${r.url}" target="_blank" rel="noopener noreferrer">${escapeHtml(r.title || '')}</a></div>
        <div class="meta">${escapeHtml(r.authors || '')}${r.venue ? ' • ' + escapeHtml(r.venue) : ''}${r.year ? ' • ' + r.year : ''}</div>
        <div class="meta">Citations: ${r.citationCount || 0} • Provider: ${escapeHtml(r.provider || '')}</div>
        <div class="badges">
          <span class="badge ${r.isOpenAccess ? 'open' : 'pay'}">${r.isOpenAccess ? 'Open Access' : 'Paywalled'}</span>
        </div>
        ${description}
        ${(affiliations || detailsMeta) ? `
          <details class="details"><summary>Details</summary>
            ${detailsMeta}
            ${affiliations}
          </details>` : ''}
      </div>
    `;
    root.appendChild(node);
    // bind expand/collapse on description
    const descEl = node.querySelector('.desc');
    if (descEl) {
      descEl.addEventListener('click', () => {
        const expanded = descEl.getAttribute('data-expanded') === 'true';
        if (expanded) {
          descEl.setAttribute('data-expanded', 'false');
          descEl.innerHTML = `${escapeHtml(descEl.getAttribute('data-trunc'))}<span class="more">Read more</span>`;
        } else {
          descEl.setAttribute('data-expanded', 'true');
          descEl.innerHTML = `${escapeHtml(descEl.getAttribute('data-full'))}<span class="more">Show less</span>`;
        }
      });
    }
  });
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function wireClearButtons() {
  [['yearFrom','yearFromClear'],['yearTo','yearToClear'],['citationsMin','citationsMinClear'],['citationsMax','citationsMaxClear']]
    .forEach(([inputId, btnId]) => {
      const i = els(inputId); const b = els(btnId);
      b.addEventListener('click', () => { i.value = ''; });
    });
}

document.addEventListener('DOMContentLoaded', () => {
  setProfessionUI();
  wireClearButtons();
  els('profession').addEventListener('change', setProfessionUI);
  els('settingsLink').addEventListener('click', (e) => {
    e.preventDefault();
    chrome.runtime.openOptionsPage();
  });
  preloadSettingsAndRecents();
  els('searchBtn').addEventListener('click', async () => {
    const query = els('q').value.trim();
    const filters = collectFilters();
    const sort = els('sort').value;
    els('results').innerHTML = '<div class="meta">Searching…</div>';
    els('summaries').innerHTML = '';
    const aiProviders = [
      els('aiOpenAI').checked ? 'openai' : null,
      els('aiGemini').checked ? 'gemini' : null
    ].filter(Boolean);
    const msgType = aiProviders.length ? 'RUN_SEARCH_WITH_AI' : 'RUN_SEARCH';
    const res = await chrome.runtime.sendMessage({ type: msgType, payload: { query, filters, sort, aiProviders } });
    if (!res?.ok) {
      els('results').innerHTML = `<div class="meta">Error: ${escapeHtml(res?.error || 'unknown')}</div>`;
      return;
    }
    if (res.summaries) renderSummaries(res.summaries);
    renderResults(res.results || []);
  });
});

function renderSummaries(summaries) {
  const root = els('summaries');
  root.innerHTML = '';
  const providers = Object.entries(summaries).filter(([, t]) => t);
  if (!providers.length) return;
  providers.forEach(([name, text]) => {
    const node = document.createElement('div');
    node.className = 'result card';
    node.innerHTML = `
      <div class="card-body">
        <div class="title card-title">${name === 'openai' ? 'OpenAI' : 'Gemini'} Summary</div>
        <div class="meta">AI generated</div>
        <div class="mt-1 summary-text">${formatSummaryToHtml(text)}</div>
      </div>
    `;
    root.appendChild(node);
  });
}

function formatSummaryToHtml(text) {
  const lines = String(text || '').split(/\n+/).filter(Boolean);
  if (lines.length <= 1) return `<p>${escapeHtml(text || '')}</p>`;
  const items = lines.map(l => `<li>${escapeHtml(l.replace(/^[-*]\s*/, ''))}</li>`).join('');
  return `<ul>${items}</ul>`;
}

function renderTruncatedDescription(text) {
  const full = String(text || '');
  const truncated = full.length > 180 ? full.slice(0, 180) + '…' : full;
  const needsToggle = full.length > 180;
  const more = needsToggle ? '<span class="more">Read more</span>' : '';
  return `<div class="desc" data-full='${escapeAttr(full)}' data-trunc='${escapeAttr(truncated)}' data-expanded="false">${escapeHtml(truncated)}${more}</div>`;
}

function escapeAttr(s) { return String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

async function preloadSettingsAndRecents() {
  try {
    const settingsRes = await chrome.runtime.sendMessage({ type: 'GET_SETTINGS' });
    const settings = settingsRes?.settings || {};
    // auto-enable AI toggles based on presence of keys
    const hasOpenAI = !!settings?.provider?.openai?.apiKey;
    const hasGemini = !!settings?.provider?.gemini?.apiKey;
    els('aiOpenAI').checked = hasOpenAI;
    els('aiGemini').checked = hasGemini;
  } catch {}
  try {
    const recentsRes = await chrome.runtime.sendMessage({ type: 'GET_RECENTS' });
    if (recentsRes?.ok && Array.isArray(recentsRes.recents)) renderRecents(recentsRes.recents);
  } catch {}
}

function renderRecents(recents) {
  const root = els('recents');
  root.innerHTML = '';
  if (!recents.length) return;
  const card = document.createElement('div');
  card.className = 'result card';
  const items = recents.map(r => `
    <li><button class="btn btn-sm btn-outline-secondary me-2" data-q='${escapeHtml(JSON.stringify(r))}'>Run</button>
    <span>${escapeHtml(r.q || '')}</span></li>`).join('');
  card.innerHTML = `<div class="card-body"><div class="title card-title">Recent Searches</div><ul>${items}</ul></div>`;
  root.appendChild(card);
  card.querySelectorAll('button[data-q]').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const obj = JSON.parse(e.currentTarget.getAttribute('data-q'));
      els('q').value = obj.q || '';
      // We could restore filters if desired; for now just run
      els('searchBtn').click();
    });
  });
}


