"""Pydantic schemas for Market Dashboard APIs."""

from typing import List, Literal, Optional

from pydantic import BaseModel, Field


class IndexQuote(BaseModel):
    """Market index summary (e.g. NIFTY 50, SENSEX)."""

    symbol: str
    name: str
    exchange: str
    price: float
    change: float
    change_percent: float
    previous_close: float
    day_high: Optional[float] = None
    day_low: Optional[float] = None
    volume: Optional[int] = None
    sparkline: List[float] = Field(default_factory=list)
    is_demo_data: bool = False


class StockMover(BaseModel):
    """Stock quote used in Top Gainers / Top Losers / Watchlists."""

    symbol: str
    name: str
    sector: str
    exchange: str = "NSE"
    price: float
    change: float
    change_percent: float
    volume: int
    day_high: Optional[float] = None
    day_low: Optional[float] = None
    sparkline: List[float] = Field(default_factory=list)
    is_demo_data: bool = False


class HistoricalBar(BaseModel):
    """Single daily OHLCV bar."""

    date: str
    open: float
    high: float
    low: float
    close: float
    volume: int


class StockHistoryResponse(BaseModel):
    """Historical OHLCV response for a symbol."""

    symbol: str
    name: str
    timeframe: str
    currency: str = "INR"
    is_demo_data: bool = False
    is_cached: bool = False
    cache_status: Literal["retrieved", "cached", "demo", "unavailable"] = "retrieved"
    data_source: str = Field(description="Data provider name or DEMO DATA")
    last_updated: Optional[str] = None
    bars: List[HistoricalBar]


class MarketOverviewResponse(BaseModel):
    """Complete Phase 1 Market Dashboard payload."""

    indices: List[IndexQuote]
    top_gainers: List[StockMover]
    top_losers: List[StockMover]
    tracked_stocks: List[StockMover]
    is_demo_data: bool = False
    is_cached: bool = False
    cache_status: Literal["retrieved", "cached", "demo", "unavailable"] = "retrieved"
    data_source: str
    last_updated: str


TimeframeLiteral = Literal["1W", "1M", "3M", "6M", "1Y"]
