"""
Роуты для планов помещений.
"""
from fastapi import APIRouter, Depends, Header
from typing import Dict, Any, Optional
from uuid import UUID
from sqlalchemy.ext.asyncio import AsyncSession
from core.database import get_db
from repositories.project_repository import ProjectRepository
from shared.exceptions import NotFoundException, ForbiddenException

router = APIRouter()


def get_user_id_from_token(authorization: Optional[str] = Header(None)) -> Optional[UUID]:
    """Извлечение user_id из токена."""
    if not authorization or not authorization.startswith("Bearer "):
        return None
    
    try:
        import base64
        import json
        token = authorization.replace("Bearer ", "")
        # Простое декодирование JWT без проверки подписи (для демо)
        # В продакшене нужно проверять подпись
        parts = token.split('.')
        if len(parts) >= 2:
            # Декодируем payload (вторая часть)
            payload_b64 = parts[1]
            # Добавляем padding если нужно
            padding = 4 - len(payload_b64) % 4
            if padding != 4:
                payload_b64 += '=' * padding
            payload_bytes = base64.urlsafe_b64decode(payload_b64)
            payload = json.loads(payload_bytes)
            user_id_str = payload.get("sub")
            if user_id_str:
                return UUID(user_id_str)
    except Exception:
        pass
    
    return None


@router.post("/{project_id}")
async def save_floor_plan(
    project_id: str,
    plan_data: Dict[str, Any],
    db: AsyncSession = Depends(get_db),
    authorization: Optional[str] = Header(None)
):
    """Сохранение плана помещения."""
    project_repo = ProjectRepository(db)
    
    # Получаем user_id из токена
    user_id = get_user_id_from_token(authorization)
    
    # Получаем проект
    project = await project_repo.get_by_id(UUID(project_id))
    if not project:
        raise NotFoundException(f"Проект {project_id} не найден", resource="project")
    
    # Проверка прав доступа
    if user_id and project.user_id != user_id:
        raise ForbiddenException("Нет доступа к этому проекту")
    
    # Обновляем floor_plan_data и updated_at
    from datetime import datetime
    try:
        # Валидация данных
        if not isinstance(plan_data, dict):
            raise ValueError("plan_data должен быть словарем")
        
        # Убеждаемся, что есть необходимые поля
        if "walls" not in plan_data:
            plan_data["walls"] = []
        if "rooms" not in plan_data:
            plan_data["rooms"] = []
        if "objects" not in plan_data:
            plan_data["objects"] = []
        
        project.floor_plan_data = plan_data
        project.updated_at = datetime.utcnow()
        await db.commit()
        await db.refresh(project)
        
        return {"message": "Floor plan saved", "project_id": project_id}
    except Exception as e:
        await db.rollback()
        import traceback
        print(f"Ошибка при сохранении плана: {str(e)}")
        print(traceback.format_exc())
        raise Exception(f"Ошибка при сохранении плана: {str(e)}")


@router.get("/{project_id}")
async def get_floor_plan(
    project_id: str,
    db: AsyncSession = Depends(get_db),
    authorization: Optional[str] = Header(None)
):
    """Получение плана помещения."""
    project_repo = ProjectRepository(db)
    
    # Получаем user_id из токена
    user_id = get_user_id_from_token(authorization)
    
    # Получаем проект
    project = await project_repo.get_by_id(UUID(project_id))
    if not project:
        raise NotFoundException(f"Проект {project_id} не найден", resource="project")
    
    # Проверка прав доступа
    if user_id and project.user_id != user_id:
        raise ForbiddenException("Нет доступа к этому проекту")
    
    # Возвращаем floor_plan_data или пустой объект
    plan = project.floor_plan_data if project.floor_plan_data else {
        "walls": [],
        "rooms": [],
        "objects": []
    }
    
    return {"project_id": project_id, "plan": plan}
