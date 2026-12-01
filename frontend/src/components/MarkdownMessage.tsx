import type { ReactNode } from 'react'

function renderInlineBold(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g)
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-white">
          {part.slice(2, -2)}
        </strong>
      )
    }
    return <span key={idx}>{part}</span>
  })
}

export function MarkdownMessage({ content }: { content: string }) {
  const lines = content.split('\n')
  return (
    <div className="space-y-1.5 text-xs leading-relaxed text-slate-200">
      {lines.map((line, idx) => {
        const trimmed = line.trim()
        if (!trimmed) {
          return <div key={idx} className="h-1" />
        }
        if (trimmed.startsWith('### ')) {
          return (
            <h4 key={idx} className="pt-1 text-xs font-bold tracking-wide text-emerald-400 uppercase">
              {trimmed.slice(4)}
            </h4>
          )
        }
        if (trimmed.startsWith('- ')) {
          return (
            <div key={idx} className="flex gap-2 pl-1">
              <span className="text-emerald-400">•</span>
              <span>{renderInlineBold(trimmed.slice(2))}</span>
            </div>
          )
        }
        return <p key={idx}>{renderInlineBold(trimmed)}</p>
      })}
    </div>
  )
}
