import { useState } from 'react'
import './CompanyComparisonForm.css'

function CompanyComparisonForm({ onSubmit, isLoading }) {
  const [companyA, setCompanyA] = useState('')
  const [companyB, setCompanyB] = useState('')
  const [apiKey, setApiKey] = useState('')
  const [showKey, setShowKey] = useState(false)

  const canSubmit =
    companyA.trim().length > 0 && companyB.trim().length > 0 && apiKey.trim().length > 0 && !isLoading

  function handleSubmit(event) {
    event.preventDefault()
    if (!canSubmit) return
    onSubmit({
      companyA: companyA.trim(),
      companyB: companyB.trim(),
      apiKey: apiKey.trim(),
    })
  }

  return (
    <form className="comparison-form" onSubmit={handleSubmit}>
      <div className="field-row">
        <div className="field">
          <label htmlFor="companyA">Company Name 1</label>
          <input
            id="companyA"
            type="text"
            placeholder="e.g. Apple"
            value={companyA}
            onChange={(e) => setCompanyA(e.target.value)}
            autoComplete="off"
          />
        </div>

        <div className="field-vs">vs</div>

        <div className="field">
          <label htmlFor="companyB">Company Name 2</label>
          <input
            id="companyB"
            type="text"
            placeholder="e.g. Microsoft"
            value={companyB}
            onChange={(e) => setCompanyB(e.target.value)}
            autoComplete="off"
          />
        </div>
      </div>

      <div className="field">
        <label htmlFor="apiKey">Your OpenAI API Key</label>
        <div className="key-input">
          <input
            id="apiKey"
            type={showKey ? 'text' : 'password'}
            placeholder="sk-..."
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            autoComplete="off"
            spellCheck={false}
          />
          <button
            type="button"
            className="key-toggle"
            onClick={() => setShowKey((v) => !v)}
            aria-label={showKey ? 'Hide API key' : 'Show API key'}
          >
            {showKey ? 'Hide' : 'Show'}
          </button>
        </div>
        <p className="field-hint">
          Your key is used only to call OpenAI directly from your browser and is never stored or sent anywhere else.
          This runs a deep research report with live web search, so it can take up to a minute.
        </p>
      </div>

      <button type="submit" className="submit-button" disabled={!canSubmit}>
        {isLoading ? (
          <>
            <span className="spinner" aria-hidden="true" />
            Researching & analyzing…
          </>
        ) : (
          'Compare'
        )}
      </button>
    </form>
  )
}

export default CompanyComparisonForm
