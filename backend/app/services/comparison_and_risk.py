"""Stock Comparison (fundamentals + normalized 1Y returns) and Risk Analysis services."""

import logging
import math
from typing import Dict, List, Optional

import numpy as np
import pandas as pd
import yfinance as yf

from app.schemas.phase5 import (
    DrawdownPoint,
    NormalizedComparisonPoint,
    RiskAnalysisResponse,
    RiskRuleEvaluation,
    StockComparisonItem,
    StockComparisonResponse,
)
from app.services.market_data import TRACKED_NSE_STOCKS, get_stock_history

logger = logging.getLogger("stockpilot.phase5")

# Fallback fundamental reference (clearly marked is_demo_data when live info is unavailable)
DEMO_FUNDAMENTALS: Dict[str, dict] = {
    "RELIANCE.NS": {"mcap_cr": 1845000.0, "pe": 26.4, "rev_cr": 901000.0, "profit_cr": 69600.0},
    "TCS.NS": {"mcap_cr": 1495000.0, "pe": 30.2, "rev_cr": 240893.0, "profit_cr": 45908.0},
    "HDFCBANK.NS": {"mcap_cr": 1325000.0, "pe": 19.1, "rev_cr": 283649.0, "profit_cr": 60812.0},
    "INFY.NS": {"mcap_cr": 772000.0, "pe": 27.8, "rev_cr": 153670.0, "profit_cr": 26233.0},
    "ICICIBANK.NS": {"mcap_cr": 908000.0, "pe": 19.8, "rev_cr": 165820.0, "profit_cr": 40888.0},
    "SBIN.NS": {"mcap_cr": 731000.0, "pe": 10.6, "rev_cr": 415000.0, "profit_cr": 61077.0},
}


def _to_crores(val: object) -> Optional[float]:
    try:
        num = float(val)  # type: ignore[arg-type]
        if math.isfinite(num) and num > 0:
            return round(num / 1e7, 2)  # 1 Crore = 10^7 INR
    except (TypeError, ValueError):
        pass
    return None


def _to_float(val: object) -> Optional[float]:
    try:
        num = float(val)  # type: ignore[arg-type]
        return round(num, 2) if math.isfinite(num) else None
    except (TypeError, ValueError):
        return None


def compare_stocks(symbols: List[str]) -> StockComparisonResponse:
    """Compare 2-5 NSE/BSE stocks on fundamentals and normalized 1Y returns."""
    clean_symbols: List[str] = []
    for sym in symbols:
        s = sym.strip().upper()
        if not s:
            continue
        if "." not in s and not s.startswith("^"):
            s = f"{s}.NS"
        if s not in clean_symbols:
            clean_symbols.append(s)

    if len(clean_symbols) < 2:
        raise ValueError("Please provide at least 2 distinct stock symbols to compare.")
    clean_symbols = clean_symbols[:5]

    items: List[StockComparisonItem] = []
    series_by_symbol: Dict[str, Dict[str, float]] = {}
    any_demo = False

    for sym in clean_symbols:
        hist = get_stock_history(sym, timeframe="1Y")
        if hist.is_demo_data:
            any_demo = True

        bars = hist.bars
        first_close = bars[0].close if bars else 1.0
        last_close = bars[-1].close if bars else 0.0
        ret_1y = round(((last_close - first_close) / first_close) * 100.0, 2) if first_close > 0 else 0.0

        closes_arr = np.array([b.close for b in bars], dtype=float)
        vols_arr = np.array([b.volume for b in bars], dtype=float)
        vol_pct: Optional[float] = None
        rsi_val: Optional[float] = None
        avg_vol: Optional[int] = int(np.mean(vols_arr)) if len(vols_arr) > 0 else None

        if len(closes_arr) >= 15:
            rets = np.diff(closes_arr) / np.where(closes_arr[:-1] > 0, closes_arr[:-1], 1.0)
            vol_pct = round(float(np.std(rets, ddof=1) * math.sqrt(252) * 100.0), 2)
            s_close = pd.Series(closes_arr)
            delta = s_close.diff()
            gain = delta.clip(lower=0.0).ewm(alpha=1 / 14, min_periods=14, adjust=False).mean()
            loss = (-delta.clip(upper=0.0)).ewm(alpha=1 / 14, min_periods=14, adjust=False).mean()
            last_loss = float(loss.iloc[-1])
            rsi_val = 100.0 if last_loss == 0.0 else round(100.0 - (100.0 / (1.0 + float(gain.iloc[-1]) / last_loss)), 2)

        norm_map: Dict[str, float] = {}
        for bar in bars:
            norm_map[bar.date] = round((bar.close / first_close) * 100.0, 2) if first_close > 0 else 100.0
        series_by_symbol[sym] = norm_map

        sector = "Equity"
        for meta in TRACKED_NSE_STOCKS:
            if meta["symbol"].upper() == sym:
                sector = str(meta["sector"])
                break

        mcap_cr = None
        pe_ratio = None
        rev_cr = None
        profit_cr = None
        used_demo_fund = False

        try:
            info = yf.Ticker(sym).info or {}
            mcap_cr = _to_crores(info.get("marketCap"))
            pe_ratio = _to_float(info.get("trailingPE") or info.get("forwardPE"))
            rev_cr = _to_crores(info.get("totalRevenue"))
            profit_cr = _to_crores(info.get("netIncomeToCommon"))
            if info.get("sector"):
                sector = str(info["sector"])
        except Exception as exc:
            logger.warning("Failed to fetch yfinance info for %s: %s", sym, exc)

        if mcap_cr is None and sym in DEMO_FUNDAMENTALS:
            demo_f = DEMO_FUNDAMENTALS[sym]
            mcap_cr = demo_f["mcap_cr"]
            pe_ratio = pe_ratio or demo_f["pe"]
            rev_cr = rev_cr or demo_f["rev_cr"]
            profit_cr = profit_cr or demo_f["profit_cr"]
            used_demo_fund = True
            any_demo = True

        items.append(
            StockComparisonItem(
                symbol=sym,
                name=hist.name,
                sector=sector,
                current_price=round(last_close, 2),
                market_cap_cr=mcap_cr,
                pe_ratio=pe_ratio,
                revenue_cr=rev_cr,
                net_profit_cr=profit_cr,
                return_1y_percent=ret_1y,
                volatility_percent=vol_pct,
                avg_volume=avg_vol,
                rsi_14=rsi_val,
                is_demo_data=hist.is_demo_data or used_demo_fund,
            )
        )

    # Align on common dates
    common_dates = sorted(set.intersection(*(set(m.keys()) for m in series_by_symbol.values())))
    if not common_dates:
        common_dates = sorted(series_by_symbol[clean_symbols[0]].keys())

    normalized_series = [
        NormalizedComparisonPoint(
            date=d,
            values={sym: series_by_symbol[sym].get(d, 100.0) for sym in clean_symbols},
        )
        for d in common_dates
    ]

    return StockComparisonResponse(
        symbols=clean_symbols,
        stocks=items,
        normalized_series=normalized_series,
        is_demo_data=any_demo,
        data_source="Yahoo Finance (NSE/BSE)" if not any_demo else "Yahoo Finance + DEMO DATA fallback",
    )


def analyze_stock_risk(symbol: str) -> RiskAnalysisResponse:
    """Compute volatility, max drawdown, 95% VaR, and transparent Low/Medium/High risk."""
    clean_symbol = symbol.strip().upper()
    if "." not in clean_symbol and not clean_symbol.startswith("^"):
        clean_symbol = f"{clean_symbol}.NS"

    hist = get_stock_history(clean_symbol, timeframe="1Y")
    df = pd.DataFrame([b.model_dump() for b in hist.bars])
    if df.empty or len(df) < 20:
        raise ValueError(f"Insufficient historical bars to compute risk metrics for {clean_symbol}.")

    closes = df["close"].astype(float)
    returns = closes.pct_change().dropna()
    current_price = round(float(closes.iloc[-1]), 2)

    ann_vol = round(float(returns.std(ddof=1) * math.sqrt(252) * 100.0), 2)
    ann_ret = round(float(((closes.iloc[-1] / closes.iloc[0]) - 1.0) * 100.0), 2)
    var_95 = round(float(np.percentile(returns, 5) * 100.0), 2)

    cum_max = closes.cummax()
    drawdown_pct = ((closes - cum_max) / cum_max) * 100.0
    max_dd = round(float(drawdown_pct.min()), 2)

    rolling_vol = returns.rolling(window=20).std(ddof=1) * math.sqrt(252) * 100.0

    # Transparent rule-based risk classification
    if ann_vol >= 32.0 or max_dd <= -30.0:
        risk_cat = "High"
    elif ann_vol < 20.0 and max_dd > -15.0:
        risk_cat = "Low"
    else:
        risk_cat = "Medium"

    rules = [
        RiskRuleEvaluation(
            rule="Annualized Volatility",
            observed=f"{ann_vol:.2f}%",
            threshold="Low < 20% | Medium 20–32% | High ≥ 32%",
        ),
        RiskRuleEvaluation(
            rule="Maximum Drawdown (1Y)",
            observed=f"{max_dd:.2f}%",
            threshold="Low > -15% | Medium -15% to -30% | High ≤ -30%",
        ),
        RiskRuleEvaluation(
            rule="Daily 95% Value at Risk (VaR)",
            observed=f"{var_95:.2f}%",
            threshold="95% confidence worst expected 1-day move from 1Y history",
        ),
    ]

    drawdown_series: List[DrawdownPoint] = []
    for idx, row in df.iterrows():
        rv = rolling_vol.iloc[idx] if idx < len(rolling_vol) and pd.notna(rolling_vol.iloc[idx]) else ann_vol
        drawdown_series.append(
            DrawdownPoint(
                date=str(row["date"]),
                drawdown_percent=round(float(drawdown_pct.iloc[idx]), 2),
                rolling_vol_percent=round(float(rv), 2),
            )
        )

    return RiskAnalysisResponse(
        symbol=hist.symbol,
        name=hist.name,
        current_price=current_price,
        annualized_volatility_percent=ann_vol,
        max_drawdown_percent=max_dd,
        var_95_daily_percent=var_95,
        annualized_return_percent=ann_ret,
        risk_category=risk_cat,
        rules_evaluated=rules,
        drawdown_series=drawdown_series,
        is_demo_data=hist.is_demo_data,
        data_source=hist.data_source,
    )
