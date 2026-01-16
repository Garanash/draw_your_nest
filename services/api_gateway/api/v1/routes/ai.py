"""
Роуты для работы с ИИ.
"""
from fastapi import APIRouter, Depends, UploadFile, File
from typing import Optional
import httpx
from core.config import settings
from core.dependencies import get_current_user

router = APIRouter()


@router.post("/generate-layout")
async def generate_layout(
    prompt: str,
    style: Optional[str] = None,
    user_id: Optional[str] = Depends(get_current_user)
):
    """Генерация планировки с помощью ИИ."""
    async with httpx.AsyncClient() as client:
        response = await client.post(
            f"{settings.AI_SERVICE_URL}/generate-layout",
            json={"prompt": prompt, "style": style},
            headers={"Authorization": f"Bearer {user_id}"}
        )
        return response.json()


@router.post("/analyze-image")
async def analyze_image(
    file: UploadFile = File(...),
    user_id: Optional[str] = Depends(get_current_user)
):
    """Анализ изображения помещения и создание плана."""
    async with httpx.AsyncClient() as client:
        files = {"file": (file.filename, await file.read(), file.content_type)}
        response = await client.post(
            f"{settings.AI_SERVICE_URL}/analyze-image",
            files=files,
            headers={"Authorization": f"Bearer {user_id}"}
        )
        return response.json()
