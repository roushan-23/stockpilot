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
        'Hello! I am the StockPilot AI Stock Analyst. Select an NSE/BSE stock above and ask about its technical indicators (RSI, MACD, Moving Averages), recent price trend, or news sentiment.',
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
    <div className="flex h-[calc(100vh-8.5rem)] flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-white">AI Stock Analyst</h1>
          <p className="text-sm text-slate-400">
            Conversational analysis grounded in live technicals and news sentiment.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400">Focus Symbol:</span>
          <select
            value={symbol}
            onChange={(e) => setSymbol(e.target.value)}
            className="rounded-lg border border-slate-700 bg-[#111827] px-3 py-1.5 text-sm font-semibold text-white focus:border-emerald-500 focus:outline-none"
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
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-800 bg-[#111827] px-3 py-1.5 text-xs text-slate-300 hover:border-emerald-500/40 hover:text-emerald-300"
          >
            <Sparkles className="h-3 w-3 text-emerald-400" />
            {sq}
          </button>
        ))}
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto rounded-xl border border-slate-800 bg-[#111827] p-4">
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {msg.role === 'assistant' && (
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
                <Bot className="h-4 w-4" />
              </div>
            )}

            <div
              className={`max-w-2xl rounded-xl px-4 py-3 text-xs leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-emerald-500 font-medium whitespace-pre-wrap text-slate-950'
                  : 'border border-slate-800 bg-[#0B1120] text-slate-200'
              }`}
            >
              {msg.role === 'assistant' ? (
                <MarkdownMessage content={msg.content} />
              ) : (
                msg.content
              )}
              {msg.meta?.disclaimer && (
                <div className="mt-3 border-t border-slate-800 pt-2 text-[11px] text-amber-300">
                  {msg.meta.disclaimer}
                </div>
              )}
            </div>

            {msg.role === 'user' && (
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-slate-300">
                <UserIcon className="h-4 w-4" />
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Bot className="h-4 w-4 animate-pulse text-emerald-400" />
            Analyzing {symbol} indicators and news sentiment...
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={`Ask about ${symbol} performance, RSI, MACD, or news...`}
          className="flex-1 rounded-xl border border-slate-700 bg-[#111827] px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading || !question.trim()}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
          Ask
        </button>
      </form>
    </div>
  )
}
