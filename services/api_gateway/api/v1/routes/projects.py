"""
Роуты для работы с проектами.
"""
from fastapi import APIRouter, Depends, UploadFile, File, Request, Body
from pydantic import BaseModel
from typing import List, Optional
import httpx
from core.config import settings
from core.dependencies import get_current_user


class CreateProjectRequest(BaseModel):
    """Модель для создания проекта."""
    name: str
    description: Optional[str] = None

router = APIRouter()


@router.get("/")
async def list_projects(
    request: Request,
    user_id: Optional[str] = Depends(get_current_user),
    skip: int = 0,
    limit: int = 20
):
    """Список проектов пользователя."""
    if not user_id:
        from shared.exceptions import AuthenticationException
        raise AuthenticationException("Требуется авторизация")
    
    # Получаем токен из заголовков для передачи в project_service
    auth_header = request.headers.get("Authorization", "")
    
    async with httpx.AsyncClient() as client:
        headers = {"Authorization": auth_header} if auth_header else {}
        
        # Добавляем trailing slash, чтобы избежать редиректа 307
        response = await client.get(
            f"{settings.PROJECT_SERVICE_URL}/projects/",
            params={"skip": skip, "limit": limit},
            headers=headers,
            follow_redirects=True
        )
        response.raise_for_status()
        return response.json()


@router.post("/")
async def create_project(
    project_data: CreateProjectRequest,
    request: Request,
    user_id: Optional[str] = Depends(get_current_user)
):
    """Создание нового проекта."""
    if not user_id:
        from shared.exceptions import AuthenticationException
        raise AuthenticationException("Требуется авторизация")
    
    # Получаем токен из заголовков для передачи в project_service
    auth_header = request.headers.get("Authorization", "")
    
    async with httpx.AsyncClient() as client:
        headers = {"Authorization": auth_header} if auth_header else {}
        
        # Добавляем trailing slash, чтобы избежать редиректа 307
        response = await client.post(
            f"{settings.PROJECT_SERVICE_URL}/projects/",
            json={
                "name": project_data.name,
                "description": project_data.description,
                "user_id": user_id
            },
            headers=headers,
            follow_redirects=True  # Следовать редиректам автоматически
        )
        response.raise_for_status()
        return response.json()


@router.get("/{project_id}")
async def get_project(
    project_id: str,
    user_id: Optional[str] = Depends(get_current_user)
):
    """Получение проекта."""
    async with httpx.AsyncClient() as client:
        response = await client.get(
            f"{settings.PROJECT_SERVICE_URL}/projects/{project_id}",
            headers={"Authorization": f"Bearer {user_id}"}
        )
        return response.json()


@router.put("/{project_id}")
async def update_project(
    project_id: str,
    name: Optional[str] = None,
    description: Optional[str] = None,
    user_id: Optional[str] = Depends(get_current_user)
):
    """Обновление проекта."""
    async with httpx.AsyncClient() as client:
        response = await client.put(
            f"{settings.PROJECT_SERVICE_URL}/projects/{project_id}",
            json={"name": name, "description": description},
            headers={"Authorization": f"Bearer {user_id}"}
        )
        return response.json()


@router.delete("/{project_id}")
async def delete_project(
    project_id: str,
    user_id: Optional[str] = Depends(get_current_user)
):
    """Удаление проекта."""
    async with httpx.AsyncClient() as client:
        response = await client.delete(
            f"{settings.PROJECT_SERVICE_URL}/projects/{project_id}",
            headers={"Authorization": f"Bearer {user_id}"}
        )
        return response.json()


@router.post("/{project_id}/upload-image")
async def upload_floor_plan_image(
    project_id: str,
    file: UploadFile = File(...),
    user_id: Optional[str] = Depends(get_current_user)
):
    """Загрузка изображения плана помещения."""
    async with httpx.AsyncClient() as client:
        files = {"file": (file.filename, await file.read(), file.content_type)}
        response = await client.post(
            f"{settings.PROJECT_SERVICE_URL}/projects/{project_id}/upload-image",
            files=files,
            headers={"Authorization": f"Bearer {user_id}"}
        )
        return response.json()
