"""Explainable Buy/Sell/Hold technical analysis using RSI, MACD, MAs, Bollinger, ATR, Stoch, OBV, VWAP & S/R."""

from typing import List, Optional

import numpy as np
import pandas as pd

from app.schemas.analysis import (
    IndicatorSignalDetail,
    TechnicalAnalysisResponse,
    TechnicalChartPoint,
)
from app.services.market_data import get_stock_history

DISCLAIMER = (
    "Analytical indicators are derived from historical price and volume patterns for educational "
    "purposes only and do not constitute guaranteed trading signals or investment advice."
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


def _safe_opt_float(val: object) -> Optional[float]:
    try:
        f = float(val)  # type: ignore[arg-type]
        return round(f, 2) if np.isfinite(f) else None
    except (TypeError, ValueError):
        return None


def analyze_technical_signals(
    symbol: str,
    rsi_period: int = 14,
    sma_short: int = 20,
    sma_long: int = 50,
    bb_period: int = 20,
    atr_period: int = 14,
    stoch_period: int = 14,
) -> TechnicalAnalysisResponse:
    """Compute configurable technical indicators, chart series, and explainable signals."""
    rsi_period = max(5, min(50, rsi_period))
    sma_short = max(5, min(60, sma_short))
    sma_long = max(sma_short + 5, min(200, sma_long))
    bb_period = max(10, min(60, bb_period))
    atr_period = max(5, min(50, atr_period))
    stoch_period = max(5, min(50, stoch_period))

    history = get_stock_history(symbol=symbol, timeframe="1Y")
    df = pd.DataFrame([bar.model_dump() for bar in history.bars])
    if not df.empty:
        for col in ("open", "high", "low", "close"):
            df[col] = pd.to_numeric(df[col], errors="coerce")
        df["volume"] = pd.to_numeric(df["volume"], errors="coerce").fillna(0)
        df = df.dropna(subset=["close", "high", "low"]).reset_index(drop=True)
    if df.empty or len(df) < 30:
        raise ValueError(f"Insufficient historical bars ({len(df)}) to analyze {symbol}.")

    close = df["close"].astype(float)
    high = df["high"].astype(float)
    low = df["low"].astype(float)
    volume = df["volume"].astype(float)
    current_price = round(float(close.iloc[-1]), 2)

    rsi_val = _compute_rsi(close, period=rsi_period)

    ema_12 = close.ewm(span=12, adjust=False).mean()
    ema_26 = close.ewm(span=26, adjust=False).mean()
    macd_series = ema_12 - ema_26
    signal_series = macd_series.ewm(span=9, adjust=False).mean()
    macd_val = round(float(macd_series.iloc[-1]), 2)
    macd_sig = round(float(signal_series.iloc[-1]), 2)
    macd_hist = round(macd_val - macd_sig, 2)

    sma_short_series = close.rolling(window=min(sma_short, len(close))).mean()
    sma_long_series = close.rolling(window=min(sma_long, len(close))).mean()
    ema_short_series = close.ewm(span=sma_short, adjust=False).mean()

    sma_20 = round(float(sma_short_series.iloc[-1]), 2)
    sma_50 = round(float(sma_long_series.iloc[-1]), 2)
    ema_20 = round(float(ema_short_series.iloc[-1]), 2)

    # Bollinger Bands
    bb_mid_series = close.rolling(window=min(bb_period, len(close))).mean()
    bb_std_series = close.rolling(window=min(bb_period, len(close))).std(ddof=0)
    bb_upper_series = bb_mid_series + 2.0 * bb_std_series
    bb_lower_series = bb_mid_series - 2.0 * bb_std_series
    bb_upper = _safe_opt_float(bb_upper_series.iloc[-1])
    bb_middle = _safe_opt_float(bb_mid_series.iloc[-1])
    bb_lower = _safe_opt_float(bb_lower_series.iloc[-1])

    # ATR (Average True Range)
    prev_close_series = close.shift(1).fillna(close)
    tr = pd.concat(
        [
            high - low,
            (high - prev_close_series).abs(),
            (low - prev_close_series).abs(),
        ],
        axis=1,
    ).max(axis=1)
    atr_series = tr.rolling(window=min(atr_period, len(tr))).mean()
    atr_val = _safe_opt_float(atr_series.iloc[-1])

    # Stochastic Oscillator (%K, %D)
    low_min = low.rolling(window=min(stoch_period, len(low))).min()
    high_max = high.rolling(window=min(stoch_period, len(high))).max()
    denom = (high_max - low_min).replace(0.0, np.nan)
    stoch_k_series = ((close - low_min) / denom) * 100.0
    stoch_d_series = stoch_k_series.rolling(window=3).mean()
    stoch_k = _safe_opt_float(stoch_k_series.iloc[-1])
    stoch_d = _safe_opt_float(stoch_d_series.iloc[-1])

    # On-Balance Volume (OBV)
    direction = np.sign(close.diff().fillna(0.0))
    obv_series = (direction * volume).cumsum()
    obv_val = _safe_opt_float(obv_series.iloc[-1])

    # Period VWAP (last 20 trading sessions where volume > 0)
    recent_20 = df.tail(20)
    vol_sum_20 = float(recent_20["volume"].sum())
    vwap_val: Optional[float] = None
    if vol_sum_20 > 0:
        typical_price = (recent_20["high"] + recent_20["low"] + recent_20["close"]) / 3.0
        vwap_val = _safe_opt_float((typical_price * recent_20["volume"]).sum() / vol_sum_20)

    # Support & Resistance (20-session rolling floor/ceiling)
    support_level = _safe_opt_float(recent_20["low"].min())
    resistance_level = _safe_opt_float(recent_20["high"].max())

    avg_vol_20 = float(volume.rolling(window=min(20, len(volume))).mean().iloc[-1])
    latest_vol = float(volume.iloc[-1])
    volume_ratio = round(latest_vol / avg_vol_20, 2) if avg_vol_20 > 0 else 1.0

    indicators: List[IndicatorSignalDetail] = []
    score = 0

    # 1. RSI Rule
    if rsi_val < 35:
        rsi_sig = "BUY"
        score += 20
        rsi_exp = f"RSI({rsi_period}) at {rsi_val} is in oversold territory (< 35), suggesting potential upward mean reversion."
    elif rsi_val > 68:
        rsi_sig = "SELL"
        score -= 20
        rsi_exp = f"RSI({rsi_period}) at {rsi_val} is in overbought territory (> 68), signaling elevated pullback risk."
    else:
        rsi_sig = "HOLD"
        rsi_exp = f"RSI({rsi_period}) at {rsi_val} is in neutral momentum range (35–68)."
    indicators.append(
        IndicatorSignalDetail(indicator=f"RSI ({rsi_period})", value=f"{rsi_val:.2f}", signal=rsi_sig, explanation=rsi_exp)
    )

    # 2. MACD Rule
    if macd_val > macd_sig and macd_hist > 0:
        macd_s = "BUY"
        score += 20
        macd_exp = f"MACD ({macd_val}) is above Signal ({macd_sig}) with positive histogram ({macd_hist}), indicating bullish momentum."
    elif macd_val < macd_sig and macd_hist < 0:
        macd_s = "SELL"
        score -= 20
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
        score += 20
        ma_exp = f"Price (₹{current_price}) trades above SMA-{sma_short} (₹{sma_20}) and SMA-{sma_short} > SMA-{sma_long} (₹{sma_50}), confirming an uptrend."
    elif current_price < sma_20 and sma_20 < sma_50:
        ma_sig = "SELL"
        score -= 20
        ma_exp = f"Price (₹{current_price}) trades below SMA-{sma_short} (₹{sma_20}) and SMA-{sma_short} < SMA-{sma_long} (₹{sma_50}), confirming a downtrend."
    else:
        ma_sig = "HOLD"
        ma_exp = f"Price (₹{current_price}) is mixed relative to SMA-{sma_short} (₹{sma_20}) and SMA-{sma_long} (₹{sma_50})."
    indicators.append(
        IndicatorSignalDetail(
            indicator=f"Moving Averages ({sma_short}/{sma_long})",
            value=f"₹{sma_20:.2f} / ₹{sma_50:.2f}",
            signal=ma_sig,
            explanation=ma_exp,
        )
    )

    # 4. Bollinger Bands Rule
    if bb_lower is not None and bb_upper is not None:
        if current_price <= bb_lower:
            bb_sig = "BUY"
            score += 15
            bb_exp = f"Price (₹{current_price}) is near/below Lower Bollinger Band (₹{bb_lower}), indicating statistical stretch."
        elif current_price >= bb_upper:
            bb_sig = "SELL"
            score -= 15
            bb_exp = f"Price (₹{current_price}) is near/above Upper Bollinger Band (₹{bb_upper}), indicating extended upside."
        else:
            bb_sig = "HOLD"
            bb_exp = f"Price trades inside Bollinger Bands (₹{bb_lower} – ₹{bb_upper}), indicating normal volatility."
        indicators.append(
            IndicatorSignalDetail(
                indicator=f"Bollinger Bands ({bb_period}, 2σ)",
                value=f"₹{bb_lower:.2f} – ₹{bb_upper:.2f}",
                signal=bb_sig,
                explanation=bb_exp,
            )
        )

    # 5. Stochastic Oscillator Rule
    if stoch_k is not None and stoch_d is not None:
        if stoch_k < 20:
            st_sig = "BUY"
            score += 10
            st_exp = f"Stochastic %K ({stoch_k:.1f}) is below 20 (oversold zone)."
        elif stoch_k > 80:
            st_sig = "SELL"
            score -= 10
            st_exp = f"Stochastic %K ({stoch_k:.1f}) is above 80 (overbought zone)."
        else:
            st_sig = "HOLD"
            st_exp = f"Stochastic %K ({stoch_k:.1f}) / %D ({stoch_d:.1f}) is in neutral range."
        indicators.append(
            IndicatorSignalDetail(
                indicator=f"Stochastic ({stoch_period}, 3)",
                value=f"{stoch_k:.1f}% / {stoch_d:.1f}%",
                signal=st_sig,
                explanation=st_exp,
            )
        )

    # 6. Volume Confirmation Rule
    prev_close = float(close.iloc[-2]) if len(close) >= 2 else current_price
    day_up = current_price >= prev_close
    if volume_ratio >= 1.25 and day_up:
        vol_sig = "BUY"
        score += 15
        vol_exp = f"Volume is {volume_ratio:.2f}x the 20-day average on an up-session, confirming buyer participation."
    elif volume_ratio >= 1.25 and not day_up:
        vol_sig = "SELL"
        score -= 15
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

    if score >= 20:
        overall = "BUY"
    elif score <= -20:
        overall = "SELL"
    else:
        overall = "HOLD"

    confidence = round(min(92.0, max(35.0, 50.0 + abs(score) * 0.4)), 1)

    tail_len = min(60, len(df))
    start_idx = len(df) - tail_len
    chart_series: List[TechnicalChartPoint] = []
    for i in range(start_idx, len(df)):
        chart_series.append(
            TechnicalChartPoint(
                date=str(df.loc[i, "date"]),
                close=round(float(close.iloc[i]), 2),
                sma_short=_safe_opt_float(sma_short_series.iloc[i]),
                sma_long=_safe_opt_float(sma_long_series.iloc[i]),
                ema_short=_safe_opt_float(ema_short_series.iloc[i]),
                bb_upper=_safe_opt_float(bb_upper_series.iloc[i]),
                bb_lower=_safe_opt_float(bb_lower_series.iloc[i]),
                volume=int(volume.iloc[i]),
            )
        )

    return TechnicalAnalysisResponse(
        symbol=history.symbol,
        name=history.name,
        current_price=current_price,
        overall_signal=overall,
        signal_score=float(np.clip(score, -100, 100)),
        confidence_percent=confidence,
        rsi_14=rsi_val,
        macd=macd_val,
        macd_signal=macd_sig,
        macd_histogram=macd_hist,
        sma_20=sma_20,
        sma_50=sma_50,
        ema_20=ema_20,
        volume_ratio=volume_ratio,
        bollinger_upper=bb_upper,
        bollinger_middle=bb_middle,
        bollinger_lower=bb_lower,
        atr_14=atr_val,
        stochastic_k=stoch_k,
        stochastic_d=stoch_d,
        obv=obv_val,
        vwap=vwap_val,
        support_level=support_level,
        resistance_level=resistance_level,
        chart_series=chart_series,
        is_demo_data=history.is_demo_data,
        data_source=history.data_source,
        indicators=indicators,
        disclaimer=DISCLAIMER,
    )
