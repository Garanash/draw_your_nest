"""
Базовые Pydantic модели для всех сервисов.
Используем Pydantic как доменные модели согласно статье.
"""
from pydantic import BaseModel, Field, ConfigDict
from datetime import datetime
from typing import Optional, Dict, Any
from uuid import UUID
from enum import Enum


class BaseDomainModel(BaseModel):
    """Базовая доменная модель."""
    
    model_config = ConfigDict(
        from_attributes=True,
        use_enum_values=True,
        validate_assignment=True
    )


class TimestampMixin(BaseModel):
    """Миксин для временных меток."""
    
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: Optional[datetime] = None


class ProjectStatus(str, Enum):
    """Статус проекта."""
    DRAFT = "draft"
    ACTIVE = "active"
    ARCHIVED = "archived"
    DELETED = "deleted"


class UserRole(str, Enum):
    """Роли пользователей."""
    USER = "user"
    PREMIUM = "premium"
    ADMIN = "admin"


class OAuthProvider(str, Enum):
    """Провайдеры OAuth."""
    GOOGLE = "google"
    YANDEX = "yandex"
    VK = "vk"


class NotificationType(str, Enum):
    """Типы уведомлений."""
    EMAIL = "email"
    PUSH = "push"
    SMS = "sms"
    IN_APP = "in_app"
