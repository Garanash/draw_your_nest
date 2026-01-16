"""
Pydantic схемы для пользователей (Domain Models согласно статье).
"""
from pydantic import BaseModel, EmailStr, Field, field_validator
from datetime import datetime
from uuid import UUID
from typing import Optional
from shared.models import UserRole, OAuthProvider


class UserBase(BaseModel):
    """Базовая модель пользователя."""
    email: EmailStr
    full_name: Optional[str] = None


class UserCreate(UserBase):
    """Создание пользователя."""
    password: str = Field(..., min_length=8)
    
    @field_validator('password')
    @classmethod
    def validate_password(cls, v):
        if len(v) < 8:
            raise ValueError('Пароль должен быть не менее 8 символов')
        return v


class UserUpdate(BaseModel):
    """Обновление пользователя."""
    full_name: Optional[str] = None
    is_active: Optional[bool] = None


class User(UserBase):
    """Доменная модель пользователя."""
    id: UUID
    is_active: bool
    is_verified: bool
    role: UserRole
    created_at: datetime
    updated_at: Optional[datetime] = None
    
    # Бизнес-методы
    def is_admin(self) -> bool:
        """Проверка, является ли пользователь администратором."""
        return self.role == UserRole.ADMIN
    
    def can_access_premium_features(self) -> bool:
        """Проверка доступа к премиум функциям."""
        return self.role in [UserRole.PREMIUM, UserRole.ADMIN]
    
    model_config = {
        "from_attributes": True,
        "use_enum_values": True
    }


class UserLogin(BaseModel):
    """Модель для входа."""
    email: EmailStr
    password: str


class Token(BaseModel):
    """Модель токена."""
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class OAuthLogin(BaseModel):
    """Модель для OAuth входа."""
    provider: OAuthProvider
    code: str
