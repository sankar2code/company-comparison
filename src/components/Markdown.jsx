import { parseMarkdown } from '../lib/parseMarkdown.js'
import ChartBlock from './ChartBlock.jsx'
import GraphBlock from './GraphBlock.jsx'
import './Markdown.css'

function renderInline(text, keyPrefix) {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g)
  return tokens.map((token, idx) => {
    const key = `${keyPrefix}-${idx}`
    if (token.startsWith('**') && token.endsWith('**')) {
      return <strong key={key}>{token.slice(2, -2)}</strong>
    }
    if (token.startsWith('`') && token.endsWith('`')) {
      return <code key={key}>{token.slice(1, -1)}</code>
    }
    return <span key={key}>{token}</span>
  })
}

function Markdown({ text }) {
  const blocks = parseMarkdown(text)

  return (
    <div className="markdown">
      {blocks.map((block, i) => {
        switch (block.type) {
          case 'heading': {
            const Tag = `h${Math.min(block.level + 1, 6)}`
            return (
              <Tag key={i} className="md-heading">
                {renderInline(block.text, `h${i}`)}
              </Tag>
            )
          }
          case 'p':
            return <p key={i}>{renderInline(block.text, `p${i}`)}</p>
          case 'list':
            return block.ordered ? (
              <ol key={i}>
                {block.items.map((item, j) => (
                  <li key={j}>{renderInline(item, `l${i}-${j}`)}</li>
                ))}
              </ol>
            ) : (
              <ul key={i}>
                {block.items.map((item, j) => (
                  <li key={j}>{renderInline(item, `l${i}-${j}`)}</li>
                ))}
              </ul>
            )
          case 'table':
            return (
              <div className="md-table-wrap" key={i}>
                <table>
                  <thead>
                    <tr>
                      {block.headers.map((cell, j) => (
                        <th key={j}>{renderInline(cell, `th${i}-${j}`)}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {block.rows.map((row, r) => (
                      <tr key={r}>
                        {row.map((cell, c) => (
                          <td key={c}>{renderInline(cell, `td${i}-${r}-${c}`)}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          case 'chart':
            return <ChartBlock key={i} spec={block.spec} raw={block.raw} />
          case 'graph':
            return <GraphBlock key={i} spec={block.spec} raw={block.raw} />
          case 'code':
            return (
              <pre className="md-code" key={i}>
                <code>{block.text}</code>
              </pre>
            )
          case 'hr':
            return <hr key={i} />
          default:
            return null
        }
      })}
    </div>
  )
}

export default Markdown
