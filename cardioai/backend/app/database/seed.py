"""
CardioAI Initial Database Seeder
Ensures demo accounts and initial patient records exist for turnkey testing.
"""

import logging
import json
from datetime import datetime, timedelta
from app.database.connection import SessionLocal
from app.database.models import User, Patient, ECGRecord, AnalysisResult
from app.core.security import hash_password

logger = logging.getLogger("cardioai.seed")


def seed_database_if_empty():
    """Seeds default demo clinician and baseline demo patients if not present."""
    db = SessionLocal()
    try:
        # 1. Seed demo clinician
        demo_user = db.query(User).filter(User.email == "demo@cardioai.dev").first()
        if not demo_user:
            demo_user = User(
                email="demo@cardioai.dev",
                hashed_password=hash_password("demo1234"),
                full_name="Dr. Demo Clinician",
                role="cardiologist",
            )
            db.add(demo_user)
            db.commit()
            logger.info("Demo user 'demo@cardioai.dev' created.")

        # 2. Seed baseline patients if none exist
        if db.query(Patient).count() == 0:
            demo_patients_data = [
                {
                    "patient_id": "PT-10021",
                    "age": 58,
                    "sex": "Male",
                    "notes": "Referred for routine cardiac screening. Normal sinus baseline.",
                },
                {
                    "patient_id": "PT-10084",
                    "age": 64,
                    "sex": "Female",
                    "notes": "Reported intermittent palpitations and mild dyspnea upon exertion.",
                },
                {
                    "patient_id": "PT-10119",
                    "age": 47,
                    "sex": "Male",
                    "notes": "Atrial premature beat monitoring. Previous history of mild hypertension.",
                },
                {
                    "patient_id": "PT-10200",
                    "age": 71,
                    "sex": "Male",
                    "notes": "Telemetry monitoring for premature ventricular contractions (PVCs).",
                },
                {
                    "patient_id": "PT-10213",
                    "age": 55,
                    "sex": "Female",
                    "notes": "Evaluation for intermittent conduction delays and fusion morphology.",
                },
            ]

            created_patients = []
            for p_data in demo_patients_data:
                patient = Patient(
                    patient_id=p_data["patient_id"],
                    age=p_data["age"],
                    sex=p_data["sex"],
                    notes=p_data["notes"],
                )
                db.add(patient)
                created_patients.append(patient)
            db.commit()
            for p in created_patients:
                db.refresh(p)

            # Link existing ECG records if any without patient_id
            unlinked_records = db.query(ECGRecord).filter(ECGRecord.patient_id == None).all()
            for i, rec in enumerate(unlinked_records):
                assigned_patient = created_patients[i % len(created_patients)]
                rec.patient_id = assigned_patient.id
                if rec.analysis:
                    rec.analysis.patient_id = assigned_patient.id
            db.commit()
            logger.info(f"Seeded {len(created_patients)} demo patient profiles.")

    except Exception as e:
        db.rollback()
        logger.warning(f"Database auto-seeding skipped or encountered error: {e}")
    finally:
        db.close()
