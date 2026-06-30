import { useState } from 'react'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import type { Block, HeadingContent, ParagraphContent, ImageContent, CodeContent, QuoteContent } from '../types'
import { toHeadingId } from '../utils/textUtils'

const greenTerminal: { [key: string]: React.CSSProperties } = {
  'code[class*="language-"]': { color: '#4ade80', background: 'none', fontFamily: '"Fira Code", "Cascadia Code", monospace', fontSize: '0.875em', textAlign: 'left', whiteSpace: 'pre', wordSpacing: 'normal', wordBreak: 'normal', lineHeight: '1.6', tabSize: 4, hyphens: 'none' },
  'pre[class*="language-"]': { color: '#4ade80', background: '#000', margin: '0', padding: '1.25em', overflow: 'auto', borderRadius: '0.5rem' },
  comment: { color: '#4ade80', opacity: 0.45, fontStyle: 'italic' },
  prolog: { color: '#4ade80' }, doctype: { color: '#4ade80' }, cdata: { color: '#4ade80' },
  punctuation: { color: '#86efac' }, property: { color: '#86efac' }, tag: { color: '#4ade80' },
  boolean: { color: '#bbf7d0' }, number: { color: '#bbf7d0' }, constant: { color: '#86efac' },
  symbol: { color: '#86efac' }, selector: { color: '#4ade80' }, 'attr-name': { color: '#86efac' },
  string: { color: '#bbf7d0' }, char: { color: '#bbf7d0' }, builtin: { color: '#4ade80' },
  operator: { color: '#86efac' }, entity: { color: '#4ade80', cursor: 'help' }, url: { color: '#4ade80' },
  variable: { color: '#4ade80' }, atrule: { color: '#86efac' }, 'attr-value': { color: '#bbf7d0' },
  keyword: { color: '#4ade80', fontWeight: 'bold' }, function: { color: '#86efac' },
  'function-name': { color: '#86efac' }, 'class-name': { color: '#86efac' },
  regex: { color: '#bbf7d0' }, important: { color: '#4ade80', fontWeight: 'bold' },
  bold: { fontWeight: 'bold' }, italic: { fontStyle: 'italic' },
  deleted: { color: '#f87171' }, inserted: { color: '#4ade80' },
}

function CodeBlock({ language, code }: { language: string; code: string }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = () => {
    navigator.clipboard.writeText(code).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  return (
    <div className="my-4 rounded-lg overflow-hidden border border-zinc-800">
      <div className="flex items-center justify-between bg-zinc-950 px-4 py-1.5 border-b border-zinc-800">
        <span className="text-xs text-zinc-500 font-mono">{language}</span>
        <div className="flex items-center gap-3">
          <button
            onClick={handleCopy}
            className={`text-xs transition-colors ${copied ? 'text-green-400' : 'text-zinc-500 hover:text-zinc-300'}`}
          >
            {copied ? '✓ Copied' : 'Copy'}
          </button>
          <span className="flex gap-1.5">
            <span className="w-3 h-3 rounded-full bg-zinc-700" />
            <span className="w-3 h-3 rounded-full bg-zinc-700" />
            <span className="w-3 h-3 rounded-full bg-zinc-700" />
          </span>
        </div>
      </div>
      <SyntaxHighlighter language={language} style={greenTerminal} showLineNumbers
        lineNumberStyle={{ color: '#374151', minWidth: '2.5em' }}
        customStyle={{ margin: 0, borderRadius: 0, overflowX: 'auto' }}>
        {code}
      </SyntaxHighlighter>
    </div>
  )
}

interface Props { block: Block }

export default function BlockRenderer({ block }: Props) {
  const parse = <T,>(content: string): T => {
    try { return JSON.parse(content) } catch { return {} as T }
  }

  switch (block.type) {
    case 'heading': {
      const { level = 1, text = '' } = parse<HeadingContent>(block.content)
      const sizes: Record<number, string> = { 1: 'text-4xl', 2: 'text-3xl', 3: 'text-2xl', 4: 'text-xl', 5: 'text-lg', 6: 'text-base' }
      const cls = `font-bold text-white mt-8 mb-3 scroll-mt-8 ${sizes[level] || 'text-xl'}`
      const id = toHeadingId(text)
      if (level === 1) return <h1 id={id} className={cls}>{text}</h1>
      if (level === 2) return <h2 id={id} className={cls}>{text}</h2>
      if (level === 3) return <h3 id={id} className={cls}>{text}</h3>
      if (level === 4) return <h4 id={id} className={cls}>{text}</h4>
      if (level === 5) return <h5 id={id} className={cls}>{text}</h5>
      return <h6 id={id} className={cls}>{text}</h6>
    }
    case 'paragraph': {
      const { text = '' } = parse<ParagraphContent>(block.content)
      return <p className="text-zinc-300 leading-relaxed mb-4">{text}</p>
    }
    case 'image': {
      const { url = '', alt = '', caption = '' } = parse<ImageContent>(block.content)
      return (
        <figure className="my-6">
          <img src={url} alt={alt} className="rounded-lg w-full object-cover border border-zinc-800" />
          {caption && <figcaption className="text-center text-sm text-zinc-500 mt-2">{caption}</figcaption>}
        </figure>
      )
    }
    case 'code': {
      const { language = 'text', code = '' } = parse<CodeContent>(block.content)
      return <CodeBlock language={language} code={code} />
    }
    case 'quote': {
      const { text = '', author = '' } = parse<QuoteContent>(block.content)
      return (
        <blockquote className="border-l-4 border-indigo-500 bg-zinc-900 pl-4 pr-4 py-3 my-4 rounded-r-lg">
          <p className="italic text-zinc-300">{text}</p>
          {author && <cite className="not-italic text-sm text-zinc-500 mt-1 block">— {author}</cite>}
        </blockquote>
      )
    }
    case 'divider':
      return <hr className="my-8 border-zinc-800" />
    default:
      return null
  }
}
