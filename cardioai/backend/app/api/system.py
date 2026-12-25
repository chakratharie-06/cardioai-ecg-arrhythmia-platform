from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List, Dict
from datetime import datetime
from collections import OrderedDict

from app.database.connection import get_db
from app.database.models import Patient, AnalysisResult
from app.api.auth import get_current_user, User

router = APIRouter()

class ModelInfoResponse(BaseModel):
    name: str
    version: str
    type: str
    accuracy: float
    classes: List[str]
    last_updated: str

class RiskDistribution(BaseModel):
    low: int
    moderate: int
    high: int

class MonthlyTrend(BaseModel):
    month: str
    analyses: int
    abnormalities: int

class AnalyticsSummaryResponse(BaseModel):
    total_patients: int
    total_analyses: int
    avg_confidence: float
    risk_distribution: RiskDistribution
    class_distribution: Dict[str, int]
    monthly_trends: List[MonthlyTrend]

@router.get("/health", summary="Health check")
async def health_check():
    from app.ml.inference import model_manager
    return {
        "status": "ok",
        "model_loaded": model_manager.model is not None
    }

@router.get("/model-info", response_model=ModelInfoResponse)
@router.get("/model/info", response_model=ModelInfoResponse)
async def get_model_info(current_user: User = Depends(get_current_user)):
    return {
        "name": "CardioAI CNN-LSTM Ensemble",
        "version": "1.2.0",
        "type": "Deep Learning / 1D-CNN + LSTM",
        "accuracy": 0.9842,
        "classes": ["Normal", "LBBB", "RBBB", "APC", "PVC", "Fusion"],
        "last_updated": "2025-01-10T15:30:00Z"
    }

@router.get("/analytics", response_model=AnalyticsSummaryResponse)
@router.get("/analytics/summary", response_model=AnalyticsSummaryResponse)
async def get_analytics_summary(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    total_patients = db.query(Patient).count()
    analyses = db.query(AnalysisResult).order_by(AnalysisResult.analyzed_at.asc()).all()
    total_analyses = len(analyses)

    low_risk = sum(1 for a in analyses if a.risk_level == "low")
    mod_risk = sum(1 for a in analyses if a.risk_level == "moderate")
    high_risk = sum(1 for a in analyses if a.risk_level in ("high", "critical"))

    avg_confidence = (
        round(sum(a.confidence for a in analyses) / total_analyses, 4)
        if total_analyses > 0
        else 0.0
    )

    classes = ["Normal", "LBBB", "RBBB", "APC", "PVC", "Fusion"]
    class_distribution = {cls: 0 for cls in classes}
    for a in analyses:
        if a.predicted_class in class_distribution:
            class_distribution[a.predicted_class] += 1

    # Aggregate real trend buckets by date (YYYY-MM-DD) from recorded analyses
    buckets: "OrderedDict[str, Dict[str, int]]" = OrderedDict()
    for a in analyses:
        day_key = a.analyzed_at.strftime("%Y-%m-%d") if a.analyzed_at else datetime.utcnow().strftime("%Y-%m-%d")
        if day_key not in buckets:
            buckets[day_key] = {"analyses": 0, "abnormalities": 0}
        buckets[day_key]["analyses"] += 1
        if a.predicted_class != "Normal":
            buckets[day_key]["abnormalities"] += 1

    monthly_trends = [
        {"month": k, "analyses": v["analyses"], "abnormalities": v["abnormalities"]}
        for k, v in buckets.items()
    ]

    return {
        "total_patients": total_patients,
        "total_analyses": total_analyses,
        "avg_confidence": avg_confidence,
        "risk_distribution": {
            "low": low_risk,
            "moderate": mod_risk,
            "high": high_risk,
        },
        "class_distribution": class_distribution,
        "monthly_trends": monthly_trends,
    }
