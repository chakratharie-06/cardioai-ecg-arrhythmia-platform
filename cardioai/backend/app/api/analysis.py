from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime
import json

from app.database.connection import get_db
from app.database.models import AnalysisResult, ECGRecord
from app.api.auth import get_current_user, User
from app.api.ecg import ProbabilityEntry, SignalCharacteristics, ECGRecordResponse

router = APIRouter()

class AnalysisResultResponse(BaseModel):
    id: str
    ecg_record_id: str
    patient_id: Optional[str] = None
    predicted_class: str
    confidence: float
    probabilities: List[ProbabilityEntry]
    risk_level: str
    signal_characteristics: SignalCharacteristics
    ai_summary: str
    model_version: str
    model_name: str
    preprocessing_steps: List[str]
    analyzed_at: datetime
    ecg_record: Optional[ECGRecordResponse] = None

    class Config:
        from_attributes = True

class PaginatedAnalysisResponse(BaseModel):
    items: List[AnalysisResultResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

def enrich_analysis(analysis: AnalysisResult, db: Session) -> dict:
    try:
        probabilities = json.loads(analysis.probabilities_json)
    except Exception:
        probabilities = []
        
    try:
        preprocessing_steps = json.loads(analysis.preprocessing_steps_json)
    except Exception:
        preprocessing_steps = []
        
    ecg_record = db.query(ECGRecord).filter(ECGRecord.id == analysis.ecg_record_id).first()
    
    return {
        "id": analysis.id,
        "ecg_record_id": analysis.ecg_record_id,
        "patient_id": analysis.patient_id,
        "predicted_class": analysis.predicted_class,
        "confidence": analysis.confidence,
        "probabilities": probabilities,
        "risk_level": analysis.risk_level,
        "signal_characteristics": {
            "heart_rate_bpm": analysis.heart_rate_bpm or 72,
            "rr_interval_ms": analysis.rr_interval_ms or 833,
            "pr_interval_ms": analysis.pr_interval_ms or 152,
            "qrs_duration_ms": analysis.qrs_duration_ms or 98,
            "qt_interval_ms": analysis.qt_interval_ms or 380,
            "qtc_interval_ms": analysis.qtc_interval_ms or 415,
            "signal_quality": ecg_record.signal_quality if ecg_record else "good",
            "snr_db": analysis.snr_db or 24.5
        },
        "ai_summary": analysis.ai_summary or "No summary available.",
        "model_version": analysis.model_version or "v1.0",
        "model_name": analysis.model_name or "CardioAI CNN-LSTM",
        "preprocessing_steps": preprocessing_steps,
        "analyzed_at": analysis.analyzed_at,
        "ecg_record": ecg_record
    }

@router.get("", response_model=PaginatedAnalysisResponse)
async def get_analyses(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    total = db.query(AnalysisResult).count()
    offset = (page - 1) * page_size
    analyses = (
        db.query(AnalysisResult)
        .order_by(AnalysisResult.analyzed_at.desc())
        .offset(offset)
        .limit(page_size)
        .all()
    )
    
    items = [enrich_analysis(a, db) for a in analyses]
    total_pages = max(1, (total + page_size - 1) // page_size)
    
    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }

@router.get("/{id}", response_model=AnalysisResultResponse)
async def get_analysis(id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    analysis = db.query(AnalysisResult).filter(AnalysisResult.id == id).first()
    if not analysis:
        raise HTTPException(status_code=404, detail="Analysis result not found")
    return enrich_analysis(analysis, db)
