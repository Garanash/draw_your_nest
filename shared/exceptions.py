"""
Кастомные исключения согласно принципам из статьи Habr.
Все исключения имеют структурированный формат для фронтенда.
"""
from fastapi import HTTPException
from typing import Any, Optional, Dict


class BaseAPIException(HTTPException):
    """База для всех наших исключений."""
    
    def __init__(
        self,
        status_code: int,
        detail: Any = None,
        error_code: Optional[str] = None,
        extra: Optional[Dict] = None
    ):
        super().__init__(status_code=status_code, detail=detail)
        self.error_code = error_code or self.__class__.__name__.lower().replace("exception", "")
        self.extra = extra or {}


class NotFoundException(BaseAPIException):
    """Ресурс не найден."""
    
    def __init__(self, detail: str = "Ресурс не найден", resource: Optional[str] = None):
        extra = {"resource": resource} if resource else {}
        super().__init__(404, detail, "not_found", extra)


class ValidationException(BaseAPIException):
    """Ошибка валидации данных."""
    
    def __init__(self, detail: str, errors: Optional[list] = None, fields: Optional[Dict] = None):
        extra = {}
        if errors:
            extra["errors"] = errors
        if fields:
            extra["fields"] = fields
        super().__init__(422, detail, "validation_error", extra)


class AuthenticationException(BaseAPIException):
    """Ошибка аутентификации."""
    
    def __init__(self, detail: str = "Требуется аутентификация"):
        super().__init__(401, detail, "authentication_required")


class ForbiddenException(BaseAPIException):
    """Доступ запрещён."""
    
    def __init__(self, detail: str = "Доступ запрещён", reason: Optional[str] = None):
        extra = {"reason": reason} if reason else {}
        super().__init__(403, detail, "forbidden", extra)


class BusinessException(BaseAPIException):
    """Бизнес-логическая ошибка."""
    
    def __init__(self, detail: str, error_code: Optional[str] = None, extra: Optional[Dict] = None):
        super().__init__(400, detail, error_code or "business_error", extra)


class ConflictException(BaseAPIException):
    """Конфликт ресурсов."""
    
    def __init__(self, detail: str = "Конфликт ресурсов", resource: Optional[str] = None):
        extra = {"resource": resource} if resource else {}
        super().__init__(409, detail, "conflict", extra)


class RateLimitException(BaseAPIException):
    """Превышен лимит запросов."""
    
    def __init__(self, detail: str = "Превышен лимит запросов", retry_after: Optional[int] = None):
        extra = {"retry_after": retry_after} if retry_after else {}
        super().__init__(429, detail, "rate_limit_exceeded", extra)


class InternalServerException(BaseAPIException):
    """Внутренняя ошибка сервера."""
    
    def __init__(self, detail: str = "Внутренняя ошибка сервера"):
        super().__init__(500, detail, "internal_error")
