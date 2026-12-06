"""Pydantic schemas for Stock Screener, Watchlist & Alerts, and Market Heatmap."""

from typing import List, Literal, Optional

from pydantic import BaseModel, Field


class ScreenerStockItem(BaseModel):
    """Single stock row returned by the Stock Screener."""

    symbol: str
    name: str
    sector: str
    price: float
    change_percent: float
    volume: int
    market_cap_cr: Optional[float] = None
    pe_ratio: Optional[float] = None
    is_demo_data: bool = False


class ScreenerResponse(BaseModel):
    """Filtered & paginated Stock Screener results."""

    count: int
    total_count: int = 0
    page: int = 1
    page_size: int = 50
    total_pages: int = 1
    sectors: List[str]
    stocks: List[ScreenerStockItem]
    is_demo_data: bool = False


class WatchlistAddRequest(BaseModel):
    """Add a stock to the user's watchlist."""

    symbol: str = Field(min_length=2, max_length=32)
    notes: Optional[str] = Field(default=None, max_length=255)


class WatchlistItemView(BaseModel):
    """Enriched watchlist entry with live price."""

    symbol: str
    name: str
    sector: str
    price: float
    change_percent: float
    notes: Optional[str] = None


class AlertCreateRequest(BaseModel):
    """Create a price alert for a stock."""

    symbol: str = Field(min_length=2, max_length=32)
    condition: Literal["ABOVE", "BELOW"]
    target_price: float = Field(gt=0)


class AlertView(BaseModel):
    """User-configured price alert with live trigger status."""

    id: int
    symbol: str
    condition: Literal["ABOVE", "BELOW"]
    target_price: float
    current_price: float
    is_triggered: bool
    created_at: str


class HeatmapStockTile(BaseModel):
    """Individual stock tile inside a sector heatmap."""

    symbol: str
    name: str
    price: float
    change_percent: float
    market_cap_cr: float


class HeatmapSectorGroup(BaseModel):
    """Sector-level aggregation for the Market Heatmap."""

    sector: str
    avg_change_percent: float
    stocks: List[HeatmapStockTile]


class MarketHeatmapResponse(BaseModel):
    """Sector-wise Market Heatmap response."""

    sectors: List[HeatmapSectorGroup]
    is_demo_data: bool = False
    data_source: str
