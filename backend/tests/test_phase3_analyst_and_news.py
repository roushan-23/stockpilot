"""Phase 3 tests: Financial News Sentiment Analysis and Agentic AI Function-Calling Analyst."""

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
    fn_names = {tc["function_name"] for tc in data["tool_calls"]}
    assert "analyze_technical_signals" in fn_names
    assert "get_news_sentiment" in fn_names


def test_ai_function_calling_auto_resolution_and_multi_tools() -> None:
    resp = client.post(
        "/api/v1/analyst/chat",
        json={
            "symbol": "AUTO",
            "question": "Compare Reliance and Infosys and forecast Infosys for 30 days using XGBoost with risk analysis.",
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    fn_names = {tc["function_name"] for tc in data["tool_calls"]}
    assert "compare_stocks" in fn_names
    assert "predict_stock_price" in fn_names
    assert "analyze_stock_risk" in fn_names
    assert data["key_metrics"]["forecast"]["horizon_days"] == 30
    assert len(data["follow_up_prompts"]) >= 2
    assert len(data["execution_timeline"]) == 8
    statuses = {step["step_id"]: step["status"] for step in data["execution_timeline"]}
    assert statuses["understand"] == "success"
    assert statuses["resolve_symbols"] == "success"
    assert statuses["ml_models"] == "success"
    assert statuses["financial_risk"] == "success"
    assert statuses["generate_response"] == "success"


def test_ai_conversational_memory_followup() -> None:
    resp = client.post(
        "/api/v1/analyst/chat",
        json={
            "symbol": "AUTO",
            "question": "What is its risk and max drawdown?",
            "history": [
                {"role": "user", "content": "Analyze INFY.NS"},
                {"role": "assistant", "content": "Infosys Ltd (INFY.NS) is currently trading cleanly."},
            ],
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["symbol"] == "INFY.NS"
    assert any(tc["function_name"] == "analyze_stock_risk" for tc in data["tool_calls"])


def test_ai_deep_research_workflow_30d() -> None:
    resp = client.post(
        "/api/v1/analyst/chat",
        json={
            "symbol": "AUTO",
            "question": "Analyze Infosys for the next 30 days.",
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["symbol"] == "INFY.NS"
    assert "Executive Research Report" in data["answer"]
    fn_names = {tc["function_name"] for tc in data["tool_calls"]}
    assert {"predict_stock_price", "analyze_technical_signals", "get_news_sentiment", "analyze_stock_risk"}.issubset(
        fn_names
    )
    statuses = {s["step_id"]: s["status"] for s in data["execution_timeline"]}
    for stage in ("understand", "resolve_symbols", "fetch_market_data", "technical_analysis", "ml_models", "news_sentiment", "financial_risk", "generate_response"):
        assert statuses[stage] == "success"
