"""Phase 6 endpoints: Stock Screener, Watchlist & Alerts, and Market Heatmap."""

from typing import List, Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.models import User
from app.db.session import get_db
from app.schemas.phase6 import (
    AlertCreateRequest,
    AlertView,
    MarketHeatmapResponse,
    ScreenerResponse,
    WatchlistAddRequest,
    WatchlistItemView,
)
from app.services.phase6_service import (
    add_to_watchlist,
    create_price_alert,
    delete_price_alert,
    get_market_heatmap,
    get_user_alerts,
    get_user_watchlist,
    remove_from_watchlist,
    screen_stocks,
)

router = APIRouter(tags=["Screener, Watchlist & Heatmap"])


@router.get("/screener", response_model=ScreenerResponse)
def read_screener(
    q: Optional[str] = Query(default=None, max_length=64),
    sector: Optional[str] = Query(default=None),
    min_price: Optional[float] = Query(default=None, ge=0),
    max_price: Optional[float] = Query(default=None, ge=0),
    min_market_cap_cr: Optional[float] = Query(default=None, ge=0),
    max_pe: Optional[float] = Query(default=None, ge=0),
    min_volume: Optional[int] = Query(default=None, ge=0),
    min_change_pct: Optional[float] = Query(default=None),
    max_change_pct: Optional[float] = Query(default=None),
    performance: str = Query(default="all"),
    sort_by: str = Query(default="symbol"),
    sort_dir: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
) -> ScreenerResponse:
    """Filter, sort, and paginate NSE stocks by sector, price, volume, market cap, P/E, and performance."""
    return screen_stocks(
        q=q,
        sector=sector,
        min_price=min_price,
        max_price=max_price,
        min_market_cap_cr=min_market_cap_cr,
        max_pe=max_pe,
        min_volume=min_volume,
        min_change_pct=min_change_pct,
        max_change_pct=max_change_pct,
        performance=performance,
        sort_by=sort_by,
        sort_dir=sort_dir,
        page=page,
        page_size=page_size,
    )


@router.get("/watchlist", response_model=List[WatchlistItemView])
def read_watchlist(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> List[WatchlistItemView]:
    """Return user's saved watchlist with live prices."""
    return get_user_watchlist(db, current_user)


@router.post("/watchlist", response_model=List[WatchlistItemView])
def add_watchlist_item(
    payload: WatchlistAddRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> List[WatchlistItemView]:
    """Add a stock to the user's watchlist."""
    return add_to_watchlist(db, current_user, payload.symbol, payload.notes)


@router.delete("/watchlist/{symbol}", response_model=List[WatchlistItemView])
def remove_watchlist_item(
    symbol: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> List[WatchlistItemView]:
    """Remove a stock from the user's watchlist."""
    return remove_from_watchlist(db, current_user, symbol)


@router.get("/alerts", response_model=List[AlertView])
def read_alerts(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> List[AlertView]:
    """Return user's price alerts with live trigger evaluation."""
    return get_user_alerts(db, current_user)


@router.get("/alerts/triggered", response_model=List[AlertView])
def read_triggered_alerts(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> List[AlertView]:
    """Return only currently triggered price alerts for live notification toasts."""
    return [a for a in get_user_alerts(db, current_user) if a.triggered]


@router.post("/alerts", response_model=List[AlertView])
def create_alert(
    payload: AlertCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> List[AlertView]:
    """Create a new ABOVE/BELOW price alert."""
    return create_price_alert(
        db=db,
        user=current_user,
        symbol=payload.symbol,
        condition=payload.condition,
        target_price=payload.target_price,
    )


@router.delete("/alerts/{alert_id}", response_model=List[AlertView])
def remove_alert(
    alert_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> List[AlertView]:
    """Delete a user's price alert."""
    return delete_price_alert(db, current_user, alert_id)


@router.get("/heatmap", response_model=MarketHeatmapResponse)
def read_market_heatmap() -> MarketHeatmapResponse:
    """Return sector-wise market heatmap data."""
    return get_market_heatmap()
