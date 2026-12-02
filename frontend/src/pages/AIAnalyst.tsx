import { AnimatePresence, motion } from 'framer-motion'
import {
  Bot,
  Check,
  ChevronDown,
  Copy,
  Cpu,
  Download,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  User as UserIcon,
} from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { AIInlineArtifacts } from '../components/AIInlineArtifacts'
import { ExecutionTimeline, IN_FLIGHT_TIMELINE } from '../components/ExecutionTimeline'
import { SmartPromptBar } from '../components/SmartPromptBar'
import { StreamingMarkdown } from '../components/StreamingMarkdown'
import { askStockAnalyst } from '../services/api'
import type { AnalystChatResponse } from '../types/phase3'

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
  meta?: AnalystChatResponse
}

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

    const nowStr = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: nowStr,
    }
    const historyPayload = messages.slice(-6).map((m) => ({ role: m.role, content: m.content }))

    setMessages((prev) => [...prev, userMsg])
    setQuestion('')
    setLoading(true)

    try {
      const res = await askStockAnalyst('AUTO', trimmed, historyPayload)
      const msgId = `a-${Date.now()}`
      setMessages((prev) => [
        ...prev,
        {
          id: msgId,
          role: 'assistant',
          content: res.answer,
          timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
          meta: res,
        },
      ])
      setOpenTraceIds((prev) => ({ ...prev, [msgId]: true }))
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          content: err instanceof Error ? err.message : 'Unable to execute AI function calls right now.',
          timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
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

  const handleExportReport = () => {
    if (messages.length === 0) return
    const lines = [
      '# StockPilot Quant-AI Research Report',
      `Generated: ${new Date().toLocaleString('en-IN')}`,
      '',
      ...messages.map((m) => {
        const header = m.role === 'user' ? `## Query (${m.timestamp})` : `## AI Analysis (${m.timestamp})`
        return `${header}\n\n${m.content}\n`
      }),
      '---',
      '*Educational research summary. Not personalized or guaranteed investment advice.*',
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `stockpilot-research-${new Date().toISOString().slice(0, 10)}.md`
    a.click()
    URL.revokeObjectURL(url)
  }

  const toggleTrace = (id: string) => {
    setOpenTraceIds((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const lastAssistantId = [...messages].reverse().find((m) => m.role === 'assistant')?.id

  return (
    <div className="mx-auto flex h-[calc(100vh-16.5rem)] min-h-[440px] max-w-5xl flex-col gap-3.5">
      {/* AI Research Workspace Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#00E59B]/35 bg-[#00E59B]/10 text-[#00E59B]">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold text-white">StockPilot Quant-AI</span>
              <span className="rounded-full border border-[#00E59B]/30 bg-[#00E59B]/10 px-2.5 py-0.5 text-[10px] font-semibold text-[#00E59B]">
                Financial Research Assistant
              </span>
              <span className="hidden items-center gap-1 rounded-full border border-white/10 bg-[#0D1322] px-2.5 py-0.5 text-[10px] text-slate-300 sm:inline-flex">
                <ShieldCheck className="h-3 w-3 text-[#00E59B]" />
                Non-Advice · Grounded Telemetry
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Multi-tool NSE/BSE analysis, ML forecasting &amp; risk intelligence
            </p>
          </div>
        </div>

        {messages.length > 0 && (
          <div className="flex items-center gap-2">
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={handleExportReport}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#0D1322] px-3 py-1.5 text-xs font-semibold text-slate-300 hover:border-[#00E59B]/40 hover:text-[#00E59B]"
            >
              <Download className="h-3.5 w-3.5" />
              Export
            </motion.button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={() => setMessages([])}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#0D1322] px-3 py-1.5 text-xs font-semibold text-slate-300 hover:border-rose-500/40 hover:text-rose-300"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear
            </motion.button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={() => setMessages([])}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#00E59B]/15 px-3 py-1.5 text-xs font-semibold text-[#00E59B] ring-1 ring-[#00E59B]/35 hover:bg-[#00E59B]/25"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              New Session
            </motion.button>
          </div>
        )}
      </div>

      {/* Main Conversation Canvas */}
      <div ref={scrollRef} className="atelier-panel flex-1 space-y-6 overflow-y-auto rounded-2xl p-5 sm:p-6">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center py-4 text-center">
            <motion.div
              animate={{ scale: [1, 1.04, 1] }}
              transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
              className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#00E59B]/40 bg-[#00E59B]/12 text-[#00E59B] shadow-lg shadow-[#00E59B]/15"
            >
              <Bot className="h-7 w-7" />
            </motion.div>
            <h2 className="mt-4 text-2xl font-bold text-white">
              Ask <span className="font-editorial font-normal italic text-[#00E59B]">StockPilot AI</span>
            </h2>
            <p className="mt-1.5 mb-6 max-w-lg text-xs leading-relaxed text-slate-400">
              Choose a research category below or ask in plain English. All outputs distinguish live/historical market prices from statistical model forecasts.
            </p>

            <SmartPromptBar onSelectPrompt={(q) => void sendQuestion(q)} />
          </div>
        ) : (
          messages.map((msg) => {
            const isLatestAssistant = msg.id === lastAssistantId
            const totalMs = msg.meta?.tool_calls?.reduce((sum, t) => sum + t.duration_ms, 0) ?? 0
            const traceOpen = Boolean(openTraceIds[msg.id])

            return (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.24 }}
                className={`flex gap-3.5 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role === 'assistant' && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#00E59B]/30 bg-[#00E59B]/10 text-[#00E59B]">
                    <Bot className="h-4 w-4" />
                  </div>
                )}

                <div
                  className={`max-w-3xl rounded-2xl px-4 py-3.5 text-xs leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[#00E59B] font-semibold whitespace-pre-wrap text-slate-950 shadow-md shadow-[#00E59B]/15'
                      : 'w-full border border-white/[0.08] bg-[#070B14]/90 text-slate-200'
                  }`}
                >
                  {msg.role === 'assistant' &&
                    ((msg.meta?.execution_timeline && msg.meta.execution_timeline.length > 0) ||
                      (msg.meta?.tool_calls && msg.meta.tool_calls.length > 0)) && (
                      <div className="mb-3.5 rounded-xl border border-white/[0.07] bg-[#0B111E] px-3 py-2">
                        <button
                          type="button"
                          onClick={() => toggleTrace(msg.id)}
                          className="flex w-full items-center justify-between text-[11px] font-semibold text-slate-300 hover:text-white"
                        >
                          <span className="inline-flex items-center gap-1.5 text-[#00E59B]">
                            <Cpu className="h-3.5 w-3.5" />
                            Agent Execution Timeline ·{' '}
                            {msg.meta?.tool_calls?.length ?? 0} tool(s) · {totalMs}ms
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
                              className="mt-2.5 space-y-2 overflow-hidden border-t border-white/[0.06] pt-2.5"
                            >
                              {msg.meta?.execution_timeline && msg.meta.execution_timeline.length > 0 && (
                                <ExecutionTimeline steps={msg.meta.execution_timeline} />
                              )}
                              {msg.meta?.tool_calls && msg.meta.tool_calls.length > 0 && (
                                <div className="flex flex-wrap gap-1.5 pt-1">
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
                                </div>
                              )}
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
                    <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] pt-2.5">
                      <span className="text-[10px] text-amber-300/90">
                        {msg.meta?.disclaimer ?? 'Educational research summary · Not investment advice.'}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-slate-500 font-mono-num">{msg.timestamp}</span>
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
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex gap-3.5"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#00E59B]/30 bg-[#00E59B]/10 text-[#00E59B]">
              <Bot className="h-4 w-4 animate-pulse" />
            </div>
            <div className="w-full max-w-3xl rounded-2xl border border-white/[0.08] bg-[#070B14]/90 p-3.5">
              <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold text-[#00E59B]">
                <span>Executing Quant &amp; ML Pipeline...</span>
              </div>
              <ExecutionTimeline steps={IN_FLIGHT_TIMELINE} />
            </div>
          </motion.div>
        )}
      </div>

      {/* Floating Command Input */}
      <form onSubmit={handleSubmit} className="atelier-panel flex items-center gap-2 rounded-full p-1.5 pl-5">
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask StockPilot Quant-AI (e.g. Analyze Infosys for the next 30 days)..."
          className="flex-1 bg-transparent text-sm text-white placeholder-slate-500 focus:outline-none"
        />
        <span className="hidden text-[10px] text-slate-500 sm:inline">Enter ↵</span>
        <motion.button
          type="submit"
          whileTap={{ scale: 0.95 }}
          disabled={loading || !question.trim()}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#00E59B] px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-[#19f0aa] disabled:opacity-40"
        >
          <Send className="h-3.5 w-3.5" />
          Analyze
        </motion.button>
      </form>
    </div>
  )
}
