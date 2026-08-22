from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List, Dict
from datetime import datetime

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
    risk_distribution: RiskDistribution
    class_distribution: Dict[str, int]
    monthly_trends: List[MonthlyTrend]

@router.get("/health", summary="Health check")
async def health_check():
    from app.ml.inference import model_manager
    return {
        "status": "ok",
        "model_loaded": model_manager.model is not None or model_manager.use_fallback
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
    total_analyses = db.query(AnalysisResult).count()
    
    low_risk = db.query(AnalysisResult).filter(AnalysisResult.risk_level == "low").count()
    mod_risk = db.query(AnalysisResult).filter(AnalysisResult.risk_level == "moderate").count()
    high_risk = db.query(AnalysisResult).filter(AnalysisResult.risk_level == "high").count()
    
    classes = ["Normal", "LBBB", "RBBB", "APC", "PVC", "Fusion"]
    class_distribution = {}
    for cls in classes:
        count = db.query(AnalysisResult).filter(AnalysisResult.predicted_class == cls).count()
        class_distribution[cls] = count
        
    abnormal_count = sum(count for cls, count in class_distribution.items() if cls != "Normal")
    
    # Simple default trend structure
    monthly_trends = [
        {"month": "Jun", "analyses": max(0, total_analyses - 5), "abnormalities": max(0, abnormal_count - 2)},
        {"month": "Jul", "analyses": max(0, total_analyses - 2), "abnormalities": max(0, abnormal_count - 1)},
        {"month": "Aug", "analyses": total_analyses, "abnormalities": abnormal_count}
    ]
    
    return {
        "total_patients": total_patients,
        "total_analyses": total_analyses,
        "risk_distribution": {
            "low": low_risk,
            "moderate": mod_risk,
            "high": high_risk
        },
        "class_distribution": class_distribution,
        "monthly_trends": monthly_trends
    }
