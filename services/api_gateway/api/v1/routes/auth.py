"""
Роуты для аутентификации.
"""
from fastapi import APIRouter, Depends, HTTPException, Body
from pydantic import BaseModel, EmailStr
from typing import Optional
import httpx
from core.config import settings

router = APIRouter()


class RegisterRequest(BaseModel):
    """Модель для регистрации."""
    email: EmailStr
    password: str
    full_name: Optional[str] = None


class LoginRequest(BaseModel):
    """Модель для входа."""
    email: EmailStr
    password: str


@router.post("/register")
async def register(request: RegisterRequest):
    """Регистрация нового пользователя."""
    async with httpx.AsyncClient() as client:
        try:
            response = await client.post(
                f"{settings.AUTH_SERVICE_URL}/auth/register",
                json=request.model_dump(),
                timeout=10.0
            )
            response.raise_for_status()
            return response.json()
        except httpx.HTTPStatusError as e:
            raise HTTPException(status_code=e.response.status_code, detail=e.response.text)
        except httpx.RequestError as e:
            raise HTTPException(status_code=503, detail=f"Сервис недоступен: {str(e)}")


@router.post("/login")
async def login(request: LoginRequest):
    """Вход пользователя."""
    async with httpx.AsyncClient() as client:
        try:
            response = await client.post(
                f"{settings.AUTH_SERVICE_URL}/auth/login",
                json={"email": request.email, "password": request.password},
                timeout=10.0
            )
            if response.status_code != 200:
                try:
                    error_data = response.json()
                    detail = error_data.get("detail") or error_data.get("error", {}).get("message", "Ошибка входа")
                except:
                    detail = response.text or "Ошибка входа"
                raise HTTPException(status_code=response.status_code, detail=detail)
            return response.json()
        except HTTPException:
            raise
        except httpx.RequestError as e:
            raise HTTPException(status_code=503, detail=f"Сервис недоступен: {str(e)}")


@router.get("/oauth/{provider}/authorize")
async def get_oauth_url(provider: str):
    """Получение URL для OAuth авторизации."""
    async with httpx.AsyncClient() as client:
        try:
            response = await client.get(
                f"{settings.AUTH_SERVICE_URL}/oauth/{provider}/authorize",
                timeout=10.0
            )
            response.raise_for_status()
            return response.json()
        except httpx.HTTPStatusError as e:
            raise HTTPException(status_code=e.response.status_code, detail=e.response.text)
        except httpx.RequestError as e:
            raise HTTPException(status_code=503, detail=f"Сервис недоступен: {str(e)}")




@router.post("/oauth/{provider}")
async def oauth_login(provider: str, code: str = Body(..., embed=True)):
    """OAuth вход через провайдера."""
    async with httpx.AsyncClient() as client:
        try:
            response = await client.post(
                f"{settings.AUTH_SERVICE_URL}/oauth/{provider}",
                json={"code": code},
                timeout=10.0
            )
            response.raise_for_status()
            return response.json()
        except httpx.HTTPStatusError as e:
            raise HTTPException(status_code=e.response.status_code, detail=e.response.text)
        except httpx.RequestError as e:
            raise HTTPException(status_code=503, detail=f"Сервис недоступен: {str(e)}")


@router.post("/refresh")
async def refresh_token(refresh_token: str = Body(..., embed=True)):
    """Обновление токена."""
    print(f"Получен запрос на обновление токена, AUTH_SERVICE_URL: {settings.AUTH_SERVICE_URL}")
    async with httpx.AsyncClient() as client:
        try:
            # В auth_service эндпоинт находится по пути /auth/refresh
            url = f"{settings.AUTH_SERVICE_URL}/auth/refresh"
            print(f"Отправка запроса на: {url}")
            response = await client.post(
                url,
                json={"refresh_token": refresh_token},
                timeout=10.0
            )
            print(f"Ответ от auth_service: статус {response.status_code}, данные: {response.text[:200]}")
            response.raise_for_status()
            return response.json()
        except httpx.HTTPStatusError as e:
            print(f"HTTP ошибка при обновлении токена: {e.response.status_code}, {e.response.text}")
            raise HTTPException(status_code=e.response.status_code, detail=e.response.text)
        except httpx.RequestError as e:
            print(f"Ошибка запроса при обновлении токена: {e}")
            raise HTTPException(status_code=503, detail=f"Сервис недоступен: {str(e)}")


@router.get("/users/{user_id}")
async def get_user(user_id: str):
    """Получение пользователя по ID."""
    async with httpx.AsyncClient() as client:
        try:
            response = await client.get(
                f"{settings.AUTH_SERVICE_URL}/auth/users/{user_id}",
                timeout=10.0
            )
            response.raise_for_status()
            return response.json()
        except httpx.HTTPStatusError as e:
            raise HTTPException(status_code=e.response.status_code, detail=e.response.text)
        except httpx.RequestError as e:
            raise HTTPException(status_code=503, detail=f"Сервис недоступен: {str(e)}")
