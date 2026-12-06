"""AI Stock Prediction & Buy/Sell/Hold Technical Analysis endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.api.deps import get_optional_user
from app.db.models import User
from app.db.session import get_db
from app.schemas.analysis import (
    FundamentalAnalysisResponse,
    ModelType,
    StockPredictionResponse,
    TechnicalAnalysisResponse,
)
from app.services.fundamentals_service import get_fundamental_analysis
from app.services.market_data import validate_symbol
from app.services.ml_predictor import run_stock_prediction
from app.services.technical_analysis import analyze_technical_signals

router = APIRouter(prefix="/analysis", tags=["AI Prediction & Technical Signals"])


@router.get("/predict/{symbol}", response_model=StockPredictionResponse)
def predict_stock_price(
    symbol: str,
    model: ModelType = Query(default="random_forest", description="ML model: random_forest, xgboost, or lstm"),
    horizon: int = Query(default=15, description="Forecast horizon in trading days: 7, 15, or 30"),
    db: Session = Depends(get_db),
    _current_user: User | None = Depends(get_optional_user),
) -> StockPredictionResponse:
    """Train on chronological historical prices and forecast 7, 15, or 30 days ahead."""
    clean_symbol = symbol.strip().upper()
    if not clean_symbol or len(clean_symbol) > 32:
        raise HTTPException(status_code=400, detail="Invalid stock symbol.")
    if horizon not in (7, 15, 30):
        raise HTTPException(status_code=400, detail="Horizon must be 7, 15, or 30.")
    try:
        return run_stock_prediction(
            symbol=clean_symbol,
            model_type=model,
            horizon_days=horizon,  # type: ignore[arg-type]
            db=db,
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@router.get("/signals/{symbol}", response_model=TechnicalAnalysisResponse)
def get_technical_signals(
    symbol: str,
    rsi_period: int = Query(default=14, ge=5, le=50),
    sma_short: int = Query(default=20, ge=5, le=60),
    sma_long: int = Query(default=50, ge=10, le=200),
    bb_period: int = Query(default=20, ge=10, le=60),
    atr_period: int = Query(default=14, ge=5, le=50),
    stoch_period: int = Query(default=14, ge=5, le=50),
    _current_user: User | None = Depends(get_optional_user),
) -> TechnicalAnalysisResponse:
    """Compute configurable Buy/Sell/Hold signals using RSI, MACD, MAs, Bollinger, ATR, Stoch, OBV & VWAP."""
    try:
        clean_symbol = validate_symbol(symbol)
        return analyze_technical_signals(
            symbol=clean_symbol,
            rsi_period=rsi_period,
            sma_short=sma_short,
            sma_long=sma_long,
            bb_period=bb_period,
            atr_period=atr_period,
            stoch_period=stoch_period,
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@router.get("/fundamentals/{symbol}", response_model=FundamentalAnalysisResponse)
def get_stock_fundamentals(
    symbol: str,
    _current_user: User | None = Depends(get_optional_user),
) -> FundamentalAnalysisResponse:
    """Return fundamental ratios and financial metrics without fabricating missing values."""
    try:
        return get_fundamental_analysis(symbol=symbol)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
