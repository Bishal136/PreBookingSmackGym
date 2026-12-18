#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
BRANCH="${DEPLOY_BRANCH:-main}"
LOCK_FILE="${DEPLOY_LOCK_FILE:-/tmp/smackgym-deploy.lock}"

cd "${REPO_DIR}"

if [ ! -f "server/.env" ]; then
  echo "[deploy] ERROR: ${REPO_DIR}/server/.env not found. Create it from server/.env.example first." >&2
  exit 1
fi

exec 9>"${LOCK_FILE}"
echo "[deploy] Waiting for deploy lock (${LOCK_FILE})..."
if ! flock -w 300 9; then
  echo "[deploy] ERROR: Timed out waiting for active deployment lock." >&2
  exit 1
fi

echo "[deploy] $(date -u +%Y-%m-%dT%H:%M:%SZ) Starting deployment for branch '${BRANCH}'"
git fetch origin "${BRANCH}"
git pull --ff-only origin "${BRANCH}"

echo "[deploy] Rebuilding and restarting containers..."
docker compose --env-file server/.env up -d --build --remove-orphans

echo "[deploy] Cleaning unused dangling Docker images..."
docker image prune -f >/dev/null 2>&1 || true

echo "[deploy] $(date -u +%Y-%m-%dT%H:%M:%SZ) Deployment complete."
