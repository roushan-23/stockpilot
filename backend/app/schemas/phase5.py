"""Pydantic schemas for Stock Comparison and Risk Analysis."""

from typing import Dict, List, Literal, Optional

from pydantic import BaseModel


class StockComparisonItem(BaseModel):
    """Fundamental and performance metrics for one compared stock."""

    symbol: str
    name: str
    sector: str
    current_price: float
    market_cap_cr: Optional[float] = None
    pe_ratio: Optional[float] = None
    revenue_cr: Optional[float] = None
    net_profit_cr: Optional[float] = None
    return_1y_percent: float
    volatility_percent: Optional[float] = None
    avg_volume: Optional[int] = None
    rsi_14: Optional[float] = None
    is_demo_data: bool = False


class NormalizedComparisonPoint(BaseModel):
    """Normalized (base=100) performance point across compared symbols."""

    date: str
    values: Dict[str, float]


class StockComparisonResponse(BaseModel):
    """Multi-stock comparison response."""

    symbols: List[str]
    stocks: List[StockComparisonItem]
    normalized_series: List[NormalizedComparisonPoint]
    is_demo_data: bool = False
    data_source: str


class DrawdownPoint(BaseModel):
    """Single historical drawdown & rolling volatility observation."""

    date: str
    drawdown_percent: float
    rolling_vol_percent: float


class RiskRuleEvaluation(BaseModel):
    """Transparent rule explaining why Low/Medium/High risk was assigned."""

    rule: str
    observed: str
    threshold: str


class RiskAnalysisResponse(BaseModel):
    """Complete risk profile for a stock."""

    symbol: str
    name: str
    current_price: float
    annualized_volatility_percent: float
    max_drawdown_percent: float
    var_95_daily_percent: float
    annualized_return_percent: float
    risk_category: Literal["Low", "Medium", "High"]
    rules_evaluated: List[RiskRuleEvaluation]
    drawdown_series: List[DrawdownPoint]
    is_demo_data: bool = False
    data_source: str
