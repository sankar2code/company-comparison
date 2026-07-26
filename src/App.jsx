import { useState } from 'react'
import CompanyComparisonForm from './components/CompanyComparisonForm.jsx'
import ComparisonResult from './components/ComparisonResult.jsx'
import ThemeToggle from './components/ThemeToggle.jsx'
import { compareCompanies } from './api/openai.js'

function App() {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(null)
  const [result, setResult] = useState(null)

  async function handleSubmit({ companyA, companyB, apiKey }) {
    setIsLoading(true)
    setError(null)
    setResult(null)

    try {
      const { text, sources } = await compareCompanies({ companyA, companyB, apiKey })
      setResult({ companyA, companyB, text, sources })
    } catch (err) {
      console.error('[App] Comparison failed:', err)
      setError(err.message || 'Something went wrong while comparing companies.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="page">
      <ThemeToggle />

      <header className="hero">
        <span className="eyebrow">AI Equity Research</span>
        <h1>Compare any two companies</h1>
        <p className="subtitle">
          Enter two company names and your OpenAI API key for a deep-dive, analyst-grade comparison —
          financials, valuation, moats, SWOT, risks, and outlook — with live web search and citations,
          powered by GPT-4o-mini.
        </p>
      </header>

      <main className="card">
        <CompanyComparisonForm onSubmit={handleSubmit} isLoading={isLoading} />

        {error && (
          <div className="error-banner" role="alert">
            {error}
          </div>
        )}
      </main>

      {result && (
        <div className="result-wrapper">
          <ComparisonResult
            companyA={result.companyA}
            companyB={result.companyB}
            text={result.text}
            sources={result.sources}
          />
        </div>
      )}

      <footer className="page-footer">
        <p>Your API key is sent directly to OpenAI from your browser and is never stored.</p>
      </footer>
    </div>
  )
}

export default App
