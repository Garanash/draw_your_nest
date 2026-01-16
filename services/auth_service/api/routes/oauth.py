"""
Роуты для OAuth аутентификации (Google, Yandex, VK).
"""
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from schemas.user import OAuthLogin
from shared.models import OAuthProvider
from shared.exceptions import ValidationException
from services.oauth_service import OAuthService
from services.user_service import get_user_service, UserService
from repositories.user_repository import UserRepository
from repositories.oauth_repository import OAuthRepository
from core.database import get_db

router = APIRouter()


async def get_oauth_service(
    db: AsyncSession = Depends(get_db)
) -> OAuthService:
    """Dependency для получения OAuthService."""
    user_service = await get_user_service(db)
    user_repo = UserRepository(db)
    oauth_repo = OAuthRepository(db)
    return OAuthService(user_repo, oauth_repo, user_service)


@router.post("/{provider}")
async def oauth_callback(
    provider: str,
    oauth_data: OAuthLogin,
    oauth_service: OAuthService = Depends(get_oauth_service)
):
    """
    OAuth callback для всех провайдеров.
    Полная реализация OAuth flow.
    """
    try:
        provider_enum = OAuthProvider(provider.lower())
    except ValueError:
        raise ValidationException(f"Неподдерживаемый провайдер: {provider}")
    
    if provider_enum == OAuthProvider.GOOGLE:
        user, access_token, refresh_token = await oauth_service.authenticate_google(oauth_data.code)
    elif provider_enum == OAuthProvider.YANDEX:
        user, access_token, refresh_token = await oauth_service.authenticate_yandex(oauth_data.code)
    elif provider_enum == OAuthProvider.VK:
        user, access_token, refresh_token = await oauth_service.authenticate_vk(oauth_data.code)
    else:
        raise ValidationException(f"Неподдерживаемый провайдер: {provider}")
    
    return {
        "user": user.model_dump(),
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer"
    }


@router.get("/{provider}/authorize")
async def get_oauth_url(provider: str):
    """
    Получение URL для OAuth авторизации.
    """
    from core.config import settings
    
    try:
        provider_enum = OAuthProvider(provider.lower())
    except ValueError:
        raise ValidationException(f"Неподдерживаемый провайдер: {provider}")
    
    if provider_enum == OAuthProvider.GOOGLE:
        from urllib.parse import urlencode
        params = {
            "client_id": settings.GOOGLE_CLIENT_ID,
            "redirect_uri": settings.GOOGLE_REDIRECT_URI,
            "response_type": "code",
            "scope": "openid email profile",
            "access_type": "offline",
            "prompt": "consent"
        }
        url = f"https://accounts.google.com/o/oauth2/v2/auth?{urlencode(params)}"
    elif provider_enum == OAuthProvider.YANDEX:
        from urllib.parse import urlencode
        params = {
            "response_type": "code",
            "client_id": settings.YANDEX_CLIENT_ID,
            "redirect_uri": settings.YANDEX_REDIRECT_URI
        }
        url = f"https://oauth.yandex.ru/authorize?{urlencode(params)}"
    elif provider_enum == OAuthProvider.VK:
        from urllib.parse import urlencode
        params = {
            "client_id": settings.VK_CLIENT_ID,
            "redirect_uri": settings.VK_REDIRECT_URI,
            "response_type": "code",
            "scope": "email"
        }
        url = f"https://oauth.vk.com/authorize?{urlencode(params)}"
    else:
        raise ValidationException(f"Неподдерживаемый провайдер: {provider}")
    
    return {"authorize_url": url}
