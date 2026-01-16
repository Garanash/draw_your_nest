"""
API Gateway - единая точка входа для всех сервисов.
Версионирование API: /api/v1, /api/v2, etc.
"""
from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from contextlib import asynccontextmanager
import sys
import os

# Добавляем путь к shared модулям
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '../../'))

from shared.exceptions import BaseAPIException
from api.v1 import router as v1_router
from core.config import settings
from core.middleware import setup_middleware


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Управление жизненным циклом приложения."""
    # Startup
    yield
    # Shutdown


app = FastAPI(
    title="Planner AI API Gateway",
    description="API Gateway для микросервисной архитектуры планировщика квартир",
    version="1.0.0",
    lifespan=lifespan
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Дополнительные middleware
setup_middleware(app)

# Глобальный обработчик исключений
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


@app.exception_handler(Exception)
async def general_exception_handler(request: Request, exc: Exception):
    """Обработчик общих исключений."""
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "error": {
                "code": "internal_error",
                "message": "Внутренняя ошибка сервера"
            }
        }
    )


# Подключение роутеров с версионированием
app.include_router(v1_router, prefix="/api/v1", tags=["v1"])


@app.get("/health")
async def health_check():
    """Проверка здоровья сервиса."""
    return {"status": "healthy", "service": "api_gateway"}


@app.get("/")
async def root():
    """Корневой эндпоинт."""
    return {
        "message": "Planner AI API Gateway",
        "version": "1.0.0",
        "docs": "/docs"
    }
