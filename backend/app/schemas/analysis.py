"""Pydantic schemas for AI Stock Prediction and Buy/Sell/Hold Technical Analysis."""

from typing import List, Literal, Optional

from pydantic import BaseModel, Field

ModelType = Literal["random_forest", "xgboost", "lstm"]
HorizonDays = Literal[7, 15, 30]


class ModelMetricsSummary(BaseModel):
    """Out-of-sample evaluation metrics on the chronological test split."""

    mae: float
    rmse: float
    mape: float
    train_samples: int
    val_samples: int
    test_samples: int


class ForecastPoint(BaseModel):
    """Single future forecast point (strictly separated from real prices)."""

    date: str
    predicted_price: float
    confidence_lower: float
    confidence_upper: float
    is_forecast: bool = True


class TestComparisonPoint(BaseModel):
    """Predicted vs. actual close price on the chronological test split."""

    date: str
    actual_price: float
    predicted_price: float


class StockPredictionResponse(BaseModel):
    """Complete AI Stock Prediction response."""

    symbol: str
    name: str
    model: ModelType
    model_label: str
    horizon_days: int
    current_price: float
    predicted_end_price: float
    expected_change_percent: float
    confidence_score: float = Field(ge=0.0, le=100.0)
    is_demo_data: bool = False
    data_source: str
    metrics: ModelMetricsSummary
    historical_tail: List[TestComparisonPoint]
    test_comparison: List[TestComparisonPoint]
    forecast: List[ForecastPoint]
    limitations: List[str]
    disclaimer: str


class IndicatorSignalDetail(BaseModel):
    """Explainable individual indicator contribution."""

    indicator: str
    value: str
    signal: Literal["BUY", "SELL", "HOLD"]
    explanation: str


class TechnicalChartPoint(BaseModel):
    """Historical price & indicator series point for interactive technical charts."""

    date: str
    close: float
    sma_short: Optional[float] = None
    sma_long: Optional[float] = None
    ema_short: Optional[float] = None
    bb_upper: Optional[float] = None
    bb_lower: Optional[float] = None
    volume: int = 0


class TechnicalAnalysisResponse(BaseModel):
    """Buy/Sell/Hold analytical breakdown using RSI, MACD, MAs, Bollinger, ATR, Stoch, OBV, VWAP & S/R."""

    symbol: str
    name: str
    current_price: float
    overall_signal: Literal["BUY", "SELL", "HOLD"]
    signal_score: float = Field(description="Aggregate score from -100 (strong sell) to +100 (strong buy)")
    confidence_percent: float
    rsi_14: float
    macd: float
    macd_signal: float
    macd_histogram: float
    sma_20: float
    sma_50: float
    ema_20: float
    volume_ratio: float
    bollinger_upper: Optional[float] = None
    bollinger_middle: Optional[float] = None
    bollinger_lower: Optional[float] = None
    atr_14: Optional[float] = None
    stochastic_k: Optional[float] = None
    stochastic_d: Optional[float] = None
    obv: Optional[float] = None
    vwap: Optional[float] = None
    support_level: Optional[float] = None
    resistance_level: Optional[float] = None
    chart_series: List[TechnicalChartPoint] = Field(default_factory=list)
    is_demo_data: bool = False
    data_source: str
    indicators: List[IndicatorSignalDetail]
    disclaimer: str


class FundamentalMetricItem(BaseModel):
    """Single fundamental metric with availability, value, and plain-language explanation."""

    key: str
    label: str
    value: Optional[float] = None
    formatted_value: str
    available: bool
    explanation: str


class FundamentalAnalysisResponse(BaseModel):
    """Fundamental research payload sourced from Yahoo Finance without fabricated values."""

    symbol: str
    name: str
    sector: Optional[str] = None
    industry: Optional[str] = None
    currency: str = "INR"
    current_price: Optional[float] = None
    reporting_period: Optional[str] = None
    data_source: str
    last_updated: str
    unavailable_count: int = 0
    metrics: List[FundamentalMetricItem]
    disclaimer: str
