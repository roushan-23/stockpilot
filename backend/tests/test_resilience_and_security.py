"""Unit & integration tests for market-data resilience, SSE honesty, ML guards, and auth."""

import json
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.schemas.market import HistoricalBar, StockHistoryResponse
from app.services import market_data, ml_predictor

client = TestClient(app)


def test_invalid_symbol_rejected() -> None:
    resp_quote = client.get("/api/v1/market/quote/BAD$SYMBOL!")
    assert resp_quote.status_code == 400

    resp_hist = client.get("/api/v1/market/stocks/BAD$SYMBOL!/history?timeframe=1M")
    assert resp_hist.status_code == 400


def test_yfinance_failure_falls_back_to_demo_data() -> None:
    market_data.clear_market_caches()
    with patch("app.services.market_data.yf.download", side_effect=TimeoutError("yfinance timeout")), patch(
        "app.services.market_data.yf.Ticker", side_effect=RuntimeError("yfinance unavailable")
    ):
        overview = market_data.get_market_overview(force_refresh=True)
        assert overview.is_demo_data is True
        assert "DEMO DATA" in overview.data_source
        assert len(overview.indices) >= 2
        assert len(overview.tracked_stocks) >= 10

        history = market_data.get_stock_history("RELIANCE.NS", "1M")
        assert history.is_demo_data is True
        assert "DEMO DATA" in history.data_source
        assert len(history.bars) > 10
    market_data.clear_market_caches()


def test_sse_stream_does_not_fabricate_jittered_prices() -> None:
    overview = market_data.get_market_overview(force_refresh=False)
    expected_first_index_price = overview.indices[0].price

    resp = client.get("/api/v1/market/stream?interval_sec=2&max_events=2")
    assert resp.status_code == 200
    events = [
        json.loads(line.removeprefix("data: ").strip())
        for line in resp.text.splitlines()
        if line.startswith("data: ")
    ]
    assert len(events) == 2
    for ev in events:
        assert ev["stream_mode"] == "cached_yfinance_poll"
        assert "delayed" in ev["feed_note"].lower()
        assert ev["indices"][0]["price"] == expected_first_index_price


def test_ml_predictor_rejects_insufficient_history() -> None:
    short_hist = StockHistoryResponse(
        symbol="TEST.NS",
        name="Test Stock",
        timeframe="1Y",
        currency="INR",
        is_demo_data=True,
        data_source="DEMO DATA",
        bars=[
            HistoricalBar(date=f"2026-01-{i:02d}", open=100.0, high=102.0, low=99.0, close=101.0, volume=1000)
            for i in range(1, 16)
        ],
    )
    with patch("app.services.ml_predictor.get_stock_history", return_value=short_hist):
        with pytest.raises(ValueError, match="Insufficient historical data"):
            ml_predictor.run_stock_prediction("TEST.NS", model_type="random_forest", horizon_days=7)


def test_protected_endpoints_require_authentication() -> None:
    assert client.get("/api/v1/virtual/summary").status_code == 401
    assert client.get("/api/v1/portfolio").status_code == 401
    assert client.get("/api/v1/watchlist").status_code == 401
