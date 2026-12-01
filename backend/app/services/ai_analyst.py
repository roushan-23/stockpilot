"""Conversational AI Stock Analyst grounded in live technicals and news sentiment."""

from typing import Dict, Optional

from sqlalchemy.orm import Session

from app.schemas.phase3 import AnalystChatResponse
from app.services.news_sentiment import get_news_sentiment
from app.services.technical_analysis import analyze_technical_signals

ANALYST_DISCLAIMER = (
    "Disclaimer: StockPilot AI Analyst provides educational market summaries and indicator explanations "
    "based on historical data and news sentiment. This is NOT personalized or guaranteed investment advice."
)

INDICATOR_GUIDE: Dict[str, str] = {
    "rsi": (
        "**RSI (Relative Strength Index, 14-day)** measures recent price momentum on a 0–100 scale. "
        "Readings below 30–35 often indicate oversold conditions, while readings above 68–70 suggest overbought conditions."
    ),
    "macd": (
        "**MACD (Moving Average Convergence Divergence)** compares the 12-day and 26-day exponential moving averages. "
        "When the MACD line crosses above the 9-day Signal line, momentum is turning bullish; below suggests bearish pressure."
    ),
    "sma": (
        "**SMA (Simple Moving Average)** smooths daily closing prices over 20 or 50 trading days to highlight the trend. "
        "Price trading above SMA-20 and SMA-50 typically reflects an upward trend."
    ),
    "moving average": (
        "**Moving Averages (SMA-20, SMA-50, EMA-20)** help filter out daily noise to show the underlying trend direction."
    ),
    "volume": (
        "**Volume Ratio** compares today's trading volume to its 20-day average. "
        "High volume (>1.25x) during a price move confirms strong institutional or retail participation."
    ),
    "pe": (
        "**P/E Ratio (Price-to-Earnings)** measures how much investors pay for ₹1 of a company's earnings. "
        "Comparing a stock's P/E to its sector peers helps assess relative valuation."
    ),
}


def answer_analyst_question(
    symbol: str,
    question: str,
    db: Optional[Session] = None,
) -> AnalystChatResponse:
    """Generate a grounded, plain-language stock analysis response."""
    clean_symbol = symbol.strip().upper()
    q_lower = question.lower()

    signals = analyze_technical_signals(clean_symbol)
    news = get_news_sentiment(clean_symbol, db=db)

    sections = []

    # 1. Explain any requested financial indicator in simple language
    explained = [desc for key, desc in INDICATOR_GUIDE.items() if key in q_lower]
    if explained:
        sections.append("### Indicator Guide\n" + "\n".join(explained))

    # 2. Stock Performance & Technical Posture
    trend_word = "bullish" if signals.overall_signal == "BUY" else "bearish" if signals.overall_signal == "SELL" else "neutral/mixed"
    sections.append(
        f"### {signals.name} ({signals.symbol}) — Technical Snapshot\n"
        f"- **Current Price**: ₹{signals.current_price:,.2f}\n"
        f"- **Analytical Signal**: **{signals.overall_signal}** ({signals.confidence_percent}% model confidence, {trend_word} posture)\n"
        f"- **RSI (14)**: {signals.rsi_14:.2f} | **MACD**: {signals.macd:.2f} (Signal: {signals.macd_signal:.2f})\n"
        f"- **Moving Averages**: SMA-20 ₹{signals.sma_20:,.2f} · SMA-50 ₹{signals.sma_50:,.2f}\n"
        f"- **Volume Activity**: {signals.volume_ratio:.2f}x of 20-day average"
    )

    # 3. News Sentiment Summary
    top_headlines = "; ".join(f"\"{a.title}\"" for a in news.articles[:2])
    sentiment_line = (
        f"Overall news sentiment is **{news.overall_sentiment.upper()}** "
        f"(avg score {news.average_score:+.2f} across {len(news.articles)} articles: "
        f"{news.positive_count} positive, {news.neutral_count} neutral, {news.negative_count} negative)."
    )
    sections.append(
        f"### Recent News Sentiment\n"
        f"{sentiment_line}\n"
        + (f"- **Recent Headlines**: {top_headlines}" if top_headlines else "")
    )

    # 4. Direct takeaway tailored to question intent
    if any(w in q_lower for w in ("buy", "sell", "invest", "should i", "hold")):
        sections.append(
            f"### Analytical Takeaway\n"
            f"Based on current technicals (**{signals.overall_signal}**) and **{news.overall_sentiment}** news sentiment, "
            f"please weigh your own risk tolerance, investment horizon, and diversification before making any decision."
        )

    key_metrics = {
        "current_price": signals.current_price,
        "overall_signal": signals.overall_signal,
        "rsi_14": signals.rsi_14,
        "macd": signals.macd,
        "sma_20": signals.sma_20,
        "sma_50": signals.sma_50,
        "volume_ratio": signals.volume_ratio,
        "news_sentiment": news.overall_sentiment,
        "news_score": news.average_score,
        "is_demo_data": signals.is_demo_data or news.is_demo_data,
    }

    return AnalystChatResponse(
        symbol=signals.symbol,
        name=signals.name,
        answer="\n\n".join(sections),
        key_metrics=key_metrics,
        sentiment_summary=sentiment_line,
        disclaimer=ANALYST_DISCLAIMER,
    )
