"""
Repository для OAuth аккаунтов.
"""
from abc import ABC, abstractmethod
from typing import Optional
from uuid import UUID
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from models.user import OAuthAccount
from shared.models import OAuthProvider
from datetime import datetime


class AbstractOAuthRepository(ABC):
    """Абстрактный репозиторий для OAuth."""
    
    @abstractmethod
    async def get_by_provider_user_id(
        self,
        provider: OAuthProvider,
        provider_user_id: str
    ) -> Optional[OAuthAccount]:
        pass
    
    @abstractmethod
    async def create(
        self,
        user_id: UUID,
        provider: OAuthProvider,
        provider_user_id: str,
        access_token: Optional[str],
        refresh_token: Optional[str]
    ) -> OAuthAccount:
        pass
    
    @abstractmethod
    async def update_tokens(
        self,
        oauth_account_id: UUID,
        access_token: Optional[str],
        refresh_token: Optional[str]
    ) -> Optional[OAuthAccount]:
        pass


class OAuthRepository(AbstractOAuthRepository):
    """Реализация репозитория OAuth."""
    
    def __init__(self, session: AsyncSession):
        self.session = session
    
    async def get_by_provider_user_id(
        self,
        provider: OAuthProvider,
        provider_user_id: str
    ) -> Optional[OAuthAccount]:
        result = await self.session.execute(
            select(OAuthAccount).where(
                OAuthAccount.provider == provider.value,
                OAuthAccount.provider_user_id == provider_user_id
            )
        )
        return result.scalar_one_or_none()
    
    async def create(
        self,
        user_id: UUID,
        provider: OAuthProvider,
        provider_user_id: str,
        access_token: Optional[str],
        refresh_token: Optional[str]
    ) -> OAuthAccount:
        oauth_account = OAuthAccount(
            user_id=user_id,
            provider=provider.value,
            provider_user_id=provider_user_id,
            access_token=access_token,
            refresh_token=refresh_token
        )
        self.session.add(oauth_account)
        await self.session.commit()
        await self.session.refresh(oauth_account)
        return oauth_account
    
    async def update_tokens(
        self,
        oauth_account_id: UUID,
        access_token: Optional[str],
        refresh_token: Optional[str]
    ) -> Optional[OAuthAccount]:
        result = await self.session.execute(
            select(OAuthAccount).where(OAuthAccount.id == oauth_account_id)
        )
        oauth_account = result.scalar_one_or_none()
        if not oauth_account:
            return None
        
        oauth_account.access_token = access_token
        if refresh_token:
            oauth_account.refresh_token = refresh_token
        oauth_account.updated_at = datetime.utcnow()
        
        await self.session.commit()
        await self.session.refresh(oauth_account)
        return oauth_account
