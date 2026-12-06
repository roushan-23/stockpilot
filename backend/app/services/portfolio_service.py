"""Portfolio management and ₹1,00,000 virtual trading business logic."""

from collections import defaultdict
from typing import Dict, List

from sqlalchemy.orm import Session

from app.db.models import Portfolio, PortfolioHolding, Stock, Transaction, User
from app.schemas.phase4 import (
    HoldingView,
    LeaderboardEntry,
    PortfolioPerformancePoint,
    PortfolioSummaryResponse,
    VirtualSummaryResponse,
    VirtualTransactionView,
)
from app.services.market_data import (
    TRACKED_NSE_STOCKS,
    get_market_overview,
    get_stock_history,
)


def _normalize_symbol(symbol: str) -> str:
    clean = symbol.strip().upper()
    if "." not in clean and not clean.startswith("^"):
        clean = f"{clean}.NS"
    return clean


def _get_or_create_stock(db: Session, symbol: str) -> Stock:
    clean = _normalize_symbol(symbol)
    stock = db.query(Stock).filter(Stock.symbol == clean).first()
    if stock:
        return stock

    name = clean
    sector = "Equity"
    for item in TRACKED_NSE_STOCKS:
        if item["symbol"].upper() == clean:
            name = str(item["name"])
            sector = str(item["sector"])
            break

    stock = Stock(symbol=clean, name=name, sector=sector, exchange="NSE", currency="INR")
    db.add(stock)
    db.flush()
    return stock


def _get_or_create_portfolio(db: Session, user: User, is_virtual: bool) -> Portfolio:
    portfolio = (
        db.query(Portfolio)
        .filter(Portfolio.user_id == user.id, Portfolio.is_virtual.is_(is_virtual))
        .first()
    )
    if portfolio:
        return portfolio

    portfolio = Portfolio(
        user_id=user.id,
        name="Virtual Trading Account" if is_virtual else "Primary Portfolio",
        is_virtual=is_virtual,
    )
    db.add(portfolio)
    db.commit()
    db.refresh(portfolio)
    return portfolio


def _get_price_map(symbols: List[str]) -> Dict[str, float]:
    """Fetch current prices using cached overview first, then history fallback."""
    price_map: Dict[str, float] = {}
    if not symbols:
        return price_map

    overview = get_market_overview()
    for stk in overview.tracked_stocks:
        price_map[stk.symbol.upper()] = stk.price

    for sym in symbols:
        if sym.upper() not in price_map:
            hist = get_stock_history(sym, timeframe="1W")
            if hist.bars:
                price_map[sym.upper()] = hist.bars[-1].close
    return price_map


def _build_holding_views(holdings: List[PortfolioHolding], price_map: Dict[str, float]) -> List[HoldingView]:
    raw_items = []
    total_current = 0.0
    for h in holdings:
        if h.quantity <= 0:
            continue
        cur_price = price_map.get(h.stock.symbol.upper(), h.avg_buy_price)
        invested = round(h.quantity * h.avg_buy_price, 2)
        current_val = round(h.quantity * cur_price, 2)
        total_current += current_val
        pnl = round(current_val - invested, 2)
        pnl_pct = round((pnl / invested) * 100.0, 2) if invested > 0 else 0.0
        raw_items.append((h, cur_price, invested, current_val, pnl, pnl_pct))

    views: List[HoldingView] = []
    for h, cur_price, invested, current_val, pnl, pnl_pct in raw_items:
        alloc = round((current_val / total_current) * 100.0, 2) if total_current > 0 else 0.0
        views.append(
            HoldingView(
                symbol=h.stock.symbol,
                name=h.stock.name,
                sector=h.stock.sector or "Equity",
                quantity=round(h.quantity, 4),
                avg_buy_price=round(h.avg_buy_price, 2),
                current_price=round(cur_price, 2),
                invested_value=invested,
                current_value=current_val,
                pnl=pnl,
                pnl_percent=pnl_pct,
                allocation_percent=alloc,
            )
        )
    return views


def get_portfolio_summary(db: Session, user: User) -> PortfolioSummaryResponse:
    portfolio = _get_or_create_portfolio(db, user, is_virtual=False)
    holdings = (
        db.query(PortfolioHolding)
        .filter(PortfolioHolding.portfolio_id == portfolio.id, PortfolioHolding.quantity > 0)
        .all()
    )
    symbols = [h.stock.symbol for h in holdings]
    price_map = _get_price_map(symbols)
    views = _build_holding_views(holdings, price_map)

    total_invested = round(sum(v.invested_value for v in views), 2)
    current_value = round(sum(v.current_value for v in views), 2)
    total_pnl = round(current_value - total_invested, 2)
    total_pnl_pct = round((total_pnl / total_invested) * 100.0, 2) if total_invested > 0 else 0.0

    # Historical 1M portfolio value curve
    date_totals: Dict[str, float] = defaultdict(float)
    for h in holdings:
        hist = get_stock_history(h.stock.symbol, timeframe="1M")
        for bar in hist.bars:
            date_totals[bar.date] += h.quantity * bar.close

    perf_history = [
        PortfolioPerformancePoint(date=d, portfolio_value=round(val, 2))
        for d, val in sorted(date_totals.items())
    ]

    return PortfolioSummaryResponse(
        portfolio_name=portfolio.name,
        total_invested=total_invested,
        current_value=current_value,
        total_pnl=total_pnl,
        total_pnl_percent=total_pnl_pct,
        holdings=views,
        performance_history=perf_history,
    )


def add_portfolio_holding(
    db: Session,
    user: User,
    symbol: str,
    quantity: float,
    buy_price: float,
) -> PortfolioSummaryResponse:
    portfolio = _get_or_create_portfolio(db, user, is_virtual=False)
    stock = _get_or_create_stock(db, symbol)

    holding = (
        db.query(PortfolioHolding)
        .filter(PortfolioHolding.portfolio_id == portfolio.id, PortfolioHolding.stock_id == stock.id)
        .first()
    )
    if holding:
        total_cost = holding.quantity * holding.avg_buy_price + quantity * buy_price
        new_qty = holding.quantity + quantity
        holding.avg_buy_price = round(total_cost / new_qty, 4)
        holding.quantity = new_qty
    else:
        holding = PortfolioHolding(
            portfolio_id=portfolio.id,
            stock_id=stock.id,
            quantity=quantity,
            avg_buy_price=buy_price,
        )
        db.add(holding)

    db.add(
        Transaction(
            portfolio_id=portfolio.id,
            stock_id=stock.id,
            side="BUY",
            quantity=quantity,
            price=buy_price,
        )
    )
    db.commit()
    return get_portfolio_summary(db, user)


def remove_portfolio_holding(db: Session, user: User, symbol: str) -> PortfolioSummaryResponse:
    portfolio = _get_or_create_portfolio(db, user, is_virtual=False)
    clean = _normalize_symbol(symbol)
    stock = db.query(Stock).filter(Stock.symbol == clean).first()
    if stock:
        holding = (
            db.query(PortfolioHolding)
            .filter(PortfolioHolding.portfolio_id == portfolio.id, PortfolioHolding.stock_id == stock.id)
            .first()
        )
        if holding:
            db.delete(holding)
            db.commit()
    return get_portfolio_summary(db, user)


def get_virtual_summary(db: Session, user: User) -> VirtualSummaryResponse:
    portfolio = _get_or_create_portfolio(db, user, is_virtual=True)
    holdings = (
        db.query(PortfolioHolding)
        .filter(PortfolioHolding.portfolio_id == portfolio.id, PortfolioHolding.quantity > 0)
        .all()
    )
    symbols = [h.stock.symbol for h in holdings]
    price_map = _get_price_map(symbols)
    views = _build_holding_views(holdings, price_map)

    cash_balance = round(float(user.virtual_cash_balance), 2)
    holdings_value = round(sum(v.current_value for v in views), 2)
    total_equity = round(cash_balance + holdings_value, 2)
    starting_capital = 100000.0
    total_pnl = round(total_equity - starting_capital, 2)
    total_pnl_pct = round((total_pnl / starting_capital) * 100.0, 2)

    txs = (
        db.query(Transaction)
        .filter(Transaction.portfolio_id == portfolio.id)
        .order_by(Transaction.executed_at.desc())
        .limit(50)
        .all()
    )
    tx_views = [
        VirtualTransactionView(
            id=t.id,
            symbol=t.stock.symbol,
            side=t.side,
            quantity=t.quantity,
            price=round(t.price, 2),
            total_amount=round(t.quantity * t.price, 2),
            executed_at=t.executed_at.isoformat(),
        )
        for t in txs
    ]

    return VirtualSummaryResponse(
        starting_capital=starting_capital,
        cash_balance=cash_balance,
        holdings_value=holdings_value,
        total_equity=total_equity,
        total_pnl=total_pnl,
        total_pnl_percent=total_pnl_pct,
        holdings=views,
        transactions=tx_views,
    )


def execute_virtual_trade(
    db: Session,
    user: User,
    symbol: str,
    side: str,
    quantity: float,
) -> VirtualSummaryResponse:
    portfolio = _get_or_create_portfolio(db, user, is_virtual=True)
    stock = _get_or_create_stock(db, symbol)
    price_map = _get_price_map([stock.symbol])
    exec_price = price_map.get(stock.symbol.upper())
    if not exec_price or exec_price <= 0:
        raise ValueError(f"Unable to fetch market price for {stock.symbol}.")

    order_value = round(quantity * exec_price, 2)
    holding = (
        db.query(PortfolioHolding)
        .filter(PortfolioHolding.portfolio_id == portfolio.id, PortfolioHolding.stock_id == stock.id)
        .first()
    )

    if side == "BUY":
        cash = float(user.virtual_cash_balance)
        if order_value > cash:
            raise ValueError(
                f"Insufficient virtual cash (₹{cash:,.2f} available, ₹{order_value:,.2f} required)."
            )
        user.virtual_cash_balance = round(cash - order_value, 2)
        if holding:
            total_cost = holding.quantity * holding.avg_buy_price + order_value
            new_qty = holding.quantity + quantity
            holding.avg_buy_price = round(total_cost / new_qty, 4)
            holding.quantity = new_qty
        else:
            db.add(
                PortfolioHolding(
                    portfolio_id=portfolio.id,
                    stock_id=stock.id,
                    quantity=quantity,
                    avg_buy_price=exec_price,
                )
            )
    else:  # SELL
        if not holding or holding.quantity < quantity:
            held_qty = holding.quantity if holding else 0.0
            raise ValueError(
                f"Insufficient shares of {stock.symbol} ({held_qty} held, {quantity} requested)."
            )
        user.virtual_cash_balance = round(float(user.virtual_cash_balance) + order_value, 2)
        remaining = round(holding.quantity - quantity, 6)
        if remaining <= 0:
            db.delete(holding)
        else:
            holding.quantity = remaining

    db.add(
        Transaction(
            portfolio_id=portfolio.id,
            stock_id=stock.id,
            side=side,
            quantity=quantity,
            price=exec_price,
        )
    )
    db.commit()
    db.refresh(user)
    return get_virtual_summary(db, user)


def reset_virtual_account(db: Session, user: User) -> VirtualSummaryResponse:
    """Reset user's virtual trading balance back to ₹1,00,000 and clear virtual positions."""
    portfolio = _get_or_create_portfolio(db, user, is_virtual=True)
    db.query(PortfolioHolding).filter(PortfolioHolding.portfolio_id == portfolio.id).delete()
    db.query(Transaction).filter(Transaction.portfolio_id == portfolio.id).delete()
    user.virtual_cash_balance = 100_000.0
    db.commit()
    db.refresh(user)
    return get_virtual_summary(db, user)


def get_virtual_leaderboard(db: Session) -> List[LeaderboardEntry]:
    users = db.query(User).filter(User.is_active.is_(True)).all()
    all_holdings = (
        db.query(PortfolioHolding)
        .join(Portfolio, Portfolio.id == PortfolioHolding.portfolio_id)
        .filter(Portfolio.is_virtual.is_(True), PortfolioHolding.quantity > 0)
        .all()
    )
    symbols = list({h.stock.symbol for h in all_holdings})
    price_map = _get_price_map(symbols)

    user_holdings_val: Dict[int, float] = defaultdict(float)
    for h in all_holdings:
        cur = price_map.get(h.stock.symbol.upper(), h.avg_buy_price)
        user_holdings_val[h.portfolio.user_id] += h.quantity * cur

    rows = []
    for u in users:
        cash = float(u.virtual_cash_balance)
        equity = round(cash + user_holdings_val.get(u.id, 0.0), 2)
        ret_pct = round(((equity - 100000.0) / 100000.0) * 100.0, 2)
        rows.append((u.full_name, equity, round(cash, 2), ret_pct))

    rows.sort(key=lambda r: r[1], reverse=True)
    return [
        LeaderboardEntry(
            rank=idx + 1,
            full_name=name,
            total_equity=equity,
            cash_balance=cash,
            return_percent=ret_pct,
        )
        for idx, (name, equity, cash, ret_pct) in enumerate(rows[:20])
    ]
