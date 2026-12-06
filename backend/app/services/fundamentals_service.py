"""Fundamental research service using Yahoo Finance info without fabricating missing metrics."""

import logging
import math
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

import yfinance as yf

from app.schemas.analysis import FundamentalAnalysisResponse, FundamentalMetricItem
from app.services.market_data import TRACKED_NSE_STOCKS, validate_symbol

logger = logging.getLogger("stockpilot.fundamentals")

DISCLAIMER = (
    "Fundamental metrics are retrieved from public Yahoo Finance company info when available. "
    "Missing or unreported figures are explicitly marked Unavailable and are never fabricated."
)


def _finite_float(val: object) -> Optional[float]:
    try:
        num = float(val)  # type: ignore[arg-type]
        return num if math.isfinite(num) else None
    except (TypeError, ValueError):
        return None


def _fmt_crores(val: Optional[float]) -> str:
    if val is None or val <= 0:
        return "Unavailable"
    cr = val / 1e7
    if cr >= 100_000:
        return f"₹{cr / 100_000:,.2f} L Cr"
    return f"₹{cr:,.0f} Cr"


def _fmt_ratio(val: Optional[float], suffix: str = "x") -> str:
    if val is None:
        return "Unavailable"
    return f"{val:.2f}{suffix}"


def _fmt_pct(val: Optional[float], already_percent: bool = False) -> str:
    if val is None:
        return "Unavailable"
    pct = val if already_percent else val * 100.0
    return f"{pct:.2f}%"


def _fmt_inr(val: Optional[float]) -> str:
    if val is None:
        return "Unavailable"
    return f"₹{val:,.2f}"


def get_fundamental_analysis(symbol: str) -> FundamentalAnalysisResponse:
    """Fetch fundamental metrics from Yahoo Finance; mark missing values Unavailable."""
    clean = validate_symbol(symbol)
    display_name = clean
    default_sector: Optional[str] = None
    for meta in TRACKED_NSE_STOCKS:
        if meta["symbol"].upper() == clean:
            display_name = str(meta["name"])
            default_sector = str(meta["sector"])
            break

    info: Dict[str, Any] = {}
    data_source = "Yahoo Finance (Company Fundamentals)"
    try:
        raw = yf.Ticker(clean).info
        if isinstance(raw, dict) and raw:
            info = raw
        else:
            data_source = "Yahoo Finance (Fundamentals Unavailable)"
    except Exception as exc:
        logger.warning("Failed to fetch yfinance fundamentals for %s: %s", clean, exc)
        data_source = "Yahoo Finance (Fundamentals Unavailable)"

    name = str(info.get("longName") or info.get("shortName") or display_name)
    sector = str(info.get("sector")) if info.get("sector") else default_sector
    industry = str(info.get("industry")) if info.get("industry") else None
    currency = str(info.get("currency") or "INR")
    current_price = _finite_float(info.get("currentPrice") or info.get("regularMarketPrice"))

    fy_end = info.get("lastFiscalYearEnd")
    reporting_period: Optional[str] = None
    if isinstance(fy_end, (int, float)) and fy_end > 0:
        reporting_period = f"FY End {datetime.fromtimestamp(fy_end, tz=timezone.utc).strftime('%Y-%m-%d')}"

    mcap = _finite_float(info.get("marketCap"))
    pe = _finite_float(info.get("trailingPE") or info.get("forwardPE"))
    eps = _finite_float(info.get("trailingEps") or info.get("forwardEps"))
    pb = _finite_float(info.get("priceToBook"))
    roe = _finite_float(info.get("returnOnEquity"))
    roa = _finite_float(info.get("returnOnAssets"))
    dte = _finite_float(info.get("debtToEquity"))
    rev = _finite_float(info.get("totalRevenue"))
    net_inc = _finite_float(info.get("netIncomeToCommon"))
    margin = _finite_float(info.get("profitMargins"))
    div_yield = _finite_float(info.get("dividendYield"))
    earn_growth = _finite_float(info.get("earningsGrowth") or info.get("earningsQuarterlyGrowth"))

    specs = [
        ("market_cap", "Market Capitalization", mcap, _fmt_crores(mcap), "Total equity market value of the company."),
        ("pe_ratio", "P/E Ratio", pe, _fmt_ratio(pe, "x"), "Share price divided by earnings per share."),
        ("eps", "EPS (TTM)", eps, _fmt_inr(eps), "Net profit attributable to each equity share."),
        ("pb_ratio", "Price-to-Book (P/B)", pb, _fmt_ratio(pb, "x"), "Market price relative to book value per share."),
        ("roe", "Return on Equity (ROE)", roe, _fmt_pct(roe), "Net income generated per unit of shareholders' equity."),
        ("roa", "Return on Assets (ROA)", roa, _fmt_pct(roa), "Net income generated per unit of total assets."),
        ("debt_to_equity", "Debt-to-Equity", dte, _fmt_ratio(dte, "%"), "Total debt relative to shareholders' equity."),
        ("revenue", "Total Revenue", rev, _fmt_crores(rev), "Top-line sales generated over the reporting period."),
        ("net_income", "Net Income", net_inc, _fmt_crores(net_inc), "Bottom-line profit after taxes and expenses."),
        ("profit_margin", "Profit Margin", margin, _fmt_pct(margin), "Percentage of revenue retained as net profit."),
        ("dividend_yield", "Dividend Yield", div_yield, _fmt_pct(div_yield, already_percent=True), "Annual dividend payout relative to share price."),
        ("earnings_growth", "Earnings Growth", earn_growth, _fmt_pct(earn_growth), "Year-over-year change in corporate earnings."),
    ]

    metrics: List[FundamentalMetricItem] = []
    unavailable_count = 0
    for key, label, raw_val, fmt_val, exp in specs:
        avail = raw_val is not None and fmt_val != "Unavailable"
        if not avail:
            unavailable_count += 1
        metrics.append(
            FundamentalMetricItem(
                key=key,
                label=label,
                value=round(raw_val, 4) if avail and raw_val is not None else None,
                formatted_value=fmt_val,
                available=avail,
                explanation=exp,
            )
        )

    return FundamentalAnalysisResponse(
        symbol=clean,
        name=name,
        sector=sector,
        industry=industry,
        currency=currency,
        current_price=round(current_price, 2) if current_price is not None else None,
        reporting_period=reporting_period,
        data_source=data_source,
        last_updated=datetime.now(timezone.utc).isoformat(),
        unavailable_count=unavailable_count,
        metrics=metrics,
        disclaimer=DISCLAIMER,
    )
