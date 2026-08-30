"""
Authentication API Endpoints
"""

from fastapi import APIRouter, Depends, HTTPException, status, Request
from pydantic import BaseModel, EmailStr
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.db.session import get_db
from app.db.models import User
from app.core.security import verify_password, create_access_token, get_password_hash
from app.core.rbac import require_authenticated_user
from app.core.audit import log_audit_event

router = APIRouter()


class LoginRequest(BaseModel):
    username: str
    password: str


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: dict


class ChangePasswordRequest(BaseModel):
    old_password: str
    new_password: str


@router.post("/login", response_model=LoginResponse)
async def login(req: LoginRequest, request: Request, db: AsyncSession = Depends(get_db)):
    stmt = select(User).where(User.username == req.username)
    res = await db.execute(stmt)
    user = res.scalar_one_or_none()

    ip = request.client.host if request.client else "127.0.0.1"

    if not user or not verify_password(req.password, user.hashed_password):
        await log_audit_event(
            db=db,
            action="login_failed",
            target=req.username,
            result="Failure",
            actor_name=req.username,
            ip_address=ip,
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="نام کاربری یا رمز عبور اشتباه است.",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="حساب کاربری شما غیرفعال شده است.",
        )

    token = create_access_token(data={"sub": user.username, "role": user.role, "id": user.id})

    await log_audit_event(
        db=db,
        action="login_success",
        target=user.username,
        result="Success",
        actor_name=user.username,
        actor_id=user.id,
        ip_address=ip,
    )

    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "full_name": user.full_name,
            "role": user.role,
            "department": user.department,
            "access_level": user.access_level,
        },
    }


@router.get("/me")
async def get_me(user: User = Depends(require_authenticated_user)):
    return {
        "id": user.id,
        "username": user.username,
        "email": user.email,
        "full_name": user.full_name,
        "role": user.role,
        "department": user.department,
        "access_level": user.access_level,
    }


@router.post("/logout")
async def logout(request: Request, user: User = Depends(require_authenticated_user), db: AsyncSession = Depends(get_db)):
    ip = request.client.host if request.client else "127.0.0.1"
    await log_audit_event(
        db=db,
        action="logout",
        target=user.username,
        result="Success",
        actor_name=user.username,
        actor_id=user.id,
        ip_address=ip,
    )
    return {"message": "خروج با موفقیت انجام شد."}
