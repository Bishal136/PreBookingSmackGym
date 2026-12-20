#!/usr/bin/env bash
set -euo pipefail

# Standalone VPS SSL bootstrap (for single-app VPS without host Nginx).
# On a shared VPS running host Nginx (e.g. alongside other sites), use:
#   sudo ./scripts/setup-host-nginx.sh <domain> <email>

if [ "$#" -lt 2 ]; then
  echo "Usage: ./scripts/init-ssl.sh <domain> <email> [--staging] [extra-domain ...]"
  echo "Example: ./scripts/init-ssl.sh waitlist.smackgym.co.uk admin@smackgym.co.uk"
  exit 1
fi

PRIMARY_DOMAIN="$1"
EMAIL="$2"
shift 2

STAGING_FLAG=""
EXTRA_DOMAINS=()

for arg in "$@"; do
  if [ "$arg" = "--staging" ]; then
    STAGING_FLAG="--staging"
  else
    EXTRA_DOMAINS+=("-d" "$arg")
  fi
done

if [ ! -f "server/.env" ]; then
  echo "ERROR: server/.env file not found. Run 'cp server/.env.example server/.env' and configure it first." >&2
  exit 1
fi

COMPOSE="docker compose --env-file server/.env -f docker-compose.yml -f docker-compose.standalone.yml"
mkdir -p certbot/www certbot/conf

echo "[1/4] Ensuring standalone Nginx container is up to serve HTTP ACME challenges..."
${COMPOSE} up -d api nginx

echo "[2/4] Requesting Let's Encrypt TLS certificate for ${PRIMARY_DOMAIN}..."
${COMPOSE} --profile ssl run --rm --entrypoint certbot certbot certonly \
  --webroot \
  -w /var/www/certbot \
  ${STAGING_FLAG} \
  --email "${EMAIL}" \
  --agree-tos \
  --no-eff-email \
  --keep-until-expiring \
  -d "${PRIMARY_DOMAIN}" \
  "${EXTRA_DOMAINS[@]}"

echo "[3/4] Recreating Nginx & API containers to load HTTPS configuration..."
${COMPOSE} up -d --force-recreate api nginx

echo "[4/4] SSL certificate issued for ${PRIMARY_DOMAIN}!"
echo "Make sure server/.env has:"
echo "  DOMAIN_NAME=${PRIMARY_DOMAIN}"
echo "  CLIENT_ORIGIN=https://${PRIMARY_DOMAIN}"
echo "  COOKIE_SECURE=auto"
echo "If you edited server/.env just now, run: ${COMPOSE} up -d --force-recreate api nginx"
