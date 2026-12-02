import { motion } from 'framer-motion'
import { ExternalLink } from 'lucide-react'

export interface NewsArticleItem {
  title: string
  source: string
  url: string
  published_at: string
  sentiment: 'positive' | 'negative' | 'neutral'
  score: number
}

export interface NewsCardData {
  symbol: string
  overall_sentiment: 'positive' | 'negative' | 'neutral'
  average_score: number
  counts: { positive: number; neutral: number; negative: number }
  articles?: NewsArticleItem[]
  data_source?: string
  is_demo_data?: boolean
}

export function NewsSentimentCard({ data }: { data: NewsCardData }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-xl border border-white/10 bg-[#0A1322] p-3.5 sm:col-span-2"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
            News Sentiment ({data.symbol})
          </span>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
              data.overall_sentiment === 'positive'
                ? 'bg-[#00E59B]/15 text-[#00E59B]'
                : data.overall_sentiment === 'negative'
                  ? 'bg-rose-500/15 text-rose-400'
                  : 'bg-white/10 text-slate-300'
            }`}
          >
            {data.overall_sentiment} ({data.average_score >= 0 ? '+' : ''}
            {data.average_score.toFixed(2)})
          </span>
        </div>
        <div className="flex items-center gap-2 text-[10px] font-mono-num">
          <span className="text-[#00E59B]">+{data.counts.positive} Pos</span>
          <span className="text-slate-400">{data.counts.neutral} Neu</span>
          <span className="text-rose-400">-{data.counts.negative} Neg</span>
        </div>
      </div>

      {data.articles && data.articles.length > 0 && (
        <div className="mt-2.5 space-y-1.5 border-t border-white/[0.06] pt-2.5">
          {data.articles.slice(0, 3).map((art, i) => (
            <a
              key={`${art.url}-${i}`}
              href={art.url}
              target="_blank"
              rel="noreferrer"
              className="group flex items-start justify-between gap-2 rounded-lg bg-[#06090F]/80 px-2.5 py-2 transition-colors hover:bg-white/[0.04]"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1 text-[11px] font-medium text-slate-200 group-hover:text-[#00E59B]">
                  <span className="truncate">{art.title}</span>
                  <ExternalLink className="h-3 w-3 shrink-0 opacity-60" />
                </div>
                <div className="mt-0.5 text-[10px] text-slate-500">
                  {art.source} · {new Date(art.published_at).toLocaleDateString('en-IN')}
                </div>
              </div>
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase ${
                  art.sentiment === 'positive'
                    ? 'bg-[#00E59B]/15 text-[#00E59B]'
                    : art.sentiment === 'negative'
                      ? 'bg-rose-500/15 text-rose-400'
                      : 'bg-white/10 text-slate-300'
                }`}
              >
                {art.sentiment}
              </span>
            </a>
          ))}
        </div>
      )}
    </motion.div>
  )
}
