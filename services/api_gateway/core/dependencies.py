"""
Dependency Injection согласно принципам из статьи.
Используем Depends() для всего, что может меняться или требует изоляции.
"""
from fastapi import Depends, Header
from typing import Optional
import httpx
from core.config import settings
from shared.exceptions import AuthenticationException, ForbiddenException


async def get_current_user(
    authorization: Optional[str] = Header(None)
) -> Optional[str]:
    """
    Получение текущего пользователя из токена.
    В реальном приложении здесь будет валидация JWT токена.
    """
    if not authorization or not authorization.startswith("Bearer "):
        raise AuthenticationException("Требуется токен авторизации")
    
    token = authorization.replace("Bearer ", "")
    
    # Валидация токена через auth service
    async with httpx.AsyncClient() as client:
        try:
            # verify-token принимает token как параметр в теле запроса
            # В auth_service эндпоинт находится по пути /auth/verify-token
            response = await client.post(
                f"{settings.AUTH_SERVICE_URL}/auth/verify-token",
                json={"token": token},
                timeout=5.0
            )
            if response.status_code == 200:
                data = response.json()
                user_id = data.get("user_id")
                if not user_id:
                    raise AuthenticationException("Недействительный токен: user_id не найден")
                return user_id
            else:
                error_detail = response.text
                print(f"Ошибка проверки токена: статус {response.status_code}, детали: {error_detail}")
                raise AuthenticationException(f"Недействительный токен: {error_detail}")
        except httpx.TimeoutException:
            print("Таймаут при проверке токена")
            raise AuthenticationException("Таймаут проверки токена")
        except httpx.RequestError as e:
            print(f"Ошибка проверки токена: {e}")
            raise AuthenticationException(f"Ошибка проверки токена: {str(e)}")
        except Exception as e:
            print(f"Неожиданная ошибка при проверке токена: {e}")
            raise AuthenticationException(f"Ошибка проверки токена: {str(e)}")


async def require_admin(
    user: Optional[str] = Depends(get_current_user)
) -> str:
    """
    Проверка прав администратора.
    Пример использования DI для проверки прав.
    """
    if not user:
        raise AuthenticationException()
    
    # Проверка прав через auth service
    async with httpx.AsyncClient() as client:
        response = await client.get(
            f"{settings.AUTH_SERVICE_URL}/users/{user}/role",
            headers={"Authorization": f"Bearer {user}"}
        )
        if response.status_code == 200:
            data = response.json()
            if data.get("role") != "admin":
                raise ForbiddenException("Требуются права администратора")
            return user
        else:
            raise ForbiddenException("Ошибка проверки прав")


def validate_time_range(
    start: Optional[str] = None,
    end: Optional[str] = None
) -> tuple:
    """
    Валидация временного диапазона.
    Пример использования DI для валидации входных данных.
    """
    # Здесь можно добавить валидацию
    return start, end
