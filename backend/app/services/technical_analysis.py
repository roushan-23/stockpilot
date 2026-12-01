"""Explainable Buy/Sell/Hold technical analysis using RSI, MACD, MAs, and Volume."""

from typing import List

import numpy as np
import pandas as pd

from app.schemas.analysis import IndicatorSignalDetail, TechnicalAnalysisResponse
from app.services.market_data import get_stock_history

DISCLAIMER = (
    "Analytical indicators are derived from historical price and volume patterns for educational "
    "purposes only and do not constitute guaranteed investment advice."
)


def _compute_rsi(close: pd.Series, period: int = 14) -> float:
    delta = close.diff()
    gain = delta.clip(lower=0.0)
    loss = -delta.clip(upper=0.0)
    avg_gain = gain.ewm(alpha=1 / period, min_periods=period, adjust=False).mean()
    avg_loss = loss.ewm(alpha=1 / period, min_periods=period, adjust=False).mean()
    last_loss = float(avg_loss.iloc[-1])
    if last_loss == 0.0:
        return 100.0
    rs = float(avg_gain.iloc[-1]) / last_loss
    return round(100.0 - (100.0 / (1.0 + rs)), 2)


def analyze_technical_signals(symbol: str) -> TechnicalAnalysisResponse:
    """Compute RSI, MACD, SMA/EMA, and Volume signals for an NSE/BSE symbol."""
    history = get_stock_history(symbol=symbol, timeframe="1Y")
    df = pd.DataFrame([bar.model_dump() for bar in history.bars])
    if df.empty or len(df) < 30:
        raise ValueError(f"Insufficient historical bars to analyze {symbol}.")

    close = df["close"].astype(float)
    volume = df["volume"].astype(float)
    current_price = round(float(close.iloc[-1]), 2)

    rsi_14 = _compute_rsi(close, period=14)

    ema_12 = close.ewm(span=12, adjust=False).mean()
    ema_26 = close.ewm(span=26, adjust=False).mean()
    macd_series = ema_12 - ema_26
    signal_series = macd_series.ewm(span=9, adjust=False).mean()
    macd_val = round(float(macd_series.iloc[-1]), 2)
    macd_sig = round(float(signal_series.iloc[-1]), 2)
    macd_hist = round(macd_val - macd_sig, 2)

    sma_20 = round(float(close.rolling(window=min(20, len(close))).mean().iloc[-1]), 2)
    sma_50 = round(float(close.rolling(window=min(50, len(close))).mean().iloc[-1]), 2)
    ema_20 = round(float(close.ewm(span=20, adjust=False).mean().iloc[-1]), 2)

    avg_vol_20 = float(volume.rolling(window=min(20, len(volume))).mean().iloc[-1])
    latest_vol = float(volume.iloc[-1])
    volume_ratio = round(latest_vol / avg_vol_20, 2) if avg_vol_20 > 0 else 1.0

    indicators: List[IndicatorSignalDetail] = []
    score = 0

    # 1. RSI Rule
    if rsi_14 < 35:
        rsi_sig = "BUY"
        score += 25
        rsi_exp = f"RSI(14) at {rsi_14} indicates oversold territory (< 35), suggesting potential upward mean reversion."
    elif rsi_14 > 68:
        rsi_sig = "SELL"
        score -= 25
        rsi_exp = f"RSI(14) at {rsi_14} indicates overbought territory (> 68), signaling elevated pullback risk."
    else:
        rsi_sig = "HOLD"
        rsi_exp = f"RSI(14) at {rsi_14} is in neutral momentum range (35–68)."
    indicators.append(
        IndicatorSignalDetail(indicator="RSI (14)", value=f"{rsi_14:.2f}", signal=rsi_sig, explanation=rsi_exp)
    )

    # 2. MACD Rule
    if macd_val > macd_sig and macd_hist > 0:
        macd_s = "BUY"
        score += 25
        macd_exp = f"MACD ({macd_val}) is above Signal ({macd_sig}) with positive histogram ({macd_hist}), indicating bullish momentum."
    elif macd_val < macd_sig and macd_hist < 0:
        macd_s = "SELL"
        score -= 25
        macd_exp = f"MACD ({macd_val}) is below Signal ({macd_sig}) with negative histogram ({macd_hist}), indicating bearish momentum."
    else:
        macd_s = "HOLD"
        macd_exp = f"MACD ({macd_val}) and Signal ({macd_sig}) are converging without a decisive crossover."
    indicators.append(
        IndicatorSignalDetail(
            indicator="MACD (12, 26, 9)",
            value=f"{macd_val:.2f} / {macd_sig:.2f}",
            signal=macd_s,
            explanation=macd_exp,
        )
    )

    # 3. Moving Averages Rule
    if current_price > sma_20 and sma_20 > sma_50:
        ma_sig = "BUY"
        score += 25
        ma_exp = f"Price (₹{current_price}) trades above SMA-20 (₹{sma_20}) and SMA-20 > SMA-50 (₹{sma_50}), confirming an uptrend."
    elif current_price < sma_20 and sma_20 < sma_50:
        ma_sig = "SELL"
        score -= 25
        ma_exp = f"Price (₹{current_price}) trades below SMA-20 (₹{sma_20}) and SMA-20 < SMA-50 (₹{sma_50}), confirming a downtrend."
    else:
        ma_sig = "HOLD"
        ma_exp = f"Price (₹{current_price}) is mixed relative to SMA-20 (₹{sma_20}) and SMA-50 (₹{sma_50})."
    indicators.append(
        IndicatorSignalDetail(
            indicator="Moving Averages (20/50)",
            value=f"₹{sma_20:.2f} / ₹{sma_50:.2f}",
            signal=ma_sig,
            explanation=ma_exp,
        )
    )

    # 4. Volume Confirmation Rule
    prev_close = float(close.iloc[-2]) if len(close) >= 2 else current_price
    day_up = current_price >= prev_close
    if volume_ratio >= 1.25 and day_up:
        vol_sig = "BUY"
        score += 25
        vol_exp = f"Volume is {volume_ratio:.2f}x the 20-day average on an up-session, confirming buyer participation."
    elif volume_ratio >= 1.25 and not day_up:
        vol_sig = "SELL"
        score -= 25
        vol_exp = f"Volume is {volume_ratio:.2f}x the 20-day average on a down-session, indicating distribution pressure."
    else:
        vol_sig = "HOLD"
        vol_exp = f"Volume is {volume_ratio:.2f}x the 20-day average, showing normal trading activity."
    indicators.append(
        IndicatorSignalDetail(
            indicator="Volume Ratio (vs 20D)",
            value=f"{volume_ratio:.2f}x",
            signal=vol_sig,
            explanation=vol_exp,
        )
    )

    if score >= 25:
        overall = "BUY"
    elif score <= -25:
        overall = "SELL"
    else:
        overall = "HOLD"

    confidence = round(min(92.0, max(35.0, 50.0 + abs(score) * 0.4)), 1)

    return TechnicalAnalysisResponse(
        symbol=history.symbol,
        name=history.name,
        current_price=current_price,
        overall_signal=overall,
        signal_score=float(np.clip(score, -100, 100)),
        confidence_percent=confidence,
        rsi_14=rsi_14,
        macd=macd_val,
        macd_signal=macd_sig,
        macd_histogram=macd_hist,
        sma_20=sma_20,
        sma_50=sma_50,
        ema_20=ema_20,
        volume_ratio=volume_ratio,
        is_demo_data=history.is_demo_data,
        data_source=history.data_source,
        indicators=indicators,
        disclaimer=DISCLAIMER,
    )
