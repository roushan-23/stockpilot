"""Pydantic schemas for Portfolio Management and Virtual Trading."""

from typing import List, Literal

from pydantic import BaseModel, Field


class AddHoldingRequest(BaseModel):
    """Add or top-up a stock holding in the user's real portfolio."""

    symbol: str = Field(min_length=2, max_length=32)
    quantity: float = Field(gt=0)
    buy_price: float = Field(gt=0)


class HoldingView(BaseModel):
    """Enriched holding with live price, P&L, and allocation."""

    symbol: str
    name: str
    sector: str
    quantity: float
    avg_buy_price: float
    current_price: float
    invested_value: float
    current_value: float
    pnl: float
    pnl_percent: float
    allocation_percent: float


class PortfolioPerformancePoint(BaseModel):
    """Historical portfolio value point."""

    date: str
    portfolio_value: float


class PortfolioSummaryResponse(BaseModel):
    """Complete real-portfolio summary with allocation and historical curve."""

    portfolio_name: str
    total_invested: float
    current_value: float
    total_pnl: float
    total_pnl_percent: float
    holdings: List[HoldingView]
    performance_history: List[PortfolioPerformancePoint]


class VirtualTradeRequest(BaseModel):
    """Simulated BUY or SELL order in the ₹1,00,000 virtual trading account."""

    symbol: str = Field(min_length=2, max_length=32)
    side: Literal["BUY", "SELL"]
    quantity: float = Field(gt=0)


class VirtualTransactionView(BaseModel):
    """Single virtual trade execution record."""

    id: int
    symbol: str
    side: str
    quantity: float
    price: float
    total_amount: float
    executed_at: str


class VirtualSummaryResponse(BaseModel):
    """User's virtual trading account summary, holdings, and trade history."""

    starting_capital: float = 100000.0
    cash_balance: float
    holdings_value: float
    total_equity: float
    total_pnl: float
    total_pnl_percent: float
    holdings: List[HoldingView]
    transactions: List[VirtualTransactionView]


class LeaderboardEntry(BaseModel):
    """Virtual trading leaderboard row."""

    rank: int
    full_name: str
    total_equity: float
    cash_balance: float
    return_percent: float
