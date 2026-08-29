#!/usr/bin/env bash
# ==============================================================================
# FAQBot — Enterprise Local/On-Premise AI Knowledge Assistant Installer
# Interactive Linux Production Setup Script
# ==============================================================================

set -e

# Color codes
RED='\033[0;31m'
GREEN='\033[0;32m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
YELLOW='\033[1;33m'
BOLD='\033[1m'
NC='\033[0m' # No Color

echo -e "${CYAN}${BOLD}"
echo "================================================================================"
echo "    FAQBot — Local & On-Premise Enterprise AI Knowledge Assistant Setup"
echo "               دستیار هوش مصنوعی و پایگاه دانش سازمانی (کاملاً محلی/لوکال)"
echo "================================================================================"
echo -e "${NC}"

# Detect Host IP
DETECTED_IP=$(hostname -I 2>/dev/null | awk '{print $1}')
if [ -z "$DETECTED_IP" ]; then
    DETECTED_IP=$(ip -4 addr show scope global 2>/dev/null | grep inet | awk '{print $2}' | cut -d / -f 1 | head -n 1)
fi
if [ -z "$DETECTED_IP" ]; then
    DETECTED_IP="127.0.0.1"
fi

# 1. Interactive Inputs with defaults
echo -e "${YELLOW}Please configure your local enterprise deployment settings:${NC}"
echo ""

read -p "$(echo -e "${BOLD}Enter Domain Name or Private IP for this Admin Panel [Default: ${DETECTED_IP}]: ${NC}")" INPUT_HOST
PANEL_HOST=${INPUT_HOST:-$DETECTED_IP}

read -p "$(echo -e "${BOLD}Enter SSL/HTTPS Port to run the Admin Panel on [Default: 8443]: ${NC}")" INPUT_PORT
PANEL_PORT=${INPUT_PORT:-8443}

read -p "$(echo -e "${BOLD}Enter Initial Owner Username [Default: admin]: ${NC}")" INPUT_USER
OWNER_USER=${INPUT_USER:-admin}

read -p "$(echo -e "${BOLD}Enter Initial Owner Email Address [Default: admin@company.local]: ${NC}")" INPUT_EMAIL
OWNER_EMAIL=${INPUT_EMAIL:-admin@company.local}

read -p "$(echo -e "${BOLD}Enter Secure Password for Owner (${OWNER_USER}) [default: admin]: ${NC}")" INPUT_PASS
OWNER_PASS=${INPUT_PASS:-admin}

echo ""
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${BOLD}Deployment Summary:${NC}"
echo -e "  Host / IP      : ${GREEN}${PANEL_HOST}${NC}"
echo -e "  HTTPS Port     : ${GREEN}${PANEL_PORT}${NC}"
echo -e "  Owner Username : ${GREEN}${OWNER_USER}${NC}"
echo -e "  Owner Email    : ${GREEN}${OWNER_EMAIL}${NC}"
echo -e "  Local-Only RAG : ${GREEN}Enabled (100% Offline / Ollama)${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""

# Check Docker
if ! command -v docker &> /dev/null; then
    echo -e "${YELLOW}Docker is not installed. Installing Docker...${NC}"
    curl -fsSL https://get.docker.com | sh
    systemctl enable --now docker || true
fi

# Check Docker Compose
if ! docker compose version &> /dev/null && ! command -v docker-compose &> /dev/null; then
    echo -e "${YELLOW}Installing Docker Compose plugin...${NC}"
    apt-get update && apt-get install -y docker-compose-plugin || yum install -y docker-compose-plugin || true
fi

# 2. Generate SSL Certificates if not present
mkdir -p nginx/certs
if [ ! -f nginx/certs/fullchain.pem ] || [ ! -f nginx/certs/privkey.pem ]; then
    echo -e "${BLUE}Generating self-signed SSL certificate for ${PANEL_HOST}...${NC}"
    openssl req -x509 -nodes -days 3650 -newkey rsa:2048 \
        -keyout nginx/certs/privkey.pem \
        -out nginx/certs/fullchain.pem \
        -subj "/C=IR/ST=Tehran/L=Tehran/O=Enterprise/OU=IT/CN=${PANEL_HOST}" \
        -addext "subjectAltName=DNS:${PANEL_HOST},IP:${PANEL_HOST}" 2>/dev/null || \
    openssl req -x509 -nodes -days 3650 -newkey rsa:2048 \
        -keyout nginx/certs/privkey.pem \
        -out nginx/certs/fullchain.pem \
        -subj "/C=IR/ST=Tehran/L=Tehran/O=Enterprise/OU=IT/CN=${PANEL_HOST}" 2>/dev/null
    echo -e "${GREEN}✓ SSL Certificate created.${NC}"
fi

# 3. Create .env file
echo -e "${BLUE}Configuring environment file (.env)...${NC}"
JWT_SECRET=$(openssl rand -hex 32 2>/dev/null || echo "faqbot_secure_random_jwt_secret_token_key_32_chars_long")
SECRET_KEY=$(openssl rand -hex 32 2>/dev/null || echo "faqbot_secure_random_app_secret_key_32_chars_long")
SESSION_SECRET=$(openssl rand -hex 32 2>/dev/null || echo "faqbot_secure_random_session_secret_32_chars_long")

cat <<EOF > .env
APP_ENV=production
APP_NAME=FAQBot
PANEL_HOST=${PANEL_HOST}
PANEL_PORT=${PANEL_PORT}
APP_URL=https://${PANEL_HOST}:${PANEL_PORT}

LOCAL_ONLY_MODE=true

SECRET_KEY=${SECRET_KEY}
JWT_SECRET=${JWT_SECRET}
SESSION_SECRET=${SESSION_SECRET}
ACCESS_TOKEN_EXPIRE_MINUTES=1440

DATABASE_URL=postgresql+asyncpg://faqbot:faqbot_secure_password@postgres:5432/faqbot_db
POSTGRES_USER=faqbot
POSTGRES_PASSWORD=faqbot_secure_password
POSTGRES_DB=faqbot_db

QDRANT_URL=http://qdrant:6333
QDRANT_COLLECTION_NAME=faqbot_knowledge

REDIS_URL=redis://redis:6379/0

STORAGE_PATH=/data/faqbot/documents
MAX_UPLOAD_SIZE_MB=50

DEFAULT_LLM_PROVIDER=ollama
OLLAMA_URL=http://ollama:11434
OLLAMA_MODEL=qwen2.5:7b
OLLAMA_TEMPERATURE=0.1
OLLAMA_MAX_TOKENS=2048
OLLAMA_TIMEOUT=120

DEFAULT_EMBEDDING_PROVIDER=ollama
EMBEDDING_MODEL=nomic-embed-text
EMBEDDING_DIMENSION=768

RAG_CHUNK_SIZE=512
RAG_CHUNK_OVERLAP=64
RAG_TOP_K=5
RAG_SIMILARITY_THRESHOLD=0.70
RAG_RERANKING_ENABLED=false
RAG_MAX_CONTEXT_SIZE=3000
RAG_REFUSAL_MESSAGE="پاسخ این سؤال در بانک اطلاعاتی سازمان موجود نیست."

INITIAL_OWNER_USER=${OWNER_USER}
INITIAL_OWNER_EMAIL=${OWNER_EMAIL}
INITIAL_OWNER_PASSWORD=${OWNER_PASS}

WIDGET_ALLOWED_ORIGINS=https://${PANEL_HOST}:${PANEL_PORT},http://${PANEL_HOST}:${PANEL_PORT}
RATE_LIMIT_PER_MINUTE=60
EOF

echo -e "${GREEN}✓ .env configuration generated.${NC}"

# 4. Start Docker Compose Stack
echo -e "${BLUE}Launching FAQBot enterprise stack with Docker Compose...${NC}"
docker compose down || true
docker compose build
docker compose up -d

echo -e "${BLUE}Waiting for services to become healthy...${NC}"
sleep 5

# 5. Pull default local models in Ollama (Background/Foreground)
echo -e "${BLUE}Pulling default local embedding and LLM models in Ollama...${NC}"
docker compose exec -T ollama ollama pull nomic-embed-text || true
docker compose exec -T ollama ollama pull qwen2.5:7b || docker compose exec -T ollama ollama pull llama3.2:3b || true

# 6. Seed initial Super Admin owner
echo -e "${BLUE}Initializing database schema and Super Admin user...${NC}"
docker compose exec -T backend python -m app.db.seed || true

echo ""
echo -e "${GREEN}${BOLD}================================================================================${NC}"
echo -e "${GREEN}${BOLD}🎉 FAQBot Enterprise Knowledge Platform is successfully deployed!${NC}"
echo -e "${GREEN}${BOLD}================================================================================${NC}"
echo ""
echo -e "Access your Admin Panel at:"
echo -e "  ${CYAN}${BOLD}https://${PANEL_HOST}:${PANEL_PORT}${NC}"
echo ""
echo -e "Owner Credentials:"
echo -e "  Username : ${BOLD}${OWNER_USER}${NC}"
echo -e "  Password : ${BOLD}${OWNER_PASS}${NC}"
echo ""
echo -e "Standalone Chat Widget Script:"
echo -e "  ${YELLOW}<script src=\"https://${PANEL_HOST}:${PANEL_PORT}/widget.js\"></script>${NC}"
echo ""
echo -e "To view logs in real time:"
echo -e "  ${CYAN}docker compose logs -f${NC}"
echo ""
echo -e "To stop services:"
echo -e "  ${CYAN}docker compose down${NC}"
echo ""
