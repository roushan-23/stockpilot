import { useEffect, useState } from 'react'
import { MarkdownMessage } from './MarkdownMessage'

interface StreamingMarkdownProps {
  content: string
  stream?: boolean
}

export function StreamingMarkdown({ content, stream = false }: StreamingMarkdownProps) {
  const [visibleChars, setVisibleChars] = useState<number>(stream ? 0 : content.length)

  useEffect(() => {
    if (!stream) {
      setVisibleChars(content.length)
      return
    }
    setVisibleChars(0)
    const step = Math.max(8, Math.ceil(content.length / 42))
    const timer = window.setInterval(() => {
      setVisibleChars((prev) => {
        if (prev + step >= content.length) {
          window.clearInterval(timer)
          return content.length
        }
        return prev + step
      })
    }, 18)
    return () => window.clearInterval(timer)
  }, [content, stream])

  const done = visibleChars >= content.length

  return (
    <div>
      <MarkdownMessage content={content.slice(0, visibleChars)} />
      {!done && (
        <span className="mt-1 inline-block h-3.5 w-1.5 animate-pulse rounded-xs bg-[#F59E0B]" />
      )}
    </div>
  )
}
