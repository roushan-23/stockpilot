# StockPilot — Alpha Equity Research Terminal

![Python](https://img.shields.io/badge/Python-3.12%2B-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115%2B-009688?logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=111)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)
![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)
![Tests](https://img.shields.io/badge/Pytest-27_Passing-00B386)

**StockPilot** is an institutional-grade, full-stack **NSE / BSE** equity research, machine-learning forecasting, and paper-trading terminal built with **FastAPI**, **SQLAlchemy**, **Scikit-learn / XGBoost / TensorFlow**, and **React + TypeScript + Recharts + Framer Motion**.

---

## Key Highlights

- **Groww-Inspired 3D Workstation UI**: Collapsible Left Workspace Sidebar (`Pulse`, `AI Desk`, `Capital`, `Quant Lab`), Sticky Top Command Bar, `#00B386` Mint Green / `#EB5B3C` Coral Red palette, **1-click Light / Dark theme switcher**, interactive **3D Market Globe**, **3D Sector Pillars**, and cursor-tracked **3D Tilt cards**.
- **Cached Yahoo Finance SSE Polling**: Periodic market snapshot streaming via `GET /api/v1/market/stream` (delayed/non-exchange feed with `last_updated` timestamp), clickable scrolling `MarketTicker`, 5-day close **SVG Sparklines**, and `MarketChart` with `Area` / `Candles` OHLC toggle, Period High (`H`), Period Low (`L`), Avg Volume, and `1W`–`1Y` timeframes.
- **Interactive `Quick Desk` & 1-Click Demo Investing**: Inspect any NSE stock to view live Market Cap & P/E fundamentals, toggle Watchlist Stars, run 7/30/90-day AI research, or execute **`BUY` / `SELL`** paper trades directly beside the chart.
- **StockPilot Quant-AI Copilot**: Autonomous multi-tool research assistant with **live SSE 8-stage Execution Timeline**, **5 structured financial response cards**, natural-language **Stock Screener**, **Voice Input**, and persistent multi-turn **Research Sessions**.
- **Global Stock Continuity**: Selecting any symbol on the Dashboard or via **`Ctrl + K` Quick Jump** carries that stock seamlessly across ML Forecast, Technical Signals, News Sentiment, Risk Analysis, and Virtual Trading with URL hash routing (`#dashboard`, `#analyst`, `#prediction`, etc.).

---

## System Architecture

```mermaid
flowchart LR
    UI["React + TypeScript Workstation\n(3D Globe · Charts · Quick Desk · Quant-AI)"] -->|REST + SSE| API["FastAPI API Gateway (/api/v1)"]
    API --> MD["Market Data & Screener\n(Yahoo Finance NSE/BSE + DEMO fallback)"]
    API --> ML["ML Forecasting Engine\n(Random Forest · XGBoost · Keras LSTM)"]
    API --> TA["Technical & Risk Engine\n(RSI · MACD · SMA/EMA · VaR · MaxDD)"]
    API --> AI["Quant-AI Copilot\n(Multi-Tool Router + SSE Timeline)"]
    API --> DB[("SQLAlchemy DB\n(Users · Portfolios · Virtual Trades · Watchlist)")]
```

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS v4, Framer Motion, Recharts, Lucide Icons, Vitest |
| **Backend** | Python 3.12+, FastAPI, Uvicorn, Pydantic v2, SQLAlchemy, PyJWT, bcrypt |
| **ML & Quant** | Scikit-learn (Random Forest), XGBoost, TensorFlow / Keras (LSTM), Pandas, NumPy |
| **Market Data** | `yfinance` (delayed NSE / BSE public feed with timeouts, retries & TTL cache) + `DEMO DATA` fallback |
| **DevOps & QA** | Pytest (27 automated API, resilience & ML tests), Vitest (3 component tests), Docker Compose, GitHub Actions CI |

---

## Quant-AI Copilot Architecture

The **AI Stock Analyst** ([AIAnalyst.tsx](frontend/src/pages/AIAnalyst.tsx) + [ai_analyst.py](backend/app/services/ai_analyst.py)) orchestrates quant and ML tools and streams real-time progress over `POST /api/v1/analyst/chat/stream`:

1. **8-Stage Live Execution Timeline**: `Understanding user request` → `Resolving stock symbols` → `Fetching market data` → `Running technical analysis` → `Executing ML models` → `Analyzing news sentiment` → `Evaluating financial risk` → `Generating final response` (with real `success`, `running`, `failed`, and `skipped` states).
2. **5 Structured Financial Response Cards**:
   - **Stock Prediction Card** (historical vs. forecast chart, model name, MAE/RMSE/MAPE, 95% uncertainty band)
   - **Technical Analysis Card** (RSI-14, MACD, SMA-20/50, Volume Ratio, BUY/SELL/HOLD consensus)
   - **Stock Comparison Card** (multi-stock fundamentals, technicals, risk, and 1Y return)
   - **Risk Analysis Card** (annualized volatility, max drawdown, 95% daily VaR, rule breakdown)
   - **News Sentiment Card** (positive/neutral/negative counts, headline polarity, publisher, source links)
3. **Trust & Financial Safety**: Clearly distinguishes live/historical prices from statistical model forecasts, surfaces data timestamps and model limitations, and never guarantees returns.

---

## API Reference (`/api/v1`)

| Domain | Method & Endpoint | Description |
| :--- | :--- | :--- |
| **Market & Stream** | `GET /market/overview` | Indices (`NIFTY 50`, `SENSEX`, `BANK`, `IT`), gainers, losers & 5D sparklines |
| | `GET /market/stream` | Server-Sent Events (SSE) live market tick stream |
| | `GET /market/search?q=...` | Instant server-side search across indices & tracked NSE stocks |
| | `GET /market/quote/{symbol}` | Live quote snapshot with Market Cap, P/E, day range & sparkline |
| | `GET /market/stocks/{symbol}/history` | Historical OHLCV + Volume bars (`1W`, `1M`, `3M`, `6M`, `1Y`) |
| **Quant-AI & News** | `POST /analyst/chat` | Multi-tool conversational equity research response |
| | `POST /analyst/chat/stream` | SSE stream of live 8-stage execution timeline + final report |
| | `GET /news/sentiment` | Financial headline collection & sentiment polarity scoring |
| **Forecast & Quant** | `POST /analysis/predict` | 7 / 15 / 30-day Random Forest, XGBoost, or Keras LSTM forecast |
| | `GET /analysis/signals/{symbol}` | Explainable RSI, MACD, SMA/EMA & volume consensus |
| | `POST /compare` | Multi-stock fundamental & normalized 1Y return comparison |
| | `GET /risk/{symbol}` | Volatility, Max Drawdown & 95% Daily VaR risk profile |
| **Capital & Screener** | `GET /screener` | Filter NSE stocks by sector, price, market cap, P/E & performance |
| | `GET/POST/DELETE /portfolio` | JWT-protected holdings tracker with live P&L |
| | `GET/POST /virtual/trade` | Paper trading engine (**₹1,00,000** capital) & leaderboard |
| | `GET/POST/DELETE /watchlist` & `/alerts` | Saved watchlist, price alerts & `/alerts/triggered` check |

---

## Demo Investor Sandbox (1-Click Isolated Mode)

Test paper trading, watchlists, price alerts, and portfolio tracking immediately with **₹1,00,000** virtual capital in an isolated sandbox account:

- **1-Click UI Login**: Click **`Sign In`** → **`Continue with Demo Investor Account (₹1,00,000)`** (`POST /api/v1/auth/demo` issues a scoped demo JWT without exposing real user data or requiring hardcoded client credentials).

---

## Running Locally

### Option 1: Docker Compose (PostgreSQL + FastAPI + Nginx)
```bash
docker compose up --build
```
- **Frontend**: http://localhost:3000
- **Backend API Docs**: http://localhost:8000/docs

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
- **Swagger / OpenAPI Docs**: http://127.0.0.1:8000/docs

#### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
- **App URL**: http://localhost:5173

---

## Testing & CI/CD

```bash
# Backend test suite (27 tests)
cd backend
.\.venv\Scripts\pytest -v

# Frontend component tests, type-check & production build
cd frontend
npm test
npx tsc --noEmit
npm run build
```

Automated CI runs `pytest -v`, `npm test`, and `npm run build` on every push and pull request to `main` via [.github/workflows/ci.yml](.github/workflows/ci.yml).

---

## Known Limitations & Future Improvements

- **Market Data Delay**: `yfinance` retrieves public Yahoo Finance endpoints and is **not** a guaranteed real-time NSE/BSE exchange feed; quotes may be delayed or rate-limited. When unavailable, StockPilot serves clearly labeled `DEMO DATA`.
- **ML Forecasting Scope**: Random Forest, XGBoost, and LSTM models use historical closing prices and causal lag features only (evaluated chronologically with MAE, RMSE, MAPE, and a naive persistence baseline comparison). They cannot anticipate earnings surprises or macro shocks.
- **Educational Paper Trading**: Virtual trading uses simulated `₹1,00,000` capital stored locally and does not connect to live brokers.
- **Future Improvements**: Expanded multi-symbol technical screener pagination, server-side Redis cache for multi-worker deployments, and additional unit tests for AI Copilot tool routing.

---

> **Disclaimer**: StockPilot is an educational and quantitative research platform. All ML forecasts, technical signals, and AI-generated research reports are for informational purposes only and do not constitute investment or financial advice.
