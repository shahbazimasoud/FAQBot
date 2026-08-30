"""
Role-Based Access Control (RBAC) & Permission Dependencies
"""

from enum import Enum
from typing import List, Optional
from fastapi import Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.db.session import get_db
from app.db.models import User
from app.core.security import oauth2_scheme, decode_access_token


class SystemRole(str, Enum):
    SUPER_ADMIN = "Super Admin"
    KNOWLEDGE_MANAGER = "Knowledge Manager"
    AI_MANAGER = "AI Manager"
    AUDITOR = "Auditor"


class ClearanceLevel(str, Enum):
    PUBLIC = "Public"
    INTERNAL = "Internal"
    RESTRICTED = "Restricted"
    CONFIDENTIAL = "Confidential"


CLEARANCE_HIERARCHY = {
    ClearanceLevel.PUBLIC: 1,
    ClearanceLevel.INTERNAL: 2,
    ClearanceLevel.RESTRICTED: 3,
    ClearanceLevel.CONFIDENTIAL: 4,
}


ROLE_PERMISSIONS = {
    SystemRole.SUPER_ADMIN: ["*"],
    SystemRole.KNOWLEDGE_MANAGER: [
        "documents:read", "documents:write", "documents:delete", "documents:reindex",
        "knowledge:read", "unanswered:read", "unanswered:write", "chat:use"
    ],
    SystemRole.AI_MANAGER: [
        "models:read", "models:write", "models:pull", "providers:read", "providers:write",
        "settings:rag", "settings:ai", "chat:use", "eval:run"
    ],
    SystemRole.AUDITOR: [
        "audit:read", "analytics:read", "health:read", "unanswered:read", "documents:read"
    ],
}


async def get_current_user(
    token: Optional[str] = Depends(oauth2_scheme),
    db: AsyncSession = Depends(get_db)
) -> Optional[User]:
    if not token:
        return None
    payload = decode_access_token(token)
    if not payload:
        return None
    username = payload.get("sub")
    if not username:
        return None

    query = select(User).where(User.username == username, User.is_active == True)
    result = await db.execute(query)
    user = result.scalar_one_or_none()
    return user


async def require_authenticated_user(
    current_user: Optional[User] = Depends(get_current_user)
) -> User:
    if not current_user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="احراز هویت الزامی است. لطفاً وارد سیستم شوید.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return current_user


def require_role(allowed_roles: List[SystemRole]):
    async def role_checker(user: User = Depends(require_authenticated_user)) -> User:
        if user.role == SystemRole.SUPER_ADMIN:
            return user
        if user.role not in [r.value for r in allowed_roles]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"سطح دسترسی شما ({user.role}) برای این عملیات مجاز نیست."
            )
        return user
    return role_checker


def check_clearance_access(user_level: str, doc_level: str) -> bool:
    """Verifies whether a user's clearance level can access a document"""
    u_val = CLEARANCE_HIERARCHY.get(user_level, 2)
    d_val = CLEARANCE_HIERARCHY.get(doc_level, 1)
    return u_val >= d_val
