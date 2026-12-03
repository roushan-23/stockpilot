import { motion } from 'framer-motion'
import { AlertCircle, CheckCircle2, Loader2, MinusCircle } from 'lucide-react'
import type { ExecutionStepRecord } from '../types/phase3'

export const IN_FLIGHT_TIMELINE: ExecutionStepRecord[] = [
  { step_id: 'understand', label: 'Understanding user request', status: 'running', duration_ms: 0, detail: 'Parsing query intent' },
  { step_id: 'resolve_symbols', label: 'Resolving stock symbols', status: 'running', duration_ms: 0, detail: 'Matching NSE/BSE tickers' },
  { step_id: 'fetch_market_data', label: 'Fetching market data', status: 'running', duration_ms: 0, detail: 'Waiting for tool dispatch' },
  { step_id: 'technical_analysis', label: 'Running technical analysis', status: 'running', duration_ms: 0, detail: 'Pending' },
  { step_id: 'ml_models', label: 'Executing ML models', status: 'running', duration_ms: 0, detail: 'Pending' },
  { step_id: 'news_sentiment', label: 'Analyzing news sentiment', status: 'running', duration_ms: 0, detail: 'Pending' },
  { step_id: 'financial_risk', label: 'Evaluating financial risk', status: 'running', duration_ms: 0, detail: 'Pending' },
  { step_id: 'generate_response', label: 'Generating final response', status: 'running', duration_ms: 0, detail: 'Pending' },
]

function StatusIcon({ status }: { status: ExecutionStepRecord['status'] }) {
  if (status === 'success') return <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#2563EB]" />
  if (status === 'failed') return <AlertCircle className="h-3.5 w-3.5 shrink-0 text-rose-400" />
  if (status === 'running') return <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#2563EB]" />
  return <MinusCircle className="h-3.5 w-3.5 shrink-0 text-slate-600" />
}

function statusPill(status: ExecutionStepRecord['status']): string {
  if (status === 'success') return 'bg-[#2563EB]/15 text-[#2563EB]'
  if (status === 'failed') return 'bg-rose-500/15 text-rose-400'
  if (status === 'running') return 'bg-sky-500/15 text-sky-300'
  return 'bg-white/[0.04] text-slate-500'
}

export function ExecutionTimeline({ steps }: { steps: ExecutionStepRecord[] }) {
  return (
    <div className="space-y-1.5">
      {steps.map((step, idx) => (
        <motion.div
          key={step.step_id}
          initial={{ opacity: 0, x: -6 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.18, delay: idx * 0.03 }}
          className="flex items-center justify-between gap-3 rounded-lg border border-white/[0.05] bg-[#0D0E12]/70 px-2.5 py-1.5 text-[11px]"
        >
          <div className="flex min-w-0 items-center gap-2">
            <StatusIcon status={step.status} />
            <span
              className={`font-medium ${
                step.status === 'skipped' ? 'text-slate-500' : 'text-slate-200'
              }`}
            >
              {step.label}
            </span>
            {step.detail && (
              <span className="hidden truncate text-[10px] text-slate-400 sm:inline">
                — {step.detail}
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {step.duration_ms > 0 && (
              <span className="text-[10px] text-slate-500 font-mono-num">{step.duration_ms}ms</span>
            )}
            <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase ${statusPill(step.status)}`}>
              {step.status}
            </span>
          </div>
        </motion.div>
      ))}
    </div>
  )
}
