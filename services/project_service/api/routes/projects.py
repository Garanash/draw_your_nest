"""
Роуты для проектов.
Эндпоинты тонкие - вся логика в сервисах.
"""
from fastapi import APIRouter, Depends, UploadFile, File, Header
from typing import List, Optional
from uuid import UUID
from schemas.project import ProjectCreate, ProjectUpdate, Project as ProjectSchema
from services.project_service import ProjectService, get_project_service
from shared.exceptions import AuthenticationException
from core.database import get_db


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

router = APIRouter()


@router.get("/", response_model=List[ProjectSchema])
async def list_projects(
    skip: int = 0,
    limit: int = 20,
    authorization: Optional[str] = Header(None),
    project_service: ProjectService = Depends(get_project_service)
):
    """Список проектов пользователя."""
    # Извлекаем user_id из токена
    user_id = get_user_id_from_token(authorization)
    if not user_id:
        raise AuthenticationException("Требуется авторизация")
    
    return await project_service.list_projects(user_id, skip, limit)


@router.post("/", response_model=ProjectSchema)
async def create_project(
    project_data: ProjectCreate,
    authorization: Optional[str] = Header(None),
    project_service: ProjectService = Depends(get_project_service)
):
    """Создание проекта."""
    # Извлекаем user_id из токена
    user_id = get_user_id_from_token(authorization)
    if not user_id:
        raise AuthenticationException("Требуется авторизация")
    
    # Убеждаемся, что user_id в project_data совпадает с user_id из токена
    if project_data.user_id != user_id:
        from shared.exceptions import ForbiddenException
        raise ForbiddenException("Нельзя создавать проекты для других пользователей")
    
    return await project_service.create_project(project_data, user_id)


@router.get("/{project_id}", response_model=ProjectSchema)
async def get_project(
    project_id: str,
    user_id: str = None,
    project_service: ProjectService = Depends(get_project_service)
):
    """Получение проекта."""
    if not user_id:
        raise AuthenticationException()
    
    return await project_service.get_project(UUID(project_id), UUID(user_id))


@router.put("/{project_id}", response_model=ProjectSchema)
async def update_project(
    project_id: str,
    project_data: ProjectUpdate,
    user_id: str = None,
    project_service: ProjectService = Depends(get_project_service)
):
    """Обновление проекта."""
    if not user_id:
        raise AuthenticationException()
    
    return await project_service.update_project(UUID(project_id), project_data, UUID(user_id))


@router.delete("/{project_id}")
async def delete_project(
    project_id: str,
    user_id: str = None,
    project_service: ProjectService = Depends(get_project_service)
):
    """Удаление проекта."""
    if not user_id:
        raise AuthenticationException()
    
    await project_service.delete_project(UUID(project_id), UUID(user_id))
    return {"status": "deleted"}


@router.post("/{project_id}/upload-image")
async def upload_floor_plan_image(
    project_id: str,
    file: UploadFile = File(...),
    user_id: str = None,
    project_service: ProjectService = Depends(get_project_service)
):
    """Загрузка изображения плана помещения."""
    # Здесь будет обработка изображения и создание плана
    return {"message": "Image uploaded", "project_id": project_id}
