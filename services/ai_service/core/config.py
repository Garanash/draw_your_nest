"""
Конфигурация AI Service.
"""
from pydantic_settings import BaseSettings
from typing import List


class Settings(BaseSettings):
    """Настройки сервиса."""
    
    # OpenAI
    OPENAI_API_KEY: str = ""
    
    # Anthropic
    ANTHROPIC_API_KEY: str = ""
    
    # Redis
    REDIS_URL: str = "redis://localhost:6379/0"
    
    # CORS
    CORS_ORIGINS: List[str] = ["*"]
    
    # AI Settings
    DEFAULT_MODEL: str = "gpt-4-vision-preview"
    MAX_TOKENS: int = 4000
    
    class Config:
        env_file = ".env"
        case_sensitive = True


settings = Settings()
