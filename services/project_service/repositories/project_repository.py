"""
Repository Pattern для проектов.
"""
from abc import ABC, abstractmethod
from typing import Optional, List
from uuid import UUID
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from models.project import Project
from schemas.project import ProjectCreate, ProjectUpdate


class AbstractProjectRepository(ABC):
    """Абстрактный репозиторий."""
    
    @abstractmethod
    async def get_by_id(self, project_id: UUID) -> Optional[Project]:
        pass
    
    @abstractmethod
    async def create(self, project_data: ProjectCreate) -> Project:
        pass
    
    @abstractmethod
    async def update(self, project_id: UUID, project_data: ProjectUpdate) -> Optional[Project]:
        pass
    
    @abstractmethod
    async def list_by_user(self, user_id: UUID, skip: int, limit: int) -> List[Project]:
        pass


class ProjectRepository(AbstractProjectRepository):
    """Реализация репозитория проектов."""
    
    def __init__(self, session: AsyncSession):
        self.session = session
    
    async def get_by_id(self, project_id: UUID) -> Optional[Project]:
        result = await self.session.execute(
            select(Project).where(Project.id == project_id)
        )
        return result.scalar_one_or_none()
    
    async def create(self, project_data: ProjectCreate) -> Project:
        project = Project(
            name=project_data.name,
            description=project_data.description,
            user_id=project_data.user_id
        )
        self.session.add(project)
        await self.session.commit()
        await self.session.refresh(project)
        return project
    
    async def update(self, project_id: UUID, project_data: ProjectUpdate) -> Optional[Project]:
        project = await self.get_by_id(project_id)
        if not project:
            return None
        
        update_data = project_data.dict(exclude_unset=True)
        for field, value in update_data.items():
            setattr(project, field, value)
        
        await self.session.commit()
        await self.session.refresh(project)
        return project
    
    async def list_by_user(self, user_id: UUID, skip: int, limit: int) -> List[Project]:
        result = await self.session.execute(
            select(Project)
            .where(Project.user_id == user_id)
            .offset(skip)
            .limit(limit)
        )
        return list(result.scalars().all())
