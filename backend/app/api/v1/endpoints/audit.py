"""
Audit Logs API Endpoints
"""

from typing import Optional
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.db.session import get_db
from app.db.models import AuditLog, User
from app.core.rbac import require_role, SystemRole

router = APIRouter()


@router.get("")
async def list_audit_logs(
    action: Optional[str] = None,
    limit: int = 50,
    current_user: User = Depends(require_role([SystemRole.SUPER_ADMIN, SystemRole.AUDITOR])),
    db: AsyncSession = Depends(get_db),
):
    query = select(AuditLog).order_by(AuditLog.timestamp.desc()).limit(limit)
    if action:
        query = query.where(AuditLog.action == action)
    res = await db.execute(query)
    logs = res.scalars().all()
    return [
        {
            "id": l.id,
            "timestamp": l.timestamp.isoformat() if l.timestamp else None,
            "actor_id": l.actor_id,
            "actor_name": l.actor_name,
            "action": l.action,
            "target": l.target,
            "result": l.result,
            "ip_address": l.ip_address,
            "details": l.details,
        }
        for l in logs
    ]
