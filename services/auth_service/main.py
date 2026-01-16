"""
Auth Service - сервис аутентификации и авторизации.
Применяем все принципы из статьи Habr.
"""
from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import sys
import os

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '../../'))

from shared.exceptions import BaseAPIException
from api.routes import auth, oauth
from core.config import settings
from core.database import init_db
from core.exception_handler import setup_exception_handlers


async def create_test_user_on_startup():
    """Создание тестового пользователя при старте приложения."""
    import asyncio
    # Даем БД время на инициализацию
    await asyncio.sleep(2)
    
    try:
        from sqlalchemy import select
        from models.user import User
        from passlib.context import CryptContext
        from core.database import AsyncSessionLocal
        
        pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
        
        async with AsyncSessionLocal() as db:
            try:
                # Проверяем, существует ли тестовый пользователь
                result = await db.execute(
                    select(User).where(User.email == "test@obzhivi.ru")
                )
                existing_user = result.scalar_one_or_none()
                
                if not existing_user:
                    # Создаем тестового пользователя
                    hashed_password = pwd_context.hash("test123456")
                    test_user = User(
                        email="test@obzhivi.ru",
                        hashed_password=hashed_password,
                        full_name="Тестовый Пользователь",
                        is_active=True
                    )
                    db.add(test_user)
                    await db.commit()
                    print("✅ Тестовый пользователь создан: test@obzhivi.ru / test123456")
                else:
                    print("ℹ️ Тестовый пользователь уже существует: test@obzhivi.ru / test123456")
            except Exception as db_error:
                print(f"⚠️ Ошибка при работе с БД: {db_error}")
                await db.rollback()
    except Exception as e:
        import traceback
        print(f"⚠️ Не удалось создать тестового пользователя: {e}")
        print(traceback.format_exc())


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Управление жизненным циклом."""
    # Инициализация БД
    await init_db()
    # Создаем тестового пользователя при старте (если его нет)
    await create_test_user_on_startup()
    yield


app = FastAPI(
    title="Auth Service",
    description="Сервис аутентификации и авторизации",
    version="1.0.0",
    lifespan=lifespan
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Настройка обработчиков исключений
setup_exception_handlers(app)

# Роуты
app.include_router(auth.router, prefix="/auth", tags=["auth"])
app.include_router(oauth.router, prefix="/oauth", tags=["oauth"])


@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "auth_service"}


@app.get("/")
async def root():
    return {"service": "auth_service", "version": "1.0.0"}
