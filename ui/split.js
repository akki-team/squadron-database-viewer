function meaningful(s, dialect) {
  return s.replace(/\/\*[\s\S]*?(\*\/|$)/g, '').replace(dialect === 'mysql' ? /(--|#)[^\n]*/g : /--[^\n]*/g, '').trim() !== ''
}

// Bodies whose inner `;` do not end them: they run to a line holding only `/` (Oracle) or `GO` (SQL Server).
const BLOCKS = {
  oracle: { start: /^(create\s+(or\s+replace\s+)?((non)?editionable\s+)?(function|procedure|package|trigger|type)|declare|begin)\b/i, line: /^[ \t]*\/[ \t]*(?=\n|$)/ },
  sqlserver: { start: /^(create|alter|create\s+or\s+alter)\s+(procedure|proc|function|trigger)\b/i, line: /^[ \t]*go[ \t]*(?=\n|$)/i },
}

export function split(text, dialect = 'postgresql') {
  const out = []
  const n = text.length
  const block = BLOCKS[dialect]
  let start = 0
  let fresh = true
  const push = (end) => {
    const raw = text.slice(start, end)
    if (meaningful(raw, dialect)) out.push({ from: start, to: end, text: raw.trim() })
    start = end + 1
    fresh = true
  }
  const lineEnd = (from) => {
    for (let j = from; j < n; j = text.indexOf('\n', j) + 1 || n) if (block.line.test(text.slice(j, j + 20))) return j
    return n
  }
  let i = 0
  while (i < n) {
    const c = text[i]
    const d = text[i + 1]
    if (block && (i === 0 || text[i - 1] === '\n') && block.line.test(text.slice(i, i + 20))) {
      push(i)
      i = text.indexOf('\n', i) < 0 ? n : text.indexOf('\n', i)
      start = i
      continue
    }
    if (block && fresh && !/\s/.test(c) && !(c === '-' && d === '-') && !(c === '/' && d === '*') && block.start.test(text.slice(i, i + 80))) {
      const end = lineEnd(text.indexOf('\n', i) + 1 || n)
      push(end)
      i = end
      start = end
      continue
    }
    if (!/\s/.test(c) && !(c === '-' && d === '-') && !(c === '/' && d === '*')) fresh = false
    if ((c === '-' && d === '-') || (c === '#' && dialect === 'mysql')) {
      const end = text.indexOf('\n', i)
      i = end < 0 ? n : end
    } else if (c === '/' && d === '*') {
      const end = text.indexOf('*/', i + 2)
      i = end < 0 ? n : end + 2
    } else if (c === "'" || c === '"' || (c === '`' && dialect === 'mysql')) {
      i++
      while (i < n) {
        // MySQL reads a backslash as an escape inside strings.
        if (text[i] === '\\' && dialect === 'mysql' && c !== '`') i += 2
        else if (text[i] === c && text[i + 1] === c) i += 2
        else if (text[i] === c) break
        else i++
      }
      i++
    } else if (c === '$' && dialect === 'postgresql' && /^\$([A-Za-z_][A-Za-z0-9_]*)?\$/.test(text.slice(i, i + 64))) {
      const tag = text.slice(i, i + 64).match(/^\$([A-Za-z_][A-Za-z0-9_]*)?\$/)[0]
      const end = text.indexOf(tag, i + tag.length)
      i = end < 0 ? n : end + tag.length
    } else if (c === ';') {
      push(i)
      i++
    } else {
      i++
    }
  }
  push(n)
  return out
}

// `:name` outside strings and comments, not a `::type` cast, an `:=` or a slice like `a[1:n]`.
export function params(text, dialect = 'postgresql') {
  const out = []
  const n = text.length
  let i = 0
  while (i < n) {
    const c = text[i]
    const d = text[i + 1]
    if ((c === '-' && d === '-') || (c === '#' && dialect === 'mysql')) {
      const end = text.indexOf('\n', i)
      i = end < 0 ? n : end
    } else if (c === '/' && d === '*') {
      const end = text.indexOf('*/', i + 2)
      i = end < 0 ? n : end + 2
    } else if (c === "'" || c === '"' || (c === '`' && dialect === 'mysql')) {
      i++
      while (i < n) {
        if (text[i] === '\\' && dialect === 'mysql' && c !== '`') i += 2
        else if (text[i] === c && text[i + 1] === c) i += 2
        else if (text[i] === c) break
        else i++
      }
      i++
    } else if (c === '$' && dialect === 'postgresql' && /^\$([A-Za-z_][A-Za-z0-9_]*)?\$/.test(text.slice(i, i + 64))) {
      const tag = text.slice(i, i + 64).match(/^\$([A-Za-z_][A-Za-z0-9_]*)?\$/)[0]
      const end = text.indexOf(tag, i + tag.length)
      i = end < 0 ? n : end + tag.length
    } else if (c === ':' && d !== ':' && d !== '=' && text[i - 1] !== ':' && !/[\w\]]/.test(text[i - 1] || '')) {
      const m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(text.slice(i + 1))
      if (m) out.push({ name: m[0], from: i, to: i + 1 + m[0].length })
      i += 1 + (m ? m[0].length : 0)
    } else {
      i++
    }
  }
  return out
}

// The text with each `:name` replaced, and how to bring a position in it back to the original text.
export function bind(text, dialect, values) {
  let out = ''
  let last = 0
  const shifts = []
  for (const p of params(text, dialect)) {
    const v = String(values[p.name] ?? 'NULL')
    out += text.slice(last, p.from) + v
    shifts.push({ at: out.length, delta: p.to - p.from - v.length })
    last = p.to
  }
  out += text.slice(last)
  return { text: out, back: (pos) => pos + shifts.filter((s) => s.at <= pos).reduce((a, s) => a + s.delta, 0) }
}

export function statementAt(statements, pos) {
  return statements.find((s) => pos <= s.to + 1) || statements[statements.length - 1] || null
}
