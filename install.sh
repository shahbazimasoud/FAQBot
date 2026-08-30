#!/usr/bin/env bash
# ==============================================================================
# FAQBot — Enterprise Local/On-Premise AI Knowledge Assistant Installer
# Interactive Linux Production Setup Script (100% English)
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
echo "      FAQBot v1.2.0 — Enterprise Local AI Knowledge Assistant Setup"
echo "================================================================================"
echo -e "${NC}"

# Detect Host IP
DETECTED_IP=""
if command -v hostname &> /dev/null; then
    DETECTED_IP=$(hostname -I 2>/dev/null | awk '{print $1}')
fi
if [ -z "$DETECTED_IP" ] && command -v ip &> /dev/null; then
    DETECTED_IP=$(ip -4 addr show scope global 2>/dev/null | grep inet | awk '{print $2}' | cut -d / -f 1 | head -n 1)
fi
if [ -z "$DETECTED_IP" ]; then
    DETECTED_IP="127.0.0.1"
fi

# Ensure we are in the FAQBot project directory; if not, clone or download it
REPO_URL="https://github.com/shahbazimasoud/FAQBot.git"
TAR_URL="https://github.com/shahbazimasoud/FAQBot/archive/refs/heads/master.tar.gz"

if [ ! -f "docker-compose.yml" ]; then
    echo -e "${BLUE}[+] FAQBot repository files not found in current directory.${NC}"
    echo -e "${BLUE}[+] Downloading latest FAQBot project files into ./FAQBot...${NC}"
    if command -v git &> /dev/null; then
        if [ ! -d "FAQBot" ]; then
            git clone -b master "$REPO_URL" FAQBot
            cd FAQBot
        else
            cd FAQBot
            git fetch origin master 2>/dev/null || true
            git reset --hard origin/master 2>/dev/null || true
        fi
    else
        mkdir -p FAQBot && cd FAQBot
        curl -fsSL "$TAR_URL" | tar -xz --strip-components=1
    fi
    echo -e "${GREEN}✓ Working directory set to: $(pwd)${NC}"
    echo ""
else
    if [ -d ".git" ] && command -v git &> /dev/null; then
        echo -e "${BLUE}[+] Synchronizing with latest master branch updates...${NC}"
        git fetch origin master 2>/dev/null || true
        git reset --hard origin/master 2>/dev/null || true
    fi
fi

# Helper function to read input with robust defaults in both TTY and piped modes
read_input() {
    local prompt="$1"
    local default_val="$2"
    local var_name="$3"
    local input=""

    if [ -c /dev/tty ]; then
        printf "%b" "$prompt" > /dev/tty
        read -r input < /dev/tty 2>/dev/null || input=""
    elif [ -t 0 ]; then
        printf "%b" "$prompt"
        read -r input || input=""
    else
        input=""
    fi

    # Clean whitespace and carriage returns
    input="$(echo "$input" | tr -d '\r\n' | sed -e 's/^[[:space:]]*//' -e 's/[[:space:]]*$//')"

    if [ -z "$input" ]; then
        input="$default_val"
    fi
    eval "$var_name=\"$input\""
}

# 1. Interactive Inputs with defaults
echo -e "${YELLOW}Please configure your local deployment settings (Press Enter to keep default):${NC}"
echo ""

read_input "${BOLD}Enter Domain Name or Server IP [Default: ${DETECTED_IP}]: ${NC}" "$DETECTED_IP" PANEL_HOST
read_input "${BOLD}Enter HTTPS Port for Admin Panel [Default: 8443]: ${NC}" "8443" PANEL_PORT
read_input "${BOLD}Enter Admin Username [Default: admin]: ${NC}" "admin" OWNER_USER
read_input "${BOLD}Enter Admin Email Address [Default: admin@company.local]: ${NC}" "admin@company.local" OWNER_EMAIL
read_input "${BOLD}Enter Admin Password [Default: admin]: ${NC}" "admin" OWNER_PASS

# Ensure non-empty fallback guarantees
PANEL_HOST="${PANEL_HOST:-$DETECTED_IP}"
PANEL_PORT="${PANEL_PORT:-8443}"
OWNER_USER="${OWNER_USER:-admin}"
OWNER_EMAIL="${OWNER_EMAIL:-admin@company.local}"
OWNER_PASS="${OWNER_PASS:-admin}"

echo ""
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${BOLD}Deployment Configuration Summary:${NC}"
echo -e "  Host / IP        : ${GREEN}${PANEL_HOST}${NC}"
echo -e "  HTTPS Port       : ${GREEN}${PANEL_PORT}${NC}"
echo -e "  Admin Username   : ${GREEN}${OWNER_USER}${NC}"
echo -e "  Admin Email      : ${GREEN}${OWNER_EMAIL}${NC}"
echo -e "  Local-Only Mode  : ${GREEN}Enabled (100% On-Premise / Ollama)${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""

# Check Sudo / Root
SUDO_PREFIX=""
if [ "$EUID" -ne 0 ]; then
    if command -v sudo &> /dev/null; then
        SUDO_PREFIX="sudo"
    fi
fi

# Fix potential broken third-party apt repositories on Ubuntu/Debian
fix_apt_repositories() {
    if command -v apt-get &> /dev/null; then
        # Disable dead/expired matrix.org repository if present
        for f in /etc/apt/sources.list.d/*matrix*.list /etc/apt/sources.list.d/*element*.list; do
            if [ -f "$f" ]; then
                echo -e "${YELLOW}[i] Disabling obsolete repo list: $f${NC}"
                $SUDO_PREFIX mv "$f" "${f}.disabled" 2>/dev/null || true
            fi
        done
        if grep -q "packages.matrix.org" /etc/apt/sources.list 2>/dev/null; then
            $SUDO_PREFIX sed -i '/packages.matrix.org/s/^/#/' /etc/apt/sources.list 2>/dev/null || true
        fi
        $SUDO_PREFIX apt-get update -y --allow-releaseinfo-change 2>/dev/null || true
    fi
}

# Clean corrupted or 404 text binaries from previous failed downloads
clean_corrupted_binaries() {
    if [ -f "/usr/local/bin/docker-compose" ]; then
        if ! /usr/local/bin/docker-compose version &> /dev/null 2>&1; then
            $SUDO_PREFIX rm -f /usr/local/bin/docker-compose
        fi
    fi
}
clean_corrupted_binaries

# Ensure Docker engine is installed
if ! command -v docker &> /dev/null && ! $SUDO_PREFIX command -v docker &> /dev/null; then
    echo -e "${YELLOW}[+] Docker is not found. Installing Docker engine...${NC}"
    fix_apt_repositories

    if command -v apt-get &> /dev/null; then
        echo -e "${BLUE}[+] Installing docker.io via APT...${NC}"
        $SUDO_PREFIX apt-get install -y --fix-missing docker.io || true
    elif command -v yum &> /dev/null; then
        $SUDO_PREFIX yum install -y docker || true
    elif command -v dnf &> /dev/null; then
        $SUDO_PREFIX dnf install -y docker || true
    fi
fi

# Configure Docker Registry Mirrors to bypass CloudFront / CDN 403 geo-blocking
configure_docker_mirrors() {
    echo -e "${BLUE}[+] Configuring Docker registry mirrors for fast & reliable downloads...${NC}"
    $SUDO_PREFIX mkdir -p /etc/docker
    local DAEMON_JSON="/etc/docker/daemon.json"
    local NEEDS_UPDATE=0

    if [ ! -f "$DAEMON_JSON" ]; then
        NEEDS_UPDATE=1
    elif ! grep -q "registry-mirrors" "$DAEMON_JSON"; then
        NEEDS_UPDATE=1
    fi

    if [ "$NEEDS_UPDATE" -eq 1 ]; then
        cat << 'EOF_DAEMON' | $SUDO_PREFIX tee "$DAEMON_JSON" > /dev/null
{
  "registry-mirrors": [
    "https://docker.arvancloud.ir",
    "https://docker.ir",
    "https://dockerhub.ir",
    "https://mirror.gcr.io"
  ]
}
EOF_DAEMON
        echo -e "${GREEN}✓ Docker daemon registry mirrors added to /etc/docker/daemon.json${NC}"
        $SUDO_PREFIX systemctl daemon-reload 2>/dev/null || true
        $SUDO_PREFIX systemctl restart docker 2>/dev/null || $SUDO_PREFIX service docker restart 2>/dev/null || true
        sleep 2
    fi
}
configure_docker_mirrors

# Start and enable Docker service
$SUDO_PREFIX systemctl enable --now docker 2>/dev/null || $SUDO_PREFIX service docker start 2>/dev/null || true

# Verify Docker daemon is running
if ! $SUDO_PREFIX docker info &> /dev/null 2>&1; then
    echo -e "${YELLOW}[+] Starting Docker daemon...${NC}"
    $SUDO_PREFIX systemctl restart docker 2>/dev/null || $SUDO_PREFIX service docker restart 2>/dev/null || true
    sleep 3
fi

# Function to download and install validated Docker Compose v2 binary
install_docker_compose_v2() {
    echo -e "${BLUE}[+] Ensuring modern Docker Compose v2 is installed...${NC}"
    local RAW_ARCH
    RAW_ARCH=$(uname -m)
    local ARCH="x86_64"
    if [ "$RAW_ARCH" = "aarch64" ] || [ "$RAW_ARCH" = "arm64" ]; then
        ARCH="aarch64"
    elif [[ "$RAW_ARCH" == armv* ]]; then
        ARCH="armv7"
    fi

    # 1. Download standalone Docker Compose v2 binary with robust mirrors
    local COMPOSE_VERSION="v2.24.5"
    local URLS=(
        "https://github.com/docker/compose/releases/download/${COMPOSE_VERSION}/docker-compose-linux-${ARCH}"
        "https://ghproxy.net/https://github.com/docker/compose/releases/download/${COMPOSE_VERSION}/docker-compose-linux-${ARCH}"
        "https://mirror.ghproxy.com/https://github.com/docker/compose/releases/download/${COMPOSE_VERSION}/docker-compose-linux-${ARCH}"
        "https://gh-proxy.com/https://github.com/docker/compose/releases/download/${COMPOSE_VERSION}/docker-compose-linux-${ARCH}"
    )
    local TMP_BIN="/tmp/docker-compose-v2-bin"

    for URL in "${URLS[@]}"; do
        $SUDO_PREFIX rm -f "$TMP_BIN"
        if curl -fsSL --connect-timeout 6 --max-time 25 "$URL" -o "$TMP_BIN" 2>/dev/null && [ -s "$TMP_BIN" ]; then
            chmod +x "$TMP_BIN"
            if "$TMP_BIN" version &> /dev/null 2>&1; then
                $SUDO_PREFIX mkdir -p /usr/local/bin /usr/bin /usr/local/lib/docker/cli-plugins /usr/lib/docker/cli-plugins /usr/libexec/docker/cli-plugins ~/.docker/cli-plugins 2>/dev/null || true
                $SUDO_PREFIX cp -f "$TMP_BIN" /usr/local/bin/docker-compose
                $SUDO_PREFIX cp -f "$TMP_BIN" /usr/bin/docker-compose
                $SUDO_PREFIX chmod +x /usr/local/bin/docker-compose /usr/bin/docker-compose
                $SUDO_PREFIX cp -f "$TMP_BIN" /usr/local/lib/docker/cli-plugins/docker-compose 2>/dev/null || true
                $SUDO_PREFIX cp -f "$TMP_BIN" /usr/lib/docker/cli-plugins/docker-compose 2>/dev/null || true
                $SUDO_PREFIX cp -f "$TMP_BIN" /usr/libexec/docker/cli-plugins/docker-compose 2>/dev/null || true
                cp -f "$TMP_BIN" ~/.docker/cli-plugins/docker-compose 2>/dev/null || true
                rm -f "$TMP_BIN"
                echo -e "${GREEN}✓ Docker Compose v2 binary successfully installed.${NC}"
                return 0
            fi
        fi
    done
    rm -f "$TMP_BIN"

    # 2. Try installing docker-compose-plugin via package manager
    if command -v apt-get &> /dev/null; then
        $SUDO_PREFIX apt-get install -y docker-compose-plugin 2>/dev/null || true
    elif command -v dnf &> /dev/null; then
        $SUDO_PREFIX dnf install -y docker-compose-plugin 2>/dev/null || true
    elif command -v yum &> /dev/null; then
        $SUDO_PREFIX yum install -y docker-compose-plugin 2>/dev/null || true
    fi

    if $SUDO_PREFIX docker compose version &> /dev/null 2>&1; then
        echo -e "${GREEN}✓ Docker Compose v2 plugin is ready.${NC}"
        return 0
    fi
}

# Determine Docker Compose Command (must be modern v2)
is_compose_v2() {
    local cmd="$1"
    local ver
    ver=$($cmd version 2>&1 || true)
    if [[ "$ver" == *"v2"* ]] || [[ "$ver" == *"version 2."* ]] || [[ "$ver" == *"Docker Compose version v2"* ]] || [[ "$ver" == *"Docker Compose version 2."* ]]; then
        return 0
    fi
    return 1
}

DOCKER_COMPOSE_CMD=""
if $SUDO_PREFIX docker compose version &> /dev/null 2>&1; then
    DOCKER_COMPOSE_CMD="$SUDO_PREFIX docker compose"
elif command -v docker-compose &> /dev/null && is_compose_v2 "docker-compose"; then
    DOCKER_COMPOSE_CMD="docker-compose"
elif $SUDO_PREFIX command -v docker-compose &> /dev/null && is_compose_v2 "$SUDO_PREFIX docker-compose"; then
    DOCKER_COMPOSE_CMD="$SUDO_PREFIX docker-compose"
else
    # Install or upgrade to Compose v2
    install_docker_compose_v2
    if $SUDO_PREFIX docker compose version &> /dev/null 2>&1; then
        DOCKER_COMPOSE_CMD="$SUDO_PREFIX docker compose"
    elif command -v docker-compose &> /dev/null && is_compose_v2 "docker-compose"; then
        DOCKER_COMPOSE_CMD="docker-compose"
    elif $SUDO_PREFIX command -v docker-compose &> /dev/null && is_compose_v2 "$SUDO_PREFIX docker-compose"; then
        DOCKER_COMPOSE_CMD="$SUDO_PREFIX docker-compose"
    elif $SUDO_PREFIX command -v docker-compose &> /dev/null && $SUDO_PREFIX docker-compose version &> /dev/null 2>&1; then
        DOCKER_COMPOSE_CMD="$SUDO_PREFIX docker-compose"
    elif command -v docker-compose &> /dev/null && docker-compose version &> /dev/null 2>&1; then
        DOCKER_COMPOSE_CMD="docker-compose"
    else
        DOCKER_COMPOSE_CMD="$SUDO_PREFIX docker compose"
    fi
fi

echo -e "${GREEN}✓ Docker engine & compose ready (${DOCKER_COMPOSE_CMD}).${NC}"

# 2. Generate Self-Signed SSL Certificate
mkdir -p nginx/certs
if [ ! -f nginx/certs/fullchain.pem ] || [ ! -f nginx/certs/privkey.pem ]; then
    echo -e "${BLUE}[+] Generating self-signed SSL certificate for ${PANEL_HOST}...${NC}"
    openssl req -x509 -nodes -days 3650 -newkey rsa:2048 \
        -keyout nginx/certs/privkey.pem \
        -out nginx/certs/fullchain.pem \
        -subj "/C=US/ST=State/L=City/O=Organization/OU=IT/CN=${PANEL_HOST}" \
        -addext "subjectAltName=DNS:${PANEL_HOST},IP:${PANEL_HOST}" 2>/dev/null || \
    openssl req -x509 -nodes -days 3650 -newkey rsa:2048 \
        -keyout nginx/certs/privkey.pem \
        -out nginx/certs/fullchain.pem \
        -subj "/C=US/ST=State/L=City/O=Organization/OU=IT/CN=${PANEL_HOST}" 2>/dev/null
    echo -e "${GREEN}✓ SSL Certificate created successfully.${NC}"
fi

# 3. Create .env file
echo -e "${BLUE}[+] Configuring environment variables (.env)...${NC}"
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
RAG_REFUSAL_MESSAGE="The requested information is not available in the company knowledge base."

INITIAL_OWNER_USER=${OWNER_USER}
INITIAL_OWNER_EMAIL=${OWNER_EMAIL}
INITIAL_OWNER_PASSWORD=${OWNER_PASS}

WIDGET_ALLOWED_ORIGINS=https://${PANEL_HOST}:${PANEL_PORT},http://${PANEL_HOST}:${PANEL_PORT}
RATE_LIMIT_PER_MINUTE=60

OPENAI_API_KEY=
GEMINI_API_KEY=
EOF

echo -e "${GREEN}✓ .env configuration generated.${NC}"

# 4. Start Docker Containers
echo -e "${BLUE}[+] Building and starting Docker services with: ${DOCKER_COMPOSE_CMD}...${NC}"
$DOCKER_COMPOSE_CMD down 2>/dev/null || true

# Pre-pull external images with mirror support and retries
echo -e "${BLUE}[+] Pulling Docker images...${NC}"
$DOCKER_COMPOSE_CMD pull --ignore-pull-failures || true

echo -e "${BLUE}[+] Building latest Frontend & Backend containers (no-cache)...${NC}"
$DOCKER_COMPOSE_CMD build --no-cache frontend
$DOCKER_COMPOSE_CMD build backend worker

$DOCKER_COMPOSE_CMD up -d --force-recreate --remove-orphans

echo -e "${BLUE}[+] Waiting for backend and database services to initialize (12s)...${NC}"
sleep 12

# 5. Pull default local models into Ollama container (graceful background / retry)
echo -e "${BLUE}[+] Attempting to download local models (nomic-embed-text & qwen2.5:7b) into Ollama...${NC}"
set +e
$DOCKER_COMPOSE_CMD exec -T ollama ollama pull nomic-embed-text 2>/dev/null || true
$DOCKER_COMPOSE_CMD exec -T ollama ollama pull qwen2.5:7b 2>/dev/null || $DOCKER_COMPOSE_CMD exec -T ollama ollama pull llama3.2:3b 2>/dev/null || true
set -e

# 6. Seed initial Admin User
echo -e "${BLUE}[+] Initializing database schema and Admin user...${NC}"
$DOCKER_COMPOSE_CMD exec -T backend python -m app.db.seed || true

echo ""
echo -e "${GREEN}${BOLD}================================================================================${NC}"
echo -e "${GREEN}${BOLD}  FAQBot v1.2.0 Platform has been successfully deployed!${NC}"
echo -e "${GREEN}${BOLD}================================================================================${NC}"
echo ""
echo -e "Access your Admin Panel at:"
echo -e "  ${CYAN}${BOLD}https://${PANEL_HOST}:${PANEL_PORT}${NC}"
echo ""
echo -e "${YELLOW}Notice: If you previously opened the panel, please do a Hard Refresh (Ctrl + F5 or Cmd + Shift + R) in your browser.${NC}"
echo ""
echo -e "Administrator Credentials:"
echo -e "  Username : ${BOLD}${OWNER_USER}${NC}"
echo -e "  Password : ${BOLD}${OWNER_PASS}${NC}"
echo ""
echo -e "Embeddable Chat Widget Snippet:"
echo -e "  ${YELLOW}<script src=\"https://${PANEL_HOST}:${PANEL_PORT}/widget.js\"></script>${NC}"
echo ""
echo -e "Model Management & Ollama:"
echo -e "  If models did not finish downloading due to network timeout, you can download"
echo -e "  them anytime directly from the Web Admin Panel (Settings -> Providers) or run:"
echo -e "  ${CYAN}${DOCKER_COMPOSE_CMD} exec -it ollama ollama pull nomic-embed-text${NC}"
echo -e "  ${CYAN}${DOCKER_COMPOSE_CMD} exec -it ollama ollama pull qwen2.5:7b${NC}"
echo ""
echo -e "Useful Commands:"
echo -e "  View logs        : ${CYAN}${DOCKER_COMPOSE_CMD} logs -f${NC}"
echo -e "  Restart services : ${CYAN}${DOCKER_COMPOSE_CMD} restart${NC}"
echo -e "  Stop services    : ${CYAN}${DOCKER_COMPOSE_CMD} down${NC}"
echo ""
