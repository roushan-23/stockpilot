import { AnimatePresence, motion } from 'framer-motion'
import { Bot, Send, Sparkles, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { askStockAnalyst } from '../services/api'
import { MarkdownMessage } from './MarkdownMessage'

interface FloatingCopilotProps {
  onOpenFullAnalyst: () => void
}

export function FloatingCopilot({ onOpenFullAnalyst }: FloatingCopilotProps) {
  const [open, setOpen] = useState(false)
  const [symbol, setSymbol] = useState('RELIANCE.NS')
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const handleAsk = async (e: FormEvent) => {
    e.preventDefault()
    if (!question.trim() || loading) return
    setLoading(true)
    try {
      const res = await askStockAnalyst(symbol, question.trim())
      setAnswer(res.answer)
      setQuestion('')
    } catch (err) {
      setAnswer(err instanceof Error ? err.message : 'Unable to fetch AI briefing.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <motion.button
        type="button"
        whileHover={{ scale: 1.06, y: -2 }}
        whileTap={{ scale: 0.94 }}
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Open StockPilot AI Co-Pilot"
        className="fixed right-5 bottom-5 z-40 flex items-center gap-2 rounded-full border border-[#00E59B]/40 bg-[#0B1424]/95 px-4 py-2.5 text-xs font-semibold text-[#00E59B] shadow-xl shadow-[#00E59B]/15 backdrop-blur-xl"
      >
        <Sparkles className="h-4 w-4" />
        <span className="hidden sm:inline">AI Co-Pilot</span>
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            className="atelier-panel fixed right-5 bottom-20 z-50 flex w-[min(92vw,390px)] flex-col overflow-hidden rounded-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#00E59B]/15 text-[#00E59B]">
                  <Bot className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-white">StockPilot Quant Co-Pilot</div>
                  <div className="text-[10px] text-slate-400">Live technicals + news briefing</div>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false)
                    onOpenFullAnalyst()
                  }}
                  className="rounded-md border border-white/10 px-2 py-1 text-[10px] font-semibold text-slate-300 hover:border-[#00E59B]/40 hover:text-[#00E59B]"
                >
                  Full Terminal
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-md p-1 text-slate-400 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="max-h-72 space-y-3 overflow-y-auto p-4">
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-slate-400">Ticker:</span>
                {['RELIANCE.NS', 'TCS.NS', 'HDFCBANK.NS'].map((sym) => (
                  <button
                    key={sym}
                    type="button"
                    onClick={() => setSymbol(sym)}
                    className={`rounded-md px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                      symbol === sym
                        ? 'bg-[#00E59B] text-slate-950'
                        : 'bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {sym.replace('.NS', '')}
                  </button>
                ))}
              </div>

              {loading ? (
                <div className="flex items-center gap-2 py-4 text-xs text-slate-300">
                  <div className="flex h-4 items-end gap-0.5">
                    <span className="ai-bar h-3 w-1 rounded-full bg-[#00E59B]" />
                    <span className="ai-bar h-4 w-1 rounded-full bg-[#00E59B]" style={{ animationDelay: '0.15s' }} />
                    <span className="ai-bar h-2.5 w-1 rounded-full bg-[#00E59B]" style={{ animationDelay: '0.3s' }} />
                  </div>
                  Synthesizing {symbol} indicators...
                </div>
              ) : answer ? (
                <div className="rounded-xl border border-white/10 bg-[#070B14] p-3">
                  <MarkdownMessage content={answer} />
                </div>
              ) : (
                <p className="text-xs leading-relaxed text-slate-400">
                  Ask anything about <span className="font-semibold text-white">{symbol}</span>—RSI, MACD, trend posture, or latest news sentiment.
                </p>
              )}
            </div>

            <form onSubmit={handleAsk} className="flex gap-2 border-t border-white/10 p-3">
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder={`Ask about ${symbol}...`}
                className="flex-1 rounded-lg border border-white/10 bg-[#070B14] px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-[#00E59B] focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading || !question.trim()}
                className="rounded-lg bg-[#00E59B] px-3 py-1.5 text-slate-950 hover:bg-[#00cc8a] disabled:opacity-40"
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
