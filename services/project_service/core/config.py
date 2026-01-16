"""
Конфигурация Project Service.
"""
from pydantic_settings import BaseSettings
from typing import List


class Settings(BaseSettings):
    """Настройки сервиса."""
    
    # Основные
    SECRET_KEY: str = "default-secret-key"
    DEBUG: bool = False
    
    # База данных
    DATABASE_URL: str
    
    # Redis
    REDIS_URL: str = "redis://localhost:6379/0"
    
    # Хранилище
    STORAGE_PATH: str = "/app/storage"
    MAX_FILE_SIZE: int = 10 * 1024 * 1024  # 10MB
    
    # CORS
    CORS_ORIGINS: List[str] = ["*"]
    
    class Config:
        env_file = ".env"
        case_sensitive = True


settings = Settings()
