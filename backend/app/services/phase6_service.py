"""Stock Screener, Watchlist & Alerts, and Sector Market Heatmap services."""

import math
from collections import defaultdict
from typing import Dict, List, Optional

from sqlalchemy.orm import Session

from app.db.models import Alert, Stock, User, Watchlist
from app.schemas.phase6 import (
    AlertView,
    HeatmapSectorGroup,
    HeatmapStockTile,
    MarketHeatmapResponse,
    ScreenerResponse,
    ScreenerStockItem,
    WatchlistItemView,
)
from app.services.comparison_and_risk import DEMO_FUNDAMENTALS
from app.services.market_data import get_market_overview, get_stock_history
from app.services.portfolio_service import _get_or_create_stock, _normalize_symbol

EXTRA_FUNDAMENTALS: Dict[str, dict] = {
    **DEMO_FUNDAMENTALS,
    "BHARTIARTL.NS": {"mcap_cr": 920000.0, "pe": 58.2},
    "ITC.NS": {"mcap_cr": 595000.0, "pe": 28.9},
    "LT.NS": {"mcap_cr": 498000.0, "pe": 36.5},
    "HINDUNILVR.NS": {"mcap_cr": 584000.0, "pe": 56.1},
    "BAJFINANCE.NS": {"mcap_cr": 426000.0, "pe": 27.4},
    "WIPRO.NS": {"mcap_cr": 296000.0, "pe": 24.8},
    "KOTAKBANK.NS": {"mcap_cr": 351000.0, "pe": 19.2},
    "AXISBANK.NS": {"mcap_cr": 356000.0, "pe": 13.8},
    "HCLTECH.NS": {"mcap_cr": 499000.0, "pe": 29.4},
    "TECHM.NS": {"mcap_cr": 165000.0, "pe": 41.2},
    "MARUTI.NS": {"mcap_cr": 359000.0, "pe": 25.1},
    "M&M.NS": {"mcap_cr": 371000.0, "pe": 30.8},
    "BAJAJ-AUTO.NS": {"mcap_cr": 247000.0, "pe": 31.2},
    "SUNPHARMA.NS": {"mcap_cr": 435000.0, "pe": 39.2},
    "CIPLA.NS": {"mcap_cr": 123000.0, "pe": 26.5},
    "DRREDDY.NS": {"mcap_cr": 104000.0, "pe": 19.1},
    "TATASTEEL.NS": {"mcap_cr": 182000.0, "pe": 44.0},
    "HINDALCO.NS": {"mcap_cr": 146000.0, "pe": 12.8},
    "JSWSTEEL.NS": {"mcap_cr": 235000.0, "pe": 28.7},
    "NTPC.NS": {"mcap_cr": 357000.0, "pe": 17.5},
    "POWERGRID.NS": {"mcap_cr": 296000.0, "pe": 18.9},
    "ONGC.NS": {"mcap_cr": 325000.0, "pe": 7.8},
    "TITAN.NS": {"mcap_cr": 296000.0, "pe": 82.4},
    "ASIANPAINT.NS": {"mcap_cr": 238000.0, "pe": 52.3},
    "ADANIENT.NS": {"mcap_cr": 274000.0, "pe": 64.2},
    "ADANIPORTS.NS": {"mcap_cr": 257000.0, "pe": 25.4},
    "APOLLOHOSP.NS": {"mcap_cr": 98500.0, "pe": 78.6},
    "BAJAJFINSV.NS": {"mcap_cr": 275000.0, "pe": 31.8},
    "BEL.NS": {"mcap_cr": 213000.0, "pe": 44.5},
    "BPCL.NS": {"mcap_cr": 128000.0, "pe": 9.8},
    "BRITANNIA.NS": {"mcap_cr": 119000.0, "pe": 54.2},
    "COALINDIA.NS": {"mcap_cr": 254000.0, "pe": 7.2},
    "DIVISLAB.NS": {"mcap_cr": 156000.0, "pe": 79.4},
    "EICHERMOT.NS": {"mcap_cr": 134000.0, "pe": 30.6},
    "ETERNAL.NS": {"mcap_cr": 214000.0, "pe": 148.0},
    "GRASIM.NS": {"mcap_cr": 176000.0, "pe": 42.1},
    "HDFCLIFE.NS": {"mcap_cr": 136000.0, "pe": 79.2},
    "HEROMOTOCO.NS": {"mcap_cr": 88400.0, "pe": 21.4},
    "INDUSINDBK.NS": {"mcap_cr": 77500.0, "pe": 9.1},
    "JIOFIN.NS": {"mcap_cr": 189000.0, "pe": 112.0},
    "NESTLEIND.NS": {"mcap_cr": 216000.0, "pe": 68.5},
    "SBILIFE.NS": {"mcap_cr": 146000.0, "pe": 63.4},
    "SHRIRAMFIN.NS": {"mcap_cr": 110000.0, "pe": 13.6},
    "TATACONSUM.NS": {"mcap_cr": 95400.0, "pe": 71.2},
    "TRENT.NS": {"mcap_cr": 207000.0, "pe": 128.4},
    "ULTRACEMCO.NS": {"mcap_cr": 324000.0, "pe": 46.8},
}


def screen_stocks(
    q: Optional[str] = None,
    sector: Optional[str] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    min_market_cap_cr: Optional[float] = None,
    max_pe: Optional[float] = None,
    min_volume: Optional[int] = None,
    min_change_pct: Optional[float] = None,
    max_change_pct: Optional[float] = None,
    performance: str = "all",
    sort_by: str = "symbol",
    sort_dir: str = "asc",
    page: int = 1,
    page_size: int = 50,
) -> ScreenerResponse:
    """Filter, sort, and paginate tracked NSE stocks by price, sector, volume, market cap, P/E & trend."""
    overview = get_market_overview()
    all_sectors = sorted({s.sector for s in overview.tracked_stocks})
    matched: List[ScreenerStockItem] = []
    query = q.strip().lower() if q else ""

    for stk in overview.tracked_stocks:
        fund = EXTRA_FUNDAMENTALS.get(stk.symbol.upper(), {})
        mcap = fund.get("mcap_cr")
        pe = fund.get("pe")

        if query and query not in stk.symbol.lower() and query not in stk.name.lower() and query not in stk.sector.lower():
            continue
        if sector and sector.lower() != "all" and stk.sector.lower() != sector.lower():
            continue
        if min_price is not None and stk.price < min_price:
            continue
        if max_price is not None and stk.price > max_price:
            continue
        if min_market_cap_cr is not None and (mcap is None or mcap < min_market_cap_cr):
            continue
        if max_pe is not None and (pe is None or pe > max_pe):
            continue
        if min_volume is not None and stk.volume < min_volume:
            continue
        if min_change_pct is not None and stk.change_percent < min_change_pct:
            continue
        if max_change_pct is not None and stk.change_percent > max_change_pct:
            continue
        if performance == "gainers" and stk.change_percent < 0:
            continue
        if performance == "losers" and stk.change_percent >= 0:
            continue

        matched.append(
            ScreenerStockItem(
                symbol=stk.symbol,
                name=stk.name,
                sector=stk.sector,
                price=stk.price,
                change_percent=stk.change_percent,
                volume=stk.volume,
                market_cap_cr=mcap,
                pe_ratio=pe,
                is_demo_data=overview.is_demo_data,
            )
        )

    reverse = sort_dir.lower() == "desc"
    key_map = {
        "symbol": lambda x: x.symbol,
        "price": lambda x: x.price,
        "change_percent": lambda x: x.change_percent,
        "volume": lambda x: x.volume,
        "market_cap_cr": lambda x: x.market_cap_cr if x.market_cap_cr is not None else -1.0,
        "pe_ratio": lambda x: x.pe_ratio if x.pe_ratio is not None else 1e9,
    }
    sort_fn = key_map.get(sort_by, key_map["symbol"])
    matched.sort(key=sort_fn, reverse=reverse)

    total_count = len(matched)
    safe_page_size = max(1, min(100, page_size))
    total_pages = max(1, math.ceil(total_count / safe_page_size))
    safe_page = max(1, min(total_pages, page))
    start = (safe_page - 1) * safe_page_size
    paged = matched[start : start + safe_page_size]

    return ScreenerResponse(
        count=len(paged),
        total_count=total_count,
        page=safe_page,
        page_size=safe_page_size,
        total_pages=total_pages,
        sectors=all_sectors,
        stocks=paged,
        is_demo_data=overview.is_demo_data,
    )


def _live_quote_map() -> Dict[str, dict]:
    overview = get_market_overview()
    return {
        s.symbol.upper(): {
            "price": s.price,
            "change_percent": s.change_percent,
            "name": s.name,
            "sector": s.sector,
        }
        for s in overview.tracked_stocks
    }


def _resolve_live_price(symbol: str, qmap: Dict[str, dict]) -> float:
    clean = _normalize_symbol(symbol)
    if clean in qmap:
        return float(qmap[clean]["price"])
    hist = get_stock_history(clean, timeframe="1W")
    return float(hist.bars[-1].close) if hist.bars else 0.0


def get_user_watchlist(db: Session, user: User) -> List[WatchlistItemView]:
    rows = db.query(Watchlist).filter(Watchlist.user_id == user.id).all()
    qmap = _live_quote_map()
    result: List[WatchlistItemView] = []
    for row in rows:
        sym = row.stock.symbol.upper()
        info = qmap.get(sym)
        price = float(info["price"]) if info else _resolve_live_price(sym, qmap)
        chg_pct = float(info["change_percent"]) if info else 0.0
        result.append(
            WatchlistItemView(
                symbol=row.stock.symbol,
                name=row.stock.name,
                sector=row.stock.sector or "Equity",
                price=round(price, 2),
                change_percent=round(chg_pct, 2),
                notes=row.notes,
            )
        )
    return result


def add_to_watchlist(db: Session, user: User, symbol: str, notes: Optional[str]) -> List[WatchlistItemView]:
    stock = _get_or_create_stock(db, symbol)
    existing = (
        db.query(Watchlist)
        .filter(Watchlist.user_id == user.id, Watchlist.stock_id == stock.id)
        .first()
    )
    if not existing:
        db.add(Watchlist(user_id=user.id, stock_id=stock.id, notes=notes))
        db.commit()
    elif notes is not None:
        existing.notes = notes
        db.commit()
    return get_user_watchlist(db, user)


def remove_from_watchlist(db: Session, user: User, symbol: str) -> List[WatchlistItemView]:
    clean = _normalize_symbol(symbol)
    stock = db.query(Stock).filter(Stock.symbol == clean).first()
    if stock:
        row = (
            db.query(Watchlist)
            .filter(Watchlist.user_id == user.id, Watchlist.stock_id == stock.id)
            .first()
        )
        if row:
            db.delete(row)
            db.commit()
    return get_user_watchlist(db, user)


def get_user_alerts(db: Session, user: User) -> List[AlertView]:
    alerts = (
        db.query(Alert)
        .filter(Alert.user_id == user.id, Alert.is_active.is_(True))
        .order_by(Alert.created_at.desc())
        .all()
    )
    qmap = _live_quote_map()
    views: List[AlertView] = []
    dirty = False

    for a in alerts:
        cur_price = _resolve_live_price(a.stock.symbol, qmap)
        triggered = (
            (a.condition == "ABOVE" and cur_price >= a.target_price)
            or (a.condition == "BELOW" and cur_price <= a.target_price)
        )
        if triggered and not a.is_triggered:
            a.is_triggered = True
            dirty = True

        views.append(
            AlertView(
                id=a.id,
                symbol=a.stock.symbol,
                condition=a.condition,  # type: ignore[arg-type]
                target_price=round(a.target_price, 2),
                current_price=round(cur_price, 2),
                is_triggered=a.is_triggered or triggered,
                created_at=a.created_at.isoformat(),
            )
        )

    if dirty:
        db.commit()
    return views


def create_price_alert(
    db: Session,
    user: User,
    symbol: str,
    condition: str,
    target_price: float,
) -> List[AlertView]:
    stock = _get_or_create_stock(db, symbol)
    db.add(
        Alert(
            user_id=user.id,
            stock_id=stock.id,
            condition=condition,
            target_price=target_price,
            is_triggered=False,
            is_active=True,
        )
    )
    db.commit()
    return get_user_alerts(db, user)


def delete_price_alert(db: Session, user: User, alert_id: int) -> List[AlertView]:
    row = db.query(Alert).filter(Alert.id == alert_id, Alert.user_id == user.id).first()
    if row:
        db.delete(row)
        db.commit()
    return get_user_alerts(db, user)


def get_market_heatmap() -> MarketHeatmapResponse:
    """Group tracked NSE stocks by sector with average performance."""
    overview = get_market_overview()
    grouped: Dict[str, List[HeatmapStockTile]] = defaultdict(list)

    for stk in overview.tracked_stocks:
        mcap = float(EXTRA_FUNDAMENTALS.get(stk.symbol.upper(), {}).get("mcap_cr", 250000.0))
        grouped[stk.sector].append(
            HeatmapStockTile(
                symbol=stk.symbol,
                name=stk.name,
                price=stk.price,
                change_percent=stk.change_percent,
                market_cap_cr=mcap,
            )
        )

    sectors: List[HeatmapSectorGroup] = []
    for sector_name, tiles in sorted(grouped.items()):
        avg_chg = round(sum(t.change_percent for t in tiles) / len(tiles), 2) if tiles else 0.0
        sectors.append(
            HeatmapSectorGroup(
                sector=sector_name,
                avg_change_percent=avg_chg,
                stocks=sorted(tiles, key=lambda t: t.market_cap_cr, reverse=True),
            )
        )

    return MarketHeatmapResponse(
        sectors=sectors,
        is_demo_data=overview.is_demo_data,
        data_source=overview.data_source,
    )
