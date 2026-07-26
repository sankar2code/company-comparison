import Markdown from './Markdown.jsx'
import SourceList from './SourceList.jsx'
import './ComparisonResult.css'

function ComparisonResult({ companyA, companyB, text, sources }) {
  return (
    <section className="comparison-result">
      <div className="result-header">
        <span className="result-pill">{companyA}</span>
        <span className="result-vs">vs</span>
        <span className="result-pill">{companyB}</span>
      </div>

      <div className="result-body">
        <Markdown text={text} />
        <SourceList sources={sources} />
      </div>
    </section>
  )
}

export default ComparisonResult
