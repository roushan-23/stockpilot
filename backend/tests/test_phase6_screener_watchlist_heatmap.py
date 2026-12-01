"""Phase 6 tests: Stock Screener, Watchlist & Alerts, and Market Heatmap."""

import uuid

from fastapi.testclient import TestClient

from app.db.base import Base
from app.db.session import engine
from app.main import app

Base.metadata.create_all(bind=engine)
client = TestClient(app)


def _auth_headers() -> dict:
    email = f"phase6_{uuid.uuid4().hex[:8]}@stockpilot.in"
    resp = client.post(
        "/api/v1/auth/register",
        json={"email": email, "full_name": "Screener User", "password": "Password123!"},
    )
    assert resp.status_code == 201
    return {"Authorization": f"Bearer {resp.json()['access_token']}"}


def test_stock_screener_endpoint() -> None:
    resp = client.get("/api/v1/screener?sector=IT")
    assert resp.status_code == 200
    data = resp.json()
    assert data["count"] >= 1
    assert all(s["sector"] == "IT" for s in data["stocks"])


def test_watchlist_and_alerts_endpoints() -> None:
    headers = _auth_headers()

    wl_add = client.post(
        "/api/v1/watchlist",
        json={"symbol": "INFY.NS", "notes": "Long-term IT pick"},
        headers=headers,
    )
    assert wl_add.status_code == 200
    assert any(w["symbol"] == "INFY.NS" for w in wl_add.json())

    wl_del = client.delete("/api/v1/watchlist/INFY.NS", headers=headers)
    assert wl_del.status_code == 200
    assert len(wl_del.json()) == 0

    al_add = client.post(
        "/api/v1/alerts",
        json={"symbol": "RELIANCE.NS", "condition": "ABOVE", "target_price": 1.0},
        headers=headers,
    )
    assert al_add.status_code == 200
    alerts = al_add.json()
    assert len(alerts) == 1
    assert alerts[0]["is_triggered"] is True

    al_del = client.delete(f"/api/v1/alerts/{alerts[0]['id']}", headers=headers)
    assert al_del.status_code == 200
    assert len(al_del.json()) == 0


def test_market_heatmap_endpoint() -> None:
    resp = client.get("/api/v1/heatmap")
    assert resp.status_code == 200
    data = resp.json()
    assert len(data["sectors"]) >= 4
