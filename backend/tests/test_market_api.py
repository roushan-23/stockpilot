"""Phase 1 API and database tests for StockPilot."""

from fastapi.testclient import TestClient

from app.db.base import Base
from app.db.session import engine
from app.main import app

Base.metadata.create_all(bind=engine)
client = TestClient(app)


def test_root_endpoint() -> None:
    resp = client.get("/")
    assert resp.status_code == 200
    data = resp.json()
    assert data["name"] == "StockPilot"
    assert data["docs"] == "/docs"


def test_health_endpoint() -> None:
    resp = client.get("/api/v1/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "healthy"
    assert data["database"] == "connected"


def test_tracked_stocks_endpoint() -> None:
    resp = client.get("/api/v1/market/stocks")
    assert resp.status_code == 200
    data = resp.json()
    assert data["exchange"] == "NSE"
    assert data["count"] >= 10
    symbols = {s["symbol"] for s in data["stocks"]}
    assert "RELIANCE.NS" in symbols
    assert "TCS.NS" in symbols


def test_market_overview_endpoint() -> None:
    resp = client.get("/api/v1/market/overview")
    assert resp.status_code == 200
    data = resp.json()
    assert len(data["indices"]) >= 2
    assert len(data["top_gainers"]) > 0
    assert len(data["top_losers"]) > 0
    assert "data_source" in data
    assert isinstance(data["is_demo_data"], bool)


def test_stock_history_endpoint() -> None:
    resp = client.get("/api/v1/market/stocks/RELIANCE.NS/history?timeframe=1M")
    assert resp.status_code == 200
    data = resp.json()
    assert data["symbol"] == "RELIANCE.NS"
    assert data["timeframe"] == "1M"
    assert len(data["bars"]) > 5
    first_bar = data["bars"][0]
    assert {"date", "open", "high", "low", "close", "volume"}.issubset(first_bar.keys())
