# StockPilot — AI-Powered Indian Stock Market Intelligence Platform

StockPilot is a full-stack financial analytics platform focused on the Indian stock market (**NSE / BSE**), built with **FastAPI**, **SQLAlchemy / PostgreSQL**, **Scikit-learn / XGBoost / TensorFlow**, and **React + TypeScript + Tailwind CSS + Recharts**.

## Implemented Modules (All 6 Phases Complete)
- **A. Market Dashboard**: NIFTY 50, BSE SENSEX, NIFTY BANK, and NIFTY IT index cards, Top Gainers & Losers across 30 major NIFTY 50 constituents, and interactive OHLCV + Volume charts (`1W`, `1M`, `3M`, `6M`, `1Y`) with clearly labeled `DEMO DATA` fallback if live feeds are unavailable.
- **B. AI Stock Prediction**: Search NSE/BSE symbols and forecast **7, 15, or 30 days** using **Random Forest**, **XGBoost**, or **TensorFlow/Keras LSTM** with strict chronological splits, `MAE`/`RMSE`/`MAPE` metrics, and out-of-sample test comparison charts.
- **C. AI Stock Analyst**: Conversational assistant grounded in live technical indicators and recent news sentiment, with plain-language indicator guides and explicit non-advice disclaimers.
- **D. Buy / Sell / Hold Analysis**: Explainable analytical signals powered by RSI(14), MACD (12, 26, 9), SMA-20/50, EMA-20, and 20-day Volume Ratio.
- **E. Portfolio Management**: JWT-protected holdings tracker with weighted cost basis, live P&L, allocation donut chart, and 1-month portfolio value history.
- **F. Stock Comparison**: Compare 2–5 stocks on Market Cap, P/E Ratio, Revenue, Net Profit, and normalized 1-year returns (`base = 100`).
- **G. News Sentiment Analysis**: Collects financial headlines via Yahoo Finance, classifies sentiment (`positive` / `neutral` / `negative`), and persists results.
- **H. Risk Analysis**: Annualized Volatility, 1Y Maximum Drawdown chart, Daily 95% VaR, and transparent Low / Medium / High classification rules.
- **I. Stock Screener**: Filter NSE stocks by sector, price range, market cap, P/E ratio, and daily performance.
- **J. Watchlist & Alerts**: Save favorite stocks and configure live `ABOVE` / `BELOW` price trigger alerts.
- **K. Virtual Trading**: Paper trading simulator with **₹1,00,000** starting capital, BUY/SELL execution, order history, and a trader leaderboard.
- **L. Market Heatmap**: Sector-wise color-coded performance tiles across 10 NSE sectors.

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
cd backend
.\.venv\Scripts\pytest -v
```
Automated CI runs `pytest -v` and `npm run build` via [.github/workflows/ci.yml](.github/workflows/ci.yml).
