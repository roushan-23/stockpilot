# StockPilot — AI-Powered Indian Stock Market Intelligence Platform

StockPilot is a full-stack financial analytics platform focused on the Indian stock market (**NSE / BSE**).

## Phase 1 & Phase 2 (Completed)
- **Backend (FastAPI + SQLAlchemy + ML)**:
  - Complete 12-table relational schema (`users`, `stocks`, `historical_prices`, `predictions`, `model_metrics`, `portfolios`, `portfolio_holdings`, `transactions`, `watchlists`, `alerts`, `news_articles`, `sentiment_analysis`).
  - JWT Authentication (`/api/v1/auth/register`, `/login`, `/me`) with `bcrypt` password hashing and protected routes.
  - NSE/BSE Market Overview & Historical OHLCV API (`/api/v1/market/*`) powered by `yfinance` with TTL caching and clearly labeled `DEMO DATA` fallback.
  - AI Stock Prediction (`/api/v1/analysis/predict/{symbol}`) supporting **Random Forest**, **XGBoost**, and **TensorFlow/Keras LSTM** for 7, 15, and 30-day horizons with chronological splits and MAE/RMSE/MAPE evaluation.
  - Buy/Sell/Hold Technical Analysis (`/api/v1/analysis/signals/{symbol}`) using RSI(14), MACD, SMA/EMA, and Volume ratio.
  - Rate limiting (`slowapi`), CORS, structured logging, and OpenAPI docs (`/docs`).
- **Frontend (React + TypeScript + Tailwind CSS + Recharts)**:
  - Dark-mode fintech dashboard (`#0B1120` / `#111827` / `#10B981`).
  - **Module A: Market Dashboard** — NIFTY 50, BSE SENSEX, NIFTY BANK, NIFTY IT cards, Top Gainers & Top Losers tables, and interactive Price + Trading Volume charts (`1W`, `1M`, `3M`, `6M`, `1Y`).
  - **Module B: AI Stock Prediction** — Symbol search, RF/XGBoost/LSTM selector, 7/15/30D horizon, forecast vs. historical chart, out-of-sample test comparison, and limitations.
  - **Module D: Buy/Sell/Hold Analysis** — Explainable indicator breakdown and aggregate analytical signal.
  - **Auth Modal** — User registration, sign in, and persistent session.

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
