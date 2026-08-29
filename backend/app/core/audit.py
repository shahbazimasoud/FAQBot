"""
Audit Logging Service
"""

import json
from datetime import datetime
from typing import Optional, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.models import AuditLog


async def log_audit_event(
    db: AsyncSession,
    action: str,
    target: str,
    result: str = "Success",
    actor_name: str = "System",
    actor_id: Optional[str] = None,
    ip_address: Optional[str] = None,
    details: Optional[Dict[str, Any]] = None,
):
    """
    Records an enterprise audit log securely.
    Sanitizes secrets, passwords, or sensitive keys automatically.
    """
    safe_details = {}
    if details:
        for k, v in details.items():
            if any(secret_kw in k.lower() for secret_kw in ["password", "token", "key", "secret"]):
                safe_details[k] = "[REDACTED]"
            else:
                safe_details[k] = v

    log_entry = AuditLog(
        timestamp=datetime.utcnow(),
        actor_id=actor_id,
        actor_name=actor_name,
        action=action,
        target=target,
        result=result,
        ip_address=ip_address,
        details=safe_details,
    )
    db.add(log_entry)
    await db.commit()
