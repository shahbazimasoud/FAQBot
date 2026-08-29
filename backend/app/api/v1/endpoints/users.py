"""
Users Management Endpoints (RBAC Controlled)
"""

from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, EmailStr
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, delete
from app.db.session import get_db
from app.db.models import User
from app.core.security import get_password_hash
from app.core.rbac import require_role, SystemRole, require_authenticated_user
from app.core.audit import log_audit_event

router = APIRouter()


class UserCreate(BaseModel):
    username: str
    email: EmailStr
    password: str
    full_name: Optional[str] = None
    role: str = "Knowledge Manager"
    department: Optional[str] = "General"
    access_level: str = "Internal"


class UserUpdate(BaseModel):
    email: Optional[EmailStr] = None
    full_name: Optional[str] = None
    role: Optional[str] = None
    department: Optional[str] = None
    access_level: Optional[str] = None
    is_active: Optional[bool] = None
    password: Optional[str] = None


@router.get("")
async def list_users(
    current_user: User = Depends(require_role([SystemRole.SUPER_ADMIN, SystemRole.AUDITOR])),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(User).order_by(User.created_at.desc())
    res = await db.execute(stmt)
    users = res.scalars().all()
    return [
        {
            "id": u.id,
            "username": u.username,
            "email": u.email,
            "full_name": u.full_name,
            "role": u.role,
            "department": u.department,
            "access_level": u.access_level,
            "is_active": u.is_active,
            "created_at": u.created_at.isoformat() if u.created_at else None,
        }
        for u in users
    ]


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_user(
    user_in: UserCreate,
    current_user: User = Depends(require_role([SystemRole.SUPER_ADMIN])),
    db: AsyncSession = Depends(get_db)
):
    # Check duplicate
    stmt = select(User).where((User.username == user_in.username) | (User.email == user_in.email))
    res = await db.execute(stmt)
    if res.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="کاربری با این نام کاربری یا ایمیل از قبل وجود دارد.")

    new_user = User(
        username=user_in.username,
        email=user_in.email,
        hashed_password=get_password_hash(user_in.password),
        full_name=user_in.full_name,
        role=user_in.role,
        department=user_in.department,
        access_level=user_in.access_level,
        is_active=True,
    )
    db.add(new_user)
    await db.commit()

    await log_audit_event(
        db=db,
        action="user_created",
        target=new_user.username,
        result="Success",
        actor_name=current_user.username,
        actor_id=current_user.id,
        details={"role": new_user.role, "access_level": new_user.access_level},
    )

    return {"id": new_user.id, "username": new_user.username, "message": "کاربر با موفقیت ایجاد شد."}


@router.delete("/{user_id}")
async def delete_user(
    user_id: str,
    current_user: User = Depends(require_role([SystemRole.SUPER_ADMIN])),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(User).where(User.id == user_id)
    res = await db.execute(stmt)
    user = res.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="کاربر یافت نشد.")

    if user.id == current_user.id:
        raise HTTPException(status_code=400, detail="شما نمی‌توانید حساب کاربری خودتان را حذف کنید.")

    await db.delete(user)
    await db.commit()

    await log_audit_event(
        db=db,
        action="user_deleted",
        target=user.username,
        result="Success",
        actor_name=current_user.username,
        actor_id=current_user.id,
    )

    return {"message": f"کاربر {user.username} با موفقیت حذف شد."}
