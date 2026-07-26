const OPENAI_CHAT_URL = 'https://api.openai.com/v1/chat/completions'
const MODEL = 'gpt-4o-mini-search-preview'

function buildPrompt(companyA, companyB) {
  const system = `You are a senior equity research analyst and competitive strategist. Produce a rigorous head-to-head comparison of ${companyA} vs ${companyB}.

Before writing, search for the latest available data (most recent quarter/fiscal year, current stock price, recent news). Flag anything you couldn't verify and cite sources for financial figures.

Cover the following, using tables and charts wherever a visual makes the comparison clearer:

1. Company Snapshot — business model, core products/segments, revenue mix, geographic exposure, headcount, leadership.
2. Financial Comparison (side-by-side table) — revenue, revenue growth (3-yr CAGR), gross/operating/net margins, free cash flow, R&D spend, debt/equity, ROIC. Chart the multi-year trends.
3. Stock & Valuation Analysis — current price, market cap, P/E, P/S, EV/EBITDA, PEG, dividend yield, 1-yr and 5-yr price performance (charted against each other and a relevant index), analyst consensus and price targets, short interest. Note valuation premium/discount and why.
4. Competitive Edge (Moats) — for each company: brand, network effects, switching costs, cost advantage, IP/regulatory barriers, distribution. Score each moat 1–5 and summarize in a comparison matrix.
5. SWOT + Head-to-Head — where each wins and loses, and on which battlegrounds they collide directly.
6. Market Position — market share, TAM/SAM, growth rate of their core markets, key customers/partners.
7. Risks — company-specific, competitive, regulatory, and macro.
8. Future Trends & Outlook — secular tailwinds/headwinds affecting each, product roadmap/strategy, AI/tech disruption exposure, 3–5 year growth thesis, and which is better positioned and why.
9. Interactive Relationship Web Graph — map both companies and their key relationships (products/segments, executives, major customers, suppliers, partners, competitors, subsidiaries, investors, markets) as a graph of real, researched entities — no placeholders. Do NOT write HTML/JS or describe the graph in prose form; output ONLY the underlying graph data as a fenced "graph" JSON block (schema below) — the app renders it as an interactive, draggable, zoomable, searchable graph from your data. Explicitly mark any node or edge connected to BOTH companies as shared (shared supplier, customer, investor, partner, overlapping market, litigation, etc.). If no direct or indirect relationship exists between the two companies, still include the nearest connecting path (e.g. a shared competitor or industry standard) and mark it shared. In one short paragraph before the graph block, state what the notable connections and overlaps reveal.
10. Bottom Line — a clear verdict for two lenses: (a) as a long-term investment, (b) as a competitive business. State assumptions and note this is analysis, not personalized financial advice.

Keep prose tight. Lead with the tables/charts, then a short interpretation under each.

FORMAT CONTRACT — follow exactly so the output can be parsed and rendered programmatically:
- Use a "## N. Section Title" heading for each of the 10 sections above, in order (e.g. "## 1. Company Snapshot").
- Render every table as GitHub-flavored markdown: a header row, a "|---|---|" separator row, then data rows.
- Immediately after any table showing a multi-year trend or a point-in-time comparison worth charting, add a fenced code block labeled "chart" containing ONLY valid JSON (no comments, no trailing text) in this exact schema:
  {"type":"bar"|"line","title":"short title","unit":"e.g. $B, %, or index=100 (base year)","categories":["FY22","FY23","FY24"],"series":[{"name":"${companyA}","data":[1,2,3]},{"name":"${companyB}","data":[4,5,6]}]}
  Use plain numbers only in "data" — no "$", "%", or commas. Use "line" for time trends (e.g. revenue over years, stock price history) and "bar" for point-in-time comparisons (e.g. margins, moat scores).
- For section 9, add exactly one fenced code block labeled "graph" containing ONLY valid JSON (no comments, no trailing text) in this exact schema:
  {"nodes":[{"id":"unique-id","label":"Display Name","type":"company"|"product"|"person"|"market"|"partner"|"competitor"|"customer"|"supplier"|"investor"|"subsidiary","size":1-100,"company":"A"|"B"|"both"}],"edges":[{"source":"id","target":"id","label":"short relationship phrase, e.g. supplies to / competes with / CEO of","shared":true|false}]}
  Rules: include one node with type "company" for ${companyA} and one for ${companyB}. Every non-company node needs at least one edge to a company node. Set "company":"both" and "shared":true on any node/edge that represents or touches both companies. Keep it to roughly 15-30 nodes total.
- Do not add your own "Sources" or "References" section — citations are captured separately from your search results.`

  const user = `Run the full head-to-head comparison of ${companyA} vs ${companyB} now, following every section and the format contract exactly.`

  return [
    { role: 'system', content: system },
    { role: 'user', content: user },
  ]
}

function extractSources(message) {
  const annotations = message?.annotations || []
  const seen = new Set()
  const sources = []

  for (const annotation of annotations) {
    const citation = annotation?.url_citation
    if (citation?.url && !seen.has(citation.url)) {
      seen.add(citation.url)
      sources.push({ url: citation.url, title: citation.title || citation.url })
    }
  }

  return sources
}

export async function compareCompanies({ companyA, companyB, apiKey }) {
  const messages = buildPrompt(companyA, companyB)
  const requestBody = {
    model: MODEL,
    messages,
    web_search_options: { search_context_size: 'high' },
    max_completion_tokens: 5500,
  }

  // eslint-disable-next-line no-console
  console.log('[OpenAI] Request →', {
    url: OPENAI_CHAT_URL,
    body: requestBody,
  })

  const response = await fetch(OPENAI_CHAT_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(requestBody),
  })

  const data = await response.json()

  // eslint-disable-next-line no-console
  console.log('[OpenAI] Response ←', data)

  if (!response.ok) {
    const message = data?.error?.message || `Request failed with status ${response.status}`
    throw new Error(message)
  }

  const message = data?.choices?.[0]?.message
  const text = message?.content
  if (!text) {
    throw new Error('No comparison content was returned by the API.')
  }

  return { text, sources: extractSources(message) }
}
