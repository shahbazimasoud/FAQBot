"""
SQLAlchemy Database Models for FAQBot Enterprise
"""

import uuid
from datetime import datetime
from typing import Optional, List, Dict, Any
from sqlalchemy import (
    Column, String, Text, Boolean, Integer, Float, DateTime, ForeignKey, JSON
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import declarative_base, relationship

Base = declarative_base()


class User(Base):
    __tablename__ = "users"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    username = Column(String(100), unique=True, nullable=False, index=True)
    email = Column(String(255), unique=True, nullable=False, index=True)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=True)
    role = Column(String(50), default="Knowledge Manager", nullable=False)  # Super Admin, Knowledge Manager, AI Manager, Auditor
    department = Column(String(100), nullable=True)
    access_level = Column(String(50), default="Internal", nullable=False)  # Public, Internal, Restricted, Confidential
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class Role(Base):
    __tablename__ = "roles"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String(100), unique=True, nullable=False)
    description = Column(Text, nullable=True)
    permissions = Column(JSON, default=list)  # List of permission strings


class Document(Base):
    __tablename__ = "documents"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    title = Column(String(255), nullable=False)
    filename = Column(String(255), nullable=False)
    file_path = Column(String(500), nullable=False)
    file_type = Column(String(20), nullable=False)  # pdf, docx, doc, md, txt
    file_size_bytes = Column(Integer, default=0)
    access_level = Column(String(50), default="Internal", nullable=False)  # Public, Internal, Restricted, Confidential
    department = Column(String(100), default="All", nullable=False)
    tags = Column(JSON, default=list)
    version = Column(Integer, default=1)
    status = Column(String(50), default="Pending", nullable=False)  # Pending, Processing, Indexed, Failed
    error_message = Column(Text, nullable=True)
    chunk_count = Column(Integer, default=0)
    created_by = Column(String(100), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    chunks = relationship("DocumentChunk", back_populates="document", cascade="all, delete-orphan")


class DocumentVersion(Base):
    __tablename__ = "document_versions"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    document_id = Column(String(36), ForeignKey("documents.id", ondelete="CASCADE"), nullable=False)
    version_num = Column(Integer, nullable=False)
    file_path = Column(String(500), nullable=False)
    change_summary = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class DocumentChunk(Base):
    __tablename__ = "document_chunks"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    document_id = Column(String(36), ForeignKey("documents.id", ondelete="CASCADE"), nullable=False)
    chunk_index = Column(Integer, nullable=False)
    text = Column(Text, nullable=False)
    page_number = Column(Integer, nullable=True)
    section = Column(String(255), nullable=True)
    metadata_json = Column(JSON, default=dict)
    vector_id = Column(String(100), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    document = relationship("Document", back_populates="chunks")


class Provider(Base):
    __tablename__ = "providers"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String(100), nullable=False)  # Ollama, OpenAI, Google Gemini
    provider_type = Column(String(50), nullable=False)  # local, cloud
    base_url = Column(String(255), nullable=True)
    api_key_encrypted = Column(Text, nullable=True)
    model = Column(String(100), nullable=False)
    temperature = Column(Float, default=0.1)
    max_tokens = Column(Integer, default=2048)
    timeout = Column(Integer, default=120)
    is_enabled = Column(Boolean, default=True)
    is_default = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)


class Conversation(Base):
    __tablename__ = "conversations"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), nullable=True)
    title = Column(String(255), default="مکالمه جدید")
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    messages = relationship("Message", back_populates="conversation", cascade="all, delete-orphan")


class Message(Base):
    __tablename__ = "messages"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    conversation_id = Column(String(36), ForeignKey("conversations.id", ondelete="CASCADE"), nullable=False)
    role = Column(String(20), nullable=False)  # user, assistant, system
    content = Column(Text, nullable=False)
    confidence_score = Column(Float, nullable=True)
    is_refused = Column(Boolean, default=False)
    latency_ms = Column(Float, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    conversation = relationship("Conversation", back_populates="messages")
    citations = relationship("Citation", back_populates="message", cascade="all, delete-orphan")


class Citation(Base):
    __tablename__ = "citations"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    message_id = Column(String(36), ForeignKey("messages.id", ondelete="CASCADE"), nullable=False)
    document_id = Column(String(36), nullable=False)
    document_title = Column(String(255), nullable=False)
    page_number = Column(Integer, nullable=True)
    section = Column(String(255), nullable=True)
    chunk_id = Column(String(36), nullable=True)
    relevance_score = Column(Float, nullable=True)
    snippet = Column(Text, nullable=True)

    message = relationship("Message", back_populates="citations")


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)
    actor_id = Column(String(36), nullable=True)
    actor_name = Column(String(100), nullable=False)
    action = Column(String(100), nullable=False)
    target = Column(String(255), nullable=False)
    result = Column(String(50), nullable=False)  # Success, Failure, Denied
    ip_address = Column(String(45), nullable=True)
    details = Column(JSON, default=dict)


class UnansweredQuestion(Base):
    __tablename__ = "unanswered_questions"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    question = Column(Text, nullable=False)
    user_id = Column(String(36), nullable=True)
    user_identifier = Column(String(100), default="Anonymous")
    confidence_score = Column(Float, default=0.0)
    status = Column(String(50), default="New", nullable=False)  # New, Reviewed, Resolved, Ignored
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    resolved_at = Column(DateTime, nullable=True)


class SystemSetting(Base):
    __tablename__ = "system_settings"

    key = Column(String(100), primary_key=True)
    value = Column(Text, nullable=False)
    category = Column(String(50), default="general")
    description = Column(Text, nullable=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class WidgetSetting(Base):
    __tablename__ = "widget_settings"

    id = Column(String(36), primary_key=True, default="default")
    title = Column(String(100), default="پشتیبانی هوشمند سازمان")
    subtitle = Column(String(255), default="پاسخگویی بر اساس مستندات رسمی")
    primary_color = Column(String(20), default="#0284c7")
    position = Column(String(20), default="bottom-right")  # bottom-right, bottom-left
    placeholder = Column(String(255), default="سؤال خود را بپرسید...")
    welcome_message = Column(Text, default="سلام! من دستیار هوش مصنوعی سازمان هستم. چگونه می‌توانم کمکتان کنم؟")
    allowed_domains = Column(Text, default="*")
    is_active = Column(Boolean, default=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
