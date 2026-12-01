"""API v1 router aggregation."""

from fastapi import APIRouter

from app.api.v1.endpoints import analysis, auth, health, market, phase3, phase4, phase5, phase6

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(auth.router)
api_router.include_router(market.router)
api_router.include_router(analysis.router)
api_router.include_router(phase3.router)
api_router.include_router(phase4.router)
api_router.include_router(phase5.router)
api_router.include_router(phase6.router)
