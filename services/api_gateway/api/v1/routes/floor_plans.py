"""
Роуты для работы с планами помещений.
"""
from fastapi import APIRouter, Depends, Request
from typing import Optional, Dict, Any
import httpx
from core.config import settings
from core.dependencies import get_current_user

router = APIRouter()


@router.post("/{project_id}")
async def save_floor_plan(
    project_id: str,
    plan_data: Dict[str, Any],
    request: Request,
    user_id: Optional[str] = Depends(get_current_user)
):
    """Сохранение плана помещения."""
    if not user_id:
        from shared.exceptions import AuthenticationException
        raise AuthenticationException("Требуется авторизация")
    
    # Получаем токен из заголовков для передачи в project_service
    auth_header = request.headers.get("Authorization", "")
    
    async with httpx.AsyncClient() as client:
        response = await client.post(
            f"{settings.PROJECT_SERVICE_URL}/floor-plans/{project_id}",
            json=plan_data,
            headers={"Authorization": auth_header} if auth_header else {}
        )
        response.raise_for_status()
        return response.json()


@router.get("/{project_id}")
async def get_floor_plan(
    project_id: str,
    request: Request,
    user_id: Optional[str] = Depends(get_current_user)
):
    """Получение плана помещения."""
    if not user_id:
        from shared.exceptions import AuthenticationException
        raise AuthenticationException("Требуется авторизация")
    
    # Получаем токен из заголовков для передачи в project_service
    auth_header = request.headers.get("Authorization", "")
    
    async with httpx.AsyncClient() as client:
        response = await client.get(
            f"{settings.PROJECT_SERVICE_URL}/floor-plans/{project_id}",
            headers={"Authorization": auth_header} if auth_header else {}
        )
        response.raise_for_status()
        return response.json()
