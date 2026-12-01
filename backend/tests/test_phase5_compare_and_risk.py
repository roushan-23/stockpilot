"""Phase 5 tests: Stock Comparison and Risk Analysis."""

from fastapi.testclient import TestClient

from app.db.base import Base
from app.db.session import engine
from app.main import app

Base.metadata.create_all(bind=engine)
client = TestClient(app)


def test_stock_comparison_endpoint() -> None:
    resp = client.get("/api/v1/compare?symbols=RELIANCE.NS,TCS.NS")
    assert resp.status_code == 200
    data = resp.json()
    assert data["symbols"] == ["RELIANCE.NS", "TCS.NS"]
    assert len(data["stocks"]) == 2
    assert len(data["normalized_series"]) > 10


def test_risk_analysis_endpoint() -> None:
    resp = client.get("/api/v1/risk/RELIANCE.NS")
    assert resp.status_code == 200
    data = resp.json()
    assert data["symbol"] == "RELIANCE.NS"
    assert data["risk_category"] in {"Low", "Medium", "High"}
    assert data["annualized_volatility_percent"] >= 0
    assert data["max_drawdown_percent"] <= 0
    assert len(data["rules_evaluated"]) == 3
    assert len(data["drawdown_series"]) > 20
