# Company Comparison — AI Equity Research

A single-page React app that produces an analyst-grade, head-to-head comparison of two companies using OpenAI's `gpt-4o-mini-search-preview` model. You supply two company names and your own OpenAI API key; the app calls OpenAI directly from your browser, renders the result as tables, charts, and an interactive relationship graph, and never sends your key or the report anywhere else.

There is no backend. This is a static Vite + React app — the only network call it makes is the one you trigger, straight from your browser to `api.openai.com`.

## Features

### 1. Three-field input form
- **Company Name 1** / **Company Name 2** — plain text fields.
- **OpenAI API key** — masked (`type="password"`) by default, with an explicit **Show/Hide** toggle. `autoComplete="off"` and `spellCheck={false}` are set so the browser doesn't offer to save or spell-check the key.
- The **Compare** button is disabled until all three fields have content, and again while a request is in flight (with a spinner and "Researching & analyzing…" label).

### 2. Analyst-grade comparison report
On submit, the app sends a structured prompt to OpenAI instructing it to act as a senior equity research analyst and produce a 10-section report:

1. Company Snapshot
2. Financial Comparison (side-by-side table + trend chart)
3. Stock & Valuation Analysis
4. Competitive Edge / Moats (scored 1–5)
5. SWOT + Head-to-Head
6. Market Position
7. Risks
8. Future Trends & Outlook
9. Interactive Relationship Web Graph
10. Bottom Line (investment view + competitive view, explicitly framed as analysis, not financial advice)

The model used, `gpt-4o-mini-search-preview`, has **live web search built in** — it looks up current data before answering rather than relying solely on training data. Every response is requested with a strict "format contract" (numbered `##` headings, GitHub-flavored markdown tables, and fenced ` ```chart ` / ` ```graph ` JSON blocks) so the app can parse it reliably instead of guessing at free-form text.

### 3. Custom markdown rendering (`src/lib/parseMarkdown.js` + `src/components/Markdown.jsx`)
A small hand-written parser (no markdown library) turns the model's response into typed blocks — headings, paragraphs, ordered/unordered lists, tables, horizontal rules, and fenced code blocks — which `Markdown.jsx` renders as real DOM elements. `**bold**` and `` `code` `` inline spans are supported. Because this goes through JSX rather than `dangerouslySetInnerHTML`, every character the model produces is treated as text, not markup (see [Security](#security) below).

### 4. Charts (`ChartBlock.jsx`)
Whenever the report includes a multi-year trend or point-in-time comparison, the model emits a ` ```chart ` block containing JSON (`{type: "bar"|"line", title, unit, categories, series}`). `ChartBlock` renders it as a hand-rolled inline SVG bar or line chart — no charting library — themed with the app's CSS variables so it matches light/dark mode automatically. If the JSON fails to parse, the block is silently skipped (logged to console) rather than breaking the page.

### 5. Interactive relationship graph (`GraphBlock.jsx`)
Section 9 is a force-directed graph built with `d3-force`, `d3-drag`, and `d3-zoom`, populated from a ` ```graph ` JSON block (`{nodes: [...], edges: [...]}`) that the model fills in with real researched entities — executives, products, suppliers, investors, competitors, markets — connected to each company.

- **Draggable nodes** — pin and reposition any node.
- **Zoom & pan** — mouse wheel / trackpad, scoped to the canvas.
- **Hover tooltips** — node type, company association, and connection count; edge hover shows the relationship label.
- **Click-to-highlight** — clicking a node dims everything except it and its direct connections; click again to clear.
- **Legend / type filter** — toggle node types (company, product, person, market, partner, competitor, customer, supplier, investor, subsidiary) on and off.
- **Search box** — jump to and highlight a node by name.
- **Shared-node/edge highlighting** — anything connected to *both* companies (shared suppliers, investors, competitors, overlapping markets, etc.) is drawn with a distinct amber ring/edge so overlap is visible at a glance. If no real relationship exists, the model is instructed to still surface the nearest connecting path (e.g. a shared competitor).

Note on design: the graph data comes from the model, but the **rendering code does not** — the model only ever returns JSON, which is parsed with `JSON.parse` in a `try/catch` and fed into a component that builds SVG elements from typed fields. The model is never asked to (and structurally cannot) output raw HTML/JS/`<script>` that runs in the page.

### 6. Sources / citations (`SourceList.jsx`)
`gpt-4o-mini-search-preview` returns `url_citation` annotations when it uses web search. The app deduplicates and lists them as real links (`target="_blank" rel="noopener noreferrer"`). If no citations come back, it shows an explicit disclaimer instead of silently presenting unverified figures as fact.

### 7. Light/dark theme toggle
A fixed top-right button (`ThemeToggle.jsx`) switches between light and dark themes:
- On first load, an inline script in `index.html` reads `localStorage.theme` (or falls back to the OS's `prefers-color-scheme`) and sets `data-theme` on `<html>` **before** React mounts, so there's no flash of the wrong theme.
- Toggling writes `data-theme` on `<html>` and persists the choice to `localStorage`.
- `index.css` defines the palette three ways — a `:root` default, a `@media (prefers-color-scheme: dark)` fallback for when JavaScript is disabled, and explicit `:root[data-theme="dark"]` / `:root[data-theme="light"]` overrides (higher CSS specificity, so a manual choice always wins over the OS setting).

### 8. Debug logging
Every OpenAI call logs to the browser console:
- `[OpenAI] Request →` — the exact request body sent (model, messages, search options, token limit).
- `[OpenAI] Response ←` — the raw JSON response, including citations.
- `[Chart] …` / `[Graph] …` warnings if a fenced JSON block fails to parse.
- `[App] Comparison failed:` on any error, alongside a user-facing error banner.

## Architecture

```
src/
  App.jsx                        — top-level state (loading/error/result), layout
  api/
    openai.js                    — builds the prompt, calls the OpenAI API, extracts citations
  lib/
    parseMarkdown.js             — markdown-ish text → typed block array (pure function)
  components/
    CompanyComparisonForm.jsx    — the 3-field input form
    ComparisonResult.jsx         — report header (company pills) + Markdown + SourceList
    Markdown.jsx                 — renders parsed blocks (headings, tables, lists, etc.)
    ChartBlock.jsx               — renders a ```chart JSON block as an SVG bar/line chart
    GraphBlock.jsx                — renders a ```graph JSON block as an interactive D3 force graph
    SourceList.jsx               — renders citations or a "no live sources" disclaimer
    ThemeToggle.jsx               — light/dark theme switch
```

Data flow: form submit → `compareCompanies()` in `api/openai.js` → OpenAI Chat Completions API (with `web_search_options`) → raw markdown string + citation annotations → `parseMarkdown()` → `Markdown` renders blocks, delegating `chart`/`graph` blocks to their own components.

## Security

This app's threat model is simple: **the user's OpenAI API key is the only sensitive value in play**, and it's supplied by the user themselves for their own use, in their own browser. The layers below are what protect it and the rest of the app:

1. **No backend, no server-side storage.** The app is a static bundle (HTML/CSS/JS). There is no server, API route, or database that could be compromised to leak keys — the key never leaves the user's browser except in the one HTTPS request to `api.openai.com`.
2. **Key is never persisted.** It lives only in a React `useState` value in memory for the lifetime of the page. It is never written to `localStorage`, `sessionStorage`, cookies, or any analytics/logging call. Reloading the page clears it.
3. **Masked input by default.** The API key field is `type="password"` with an opt-in Show/Hide toggle, `autoComplete="off"`, and `spellCheck={false}` — reducing the chance of the key being shoulder-surfed, autofilled, or leaked into a spellcheck provider.
4. **LLM output is treated as untrusted data, not code.** The model's response is parsed into a typed block structure and rendered exclusively through JSX text nodes — the codebase contains no `dangerouslySetInnerHTML`, no `eval`, and no `innerHTML` assignment anywhere. Even if a model response contained `<script>` tags or event-handler attributes, React would render them as inert visible text, not execute them. This is the main XSS defense, since the "content" on this page is entirely LLM-generated.
5. **Structured blocks (`chart`/`graph`) are JSON-parsed defensively.** `JSON.parse` is wrapped in `try/catch`; malformed or unexpected JSON just causes that block to be skipped (with a `console.warn`) instead of crashing the app or being blindly trusted. Numeric fields (chart values, node sizes) are coerced with `Number(...)` before being used in SVG geometry, so a string couldn't be injected as an SVG attribute value.
6. **The model cannot inject executable output.** Section 9's graph is explicitly requested and parsed as *data only* (`nodes`/`edges` JSON) — the model is never asked to return HTML or JavaScript, and even if it did, that text would just be treated as an unparsed block and skipped, not executed.
7. **Outbound citation links are hardened.** Source links render with `rel="noopener noreferrer"` — `noopener` stops the linked page from getting a `window.opener` handle back to this app (tab-nabbing protection), `noreferrer` avoids leaking this page's URL via the `Referer` header.
8. **No flash-of-unstyled-theme script beyond what's needed.** The only inline script in `index.html` reads `localStorage.theme` / `matchMedia` and sets one DOM attribute — no remote code, no third-party script.
9. **Minimal dependency surface.** Runtime dependencies are limited to `react`, `react-dom`, and `d3` — three packages, chosen deliberately over pulling in a markdown-rendering library (which would need its own HTML-sanitization story) or a charting library. Fewer dependencies means a smaller supply-chain attack surface.
10. **No analytics or third-party trackers.** Nothing about the companies you compare, your report, or your key is sent anywhere except the single OpenAI API call you trigger.

### What this app does *not* protect against (by design, and disclosed to the user)

- **The key is still visible in-session.** Anyone with access to the browser's DevTools (Network tab, memory inspector) while the app is running could read the key from the outgoing request — this is inherent to any "bring your own API key, call the provider directly from the frontend" architecture. The form's hint text and page footer say this explicitly so users can make an informed choice; this app is not a substitute for a server-side proxy if you need to hide the key from the end user themselves.
- **No Content-Security-Policy header/meta tag is currently set.** Hardening the deployed page with a CSP (e.g. restricting `script-src`) would be a reasonable next step if this were deployed publicly, on top of the XSS mitigations already in place from never rendering LLM output as HTML.
- **No rate limiting or spend caps.** OpenAI usage and billing are entirely the user's own account's responsibility — the app does not throttle requests or estimate cost before calling the API.
- **No key validation.** An invalid or revoked key simply surfaces OpenAI's own error message in the error banner.

## Running locally

```bash
npm install
npm run dev
```

```bash
npm run build    # production build to dist/
npm run lint      # oxlint
npm run preview   # preview the production build
```

## Tech stack

- [React 19](https://react.dev/) + [Vite](https://vite.dev/) — UI and build tooling
- [d3](https://d3js.org/) (`d3-force`, `d3-drag`, `d3-zoom`) — the interactive relationship graph
- Plain CSS with custom properties for theming — no CSS framework
- [OpenAI Chat Completions API](https://platform.openai.com/docs/api-reference/chat) with `gpt-4o-mini-search-preview` — the only external service this app talks to
