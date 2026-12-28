// Only the Markdown that an audit report uses. All text is escaped, because it can come from the audited project.

const STYLE = `
  @page { size: A4; margin: 18mm 16mm }
  body { font: 10.5pt/1.5 -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; color: #1f2328; overflow-wrap: anywhere }
  h1 { font-size: 20pt; margin: 0 0 8pt }
  h2 { font-size: 15pt; margin: 22pt 0 8pt; padding-bottom: 3pt; border-bottom: 1px solid #d1d9e0 }
  h3 { font-size: 12.5pt; margin: 16pt 0 6pt }
  h4 { font-size: 11pt; margin: 14pt 0 4pt }
  h1, h2, h3, h4 { break-after: avoid; line-height: 1.25 }
  p, ul, ol, table, pre { margin: 0 0 8pt }
  ul, ol { padding-left: 18pt }
  table { border-collapse: collapse; width: 100%; font-size: 9.5pt }
  th, td { border: 1px solid #d1d9e0; padding: 4pt 6pt; vertical-align: top; text-align: left; overflow-wrap: normal }
  th { background: #f6f8fa }
  tr { break-inside: avoid }
  code { font: 0.9em ui-monospace, Menlo, Consolas, monospace; background: #f0f1f3; padding: 0 2pt; border-radius: 2pt; overflow-wrap: anywhere }
  td.critical, td.high, td.medium, td.low { font-weight: 600; white-space: nowrap }
  td.critical { background: #f8d0d3 }
  td.high { background: #fbdcc4 }
  td.medium { background: #fbeeb8 }
  td.low { background: #dbeafe }
  html { -webkit-print-color-adjust: exact }
  pre { background: #f6f8fa; padding: 6pt; white-space: pre-wrap }
  a { color: #0550ae; text-decoration: none }
  a[href^="#"] { white-space: nowrap }`
const LIST_LINE = /^(\s*)([-*]|\d+\.)\s+(.*)$/

function escape(text) {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function anchorOf(heading) {
  return heading.trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-')
}

function inline(text) {
  return text
    .split(/(`[^`]+`)/)
    .map((piece, index) => {
      if (index % 2 === 1) return `<code>${escape(piece.slice(1, -1))}</code>`
      return escape(piece)
        .replace(/\[([^\]]+)\]\(((?:https?:|#)[^)\s]+)\)/g, '<a href="$2">$1</a>')
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    })
    .join('')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
}

function cellsOf(row) {
  return row.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((cell) => inline(cell.trim().replace(/\\\|/g, '|')))
}

function cell(content, tag) {
  const severity = tag === 'td' && content.match(/^(Critical|High|Medium|Low)(?= risk|$)/)?.[1]
  return `<${tag}${severity ? ` class="${severity.toLowerCase()}"` : ''}>${content}</${tag}>`
}

function table(rows) {
  const [head, , ...body] = rows
  const line = (row, tag) => `<tr>${cellsOf(row).map((content) => cell(content, tag)).join('')}</tr>`
  return `<table><thead>${line(head, 'th')}</thead><tbody>${body.map((row) => line(row, 'td')).join('')}</tbody></table>`
}

function list(lines) {
  const items = []
  for (const line of lines) {
    const item = line.match(LIST_LINE)
    if (item && (items.length === 0 || item[1].length <= items[0].indent)) items.push({ indent: item[1].length, marker: item[2], text: item[3], inner: [] })
    else items.at(-1).inner.push(line)
  }
  const tag = /\d/.test(items[0].marker) ? 'ol' : 'ul'
  const body = items.map(({ text, inner }) => {
    const nested = inner.findIndex((line) => LIST_LINE.test(line))
    const more = (nested === -1 ? inner : inner.slice(0, nested)).map((line) => line.trim())
    return `<li>${inline([text, ...more].join(' ').trim())}${nested === -1 ? '' : list(inner.slice(nested))}</li>`
  })
  return `<${tag}>${body.join('')}</${tag}>`
}

function takeWhile(lines, start, test) {
  let end = start
  while (end < lines.length && test(lines[end])) end += 1
  return lines.slice(start, end)
}

export function toHtml(markdown) {
  const lines = markdown.split('\n')
  const blocks = []
  let index = 0
  while (index < lines.length) {
    const line = lines[index]
    const heading = line.match(/^(#{1,6}) (.+)$/)
    if (!line.trim()) index += 1
    else if (line.startsWith('```')) {
      const code = takeWhile(lines, index + 1, (next) => !next.startsWith('```'))
      blocks.push(`<pre>${escape(code.join('\n'))}</pre>`)
      index += code.length + 2
    } else if (heading) {
      const level = heading[1].length
      blocks.push(`<h${level} id="${escape(anchorOf(heading[2]))}">${inline(heading[2])}</h${level}>`)
      index += 1
    } else if (line.startsWith('|')) {
      const rows = takeWhile(lines, index, (next) => next.startsWith('|'))
      blocks.push(table(rows))
      index += rows.length
    } else if (LIST_LINE.test(line)) {
      const items = takeWhile(lines, index, (next) => LIST_LINE.test(next) || /^\s+\S/.test(next))
      blocks.push(list(items))
      index += items.length
    } else {
      const text = takeWhile(lines, index, (next) => next.trim() && !/^(#{1,6} |\||```)/.test(next) && !LIST_LINE.test(next))
      blocks.push(`<p>${inline(text.join(' '))}</p>`)
      index += text.length
    }
  }
  const title = markdown.match(/^# (.+)$/m)?.[1] ?? 'Audit'
  return `<!doctype html><html lang="en"><meta charset="utf-8"><title>${escape(title)}</title><style>${STYLE}</style><body>${blocks.join('\n')}</body></html>`
}
