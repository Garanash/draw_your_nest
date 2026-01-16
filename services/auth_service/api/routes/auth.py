"""
Роуты для аутентификации.
Эндпоинты тонкие - вся логика в сервисах.
"""
from fastapi import APIRouter, Depends, Body
from schemas.user import UserCreate, UserLogin, Token, User as UserSchema
from services.user_service import UserService, get_user_service

router = APIRouter()


@router.post("/register", response_model=dict)
async def register(
    user_data: UserCreate,
    user_service: UserService = Depends(get_user_service)
):
    """
    Регистрация нового пользователя.
    Эндпоинт только обрабатывает HTTP-контракт.
    """
    user, access_token, refresh_token = await user_service.register(user_data)
    return {
        "user": user.model_dump(),
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer"
    }


@router.post("/login", response_model=dict)
async def login(
    credentials: UserLogin,
    user_service: UserService = Depends(get_user_service)
):
    """Вход пользователя."""
    user, access_token, refresh_token = await user_service.login(
        credentials.email,
        credentials.password
    )
    return {
        "user": user.model_dump(),
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer"
    }


@router.post("/verify-token")
async def verify_token(
    token: str = Body(..., embed=True),
    user_service: UserService = Depends(get_user_service)
):
    """Верификация токена."""
    user_id = await user_service.verify_token(token)
    return {"user_id": str(user_id), "valid": True}


@router.post("/refresh")
async def refresh_token(
    refresh_token: str = Body(..., embed=True),
    user_service: UserService = Depends(get_user_service)
):
    """Обновление токена по refresh token."""
    access_token, new_refresh_token = await user_service.refresh_token(refresh_token)
    return {
        "access_token": access_token,
        "refresh_token": new_refresh_token,
        "token_type": "bearer"
    }


@router.get("/users/{user_id}", response_model=UserSchema)
async def get_user(
    user_id: str,
    user_service: UserService = Depends(get_user_service)
):
    """Получение пользователя."""
    from uuid import UUID
    return await user_service.get_user(UUID(user_id))
