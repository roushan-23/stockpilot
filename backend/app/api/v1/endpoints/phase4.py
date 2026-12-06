"""Phase 4 endpoints: Portfolio Management and ₹1,00,000 Virtual Trading."""

from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.models import User
from app.db.session import get_db
from app.schemas.phase4 import (
    AddHoldingRequest,
    LeaderboardEntry,
    PortfolioSummaryResponse,
    VirtualSummaryResponse,
    VirtualTradeRequest,
)
from app.services.portfolio_service import (
    add_portfolio_holding,
    execute_virtual_trade,
    get_portfolio_summary,
    get_virtual_leaderboard,
    get_virtual_summary,
    remove_portfolio_holding,
    reset_virtual_account,
)

router = APIRouter(tags=["Portfolio & Virtual Trading"])


@router.get("/portfolio", response_model=PortfolioSummaryResponse)
def read_portfolio(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> PortfolioSummaryResponse:
    """Return authenticated user's portfolio, P&L, allocation, and 1M performance."""
    return get_portfolio_summary(db, current_user)


@router.post("/portfolio/holdings", response_model=PortfolioSummaryResponse)
def add_holding(
    payload: AddHoldingRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> PortfolioSummaryResponse:
    """Add or update a stock holding in the user's portfolio."""
    return add_portfolio_holding(
        db=db,
        user=current_user,
        symbol=payload.symbol,
        quantity=payload.quantity,
        buy_price=payload.buy_price,
    )


@router.delete("/portfolio/holdings/{symbol}", response_model=PortfolioSummaryResponse)
def delete_holding(
    symbol: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> PortfolioSummaryResponse:
    """Remove a stock holding from the user's portfolio."""
    return remove_portfolio_holding(db=db, user=current_user, symbol=symbol)


@router.get("/virtual/summary", response_model=VirtualSummaryResponse)
def read_virtual_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> VirtualSummaryResponse:
    """Return user's ₹1,00,000 virtual trading account, holdings, and trade history."""
    return get_virtual_summary(db, current_user)


@router.post("/virtual/trade", response_model=VirtualSummaryResponse)
def submit_virtual_trade(
    payload: VirtualTradeRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> VirtualSummaryResponse:
    """Execute a simulated BUY or SELL order at current market price."""
    try:
        return execute_virtual_trade(
            db=db,
            user=current_user,
            symbol=payload.symbol,
            side=payload.side,
            quantity=payload.quantity,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/virtual/reset", response_model=VirtualSummaryResponse)
def reset_virtual_portfolio(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> VirtualSummaryResponse:
    """Reset the signed-in user's virtual trading balance back to ₹1,00,000."""
    return reset_virtual_account(db, current_user)


@router.get("/virtual/leaderboard", response_model=List[LeaderboardEntry])
def read_virtual_leaderboard(db: Session = Depends(get_db)) -> List[LeaderboardEntry]:
    """Return virtual trading leaderboard ranked by total equity."""
    return get_virtual_leaderboard(db)
