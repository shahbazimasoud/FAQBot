"""
API Router Aggregator for FAQBot
"""

from fastapi import APIRouter
from app.api.v1.endpoints import (
    auth, users, roles, documents, chat, knowledge,
    providers, models, settings as settings_ep, widget,
    analytics, audit, unanswered, health, eval as eval_ep
)

api_router = APIRouter()

api_router.include_router(auth.router, prefix="/auth", tags=["Authentication"])
api_router.include_router(users.router, prefix="/users", tags=["Users"])
api_router.include_router(roles.router, prefix="/roles", tags=["Roles & RBAC"])
api_router.include_router(documents.router, prefix="/documents", tags=["Documents"])
api_router.include_router(chat.router, prefix="/chat", tags=["Chat & RAG"])
api_router.include_router(knowledge.router, prefix="/knowledge", tags=["Knowledge Base"])
api_router.include_router(providers.router, prefix="/providers", tags=["AI Providers"])
api_router.include_router(models.router, prefix="/models", tags=["AI Models"])
api_router.include_router(settings_ep.router, prefix="/settings", tags=["Settings"])
api_router.include_router(widget.router, prefix="/widget", tags=["Embeddable Widget"])
api_router.include_router(analytics.router, prefix="/analytics", tags=["Analytics"])
api_router.include_router(audit.router, prefix="/audit", tags=["Audit Logs"])
api_router.include_router(unanswered.router, prefix="/unanswered", tags=["Unanswered Questions"])
api_router.include_router(health.router, prefix="/health", tags=["System Health"])
api_router.include_router(eval_ep.router, prefix="/eval", tags=["RAG Evaluation"])
