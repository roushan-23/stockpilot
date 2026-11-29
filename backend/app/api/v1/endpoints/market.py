"""Market Dashboard API endpoints."""

from fastapi import APIRouter, HTTPException, Query, Request

from app.schemas.market import MarketOverviewResponse, StockHistoryResponse, TimeframeLiteral
from app.services.market_data import TRACKED_NSE_STOCKS, get_market_overview, get_stock_history

router = APIRouter(prefix="/market", tags=["Market Dashboard"])


@router.get("/overview", response_model=MarketOverviewResponse)
def read_market_overview(
    request: Request,
    refresh: bool = Query(default=False, description="Bypass short-term cache and fetch fresh quotes"),
) -> MarketOverviewResponse:
    """Return Indian market indices (NIFTY 50, SENSEX), top gainers, and top losers."""
    return get_market_overview(force_refresh=refresh)


@router.get("/stocks")
def list_tracked_stocks() -> dict:
    """Return the list of default tracked NSE stocks."""
    return {
        "exchange": "NSE",
        "count": len(TRACKED_NSE_STOCKS),
        "stocks": [
            {"symbol": s["symbol"], "name": s["name"], "sector": s["sector"]}
            for s in TRACKED_NSE_STOCKS
        ],
    }


@router.get("/stocks/{symbol}/history", response_model=StockHistoryResponse)
def read_stock_history(
    symbol: str,
    timeframe: TimeframeLiteral = Query(default="1M", description="Chart timeframe"),
) -> StockHistoryResponse:
    """Return daily OHLCV history for an NSE/BSE stock or index symbol."""
    if not symbol or len(symbol) > 32:
        raise HTTPException(status_code=400, detail="Invalid stock symbol.")
    return get_stock_history(symbol=symbol, timeframe=timeframe)
