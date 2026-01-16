"""
Service Layer - бизнес-логика отделена от эндпоинтов и БД.
Согласно принципам из статьи Habr.
"""
from typing import Optional
from uuid import UUID
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import Depends
from passlib.context import CryptContext
from jose import JWTError, jwt
from datetime import datetime, timedelta

from repositories.user_repository import AbstractUserRepository, UserRepository
from core.database import get_db
from schemas.user import UserCreate, UserUpdate, User as UserSchema
from shared.exceptions import (
    NotFoundException,
    ValidationException,
    AuthenticationException,
    BusinessException,
    ConflictException
)
from models.user import User
from core.config import settings

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


class UserService:
    """Сервис для работы с пользователями."""
    
    def __init__(self, user_repo: AbstractUserRepository):
        self._repo = user_repo
    
    def _hash_password(self, password: str) -> str:
        """Хеширование пароля."""
        return pwd_context.hash(password)
    
    def _verify_password(self, plain_password: str, hashed_password: str) -> bool:
        """Проверка пароля."""
        return pwd_context.verify(plain_password, hashed_password)
    
    def _create_access_token(self, user_id: UUID) -> str:
        """Создание JWT токена."""
        expire = datetime.utcnow() + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
        to_encode = {"sub": str(user_id), "exp": expire}
        return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
    
    def _create_refresh_token(self, user_id: UUID) -> str:
        """Создание refresh токена."""
        expire = datetime.utcnow() + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
        to_encode = {"sub": str(user_id), "exp": expire, "type": "refresh"}
        return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
    
    # Делаем методы публичными для использования в OAuthService
    def create_access_token(self, user_id: UUID) -> str:
        """Публичный метод для создания access token."""
        return self._create_access_token(user_id)
    
    def create_refresh_token(self, user_id: UUID) -> str:
        """Публичный метод для создания refresh token."""
        return self._create_refresh_token(user_id)
    
    async def register(self, user_data: UserCreate) -> tuple[UserSchema, str, str]:
        """
        Регистрация нового пользователя.
        Вся бизнес-логика регистрации здесь.
        """
        # Проверка существования пользователя
        existing_user = await self._repo.get_by_email(user_data.email)
        if existing_user:
            raise ConflictException(
                f"Пользователь с email {user_data.email} уже существует",
                resource="user"
            )
        
        # Хеширование пароля
        hashed_password = self._hash_password(user_data.password)
        
        # Создание пользователя
        user = await self._repo.create(user_data, hashed_password)
        
        # Генерация токенов
        access_token = self._create_access_token(user.id)
        refresh_token = self._create_refresh_token(user.id)
        
        # Отправка приветственного email (асинхронно, не блокируем ответ)
        try:
            import httpx
            from core.config import settings
            async with httpx.AsyncClient() as client:
                await client.post(
                    f"{settings.NOTIFICATION_SERVICE_URL}/notifications/send-email",
                    json={
                        "to": user.email,
                        "subject": "Добро пожаловать в drwnst.ru!",
                        "body": f"Здравствуйте, {user.full_name or user.email}!\n\nДобро пожаловать в drwnst.ru - планировщик квартир.\n\nНачните создавать свои проекты прямо сейчас!",
                        "html_body": f"""
                        <html>
                        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
                            <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
                                <h1 style="color: #5DADE2;">Добро пожаловать в drwnst.ru!</h1>
                                <p>Здравствуйте, {user.full_name or user.email}!</p>
                                <p>Добро пожаловать в drwnst.ru - планировщик квартир.</p>
                                <p>Начните создавать свои проекты прямо сейчас!</p>
                                <p style="margin-top: 30px; color: #7f8c8d; font-size: 0.9em;">
                                    С уважением,<br>
                                    Команда drwnst.ru
                                </p>
                            </div>
                        </body>
                        </html>
                        """
                    },
                    timeout=5.0
                )
        except Exception as e:
            # Логируем ошибку, но не прерываем регистрацию
            import logging
            logging.error(f"Ошибка отправки приветственного email: {e}")
        
        return UserSchema.model_validate(user), access_token, refresh_token
    
    async def login(self, email: str, password: str) -> tuple[UserSchema, str, str]:
        """
        Вход пользователя.
        Вся логика аутентификации здесь.
        """
        user = await self._repo.get_by_email(email)
        if not user:
            raise AuthenticationException("Неверный email или пароль")
        
        if not user.is_active:
            raise BusinessException("Аккаунт деактивирован", "account_inactive")
        
        if not user.hashed_password:
            raise AuthenticationException("Используйте OAuth для входа")
        
        if not self._verify_password(password, user.hashed_password):
            raise AuthenticationException("Неверный email или пароль")
        
        # Генерация токенов
        access_token = self._create_access_token(user.id)
        refresh_token = self._create_refresh_token(user.id)
        
        return UserSchema.model_validate(user), access_token, refresh_token
    
    async def get_user(self, user_id: UUID) -> UserSchema:
        """Получение пользователя."""
        user = await self._repo.get_by_id(user_id)
        if not user:
            raise NotFoundException(f"Пользователь {user_id} не найден", resource="user")
        return UserSchema.model_validate(user)
    
    async def update_user(self, user_id: UUID, user_data: UserUpdate) -> UserSchema:
        """Обновление пользователя."""
        user = await self._repo.update(user_id, user_data)
        if not user:
            raise NotFoundException(f"Пользователь {user_id} не найден", resource="user")
        return UserSchema.model_validate(user)
    
    async def verify_token(self, token: str) -> UUID:
        """Верификация токена."""
        try:
            payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
            user_id: str = payload.get("sub")
            if user_id is None:
                raise AuthenticationException("Недействительный токен")
            return UUID(user_id)
        except JWTError:
            raise AuthenticationException("Недействительный токен")
    
    async def refresh_token(self, refresh_token: str) -> tuple[str, str]:
        """Обновление токена по refresh token."""
        try:
            # Декодируем refresh token
            payload = jwt.decode(refresh_token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
            
            # Проверяем, что это refresh token
            if payload.get("type") != "refresh":
                raise AuthenticationException("Недействительный refresh token")
            
            user_id: str = payload.get("sub")
            if user_id is None:
                raise AuthenticationException("Недействительный refresh token")
            
            user_id_uuid = UUID(user_id)
            
            # Проверяем, что пользователь существует
            user = await self._repo.get_by_id(user_id_uuid)
            if not user:
                raise AuthenticationException("Пользователь не найден")
            
            if not user.is_active:
                raise BusinessException("Аккаунт деактивирован", "account_inactive")
            
            # Создаем новые токены
            new_access_token = self._create_access_token(user_id_uuid)
            new_refresh_token = self._create_refresh_token(user_id_uuid)
            
            return new_access_token, new_refresh_token
        except JWTError:
            raise AuthenticationException("Недействительный refresh token")


async def get_user_service(db: AsyncSession = Depends(get_db)) -> UserService:
    """Dependency для получения UserService."""
    repo = UserRepository(db)
    return UserService(repo)
