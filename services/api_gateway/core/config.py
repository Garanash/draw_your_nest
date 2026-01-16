"""
Конфигурация приложения.
"""
from pydantic_settings import BaseSettings
from typing import List


class Settings(BaseSettings):
    """Настройки приложения."""
    
    # Основные
    SECRET_KEY: str
    DEBUG: bool = False
    
    # База данных
    DATABASE_URL: str
    
    # Redis
    REDIS_URL: str = "redis://localhost:6379/0"
    
    # Сервисы
    AUTH_SERVICE_URL: str = "http://auth_service:8001"
    PROJECT_SERVICE_URL: str = "http://project_service:8002"
    AI_SERVICE_URL: str = "http://ai_service:8003"
    NOTIFICATION_SERVICE_URL: str = "http://notification_service:8004"
    ADMIN_SERVICE_URL: str = "http://admin_service:8005"
    
    # OAuth
    GOOGLE_CLIENT_ID: str = ""
    GOOGLE_CLIENT_SECRET: str = ""
    YANDEX_CLIENT_ID: str = ""
    YANDEX_CLIENT_SECRET: str = ""
    VK_CLIENT_ID: str = ""
    VK_CLIENT_SECRET: str = ""
    
    # CORS
    CORS_ORIGINS: List[str] = ["http://localhost:3000", "http://localhost:8000"]
    
    # Безопасность
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    RATE_LIMIT_PER_MINUTE: int = 60
    
    class Config:
        env_file = ".env"
        case_sensitive = True


settings = Settings()
