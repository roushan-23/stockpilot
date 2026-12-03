import { motion } from 'framer-motion'
import { AlertTriangle, ExternalLink, Newspaper, Search } from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { AnimatedNumber } from '../components/AnimatedNumber'
import { getNewsSentiment } from '../services/api'
import type { NewsSentimentResponse, SentimentLabel } from '../types/phase3'

const QUICK_SYMBOLS = ['RELIANCE.NS', 'TCS.NS', 'HDFCBANK.NS', 'INFY.NS', 'ICICIBANK.NS', 'SBIN.NS']

function sentimentBadge(label: SentimentLabel): string {
  if (label === 'positive') return 'bg-[#00B386]/15 text-[#00B386] ring-1 ring-[#00B386]/35'
  if (label === 'negative') return 'bg-rose-500/15 text-rose-400 ring-1 ring-rose-500/35'
  return 'bg-white/[0.08] text-slate-300 ring-1 ring-white/15'
}

export function NewsSentiment({ initialSymbol = 'RELIANCE.NS' }: { initialSymbol?: string } = {}) {
  const safeInit = initialSymbol.startsWith('^') ? 'RELIANCE.NS' : initialSymbol
  const [symbolInput, setSymbolInput] = useState(safeInit)
  const [activeSymbol, setActiveSymbol] = useState(safeInit)
  const [data, setData] = useState<NewsSentimentResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadNews = useCallback(async (sym: string) => {
    setLoading(true)
    setError(null)
    try {
      const res = await getNewsSentiment(sym)
      setData(res)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load financial news.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadNews(activeSymbol)
  }, [activeSymbol, loadNews])

  const handleSearch = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = symbolInput.trim().toUpperCase()
    if (!trimmed) return
    const normalized = trimmed.includes('.') || trimmed.startsWith('^') ? trimmed : `${trimmed}.NS`
    setSymbolInput(normalized)
    setActiveSymbol(normalized)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <span className="text-[11px] font-semibold tracking-widest text-[#00B386] uppercase">
            Media Telemetry
          </span>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-white">
            News <span className="font-editorial font-normal italic text-[#00B386]">Sentiment</span>
          </h1>
          <p className="text-xs text-slate-400">
            Financial headlines classified into positive, neutral, and negative polarity scores.
          </p>
        </div>

        <form onSubmit={handleSearch} className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute top-2.5 left-3.5 h-4 w-4 text-slate-500" />
            <input
              type="text"
              value={symbolInput}
              onChange={(e) => setSymbolInput(e.target.value)}
              placeholder="e.g. TCS.NS"
              className="w-56 rounded-full border border-white/10 bg-[#16171E] py-2 pr-3.5 pl-9 text-sm text-white placeholder-slate-500 focus:border-[#00B386] focus:outline-none"
            />
          </div>
          <motion.button
            type="submit"
            whileTap={{ scale: 0.96 }}
            className="rounded-full bg-[#00B386] px-5 py-2 text-sm font-bold text-white hover:bg-[#00C493]"
          >
            Analyze News
          </motion.button>
        </form>
      </div>

      <div className="atelier-panel flex flex-wrap items-center gap-1.5 rounded-2xl p-3">
        {QUICK_SYMBOLS.map((sym) => (
          <button
            key={sym}
            type="button"
            onClick={() => {
              setSymbolInput(sym)
              setActiveSymbol(sym)
            }}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
              activeSymbol === sym
                ? 'bg-[#00B386]/20 text-[#00B386] ring-1 ring-[#00B386]/40'
                : 'bg-white/[0.04] text-slate-400 hover:text-white'
            }`}
          >
            {sym.replace('.NS', '')}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="atelier-panel flex h-64 items-center justify-center rounded-2xl">
          <Newspaper className="h-7 w-7 animate-pulse text-[#00B386]" />
        </div>
      ) : error ? (
        <div className="atelier-panel rounded-2xl border-rose-500/30 p-6 text-center">
          <AlertTriangle className="mx-auto h-7 w-7 text-rose-400" />
          <p className="mt-2 text-sm text-rose-200">{error}</p>
        </div>
      ) : (
        data && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="atelier-panel rounded-2xl p-4">
                <span className="text-xs text-slate-400">Overall Sentiment</span>
                <div className="mt-2 flex items-center gap-2.5">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold uppercase ${sentimentBadge(
                      data.overall_sentiment,
                    )}`}
                  >
                    {data.overall_sentiment}
                  </span>
                  <span className="text-sm font-semibold text-white font-mono-num">
                    {data.average_score >= 0 ? '+' : ''}
                    {data.average_score.toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="atelier-panel rounded-2xl p-4">
                <span className="text-xs text-slate-400">Positive Articles</span>
                <div className="mt-2 text-2xl font-bold text-[#00B386]">
                  <AnimatedNumber value={data.positive_count} decimals={0} />
                </div>
              </div>

              <div className="atelier-panel rounded-2xl p-4">
                <span className="text-xs text-slate-400">Neutral Articles</span>
                <div className="mt-2 text-2xl font-bold text-slate-200">
                  <AnimatedNumber value={data.neutral_count} decimals={0} />
                </div>
              </div>

              <div className="atelier-panel rounded-2xl p-4">
                <span className="text-xs text-slate-400">Negative Articles</span>
                <div className="mt-2 text-2xl font-bold text-rose-400">
                  <AnimatedNumber value={data.negative_count} decimals={0} />
                </div>
              </div>
            </div>

            <div className="atelier-panel rounded-2xl p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-bold text-white">
                  {data.name} ({data.symbol}) — Headlines
                </h2>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    data.is_demo_data
                      ? 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30'
                      : 'bg-[#00B386]/15 text-[#00B386] ring-1 ring-[#00B386]/30'
                  }`}
                >
                  {data.is_demo_data ? 'DEMO DATA' : data.data_source}
                </span>
              </div>

              <div className="space-y-3">
                {data.articles.map((article, idx) => (
                  <motion.div
                    key={`${article.url}-${idx}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(idx * 0.04, 0.3) }}
                    className="rounded-xl border border-white/[0.07] bg-[#0D0E12]/80 p-4 transition-colors hover:border-white/15"
                  >
                    <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
                      <a
                        href={article.url}
                        target="_blank"
                        rel="noreferrer"
                        className="group flex items-start gap-1.5 text-sm font-semibold text-white hover:text-[#00B386]"
                      >
                        <span>{article.title}</span>
                        <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0 opacity-60 group-hover:opacity-100" />
                      </a>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${sentimentBadge(
                          article.sentiment,
                        )}`}
                      >
                        {article.sentiment} ({article.score >= 0 ? '+' : ''}
                        {article.score.toFixed(2)})
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-slate-400">{article.summary}</p>
                    <div className="mt-2.5 flex items-center gap-3 text-[11px] text-slate-500">
                      <span>{article.source}</span>
                      <span>•</span>
                      <span>{new Date(article.published_at).toLocaleString('en-IN')}</span>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </>
        )
      )}
    </div>
  )
}
