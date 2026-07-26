function isTableSeparator(line) {
  return /^\s*\|?(\s*:?-{2,}:?\s*\|)+\s*:?-{2,}:?\s*\|?\s*$/.test(line)
}

function splitRow(line) {
  let row = line.trim()
  if (row.startsWith('|')) row = row.slice(1)
  if (row.endsWith('|')) row = row.slice(0, -1)
  return row.split('|').map((cell) => cell.trim())
}

const HEADING_RE = /^(#{1,4})\s+(.*)$/
const HR_RE = /^(-{3,}|\*{3,}|_{3,})$/
const LIST_ITEM_RE = /^([-*]|\d+\.)\s+/

export function parseMarkdown(raw) {
  const lines = raw.replace(/\r\n/g, '\n').split('\n')
  const blocks = []
  let i = 0

  while (i < lines.length) {
    const trimmed = lines[i].trim()

    if (!trimmed) {
      i++
      continue
    }

    const fenceMatch = trimmed.match(/^```(\w+)?/)
    if (fenceMatch) {
      const lang = (fenceMatch[1] || '').toLowerCase()
      const contentLines = []
      i++
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        contentLines.push(lines[i])
        i++
      }
      i++
      const text = contentLines.join('\n')
      if (lang === 'chart' || lang === 'graph') {
        let spec = null
        try {
          spec = JSON.parse(text)
        } catch {
          spec = null
        }
        blocks.push({ type: lang, spec, raw: text })
      } else {
        blocks.push({ type: 'code', text })
      }
      continue
    }

    const headingMatch = trimmed.match(HEADING_RE)
    if (headingMatch) {
      blocks.push({ type: 'heading', level: headingMatch[1].length, text: headingMatch[2].trim() })
      i++
      continue
    }

    if (HR_RE.test(trimmed)) {
      blocks.push({ type: 'hr' })
      i++
      continue
    }

    if (trimmed.startsWith('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1].trim())) {
      const headers = splitRow(lines[i])
      i += 2
      const rows = []
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(splitRow(lines[i]))
        i++
      }
      blocks.push({ type: 'table', headers, rows })
      continue
    }

    if (LIST_ITEM_RE.test(trimmed)) {
      const ordered = /^\d+\./.test(trimmed)
      const items = []
      while (i < lines.length && LIST_ITEM_RE.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(LIST_ITEM_RE, ''))
        i++
      }
      blocks.push({ type: 'list', ordered, items })
      continue
    }

    const paragraphLines = [trimmed]
    i++
    while (
      i < lines.length &&
      lines[i].trim() &&
      !HEADING_RE.test(lines[i].trim()) &&
      !HR_RE.test(lines[i].trim()) &&
      !lines[i].trim().startsWith('|') &&
      !LIST_ITEM_RE.test(lines[i].trim()) &&
      !lines[i].trim().startsWith('```')
    ) {
      paragraphLines.push(lines[i].trim())
      i++
    }
    blocks.push({ type: 'p', text: paragraphLines.join(' ') })
  }

  return blocks
}
