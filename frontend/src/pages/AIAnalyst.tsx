import { AnimatePresence, motion } from 'framer-motion'
import {
  Bot,
  Check,
  ChevronDown,
  Copy,
  Cpu,
  RotateCcw,
  Send,
  Sparkles,
  User as UserIcon,
} from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { AIInlineArtifacts } from '../components/AIInlineArtifacts'
import { StreamingMarkdown } from '../components/StreamingMarkdown'
import { askStockAnalyst } from '../services/api'
import type { AnalystChatResponse } from '../types/phase3'

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  meta?: AnalystChatResponse
}

const HERO_PROMPTS = [
  {
    title: '30D XGBoost Forecast + Sentiment',
    prompt: 'Forecast Infosys for 30 days using XGBoost and check news sentiment.',
  },
  {
    title: 'Multi-Stock Comparison & Risk',
    prompt: 'Compare Reliance and TCS and assess their risk profiles.',
  },
  {
    title: 'Sector Screener + NIFTY Pulse',
    prompt: 'Screen IT sector stocks and show NIFTY 50 pulse today.',
  },
  {
    title: 'Technical Consensus Check',
    prompt: 'What is the RSI, MACD, and buy/sell signal for HDFC Bank?',
  },
]

export function AIAnalyst() {
  const [question, setQuestion] = useState('')
  const [loading, setLoading] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [openTraceIds, setOpenTraceIds] = useState<Record<string, boolean>>({})
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const scrollRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, loading])

  const sendQuestion = async (qText: string) => {
    const trimmed = qText.trim()
    if (!trimmed || loading) return

    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: 'user', content: trimmed }
    const historyPayload = messages.slice(-6).map((m) => ({ role: m.role, content: m.content }))

    setMessages((prev) => [...prev, userMsg])
    setQuestion('')
    setLoading(true)

    try {
      const res = await askStockAnalyst('AUTO', trimmed, historyPayload)
      const msgId = `a-${Date.now()}`
      setMessages((prev) => [...prev, { id: msgId, role: 'assistant', content: res.answer, meta: res }])
      setOpenTraceIds((prev) => ({ ...prev, [msgId]: true }))
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          content: err instanceof Error ? err.message : 'Unable to execute AI function calls right now.',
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

  const handleCopy = (id: string, text: string) => {
    void navigator.clipboard.writeText(text)
    setCopiedId(id)
    window.setTimeout(() => setCopiedId(null), 1500)
  }

  const toggleTrace = (id: string) => {
    setOpenTraceIds((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const lastAssistantId = [...messages].reverse().find((m) => m.role === 'assistant')?.id

  return (
    <div className="mx-auto flex h-[calc(100vh-16.5rem)] min-h-[420px] max-w-4xl flex-col gap-3">
      {/* Minimal AI Model Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#00E59B]/35 bg-[#00E59B]/10 text-[#00E59B]">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-white">StockPilot Quant-AI</span>
              <span className="rounded-full border border-[#00E59B]/30 bg-[#00E59B]/10 px-2 py-0.5 text-[10px] font-semibold text-[#00E59B]">
                Function Calling · 7 Tools
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Conversational memory, live NSE/BSE telemetry &amp; ML execution
            </p>
          </div>
        </div>

        {messages.length > 0 && (
          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={() => setMessages([])}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#0D1322] px-3 py-1.5 text-xs font-semibold text-slate-300 hover:border-[#00E59B]/40 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            New Chat
          </motion.button>
        )}
      </div>

      {/* Main Conversation Canvas */}
      <div ref={scrollRef} className="atelier-panel flex-1 space-y-5 overflow-y-auto rounded-2xl p-5">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center py-4 text-center">
            <motion.div
              animate={{ scale: [1, 1.05, 1] }}
              transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
              className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#00E59B]/40 bg-[#00E59B]/12 text-[#00E59B] shadow-lg shadow-[#00E59B]/15"
            >
              <Bot className="h-7 w-7" />
            </motion.div>
            <h2 className="mt-4 text-2xl font-bold text-white">
              Ask <span className="font-editorial font-normal italic text-[#00E59B]">StockPilot AI</span>
            </h2>
            <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-400">
              Ask in plain English. I automatically resolve NSE/BSE companies, invoke ML &amp; risk tools, and remember your conversation context.
            </p>

            <div className="mt-6 grid w-full max-w-2xl grid-cols-1 gap-2.5 sm:grid-cols-2">
              {HERO_PROMPTS.map((item) => (
                <motion.button
                  key={item.title}
                  type="button"
                  whileHover={{ y: -2, scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => void sendQuestion(item.prompt)}
                  className="rounded-xl border border-white/[0.08] bg-[#070B14]/80 p-3.5 text-left transition-colors hover:border-[#00E59B]/40 hover:bg-[#0B1220]"
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#00E59B]">
                    <Sparkles className="h-3 w-3" />
                    {item.title}
                  </div>
                  <div className="mt-1 text-xs text-slate-300">{item.prompt}</div>
                </motion.button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            const isLatestAssistant = msg.id === lastAssistantId
            const totalMs = msg.meta?.tool_calls?.reduce((sum, t) => sum + t.duration_ms, 0) ?? 0
            const traceOpen = Boolean(openTraceIds[msg.id])

            return (
              <motion.div
                key={msg.id}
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
                  className={`max-w-3xl rounded-2xl px-4 py-3 text-xs leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[#00E59B] font-semibold whitespace-pre-wrap text-slate-950'
                      : 'w-full border border-white/[0.08] bg-[#070B14]/90 text-slate-200'
                  }`}
                >
                  {msg.role === 'assistant' && msg.meta?.tool_calls && msg.meta.tool_calls.length > 0 && (
                    <div className="mb-3 rounded-xl border border-white/[0.07] bg-[#0B111E] px-3 py-2">
                      <button
                        type="button"
                        onClick={() => toggleTrace(msg.id)}
                        className="flex w-full items-center justify-between text-[11px] font-semibold text-slate-300 hover:text-white"
                      >
                        <span className="inline-flex items-center gap-1.5 text-[#00E59B]">
                          <Cpu className="h-3.5 w-3.5" />
                          Executed {msg.meta.tool_calls.length} Quant Function(s) · {totalMs}ms
                        </span>
                        <ChevronDown
                          className={`h-3.5 w-3.5 transition-transform ${traceOpen ? 'rotate-180' : ''}`}
                        />
                      </button>
                      <AnimatePresence>
                        {traceOpen && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="mt-2 flex flex-wrap gap-1.5 overflow-hidden border-t border-white/[0.06] pt-2"
                          >
                            {msg.meta.tool_calls.map((tc, tIdx) => (
                              <span
                                key={`${tc.function_name}-${tIdx}`}
                                className="inline-flex items-center gap-1.5 rounded-full border border-[#00E59B]/25 bg-[#00E59B]/10 px-2.5 py-0.5 text-[10px] font-mono-num text-[#00E59B]"
                              >
                                <span className="font-bold">{tc.function_name}()</span>
                                <span className="text-slate-300">{tc.summary}</span>
                                <span className="text-slate-500">{tc.duration_ms}ms</span>
                              </span>
                            ))}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  )}

                  {msg.role === 'assistant' && msg.meta?.key_metrics && (
                    <AIInlineArtifacts metrics={msg.meta.key_metrics} />
                  )}

                  {msg.role === 'assistant' ? (
                    <StreamingMarkdown content={msg.content} stream={isLatestAssistant} />
                  ) : (
                    msg.content
                  )}

                  {msg.role === 'assistant' && (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] pt-2.5">
                      <span className="text-[10px] text-amber-300/90">
                        {msg.meta?.disclaimer ?? 'Educational research summary · Not investment advice.'}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(msg.id, msg.content)}
                        className="inline-flex items-center gap-1 rounded-full border border-white/10 px-2.5 py-0.5 text-[10px] text-slate-400 hover:text-white"
                      >
                        {copiedId === msg.id ? (
                          <>
                            <Check className="h-3 w-3 text-[#00E59B]" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            Copy
                          </>
                        )}
                      </button>
                    </div>
                  )}

                  {msg.role === 'assistant' &&
                    isLatestAssistant &&
                    msg.meta?.follow_up_prompts &&
                    msg.meta.follow_up_prompts.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {msg.meta.follow_up_prompts.map((fp) => (
                          <button
                            key={fp}
                            type="button"
                            onClick={() => void sendQuestion(fp)}
                            className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] text-slate-300 transition-colors hover:border-[#00E59B]/40 hover:text-[#00E59B]"
                          >
                            {fp}
                          </button>
                        ))}
                      </div>
                    )}
                </div>

                {msg.role === 'user' && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#0D1322] text-slate-300">
                    <UserIcon className="h-4 w-4" />
                  </div>
                )}
              </motion.div>
            )
          })
        )}

        {loading && (
          <div className="flex items-center gap-3 text-xs text-slate-300">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#00E59B]/30 bg-[#00E59B]/10 text-[#00E59B]">
              <Bot className="h-4 w-4 animate-pulse" />
            </div>
            <div className="flex h-4 items-end gap-0.5">
              <span className="ai-bar h-3 w-1 rounded-full bg-[#00E59B]" />
              <span className="ai-bar h-4 w-1 rounded-full bg-[#00E59B]" style={{ animationDelay: '0.15s' }} />
              <span className="ai-bar h-2.5 w-1 rounded-full bg-[#00E59B]" style={{ animationDelay: '0.3s' }} />
            </div>
            <span>Reasoning &amp; calling StockPilot quant models...</span>
          </div>
        )}
      </div>

      {/* Bottom AI Composer */}
      <form onSubmit={handleSubmit} className="atelier-panel flex items-center gap-2 rounded-full p-1.5 pl-5">
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Message StockPilot AI (e.g. Forecast TCS 30D, Compare it with Infosys, Check risk)..."
          className="flex-1 bg-transparent text-sm text-white placeholder-slate-500 focus:outline-none"
        />
        <motion.button
          type="submit"
          whileTap={{ scale: 0.95 }}
          disabled={loading || !question.trim()}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#00E59B] px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-[#19f0aa] disabled:opacity-40"
        >
          <Send className="h-3.5 w-3.5" />
          Send
        </motion.button>
      </form>
    </div>
  )
}
