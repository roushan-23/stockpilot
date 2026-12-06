"""Part 2 tests: Advanced Technical Indicators, Fundamentals, Screener Pagination, Comparison & Heatmap."""

from unittest.mock import MagicMock, patch

from fastapi.testclient import TestClient

from app.main import app
from app.schemas.market import HistoricalBar, StockHistoryResponse

client = TestClient(app)


def test_technical_signals_configurable_and_extended_indicators() -> None:
    resp = client.get(
        "/api/v1/analysis/signals/RELIANCE.NS?rsi_period=10&sma_short=10&sma_long=30&bb_period=20"
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["symbol"] == "RELIANCE.NS"
    assert data["bollinger_upper"] is not None
    assert data["bollinger_lower"] is not None
    assert data["atr_14"] is not None
    assert data["stochastic_k"] is not None
    assert data["support_level"] is not None
    assert data["resistance_level"] is not None
    assert len(data["chart_series"]) > 10
    assert len(data["indicators"]) >= 5


def test_technical_signals_insufficient_history_returns_422() -> None:
    short_hist = StockHistoryResponse(
        symbol="TINY.NS",
        name="Tiny Stock",
        timeframe="1Y",
        currency="INR",
        is_demo_data=True,
        data_source="DEMO DATA",
        bars=[
            HistoricalBar(date=f"2026-01-{i:02d}", open=100.0, high=101.0, low=99.0, close=100.5, volume=100)
            for i in range(1, 12)
        ],
    )
    with patch("app.services.technical_analysis.get_stock_history", return_value=short_hist):
        resp = client.get("/api/v1/analysis/signals/TINY.NS")
        assert resp.status_code == 422


def test_fundamentals_endpoint_marks_missing_metrics_unavailable() -> None:
    mock_ticker = MagicMock()
    mock_ticker.info = {}
    with patch("app.services.fundamentals_service.yf.Ticker", return_value=mock_ticker):
        resp = client.get("/api/v1/analysis/fundamentals/RELIANCE.NS")
        assert resp.status_code == 200
        data = resp.json()
        assert data["symbol"] == "RELIANCE.NS"
        assert data["unavailable_count"] == len(data["metrics"])
        assert all(m["formatted_value"] == "Unavailable" and m["available"] is False for m in data["metrics"])


def test_screener_search_sort_and_pagination() -> None:
    resp = client.get("/api/v1/screener?q=INFY&sort_by=price&sort_dir=desc&page=1&page_size=5")
    assert resp.status_code == 200
    data = resp.json()
    assert data["page"] == 1
    assert data["page_size"] == 5
    assert data["total_count"] >= 1
    assert any(s["symbol"] == "INFY.NS" for s in data["stocks"])


def test_compare_and_heatmap_part2_fields() -> None:
    cmp_resp = client.get("/api/v1/compare?symbols=RELIANCE.NS,TCS.NS")
    assert cmp_resp.status_code == 200
    cmp_data = cmp_resp.json()
    assert len(cmp_data["stocks"]) == 2
    for stk in cmp_data["stocks"]:
        assert stk["volatility_percent"] is not None
        assert stk["rsi_14"] is not None

    hm_resp = client.get("/api/v1/heatmap")
    assert hm_resp.status_code == 200
    hm_data = hm_resp.json()
    assert len(hm_data["sectors"]) >= 3
