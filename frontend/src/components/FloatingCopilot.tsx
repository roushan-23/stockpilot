import { AnimatePresence, motion } from 'framer-motion'
import { Bot, Cpu, Send, Terminal, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { askStockAnalyst } from '../services/api'
import type { AIToolCallRecord } from '../types/phase3'
import { MarkdownMessage } from './MarkdownMessage'

interface FloatingCopilotProps {
  activeSymbol?: string
  onOpenFullAnalyst: () => void
}

export function FloatingCopilot({
  activeSymbol = 'RELIANCE.NS',
  onOpenFullAnalyst,
}: FloatingCopilotProps) {
  const [open, setOpen] = useState(false)
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState<string | null>(null)
  const [toolCalls, setToolCalls] = useState<AIToolCallRecord[]>([])
  const [loading, setLoading] = useState(false)

  const shortSym = activeSymbol.replace('.NS', '')

  const runQuickAsk = async (promptText: string) => {
    if (!promptText.trim() || loading) return
    setLoading(true)
    try {
      const res = await askStockAnalyst(activeSymbol || 'AUTO', promptText.trim())
      setAnswer(res.answer)
      setToolCalls(res.tool_calls ?? [])
      setQuestion('')
    } catch (err) {
      setAnswer(err instanceof Error ? err.message : 'Unable to fetch AI briefing.')
      setToolCalls([])
    } finally {
      setLoading(false)
    }
  }

  const handleAsk = async (e: FormEvent) => {
    e.preventDefault()
    await runQuickAsk(question)
  }

  const quickChips = [
    { label: `${shortSym} 30D Research`, prompt: `Analyze ${activeSymbol} for the next 30 days.` },
    { label: `Signals`, prompt: `Technical signals for ${activeSymbol}` },
    { label: `Risk`, prompt: `Risk analysis for ${activeSymbol}` },
    { label: `News`, prompt: `News sentiment for ${activeSymbol}` },
  ]

  return (
    <>
      <motion.button
        type="button"
        whileHover={{ scale: 1.04, y: -2 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Open StockPilot AI Co-Pilot"
        className="ui-btn-accent fixed right-4 bottom-20 z-40 flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-bold text-white sm:right-5 sm:bottom-5"
      >
        <Terminal className="h-4 w-4" />
        <span className="hidden sm:inline">AI Co-Pilot · {shortSym}</span>
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            className="atelier-panel fixed right-4 bottom-32 z-50 flex w-[min(92vw,420px)] flex-col overflow-hidden rounded-2xl sm:right-5 sm:bottom-20"
          >
            <div className="flex items-center justify-between border-b border-[var(--sp-border)] px-4 py-3">
              <div className="flex items-center gap-2">
                <div
                  className="flex h-7 w-7 items-center justify-center rounded-lg"
                  style={{ backgroundColor: 'var(--sp-ui-soft)', color: 'var(--sp-ui)' }}
                >
                  <Bot className="h-4 w-4" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--sp-text)]">
                    <span>StockPilot Quant-AI</span>
                    <span
                      className="rounded px-1.5 py-0.5 text-[10px] font-mono-num"
                      style={{ backgroundColor: 'var(--sp-ui-soft)', color: 'var(--sp-ui)' }}
                    >
                      {shortSym}
                    </span>
                  </div>
                  <div className="text-[10px] text-[var(--sp-text-muted)]">
                    Context-aware NSE/BSE research
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false)
                    onOpenFullAnalyst()
                  }}
                  className="rounded-md border border-[var(--sp-border)] px-2 py-1 text-[10px] font-semibold text-[var(--sp-text-secondary)] hover:border-[#00B386]/40 hover:text-[#00B386]"
                >
                  Full Terminal
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-md p-1 text-[var(--sp-text-muted)] hover:text-[var(--sp-text)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="max-h-80 space-y-3 overflow-y-auto p-4">
              {/* Context-aware quick chips */}
              <div className="flex flex-wrap gap-1.5">
                {quickChips.map((c) => (
                  <button
                    key={c.label}
                    type="button"
                    disabled={loading}
                    onClick={() => void runQuickAsk(c.prompt)}
                    className="rounded-lg border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] px-2.5 py-1 text-[11px] font-semibold text-[var(--sp-text-secondary)] transition-colors hover:border-[#00B386]/50 hover:text-[#00B386] disabled:opacity-50"
                  >
                    {c.label}
                  </button>
                ))}
              </div>

              {loading ? (
                <div className="flex items-center gap-2 py-4 text-xs text-[var(--sp-text-secondary)]">
                  <div className="flex h-4 items-end gap-0.5">
                    <span className="ai-bar h-3 w-1 rounded-full bg-[#00B386]" />
                    <span className="ai-bar h-4 w-1 rounded-full bg-[#00B386]" style={{ animationDelay: '0.15s' }} />
                    <span className="ai-bar h-2.5 w-1 rounded-full bg-[#00B386]" style={{ animationDelay: '0.3s' }} />
                  </div>
                  Executing AI function calls for {shortSym}...
                </div>
              ) : answer ? (
                <div className="space-y-2.5">
                  {toolCalls.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {toolCalls.map((tc, i) => (
                        <span
                          key={i}
                          className="inline-flex items-center gap-1 rounded-full border border-[#00B386]/25 bg-[#00B386]/10 px-2 py-0.5 text-[10px] font-mono-num text-[#00B386]"
                        >
                          <Cpu className="h-2.5 w-2.5" />
                          {tc.function_name}() · {tc.duration_ms}ms
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] p-3">
                    <MarkdownMessage content={answer} />
                  </div>
                </div>
              ) : (
                <p className="text-xs leading-relaxed text-[var(--sp-text-muted)]">
                  Click a quick action above for <strong className="text-[var(--sp-text)]">{shortSym}</strong> or ask any question below.
                </p>
              )}
            </div>

            <form onSubmit={handleAsk} className="flex gap-2 border-t border-[var(--sp-border)] p-3">
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder={`Ask AI about ${shortSym} or any stock...`}
                className="flex-1 rounded-lg border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] px-3 py-1.5 text-xs text-[var(--sp-text)] placeholder-[var(--sp-text-muted)] focus:border-[#00B386] focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading || !question.trim()}
                className="rounded-lg bg-[#00B386] px-3 py-1.5 text-white hover:bg-[#009973] disabled:opacity-40"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
