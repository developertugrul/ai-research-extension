// Unified search across providers with filtering and sorting

function normalizeFilters(filters) {
  const f = filters || {};
  return {
    authors: f.authors || '',
    venue: f.venue || '',
    yearFrom: f.yearFrom ? Number(f.yearFrom) : undefined,
    yearTo: f.yearTo ? Number(f.yearTo) : undefined,
    type: f.type || '',
    language: f.language || '',
    searchScope: f.searchScope || 'any', // any | title | abstract | fulltext
    citationsMin: f.citationsMin ? Number(f.citationsMin) : undefined,
    citationsMax: f.citationsMax ? Number(f.citationsMax) : undefined,
    institution: f.institution || '',
    access: f.access || 'any', // any | open | paywalled
    profession: f.profession || 'general',
    medical: f.medical || {}, // patientGroup, studyType, treatmentName
    cs: f.cs || {} // dataset, algorithm, language
  };
}

function applyPostFilters(items, filters) {
  const f = normalizeFilters(filters);
  return items.filter((it) => {
    if (f.yearFrom && it.year && it.year < f.yearFrom) return false;
    if (f.yearTo && it.year && it.year > f.yearTo) return false;
    if (f.citationsMin && (it.citationCount || 0) < f.citationsMin) return false;
    if (f.citationsMax && (it.citationCount || 0) > f.citationsMax) return false;
    if (f.access === 'open' && it.isOpenAccess === false) return false;
    if (f.access === 'paywalled' && it.isOpenAccess === true) return false;
    if (f.venue && it.venue && !String(it.venue).toLowerCase().includes(String(f.venue).toLowerCase())) return false;
    if (f.authors && it.authors && !String(it.authors).toLowerCase().includes(String(f.authors).toLowerCase())) return false;
    if (f.institution && it.authors && !String(it.authors).toLowerCase().includes(String(f.institution).toLowerCase())) return false;
    // Profession specific simple matches
    if (f.profession === 'medical') {
      const { patientGroup, studyType, treatmentName } = f.medical;
      const hay = [it.title, it.abstract, it.venue].join(' ').toLowerCase();
      if (patientGroup && !hay.includes(String(patientGroup).toLowerCase())) return false;
      if (studyType && !hay.includes(String(studyType).toLowerCase())) return false;
      if (treatmentName && !hay.includes(String(treatmentName).toLowerCase())) return false;
    }
    if (f.profession === 'cs') {
      const { dataset, algorithm, language } = f.cs;
      const hay = [it.title, it.abstract, it.venue].join(' ').toLowerCase();
      if (dataset && !hay.includes(String(dataset).toLowerCase())) return false;
      if (algorithm && !hay.includes(String(algorithm).toLowerCase())) return false;
      if (language && !hay.includes(String(language).toLowerCase())) return false;
    }
    return true;
  });
}

function sortResults(items, sort) {
  const mode = sort || 'relevance';
  const arr = [...items];
  if (mode === 'date_desc') {
    arr.sort((a, b) => (b.year || 0) - (a.year || 0));
  } else if (mode === 'citations_desc') {
    arr.sort((a, b) => (b.citationCount || 0) - (a.citationCount || 0));
  } else {
    // naive relevance: prioritize open access and recent year
    arr.sort((a, b) => {
      const scoreA = (a.isOpenAccess ? 1 : 0) * 2 + (a.citationCount || 0) * 0.001 + (a.year || 0) * 0.0001;
      const scoreB = (b.isOpenAccess ? 1 : 0) * 2 + (b.citationCount || 0) * 0.001 + (b.year || 0) * 0.0001;
      return scoreB - scoreA;
    });
  }
  return arr;
}

async function runUnifiedSearch({ query, filters, sort, settings }) {
  const normalized = normalizeFilters(filters);
  // Boolean operators are passed through to providers as-is where possible
  const payload = { query, filters: normalized, sort, settings };
  const fetchers = self.providerFetchers || {};
  const tasks = [
    fetchers.fetchSemanticScholar?.(payload).catch(() => []),
    fetchers.fetchCrossref?.(payload).catch(() => []),
    fetchers.fetchArxiv?.(payload).catch(() => [])
  ];
  const results = (await Promise.all(tasks)).flat();
  const filtered = applyPostFilters(results, normalized);
  const sorted = sortResults(filtered, sort);
  return sorted;
}

self.runUnifiedSearch = runUnifiedSearch;


