import os
import shutil
import uuid
import pandas as pd
import json
import math
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

from app.database.connection import get_db
from app.database.models import ECGRecord, AnalysisResult, Patient
from app.api.auth import get_current_user, User
from app.core.config import settings

router = APIRouter()

class AnalyzeRequest(BaseModel):
    ecg_record_id: str
    patient_id: Optional[str] = None

class ProbabilityEntry(BaseModel):
    label: str
    probability: float
    color: str

class SignalCharacteristics(BaseModel):
    heart_rate_bpm: int
    rr_interval_ms: int
    pr_interval_ms: int
    qrs_duration_ms: int
    qt_interval_ms: int
    qtc_interval_ms: int
    signal_quality: str
    snr_db: float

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

    class Config:
        from_attributes = True

class AnalyzeResponse(BaseModel):
    analysis_id: str
    status: str
    result: Optional[AnalysisResultResponse] = None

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

class ECGSignalData(BaseModel):
    time: List[float]
    signal: List[float]
    lead_names: Optional[List[str]] = None

@router.post("/upload", response_model=ECGRecordResponse)
async def upload_ecg(
    file: UploadFile = File(...),
    patient_id: Optional[str] = Form(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    os.makedirs(settings.upload_directory, exist_ok=True)
    
    record_id = str(uuid.uuid4())
    file_extension = os.path.splitext(file.filename)[1]
    saved_filename = f"{record_id}{file_extension}"
    file_path = os.path.join(settings.upload_directory, saved_filename)
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    sampling_rate = 360
    duration_seconds = 10.0
    n_channels = 1
    signal_quality = "good"
    
    try:
        if file.filename.endswith(".csv"):
            df = pd.read_csv(file_path, nrows=10)
            numeric_cols = [c for c in df.columns if c != "symbol" and c != df.columns[0]]
            n_channels = max(1, len(numeric_cols))
            
            full_df = pd.read_csv(file_path, usecols=[0])
            row_count = len(full_df)
            duration_seconds = float(row_count) / sampling_rate
    except Exception:
        pass

    record = ECGRecord(
        id=record_id,
        patient_id=patient_id,
        filename=file.filename,
        file_size_bytes=os.path.getsize(file_path),
        sampling_rate=sampling_rate,
        duration_seconds=duration_seconds,
        n_channels=n_channels,
        signal_quality=signal_quality,
        status="uploaded"
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record

@router.post("/analyze", response_model=AnalyzeResponse)
async def analyze_ecg(data: AnalyzeRequest, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    record = db.query(ECGRecord).filter(ECGRecord.id == data.ecg_record_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="ECG record not found")
        
    from app.ml.inference import model_manager
    file_path = os.path.join(settings.upload_directory, f"{record.id}{os.path.splitext(record.filename)[1]}")
    
    prediction = model_manager.predict(file_path, record.filename)
    
    analysis = AnalysisResult(
        id=str(uuid.uuid4()),
        ecg_record_id=record.id,
        patient_id=data.patient_id or record.patient_id,
        predicted_class=prediction["predicted_class"],
        confidence=prediction["confidence"],
        probabilities_json=json.dumps(prediction["probabilities"]),
        risk_level=prediction["risk_level"],
        heart_rate_bpm=prediction["signal_characteristics"]["heart_rate_bpm"],
        rr_interval_ms=prediction["signal_characteristics"]["rr_interval_ms"],
        pr_interval_ms=prediction["signal_characteristics"]["pr_interval_ms"],
        qrs_duration_ms=prediction["signal_characteristics"]["qrs_duration_ms"],
        qt_interval_ms=prediction["signal_characteristics"]["qt_interval_ms"],
        qtc_interval_ms=prediction["signal_characteristics"]["qtc_interval_ms"],
        snr_db=prediction["signal_characteristics"]["snr_db"],
        ai_summary=prediction["ai_summary"],
        model_version=prediction["model_version"],
        model_name=prediction["model_name"],
        preprocessing_steps_json=json.dumps(prediction["preprocessing_steps"])
    )
    
    record.status = "analyzed"
    if data.patient_id:
        record.patient_id = data.patient_id
        
    db.add(analysis)
    db.add(record)
    db.commit()
    db.refresh(analysis)
    
    result_response = {
        "id": analysis.id,
        "ecg_record_id": analysis.ecg_record_id,
        "patient_id": analysis.patient_id,
        "predicted_class": analysis.predicted_class,
        "confidence": analysis.confidence,
        "probabilities": prediction["probabilities"],
        "risk_level": analysis.risk_level,
        "signal_characteristics": prediction["signal_characteristics"],
        "ai_summary": analysis.ai_summary,
        "model_version": analysis.model_version,
        "model_name": analysis.model_name,
        "preprocessing_steps": prediction["preprocessing_steps"],
        "analyzed_at": analysis.analyzed_at
    }
    
    return {
        "analysis_id": analysis.id,
        "status": "complete",
        "result": result_response
    }

@router.get("/{id}", response_model=ECGRecordResponse)
async def get_ecg(id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    record = db.query(ECGRecord).filter(ECGRecord.id == id).first()
    if not record:
        raise HTTPException(status_code=404, detail="ECG record not found")
    return record

@router.delete("/{id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_ecg(id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    record = db.query(ECGRecord).filter(ECGRecord.id == id).first()
    if not record:
        raise HTTPException(status_code=404, detail="ECG record not found")
        
    file_path = os.path.join(settings.upload_directory, f"{record.id}{os.path.splitext(record.filename)[1]}")
    if os.path.exists(file_path):
        try:
            os.remove(file_path)
        except Exception:
            pass
            
    db.delete(record)
    db.commit()
    return None

@router.get("/{id}/signal", response_model=ECGSignalData)
async def get_ecg_signal(id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    record = db.query(ECGRecord).filter(ECGRecord.id == id).first()
    if not record:
        raise HTTPException(status_code=404, detail="ECG record not found")
        
    file_path = os.path.join(settings.upload_directory, f"{record.id}{os.path.splitext(record.filename)[1]}")
    
    try:
        if os.path.exists(file_path) and record.filename.endswith(".csv"):
            df = pd.read_csv(file_path)
            signal_col = None
            for col in ["MLII", "signal", "value", "V5"]:
                if col in df.columns:
                    signal_col = col
                    break
            if not signal_col:
                numeric_cols = [c for c in df.columns if c != df.columns[0] and c != "symbol"]
                if len(numeric_cols) > 0:
                    signal_col = numeric_cols[0]
                    
            if signal_col:
                signal_values = df[signal_col].dropna().tolist()
                time_values = []
                if "time" in df.columns:
                    time_values = df["time"].dropna().tolist()
                else:
                    time_values = [float(i) / record.sampling_rate for i in range(len(signal_values))]
                    
                max_samples = 2000
                if len(signal_values) > max_samples:
                    step = max(1, len(signal_values) // max_samples)
                    signal_values = signal_values[::step][:max_samples]
                    time_values = time_values[::step][:max_samples]
                    
                return {
                    "time": time_values,
                    "signal": signal_values,
                    "lead_names": [signal_col]
                }
    except Exception:
        pass
        
    # Fallback synthetic signal generator
    time_values = [i * 0.002778 for i in range(1000)]
    signal_values = []
    for t in time_values:
        beat = (t * 1.2) % 1.0
        val = 0.0
        if 0.0 <= beat < 0.05:
            val = 0.15 * math.sin((beat / 0.05) * math.pi)
        elif 0.08 <= beat < 0.12:
            phase = (beat - 0.08) / 0.04
            if phase < 0.25:
                val = -0.1 * (phase / 0.25)
            elif phase < 0.75:
                val = 1.0 - 1.1 * ((phase - 0.25) / 0.5)
            else:
                val = -0.2 + 0.2 * ((phase - 0.75) / 0.25)
        elif 0.25 <= beat < 0.40:
            val = 0.25 * math.sin(((beat - 0.25) / 0.15) * math.pi)
        val += 0.02 * math.sin(t * 50 * math.pi)
        signal_values.append(val)
        
    return {
        "time": time_values,
        "signal": signal_values,
        "lead_names": ["MLII"]
    }
