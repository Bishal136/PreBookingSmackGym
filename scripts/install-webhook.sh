#!/usr/bin/env bash
set -euo pipefail

if [ "$(id -u)" -ne 0 ]; then
  echo "Run with sudo: sudo ./scripts/install-webhook.sh [branch] [port]" >&2
  exit 1
fi

if ! command -v python3 >/dev/null 2>&1; then
  echo "ERROR: python3 is required on the VPS host (apt install -y python3)." >&2
  exit 1
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
REPO_OWNER="${SUDO_USER:-$(stat -c '%U' "${REPO_DIR}")}"
DEPLOY_BRANCH="${1:-main}"
WEBHOOK_PORT="${2:-9002}"
ENV_FILE="${REPO_DIR}/.env.webhook"
SERVICE_PATH="/etc/systemd/system/smackgym-webhook.service"

chmod +x "${REPO_DIR}/scripts/deploy.sh" "${REPO_DIR}/scripts/github-webhook.py"

if [ -f "${ENV_FILE}" ]; then
  echo "[1/4] Reusing existing ${ENV_FILE}"
  WEBHOOK_SECRET="$(grep -E '^GITHUB_WEBHOOK_SECRET=' "${ENV_FILE}" | cut -d'=' -f2- || true)"
  WEBHOOK_PORT="$(grep -E '^WEBHOOK_PORT=' "${ENV_FILE}" | cut -d'=' -f2- || echo "${WEBHOOK_PORT}")"
else
  WEBHOOK_SECRET="$(openssl rand -hex 32)"
  umask 077
  cat > "${ENV_FILE}" <<EOF
GITHUB_WEBHOOK_SECRET=${WEBHOOK_SECRET}
DEPLOY_BRANCH=${DEPLOY_BRANCH}
WEBHOOK_BIND_HOST=0.0.0.0
WEBHOOK_PORT=${WEBHOOK_PORT}
WEBHOOK_PATH=/hooks/deploy
EOF
  chown "${REPO_OWNER}:${REPO_OWNER}" "${ENV_FILE}"
  chmod 600 "${ENV_FILE}"
  echo "[1/4] Generated webhook secret in ${ENV_FILE} (port ${WEBHOOK_PORT})"
fi

echo "[2/4] Installing systemd service (${SERVICE_PATH}) as user '${REPO_OWNER}'..."
cat > "${SERVICE_PATH}" <<EOF
[Unit]
Description=SMACKGYM GitHub Webhook Auto-Deploy Listener
After=network.target docker.service
Requires=docker.service

[Service]
Type=simple
User=${REPO_OWNER}
WorkingDirectory=${REPO_DIR}
EnvironmentFile=${ENV_FILE}
ExecStart=/usr/bin/python3 ${REPO_DIR}/scripts/github-webhook.py
Restart=always
RestartSec=5
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
EOF

echo "[3/4] Allowing Docker bridge access to webhook port ${WEBHOOK_PORT} (if UFW is active)..."
if command -v ufw >/dev/null 2>&1 && ufw status | grep -q "Status: active"; then
  ufw allow from 172.16.0.0/12 to any port "${WEBHOOK_PORT}" proto tcp comment 'SMACKGYM Docker Nginx to webhook' >/dev/null
fi

echo "[4/4] Enabling and starting smackgym-webhook.service..."
systemctl daemon-reload
systemctl enable smackgym-webhook.service
systemctl restart smackgym-webhook.service
systemctl status smackgym-webhook.service --no-pager --lines=5

echo ""
echo "GitHub Webhook Secret (saved in ${ENV_FILE}):"
echo "  ${WEBHOOK_SECRET}"
echo "Configure in GitHub -> Settings -> Webhooks -> Add webhook:"
echo "  Payload URL: https://YOUR_DOMAIN/hooks/deploy"
echo "  Content type: application/json"
echo "  Event: Just the push event"
