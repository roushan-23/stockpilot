"""ML Stock Price Prediction Service (Random Forest, XGBoost, and TensorFlow LSTM)."""

import logging
import math
import os
from datetime import date, datetime, timedelta
from typing import Dict, List, Optional, Tuple

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, root_mean_squared_error
from sklearn.preprocessing import MinMaxScaler
from sqlalchemy.orm import Session
from xgboost import XGBRegressor

from app.db.models import ModelMetric, Prediction, Stock
from app.schemas.analysis import (
    ForecastPoint,
    HorizonDays,
    ModelMetricsSummary,
    ModelType,
    StockPredictionResponse,
    TestComparisonPoint,
)
from app.services.market_data import get_stock_history

os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "2")
logger = logging.getLogger("stockpilot.ml_predictor")

MODEL_LABELS: Dict[ModelType, str] = {
    "random_forest": "Random Forest Regressor",
    "xgboost": "XGBoost Regressor",
    "lstm": "LSTM Neural Network (TensorFlow/Keras)",
}

DISCLAIMER = (
    "Machine learning forecasts are statistical projections based on historical price patterns. "
    "They are not financial advice and cannot account for sudden corporate, macroeconomic, or geopolitical events."
)


def _compute_mape(y_true: np.ndarray, y_pred: np.ndarray) -> float:
    eps = 1e-8
    pct = np.abs((y_true - y_pred) / np.maximum(np.abs(y_true), eps)) * 100.0
    return round(float(np.mean(pct)), 2)


def _build_lag_features(closes: np.ndarray) -> Tuple[np.ndarray, np.ndarray]:
    """Create strictly causal lag features (no future-data leakage)."""
    lookback = 10
    X_rows: List[List[float]] = []
    y_rows: List[float] = []

    for i in range(lookback, len(closes)):
        window = closes[i - lookback : i]
        last = window[-1]
        ret_1 = (last - window[-2]) / window[-2] if window[-2] > 0 else 0.0
        ret_5 = (last - window[-6]) / window[-6] if window[-6] > 0 else 0.0
        sma_5 = float(np.mean(window[-5:]))
        sma_10 = float(np.mean(window))
        std_5 = float(np.std(window[-5:]))
        X_rows.append(
            [
                float(window[-1]),
                float(window[-2]),
                float(window[-3]),
                float(window[-5]),
                float(window[0]),
                ret_1,
                ret_5,
                sma_5,
                sma_10,
                std_5,
            ]
        )
        y_rows.append(float(closes[i]))

    return np.array(X_rows, dtype=np.float64), np.array(y_rows, dtype=np.float64)


def _next_business_dates(last_date_str: str, horizon: int) -> List[date]:
    current = datetime.strptime(last_date_str, "%Y-%m-%d").date()
    dates: List[date] = []
    while len(dates) < horizon:
        current += timedelta(days=1)
        if current.weekday() < 5:
            dates.append(current)
    return dates


def _train_and_predict_tabular(
    model_type: ModelType,
    closes: np.ndarray,
    dates: List[str],
    horizon_days: int,
) -> Tuple[np.ndarray, np.ndarray, List[str], List[float], ModelMetricsSummary]:
    """Train Random Forest or XGBoost with strict chronological 70/15/15 split."""
    X, y = _build_lag_features(closes)
    target_dates = dates[10:]

    n = len(X)
    train_end = max(15, int(n * 0.70))
    val_end = max(train_end + 5, int(n * 0.85))
    if val_end >= n:
        val_end = n - max(5, int(n * 0.15))

    X_train, y_train = X[:train_end], y[:train_end]
    X_val, y_val = X[train_end:val_end], y[train_end:val_end]
    X_test, y_test = X[val_end:], y[val_end:]
    test_dates = target_dates[val_end:]

    if model_type == "random_forest":
        model = RandomForestRegressor(n_estimators=120, max_depth=8, random_state=42, n_jobs=-1)
        model.fit(X_train, y_train)
    else:
        model = XGBRegressor(
            n_estimators=140,
            max_depth=4,
            learning_rate=0.05,
            subsample=0.85,
            colsample_bytree=0.85,
            random_state=42,
            verbosity=0,
        )
        eval_set = [(X_val, y_val)] if len(X_val) > 0 else None
        model.fit(X_train, y_train, eval_set=eval_set, verbose=False)

    y_pred_test = model.predict(X_test)
    mae = round(float(mean_absolute_error(y_test, y_pred_test)), 2)
    rmse = round(float(root_mean_squared_error(y_test, y_pred_test)), 2)
    mape = _compute_mape(y_test, y_pred_test)

    # Recursive multi-step forecast using only past + predicted values
    rolling_closes = list(closes)
    future_preds: List[float] = []
    for _ in range(horizon_days):
        win = np.array(rolling_closes[-10:], dtype=np.float64)
        last = win[-1]
        ret_1 = (last - win[-2]) / win[-2] if win[-2] > 0 else 0.0
        ret_5 = (last - win[-6]) / win[-6] if win[-6] > 0 else 0.0
        feat = np.array(
            [
                [
                    float(win[-1]),
                    float(win[-2]),
                    float(win[-3]),
                    float(win[-5]),
                    float(win[0]),
                    ret_1,
                    ret_5,
                    float(np.mean(win[-5:])),
                    float(np.mean(win)),
                    float(np.std(win[-5:])),
                ]
            ],
            dtype=np.float64,
        )
        next_p = max(1.0, float(model.predict(feat)[0]))
        future_preds.append(round(next_p, 2))
        rolling_closes.append(next_p)

    metrics = ModelMetricsSummary(
        mae=mae,
        rmse=rmse,
        mape=mape,
        train_samples=len(X_train),
        val_samples=len(X_val),
        test_samples=len(X_test),
    )
    return y_test, y_pred_test, test_dates, future_preds, metrics


def _train_and_predict_lstm(
    closes: np.ndarray,
    dates: List[str],
    horizon_days: int,
) -> Tuple[np.ndarray, np.ndarray, List[str], List[float], ModelMetricsSummary]:
    """Train TensorFlow/Keras LSTM with scaler fit strictly on the training split."""
    import tensorflow as tf  # Lazy import so API startup stays fast

    tf.random.set_seed(42)
    lookback = 15

    n_total = len(closes)
    train_split_idx = max(lookback + 20, int(n_total * 0.70))

    scaler = MinMaxScaler(feature_range=(0.0, 1.0))
    scaler.fit(closes[:train_split_idx].reshape(-1, 1))
    scaled_all = scaler.transform(closes.reshape(-1, 1)).flatten()

    X_seq: List[np.ndarray] = []
    y_seq: List[float] = []
    seq_dates: List[str] = []
    for i in range(lookback, n_total):
        X_seq.append(scaled_all[i - lookback : i])
        y_seq.append(scaled_all[i])
        seq_dates.append(dates[i])

    X_arr = np.array(X_seq, dtype=np.float32).reshape(-1, lookback, 1)
    y_arr = np.array(y_seq, dtype=np.float32)

    n = len(X_arr)
    train_end = max(15, int(n * 0.70))
    val_end = max(train_end + 5, int(n * 0.85))
    if val_end >= n:
        val_end = n - max(5, int(n * 0.15))

    X_train, y_train = X_arr[:train_end], y_arr[:train_end]
    X_val, y_val = X_arr[train_end:val_end], y_arr[train_end:val_end]
    X_test, y_test_scaled = X_arr[val_end:], y_arr[val_end:]
    test_dates = seq_dates[val_end:]

    model = tf.keras.Sequential(
        [
            tf.keras.layers.Input(shape=(lookback, 1)),
            tf.keras.layers.LSTM(32, return_sequences=False),
            tf.keras.layers.Dropout(0.1),
            tf.keras.layers.Dense(1),
        ]
    )
    model.compile(optimizer=tf.keras.optimizers.Adam(learning_rate=0.005), loss="mse")
    model.fit(
        X_train,
        y_train,
        validation_data=(X_val, y_val) if len(X_val) > 0 else None,
        epochs=18,
        batch_size=16,
        verbose=0,
    )

    y_pred_scaled = model.predict(X_test, verbose=0).flatten()
    y_test = scaler.inverse_transform(y_test_scaled.reshape(-1, 1)).flatten()
    y_pred_test = scaler.inverse_transform(y_pred_scaled.reshape(-1, 1)).flatten()

    mae = round(float(mean_absolute_error(y_test, y_pred_test)), 2)
    rmse = round(float(root_mean_squared_error(y_test, y_pred_test)), 2)
    mape = _compute_mape(y_test, y_pred_test)

    # Recursive multi-step forecast
    rolling_scaled = list(scaled_all[-lookback:])
    future_preds: List[float] = []
    for _ in range(horizon_days):
        seq_in = np.array(rolling_scaled[-lookback:], dtype=np.float32).reshape(1, lookback, 1)
        next_scaled = float(model.predict(seq_in, verbose=0)[0][0])
        rolling_scaled.append(next_scaled)
        next_price = float(scaler.inverse_transform(np.array([[next_scaled]]))[0][0])
        future_preds.append(round(max(1.0, next_price), 2))

    metrics = ModelMetricsSummary(
        mae=mae,
        rmse=rmse,
        mape=mape,
        train_samples=len(X_train),
        val_samples=len(X_val),
        test_samples=len(X_test),
    )
    return y_test, y_pred_test, test_dates, future_preds, metrics


def _persist_prediction_records(
    db: Session,
    symbol: str,
    name: str,
    model_name: str,
    horizon_days: int,
    metrics: ModelMetricsSummary,
    forecast_points: List[ForecastPoint],
    confidence_score: float,
) -> None:
    """Persist Stock, ModelMetric, and Prediction records to the database."""
    try:
        stock = db.query(Stock).filter(Stock.symbol == symbol).first()
        if not stock:
            stock = Stock(symbol=symbol, name=name, exchange="NSE", currency="INR")
            db.add(stock)
            db.flush()

        metric_row = ModelMetric(
            stock_id=stock.id,
            model_name=model_name,
            horizon_days=horizon_days,
            mae=metrics.mae,
            rmse=metrics.rmse,
            mape=metrics.mape,
            train_samples=metrics.train_samples,
            test_samples=metrics.test_samples,
        )
        db.add(metric_row)

        today = date.today()
        for fp in forecast_points:
            db.add(
                Prediction(
                    stock_id=stock.id,
                    model_name=model_name,
                    horizon_days=horizon_days,
                    forecast_date=today,
                    target_date=datetime.strptime(fp.date, "%Y-%m-%d").date(),
                    predicted_price=fp.predicted_price,
                    confidence_lower=fp.confidence_lower,
                    confidence_upper=fp.confidence_upper,
                    confidence_score=confidence_score,
                )
            )
        db.commit()
    except Exception as exc:
        logger.warning("Failed to persist prediction records for %s: %s", symbol, exc)
        db.rollback()


def run_stock_prediction(
    symbol: str,
    model_type: ModelType = "random_forest",
    horizon_days: HorizonDays = 15,
    db: Optional[Session] = None,
) -> StockPredictionResponse:
    """Run chronological ML training, evaluation, and multi-day price forecasting."""
    history = get_stock_history(symbol=symbol, timeframe="1Y")
    df = pd.DataFrame([bar.model_dump() for bar in history.bars])
    if not df.empty:
        df["close"] = pd.to_numeric(df["close"], errors="coerce")
        df = df.dropna(subset=["close"])
        df = df[df["close"] > 0].reset_index(drop=True)
    if df.empty or len(df) < 45:
        raise ValueError(f"Insufficient historical data ({len(df)} valid bars) to train ML model for {symbol}.")

    closes = df["close"].astype(float).to_numpy()
    dates = df["date"].astype(str).tolist()
    current_price = round(float(closes[-1]), 2)

    if model_type == "lstm":
        y_test, y_pred_test, test_dates, future_preds, metrics = _train_and_predict_lstm(
            closes, dates, horizon_days
        )
    else:
        y_test, y_pred_test, test_dates, future_preds, metrics = _train_and_predict_tabular(
            model_type, closes, dates, horizon_days
        )

    if len(y_test) < 2:
        raise ValueError(f"Insufficient out-of-sample test bars ({len(y_test)}) for {symbol}.")

    naive_prev = np.roll(y_test, 1)
    naive_prev[0] = y_test[0]
    naive_mape = _compute_mape(y_test, naive_prev)

    confidence_score = round(max(25.0, min(95.0, 100.0 - metrics.mape * 2.2)), 1)

    future_dates = _next_business_dates(dates[-1], horizon_days)
    forecast_points: List[ForecastPoint] = []
    for step_idx, (f_date, f_price) in enumerate(zip(future_dates, future_preds), start=1):
        band = max(f_price * 0.01, metrics.rmse * math.sqrt(step_idx / 4.0))
        forecast_points.append(
            ForecastPoint(
                date=f_date.isoformat(),
                predicted_price=f_price,
                confidence_lower=round(max(1.0, f_price - band), 2),
                confidence_upper=round(f_price + band, 2),
                is_forecast=True,
            )
        )

    test_comparison = [
        TestComparisonPoint(
            date=d,
            actual_price=round(float(act), 2),
            predicted_price=round(float(pred), 2),
        )
        for d, act, pred in zip(test_dates, y_test, y_pred_test)
    ]

    tail_start = max(0, len(closes) - 30)
    historical_tail = [
        TestComparisonPoint(
            date=dates[i],
            actual_price=round(float(closes[i]), 2),
            predicted_price=round(float(closes[i]), 2),
        )
        for i in range(tail_start, len(closes))
    ]

    predicted_end = forecast_points[-1].predicted_price
    expected_change_pct = round(((predicted_end - current_price) / current_price) * 100.0, 2)

    if db is not None:
        _persist_prediction_records(
            db=db,
            symbol=history.symbol,
            name=history.name,
            model_name=model_type,
            horizon_days=horizon_days,
            metrics=metrics,
            forecast_points=forecast_points,
            confidence_score=confidence_score,
        )

    limitations = [
        "Models rely solely on historical closing prices and causal lag features; unexpected earnings or macro shocks are not modeled.",
        "Recursive multi-step forecasting accumulates uncertainty as the horizon increases (7 → 15 → 30 days).",
        f"Evaluated on a chronological out-of-sample test split of {metrics.test_samples} trading days (Model MAPE {metrics.mape:.2f}% vs Naive baseline {naive_mape:.2f}%).",
    ]
    if history.is_demo_data:
        limitations.append(
            "Trained on DEMO DATA fallback bars because Yahoo Finance history was unavailable; do not treat as live market output."
        )

    return StockPredictionResponse(
        symbol=history.symbol,
        name=history.name,
        model=model_type,
        model_label=MODEL_LABELS[model_type],
        horizon_days=horizon_days,
        current_price=current_price,
        predicted_end_price=predicted_end,
        expected_change_percent=expected_change_pct,
        confidence_score=confidence_score,
        is_demo_data=history.is_demo_data,
        data_source=history.data_source,
        metrics=metrics,
        historical_tail=historical_tail,
        test_comparison=test_comparison,
        forecast=forecast_points,
        limitations=limitations,
        disclaimer=DISCLAIMER,
    )
