"""Phase 5 endpoints: Stock Comparison and Risk Analysis."""

from fastapi import APIRouter, HTTPException, Query

from app.schemas.phase5 import RiskAnalysisResponse, StockComparisonResponse
from app.services.comparison_and_risk import analyze_stock_risk, compare_stocks

router = APIRouter(tags=["Comparison & Risk Analysis"])


@router.get("/compare", response_model=StockComparisonResponse)
def compare_stocks_endpoint(
    symbols: str = Query(
        default="RELIANCE.NS,TCS.NS,HDFCBANK.NS",
        description="Comma-separated list of 2 to 5 NSE/BSE stock symbols",
    ),
) -> StockComparisonResponse:
    """Compare two or more stocks on fundamentals and normalized 1Y performance."""
    sym_list = [s.strip() for s in symbols.split(",") if s.strip()]
    try:
        return compare_stocks(sym_list)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.get("/risk/{symbol}", response_model=RiskAnalysisResponse)
def read_risk_analysis(symbol: str) -> RiskAnalysisResponse:
    """Compute volatility, max drawdown, 95% VaR, and Low/Medium/High risk category."""
    if not symbol or len(symbol) > 32:
        raise HTTPException(status_code=400, detail="Invalid stock symbol.")
    try:
        return analyze_stock_risk(symbol)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
