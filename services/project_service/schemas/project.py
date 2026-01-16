"""
Pydantic схемы для проектов (Domain Models).
"""
from pydantic import BaseModel, Field, field_validator
from datetime import datetime
from uuid import UUID
from typing import Optional, Dict, Any, List
from shared.models import ProjectStatus, TimestampMixin


class ProjectBase(BaseModel):
    """Базовая модель проекта."""
    name: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = None


class ProjectCreate(ProjectBase):
    """Создание проекта."""
    user_id: UUID


class ProjectUpdate(BaseModel):
    """Обновление проекта."""
    name: Optional[str] = Field(None, min_length=1, max_length=200)
    description: Optional[str] = None
    status: Optional[ProjectStatus] = None


class Project(ProjectBase):
    """Доменная модель проекта."""
    id: UUID
    user_id: UUID
    status: ProjectStatus
    created_at: datetime
    updated_at: Optional[datetime] = None
    floor_plan_data: Optional[Dict[str, Any]] = None
    electrical_scheme: Optional[Dict[str, Any]] = None
    utilities_plan: Optional[Dict[str, Any]] = None
    
    # Бизнес-методы
    def can_edit(self, user_id: UUID) -> bool:
        """Проверка права на редактирование."""
        return self.user_id == user_id and self.status != ProjectStatus.DELETED
    
    def is_active(self) -> bool:
        """Проверка активности проекта."""
        return self.status == ProjectStatus.ACTIVE
    
    model_config = {
        "from_attributes": True,
        "use_enum_values": True
    }


class FloorPlanBase(BaseModel):
    """Базовая модель плана помещения."""
    project_id: UUID
    walls: List[Dict[str, Any]] = Field(default_factory=list)
    rooms: List[Dict[str, Any]] = Field(default_factory=list)
    objects: List[Dict[str, Any]] = Field(default_factory=list)


class FloorPlan(FloorPlanBase):
    """Доменная модель плана помещения."""
    id: UUID
    created_at: datetime
    updated_at: Optional[datetime] = None
    
    @field_validator('walls')
    @classmethod
    def validate_walls(cls, v):
        """Валидация стен."""
        # Здесь можно добавить бизнес-правила для стен
        return v
    
    class Config:
        from_attributes = True


class ElectricalScheme(BaseModel):
    """Схема электрики."""
    id: UUID
    project_id: UUID
    created_at: datetime
    updated_at: Optional[datetime] = None
    outlets: List[Dict[str, Any]] = Field(default_factory=list)
    switches: List[Dict[str, Any]] = Field(default_factory=list)
    lights: List[Dict[str, Any]] = Field(default_factory=list)
    circuits: List[Dict[str, Any]] = Field(default_factory=list)
    
    class Config:
        from_attributes = True


class UtilitiesPlan(BaseModel):
    """План инженерных коммуникаций."""
    id: UUID
    project_id: UUID
    created_at: datetime
    updated_at: Optional[datetime] = None
    water_pipes: List[Dict[str, Any]] = Field(default_factory=list)
    heating: List[Dict[str, Any]] = Field(default_factory=list)
    ventilation: List[Dict[str, Any]] = Field(default_factory=list)
    sewage: List[Dict[str, Any]] = Field(default_factory=list)
    
    class Config:
        from_attributes = True
