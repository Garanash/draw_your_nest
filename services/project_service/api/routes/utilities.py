"""
Роуты для планов инженерных коммуникаций.
"""
from fastapi import APIRouter
from typing import Dict, Any

router = APIRouter()


@router.post("/{project_id}")
async def save_utilities_plan(
    project_id: str,
    plan_data: Dict[str, Any]
):
    """Сохранение плана инженерных коммуникаций."""
    return {"message": "Utilities plan saved", "project_id": project_id}


@router.get("/{project_id}")
async def get_utilities_plan(project_id: str):
    """Получение плана инженерных коммуникаций."""
    return {"project_id": project_id, "plan": {}}
