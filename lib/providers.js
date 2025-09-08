// Provider clients for Semantic Scholar, Crossref, arXiv

async function fetchSemanticScholar(params) {
  const url = new URL('https://api.semanticscholar.org/graph/v1/paper/search');
  const query = buildSemanticScholarQuery(params);
  url.searchParams.set('query', query);
  url.searchParams.set('limit', '20');
  url.searchParams.set('fields', [
    'title','authors','year','venue','abstract','isOpenAccess','url','citationCount'
  ].join(','));
  const res = await fetch(url.toString());
  if (!res.ok) throw new Error('Semantic Scholar request failed');
  const json = await res.json();
  return (json?.data || []).map(mapSemanticScholarItem);
}

function buildSemanticScholarQuery({ query, filters }) {
  const terms = [];
  if (query) terms.push(query);
  if (filters?.authors) terms.push(`author:${filters.authors}`);
  if (filters?.venue) terms.push(`venue:${filters.venue}`);
  if (filters?.yearFrom || filters?.yearTo) {
    const from = filters.yearFrom || 0;
    const to = filters.yearTo || new Date().getFullYear();
    terms.push(`year:${from}-${to}`);
  }
  if (filters?.language) terms.push(`lang:${filters.language}`);
  if (filters?.searchScope === 'title') terms.push('in:title');
  if (filters?.searchScope === 'abstract') terms.push('in:abstract');
  return terms.join(' ');
}

function mapSemanticScholarItem(item) {
  return {
    id: item?.paperId || item?.url,
    title: item?.title,
    authors: (item?.authors || []).map(a => a.name).join(', '),
    year: item?.year,
    venue: item?.venue,
    abstract: item?.abstract,
    url: item?.url,
    isOpenAccess: !!item?.isOpenAccess,
    citationCount: item?.citationCount || 0,
    provider: 'Semantic Scholar'
  };
}

async function fetchCrossref(params) {
  const url = new URL('https://api.crossref.org/works');
  const f = params?.filters || {};
  if (params?.query) url.searchParams.set('query', params.query);
  const filters = [];
  if (f.yearFrom) filters.push(`from-pub-date:${f.yearFrom}`);
  if (f.yearTo) filters.push(`until-pub-date:${f.yearTo}`);
  if (f.type) filters.push(`type:${f.type}`);
  if (f.language) filters.push(`language:${f.language}`);
  if (f.venue) filters.push(`container-title:${encodeURIComponent(f.venue)}`);
  if (f.authors) filters.push(`author:${encodeURIComponent(f.authors)}`);
  if (filters.length) url.searchParams.set('filter', filters.join(','));
  url.searchParams.set('rows', '20');
  const res = await fetch(url.toString());
  if (!res.ok) throw new Error('Crossref request failed');
  const json = await res.json();
  return (json?.message?.items || []).map(mapCrossrefItem);
}

function mapCrossrefItem(item) {
  const title = Array.isArray(item?.title) ? item.title[0] : item?.title;
  const authorsArr = (item?.author || []);
  const authorNames = authorsArr.map(a => [a.given, a.family].filter(Boolean).join(' ')).join(', ');
  const year = item?.issued?.['date-parts']?.[0]?.[0];
  const url = item?.URL || (item?.link?.[0]?.URL);
  const affiliations = Array.from(new Set(
    authorsArr.flatMap(a => (a?.affiliation || []).map(x => x?.name).filter(Boolean))
  ));
  return {
    id: item?.DOI || url,
    title,
    authors: authorNames,
    year,
    venue: item?.containerTitle || item?.['container-title']?.[0],
    abstract: item?.abstract,
    url,
    isOpenAccess: (item?.license && item.license.length > 0) || false,
    citationCount: item?.['is-referenced-by-count'] || 0,
    provider: 'Crossref',
    affiliations
  };
}

async function fetchArxiv(params) {
  const url = new URL('https://export.arxiv.org/api/query');
  const searchQuery = buildArxivQuery(params);
  url.searchParams.set('search_query', searchQuery);
  url.searchParams.set('start', '0');
  url.searchParams.set('max_results', '20');
  const res = await fetch(url.toString());
  if (!res.ok) throw new Error('arXiv request failed');
  const text = await res.text();
  return parseArxivAtom(text);
}

function buildArxivQuery({ query, filters }) {
  const terms = [];
  if (query) terms.push(`all:${query}`);
  if (filters?.searchScope === 'title') terms.push(`ti:${query}`);
  if (filters?.searchScope === 'abstract') terms.push(`abs:${query}`);
  return terms.join('+AND+');
}

function parseArxivAtom(xmlString) {
  const parser = new DOMParser();
  const xml = parser.parseFromString(xmlString, 'text/xml');
  const entries = Array.from(xml.getElementsByTagName('entry'));
  return entries.map((entry) => {
    const id = entry.getElementsByTagName('id')[0]?.textContent;
    const title = entry.getElementsByTagName('title')[0]?.textContent?.trim();
    const authors = Array.from(entry.getElementsByTagName('author')).map(a => a.getElementsByTagName('name')[0]?.textContent).join(', ');
    const summary = entry.getElementsByTagName('summary')[0]?.textContent?.trim();
    const link = Array.from(entry.getElementsByTagName('link')).find(l => l.getAttribute('type') === 'text/html')?.getAttribute('href') || id;
    const published = entry.getElementsByTagName('published')[0]?.textContent?.slice(0,4);
    return {
      id,
      title,
      authors,
      year: published,
      venue: 'arXiv',
      abstract: summary,
      url: link,
      isOpenAccess: true,
      citationCount: 0,
      provider: 'arXiv'
    };
  });
}

self.providerFetchers = { fetchSemanticScholar, fetchCrossref, fetchArxiv };


