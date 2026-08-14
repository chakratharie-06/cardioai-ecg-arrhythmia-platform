from sqlalchemy import Column, String, Integer, Float, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from datetime import datetime
import uuid

from app.database.connection import Base

def generate_uuid():
    return str(uuid.uuid4())

class User(Base):
    __tablename__ = "users"
    
    id = Column(String(36), primary_key=True, default=generate_uuid)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=False)
    role = Column(String(50), default="clinician")
    created_at = Column(DateTime, default=datetime.utcnow)

class Patient(Base):
    __tablename__ = "patients"
    
    id = Column(String(36), primary_key=True, default=generate_uuid)
    patient_id = Column(String(100), unique=True, index=True, nullable=False)
    age = Column(Integer, nullable=False)
    sex = Column(String(10), nullable=False)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    records = relationship("ECGRecord", back_populates="patient", cascade="all, delete-orphan")
    analyses = relationship("AnalysisResult", back_populates="patient", cascade="all, delete-orphan")

class ECGRecord(Base):
    __tablename__ = "ecg_records"
    
    id = Column(String(36), primary_key=True, default=generate_uuid)
    patient_id = Column(String(36), ForeignKey("patients.id"), nullable=True)
    filename = Column(String(255), nullable=False)
    file_size_bytes = Column(Integer, nullable=False)
    sampling_rate = Column(Integer, default=360)
    duration_seconds = Column(Float, nullable=False)
    n_channels = Column(Integer, default=1)
    signal_quality = Column(String(50), default="good")
    uploaded_at = Column(DateTime, default=datetime.utcnow)
    status = Column(String(50), default="uploaded")
    
    patient = relationship("Patient", back_populates="records")
    analysis = relationship("AnalysisResult", back_populates="ecg_record", uselist=False, cascade="all, delete-orphan")

class AnalysisResult(Base):
    __tablename__ = "analysis_results"
    
    id = Column(String(36), primary_key=True, default=generate_uuid)
    ecg_record_id = Column(String(36), ForeignKey("ecg_records.id"), nullable=False)
    patient_id = Column(String(36), ForeignKey("patients.id"), nullable=True)
    predicted_class = Column(String(50), nullable=False)
    confidence = Column(Float, nullable=False)
    probabilities_json = Column(Text, nullable=False)
    risk_level = Column(String(50), nullable=False)
    
    # Signal characteristics
    heart_rate_bpm = Column(Integer, nullable=True)
    rr_interval_ms = Column(Integer, nullable=True)
    pr_interval_ms = Column(Integer, nullable=True)
    qrs_duration_ms = Column(Integer, nullable=True)
    qt_interval_ms = Column(Integer, nullable=True)
    qtc_interval_ms = Column(Integer, nullable=True)
    snr_db = Column(Float, nullable=True)
    
    ai_summary = Column(Text, nullable=True)
    model_version = Column(String(50), default="v1.0")
    model_name = Column(String(100), default="CardioAI CNN-LSTM")
    preprocessing_steps_json = Column(Text, nullable=True)
    analyzed_at = Column(DateTime, default=datetime.utcnow)
    
    patient = relationship("Patient", back_populates="analyses")
    ecg_record = relationship("ECGRecord", back_populates="analysis")
