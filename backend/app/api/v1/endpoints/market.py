"""Market Dashboard API endpoints."""

import asyncio
import json
import random

from fastapi import APIRouter, HTTPException, Query, Request
from fastapi.responses import StreamingResponse

from app.schemas.market import MarketOverviewResponse, StockHistoryResponse, TimeframeLiteral
from app.services.market_data import (
    INDIAN_INDICES,
    TRACKED_NSE_STOCKS,
    get_market_overview,
    get_stock_history,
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
    interval_sec: float = Query(default=4.0, ge=1.0, le=30.0),
    max_events: int = Query(default=0, ge=0, description="0 for continuous stream; >0 for bounded test"),
) -> StreamingResponse:
    """Groww-style live SSE market tick stream for indices and tracked NSE stocks."""

    async def _tick_generator():
        sent = 0
        while True:
            if await request.is_disconnected():
                break
            overview = get_market_overview(force_refresh=False)
            payload = overview.model_dump()
            # Apply tiny realistic bid/ask micro-tick jitter on subsequent ticks so UI ticks smoothly
            if sent > 0:
                for bucket in ("indices", "tracked_stocks", "top_gainers", "top_losers"):
                    for item in payload.get(bucket, []):
                        base = float(item.get("price") or 0.0)
                        prev = float(item.get("previous_close") or base)
                        if base > 0:
                            tick = random.uniform(-0.0008, 0.0008)
                            new_p = round(base * (1 + tick), 2)
                            item["price"] = new_p
                            if prev > 0:
                                chg = round(new_p - prev, 2)
                                item["change"] = chg
                                item["change_percent"] = round((chg / prev) * 100.0, 2)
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
    """Instant Groww-style server-side search across indices and tracked NSE stocks."""
    overview = get_market_overview(force_refresh=False)
    query = q.strip().lower()
    results = []

    for idx in overview.indices:
        if (
            not query
            or query in idx.symbol.lower()
            or query in idx.name.lower()
            or query in idx.exchange.lower()
        ):
            results.append(
                {
                    "kind": "index",
                    "symbol": idx.symbol,
                    "name": idx.name,
                    "sector": idx.exchange,
                    "price": idx.price,
                    "change": idx.change,
                    "change_percent": idx.change_percent,
                    "sparkline": idx.sparkline,
                }
            )

    for stk in overview.tracked_stocks:
        if (
            not query
            or query in stk.symbol.lower()
            or query in stk.name.lower()
            or query in stk.sector.lower()
        ):
            results.append(
                {
                    "kind": "stock",
                    "symbol": stk.symbol,
                    "name": stk.name,
                    "sector": stk.sector,
                    "price": stk.price,
                    "change": stk.change,
                    "change_percent": stk.change_percent,
                    "sparkline": stk.sparkline,
                }
            )

    return {"query": q, "count": len(results), "results": results[:15]}


@router.get("/quote/{symbol}")
def read_stock_quote(symbol: str) -> dict:
    """Return a Groww-style stock quote with live price, day range, and fundamentals."""
    clean = symbol.strip().upper()
    if not clean or len(clean) > 32:
        raise HTTPException(status_code=400, detail="Invalid stock symbol.")

    overview = get_market_overview(force_refresh=False)
    for idx in overview.indices:
        if idx.symbol.upper() == clean:
            return {
                **idx.model_dump(),
                "sector": idx.exchange,
                "market_cap_cr": None,
                "pe_ratio": None,
                "data_source": overview.data_source,
            }

    for stk in overview.tracked_stocks:
        if stk.symbol.upper() == clean:
            fund = FUNDAMENTALS.get(clean, {})
            return {
                **stk.model_dump(),
                "market_cap_cr": fund.get("mcap_cr"),
                "pe_ratio": fund.get("pe"),
                "data_source": overview.data_source,
            }

    # Fallback: look up history if symbol is not in default tracked list
    hist = get_stock_history(symbol=clean, timeframe="1M")
    if not hist.bars:
        raise HTTPException(status_code=404, detail=f"Quote unavailable for {clean}.")
    last = hist.bars[-1]
    prev = hist.bars[-2] if len(hist.bars) >= 2 else last
    chg = round(last.close - prev.close, 2)
    pct = round((chg / prev.close) * 100.0, 2) if prev.close > 0 else 0.0
    fund = FUNDAMENTALS.get(clean, {})
    return {
        "symbol": hist.symbol,
        "name": hist.name,
        "sector": "NSE",
        "exchange": "NSE",
        "price": last.close,
        "change": chg,
        "change_percent": pct,
        "volume": last.volume,
        "day_high": last.high,
        "day_low": last.low,
        "sparkline": [b.close for b in hist.bars[-5:]],
        "market_cap_cr": fund.get("mcap_cr"),
        "pe_ratio": fund.get("pe"),
        "is_demo_data": hist.is_demo_data,
        "data_source": hist.data_source,
    }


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
