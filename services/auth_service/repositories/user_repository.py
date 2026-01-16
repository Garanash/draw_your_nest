"""
Repository Pattern - абстракция для работы с БД.
Согласно принципам из статьи, отделяем доступ к данным от бизнес-логики.
"""
from abc import ABC, abstractmethod
from typing import Optional
from uuid import UUID
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from models.user import User
from schemas.user import UserCreate, UserUpdate


class AbstractUserRepository(ABC):
    """Абстрактный репозиторий для тестируемости."""
    
    @abstractmethod
    async def get_by_id(self, user_id: UUID) -> Optional[User]:
        """Получить пользователя по ID."""
        pass
    
    @abstractmethod
    async def get_by_email(self, email: str) -> Optional[User]:
        """Получить пользователя по email."""
        pass
    
    @abstractmethod
    async def create(self, user_data: UserCreate, hashed_password: str) -> User:
        """Создать пользователя."""
        pass
    
    @abstractmethod
    async def update(self, user_id: UUID, user_data: UserUpdate) -> Optional[User]:
        """Обновить пользователя."""
        pass
    
    @abstractmethod
    async def delete(self, user_id: UUID) -> bool:
        """Удалить пользователя."""
        pass


class UserRepository(AbstractUserRepository):
    """Реализация репозитория пользователей."""
    
    def __init__(self, session: AsyncSession):
        self.session = session
    
    async def get_by_id(self, user_id: UUID) -> Optional[User]:
        """Получить пользователя по ID."""
        result = await self.session.execute(
            select(User).where(User.id == user_id)
        )
        return result.scalar_one_or_none()
    
    async def get_by_email(self, email: str) -> Optional[User]:
        """Получить пользователя по email."""
        result = await self.session.execute(
            select(User).where(User.email == email)
        )
        return result.scalar_one_or_none()
    
    async def create(self, user_data: UserCreate, hashed_password: str) -> User:
        """Создать пользователя."""
        user = User(
            email=user_data.email,
            hashed_password=hashed_password,
            full_name=user_data.full_name
        )
        self.session.add(user)
        await self.session.commit()
        await self.session.refresh(user)
        return user
    
    async def update(self, user_id: UUID, user_data: UserUpdate) -> Optional[User]:
        """Обновить пользователя."""
        user = await self.get_by_id(user_id)
        if not user:
            return None
        
        update_data = user_data.dict(exclude_unset=True)
        for field, value in update_data.items():
            setattr(user, field, value)
        
        await self.session.commit()
        await self.session.refresh(user)
        return user
    
    async def delete(self, user_id: UUID) -> bool:
        """Удалить пользователя."""
        user = await self.get_by_id(user_id)
        if not user:
            return False
        
        await self.session.delete(user)
        await self.session.commit()
        return True
