"""
Project Service - управление проектами планировок.
Применяем все принципы из статьи Habr.
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import sys
import os

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '../../'))

from shared.exceptions import BaseAPIException
from api.routes import projects, floor_plans, electrical, utilities
from core.config import settings
from core.database import init_db
from core.exception_handler import setup_exception_handlers


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Управление жизненным циклом."""
    await init_db()
    yield


app = FastAPI(
    title="Project Service",
    description="Сервис управления проектами планировок",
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

# Настройка обработчиков исключений
setup_exception_handlers(app)

# Роуты
app.include_router(projects.router, prefix="/projects", tags=["projects"])
app.include_router(floor_plans.router, prefix="/floor-plans", tags=["floor-plans"])
app.include_router(electrical.router, prefix="/electrical", tags=["electrical"])
app.include_router(utilities.router, prefix="/utilities", tags=["utilities"])


@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "project_service"}


@app.get("/")
async def root():
    return {"service": "project_service", "version": "1.0.0"}
