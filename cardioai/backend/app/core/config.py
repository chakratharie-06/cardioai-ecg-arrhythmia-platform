"""Application configuration — reads from .env"""

from pydantic_settings import BaseSettings
from typing import List
import json


class Settings(BaseSettings):
    app_name: str = "CardioAI"
    app_version: str = "1.0.0"
    debug: bool = False
    environment: str = "development"

    # Security
    secret_key: str = "change-this-in-production-to-a-random-64-char-secret"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 1440  # 24 hours

    # Database
    database_url: str = "sqlite:///./cardioai.db"

    # ML — keras model (relative to the backend/ directory)
    keras_model_path: str = "../../ECG_Arrhythmia/ECG-Arrythmia-Detection/models/ecg_cnn_model.keras"
    # Legacy paths (kept for reference)
    model_path: str = "../ml/models/cardioai_cnn_lstm.pt"
    model_config_path: str = "../ml/models/model_config.json"
    class_mapping_path: str = "../ml/models/class_mapping.json"
    preprocessing_config_path: str = "../ml/models/preprocessing_config.json"

    # Files
    upload_directory: str = "./uploads"
    max_file_size_mb: int = 25

    # CORS
    cors_origins: List[str] = ["http://localhost:5173", "http://localhost:3000"]

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        extra = "ignore"


settings = Settings()
