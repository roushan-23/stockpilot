# StockPilot — AI-Powered Indian Stock Market Intelligence Platform

StockPilot is a full-stack financial analytics platform focused on the Indian stock market (**NSE / BSE**).

## Phase 1 (Completed)
- **Backend (FastAPI + SQLAlchemy)**:
  - Complete 12-table relational schema (`users`, `stocks`, `historical_prices`, `predictions`, `model_metrics`, `portfolios`, `portfolio_holdings`, `transactions`, `watchlists`, `alerts`, `news_articles`, `sentiment_analysis`).
  - REST APIs (`/api/v1/health`, `/api/v1/market/overview`, `/api/v1/market/stocks`, `/api/v1/market/stocks/{symbol}/history`) powered by `yfinance` with TTL caching and clearly labeled `DEMO DATA` fallback.
  - Rate limiting (`slowapi`), CORS, structured logging, and OpenAPI docs (`/docs`).
- **Frontend (React + TypeScript + Tailwind CSS + Recharts)**:
  - Dark-mode fintech dashboard (`#0B1120` / `#111827` / `#10B981`).
  - **Module A: Market Dashboard** — NIFTY 50, BSE SENSEX, NIFTY BANK, NIFTY IT cards, Top Gainers & Top Losers tables, and interactive Price + Trading Volume charts (`1W`, `1M`, `3M`, `6M`, `1Y`).

## Running Locally

### 1. Backend
```bash
cd backend
python -m venv .venv
# Windows:
.\.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
API Docs: http://127.0.0.1:8000/docs

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
App URL: http://localhost:5173

### 3. Tests
```bash
cd backend
.\.venv\Scripts\pytest -v
```
