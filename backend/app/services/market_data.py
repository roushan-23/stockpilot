"""Market data service fetching Indian NSE/BSE quotes and history via yfinance."""

import logging
import math
import re
import threading
import time
from datetime import datetime, timedelta, timezone
from typing import Any, Callable, Dict, List, Optional, Protocol, Tuple, TypeVar

import yfinance as yf

from app.schemas.market import (
    HistoricalBar,
    IndexQuote,
    MarketOverviewResponse,
    StockHistoryResponse,
    StockMover,
)

logger = logging.getLogger("stockpilot.market_data")

CACHE_TTL_SECONDS = 120
YF_TIMEOUT_SECONDS = 8
YF_MAX_RETRIES = 2
SYMBOL_PATTERN = re.compile(r"^[A-Z0-9^.&-]{1,24}$")

_T = TypeVar("_T")
_cache_lock = threading.Lock()

INDIAN_INDICES = [
    {"symbol": "^NSEI", "name": "NIFTY 50", "exchange": "NSE", "demo_base": 24180.50},
    {"symbol": "^BSESN", "name": "BSE SENSEX", "exchange": "BSE", "demo_base": 79450.25},
    {"symbol": "^NSEBANK", "name": "NIFTY BANK", "exchange": "NSE", "demo_base": 51820.40},
    {"symbol": "^CNXIT", "name": "NIFTY IT", "exchange": "NSE", "demo_base": 42310.15},
]

TRACKED_NSE_STOCKS = [
    {"symbol": "RELIANCE.NS", "name": "Reliance Industries Ltd", "sector": "Energy", "demo_base": 1295.40},
    {"symbol": "TCS.NS", "name": "Tata Consultancy Services", "sector": "IT", "demo_base": 4142.80},
    {"symbol": "HDFCBANK.NS", "name": "HDFC Bank Ltd", "sector": "Banking", "demo_base": 1748.60},
    {"symbol": "INFY.NS", "name": "Infosys Ltd", "sector": "IT", "demo_base": 1865.20},
    {"symbol": "ICICIBANK.NS", "name": "ICICI Bank Ltd", "sector": "Banking", "demo_base": 1289.75},
    {"symbol": "SBIN.NS", "name": "State Bank of India", "sector": "Banking", "demo_base": 818.30},
    {"symbol": "BHARTIARTL.NS", "name": "Bharti Airtel Ltd", "sector": "Telecom", "demo_base": 1612.90},
    {"symbol": "ITC.NS", "name": "ITC Ltd", "sector": "FMCG", "demo_base": 476.45},
    {"symbol": "LT.NS", "name": "Larsen & Toubro Ltd", "sector": "Infrastructure", "demo_base": 3624.10},
    {"symbol": "HINDUNILVR.NS", "name": "Hindustan Unilever Ltd", "sector": "FMCG", "demo_base": 2486.55},
    {"symbol": "BAJFINANCE.NS", "name": "Bajaj Finance Ltd", "sector": "Financials", "demo_base": 6890.00},
    {"symbol": "WIPRO.NS", "name": "Wipro Ltd", "sector": "IT", "demo_base": 568.40},
    {"symbol": "KOTAKBANK.NS", "name": "Kotak Mahindra Bank Ltd", "sector": "Banking", "demo_base": 1765.00},
    {"symbol": "AXISBANK.NS", "name": "Axis Bank Ltd", "sector": "Banking", "demo_base": 1152.40},
    {"symbol": "HCLTECH.NS", "name": "HCL Technologies Ltd", "sector": "IT", "demo_base": 1842.10},
    {"symbol": "TECHM.NS", "name": "Tech Mahindra Ltd", "sector": "IT", "demo_base": 1688.50},
    {"symbol": "MARUTI.NS", "name": "Maruti Suzuki India Ltd", "sector": "Auto", "demo_base": 11420.00},
    {"symbol": "M&M.NS", "name": "Mahindra & Mahindra Ltd", "sector": "Auto", "demo_base": 2985.00},
    {"symbol": "BAJAJ-AUTO.NS", "name": "Bajaj Auto Ltd", "sector": "Auto", "demo_base": 8850.00},
    {"symbol": "SUNPHARMA.NS", "name": "Sun Pharmaceutical Industries", "sector": "Pharma", "demo_base": 1812.30},
    {"symbol": "CIPLA.NS", "name": "Cipla Ltd", "sector": "Pharma", "demo_base": 1524.60},
    {"symbol": "DRREDDY.NS", "name": "Dr. Reddy's Laboratories", "sector": "Pharma", "demo_base": 1245.80},
    {"symbol": "TATASTEEL.NS", "name": "Tata Steel Ltd", "sector": "Metals", "demo_base": 146.20},
    {"symbol": "HINDALCO.NS", "name": "Hindalco Industries Ltd", "sector": "Metals", "demo_base": 648.90},
    {"symbol": "JSWSTEEL.NS", "name": "JSW Steel Ltd", "sector": "Metals", "demo_base": 962.40},
    {"symbol": "NTPC.NS", "name": "NTPC Ltd", "sector": "Energy", "demo_base": 368.75},
    {"symbol": "POWERGRID.NS", "name": "Power Grid Corp of India", "sector": "Energy", "demo_base": 318.40},
    {"symbol": "ONGC.NS", "name": "Oil & Natural Gas Corp", "sector": "Energy", "demo_base": 258.90},
    {"symbol": "TITAN.NS", "name": "Titan Company Ltd", "sector": "Consumer", "demo_base": 3340.00},
    {"symbol": "ASIANPAINT.NS", "name": "Asian Paints Ltd", "sector": "Consumer", "demo_base": 2480.00},
    {"symbol": "ADANIENT.NS", "name": "Adani Enterprises Ltd", "sector": "Infrastructure", "demo_base": 2380.00},
    {"symbol": "ADANIPORTS.NS", "name": "Adani Ports & SEZ Ltd", "sector": "Infrastructure", "demo_base": 1190.00},
    {"symbol": "APOLLOHOSP.NS", "name": "Apollo Hospitals Enterprise", "sector": "Pharma", "demo_base": 6840.00},
    {"symbol": "BAJAJFINSV.NS", "name": "Bajaj Finserv Ltd", "sector": "Financials", "demo_base": 1725.00},
    {"symbol": "BEL.NS", "name": "Bharat Electronics Ltd", "sector": "Infrastructure", "demo_base": 292.50},
    {"symbol": "BPCL.NS", "name": "Bharat Petroleum Corp", "sector": "Energy", "demo_base": 296.40},
    {"symbol": "BRITANNIA.NS", "name": "Britannia Industries Ltd", "sector": "FMCG", "demo_base": 4950.00},
    {"symbol": "COALINDIA.NS", "name": "Coal India Ltd", "sector": "Energy", "demo_base": 412.80},
    {"symbol": "DIVISLAB.NS", "name": "Divi's Laboratories Ltd", "sector": "Pharma", "demo_base": 5890.00},
    {"symbol": "EICHERMOT.NS", "name": "Eicher Motors Ltd", "sector": "Auto", "demo_base": 4920.00},
    {"symbol": "ETERNAL.NS", "name": "Eternal Ltd (Zomato)", "sector": "Consumer", "demo_base": 242.50},
    {"symbol": "GRASIM.NS", "name": "Grasim Industries Ltd", "sector": "Infrastructure", "demo_base": 2590.00},
    {"symbol": "HDFCLIFE.NS", "name": "HDFC Life Insurance Co", "sector": "Financials", "demo_base": 635.00},
    {"symbol": "HEROMOTOCO.NS", "name": "Hero MotoCorp Ltd", "sector": "Auto", "demo_base": 4420.00},
    {"symbol": "INDUSINDBK.NS", "name": "IndusInd Bank Ltd", "sector": "Banking", "demo_base": 995.00},
    {"symbol": "JIOFIN.NS", "name": "Jio Financial Services", "sector": "Financials", "demo_base": 298.00},
    {"symbol": "NESTLEIND.NS", "name": "Nestle India Ltd", "sector": "FMCG", "demo_base": 2245.00},
    {"symbol": "SBILIFE.NS", "name": "SBI Life Insurance Co", "sector": "Financials", "demo_base": 1465.00},
    {"symbol": "SHRIRAMFIN.NS", "name": "Shriram Finance Ltd", "sector": "Financials", "demo_base": 585.00},
    {"symbol": "TATACONSUM.NS", "name": "Tata Consumer Products", "sector": "FMCG", "demo_base": 965.00},
    {"symbol": "TRENT.NS", "name": "Trent Ltd", "sector": "Consumer", "demo_base": 5820.00},
    {"symbol": "ULTRACEMCO.NS", "name": "UltraTech Cement Ltd", "sector": "Infrastructure", "demo_base": 11250.00},
]

TIMEFRAME_TO_PERIOD: Dict[str, str] = {
    "1W": "7d",
    "1M": "1mo",
    "3M": "3mo",
    "6M": "6mo",
    "1Y": "1y",
}

TIMEFRAME_TO_DAYS: Dict[str, int] = {
    "1W": 7,
    "1M": 30,
    "3M": 90,
    "6M": 180,
    "1Y": 365,
}

_overview_cache: Optional[Tuple[float, MarketOverviewResponse]] = None
_history_cache: Dict[Tuple[str, str], Tuple[float, StockHistoryResponse]] = {}


def validate_symbol(symbol: str) -> str:
    """Normalize and validate an NSE/BSE/index ticker symbol (e.g. RELIANCE, NSE:TCS, ^NSEI)."""
    clean = symbol.strip().upper()
    if clean.startswith("NSE:"):
        clean = f"{clean[4:].strip()}.NS"
    elif clean.startswith("BSE:"):
        clean = f"{clean[4:].strip()}.BO"
    elif clean and not clean.startswith("^") and "." not in clean and SYMBOL_PATTERN.match(clean):
        clean = f"{clean}.NS"
    if not clean or not SYMBOL_PATTERN.match(clean):
        raise ValueError("Invalid stock symbol format.")
    return clean


def clear_market_caches() -> None:
    """Clear in-memory market overview and history caches (useful for tests/refresh)."""
    global _overview_cache
    with _cache_lock:
        _overview_cache = None
        _history_cache.clear()


def _is_rate_limited_error(exc: Exception) -> bool:
    """Detect Yahoo Finance HTTP 429 / rate-limit errors."""
    msg = str(exc).lower()
    return "429" in msg or "too many requests" in msg or "rate limit" in msg


def _with_retry(fn: Callable[[], _T], label: str, retries: int = YF_MAX_RETRIES) -> Optional[_T]:
    """Execute a yfinance call with bounded retries and immediate bailout on rate limits."""
    for attempt in range(retries + 1):
        try:
            return fn()
        except Exception as exc:
            if _is_rate_limited_error(exc):
                logger.warning("%s hit upstream rate limit (429); skipping retries: %s", label, exc)
                return None
            if attempt >= retries:
                logger.warning("%s failed after %d attempt(s): %s", label, retries + 1, exc)
                return None
            time.sleep(0.35 * (attempt + 1))
    return None


class MarketDataProvider(Protocol):
    """Modular provider interface so alternative free or licensed feeds can be plugged in."""

    name: str

    def fetch_quote(self, symbol: str) -> Optional[dict]: ...

    def fetch_quotes_batch(self, symbols: List[str]) -> Dict[str, dict]: ...

    def fetch_history_bars(self, symbol: str, period: str) -> List[HistoricalBar]: ...


def _safe_float(value: object, default: float = 0.0) -> float:
    """Convert numeric value to finite float."""
    try:
        num = float(value)  # type: ignore[arg-type]
        return num if math.isfinite(num) else default
    except (TypeError, ValueError):
        return default


def _safe_int(value: object, default: int = 0) -> int:
    """Convert numeric value to int safely."""
    try:
        num = float(value)  # type: ignore[arg-type]
        return int(num) if math.isfinite(num) else default
    except (TypeError, ValueError):
        return default


def _build_demo_overview() -> MarketOverviewResponse:
    """Deterministic clearly labeled DEMO DATA fallback when live API is unavailable."""
    demo_changes = [0.84, 0.72, 1.15, -0.46]
    indices: List[IndexQuote] = []
    for idx, meta in enumerate(INDIAN_INDICES):
        base = meta["demo_base"]
        pct = demo_changes[idx % len(demo_changes)]
        prev = round(base / (1 + pct / 100), 2)
        chg = round(base - prev, 2)
        indices.append(
            IndexQuote(
                symbol=meta["symbol"],
                name=meta["name"],
                exchange=meta["exchange"],
                price=round(base, 2),
                change=chg,
                change_percent=pct,
                previous_close=prev,
                day_high=round(base * 1.006, 2),
                day_low=round(base * 0.994, 2),
                volume=185_000_000 if meta["symbol"] == "^NSEI" else 14_200_000,
                is_demo_data=True,
            )
        )

    stock_pcts = [2.45, 1.82, 1.34, -1.65, 0.95, -0.88, 2.10, 0.42, -1.24, -0.51, 1.56, -2.05]
    movers: List[StockMover] = []
    for idx, meta in enumerate(TRACKED_NSE_STOCKS):
        base = meta["demo_base"]
        pct = stock_pcts[idx % len(stock_pcts)]
        prev = base / (1 + pct / 100)
        chg = round(base - prev, 2)
        movers.append(
            StockMover(
                symbol=meta["symbol"],
                name=meta["name"],
                sector=meta["sector"],
                exchange="NSE",
                price=round(base, 2),
                change=chg,
                change_percent=pct,
                volume=1_500_000 + idx * 420_000,
                day_high=round(base * 1.012, 2),
                day_low=round(base * 0.988, 2),
                is_demo_data=True,
            )
        )

    gainers = sorted([m for m in movers if m.change_percent >= 0], key=lambda x: x.change_percent, reverse=True)[:5]
    losers = sorted([m for m in movers if m.change_percent < 0], key=lambda x: x.change_percent)[:5]

    return MarketOverviewResponse(
        indices=indices,
        top_gainers=gainers,
        top_losers=losers,
        tracked_stocks=movers,
        is_demo_data=True,
        is_cached=False,
        cache_status="demo",
        data_source="DEMO DATA (Yahoo Finance unavailable)",
        last_updated=datetime.now(timezone.utc).isoformat(),
    )


def _build_demo_history(symbol: str, name: str, timeframe: str) -> StockHistoryResponse:
    """Deterministic clearly labeled DEMO DATA historical series."""
    days = TIMEFRAME_TO_DAYS.get(timeframe, 30)
    base_price = 1500.0
    for item in INDIAN_INDICES + TRACKED_NSE_STOCKS:
        if item["symbol"].upper() == symbol.upper():
            base_price = float(item["demo_base"])
            break

    bars: List[HistoricalBar] = []
    today = datetime.now(timezone.utc).date()
    price = base_price * 0.94
    for i in range(days, -1, -1):
        day = today - timedelta(days=i)
        if day.weekday() >= 5:
            continue
        wave = math.sin(i * 0.35) * 0.008 + 0.0012
        open_p = round(price, 2)
        close_p = round(open_p * (1 + wave), 2)
        high_p = round(max(open_p, close_p) * 1.007, 2)
        low_p = round(min(open_p, close_p) * 0.993, 2)
        vol = int(2_400_000 + abs(math.cos(i * 0.5)) * 1_800_000)
        bars.append(
            HistoricalBar(
                date=day.isoformat(),
                open=open_p,
                high=high_p,
                low=low_p,
                close=close_p,
                volume=vol,
            )
        )
        price = close_p

    return StockHistoryResponse(
        symbol=symbol.upper(),
        name=name,
        timeframe=timeframe,
        currency="INR",
        is_demo_data=True,
        is_cached=False,
        cache_status="demo",
        data_source="DEMO DATA (Yahoo Finance unavailable)",
        last_updated=datetime.now(timezone.utc).isoformat(),
        bars=bars,
    )


def _fetch_yf_quote(symbol: str) -> Optional[dict]:
    """Fetch latest daily quote from yfinance using 5d history with timeout and retries."""
    def _call():
        ticker = yf.Ticker(symbol)
        return ticker.history(period="5d", interval="1d", auto_adjust=False, timeout=YF_TIMEOUT_SECONDS)

    hist = _with_retry(_call, f"yfinance quote({symbol})")
    try:
        if hist is None or hist.empty:
            return None
        hist = hist.dropna(subset=["Close"])
        if hist.empty:
            return None

        latest = hist.iloc[-1]
        prev_close = float(hist.iloc[-2]["Close"]) if len(hist) >= 2 else float(latest["Open"])
        close_price = _safe_float(latest["Close"])
        prev_close = _safe_float(prev_close, close_price)
        change = close_price - prev_close
        change_pct = (change / prev_close * 100.0) if prev_close > 0 else 0.0

        return {
            "price": round(close_price, 2),
            "previous_close": round(prev_close, 2),
            "change": round(change, 2),
            "change_percent": round(change_pct, 2),
            "day_high": round(_safe_float(latest.get("High"), close_price), 2),
            "day_low": round(_safe_float(latest.get("Low"), close_price), 2),
            "volume": _safe_int(latest.get("Volume"), 0),
            "sparkline": [round(_safe_float(v, close_price), 2) for v in hist["Close"].tolist()],
        }
    except Exception as exc:
        logger.warning("yfinance quote parse failed for %s: %s", symbol, exc)
        return None


def _fetch_yf_quotes_batch(symbols: List[str]) -> Dict[str, dict]:
    """Batch-fetch latest daily quotes for multiple symbols via yf.download with timeout."""
    results: Dict[str, dict] = {}
    if not symbols:
        return results

    def _call():
        return yf.download(
            tickers=symbols,
            period="5d",
            interval="1d",
            group_by="ticker",
            threads=True,
            progress=False,
            auto_adjust=False,
            timeout=YF_TIMEOUT_SECONDS,
        )

    df = _with_retry(_call, "yfinance batch download")
    try:
        if df is None or df.empty:
            return results

        for sym in symbols:
            try:
                sub = df[sym] if len(symbols) > 1 else df
                sub = sub.dropna(subset=["Close"])
                if sub.empty:
                    continue
                latest = sub.iloc[-1]
                prev_close = float(sub.iloc[-2]["Close"]) if len(sub) >= 2 else float(latest["Open"])
                close_price = _safe_float(latest["Close"])
                prev_close = _safe_float(prev_close, close_price)
                change = close_price - prev_close
                change_pct = (change / prev_close * 100.0) if prev_close > 0 else 0.0
                results[sym] = {
                    "price": round(close_price, 2),
                    "previous_close": round(prev_close, 2),
                    "change": round(change, 2),
                    "change_percent": round(change_pct, 2),
                    "day_high": round(_safe_float(latest.get("High"), close_price), 2),
                    "day_low": round(_safe_float(latest.get("Low"), close_price), 2),
                    "volume": _safe_int(latest.get("Volume"), 0),
                    "sparkline": [round(_safe_float(v, close_price), 2) for v in sub["Close"].tolist()],
                }
            except Exception:
                continue
    except Exception as exc:
        logger.warning("Batch yfinance download failed: %s", exc)
    return results


class YahooFinanceProvider:
    """Default free market-data provider backed by Yahoo Finance (delayed/non-exchange)."""

    name = "Yahoo Finance (Delayed / Non-Exchange Feed)"

    def fetch_quote(self, symbol: str) -> Optional[dict]:
        return _fetch_yf_quote(symbol)

    def fetch_quotes_batch(self, symbols: List[str]) -> Dict[str, dict]:
        return _fetch_yf_quotes_batch(symbols)

    def fetch_history_bars(self, symbol: str, period: str) -> List[HistoricalBar]:
        def _call():
            ticker = yf.Ticker(symbol)
            return ticker.history(period=period, interval="1d", auto_adjust=False, timeout=YF_TIMEOUT_SECONDS)

        hist = _with_retry(_call, f"yfinance history({symbol}, {period})")
        try:
            if hist is None or hist.empty:
                return []
            hist = hist.dropna(subset=["Close"])
            bars: List[HistoricalBar] = []
            for idx, row in hist.iterrows():
                date_str = idx.strftime("%Y-%m-%d") if hasattr(idx, "strftime") else str(idx)[:10]
                bars.append(
                    HistoricalBar(
                        date=date_str,
                        open=round(_safe_float(row.get("Open")), 2),
                        high=round(_safe_float(row.get("High")), 2),
                        low=round(_safe_float(row.get("Low")), 2),
                        close=round(_safe_float(row.get("Close")), 2),
                        volume=_safe_int(row.get("Volume"), 0),
                    )
                )
            return bars
        except Exception as exc:
            logger.warning("yfinance history parse failed for %s (%s): %s", symbol, period, exc)
            return []


_default_provider: MarketDataProvider = YahooFinanceProvider()


def get_market_overview(
    force_refresh: bool = False,
    provider: Optional[MarketDataProvider] = None,
) -> MarketOverviewResponse:
    """Return NIFTY/SENSEX indices and top NSE gainers/losers with thread-safe TTL caching."""
    global _overview_cache
    active_provider = provider or _default_provider
    now = time.time()
    with _cache_lock:
        if not force_refresh and _overview_cache and (now - _overview_cache[0]) < CACHE_TTL_SECONDS:
            cached_resp = _overview_cache[1]
            return cached_resp.model_copy(
                update={
                    "is_cached": True,
                    "cache_status": "demo" if cached_resp.is_demo_data else "cached",
                }
            )

    all_symbols = [m["symbol"] for m in INDIAN_INDICES] + [m["symbol"] for m in TRACKED_NSE_STOCKS]
    batch_quotes = active_provider.fetch_quotes_batch(all_symbols)

    indices: List[IndexQuote] = []
    movers: List[StockMover] = []
    live_hits = 0

    for meta in INDIAN_INDICES:
        quote = batch_quotes.get(meta["symbol"]) or active_provider.fetch_quote(meta["symbol"])
        if quote:
            live_hits += 1
            indices.append(
                IndexQuote(
                    symbol=meta["symbol"],
                    name=meta["name"],
                    exchange=meta["exchange"],
                    price=quote["price"],
                    change=quote["change"],
                    change_percent=quote["change_percent"],
                    previous_close=quote["previous_close"],
                    day_high=quote["day_high"],
                    day_low=quote["day_low"],
                    volume=quote["volume"],
                    sparkline=quote.get("sparkline", []),
                    is_demo_data=False,
                )
            )

    for meta in TRACKED_NSE_STOCKS:
        quote = batch_quotes.get(meta["symbol"])
        if quote:
            live_hits += 1
            movers.append(
                StockMover(
                    symbol=meta["symbol"],
                    name=meta["name"],
                    sector=meta["sector"],
                    exchange="NSE",
                    price=quote["price"],
                    change=quote["change"],
                    change_percent=quote["change_percent"],
                    volume=quote["volume"],
                    day_high=quote["day_high"],
                    day_low=quote["day_low"],
                    sparkline=quote.get("sparkline", []),
                    is_demo_data=False,
                )
            )

    if live_hits == 0 or not indices or not movers:
        logger.warning("Yahoo Finance feed returned insufficient data; serving DEMO DATA.")
        demo = _build_demo_overview()
        with _cache_lock:
            _overview_cache = (time.time(), demo)
        return demo

    gainers = sorted(movers, key=lambda x: x.change_percent, reverse=True)[:5]
    losers = sorted(movers, key=lambda x: x.change_percent)[:5]

    response = MarketOverviewResponse(
        indices=indices,
        top_gainers=gainers,
        top_losers=losers,
        tracked_stocks=movers,
        is_demo_data=False,
        is_cached=False,
        cache_status="retrieved",
        data_source=active_provider.name,
        last_updated=datetime.now(timezone.utc).isoformat(),
    )
    with _cache_lock:
        _overview_cache = (time.time(), response)
    return response


def get_stock_history(
    symbol: str,
    timeframe: str = "1M",
    provider: Optional[MarketDataProvider] = None,
) -> StockHistoryResponse:
    """Return historical OHLCV bars for an Indian stock or index symbol."""
    active_provider = provider or _default_provider
    clean_symbol = validate_symbol(symbol)
    clean_tf = timeframe.upper() if timeframe.upper() in TIMEFRAME_TO_PERIOD else "1M"

    cache_key = (clean_symbol, clean_tf)
    now = time.time()
    with _cache_lock:
        cached = _history_cache.get(cache_key)
        if cached and (now - cached[0]) < CACHE_TTL_SECONDS:
            cached_hist = cached[1]
            return cached_hist.model_copy(
                update={
                    "is_cached": True,
                    "cache_status": "demo" if cached_hist.is_demo_data else "cached",
                }
            )

    display_name = clean_symbol
    for item in INDIAN_INDICES + TRACKED_NSE_STOCKS:
        if item["symbol"].upper() == clean_symbol:
            display_name = str(item["name"])
            break

    period = TIMEFRAME_TO_PERIOD[clean_tf]
    bars = active_provider.fetch_history_bars(clean_symbol, period)
    if bars:
        result = StockHistoryResponse(
            symbol=clean_symbol,
            name=display_name,
            timeframe=clean_tf,
            currency="INR",
            is_demo_data=False,
            is_cached=False,
            cache_status="retrieved",
            data_source=active_provider.name,
            last_updated=datetime.now(timezone.utc).isoformat(),
            bars=bars,
        )
        with _cache_lock:
            _history_cache[cache_key] = (time.time(), result)
        return result

    demo = _build_demo_history(clean_symbol, display_name, clean_tf)
    with _cache_lock:
        _history_cache[cache_key] = (time.time(), demo)
    return demo


def search_symbols(query_str: str) -> Dict[str, Any]:
    """Search across indices and tracked NSE stocks using cached overview data."""
    overview = get_market_overview(force_refresh=False)
    query = query_str.strip().lower()
    results: List[Dict[str, Any]] = []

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

    return {"query": query_str, "count": len(results), "results": results[:15]}


def get_stock_quote_detail(symbol: str, fundamentals_map: Dict[str, Dict[str, Any]]) -> Optional[Dict[str, Any]]:
    """Build a stock quote detail payload from overview or historical fallback."""
    clean = validate_symbol(symbol)
    overview = get_market_overview(force_refresh=False)

    for idx in overview.indices:
        if idx.symbol.upper() == clean:
            return {
                **idx.model_dump(),
                "sector": idx.exchange,
                "market_cap_cr": None,
                "pe_ratio": None,
                "data_source": overview.data_source,
                "cache_status": overview.cache_status,
                "last_updated": overview.last_updated,
            }

    for stk in overview.tracked_stocks:
        if stk.symbol.upper() == clean:
            fund = fundamentals_map.get(clean, {})
            return {
                **stk.model_dump(),
                "market_cap_cr": fund.get("mcap_cr"),
                "pe_ratio": fund.get("pe"),
                "data_source": overview.data_source,
                "cache_status": overview.cache_status,
                "last_updated": overview.last_updated,
            }

    hist = get_stock_history(symbol=clean, timeframe="1M")
    if not hist.bars:
        return None
    last = hist.bars[-1]
    prev = hist.bars[-2] if len(hist.bars) >= 2 else last
    chg = round(last.close - prev.close, 2)
    pct = round((chg / prev.close) * 100.0, 2) if prev.close > 0 else 0.0
    fund = fundamentals_map.get(clean, {})
    return {
        "symbol": hist.symbol,
        "name": hist.name,
        "sector": "BSE" if clean.endswith(".BO") else "NSE",
        "exchange": "BSE" if clean.endswith(".BO") else "NSE",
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
        "is_cached": hist.is_cached,
        "cache_status": hist.cache_status,
        "data_source": hist.data_source,
        "last_updated": hist.last_updated,
    }
