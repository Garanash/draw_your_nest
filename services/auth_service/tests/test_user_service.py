"""
Тесты для UserService.
"""
import pytest
from uuid import uuid4
from unittest.mock import AsyncMock, MagicMock
from services.user_service import UserService
from repositories.user_repository import AbstractUserRepository
from schemas.user import UserCreate, User as UserSchema
from shared.exceptions import ConflictException, AuthenticationException
from models.user import User


@pytest.fixture
def mock_user_repo():
    """Мок репозитория пользователей."""
    repo = MagicMock(spec=AbstractUserRepository)
    return repo


@pytest.fixture
def user_service(mock_user_repo):
    """Создание UserService с мок репозиторием."""
    return UserService(mock_user_repo)


@pytest.mark.asyncio
async def test_register_new_user(user_service, mock_user_repo):
    """Тест регистрации нового пользователя."""
    user_data = UserCreate(
        email="test@example.com",
        password="password123",
        full_name="Test User"
    )
    
    # Мок: пользователь не существует
    mock_user_repo.get_by_email = AsyncMock(return_value=None)
    
    # Мок: создание пользователя
    new_user = User(
        id=uuid4(),
        email=user_data.email,
        hashed_password="hashed_password",
        full_name=user_data.full_name
    )
    mock_user_repo.create = AsyncMock(return_value=new_user)
    
    # Вызов
    user, access_token, refresh_token = await user_service.register(user_data)
    
    # Проверки
    assert user.email == user_data.email
    assert access_token is not None
    assert refresh_token is not None
    mock_user_repo.get_by_email.assert_called_once_with(user_data.email)
    mock_user_repo.create.assert_called_once()


@pytest.mark.asyncio
async def test_register_existing_user(user_service, mock_user_repo):
    """Тест регистрации существующего пользователя."""
    user_data = UserCreate(
        email="test@example.com",
        password="password123"
    )
    
    # Мок: пользователь уже существует
    existing_user = User(id=uuid4(), email=user_data.email)
    mock_user_repo.get_by_email = AsyncMock(return_value=existing_user)
    
    # Вызов должен вызвать исключение
    with pytest.raises(ConflictException):
        await user_service.register(user_data)


@pytest.mark.asyncio
async def test_login_success(user_service, mock_user_repo):
    """Тест успешного входа."""
    email = "test@example.com"
    password = "password123"
    
    # Мок: пользователь существует
    user = User(
        id=uuid4(),
        email=email,
        hashed_password=user_service._hash_password(password),
        is_active=True
    )
    mock_user_repo.get_by_email = AsyncMock(return_value=user)
    
    # Вызов
    result_user, access_token, refresh_token = await user_service.login(email, password)
    
    # Проверки
    assert result_user.email == email
    assert access_token is not None
    assert refresh_token is not None


@pytest.mark.asyncio
async def test_login_wrong_password(user_service, mock_user_repo):
    """Тест входа с неверным паролем."""
    email = "test@example.com"
    password = "wrong_password"
    
    user = User(
        id=uuid4(),
        email=email,
        hashed_password=user_service._hash_password("correct_password"),
        is_active=True
    )
    mock_user_repo.get_by_email = AsyncMock(return_value=user)
    
    # Вызов должен вызвать исключение
    with pytest.raises(AuthenticationException):
        await user_service.login(email, password)
