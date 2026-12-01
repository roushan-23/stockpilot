import { motion } from 'framer-motion'
import { Bot, Send, Sparkles, User as UserIcon } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { MarkdownMessage } from '../components/MarkdownMessage'
import { askStockAnalyst } from '../services/api'
import type { AnalystChatResponse } from '../types/phase3'

interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
  meta?: AnalystChatResponse
}

const SUGGESTED_QUESTIONS = [
  'Summarize recent performance, RSI, and news sentiment.',
  'Explain RSI and MACD in simple language for this stock.',
  'What do the moving averages and volume say right now?',
]

const SYMBOLS = ['RELIANCE.NS', 'TCS.NS', 'HDFCBANK.NS', 'INFY.NS', 'ICICIBANK.NS', 'SBIN.NS']

export function AIAnalyst() {
  const [symbol, setSymbol] = useState('RELIANCE.NS')
  const [question, setQuestion] = useState('')
  const [loading, setLoading] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content:
        '### StockPilot Quant Briefing\nSelect an NSE/BSE ticker above and ask about its technical indicators (**RSI**, **MACD**, **Moving Averages**), price momentum, or recent news sentiment.',
    },
  ])

  const sendQuestion = async (qText: string) => {
    const trimmed = qText.trim()
    if (!trimmed || loading) return

    setMessages((prev) => [...prev, { role: 'user', content: `[${symbol}] ${trimmed}` }])
    setQuestion('')
    setLoading(true)

    try {
      const res = await askStockAnalyst(symbol, trimmed)
      setMessages((prev) => [...prev, { role: 'assistant', content: res.answer, meta: res }])
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: err instanceof Error ? err.message : 'Unable to analyze that request right now.',
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    void sendQuestion(question)
  }

  return (
    <div className="flex h-[calc(100vh-14rem)] min-h-[500px] flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="text-[11px] font-semibold tracking-widest text-[#00E59B] uppercase">
            Conversational Intelligence
          </span>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-white">
            AI Stock <span className="font-editorial font-normal italic text-[#00E59B]">Analyst</span>
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400">Focus Ticker:</span>
          <select
            value={symbol}
            onChange={(e) => setSymbol(e.target.value)}
            className="rounded-full border border-white/10 bg-[#0D1322] px-4 py-1.5 text-sm font-semibold text-white focus:border-[#00E59B] focus:outline-none"
          >
            {SYMBOLS.map((sym) => (
              <option key={sym} value={sym}>
                {sym}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {SUGGESTED_QUESTIONS.map((sq) => (
          <button
            key={sq}
            type="button"
            onClick={() => void sendQuestion(sq)}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#0D1322] px-3.5 py-1.5 text-xs text-slate-300 transition-colors hover:border-[#00E59B]/40 hover:text-[#00E59B]"
          >
            <Sparkles className="h-3 w-3 text-[#00E59B]" />
            {sq}
          </button>
        ))}
      </div>

      <div className="atelier-panel flex-1 space-y-4 overflow-y-auto rounded-2xl p-5">
        {messages.map((msg, idx) => (
          <motion.div
            key={idx}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {msg.role === 'assistant' && (
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#00E59B]/30 bg-[#00E59B]/10 text-[#00E59B]">
                <Bot className="h-4 w-4" />
              </div>
            )}

            <div
              className={`max-w-2xl rounded-2xl px-4 py-3 text-xs leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-[#00E59B] font-semibold whitespace-pre-wrap text-slate-950'
                  : 'border border-white/[0.08] bg-[#070B14]/85 text-slate-200'
              }`}
            >
              {msg.role === 'assistant' ? (
                <MarkdownMessage content={msg.content} />
              ) : (
                msg.content
              )}
              {msg.meta?.disclaimer && (
                <div className="mt-3 border-t border-white/10 pt-2 text-[11px] text-amber-300">
                  {msg.meta.disclaimer}
                </div>
              )}
            </div>

            {msg.role === 'user' && (
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#0D1322] text-slate-300">
                <UserIcon className="h-4 w-4" />
              </div>
            )}
          </motion.div>
        ))}

        {loading && (
          <div className="flex items-center gap-2.5 text-xs text-slate-300">
            <div className="flex h-4 items-end gap-0.5">
              <span className="ai-bar h-3 w-1 rounded-full bg-[#00E59B]" />
              <span className="ai-bar h-4 w-1 rounded-full bg-[#00E59B]" style={{ animationDelay: '0.15s' }} />
              <span className="ai-bar h-2.5 w-1 rounded-full bg-[#00E59B]" style={{ animationDelay: '0.3s' }} />
            </div>
            Synthesizing {symbol} technicals and news sentiment...
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={`Ask about ${symbol} performance, RSI, MACD, or news...`}
          className="flex-1 rounded-full border border-white/10 bg-[#0D1322] px-5 py-3 text-sm text-white placeholder-slate-500 focus:border-[#00E59B] focus:outline-none"
        />
        <motion.button
          type="submit"
          whileTap={{ scale: 0.96 }}
          disabled={loading || !question.trim()}
          className="inline-flex items-center gap-2 rounded-full bg-[#00E59B] px-6 py-3 text-sm font-bold text-slate-950 hover:bg-[#19f0aa] disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
          Ask
        </motion.button>
      </form>
    </div>
  )
}
