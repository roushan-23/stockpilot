"""Pydantic schemas for News Sentiment Analysis and AI Stock Analyst."""

from typing import List, Literal, Optional

from pydantic import BaseModel, Field

SentimentLabel = Literal["positive", "negative", "neutral"]


class NewsSentimentItem(BaseModel):
    """Single financial news article with sentiment classification."""

    title: str
    source: str
    url: str
    published_at: str
    summary: str
    sentiment: SentimentLabel
    score: float = Field(ge=-1.0, le=1.0)
    is_demo_data: bool = False


class NewsSentimentResponse(BaseModel):
    """Aggregate news sentiment report for a stock or the Indian market."""

    symbol: str
    name: str
    overall_sentiment: SentimentLabel
    average_score: float
    positive_count: int
    neutral_count: int
    negative_count: int
    is_demo_data: bool = False
    data_source: str
    articles: List[NewsSentimentItem]


class ChatHistoryMessage(BaseModel):
    """Prior conversation turn for contextual follow-up resolution."""

    role: Literal["user", "assistant"]
    content: str = Field(max_length=2000)


class AnalystChatRequest(BaseModel):
    """Conversational AI Stock Analyst request."""

    symbol: str = Field(default="AUTO", max_length=32)
    question: str = Field(min_length=2, max_length=1000)
    history: List[ChatHistoryMessage] = Field(default_factory=list)


class AIToolCallRecord(BaseModel):
    """Telemetry for a function/tool invoked by the AI Stock Analyst."""

    function_name: str
    arguments: dict
    duration_ms: int
    summary: str


class ExecutionStepRecord(BaseModel):
    """Actual status of each stage in the AI agent execution pipeline."""

    step_id: str
    label: str
    status: Literal["success", "failed", "skipped", "running"]
    duration_ms: int = 0
    detail: str = ""


class AnalystChatResponse(BaseModel):
    """AI Stock Analyst response with execution timeline, tool trace, metrics, follow-ups, and disclaimer."""

    symbol: str
    name: str
    answer: str
    key_metrics: dict
    sentiment_summary: Optional[str] = None
    tool_calls: List[AIToolCallRecord] = Field(default_factory=list)
    execution_timeline: List[ExecutionStepRecord] = Field(default_factory=list)
    follow_up_prompts: List[str] = Field(default_factory=list)
    engine_mode: str = "StockPilot Quant-AI"
    disclaimer: str
