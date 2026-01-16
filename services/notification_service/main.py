"""
Notification Service - система уведомлений с фоновыми задачами.
Используем Redis + RQ согласно принципам из статьи.
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import sys
import os

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '../../'))

from shared.exceptions import BaseAPIException
from api.routes import notifications
from core.config import settings
from core.exception_handler import setup_exception_handlers
from core.tasks import setup_task_queue

app = FastAPI(
    title="Notification Service",
    description="Сервис уведомлений",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

setup_exception_handlers(app)

# Настройка очереди задач
task_queue = setup_task_queue()

app.include_router(notifications.router, prefix="/notifications", tags=["notifications"])


@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "notification_service"}
