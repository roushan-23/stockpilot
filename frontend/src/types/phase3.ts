export type SentimentLabel = 'positive' | 'negative' | 'neutral'

export interface NewsSentimentItem {
  title: string
  source: string
  url: string
  published_at: string
  summary: string
  sentiment: SentimentLabel
  score: number
  is_demo_data: boolean
}

export interface NewsSentimentResponse {
  symbol: string
  name: string
  overall_sentiment: SentimentLabel
  average_score: number
  positive_count: number
  neutral_count: number
  negative_count: number
  is_demo_data: boolean
  data_source: string
  articles: NewsSentimentItem[]
}

export interface AIToolCallRecord {
  function_name: string
  arguments: Record<string, unknown>
  duration_ms: number
  summary: string
}

export interface ExecutionStepRecord {
  step_id: string
  label: string
  status: 'success' | 'failed' | 'skipped' | 'running'
  duration_ms: number
  detail: string
}

export interface AnalystChatResponse {
  symbol: string
  name: string
  answer: string
  key_metrics: Record<string, unknown>
  sentiment_summary: string | null
  tool_calls: AIToolCallRecord[]
  execution_timeline: ExecutionStepRecord[]
  follow_up_prompts: string[]
  engine_mode: string
  disclaimer: string
}
