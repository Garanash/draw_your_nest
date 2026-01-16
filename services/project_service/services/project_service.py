"""
Service Layer для проектов.
Вся бизнес-логика отделена от эндпоинтов и БД.
"""
from typing import Optional, List
from uuid import UUID
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import Depends

from repositories.project_repository import AbstractProjectRepository, ProjectRepository
from schemas.project import ProjectCreate, ProjectUpdate, Project as ProjectSchema
from shared.exceptions import NotFoundException, ForbiddenException, BusinessException
from core.database import get_db


class ProjectService:
    """Сервис для работы с проектами."""
    
    def __init__(self, project_repo: AbstractProjectRepository):
        self._repo = project_repo
    
    async def create_project(self, project_data: ProjectCreate, user_id: UUID) -> ProjectSchema:
        """
        Создание проекта.
        Вся бизнес-логика создания здесь.
        """
        # Проверка прав
        if project_data.user_id != user_id:
            raise ForbiddenException("Нельзя создавать проекты для других пользователей")
        
        # Создание проекта
        project = await self._repo.create(project_data)
        return ProjectSchema.model_validate(project)
    
    async def get_project(self, project_id: UUID, user_id: UUID) -> ProjectSchema:
        """Получение проекта с проверкой прав."""
        project = await self._repo.get_by_id(project_id)
        if not project:
            raise NotFoundException(f"Проект {project_id} не найден", resource="project")
        
        # Проверка прав доступа
        if project.user_id != user_id:
            raise ForbiddenException("Нет доступа к этому проекту")
        
        return ProjectSchema.model_validate(project)
    
    async def update_project(
        self,
        project_id: UUID,
        project_data: ProjectUpdate,
        user_id: UUID
    ) -> ProjectSchema:
        """Обновление проекта."""
        project = await self._repo.get_by_id(project_id)
        if not project:
            raise NotFoundException(f"Проект {project_id} не найден", resource="project")
        
        # Проверка прав
        if not project.can_edit(user_id):
            raise ForbiddenException("Нет прав на редактирование проекта")
        
        # Обновление
        updated_project = await self._repo.update(project_id, project_data)
        return ProjectSchema.from_orm(updated_project)
    
    async def delete_project(self, project_id: UUID, user_id: UUID) -> bool:
        """Удаление проекта."""
        project = await self._repo.get_by_id(project_id)
        if not project:
            raise NotFoundException(f"Проект {project_id} не найден", resource="project")
        
        # Проверка прав
        if project.user_id != user_id:
            raise ForbiddenException("Нет прав на удаление проекта")
        
        # Мягкое удаление
        from shared.models import ProjectStatus
        await self._repo.update(project_id, ProjectUpdate(status=ProjectStatus.DELETED))
        return True
    
    async def list_projects(
        self,
        user_id: UUID,
        skip: int = 0,
        limit: int = 20
    ) -> List[ProjectSchema]:
        """Список проектов пользователя."""
        projects = await self._repo.list_by_user(user_id, skip, limit)
        return [ProjectSchema.model_validate(p) for p in projects]


async def get_project_service(session: AsyncSession = Depends(get_db)) -> ProjectService:
    """Dependency для получения ProjectService."""
    repo = ProjectRepository(session)
    return ProjectService(repo)
