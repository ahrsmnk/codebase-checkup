const escape = (text) => String(text ?? '').replace(/[&<>"']/g, (sign) => `&#${sign.charCodeAt(0)};`)

export function teamPage(mails) {
  const rows = mails.map(({ sender, subject, state, topic, summary }) => `<tr><td>${escape(sender)}</td><td>${escape(subject)}</td><td>${escape(state)}</td><td>${escape(topic)}</td><td>${summary ?? ''}</td></tr>`)
  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Mails</title></head>
<body>
<h1>Mails</h1>
<table>
<thead><tr><th>From</th><th>Subject</th><th>State</th><th>Topic</th><th>Summary</th></tr></thead>
<tbody>${rows.join('\n')}</tbody>
</table>
</body>
</html>`
}
