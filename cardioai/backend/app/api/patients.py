from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime

from app.database.connection import get_db
from app.database.models import Patient, AnalysisResult
from app.api.auth import get_current_user, User

router = APIRouter()

class PatientBase(BaseModel):
    patient_id: str
    age: int
    sex: str
    notes: Optional[str] = None

class PatientCreate(PatientBase):
    pass

class PatientResponse(PatientBase):
    id: str
    created_at: datetime
    analysis_count: int = 0
    latest_analysis_at: Optional[datetime] = None
    latest_risk_level: Optional[str] = None

    class Config:
        from_attributes = True

def enrich_patient(patient: Patient, db: Session) -> dict:
    analyses = db.query(AnalysisResult).filter(AnalysisResult.patient_id == patient.id).order_by(AnalysisResult.analyzed_at.desc()).all()
    
    analysis_count = len(analyses)
    latest_analysis_at = analyses[0].analyzed_at if analysis_count > 0 else None
    latest_risk_level = analyses[0].risk_level if analysis_count > 0 else None
    
    return {
        "id": patient.id,
        "patient_id": patient.patient_id,
        "age": patient.age,
        "sex": patient.sex,
        "notes": patient.notes,
        "created_at": patient.created_at,
        "analysis_count": analysis_count,
        "latest_analysis_at": latest_analysis_at,
        "latest_risk_level": latest_risk_level
    }

@router.get("", response_model=List[PatientResponse])
async def get_patients(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    patients = db.query(Patient).all()
    return [enrich_patient(p, db) for p in patients]

@router.post("", response_model=PatientResponse)
async def create_patient(data: PatientCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    db_patient = db.query(Patient).filter(Patient.patient_id == data.patient_id).first()
    if db_patient:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Patient ID already exists"
        )
    patient = Patient(
        patient_id=data.patient_id,
        age=data.age,
        sex=data.sex,
        notes=data.notes
    )
    db.add(patient)
    db.commit()
    db.refresh(patient)
    return enrich_patient(patient, db)

@router.get("/{id}", response_model=PatientResponse)
async def get_patient(id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    patient = db.query(Patient).filter(Patient.id == id).first()
    if not patient:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Patient not found"
        )
    return enrich_patient(patient, db)

@router.delete("/{id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_patient(id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    patient = db.query(Patient).filter(Patient.id == id).first()
    if not patient:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Patient not found"
        )
    db.delete(patient)
    db.commit()
    return None

from app.database.models import ECGRecord

class ECGRecordResponse(BaseModel):
    id: str
    patient_id: Optional[str] = None
    filename: str
    file_size_bytes: int
    sampling_rate: int
    duration_seconds: float
    n_channels: int
    signal_quality: str
    uploaded_at: datetime
    status: str

    class Config:
        from_attributes = True

@router.get("/{id}/history", response_model=List[ECGRecordResponse])
async def get_patient_history(id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    patient = db.query(Patient).filter(Patient.id == id).first()
    if not patient:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Patient not found"
        )
    records = db.query(ECGRecord).filter(ECGRecord.patient_id == id).all()
    return records


from app.api.analysis import AnalysisResultResponse, enrich_analysis

@router.get("/{id}/analyses", response_model=List[AnalysisResultResponse])
async def get_patient_analyses(id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    patient = db.query(Patient).filter(Patient.id == id).first()
    if not patient:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Patient not found"
        )
    analyses = db.query(AnalysisResult).filter(AnalysisResult.patient_id == id).order_by(AnalysisResult.analyzed_at.asc()).all()
    return [enrich_analysis(a, db) for a in analyses]
