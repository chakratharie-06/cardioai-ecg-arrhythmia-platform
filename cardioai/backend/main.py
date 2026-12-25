"""
CardioAI Backend — FastAPI Application
"""

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database.connection import engine
from app.database.models import Base
from app.api import auth, ecg, analysis, patients, reports, system
from app.core.config import settings
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("cardioai")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create DB tables on startup
    Base.metadata.create_all(bind=engine)
    logger.info("CardioAI backend started — DB initialized")
    # Seed baseline demo data if database is fresh
    try:
        from app.database.seed import seed_database_if_empty
        seed_database_if_empty()
    except Exception as e:
        logger.warning(f"Could not seed initial data: {e}")
    # Pre-load ML model if available
    try:
        from app.ml.inference import model_manager
        model_manager.load_model()
        logger.info("ML model loaded successfully")
    except Exception as e:
        logger.warning(f"ML model not loaded (will use fallback): {e}")
    yield
    logger.info("CardioAI backend shutting down")


app = FastAPI(
    title="CardioAI API",
    description="AI-Powered ECG Arrhythmia Detection & Analysis Platform",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(auth.router,     prefix="/api/v1/auth",     tags=["auth"])
app.include_router(ecg.router,      prefix="/api/v1/ecg",      tags=["ecg"])
app.include_router(analysis.router, prefix="/api/v1/analysis", tags=["analysis"])
app.include_router(patients.router, prefix="/api/v1/patients", tags=["patients"])
app.include_router(reports.router,  prefix="/api/v1/reports",  tags=["reports"])
app.include_router(system.router,   prefix="/api/v1",          tags=["system"])


@app.get("/")
async def root():
    return {
        "name": "CardioAI API",
        "version": "1.0.0",
        "status": "running",
        "docs": "/docs",
    }
