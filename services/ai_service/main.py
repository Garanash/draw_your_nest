"""
AI Service - генерация планировок с помощью ИИ.
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import sys
import os

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '../../'))

from shared.exceptions import BaseAPIException
from api.routes import ai
from core.config import settings
from core.exception_handler import setup_exception_handlers

app = FastAPI(
    title="AI Service",
    description="Сервис генерации планировок с помощью ИИ",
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

app.include_router(ai.router, prefix="/ai", tags=["ai"])


@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "ai_service"}
