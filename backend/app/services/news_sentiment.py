"""Financial news collection and lexicon-calibrated sentiment analysis service."""

import logging
import re
from datetime import datetime, timedelta, timezone
from typing import List, Optional, Tuple

import yfinance as yf
from sqlalchemy.orm import Session

from app.db.models import NewsArticle, SentimentAnalysis, Stock
from app.schemas.phase3 import NewsSentimentItem, NewsSentimentResponse, SentimentLabel
from app.services.market_data import INDIAN_INDICES, TRACKED_NSE_STOCKS

logger = logging.getLogger("stockpilot.news_sentiment")

POSITIVE_WORDS = {
    "surge": 0.45,
    "surges": 0.45,
    "rally": 0.4,
    "rallies": 0.4,
    "gain": 0.3,
    "gains": 0.3,
    "beat": 0.4,
    "beats": 0.4,
    "upgrade": 0.45,
    "upgraded": 0.45,
    "profit": 0.3,
    "growth": 0.35,
    "record": 0.3,
    "strong": 0.3,
    "bullish": 0.45,
    "outperform": 0.4,
    "expansion": 0.3,
    "dividend": 0.25,
    "buyback": 0.35,
    "order": 0.2,
    "partnership": 0.25,
    "approval": 0.35,
    "high": 0.2,
    "jump": 0.35,
    "jumps": 0.35,
    "rise": 0.25,
    "rises": 0.25,
}

NEGATIVE_WORDS = {
    "drop": -0.35,
    "drops": -0.35,
    "fall": -0.3,
    "falls": -0.3,
    "slump": -0.45,
    "slumps": -0.45,
    "miss": -0.4,
    "misses": -0.4,
    "downgrade": -0.45,
    "downgraded": -0.45,
    "loss": -0.4,
    "losses": -0.4,
    "decline": -0.35,
    "declines": -0.35,
    "weak": -0.3,
    "bearish": -0.45,
    "cut": -0.25,
    "cuts": -0.25,
    "probe": -0.4,
    "lawsuit": -0.45,
    "penalty": -0.4,
    "debt": -0.25,
    "risk": -0.2,
    "pressure": -0.25,
    "plunge": -0.5,
    "plunges": -0.5,
    "warning": -0.35,
    "slowdown": -0.35,
}


def score_financial_text(text: str) -> Tuple[SentimentLabel, float]:
    """Score financial headline + summary into positive, negative, or neutral."""
    tokens = re.findall(r"[a-zA-Z]+", text.lower())
    raw = 0.0
    hits = 0
    for tok in tokens:
        if tok in POSITIVE_WORDS:
            raw += POSITIVE_WORDS[tok]
            hits += 1
        elif tok in NEGATIVE_WORDS:
            raw += NEGATIVE_WORDS[tok]
            hits += 1

    if hits == 0:
        return "neutral", 0.0

    score = max(-1.0, min(1.0, round(raw / max(1.0, hits * 0.65), 2)))
    if score >= 0.15:
        return "positive", score
    if score <= -0.15:
        return "negative", score
    return "neutral", score


def _resolve_stock_name(symbol: str) -> str:
    clean = symbol.strip().upper()
    for item in INDIAN_INDICES + TRACKED_NSE_STOCKS:
        if item["symbol"].upper() == clean:
            return str(item["name"])
    return clean


def _parse_yf_news_item(raw_item: dict) -> Optional[dict]:
    """Normalize both new nested and legacy flat yfinance news dictionaries."""
    content = raw_item.get("content") if isinstance(raw_item.get("content"), dict) else raw_item
    title = str(content.get("title") or "").strip()
    if not title:
        return None

    provider = content.get("provider")
    if isinstance(provider, dict):
        source = str(provider.get("displayName") or "Yahoo Finance")
    else:
        source = str(content.get("publisher") or "Yahoo Finance")

    canonical = content.get("canonicalUrl") or content.get("clickThroughUrl")
    if isinstance(canonical, dict):
        url = str(canonical.get("url") or "")
    else:
        url = str(content.get("link") or "")

    if not url:
        url = f"https://finance.yahoo.com/quote/{title[:24]}"

    pub_raw = content.get("pubDate") or content.get("providerPublishTime")
    if isinstance(pub_raw, (int, float)):
        published_at = datetime.fromtimestamp(pub_raw, tz=timezone.utc).isoformat()
    elif isinstance(pub_raw, str) and pub_raw:
        published_at = pub_raw
    else:
        published_at = datetime.now(timezone.utc).isoformat()

    summary = str(content.get("summary") or content.get("description") or title).strip()
    return {
        "title": title,
        "source": source,
        "url": url,
        "published_at": published_at,
        "summary": summary[:400],
    }


def _demo_news_items(symbol: str, name: str) -> List[NewsSentimentItem]:
    """Clearly labeled DEMO DATA news fallback when live news feed is unavailable."""
    now = datetime.now(timezone.utc)
    samples = [
        (
            f"{name} reports steady quarterly operating margin growth across core segments",
            "DEMO DATA · Economic Times",
            now - timedelta(hours=3),
            f"Analysts noted resilient revenue growth and disciplined cost control for {symbol}.",
        ),
        (
            f"Institutional investors monitor {name} ahead of upcoming RBI policy commentary",
            "DEMO DATA · Mint",
            now - timedelta(hours=9),
            f"Trading volumes in {symbol} remained aligned with 20-day averages during the session.",
        ),
        (
            f"Global macro slowdown and input cost pressure weigh on select {name} peers",
            "DEMO DATA · Business Standard",
            now - timedelta(hours=18),
            "Sector participants remain cautious on near-term export demand and currency volatility.",
        ),
    ]
    items: List[NewsSentimentItem] = []
    for idx, (title, source, dt, summary) in enumerate(samples):
        label, score = score_financial_text(f"{title} {summary}")
        items.append(
            NewsSentimentItem(
                title=title,
                source=source,
                url=f"https://finance.yahoo.com/quote/{symbol}?demo={idx + 1}",
                published_at=dt.isoformat(),
                summary=summary,
                sentiment=label,
                score=score,
                is_demo_data=True,
            )
        )
    return items


def _persist_articles(db: Session, symbol: str, name: str, items: List[NewsSentimentItem]) -> None:
    """Persist fetched articles and sentiment scores without duplicating URLs."""
    try:
        stock = db.query(Stock).filter(Stock.symbol == symbol).first()
        if not stock:
            stock = Stock(symbol=symbol, name=name, exchange="NSE", currency="INR")
            db.add(stock)
            db.flush()

        for item in items:
            if item.is_demo_data:
                continue
            exists = db.query(NewsArticle).filter(NewsArticle.url == item.url).first()
            if exists:
                continue
            try:
                pub_dt = datetime.fromisoformat(item.published_at.replace("Z", "+00:00"))
            except ValueError:
                pub_dt = datetime.now(timezone.utc)

            article = NewsArticle(
                stock_id=stock.id,
                title=item.title[:500],
                source=item.source[:120],
                url=item.url[:1000],
                summary=item.summary,
                published_at=pub_dt,
            )
            db.add(article)
            db.flush()
            db.add(
                SentimentAnalysis(
                    article_id=article.id,
                    label=item.sentiment,
                    score=item.score,
                    model_version="lexicon-v1",
                )
            )
        db.commit()
    except Exception:
        db.rollback()


def get_news_sentiment(symbol: str = "RELIANCE.NS", db: Optional[Session] = None) -> NewsSentimentResponse:
    """Collect financial news for a symbol and compute sentiment scores."""
    clean_symbol = symbol.strip().upper()
    name = _resolve_stock_name(clean_symbol)
    items: List[NewsSentimentItem] = []

    try:
        raw_news = yf.Ticker(clean_symbol).news or []
        for raw_item in raw_news[:10]:
            parsed = _parse_yf_news_item(raw_item)
            if not parsed:
                continue
            label, score = score_financial_text(f"{parsed['title']} {parsed['summary']}")
            items.append(
                NewsSentimentItem(
                    title=parsed["title"],
                    source=parsed["source"],
                    url=parsed["url"],
                    published_at=parsed["published_at"],
                    summary=parsed["summary"],
                    sentiment=label,
                    score=score,
                    is_demo_data=False,
                )
            )
    except Exception as exc:
        logger.warning("yfinance news fetch failed for %s: %s", clean_symbol, exc)

    is_demo = False
    data_source = "Yahoo Finance News"
    if not items:
        is_demo = True
        data_source = "DEMO DATA (Live news feed unavailable)"
        items = _demo_news_items(clean_symbol, name)

    if db is not None and not is_demo:
        _persist_articles(db, clean_symbol, name, items)

    pos_count = sum(1 for i in items if i.sentiment == "positive")
    neu_count = sum(1 for i in items if i.sentiment == "neutral")
    neg_count = sum(1 for i in items if i.sentiment == "negative")
    avg_score = round(sum(i.score for i in items) / len(items), 2) if items else 0.0

    if avg_score >= 0.12:
        overall: SentimentLabel = "positive"
    elif avg_score <= -0.12:
        overall = "negative"
    else:
        overall = "neutral"

    return NewsSentimentResponse(
        symbol=clean_symbol,
        name=name,
        overall_sentiment=overall,
        average_score=avg_score,
        positive_count=pos_count,
        neutral_count=neu_count,
        negative_count=neg_count,
        is_demo_data=is_demo,
        data_source=data_source,
        articles=items,
    )
