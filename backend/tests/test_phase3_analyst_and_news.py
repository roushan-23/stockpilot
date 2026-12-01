"""Phase 3 tests: Financial News Sentiment Analysis and AI Stock Analyst."""

from fastapi.testclient import TestClient

from app.db.base import Base
from app.db.session import engine
from app.main import app

Base.metadata.create_all(bind=engine)
client = TestClient(app)


def test_news_sentiment_endpoint() -> None:
    resp = client.get("/api/v1/news/sentiment?symbol=RELIANCE.NS")
    assert resp.status_code == 200
    data = resp.json()
    assert data["symbol"] == "RELIANCE.NS"
    assert data["overall_sentiment"] in {"positive", "neutral", "negative"}
    assert len(data["articles"]) > 0
    first = data["articles"][0]
    assert first["sentiment"] in {"positive", "neutral", "negative"}
    assert -1.0 <= first["score"] <= 1.0


def test_ai_stock_analyst_chat_endpoint() -> None:
    resp = client.post(
        "/api/v1/analyst/chat",
        json={
            "symbol": "TCS.NS",
            "question": "Explain RSI and MACD and summarize recent news sentiment.",
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["symbol"] == "TCS.NS"
    assert "RSI" in data["answer"]
    assert "MACD" in data["answer"]
    assert "not" in data["disclaimer"].lower()
    assert "current_price" in data["key_metrics"]
