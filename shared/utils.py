"""
Общие утилиты для всех сервисов.
"""
from typing import Optional
from datetime import datetime
import hashlib
import secrets


def generate_api_key() -> str:
    """Генерация API ключа."""
    return secrets.token_urlsafe(32)


def hash_password(password: str) -> str:
    """Хеширование пароля."""
    return hashlib.sha256(password.encode()).hexdigest()


def verify_password(password: str, hashed: str) -> bool:
    """Проверка пароля."""
    return hash_password(password) == hashed


def get_current_timestamp() -> datetime:
    """Получение текущей временной метки."""
    return datetime.utcnow()
