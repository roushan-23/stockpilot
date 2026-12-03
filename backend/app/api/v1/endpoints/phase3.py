"""Phase 3 endpoints: News Sentiment Analysis and AI Stock Analyst."""

import json
import queue
import threading

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.api.deps import get_optional_user
from app.db.models import User
from app.db.session import get_db
from app.schemas.phase3 import AnalystChatRequest, AnalystChatResponse, NewsSentimentResponse
from app.services.ai_analyst import answer_analyst_question
from app.services.news_sentiment import get_news_sentiment

router = APIRouter(tags=["AI Analyst & News Sentiment"])


@router.get("/news/sentiment", response_model=NewsSentimentResponse)
def read_news_sentiment(
    symbol: str = Query(default="RELIANCE.NS", description="NSE/BSE stock symbol"),
    db: Session = Depends(get_db),
    _current_user: User | None = Depends(get_optional_user),
) -> NewsSentimentResponse:
    """Collect financial news for a stock and return sentiment scores."""
    clean_symbol = symbol.strip().upper()
    if not clean_symbol or len(clean_symbol) > 32:
        raise HTTPException(status_code=400, detail="Invalid stock symbol.")
    return get_news_sentiment(symbol=clean_symbol, db=db)


@router.post("/analyst/chat", response_model=AnalystChatResponse)
def chat_with_analyst(
    payload: AnalystChatRequest,
    db: Session = Depends(get_db),
    _current_user: User | None = Depends(get_optional_user),
) -> AnalystChatResponse:
    """Ask the AI Stock Analyst about a company, indicators, or recent news."""
    clean_symbol = payload.symbol.strip().upper()
    if not clean_symbol or len(clean_symbol) > 32:
        raise HTTPException(status_code=400, detail="Invalid stock symbol.")
    try:
        history_dicts = [h.model_dump() for h in payload.history]
        return answer_analyst_question(
            symbol=clean_symbol,
            question=payload.question,
            db=db,
            history=history_dicts,
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@router.post("/analyst/chat/stream")
def stream_chat_with_analyst(
    payload: AnalystChatRequest,
    db: Session = Depends(get_db),
    _current_user: User | None = Depends(get_optional_user),
) -> StreamingResponse:
    """Stream live 8-stage execution timeline updates and final AI research response via SSE."""
    clean_symbol = payload.symbol.strip().upper()
    if not clean_symbol or len(clean_symbol) > 32:
        raise HTTPException(status_code=400, detail="Invalid stock symbol.")

    history_dicts = [h.model_dump() for h in payload.history]
    event_queue: queue.Queue[dict | None] = queue.Queue()

    def _on_progress(timeline_items: list[dict]) -> None:
        event_queue.put({"type": "timeline", "timeline": timeline_items})

    def _worker() -> None:
        try:
            res = answer_analyst_question(
                symbol=clean_symbol,
                question=payload.question,
                db=db,
                history=history_dicts,
                progress_cb=_on_progress,
            )
            event_queue.put({"type": "result", "data": res.model_dump()})
        except Exception as exc:
            event_queue.put({"type": "error", "detail": str(exc)})
        finally:
            event_queue.put(None)

    threading.Thread(target=_worker, daemon=True).start()

    def _event_gen():
        while True:
            item = event_queue.get()
            if item is None:
                break
            yield f"data: {json.dumps(item)}\n\n"

    return StreamingResponse(_event_gen(), media_type="text/event-stream")
