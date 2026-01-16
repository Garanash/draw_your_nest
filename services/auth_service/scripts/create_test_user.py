"""
Скрипт для создания тестового пользователя.
Запуск: python scripts/create_test_user.py
"""
import asyncio
import sys
import os
from pathlib import Path

# Добавляем путь к корню проекта
project_root = Path(__file__).parent.parent.parent
sys.path.insert(0, str(project_root))

from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker
from passlib.context import CryptContext
from models.user import User
from core.config import settings

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


async def create_test_user():
    """Создание тестового пользователя."""
    # Подключение к БД
    engine = create_async_engine(
        settings.DATABASE_URL,
        echo=False
    )
    
    async_session = async_sessionmaker(
        engine,
        class_=AsyncSession,
        expire_on_commit=False
    )
    
    async with async_session() as session:
        # Проверяем, существует ли уже тестовый пользователь
        from sqlalchemy import select
        result = await session.execute(
            select(User).where(User.email == "test@obzhivi.ru")
        )
        existing_user = result.scalar_one_or_none()
        
        if existing_user:
            print("✅ Тестовый пользователь уже существует!")
            print(f"   Email: test@obzhivi.ru")
            print(f"   Password: test123456")
            return
        
        # Хешируем пароль
        hashed_password = pwd_context.hash("test123456")
        
        # Создаем пользователя
        test_user = User(
            email="test@obzhivi.ru",
            hashed_password=hashed_password,
            full_name="Тестовый Пользователь",
            is_active=True
        )
        
        session.add(test_user)
        await session.commit()
        
        print("✅ Тестовый пользователь создан!")
        print(f"   Email: test@obzhivi.ru")
        print(f"   Password: test123456")
    
    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(create_test_user())
