# StockPilot — Alpha Equity Research Terminal

StockPilot is a full-stack **NSE / BSE** financial research, ML forecasting, and paper-trading platform built with **FastAPI**, **SQLAlchemy**, **Scikit-learn / XGBoost / TensorFlow**, and **React + TypeScript + Tailwind CSS + Recharts + Framer Motion**.

---

## What's New
- **Groww-Inspired Workstation UI**: Collapsible Left Workspace Sidebar (`Pulse`, `AI Desk`, `Capital`, `Quant Lab`), Sticky Top Command Bar, `#00B386` Mint Green / `#EB5B3C` Coral Red palette, and a 1-click **Light / Dark** theme switcher.
- **Interactive Market Dashboard**:
  - **Index Cards & Most Active on NSE** with live 5-day close **SVG Sparklines** from `/api/v1/market/overview`.
  - **MarketChart** with Period High (`H`), Period Low (`L`), Avg Volume (`Avg Vol`), and `1W`–`1Y` timeframe switcher.
  - **Quick Desk Panel** with `AI Research` (`7D / 30D / 90D` horizon) and in-place **`Order Ticket`** (`BUY / SELL` paper trades) plus a **1-click Watchlist Star** toggle.
- **Global Stock Continuity & `Ctrl K` Search**: Selecting any stock carries across Dashboard, ML Forecast, Technical Signals, News Sentiment, Risk Analysis, and Virtual Trading, with URL hash routing (`#dashboard`, `#analyst`, `#prediction`, etc.) and live stock + module search in `Ctrl K`.
- **Upgraded StockPilot Quant-AI Copilot**:
  - **8-Stage Agent Execution Timeline**: Real-time backend tool status (`success`, `failed`, `skipped`, `running`) and per-step latency.
  - **5 Structured Financial Response Cards**: `StockPredictionCard`, `TechnicalAnalysisCard`, `StockComparisonCard`, `RiskAnalysisCard`, and `NewsSentimentCard`.
  - **Multi-Tool Deep Research Workflow**: End-to-end 30-day research reports combining price telemetry, ML forecasts, technicals, news sentiment, and risk metrics.
  - **Conversation History & Memory Controls**: Persistent `localStorage` research sessions, `History` drawer, `Memory: On / Off` toggle, active symbol pill, `Export` (`.md`), and follow-up suggestions.

---

## Core Modules
- **Market Dashboard**: NIFTY 50, BSE SENSEX, NIFTY BANK, and NIFTY IT index cards, 5D Sparklines, Most Active on NSE, Top Gainers & Losers, Market Sentiment Ring, and OHLCV + Volume charts with clearly labeled `DEMO DATA` fallback if live feeds are unavailable.
- **AI Stock Analyst (Quant-AI)**: 7-tool conversational research agent grounded in live Yahoo Finance data, ML forecasts, technicals, news sentiment, and portfolio/risk telemetry with explicit non-advice disclaimers.
- **AI Stock Prediction**: Forecast **7, 15, or 30 days** using **Random Forest**, **XGBoost**, or **TensorFlow/Keras LSTM** with chronological splits, `MAE`/`RMSE`/`MAPE` metrics, and forecast uncertainty bands.
- **Buy / Sell / Hold Signals**: Explainable analytical signals powered by RSI(14), MACD (12, 26, 9), SMA-20/50, EMA-20, and 20-day Volume Ratio.
- **Portfolio Management**: JWT-protected holdings tracker with weighted cost basis, live P&L, allocation donut chart, and 1-month portfolio value history.
- **Stock Comparison**: Compare 2–5 stocks on Market Cap, P/E Ratio, Revenue, Net Profit, and normalized 1-year returns (`base = 100`).
- **News Sentiment Analysis**: Financial headlines via Yahoo Finance with polarity scoring (`positive` / `neutral` / `negative`).
- **Risk Analysis**: Annualized Volatility, 1Y Maximum Drawdown chart, Daily 95% VaR, and Low / Medium / High risk classification.
- **Stock Screener**: Multi-factor NSE stock filter by sector, price range, market cap, P/E ratio, and daily performance.
- **Watchlist & Alerts**: Save favorite stocks and configure `ABOVE` / `BELOW` price trigger alerts.
- **Virtual Trading**: Paper trading simulator with **₹1,00,000** starting capital, BUY/SELL execution, order history, and trader leaderboard.
- **Market Heatmap**: Sector-wise color-coded performance tiles across 10 NSE sectors.

---

## Running Locally

### Option 1: Docker Compose (PostgreSQL + FastAPI + Nginx)
```bash
docker compose up --build
```
- Frontend: http://localhost:3000
- Backend API Docs: http://localhost:8000/docs

### Option 2: Local Development

#### 1. Backend
```bash
cd backend
python -m venv .venv
# Windows:
.\.venv\Scripts\activate
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```
API Docs: http://127.0.0.1:8000/docs

#### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
App URL: http://localhost:5173

#### 3. Tests & CI
```bash
# Backend (21 tests)
cd backend
.\.venv\Scripts\pytest -v

# Frontend production build
cd frontend
npm run build
```
Automated CI runs `pytest -v` and `npm run build` via [.github/workflows/ci.yml](.github/workflows/ci.yml).
