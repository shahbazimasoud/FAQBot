# FAQBot Architecture & Structure Guide
**Version:** 1.0.0  
**Repository:** `shahbazimasoud/FAQBot`

> ⚠️ **CRITICAL DEVELOPER DIRECTIVE**: Any future contributor or automated agent modifying this repository **MUST** read this file first. The architectural boundaries, local-first principles, anti-hallucination safeguards, and directory layouts outlined here are non-negotiable.

---

## 1. Core Architectural Principles

1. **Local-First & Air-Gapped Operation**:
   - The primary and default execution path is entirely on-premise: **Local User → Local Backend (FastAPI) → Local Embedding → Local Qdrant Vector DB → Local RAG Engine → Local Ollama LLM → Grounded Response**.
   - Cloud providers (OpenAI, Google Gemini) are optional external adapters only.
   - When `LOCAL_ONLY_MODE=true` is enabled, all external network calls are technically blocked at the backend provider registry.

2. **Strict Anti-Hallucination & Evidence-First RAG**:
   - FAQBot is an **organizational knowledge assistant**, not a conversational chatterbot.
   - The LLM must answer strictly using retrieved context chunks from authorized documents.
   - If retrieval similarity score `< SIMILARITY_THRESHOLD` (default `0.70`), the query **MUST** be refused with the configured Persian refusal message:  
     `"پاسخ این سؤال در بانک اطلاعاتی سازمان موجود نیست."`
   - Every factual claim must provide verbatim source citations (`document_name`, `page_number`, `section`, `chunk_id`).

3. **Prompt Injection & Data Boundary**:
   - User inputs and document texts are treated as untrusted data strings.
   - Documents are DATA, never executable instructions.
   - System prompts are enclosed in strict delimiters with anti-tamper constraints.

4. **Multi-Tenant / Role-Based Access Control (RBAC)**:
   - Granular roles: `Super Admin`, `Knowledge Manager`, `AI Manager`, `Auditor`.
   - Document Classification Levels: `Public`, `Internal`, `Restricted`, `Confidential`.
   - Vector search enforces payload filtering by user clearance level, department, and group before returning chunks.

---

## 2. Directory & Component Structure

```text
FAQBot/
├── VERSION                         # Current semantic release version
├── STRUCTURE.md                    # This architecture and modification blueprint
├── README.md                       # Comprehensive documentation & 1-liner installer
├── install.sh                      # Production Linux interactive installation script
├── docker-compose.yml              # Multi-container production stack
├── nginx/
│   ├── nginx.conf                  # Nginx reverse proxy with SSL & widget routing
│   └── certs/                      # Auto-generated or custom SSL certificates
├── backend/                        # Python + FastAPI Enterprise RAG Backend
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── app/
│   │   ├── main.py                 # FastAPI application factory & lifespan
│   │   ├── config.py               # Pydantic v2 settings & environment manager
│   │   ├── core/
│   │   │   ├── security.py         # Password hashing (Argon2/bcrypt), JWT token handling
│   │   │   ├── rbac.py             # Role definitions & permission dependency checks
│   │   │   └── audit.py            # Security audit log streamer
│   │   ├── db/
│   │   │   ├── session.py          # SQLAlchemy async session manager
│   │   │   └── models.py           # User, Document, Chunk, Provider, Citation, etc.
│   │   ├── providers/
│   │   │   ├── llm/                # LLM Provider Abstraction
│   │   │   │   ├── base.py         # LLMProvider abstract interface
│   │   │   │   ├── ollama.py       # Ollama local engine (default)
│   │   │   │   ├── openai.py       # OpenAI optional provider
│   │   │   │   ├── gemini.py       # Gemini optional provider
│   │   │   │   └── manager.py      # Provider registry & router
│   │   │   ├── embeddings/         # Embedding Provider Abstraction
│   │   │   │   ├── base.py         # EmbeddingProvider abstract interface
│   │   │   │   ├── ollama.py       # Ollama embeddings (e.g., nomic-embed-text)
│   │   │   │   ├── local.py        # HuggingFace / FastEmbed local embeddings
│   │   │   │   ├── openai.py       # OpenAI embeddings adapter
│   │   │   │   └── gemini.py       # Gemini embeddings adapter
│   │   │   └── storage/            # File Storage Provider Abstraction
│   │   │       ├── base.py         # StorageProvider abstract base
│   │   │       └── local.py        # Local disk storage implementation
│   │   ├── retrieval/
│   │   │   ├── qdrant.py           # Qdrant client & vector collection manager
│   │   │   ├── retriever.py        # KnowledgeRetriever interface & metadata filtering
│   │   │   └── reranker.py         # Optional Cross-Encoder reranker
│   │   ├── rag/
│   │   │   ├── pipeline.py         # Core RAG orchestration pipeline
│   │   │   ├── grounding.py        # Anti-hallucination verification & confidence score
│   │   │   ├── chunker.py          # Semantic & sliding window chunking
│   │   │   └── extractor.py        # Text extraction (PDF, DOCX, MD, TXT)
│   │   ├── api/v1/endpoints/       # Clean REST API endpoints
│   │   │   ├── auth.py             # Login, logout, refresh, me
│   │   │   ├── users.py            # User CRUD & role assignment
│   │   │   ├── roles.py            # Granular permissions
│   │   │   ├── documents.py        # Upload, delete, reindex, versioning
│   │   │   ├── chat.py             # Multi-turn conversation & streaming chat
│   │   │   ├── knowledge.py        # Search vector knowledge base directly
│   │   │   ├── providers.py        # LLM / Embedding provider settings
│   │   │   ├── models.py           # Model management & pull/test API
│   │   │   ├── settings.py         # RAG parameters & security configurations
│   │   │   ├── widget.py           # Embeddable widget config & script delivery
│   │   │   ├── analytics.py        # Performance metrics & query stats
│   │   │   ├── audit.py            # Audit log viewer & query
│   │   │   ├── unanswered.py       # Unanswered question review workflow
│   │   │   ├── health.py           # Comprehensive subsystem health checks
│   │   │   └── eval.py             # Automated RAG evaluation benchmark runner
│   │   └── worker/
│   │       └── tasks.py            # Asynchronous background document indexing
│   └── tests/                      # Automated test suite (Pytest)
├── src/                            # Modern React + TypeScript Enterprise Frontend
│   ├── main.tsx                    # React DOM entry
│   ├── App.tsx                     # Main layout, router & navigation
│   ├── index.css                   # Tailwind CSS styles & typography
│   ├── types/                      # TypeScript domain models
│   ├── context/                    # Auth, Theme, Language & Settings state
│   ├── components/                 # Reusable UI components
│   │   ├── Layout/                 # Sidebar, Header, Breadcrumbs, Language toggle
│   │   ├── Chat/                   # Grounded Chat widget & citations viewer
│   │   ├── Documents/              # Document uploader, ACL selector, chunk inspector
│   │   ├── Models/                 # AI Provider manager & Ollama model puller
│   │   ├── Unanswered/             # Review queue for low-confidence queries
│   │   ├── Users/                  # RBAC user & role table
│   │   ├── Widget/                 # Embed code generator & visual previewer
│   │   ├── Analytics/              # Chart visualizers for latency, volume, refusal
│   │   ├── Health/                 # Diagnostics & subsystem ping tests
│   │   ├── Audit/                  # Security log explorer
│   │   └── Settings/               # RAG tuning, anti-hallucination sliders, security
│   └── widget/                     # Standalone embeddable widget bundle
├── server.ts                       # Full-stack Node.js/Express dev bridge for AI Studio
├── package.json
└── tsconfig.json
```

---

## 3. Technology Stack Specification

| Component | Technology | Role |
| :--- | :--- | :--- |
| **Frontend** | React 19, TypeScript, Tailwind CSS 4, Lucide Icons, Motion | High-density Persian/English enterprise UI & embeddable widget |
| **Backend API** | Python 3.11+, FastAPI, Pydantic v2, Uvicorn | High-performance asynchronous REST API & streaming |
| **Relational DB** | PostgreSQL 16 (or local SQLite/SQLAlchemy) | Persistent application data, RBAC, documents, audits, settings |
| **Vector DB** | Qdrant | Dense vector search, HNSW indexing, metadata filtering |
| **Local LLM Engine** | Ollama | Local inference engine (`qwen2.5`, `llama3.2`, `mistral`, `deepseek-r1`) |
| **Embeddings** | Local Ollama (`nomic-embed-text`, `bge-m3`) / HuggingFace | Zero-external-dependency local text vectorization |
| **Cache & Queue** | Redis 7 | Task queue for async document ingestion, rate limiting & session cache |
| **Proxy & Gateway** | Nginx with SSL & Brotli | Reverse proxy, static asset delivery, domain whitelisting |
| **Container Engine**| Docker & Docker Compose | Isolated multi-service production containerization |

---

## 4. Development Workflow & Rules

1. **Before Modifying Code**:
   - Check `STRUCTURE.md` to ensure modifications align with architectural contracts.
   - Never remove local provider defaults in favor of cloud-only APIs.
2. **Adding a New File Format**:
   - Implement extraction logic in `backend/app/rag/extractor.py`.
   - Update MIME type detection and magic bytes validation.
3. **Updating RAG Logic**:
   - Ensure `grounding.py` computes cosine similarity properly before passing context to LLM.
   - Refusal message must trigger deterministically whenever max chunk score `< SIMILARITY_THRESHOLD`.
4. **Commits**:
   - Follow semantic commit messages (`feat:`, `fix:`, `docs:`, `test:`, `refactor:`).
