/**
 * A tiny, dependency-free JSX/JS syntax highlighter for the "Source code" tab.
 * It tokenises with one regular expression and returns an array of lines,
 * each line being an array of { type, value } tokens.
 */

const TOKEN_TYPES = ['comment', 'string', 'tag', 'keyword', 'literal', 'hook', 'number', 'component', 'func', 'operator']

const TOKEN_RE = new RegExp(
  [
    String.raw`(\/\*[\s\S]*?\*\/|\/\/[^\n]*)`, // comment
    String.raw`(\`(?:\\[\s\S]|[^\\\`])*\`|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*")`, // string
    String.raw`(<\/?[A-Za-z][\w.]*|\/>)`, // JSX tag
    String.raw`\b(import|from|export|default|const|let|var|function|return|if|else|for|while|do|switch|case|break|continue|new|class|extends|super|try|catch|finally|throw|async|await|of|in|typeof|instanceof|void|delete|yield|static|as)\b`, // keyword
    String.raw`\b(true|false|null|undefined|this|NaN|Infinity)\b`, // literal
    String.raw`\b(use[A-Z]\w*|use(?=\())`, // hooks get their own colour
    String.raw`\b(\d[\d_]*(?:\.\d+)?)\b`, // number
    String.raw`\b([A-Z][A-Za-z0-9_]*)\b`, // Component / class
    String.raw`\b([a-z_$][\w$]*)(?=\s*\()`, // function call
    String.raw`(=>|===|!==|\?\?|\?\.|&&|\|\|)`, // operator
  ].join('|'),
  'g',
)

export function highlight(source) {
  const code = source.replace(/\r\n?/g, '\n')
  const tokens = []
  let last = 0

  for (const match of code.matchAll(TOKEN_RE)) {
    if (match.index > last) tokens.push({ type: 'plain', value: code.slice(last, match.index) })
    const groupIndex = match.slice(1).findIndex((group) => group !== undefined)
    tokens.push({ type: TOKEN_TYPES[groupIndex] ?? 'plain', value: match[0] })
    last = match.index + match[0].length
  }
  if (last < code.length) tokens.push({ type: 'plain', value: code.slice(last) })

  // Split multi-line tokens (block comments, template strings) into lines.
  const lines = [[]]
  for (const token of tokens) {
    const parts = token.value.split('\n')
    parts.forEach((part, i) => {
      if (i > 0) lines.push([])
      if (part) lines[lines.length - 1].push({ type: token.type, value: part })
    })
  }
  if (lines.length > 1 && lines[lines.length - 1].length === 0) lines.pop()
  return lines
}
