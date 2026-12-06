"""Phase 2 tests: Authentication, ML Predictions (RF/XGBoost/LSTM), and Technical Signals."""

import uuid

from fastapi.testclient import TestClient

from app.db.base import Base
from app.db.session import engine
from app.main import app

Base.metadata.create_all(bind=engine)
client = TestClient(app)


def test_auth_register_login_and_me() -> None:
    unique_email = f"phase2_{uuid.uuid4().hex[:8]}@stockpilot.in"
    reg_resp = client.post(
        "/api/v1/auth/register",
        json={
            "email": unique_email,
            "full_name": "Test Trader",
            "password": "StrongPassword123!",
        },
    )
    assert reg_resp.status_code == 201
    reg_data = reg_resp.json()
    assert reg_data["access_token"]
    assert reg_data["user"]["email"] == unique_email
    assert reg_data["user"]["virtual_cash_balance"] == 100000.0

    # Protected route without token must fail
    unauth_resp = client.get("/api/v1/auth/me")
    assert unauth_resp.status_code == 401

    # Protected route with token must succeed
    me_resp = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {reg_data['access_token']}"},
    )
    assert me_resp.status_code == 200
    assert me_resp.json()["email"] == unique_email

    # Login with valid password
    login_resp = client.post(
        "/api/v1/auth/login",
        json={"email": unique_email, "password": "StrongPassword123!"},
    )
    assert login_resp.status_code == 200
    assert login_resp.json()["access_token"]

    # Login with wrong password
    bad_login = client.post(
        "/api/v1/auth/login",
        json={"email": unique_email, "password": "WrongPassword"},
    )
    assert bad_login.status_code == 401


def test_technical_signals_endpoint() -> None:
    resp = client.get("/api/v1/analysis/signals/RELIANCE.NS")
    assert resp.status_code == 200
    data = resp.json()
    assert data["symbol"] == "RELIANCE.NS"
    assert data["overall_signal"] in {"BUY", "SELL", "HOLD"}
    assert len(data["indicators"]) >= 6
    assert "disclaimer" in data


def test_predict_random_forest_and_xgboost() -> None:
    for model_name, horizon in [("random_forest", 7), ("xgboost", 15)]:
        resp = client.get(f"/api/v1/analysis/predict/RELIANCE.NS?model={model_name}&horizon={horizon}")
        assert resp.status_code == 200
        data = resp.json()
        assert data["model"] == model_name
        assert data["horizon_days"] == horizon
        assert len(data["forecast"]) == horizon
        assert data["metrics"]["mae"] >= 0
        assert data["metrics"]["rmse"] >= 0
        assert data["metrics"]["mape"] >= 0
        assert len(data["test_comparison"]) > 0


def test_predict_lstm() -> None:
    resp = client.get("/api/v1/analysis/predict/TCS.NS?model=lstm&horizon=7")
    assert resp.status_code == 200
    data = resp.json()
    assert data["model"] == "lstm"
    assert len(data["forecast"]) == 7
    assert data["metrics"]["test_samples"] > 0
