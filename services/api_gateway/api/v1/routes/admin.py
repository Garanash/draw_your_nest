"""
Роуты для административной панели.
"""
from fastapi import APIRouter, Depends
from typing import Optional
import httpx
from core.config import settings
from core.dependencies import get_current_user, require_admin

router = APIRouter()


@router.get("/stats")
async def get_stats(
    user: Optional[str] = Depends(require_admin)
):
    """Статистика системы."""
    async with httpx.AsyncClient() as client:
        response = await client.get(
            f"{settings.ADMIN_SERVICE_URL}/stats",
            headers={"Authorization": f"Bearer {user}"}
        )
        return response.json()


@router.get("/users")
async def list_users(
    skip: int = 0,
    limit: int = 20,
    user: Optional[str] = Depends(require_admin)
):
    """Список пользователей."""
    async with httpx.AsyncClient() as client:
        response = await client.get(
            f"{settings.ADMIN_SERVICE_URL}/users",
            params={"skip": skip, "limit": limit},
            headers={"Authorization": f"Bearer {user}"}
        )
        return response.json()
