"""Agentic AI Stock Analyst with multi-tool function calling (Gemini-capable + local quant router)."""

from datetime import datetime, timezone
import json
import logging
import re
import time
from typing import Any, Callable, Dict, List, Optional, Tuple

import httpx
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.schemas.analysis import HorizonDays, ModelType
from app.schemas.phase3 import AIToolCallRecord, AnalystChatResponse, ExecutionStepRecord
from app.services.comparison_and_risk import analyze_stock_risk, compare_stocks
from app.services.market_data import TRACKED_NSE_STOCKS, get_market_overview
from app.services.ml_predictor import run_stock_prediction
from app.services.news_sentiment import get_news_sentiment
from app.services.phase6_service import screen_stocks
from app.services.technical_analysis import analyze_technical_signals

logger = logging.getLogger("stockpilot.ai_analyst")

ANALYST_DISCLAIMER = (
    "Disclaimer: StockPilot AI Analyst autonomously invokes quantitative, ML, and sentiment tools "
    "for educational research only. Outputs are NOT personalized or guaranteed investment advice."
)

INDICATOR_GUIDE: Dict[str, str] = {
    "rsi": (
        "**RSI (Relative Strength Index, 14-day)** measures momentum on a 0–100 scale. "
        "Below 35 suggests oversold conditions; above 68 suggests overbought conditions."
    ),
    "macd": (
        "**MACD (12, 26, 9)** compares short and medium exponential moving averages. "
        "Crossovers above the Signal line reflect bullish momentum shifts."
    ),
    "sma": (
        "**SMA-20 / SMA-50** smooth closing prices to reveal short- and medium-term trend regimes."
    ),
    "moving average": (
        "**Moving Averages (SMA-20, SMA-50, EMA-20)** filter daily noise to confirm trend direction."
    ),
    "volume": (
        "**Volume Ratio** compares session volume against its 20-day average to confirm conviction."
    ),
    "pe": (
        "**P/E Ratio** measures market price relative to earnings per share across sector peers."
    ),
}

# Build natural-language alias -> NSE symbol map from all tracked NIFTY 50 equities
SYMBOL_ALIASES: Dict[str, str] = {
    "reliance": "RELIANCE.NS",
    "ril": "RELIANCE.NS",
    "tcs": "TCS.NS",
    "tata consultancy": "TCS.NS",
    "hdfc": "HDFCBANK.NS",
    "hdfc bank": "HDFCBANK.NS",
    "infosys": "INFY.NS",
    "infy": "INFY.NS",
    "icici": "ICICIBANK.NS",
    "icici bank": "ICICIBANK.NS",
    "sbi": "SBIN.NS",
    "state bank": "SBIN.NS",
    "airtel": "BHARTIARTL.NS",
    "bharti": "BHARTIARTL.NS",
    "itc": "ITC.NS",
    "l&t": "LT.NS",
    "larsen": "LT.NS",
    "hul": "HINDUNILVR.NS",
    "hindustan unilever": "HINDUNILVR.NS",
    "bajaj finance": "BAJFINANCE.NS",
    "wipro": "WIPRO.NS",
    "kotak": "KOTAKBANK.NS",
    "axis": "AXISBANK.NS",
    "hcl": "HCLTECH.NS",
    "tech mahindra": "TECHM.NS",
    "maruti": "MARUTI.NS",
    "mahindra": "M&M.NS",
    "bajaj auto": "BAJAJ-AUTO.NS",
    "sun pharma": "SUNPHARMA.NS",
    "cipla": "CIPLA.NS",
    "dr reddy": "DRREDDY.NS",
    "tata steel": "TATASTEEL.NS",
    "hindalco": "HINDALCO.NS",
    "jsw steel": "JSWSTEEL.NS",
    "ntpc": "NTPC.NS",
    "power grid": "POWERGRID.NS",
    "ongc": "ONGC.NS",
    "titan": "TITAN.NS",
    "asian paints": "ASIANPAINT.NS",
    "zomato": "ETERNAL.NS",
    "eternal": "ETERNAL.NS",
    "adani ports": "ADANIPORTS.NS",
    "adani ent": "ADANIENT.NS",
    "trent": "TRENT.NS",
    "bel": "BEL.NS",
    "jio finance": "JIOFIN.NS",
    "ultratech": "ULTRACEMCO.NS",
    "coal india": "COALINDIA.NS",
    "nestle": "NESTLEIND.NS",
    "apollo": "APOLLOHOSP.NS",
    "britannia": "BRITANNIA.NS",
    "eicher": "EICHERMOT.NS",
}

for _item in TRACKED_NSE_STOCKS:
    _sym = str(_item["symbol"])
    SYMBOL_ALIASES[_sym.replace(".NS", "").lower()] = _sym

FUNCTION_DECLARATIONS = [
    {
        "name": "get_market_overview",
        "description": "Fetch live NIFTY 50, BSE SENSEX, top gainers, and top losers.",
        "parameters": {"type": "object", "properties": {}},
    },
    {
        "name": "predict_stock_price",
        "description": "Run an ML price forecast (Random Forest, XGBoost, or LSTM) for 7, 15, or 30 days.",
        "parameters": {
            "type": "object",
            "properties": {
                "symbol": {"type": "string", "description": "NSE/BSE ticker e.g. RELIANCE.NS"},
                "model": {"type": "string", "enum": ["random_forest", "xgboost", "lstm"]},
                "horizon_days": {"type": "integer", "enum": [7, 15, 30]},
            },
            "required": ["symbol"],
        },
    },
    {
        "name": "analyze_technical_signals",
        "description": "Compute RSI(14), MACD, SMA-20/50, Volume Ratio, and Buy/Sell/Hold signal.",
        "parameters": {
            "type": "object",
            "properties": {"symbol": {"type": "string"}},
            "required": ["symbol"],
        },
    },
    {
        "name": "get_news_sentiment",
        "description": "Fetch financial news headlines and sentiment polarity for a stock.",
        "parameters": {
            "type": "object",
            "properties": {"symbol": {"type": "string"}},
            "required": ["symbol"],
        },
    },
    {
        "name": "compare_stocks",
        "description": "Compare 2 to 5 NSE stocks on Market Cap, P/E, Revenue, Profit, and 1Y return.",
        "parameters": {
            "type": "object",
            "properties": {"symbols": {"type": "array", "items": {"type": "string"}}},
            "required": ["symbols"],
        },
    },
    {
        "name": "analyze_stock_risk",
        "description": "Calculate annualized volatility, 1Y max drawdown, 95% VaR, and Low/Medium/High risk.",
        "parameters": {
            "type": "object",
            "properties": {"symbol": {"type": "string"}},
            "required": ["symbol"],
        },
    },
    {
        "name": "screen_stocks",
        "description": "Screen NIFTY 50 stocks by sector, performance ('gainers'/'losers'), or max P/E.",
        "parameters": {
            "type": "object",
            "properties": {
                "sector": {"type": "string"},
                "performance": {"type": "string", "enum": ["all", "gainers", "losers"]},
                "max_pe": {"type": "number"},
            },
        },
    },
]


def _extract_symbols_from_text(
    question: str,
    fallback_symbol: str,
    history: Optional[List[dict]] = None,
) -> List[str]:
    """Detect stock symbols or company names in the prompt or recent conversation history."""
    found: List[str] = []
    q_lower = question.lower()

    # 1. Explicit .NS / .BO tickers
    for match in re.findall(r"\b([A-Za-z0-9&]{2,15}\.(?:NS|BO))\b", question.upper()):
        if match not in found:
            found.append(match)

    # 2. Company aliases (longest match first)
    for alias in sorted(SYMBOL_ALIASES.keys(), key=len, reverse=True):
        if re.search(rf"(?<![a-z0-9]){re.escape(alias)}(?![a-z0-9])", q_lower):
            sym = SYMBOL_ALIASES[alias]
            if sym not in found:
                found.append(sym)

    # 3. Conversational memory fallback: check recent history if user says "it" / "that stock" / "compare with TCS"
    if history and (not found or len(found) == 1 and any(w in q_lower for w in ("compare", " vs ", "versus"))):
        for turn in reversed(history[-4:]):
            turn_text = str(turn.get("content", ""))
            for match in re.findall(r"\b([A-Za-z0-9&]{2,15}\.(?:NS|BO))\b", turn_text.upper()):
                if match not in found:
                    found.append(match)
                    break
            if len(found) >= 2:
                break

    if not found:
        clean_fb = fallback_symbol.strip().upper()
        if clean_fb and clean_fb != "AUTO":
            if "." not in clean_fb and not clean_fb.startswith("^"):
                clean_fb = f"{clean_fb}.NS"
            found.append(clean_fb)
        else:
            found.append("RELIANCE.NS")
    return found


def _execute_tool(
    fn_name: str,
    args: Dict[str, Any],
    db: Optional[Session],
) -> Tuple[Dict[str, Any], AIToolCallRecord]:
    """Execute a registered StockPilot quant/ML function and record telemetry."""
    t0 = time.perf_counter()
    result: Dict[str, Any] = {}
    summary = ""

    if fn_name == "get_market_overview":
        ov = get_market_overview()
        result = {
            "indices": [
                {"name": i.name, "price": i.price, "change_percent": i.change_percent}
                for i in ov.indices
            ],
            "top_gainers": [
                {"symbol": s.symbol, "price": s.price, "change_percent": s.change_percent}
                for s in ov.top_gainers[:3]
            ],
            "top_losers": [
                {"symbol": s.symbol, "price": s.price, "change_percent": s.change_percent}
                for s in ov.top_losers[:3]
            ],
        }
        summary = f"Fetched {len(ov.indices)} indices & {len(ov.tracked_stocks)} NSE quotes"

    elif fn_name == "predict_stock_price":
        sym = str(args.get("symbol", "RELIANCE.NS")).upper()
        mdl: ModelType = args.get("model", "random_forest")
        if mdl not in ("random_forest", "xgboost", "lstm"):
            mdl = "random_forest"
        hor: HorizonDays = int(args.get("horizon_days", 15))  # type: ignore[assignment]
        if hor not in (7, 15, 30):
            hor = 15
        pred = run_stock_prediction(symbol=sym, model_type=mdl, horizon_days=hor, db=db)
        result = {
            "symbol": pred.symbol,
            "name": pred.name,
            "model": pred.model_label,
            "horizon_days": pred.horizon_days,
            "current_price": pred.current_price,
            "predicted_end_price": pred.predicted_end_price,
            "expected_change_percent": pred.expected_change_percent,
            "confidence_score": pred.confidence_score,
            "mae": pred.metrics.mae,
            "rmse": pred.metrics.rmse,
            "mape": pred.metrics.mape,
            "historical_tail": [pt.model_dump() for pt in pred.historical_tail[-15:]],
            "forecast": [fp.model_dump() for fp in pred.forecast],
            "limitations": pred.limitations,
            "is_demo_data": pred.is_demo_data,
            "data_source": pred.data_source,
        }
        summary = f"{pred.model} {pred.horizon_days}D target ₹{pred.predicted_end_price:,.2f} ({pred.expected_change_percent:+.2f}%)"

    elif fn_name == "analyze_technical_signals":
        sym = str(args.get("symbol", "RELIANCE.NS")).upper()
        sig = analyze_technical_signals(sym)
        result = sig.model_dump()
        summary = f"{sig.overall_signal} consensus (RSI {sig.rsi_14:.1f}, MACD {sig.macd:.2f})"

    elif fn_name == "get_news_sentiment":
        sym = str(args.get("symbol", "RELIANCE.NS")).upper()
        news = get_news_sentiment(sym, db=db)
        result = {
            "symbol": news.symbol,
            "name": news.name,
            "overall_sentiment": news.overall_sentiment,
            "average_score": news.average_score,
            "counts": {
                "positive": news.positive_count,
                "neutral": news.neutral_count,
                "negative": news.negative_count,
            },
            "top_headlines": [a.title for a in news.articles[:3]],
            "articles": [a.model_dump() for a in news.articles[:4]],
            "is_demo_data": news.is_demo_data,
            "data_source": news.data_source,
        }
        summary = f"{news.overall_sentiment.upper()} ({news.average_score:+.2f}) across {len(news.articles)} articles"

    elif fn_name == "compare_stocks":
        syms = list(args.get("symbols") or ["RELIANCE.NS", "TCS.NS"])
        comp = compare_stocks(syms)
        result = {
            "symbols": comp.symbols,
            "stocks": [s.model_dump() for s in comp.stocks],
        }
        summary = f"Compared {', '.join(s.replace('.NS', '') for s in comp.symbols)}"

    elif fn_name == "analyze_stock_risk":
        sym = str(args.get("symbol", "RELIANCE.NS")).upper()
        risk = analyze_stock_risk(sym)
        result = {
            "symbol": risk.symbol,
            "name": risk.name,
            "risk_category": risk.risk_category,
            "volatility_pct": risk.annualized_volatility_percent,
            "max_drawdown_pct": risk.max_drawdown_percent,
            "var_95_pct": risk.var_95_daily_percent,
            "rules_evaluated": [r.model_dump() for r in risk.rules_evaluated],
            "is_demo_data": risk.is_demo_data,
            "data_source": risk.data_source,
        }
        summary = f"{risk.risk_category} Risk (Vol {risk.annualized_volatility_percent:.1f}%, MaxDD {risk.max_drawdown_percent:.1f}%)"

    elif fn_name == "screen_stocks":
        scr = screen_stocks(
            sector=args.get("sector"),
            performance=str(args.get("performance", "all")),
            max_pe=args.get("max_pe"),
        )
        result = {
            "count": scr.count,
            "top_matches": [s.model_dump() for s in scr.stocks[:6]],
        }
        summary = f"Matched {scr.count} NIFTY 50 equities"

    elapsed = int((time.perf_counter() - t0) * 1000)
    return result, AIToolCallRecord(
        function_name=fn_name,
        arguments=args,
        duration_ms=elapsed,
        summary=summary,
    )


def _try_gemini_function_calling(
    question: str,
    fallback_symbol: str,
    db: Optional[Session],
    history: Optional[List[dict]] = None,
) -> Optional[AnalystChatResponse]:
    """Use Gemini native function-calling when GEMINI_API_KEY is configured."""
    settings = get_settings()
    if not settings.GEMINI_API_KEY:
        return None

    endpoint = (
        f"https://generativelanguage.googleapis.com/v1beta/models/"
        f"{settings.GEMINI_MODEL}:generateContent?key={settings.GEMINI_API_KEY}"
    )
    system_prompt = (
        "You are StockPilot AI, an autonomous Indian equity quant analyst (NSE/BSE). "
        f"If the user does not specify a stock symbol, default to {fallback_symbol}. "
        "Always invoke the provided tools to fetch real numbers before answering, cite exact metrics, "
        "and never present outputs as guaranteed financial advice."
    )
    contents: List[Dict[str, Any]] = []
    for turn in (history or [])[-6:]:
        role = "model" if turn.get("role") == "assistant" else "user"
        contents.append({"role": role, "parts": [{"text": str(turn.get("content", ""))}]})
    contents.append({"role": "user", "parts": [{"text": question}]})
    tool_records: List[AIToolCallRecord] = []
    collected_metrics: Dict[str, Any] = {}
    resolved_symbol = fallback_symbol
    resolved_name = fallback_symbol

    try:
        with httpx.Client(timeout=25.0) as client:
            for _ in range(3):
                resp = client.post(
                    endpoint,
                    json={
                        "systemInstruction": {"parts": [{"text": system_prompt}]},
                        "contents": contents,
                        "tools": [{"functionDeclarations": FUNCTION_DECLARATIONS}],
                    },
                )
                if resp.status_code != 200:
                    return None
                payload = resp.json()
                candidate = payload.get("candidates", [{}])[0]
                content = candidate.get("content", {})
                parts = content.get("parts", [])
                contents.append({"role": "model", "parts": parts})

                fn_calls = [p["functionCall"] for p in parts if "functionCall" in p]
                if not fn_calls:
                    text_parts = [p.get("text", "") for p in parts if "text" in p]
                    answer_text = "\n".join(t for t in text_parts if t).strip()
                    if not answer_text:
                        return None
                    return AnalystChatResponse(
                        symbol=resolved_symbol,
                        name=resolved_name,
                        answer=answer_text,
                        key_metrics=collected_metrics,
                        tool_calls=tool_records,
                        engine_mode=f"Gemini Function-Calling ({settings.GEMINI_MODEL})",
                        disclaimer=ANALYST_DISCLAIMER,
                    )

                fn_responses = []
                for fc in fn_calls:
                    fn_name = fc["name"]
                    fn_args = fc.get("args") or {}
                    tool_out, rec = _execute_tool(fn_name, fn_args, db)
                    tool_records.append(rec)
                    if "symbol" in tool_out:
                        resolved_symbol = str(tool_out["symbol"])
                    if "name" in tool_out:
                        resolved_name = str(tool_out["name"])
                    collected_metrics[fn_name] = tool_out
                    fn_responses.append(
                        {"functionResponse": {"name": fn_name, "response": {"result": tool_out}}}
                    )
                contents.append({"role": "user", "parts": fn_responses})
    except Exception as exc:
        logger.warning("Gemini function-calling fallback triggered: %s", exc)
    return None


def _safe_execute_tool(
    fn_name: str,
    args: Dict[str, Any],
    db: Optional[Session],
) -> Tuple[Optional[Dict[str, Any]], Optional[AIToolCallRecord], Optional[str], int]:
    """Safely execute a tool and return (result, record, error_msg, duration_ms)."""
    t0 = time.perf_counter()
    try:
        res, rec = _execute_tool(fn_name, args, db)
        return res, rec, None, rec.duration_ms
    except Exception as exc:
        elapsed = int((time.perf_counter() - t0) * 1000)
        logger.warning("Tool %s failed: %s", fn_name, exc)
        return None, None, str(exc), elapsed


def answer_analyst_question(
    symbol: str,
    question: str,
    db: Optional[Session] = None,
    history: Optional[List[dict]] = None,
    progress_cb: Optional[Callable[[List[dict]], None]] = None,
) -> AnalystChatResponse:
    """Autonomously plan, invoke StockPilot quant/ML tools, and synthesize an answer."""
    t_start = time.perf_counter()
    detected_symbols = _extract_symbols_from_text(question, symbol, history=history)
    primary_symbol = detected_symbols[0]

    # Try native LLM function-calling first if GEMINI_API_KEY is configured
    gemini_reply = _try_gemini_function_calling(question, primary_symbol, db, history=history)
    if gemini_reply is not None:
        return gemini_reply

    # Autonomous Local Function-Calling Agent with real 8-stage timeline tracking
    q_lower = question.lower()
    tool_calls: List[AIToolCallRecord] = []
    sections: List[str] = []
    key_metrics: Dict[str, Any] = {}
    sentiment_summary: Optional[str] = None
    primary_name = primary_symbol

    stage_status: Dict[str, ExecutionStepRecord] = {
        "understand": ExecutionStepRecord(
            step_id="understand",
            label="Understanding user request",
            status="success",
            duration_ms=1,
            detail="Parsed query intent and parameters",
        ),
        "resolve_symbols": ExecutionStepRecord(
            step_id="resolve_symbols",
            label="Resolving stock symbols",
            status="success",
            duration_ms=1,
            detail=f"Resolved: {', '.join(detected_symbols)}",
        ),
        "fetch_market_data": ExecutionStepRecord(
            step_id="fetch_market_data",
            label="Fetching market data",
            status="skipped",
            detail="Not required for this query",
        ),
        "technical_analysis": ExecutionStepRecord(
            step_id="technical_analysis",
            label="Running technical analysis",
            status="skipped",
            detail="Not requested",
        ),
        "ml_models": ExecutionStepRecord(
            step_id="ml_models",
            label="Executing ML models",
            status="skipped",
            detail="Forecast not requested",
        ),
        "news_sentiment": ExecutionStepRecord(
            step_id="news_sentiment",
            label="Analyzing news sentiment",
            status="skipped",
            detail="Sentiment not requested",
        ),
        "financial_risk": ExecutionStepRecord(
            step_id="financial_risk",
            label="Evaluating financial risk",
            status="skipped",
            detail="Risk metrics not requested",
        ),
        "generate_response": ExecutionStepRecord(
            step_id="generate_response",
            label="Generating final response",
            status="running",
            detail="Synthesizing research output",
        ),
    }

    def _emit() -> None:
        if progress_cb is None:
            return
        ordered = [
            stage_status["understand"],
            stage_status["resolve_symbols"],
            stage_status["fetch_market_data"],
            stage_status["technical_analysis"],
            stage_status["ml_models"],
            stage_status["news_sentiment"],
            stage_status["financial_risk"],
            stage_status["generate_response"],
        ]
        progress_cb([s.model_dump() for s in ordered])

    _emit()

    # Detect Deep Research Workflow (e.g. "Analyze Infosys for the next 30 days", "research report", "full analysis")
    is_research_workflow = any(
        phrase in q_lower
        for phrase in (
            "analyze ",
            "analyse ",
            "research",
            "full report",
            "deep dive",
            "next 30 days",
            "next 15 days",
            "next 7 days",
        )
    )

    # Explain requested financial indicator definitions if asked
    explained = [desc for key, desc in INDICATOR_GUIDE.items() if key in q_lower]
    if explained:
        sections.append("### Indicator Guide\n" + "\n".join(explained))

    # Intent 1: Multi-stock Comparison
    if len(detected_symbols) >= 2 or any(w in q_lower for w in ("compare", "versus", " vs ", "better")):
        comp_syms = detected_symbols if len(detected_symbols) >= 2 else [primary_symbol, "TCS.NS"]
        comp_res, rec, err, ms = _safe_execute_tool("compare_stocks", {"symbols": comp_syms}, db)
        if comp_res and rec:
            tool_calls.append(rec)
            key_metrics["comparison"] = comp_res
            stage_status["fetch_market_data"] = ExecutionStepRecord(
                step_id="fetch_market_data",
                label="Fetching market data",
                status="success",
                duration_ms=ms,
                detail=rec.summary,
            )
            rows = [
                f"- **{s['symbol'].replace('.NS', '')}**: ₹{s['current_price']:,.2f} · P/E {s.get('pe_ratio') or '—'} · 1Y Return **{s['return_1y_percent']:+.2f}%**"
                for s in comp_res["stocks"]
            ]
            sections.append("### Multi-Stock Comparison\n" + "\n".join(rows))
        elif err:
            stage_status["fetch_market_data"] = ExecutionStepRecord(
                step_id="fetch_market_data",
                label="Fetching market data",
                status="failed",
                duration_ms=ms,
                detail=err,
            )

    # Intent 2: Market Overview / Top Movers
    if any(w in q_lower for w in ("nifty", "sensex", "market today", "gainers", "losers", "overview")):
        ov_res, rec, err, ms = _safe_execute_tool("get_market_overview", {}, db)
        if ov_res and rec:
            tool_calls.append(rec)
            key_metrics["market_overview"] = ov_res
            stage_status["fetch_market_data"] = ExecutionStepRecord(
                step_id="fetch_market_data",
                label="Fetching market data",
                status="success",
                duration_ms=ms,
                detail=rec.summary,
            )
            idx_lines = [
                f"- **{i['name']}**: {i['price']:,.2f} ({i['change_percent']:+.2f}%)"
                for i in ov_res["indices"][:2]
            ]
            gain_str = ", ".join(
                f"{g['symbol'].replace('.NS', '')} ({g['change_percent']:+.2f}%)"
                for g in ov_res["top_gainers"]
            )
            sections.append(
                "### Market Overview\n" + "\n".join(idx_lines) + f"\n- **Top Gainers**: {gain_str}"
            )
        _emit()

    # Intent 2b: Natural-Language Stock Screener
    if any(w in q_lower for w in ("screen", "find stock", "find stocks", "undervalued", "low pe", "sector stock", "stocks in")):
        sector_map = {
            "it": "IT",
            "tech": "IT",
            "bank": "Banking",
            "banking": "Banking",
            "energy": "Energy",
            "auto": "Auto",
            "pharma": "Pharma",
            "fmcg": "FMCG",
            "metal": "Metals",
            "financial": "Financials",
            "consumer": "Consumer",
        }
        chosen_sector = next((val for k, val in sector_map.items() if k in q_lower), None)
        pe_match = re.search(r"p/?e\s*(?:below|under|less than|<|<=)\s*(\d+(?:\.\d+)?)", q_lower)
        max_pe_val = float(pe_match.group(1)) if pe_match else (25.0 if "undervalued" in q_lower or "low pe" in q_lower else None)
        scr_args: Dict[str, Any] = {"performance": "gainers" if "gainer" in q_lower else "all"}
        if chosen_sector:
            scr_args["sector"] = chosen_sector
        if max_pe_val is not None:
            scr_args["max_pe"] = max_pe_val
        stage_status["fetch_market_data"] = ExecutionStepRecord(
            step_id="fetch_market_data",
            label="Fetching market data",
            status="running",
            detail="Screening NIFTY 50 equities",
        )
        _emit()
        scr_res, rec, err, ms = _safe_execute_tool("screen_stocks", scr_args, db)
        if scr_res and rec:
            tool_calls.append(rec)
            key_metrics["screener"] = scr_res
            stage_status["fetch_market_data"] = ExecutionStepRecord(
                step_id="fetch_market_data",
                label="Fetching market data",
                status="success",
                duration_ms=ms,
                detail=rec.summary,
            )
            matches = scr_res.get("top_matches", [])
            if matches:
                lines = [
                    f"- **{m['symbol'].replace('.NS', '')}** ({m['sector']}): ₹{m['price']:,.2f} ({m['change_percent']:+.2f}%) · P/E {m.get('pe_ratio') or '—'}"
                    for m in matches
                ]
                sections.append(f"### Stock Screener ({scr_res['count']} Matches)\n" + "\n".join(lines))
            else:
                sections.append("### Stock Screener\nNo tracked NIFTY 50 stocks matched those exact filters.")
        elif err:
            stage_status["fetch_market_data"] = ExecutionStepRecord(
                step_id="fetch_market_data",
                label="Fetching market data",
                status="failed",
                duration_ms=ms,
                detail=err,
            )
        _emit()

    # Intent 3: Screener
    sector_match = None
    for sec in ("IT", "Banking", "Energy", "FMCG", "Auto", "Pharma", "Metals", "Financials", "Telecom"):
        if re.search(rf"\b{sec.lower()}\b", q_lower):
            sector_match = sec
            break
    if sector_match or any(w in q_lower for w in ("screen", "filter", "find stocks", "undervalued")):
        perf = "gainers" if "gainer" in q_lower else "losers" if "loser" in q_lower else "all"
        scr_res, rec, err, ms = _safe_execute_tool(
            "screen_stocks", {"sector": sector_match, "performance": perf}, db
        )
        if scr_res and rec:
            tool_calls.append(rec)
            key_metrics["screener"] = scr_res
            stage_status["fetch_market_data"] = ExecutionStepRecord(
                step_id="fetch_market_data",
                label="Fetching market data",
                status="success",
                duration_ms=ms,
                detail=rec.summary,
            )
            picks = [
                f"- **{s['symbol'].replace('.NS', '')}** ({s['sector']}): ₹{s['price']:,.2f} ({s['change_percent']:+.2f}% · P/E {s.get('pe_ratio') or '—'})"
                for s in scr_res["top_matches"][:4]
            ]
            if picks:
                sections.append(
                    f"### Screener Matches ({sector_match or 'All Sectors'})\n" + "\n".join(picks)
                )
        elif err:
            stage_status["fetch_market_data"] = ExecutionStepRecord(
                step_id="fetch_market_data",
                label="Fetching market data",
                status="failed",
                duration_ms=ms,
                detail=err,
            )
        _emit()

    # Intent 4: ML Price Forecast (also runs in Deep Research Workflow)
    if is_research_workflow or any(
        w in q_lower for w in ("predict", "forecast", "target", "future", "days", "xgboost", "lstm", "random forest")
    ):
        mdl: ModelType = "xgboost" if "xgboost" in q_lower else "lstm" if "lstm" in q_lower else "random_forest"
        hor: HorizonDays = 30 if "30" in q_lower else 7 if "7" in q_lower else 15
        pred_res, rec, err, ms = _safe_execute_tool(
            "predict_stock_price", {"symbol": primary_symbol, "model": mdl, "horizon_days": hor}, db
        )
        if pred_res and rec:
            tool_calls.append(rec)
            primary_name = str(pred_res["name"])
            key_metrics["forecast"] = pred_res
            stage_status["ml_models"] = ExecutionStepRecord(
                step_id="ml_models",
                label="Executing ML models",
                status="success",
                duration_ms=ms,
                detail=rec.summary,
            )
            if stage_status["fetch_market_data"].status == "skipped":
                stage_status["fetch_market_data"] = ExecutionStepRecord(
                    step_id="fetch_market_data",
                    label="Fetching market data",
                    status="success",
                    duration_ms=0,
                    detail=f"Loaded 1Y OHLCV for {primary_symbol}",
                )
            sections.append(
                f"### AI Price Forecast ({pred_res['model']})\n"
                f"- **Current Price**: ₹{pred_res['current_price']:,.2f}\n"
                f"- **{pred_res['horizon_days']}-Day Target**: ₹{pred_res['predicted_end_price']:,.2f} (**{pred_res['expected_change_percent']:+.2f}%**)\n"
                f"- **Uncertainty & Error**: {pred_res['confidence_score']:.1f}% model score · Out-of-sample MAPE {pred_res['mape']:.2f}%"
            )
        elif err:
            stage_status["ml_models"] = ExecutionStepRecord(
                step_id="ml_models",
                label="Executing ML models",
                status="failed",
                duration_ms=ms,
                detail=err,
            )
        _emit()

    # Intent 5: Risk Analysis (also runs in Deep Research Workflow)
    if is_research_workflow or any(w in q_lower for w in ("risk", "volatility", "drawdown", "var", "safe")):
        risk_ok = False
        risk_ms_total = 0
        risk_details: List[str] = []
        last_err = ""
        for sym in detected_symbols[:2]:
            risk_res, rec, err, ms = _safe_execute_tool("analyze_stock_risk", {"symbol": sym}, db)
            risk_ms_total += ms
            if risk_res and rec:
                risk_ok = True
                tool_calls.append(rec)
                primary_name = str(risk_res["name"]) if sym == primary_symbol else primary_name
                key_metrics[f"risk_{sym}"] = risk_res
                risk_details.append(rec.summary)
                sections.append(
                    f"### Risk Profile — {risk_res['name']} ({risk_res['symbol']})\n"
                    f"- **Risk Category**: **{risk_res['risk_category']} Risk**\n"
                    f"- **Annualized Volatility**: {risk_res['volatility_pct']:.2f}% · **Max Drawdown (1Y)**: {risk_res['max_drawdown_pct']:.2f}%\n"
                    f"- **Daily 95% VaR**: {risk_res['var_95_pct']:.2f}%"
                )
            elif err:
                last_err = err
        stage_status["financial_risk"] = ExecutionStepRecord(
            step_id="financial_risk",
            label="Evaluating financial risk",
            status="success" if risk_ok else "failed",
            duration_ms=risk_ms_total,
            detail="; ".join(risk_details) if risk_ok else last_err,
        )

    # Default / Core Technical + News Sentiment Functions
    run_core = (
        is_research_workflow
        or not tool_calls
        or any(w in q_lower for w in ("rsi", "macd", "sma", "moving", "volume", "buy", "sell", "hold", "signal", "news", "sentiment", "summarize", "summary", "performance", "analyze", "analyse"))
    )
    if run_core:
        sig_res, sig_rec, sig_err, sig_ms = _safe_execute_tool(
            "analyze_technical_signals", {"symbol": primary_symbol}, db
        )
        if sig_res and sig_rec:
            tool_calls.append(sig_rec)
            primary_name = str(sig_res["name"])
            stage_status["technical_analysis"] = ExecutionStepRecord(
                step_id="technical_analysis",
                label="Running technical analysis",
                status="success",
                duration_ms=sig_ms,
                detail=sig_rec.summary,
            )
            if stage_status["fetch_market_data"].status == "skipped":
                stage_status["fetch_market_data"] = ExecutionStepRecord(
                    step_id="fetch_market_data",
                    label="Fetching market data",
                    status="success",
                    duration_ms=0,
                    detail=f"Loaded 1Y OHLCV for {primary_symbol}",
                )
            key_metrics.update(
                {
                    "current_price": sig_res["current_price"],
                    "overall_signal": sig_res["overall_signal"],
                    "rsi_14": sig_res["rsi_14"],
                    "macd": sig_res["macd"],
                    "sma_20": sig_res["sma_20"],
                    "sma_50": sig_res["sma_50"],
                    "volume_ratio": sig_res["volume_ratio"],
                }
            )
            sections.append(
                f"### {sig_res['name']} ({sig_res['symbol']}) — Technical Snapshot\n"
                f"- **Current Price**: ₹{sig_res['current_price']:,.2f}\n"
                f"- **Analytical Signal**: **{sig_res['overall_signal']}** ({sig_res['confidence_percent']}% conf.)\n"
                f"- **RSI (14)**: {sig_res['rsi_14']:.2f} | **MACD**: {sig_res['macd']:.2f} (Signal: {sig_res['macd_signal']:.2f})\n"
                f"- **Moving Averages**: SMA-20 ₹{sig_res['sma_20']:,.2f} · SMA-50 ₹{sig_res['sma_50']:,.2f} · Volume {sig_res['volume_ratio']:.2f}x"
            )
        elif sig_err:
            stage_status["technical_analysis"] = ExecutionStepRecord(
                step_id="technical_analysis",
                label="Running technical analysis",
                status="failed",
                duration_ms=sig_ms,
                detail=sig_err,
            )
        _emit()

        news_res, news_rec, news_err, news_ms = _safe_execute_tool(
            "get_news_sentiment", {"symbol": primary_symbol}, db
        )
        if news_res and news_rec:
            tool_calls.append(news_rec)
            stage_status["news_sentiment"] = ExecutionStepRecord(
                step_id="news_sentiment",
                label="Analyzing news sentiment",
                status="success",
                duration_ms=news_ms,
                detail=news_rec.summary,
            )
            key_metrics["news_sentiment"] = news_res["overall_sentiment"]
            key_metrics["news_score"] = news_res["average_score"]
            key_metrics["news_report"] = news_res
            key_metrics["technical_report"] = sig_res if sig_res else None
            key_metrics["data_timestamp"] = datetime.now(timezone.utc).isoformat()
            counts = news_res["counts"]
            sentiment_summary = (
                f"Overall news sentiment is **{news_res['overall_sentiment'].upper()}** "
                f"({news_res['average_score']:+.2f}: {counts['positive']} positive, "
                f"{counts['neutral']} neutral, {counts['negative']} negative)."
            )
            headlines = "; ".join(f"\"{h}\"" for h in news_res["top_headlines"][:2])
            sections.append(
                f"### News Sentiment\n{sentiment_summary}" + (f"\n- **Headlines**: {headlines}" if headlines else "")
            )
        elif news_err:
            stage_status["news_sentiment"] = ExecutionStepRecord(
                step_id="news_sentiment",
                label="Analyzing news sentiment",
                status="failed",
                duration_ms=news_ms,
                detail=news_err,
            )

        _emit()

    if is_research_workflow and sections:
        fc = key_metrics.get("forecast")
        sig = key_metrics.get("overall_signal")
        ns = key_metrics.get("news_sentiment")
        rk = key_metrics.get(f"risk_{primary_symbol}")
        summary_bits = [f"**{primary_name} ({primary_symbol})**"]
        if fc:
            summary_bits.append(
                f"{fc['horizon_days']}D ML projection ₹{fc['predicted_end_price']:,.2f} ({fc['expected_change_percent']:+.2f}%)"
            )
        if sig:
            summary_bits.append(f"Technical consensus **{sig}**")
        if ns:
            summary_bits.append(f"News sentiment **{str(ns).upper()}**")
        if rk:
            summary_bits.append(f"Risk **{rk['risk_category']}**")
        exec_summary = "### Executive Research Report\n" + " · ".join(summary_bits)
        sections.insert(0, exec_summary)

    total_ms = int((time.perf_counter() - t_start) * 1000)
    stage_status["generate_response"] = ExecutionStepRecord(
        step_id="generate_response",
        label="Generating final response",
        status="success",
        duration_ms=total_ms,
        detail=f"Compiled {len(sections)} research section(s)",
    )

    timeline = [
        stage_status["understand"],
        stage_status["resolve_symbols"],
        stage_status["fetch_market_data"],
        stage_status["technical_analysis"],
        stage_status["ml_models"],
        stage_status["news_sentiment"],
        stage_status["financial_risk"],
        stage_status["generate_response"],
    ]

    short_sym = primary_symbol.replace(".NS", "")
    peer_sym = "TCS" if short_sym != "TCS" else "INFY"
    key_metrics.setdefault("data_timestamp", datetime.now(timezone.utc).isoformat())
    follow_ups = [
        f"What is the risk & max drawdown for {short_sym}?",
        f"Compare {short_sym} with {peer_sym}",
        f"Forecast {short_sym} for 30 days using Random Forest",
    ]

    return AnalystChatResponse(
        symbol=primary_symbol,
        name=primary_name,
        answer="\n\n".join(sections) if sections else "No data could be retrieved for this query.",
        key_metrics=key_metrics,
        sentiment_summary=sentiment_summary,
        tool_calls=tool_calls,
        execution_timeline=timeline,
        follow_up_prompts=follow_ups,
        engine_mode="StockPilot Quant-AI (Function Calling)",
        disclaimer=ANALYST_DISCLAIMER,
    )
