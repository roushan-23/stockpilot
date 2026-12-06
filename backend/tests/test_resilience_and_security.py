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


def test_symbol_normalization_nse_bse() -> None:
    assert market_data.validate_symbol("reliance") == "RELIANCE.NS"
    assert market_data.validate_symbol("NSE:TCS") == "TCS.NS"
    assert market_data.validate_symbol("BSE:INFY") == "INFY.BO"
    assert market_data.validate_symbol("^NSEI") == "^NSEI"


def test_rate_limit_stops_retries_immediately() -> None:
    calls = 0

    def _rate_limited_fn():
        nonlocal calls
        calls += 1
        raise RuntimeError("429 Too Many Requests")

    res = market_data._with_retry(_rate_limited_fn, "test_rate_limit", retries=2)
    assert res is None
    assert calls == 1


def test_modular_provider_and_cache_status() -> None:
    class MockProvider:
        name = "Mock Free Provider"

        def fetch_quote(self, symbol: str):
            return {
                "price": 24000.0,
                "previous_close": 23900.0,
                "change": 100.0,
                "change_percent": 0.42,
                "day_high": 24100.0,
                "day_low": 23850.0,
                "volume": 1000,
                "sparkline": [23900.0, 24000.0],
            }

        def fetch_quotes_batch(self, symbols):
            return {
                s: {
                    "price": 1500.0,
                    "previous_close": 1480.0,
                    "change": 20.0,
                    "change_percent": 1.35,
                    "day_high": 1510.0,
                    "day_low": 1475.0,
                    "volume": 5000,
                    "sparkline": [1480.0, 1500.0],
                }
                for s in symbols
            }

        def fetch_history_bars(self, symbol: str, period: str):
            return [
                HistoricalBar(
                    date="2026-12-01", open=1480.0, high=1510.0, low=1475.0, close=1500.0, volume=5000
                )
            ]

    market_data.clear_market_caches()
    first = market_data.get_market_overview(force_refresh=True, provider=MockProvider())
    assert first.is_demo_data is False
    assert first.is_cached is False
    assert first.cache_status == "retrieved"
    assert first.data_source == "Mock Free Provider"

    second = market_data.get_market_overview(force_refresh=False, provider=MockProvider())
    assert second.is_cached is True
    assert second.cache_status == "cached"

    hist_first = market_data.get_stock_history("RELIANCE.NS", "1M", provider=MockProvider())
    assert hist_first.cache_status == "retrieved"
    hist_second = market_data.get_stock_history("RELIANCE.NS", "1M", provider=MockProvider())
    assert hist_second.is_cached is True
    assert hist_second.cache_status == "cached"
    market_data.clear_market_caches()
