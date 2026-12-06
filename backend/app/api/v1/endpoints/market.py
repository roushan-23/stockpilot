"""Market Dashboard API endpoints."""

import asyncio
import json

from fastapi import APIRouter, HTTPException, Query, Request
from fastapi.responses import StreamingResponse

from app.schemas.market import MarketOverviewResponse, StockHistoryResponse, TimeframeLiteral
from app.services.market_data import (
    TRACKED_NSE_STOCKS,
    get_market_overview,
    get_stock_history,
    get_stock_quote_detail,
    search_symbols,
    validate_symbol,
)
from app.services.phase6_service import EXTRA_FUNDAMENTALS as FUNDAMENTALS

router = APIRouter(prefix="/market", tags=["Market Dashboard"])


@router.get("/overview", response_model=MarketOverviewResponse)
def read_market_overview(
    request: Request,
    refresh: bool = Query(default=False, description="Bypass short-term cache and fetch fresh quotes"),
) -> MarketOverviewResponse:
    """Return Indian market indices (NIFTY 50, SENSEX), top gainers, and top losers."""
    return get_market_overview(force_refresh=refresh)


@router.get("/stream")
async def stream_market_ticks(
    request: Request,
    interval_sec: float = Query(default=5.0, ge=2.0, le=60.0),
    max_events: int = Query(default=0, ge=0, description="0 for continuous stream; >0 for bounded test"),
) -> StreamingResponse:
    """Periodic SSE market snapshot stream backed by cached Yahoo Finance polling (non-exchange feed)."""

    async def _tick_generator():
        sent = 0
        while True:
            if await request.is_disconnected():
                break
            overview = get_market_overview(force_refresh=False)
            payload = overview.model_dump()
            payload["stream_mode"] = "cached_yfinance_poll"
            payload["feed_note"] = "Periodic Yahoo Finance poll (delayed/non-exchange feed)"
            yield f"data: {json.dumps(payload)}\n\n"
            sent += 1
            if max_events > 0 and sent >= max_events:
                break
            await asyncio.sleep(interval_sec)

    return StreamingResponse(_tick_generator(), media_type="text/event-stream")


@router.get("/search")
def search_market_symbols(
    q: str = Query(default="", min_length=0, max_length=64, description="Search symbol, name, or sector"),
) -> dict:
    """Server-side search across indices and tracked NSE stocks."""
    return search_symbols(q)


@router.get("/quote/{symbol}")
def read_stock_quote(symbol: str) -> dict:
    """Return a stock quote with price, day range, and fundamentals."""
    try:
        detail = get_stock_quote_detail(symbol, FUNDAMENTALS)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    if detail is None:
        raise HTTPException(status_code=404, detail=f"Quote unavailable for {symbol.strip().upper()}.")
    return detail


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
    try:
        clean = validate_symbol(symbol)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return get_stock_history(symbol=clean, timeframe=timeframe)
