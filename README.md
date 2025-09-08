# Academic Paper Search Assistant (Chrome Extension)

A modern, responsive Chrome extension to search academic literature across Semantic Scholar, Crossref, and arXiv with optional AI-assisted summaries (OpenAI and Gemini). It provides a SERP-style results page with advanced filters, profession-specific options, and recent searches.

## Highlights
- Multi-provider academic search: Semantic Scholar, Crossref, arXiv
- AI summaries: Select OpenAI and/or Gemini to generate concise highlights
- Full filter suite: keywords, authors, venue, year range, type, language, scope, citations range, institution, access (open/paywalled)
- Profession-specific filters: Medicine (patient group, study type, treatment) and CS/Engineering (dataset, algorithm/model, programming language)
- Boolean operators: AND, OR, NOT, and exact match with quotes
- Sorting: Relevance, newest first, most cited
- SERP-like results: Title, description (abstract/AI snippet), authors, venue, year, access badges, and expandable details (affiliations)
- Responsive UI: Bootstrap cards, lists, and input groups; dark, off‑white palette
- Persistence: Settings and recent searches stored in chrome.storage.sync

## Requirements
- Chrome 109+ (Manifest V3 support)
- Optional: OpenAI API key and/or Google Gemini API key

## Quick Start
1. Clone or copy this folder to your machine.
2. In Chrome, go to chrome://extensions and enable Developer Mode.
3. Click Load unpacked and select the folder:
   - `C:\xampp\htdocs\extensions\ai-document-resarch`
4. Click Details → Extension options (or open the popup and click Settings) and enter your API keys if you want AI summaries:
   - OpenAI (Chat Completions): `sk-...`
   - Gemini (Generative Language API): API key from Google Cloud
5. Open the extension popup. Enter a query, set filters, optionally enable AI providers, and click Search.

## Folder Structure
```
ai-document-resarch/
  manifest.json
  README.md
  background/
    background.js
  lib/
    storage.js       # settings + recent searches
    providers.js     # Semantic Scholar, Crossref, arXiv clients
    search.js        # unified search, filtering, sorting
    ai.js            # OpenAI + Gemini summaries
  popup/
    popup.html
    popup.css
    popup.js
  options/
    options.html
    options.css
    options.js
```

## Features in Detail
### Search Providers
- Semantic Scholar: Graph API search with fields title, authors, year, venue, abstract, open access, url, citation count
- Crossref: `/works` endpoint with filters for date range, type, language, container title (venue), author; extracts affiliations when available
- arXiv: Atom API parsed to standardized results (always open access)

### Filters
- Keywords / Topic: Supports boolean logic (AND, OR, NOT) and exact phrases with quotes
- Authors: Comma-separated (e.g., "Doe, Smith")
- Venue: Journal/conference name (e.g., Nature, NeurIPS)
- Year Range: From/To
- Type: Article, Review, Conference Paper, Book Chapter, Thesis (mapped where possible)
- Language: Two-letter codes where provider supports it
- Search Scope: Anywhere, Title only, Abstract only, Full text (best-effort; provider capabilities vary)
- Citations: Min/Max
- Institution: Best-effort string match in result metadata
- Access: Open Access or Paywalled

### Profession-Specific Filters
- Medicine & Health: Patient Group, Study Type, Treatment Name
- Computer Science & Engineering: Dataset, Algorithm/Model, Programming Language

### Sorting
- Relevance (heuristic mix of OA, citations, year)
- Newest first (publication year desc)
- Most cited

### Results Rendering (SERP)
- Title: Clickable link to the paper page
- Description: Abstract if available; AI-generated snippet shown in AI Picks section
- Metadata: Authors, venue, year, citations, provider
- Badges: Open Access or Paywalled
- Expandable details: Affiliations (from Crossref when available)

### AI Summaries
- Toggle OpenAI and/or Gemini in the popup; if keys are present, they’re auto-enabled
- The background generates short bullet-point highlights based on your query context
- Summaries are displayed as "AI Picks" cards above the results

## Privacy and Data
- API keys are stored locally in `chrome.storage.sync` under `settings.provider`
- Search terms and filters are stored only as recent searches in `chrome.storage.sync` (max 10)
- Requests are made directly from the extension to provider APIs

## Configuration
Open Options (Settings) and set:
- OpenAI API key (for Chat Completions)
- Gemini API key (for Generative Language API)
- Default language and profession (applied to the popup by default)

## Troubleshooting
- Extension doesn’t load: Check `manifest.json` exists and Developer Mode is enabled
- No results: Try a simpler query or remove restrictive filters
- AI summaries empty: Verify API keys in Options; ensure provider toggles are enabled in the popup
- CORS/Network errors: Ensure network access to provider APIs; check firewalls/proxies
- arXiv parsing errors: Retry; the feed may rate-limit heavy usage

## Known Limitations
- Full-text search depends on provider capabilities; the app exposes a "Full text" scope option but coverage varies
- Crossref affiliations are available when supplied by the source; not all records include them
- Citation counts can differ across providers

## Extending the Project
- Add more providers by implementing a new fetch function in `lib/providers.js` that returns normalized items:
  ```js
  {
    id, title, authors, year, venue, abstract, url,
    isOpenAccess, citationCount, provider, affiliations?
  }
  ```
- Register it in the background by combining results in `lib/search.js` → `runUnifiedSearch`
- Add new filters: extend `normalizeFilters`, provider query builders, and popup inputs

## Permissions Justification
- `storage`: Persist user settings and recent searches
- Host permissions:
  - `https://api.semanticscholar.org/*` (Semantic Scholar)
  - `https://api.crossref.org/*` (Crossref)
  - `https://export.arxiv.org/*`, `https://arxiv.org/*` (arXiv)
  - `https://api.openai.com/*` (OpenAI summaries)
  - `https://generativelanguage.googleapis.com/*` (Gemini summaries)

## Development Notes
- No build step required; MV3 service worker is `background/background.js`
- UI uses Bootstrap via CDN plus `popup.css` for theme polish
- Dark theme with off‑white foreground for readability

## FAQ
- Can I use both AI providers at once? Yes; turn both on to get two summaries.
- Can I export results? Not yet. You can request CSV/BibTeX export as an enhancement.
- Are non-English languages supported? Searches can be filtered by language where provider supports it; UI is in English.

## License
This project is provided as-is for educational and research purposes. Add your preferred license here.
