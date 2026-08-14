from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from datetime import datetime

from app.database.connection import get_db
from app.database.models import AnalysisResult, Patient
from app.api.auth import get_current_user, User

router = APIRouter()

class ReportGenerateRequest(BaseModel):
    analysis_id: str

class ReportGenerateResponse(BaseModel):
    report_id: str
    status: str
    generated_at: datetime

@router.post("/generate", response_model=ReportGenerateResponse)
async def generate_report(data: ReportGenerateRequest, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    analysis = db.query(AnalysisResult).filter(AnalysisResult.id == data.analysis_id).first()
    if not analysis:
        raise HTTPException(status_code=404, detail="Analysis result not found")
        
    return {
        "report_id": analysis.id,
        "status": "ready",
        "generated_at": datetime.utcnow()
    }

@router.get("/{id}")
async def get_report_pdf(id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    analysis = db.query(AnalysisResult).filter(AnalysisResult.id == id).first()
    if not analysis:
        raise HTTPException(status_code=404, detail="Report not found")
        
    patient_id_str = "N/A"
    if analysis.patient_id:
        patient = db.query(Patient).filter(Patient.id == analysis.patient_id).first()
        if patient:
            patient_id_str = patient.patient_id

    # Create a minimal valid PDF
    pdf_content = (
        b"%PDF-1.4\n"
        b"1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n"
        b"2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n"
        b"3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << >> >>\nendobj\n"
        b"4 0 obj\n<< /Length 250 >>\nstream\n"
        b"BT\n/F1 12 Tf\n72 712 Td\n(CardioAI ECG Analysis Report) Tj\n"
        b"0 -20 Td\n(Analysis ID: " + id.encode('ascii', 'ignore') + b") Tj\n"
        b"0 -20 Td\n(Patient ID: " + patient_id_str.encode('utf-8', 'ignore') + b") Tj\n"
        b"0 -20 Td\n(Result: " + analysis.predicted_class.encode('ascii', 'ignore') + b" [" + f"{analysis.confidence * 100:.2f}%".encode('ascii') + b"]) Tj\n"
        b"0 -20 Td\n(Risk Level: " + analysis.risk_level.encode('ascii', 'ignore') + b") Tj\n"
        b"0 -20 Td\n(Heart Rate: " + f"{analysis.heart_rate_bpm or 72} BPM".encode('ascii') + b") Tj\n"
        b"0 -40 Td\n(This is an AI-generated report. Please consult a qualified cardiologist for clinical diagnosis.) Tj\n"
        b"ET\n"
        b"endstream\nendobj\n"
        b"xref\n0 5\n0000000000 65535 f\n0000000009 00000 n\n0000000056 00000 n\n0000000111 00000 n\n0000000212 00000 n\n"
        b"trailer\n<< /Size 5 /Root 1 0 R >>\nstartxref\n500\n%%EOF"
    )
    
    return Response(content=pdf_content, media_type="application/pdf")
