"""Application configuration — reads from .env"""

from pydantic_settings import BaseSettings, NoDecode
from pydantic import field_validator
from typing import Annotated, List, Union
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
    keras_model_path: str = "app/ml/ecg_cnn_model.keras"
    # Legacy paths (kept for reference)
    model_path: str = "../ml/models/cardioai_cnn_lstm.pt"
    model_config_path: str = "../ml/models/model_config.json"
    class_mapping_path: str = "../ml/models/class_mapping.json"
    preprocessing_config_path: str = "../ml/models/preprocessing_config.json"

    # Files
    upload_directory: str = "./uploads"
    max_file_size_mb: int = 25

    # CORS (NoDecode prevents pydantic-settings from failing on plain/comma-separated URLs)
    cors_origins: Annotated[List[str], NoDecode] = ["http://localhost:5173", "http://localhost:3000"]

    @field_validator("cors_origins", mode="before")
    @classmethod
    def parse_cors_origins(cls, v: Union[str, List[str]]) -> List[str]:
        if isinstance(v, str):
            stripped = v.strip()
            if not stripped:
                return ["http://localhost:5173", "http://localhost:3000"]
            if stripped.startswith("[") and stripped.endswith("]"):
                try:
                    parsed = json.loads(stripped)
                    if isinstance(parsed, list):
                        return [str(o).strip() for o in parsed if str(o).strip()]
                except Exception:
                    pass
            return [origin.strip() for origin in stripped.split(",") if origin.strip()]
        return v

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        extra = "ignore"


settings = Settings()

