"""
Роуты для административной панели.
"""
from fastapi import APIRouter

router = APIRouter()


@router.get("/stats")
async def get_stats():
    """Статистика системы."""
    return {
        "total_users": 0,
        "total_projects": 0,
        "active_users": 0
    }


@router.get("/users")
async def list_users(skip: int = 0, limit: int = 20):
    """Список пользователей."""
    return {"users": [], "total": 0}
