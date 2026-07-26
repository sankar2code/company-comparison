function SourceList({ sources }) {
  if (!sources || sources.length === 0) {
    return (
      <p className="sources-note">
        No live web sources were returned for this run — treat figures as the model's training knowledge and verify
        independently before relying on them.
      </p>
    )
  }

  return (
    <div className="sources">
      <h4>Sources</h4>
      <ol>
        {sources.map((source, i) => (
          <li key={i}>
            <a href={source.url} target="_blank" rel="noopener noreferrer">
              {source.title}
            </a>
          </li>
        ))}
      </ol>
    </div>
  )
}

export default SourceList
