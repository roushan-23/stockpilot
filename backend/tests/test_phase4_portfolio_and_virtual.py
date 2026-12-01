"""Phase 4 tests: Portfolio Management and ₹1,00,000 Virtual Trading."""

import uuid

from fastapi.testclient import TestClient

from app.db.base import Base
from app.db.session import engine
from app.main import app

Base.metadata.create_all(bind=engine)
client = TestClient(app)


def _register_and_headers() -> dict:
    email = f"trader_{uuid.uuid4().hex[:8]}@stockpilot.in"
    resp = client.post(
        "/api/v1/auth/register",
        json={"email": email, "full_name": "Virtual Trader", "password": "Password123!"},
    )
    assert resp.status_code == 201
    token = resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_portfolio_add_and_remove_holdings() -> None:
    headers = _register_and_headers()

    add_resp = client.post(
        "/api/v1/portfolio/holdings",
        json={"symbol": "RELIANCE.NS", "quantity": 5, "buy_price": 1250.0},
        headers=headers,
    )
    assert add_resp.status_code == 200
    data = add_resp.json()
    assert data["total_invested"] == 6250.0
    assert len(data["holdings"]) == 1
    assert data["holdings"][0]["symbol"] == "RELIANCE.NS"
    assert len(data["performance_history"]) > 0

    del_resp = client.delete("/api/v1/portfolio/holdings/RELIANCE.NS", headers=headers)
    assert del_resp.status_code == 200
    assert len(del_resp.json()["holdings"]) == 0


def test_virtual_trading_buy_sell_and_leaderboard() -> None:
    headers = _register_and_headers()

    summary = client.get("/api/v1/virtual/summary", headers=headers)
    assert summary.status_code == 200
    assert summary.json()["cash_balance"] == 100000.0

    buy_resp = client.post(
        "/api/v1/virtual/trade",
        json={"symbol": "TCS.NS", "side": "BUY", "quantity": 2},
        headers=headers,
    )
    assert buy_resp.status_code == 200
    buy_data = buy_resp.json()
    assert buy_data["cash_balance"] < 100000.0
    assert len(buy_data["holdings"]) == 1
    assert len(buy_data["transactions"]) == 1

    sell_resp = client.post(
        "/api/v1/virtual/trade",
        json={"symbol": "TCS.NS", "side": "SELL", "quantity": 1},
        headers=headers,
    )
    assert sell_resp.status_code == 200
    assert sell_resp.json()["holdings"][0]["quantity"] == 1.0

    # Selling more than held should fail cleanly
    oversell = client.post(
        "/api/v1/virtual/trade",
        json={"symbol": "TCS.NS", "side": "SELL", "quantity": 50},
        headers=headers,
    )
    assert oversell.status_code == 400

    lb = client.get("/api/v1/virtual/leaderboard")
    assert lb.status_code == 200
    assert len(lb.json()) >= 1
