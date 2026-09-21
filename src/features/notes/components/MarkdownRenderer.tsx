import React from 'react'

interface MarkdownRendererProps {
  content: string
  className?: string
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content, className = '' }) => {
  if (!content) {
    return <span className="text-slate-500 italic text-xs">Empty note</span>
  }

  const lines = content.split('\n')
  const elements: React.ReactNode[] = []

  let inCodeBlock = false
  let codeBlockLines: string[] = []

  // Helper to render inline formatting: bold, italic, code
  const renderInline = (text: string): React.ReactNode => {
    // Split by inline code, bold, and italic tokens
    const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g)

    return parts.map((part, idx) => {
      if (part.startsWith('`') && part.endsWith('`') && part.length > 1) {
        return (
          <code
            key={idx}
            className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] text-indigo-300 border border-slate-700/60"
          >
            {part.slice(1, -1)}
          </code>
        )
      }
      if (part.startsWith('**') && part.endsWith('**') && part.length > 3) {
        return (
          <strong key={idx} className="font-bold text-white">
            {part.slice(2, -2)}
          </strong>
        )
      }
      if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
        return (
          <em key={idx} className="italic text-slate-200">
            {part.slice(1, -1)}
          </em>
        )
      }
      return <span key={idx}>{part}</span>
    })
  }

  lines.forEach((line, lineIdx) => {
    const trimmed = line.trim()

    // Code block toggle
    if (trimmed.startsWith('```')) {
      if (inCodeBlock) {
        // End code block
        elements.push(
          <pre
            key={`code-${lineIdx}`}
            className="rounded-xl border border-slate-800 bg-slate-950/80 p-3 font-mono text-xs text-indigo-300 overflow-x-auto my-2"
          >
            <code>{codeBlockLines.join('\n')}</code>
          </pre>,
        )
        codeBlockLines = []
        inCodeBlock = false
      } else {
        inCodeBlock = true
      }
      return
    }

    if (inCodeBlock) {
      codeBlockLines.push(line)
      return
    }

    // Headers
    if (trimmed.startsWith('### ')) {
      elements.push(
        <h4
          key={lineIdx}
          className="text-xs font-bold uppercase tracking-wider text-indigo-400 mt-3 mb-1"
        >
          {renderInline(trimmed.slice(4))}
        </h4>,
      )
      return
    }

    if (trimmed.startsWith('## ')) {
      elements.push(
        <h3 key={lineIdx} className="text-sm font-bold text-white mt-3 mb-1.5">
          {renderInline(trimmed.slice(3))}
        </h3>,
      )
      return
    }

    if (trimmed.startsWith('# ')) {
      elements.push(
        <h2 key={lineIdx} className="text-base font-extrabold text-white mt-4 mb-2">
          {renderInline(trimmed.slice(2))}
        </h2>,
      )
      return
    }

    // Checkboxes (- [ ] or - [x])
    if (
      trimmed.startsWith('- [ ] ') ||
      trimmed.startsWith('- [x] ') ||
      trimmed.startsWith('- [X] ')
    ) {
      const isChecked = trimmed.startsWith('- [x] ') || trimmed.startsWith('- [X] ')
      const text = trimmed.slice(6)
      elements.push(
        <div key={lineIdx} className="flex items-center gap-2 my-1 text-xs">
          <input
            type="checkbox"
            checked={isChecked}
            readOnly
            className="h-3.5 w-3.5 rounded border-slate-700 bg-slate-800 text-indigo-600 pointer-events-none"
          />
          <span className={isChecked ? 'line-through text-slate-500' : 'text-slate-300'}>
            {renderInline(text)}
          </span>
        </div>,
      )
      return
    }

    // Bullet List (- or *)
    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      elements.push(
        <div key={lineIdx} className="flex items-start gap-2 my-0.5 pl-2 text-xs text-slate-300">
          <span className="text-indigo-400 mt-1 leading-none">•</span>
          <span>{renderInline(trimmed.slice(2))}</span>
        </div>,
      )
      return
    }

    // Blockquote
    if (trimmed.startsWith('> ')) {
      elements.push(
        <blockquote
          key={lineIdx}
          className="border-l-2 border-indigo-500/60 bg-indigo-500/5 px-3 py-1 my-1.5 text-xs text-slate-300 italic rounded-r"
        >
          {renderInline(trimmed.slice(2))}
        </blockquote>,
      )
      return
    }

    // Empty line
    if (!trimmed) {
      elements.push(<div key={lineIdx} className="h-2" />)
      return
    }

    // Standard paragraph
    elements.push(
      <p key={lineIdx} className="text-xs text-slate-300 leading-relaxed">
        {renderInline(line)}
      </p>,
    )
  })

  // Flush remaining code block if not closed
  if (inCodeBlock && codeBlockLines.length > 0) {
    elements.push(
      <pre
        key="code-unclosed"
        className="rounded-xl border border-slate-800 bg-slate-950/80 p-3 font-mono text-xs text-indigo-300 overflow-x-auto my-2"
      >
        <code>{codeBlockLines.join('\n')}</code>
      </pre>,
    )
  }

  return <div className={`space-y-0.5 ${className}`}>{elements}</div>
}
