"""
Роуты для работы с ИИ.
"""
from fastapi import APIRouter, UploadFile, File, Depends
from typing import Optional
from services.ai_service import AIService, get_ai_service

router = APIRouter()


@router.post("/generate-layout")
async def generate_layout(
    prompt: str,
    style: Optional[str] = None,
    ai_service: AIService = Depends(get_ai_service)
):
    """Генерация планировки с помощью ИИ."""
    return await ai_service.generate_layout(prompt, style)


@router.post("/analyze-image")
async def analyze_image(
    file: UploadFile = File(...),
    ai_service: AIService = Depends(get_ai_service)
):
    """Анализ изображения помещения."""
    image_data = await file.read()
    return await ai_service.analyze_image(image_data)
