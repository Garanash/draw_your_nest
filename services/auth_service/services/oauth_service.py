"""
Service Layer для OAuth интеграций.
Полная реализация OAuth для Google, Yandex, VK.
"""
from typing import Optional, Dict, Any
from uuid import UUID
import httpx
from jose import jwt
from datetime import datetime, timedelta

from repositories.user_repository import AbstractUserRepository
from repositories.oauth_repository import AbstractOAuthRepository
from schemas.user import User as UserSchema, OAuthLogin
from shared.exceptions import AuthenticationException, BusinessException
from shared.models import OAuthProvider
from core.config import settings
from services.user_service import UserService


class OAuthService:
    """Сервис для работы с OAuth провайдерами."""
    
    def __init__(
        self,
        user_repo: AbstractUserRepository,
        oauth_repo: AbstractOAuthRepository,
        user_service: UserService
    ):
        self._user_repo = user_repo
        self._oauth_repo = oauth_repo
        self._user_service = user_service
    
    async def authenticate_google(self, code: str) -> tuple[UserSchema, str, str]:
        """Аутентификация через Google OAuth."""
        # Обмен кода на токен
        token_data = await self._exchange_google_code(code)
        access_token = token_data["access_token"]
        
        # Получение информации о пользователе
        user_info = await self._get_google_user_info(access_token)
        
        # Создание или обновление пользователя
        user, access_token_jwt, refresh_token = await self._create_or_update_oauth_user(
            provider=OAuthProvider.GOOGLE,
            provider_user_id=user_info["id"],
            email=user_info["email"],
            full_name=user_info.get("name"),
            access_token=access_token,
            refresh_token=token_data.get("refresh_token")
        )
        
        return user, access_token_jwt, refresh_token
    
    async def authenticate_yandex(self, code: str) -> tuple[UserSchema, str, str]:
        """Аутентификация через Yandex OAuth."""
        token_data = await self._exchange_yandex_code(code)
        access_token = token_data["access_token"]
        
        user_info = await self._get_yandex_user_info(access_token)
        
        user, access_token_jwt, refresh_token = await self._create_or_update_oauth_user(
            provider=OAuthProvider.YANDEX,
            provider_user_id=user_info["id"],
            email=user_info.get("default_email"),
            full_name=f"{user_info.get('first_name', '')} {user_info.get('last_name', '')}".strip(),
            access_token=access_token,
            refresh_token=None  # Yandex не возвращает refresh_token
        )
        
        return user, access_token_jwt, refresh_token
    
    async def authenticate_vk(self, code: str) -> tuple[UserSchema, str, str]:
        """Аутентификация через VK OAuth."""
        token_data = await self._exchange_vk_code(code)
        access_token = token_data["access_token"]
        user_id = token_data["user_id"]
        
        user_info = await self._get_vk_user_info(access_token, user_id)
        
        user, access_token_jwt, refresh_token = await self._create_or_update_oauth_user(
            provider=OAuthProvider.VK,
            provider_user_id=str(user_id),
            email=user_info.get("email"),
            full_name=f"{user_info.get('first_name', '')} {user_info.get('last_name', '')}".strip(),
            access_token=access_token,
            refresh_token=None
        )
        
        return user, access_token_jwt, refresh_token
    
    async def _exchange_google_code(self, code: str) -> Dict[str, Any]:
        """Обмен кода Google на токен."""
        async with httpx.AsyncClient() as client:
            response = await client.post(
                "https://oauth2.googleapis.com/token",
                data={
                    "code": code,
                    "client_id": settings.GOOGLE_CLIENT_ID,
                    "client_secret": settings.GOOGLE_CLIENT_SECRET,
                    "redirect_uri": settings.GOOGLE_REDIRECT_URI,
                    "grant_type": "authorization_code"
                }
            )
            if response.status_code != 200:
                raise AuthenticationException("Ошибка обмена кода Google на токен")
            return response.json()
    
    async def _get_google_user_info(self, access_token: str) -> Dict[str, Any]:
        """Получение информации о пользователе Google."""
        async with httpx.AsyncClient() as client:
            response = await client.get(
                "https://www.googleapis.com/oauth2/v2/userinfo",
                headers={"Authorization": f"Bearer {access_token}"}
            )
            if response.status_code != 200:
                raise AuthenticationException("Ошибка получения информации о пользователе Google")
            return response.json()
    
    async def _exchange_yandex_code(self, code: str) -> Dict[str, Any]:
        """Обмен кода Yandex на токен."""
        async with httpx.AsyncClient() as client:
            response = await client.post(
                "https://oauth.yandex.ru/token",
                data={
                    "grant_type": "authorization_code",
                    "code": code,
                    "client_id": settings.YANDEX_CLIENT_ID,
                    "client_secret": settings.YANDEX_CLIENT_SECRET
                }
            )
            if response.status_code != 200:
                raise AuthenticationException("Ошибка обмена кода Yandex на токен")
            return response.json()
    
    async def _get_yandex_user_info(self, access_token: str) -> Dict[str, Any]:
        """Получение информации о пользователе Yandex."""
        async with httpx.AsyncClient() as client:
            response = await client.get(
                "https://login.yandex.ru/info",
                headers={"Authorization": f"OAuth {access_token}"}
            )
            if response.status_code != 200:
                raise AuthenticationException("Ошибка получения информации о пользователе Yandex")
            return response.json()
    
    async def _exchange_vk_code(self, code: str) -> Dict[str, Any]:
        """Обмен кода VK на токен."""
        async with httpx.AsyncClient() as client:
            response = await client.get(
                "https://oauth.vk.com/access_token",
                params={
                    "client_id": settings.VK_CLIENT_ID,
                    "client_secret": settings.VK_CLIENT_SECRET,
                    "redirect_uri": settings.VK_REDIRECT_URI,
                    "code": code
                }
            )
            if response.status_code != 200:
                raise AuthenticationException("Ошибка обмена кода VK на токен")
            return response.json()
    
    async def _get_vk_user_info(self, access_token: str, user_id: int) -> Dict[str, Any]:
        """Получение информации о пользователе VK."""
        async with httpx.AsyncClient() as client:
            response = await client.get(
                "https://api.vk.com/method/users.get",
                params={
                    "access_token": access_token,
                    "user_ids": user_id,
                    "fields": "email",
                    "v": "5.131"
                }
            )
            if response.status_code != 200:
                raise AuthenticationException("Ошибка получения информации о пользователе VK")
            data = response.json()
            if "error" in data:
                raise AuthenticationException(f"Ошибка VK API: {data['error']}")
            return data["response"][0] if data.get("response") else {}
    
    async def _create_or_update_oauth_user(
        self,
        provider: OAuthProvider,
        provider_user_id: str,
        email: Optional[str],
        full_name: Optional[str],
        access_token: str,
        refresh_token: Optional[str]
    ) -> tuple[UserSchema, str, str]:
        """Создание или обновление пользователя через OAuth."""
        # Проверяем существующий OAuth аккаунт
        oauth_account = await self._oauth_repo.get_by_provider_user_id(provider, provider_user_id)
        
        if oauth_account:
            # Обновляем токены
            await self._oauth_repo.update_tokens(
                oauth_account.id,
                access_token,
                refresh_token
            )
            user = await self._user_repo.get_by_id(oauth_account.user_id)
        else:
            # Проверяем существующего пользователя по email
            user = None
            if email:
                user = await self._user_repo.get_by_email(email)
            
            if not user:
                # Создаём нового пользователя
                from schemas.user import UserCreate
                user = await self._user_repo.create(
                    UserCreate(
                        email=email or f"{provider.value}_{provider_user_id}@oauth.local",
                        full_name=full_name
                    ),
                    None  # Без пароля для OAuth пользователей
                )
            
            # Создаём OAuth аккаунт
            await self._oauth_repo.create(
                user_id=user.id,
                provider=provider,
                provider_user_id=provider_user_id,
                access_token=access_token,
                refresh_token=refresh_token
            )
        
        # Генерируем JWT токены
        access_token_jwt = self._user_service.create_access_token(user.id)
        refresh_token_jwt = self._user_service.create_refresh_token(user.id)
        
        return UserSchema.model_validate(user), access_token_jwt, refresh_token_jwt
