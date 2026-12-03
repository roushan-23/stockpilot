import { AnimatePresence, motion } from 'framer-motion'
import {
  Bot,
  Brain,
  Check,
  ChevronDown,
  Copy,
  Cpu,
  Download,
  History,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  ShieldCheck,
  Terminal,
  Trash2,
  User as UserIcon,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { AIInlineArtifacts } from '../components/AIInlineArtifacts'
import { ExecutionTimeline, IN_FLIGHT_TIMELINE } from '../components/ExecutionTimeline'
import { SmartPromptBar } from '../components/SmartPromptBar'
import { StreamingMarkdown } from '../components/StreamingMarkdown'
import { askStockAnalystStream } from '../services/api'
import type { AnalystChatResponse, ExecutionStepRecord } from '../types/phase3'

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
  meta?: AnalystChatResponse
}

interface ResearchSession {
  id: string
  title: string
  updatedAt: string
  activeSymbol: string | null
  messages: ChatMessage[]
}

const STORAGE_KEY = 'stockpilot_ai_sessions_v1'

function loadStoredSessions(): ResearchSession[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as ResearchSession[]
    return Array.isArray(parsed) ? parsed.slice(0, 15) : []
  } catch {
    return []
  }
}

interface AIAnalystProps {
  queuedPrompt?: string | null
  onConsumeQueuedPrompt?: () => void
  onNavigateStock?: (symbol: string, tabId: string) => void
}

export function AIAnalyst({
  queuedPrompt,
  onConsumeQueuedPrompt,
  onNavigateStock,
}: AIAnalystProps = {}) {
  const [sessions, setSessions] = useState<ResearchSession[]>(() => loadStoredSessions())
  const [activeSessionId, setActiveSessionId] = useState<string>(() => `sess-${Date.now()}`)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [contextSymbol, setContextSymbol] = useState<string | null>(null)
  const [memoryEnabled, setMemoryEnabled] = useState<boolean>(true)
  const [historyOpen, setHistoryOpen] = useState<boolean>(false)
  const [question, setQuestion] = useState('')
  const [liveTimeline, setLiveTimeline] = useState<ExecutionStepRecord[]>(IN_FLIGHT_TIMELINE)
  const [listening, setListening] = useState(false)
  const [loading, setLoading] = useState(false)
  const [openTraceIds, setOpenTraceIds] = useState<Record<string, boolean>>({})
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const scrollRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, loading])

  // Persist active conversation to localStorage whenever messages update
  useEffect(() => {
    if (messages.length === 0) return
    const firstUser = messages.find((m) => m.role === 'user')?.content ?? 'Research Session'
    const title = firstUser.length > 48 ? `${firstUser.slice(0, 48)}…` : firstUser

    setSessions((prev) => {
      const updatedSession: ResearchSession = {
        id: activeSessionId,
        title,
        updatedAt: new Date().toISOString(),
        activeSymbol: contextSymbol,
        messages,
      }
      const others = prev.filter((s) => s.id !== activeSessionId)
      const next = [updatedSession, ...others].slice(0, 15)
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      } catch {
        // Ignore storage quota errors
      }
      return next
    })
  }, [messages, activeSessionId, contextSymbol])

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
    const historyPayload = memoryEnabled
      ? messages.slice(-6).map((m) => ({ role: m.role, content: m.content }))
      : []
    const symbolArg = memoryEnabled && contextSymbol ? contextSymbol : 'AUTO'

    setMessages((prev) => [...prev, userMsg])
    setQuestion('')
    setLiveTimeline(IN_FLIGHT_TIMELINE)
    setLoading(true)

    try {
      const res = await askStockAnalystStream(symbolArg, trimmed, historyPayload, (steps) => {
        setLiveTimeline(steps)
      })
      const msgId = `a-${Date.now()}`
      if (res.symbol) {
        setContextSymbol(res.symbol)
      }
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

  const handleNewSession = () => {
    setActiveSessionId(`sess-${Date.now()}`)
    setMessages([])
    setContextSymbol(null)
    setHistoryOpen(false)
  }

  const handleLoadSession = (sess: ResearchSession) => {
    setActiveSessionId(sess.id)
    setMessages(sess.messages)
    setContextSymbol(sess.activeSymbol)
    setHistoryOpen(false)
  }

  const handleDeleteSession = (sessId: string) => {
    setSessions((prev) => {
      const next = prev.filter((s) => s.id !== sessId)
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      } catch {
        // Ignore
      }
      return next
    })
    if (sessId === activeSessionId) {
      handleNewSession()
    }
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
  const lastQueuedPromptRef = useRef<string | null>(null)

  useEffect(() => {
    if (!queuedPrompt || lastQueuedPromptRef.current === queuedPrompt) return
    lastQueuedPromptRef.current = queuedPrompt
    onConsumeQueuedPrompt?.()
    void sendQuestion(queuedPrompt)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queuedPrompt])

  return (
    <div className="mx-auto flex h-[calc(100vh-8.75rem)] min-h-[460px] max-w-5xl flex-col gap-3.5">
      {/* AI Research Workspace Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#00B386]/30 bg-[#00B386]/10 text-[#00B386]">
            <Terminal className="h-4 w-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold text-white">StockPilot Quant-AI</span>
              <span className="rounded-md border border-[#00B386]/25 bg-[#00B386]/10 px-2 py-0.5 text-[10px] font-semibold text-[#00B386]">
                Research Desk
              </span>
              <span className="hidden items-center gap-1 rounded-md border border-white/10 bg-[#14151B] px-2 py-0.5 text-[10px] text-slate-300 sm:inline-flex">
                <ShieldCheck className="h-3 w-3 text-[#00B386]" />
                Non-Advice · Grounded Telemetry
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Multi-tool NSE/BSE analysis, ML forecasting &amp; risk intelligence
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Context & Memory Controls */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => setMemoryEnabled((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
              memoryEnabled
                ? 'border-[#00B386]/35 bg-[#00B386]/10 text-[#00B386]'
                : 'border-white/10 bg-[#14151B] text-slate-400'
            }`}
            title="Toggle multi-turn conversational memory"
          >
            <Brain className="h-3.5 w-3.5" />
            Memory: {memoryEnabled ? 'On' : 'Off'}
          </motion.button>

          {memoryEnabled && contextSymbol && (
            <span className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#14151B] px-2.5 py-1 text-[11px] font-mono-num text-slate-200">
              {contextSymbol}
              <button
                type="button"
                onClick={() => setContextSymbol(null)}
                className="rounded p-0.5 text-slate-400 hover:text-white"
                aria-label="Clear active symbol context"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          )}

          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => setHistoryOpen((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
              historyOpen
                ? 'border-[#00B386]/35 bg-[#00B386]/10 text-[#00B386]'
                : 'border-white/10 bg-[#14151B] text-slate-300 hover:text-white'
            }`}
          >
            <History className="h-3.5 w-3.5" />
            History ({sessions.length})
          </motion.button>

          {messages.length > 0 && (
            <>
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={handleExportReport}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#16171E] px-3 py-1.5 text-xs font-semibold text-slate-300 hover:border-[#00B386]/40 hover:text-[#00B386]"
              >
                <Download className="h-3.5 w-3.5" />
                Export
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={handleNewSession}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#00B386]/15 px-3 py-1.5 text-xs font-semibold text-[#00B386] ring-1 ring-[#00B386]/35 hover:bg-[#00B386]/25"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                New Session
              </motion.button>
            </>
          )}
        </div>
      </div>

      {/* Collapsible Conversation History Drawer */}
      <AnimatePresence>
        {historyOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="atelier-panel overflow-hidden rounded-2xl p-4"
          >
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-xs font-bold text-white">Saved Research Sessions</span>
              <button
                type="button"
                onClick={() => setHistoryOpen(false)}
                className="rounded p-1 text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {sessions.length === 0 ? (
              <p className="py-3 text-center text-xs text-slate-400">
                No saved research sessions yet. Ask a question to start one.
              </p>
            ) : (
              <div className="grid max-h-44 grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-2">
                {sessions.map((sess) => (
                  <div
                    key={sess.id}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
                      sess.id === activeSessionId
                        ? 'border-[#00B386]/40 bg-[#00B386]/10'
                        : 'border-white/[0.07] bg-[#0D0E12]/80 hover:border-white/20'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleLoadSession(sess)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="truncate font-semibold text-white">{sess.title}</div>
                      <div className="text-[10px] text-slate-400">
                        {sess.messages.length} msgs · {new Date(sess.updatedAt).toLocaleDateString('en-IN')}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSession(sess.id)}
                      className="rounded p-1 text-slate-400 hover:bg-rose-500/15 hover:text-rose-400"
                      aria-label="Delete session"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Conversation Canvas */}
      <div ref={scrollRef} className="atelier-panel flex-1 space-y-6 overflow-y-auto rounded-2xl p-5 sm:p-6">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center py-4 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#00B386]/30 bg-[#00B386]/10 text-[#00B386]">
              <Bot className="h-6 w-6" />
            </div>
            <h2 className="mt-3.5 font-display text-xl font-bold tracking-tight text-white">
              StockPilot <span className="text-[#00B386]">Quant-AI</span>
            </h2>
            <p className="mt-1.5 mb-5 max-w-lg text-xs leading-relaxed text-slate-400">
              Select a research workflow or enter a query below. All outputs separate live market prices from statistical model forecasts.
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
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#00B386]/30 bg-[#00B386]/10 text-[#00B386]">
                    <Bot className="h-4 w-4" />
                  </div>
                )}

                <div
                  className={`max-w-3xl rounded-2xl px-4 py-3.5 text-xs leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[#00B386] font-semibold whitespace-pre-wrap text-white shadow-md shadow-[#00B386]/15'
                      : 'w-full border border-white/[0.08] bg-[#0D0E12]/90 text-slate-200'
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
                          <span className="inline-flex items-center gap-1.5 text-[#00B386]">
                            <Cpu className="h-3.5 w-3.5" />
                            Agent Execution Timeline · {msg.meta?.tool_calls?.length ?? 0} tool(s) · {totalMs}ms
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
                                      className="inline-flex items-center gap-1.5 rounded-full border border-[#00B386]/25 bg-[#00B386]/10 px-2.5 py-0.5 text-[10px] font-mono-num text-[#00B386]"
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
                    <AIInlineArtifacts
                      metrics={msg.meta.key_metrics}
                      symbol={msg.meta.symbol}
                      onNavigateStock={onNavigateStock}
                    />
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
                              <Check className="h-3 w-3 text-[#00B386]" />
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
                            className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] text-slate-300 transition-colors hover:border-[#00B386]/40 hover:text-[#00B386]"
                          >
                            {fp}
                          </button>
                        ))}
                      </div>
                    )}
                </div>

                {msg.role === 'user' && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#16171E] text-slate-300">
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
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#00B386]/30 bg-[#00B386]/10 text-[#00B386]">
              <Bot className="h-4 w-4 animate-pulse" />
            </div>
            <div className="w-full max-w-3xl rounded-2xl border border-white/[0.08] bg-[#0D0E12]/90 p-3.5">
              <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold text-[#00B386]">
                <span>Executing Quant &amp; ML Pipeline (Live Stream)...</span>
              </div>
              <ExecutionTimeline steps={liveTimeline} />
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
        <button
          type="button"
          onClick={() => {
            const SR =
              (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
                .SpeechRecognition ||
              (window as unknown as { webkitSpeechRecognition?: new () => unknown })
                .webkitSpeechRecognition
            if (!SR || listening) {
              setListening(false)
              return
            }
            const rec = new SR() as {
              lang: string
              interimResults: boolean
              onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
              onend: (() => void) | null
              onerror: (() => void) | null
              start: () => void
            }
            rec.lang = 'en-IN'
            rec.interimResults = false
            setListening(true)
            rec.onresult = (ev) => {
              const text = ev.results?.[0]?.[0]?.transcript
              if (text) setQuestion((prev) => (prev ? `${prev} ${text}` : text))
            }
            rec.onend = () => setListening(false)
            rec.onerror = () => setListening(false)
            rec.start()
          }}
          title={listening ? 'Listening...' : 'Voice input'}
          aria-label="Voice input"
          className={`rounded-full border p-2 transition-colors ${
            listening
              ? 'border-rose-500/50 bg-rose-500/15 text-rose-500'
              : 'border-[var(--sp-border)] bg-[var(--sp-surface-muted)] text-[var(--sp-text-muted)] hover:border-[#00B386]/50 hover:text-[#00B386]'
          }`}
        >
          {listening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
        </button>
        <motion.button
          type="submit"
          whileTap={{ scale: 0.95 }}
          disabled={loading || !question.trim()}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#00B386] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#00C493] disabled:opacity-40"
        >
          <Send className="h-3.5 w-3.5" />
          Analyze
        </motion.button>
      </form>
    </div>
  )
}
