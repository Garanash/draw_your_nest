"""
Глобальный обработчик исключений согласно принципам из статьи.
"""
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from shared.exceptions import BaseAPIException


def setup_exception_handlers(app: FastAPI):
    """Настройка обработчиков исключений."""
    
    @app.exception_handler(BaseAPIException)
    async def api_exception_handler(request: Request, exc: BaseAPIException):
        """Обработчик кастомных исключений."""
        return JSONResponse(
            status_code=exc.status_code,
            content={
                "error": {
                    "code": exc.error_code,
                    "message": exc.detail,
                    **exc.extra
                }
            }
        )
