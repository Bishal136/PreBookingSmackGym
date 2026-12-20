#!/bin/sh
set -eu

# Trim outer whitespace and collapse internal spacing for multi-host server_name
DOMAIN_VALUE="$(printf '%s' "${DOMAIN_NAME:-}" | awk '{$1=$1; print}')"
export WEBHOOK_PORT="${WEBHOOK_PORT:-9002}"

if [ -z "$DOMAIN_VALUE" ] || [ "$DOMAIN_VALUE" = "_" ]; then
  export NGINX_SERVER_NAME="_"
  export SSL_CERT_NAME="${SSL_CERT_NAME:-}"
else
  export NGINX_SERVER_NAME="$DOMAIN_VALUE"
  set -- $DOMAIN_VALUE
  export SSL_CERT_NAME="${SSL_CERT_NAME:-$1}"
fi

ENABLE_HTTPS="${ENABLE_HTTPS:-auto}"
TEMPLATE="/etc/nginx/smackgym-templates/http.conf.template"

if [ "$ENABLE_HTTPS" != "false" ] && [ -n "${SSL_CERT_NAME:-}" ]; then
  CERT_DIR="/etc/letsencrypt/live/${SSL_CERT_NAME}"
  if [ -f "${CERT_DIR}/fullchain.pem" ] && [ -f "${CERT_DIR}/privkey.pem" ]; then
    TEMPLATE="/etc/nginx/smackgym-templates/https.conf.template"
  elif [ "$ENABLE_HTTPS" = "true" ]; then
    echo "ERROR: ENABLE_HTTPS=true but TLS cert not found at ${CERT_DIR}" >&2
    exit 1
  fi
fi

if [ "$TEMPLATE" = "/etc/nginx/smackgym-templates/https.conf.template" ]; then
  envsubst '$NGINX_SERVER_NAME $SSL_CERT_NAME $WEBHOOK_PORT' < "$TEMPLATE" > /etc/nginx/conf.d/default.conf
  echo "[nginx] Starting with HTTPS enabled for ${NGINX_SERVER_NAME} (cert: ${SSL_CERT_NAME})"
else
  envsubst '$NGINX_SERVER_NAME $WEBHOOK_PORT' < "$TEMPLATE" > /etc/nginx/conf.d/default.conf
  echo "[nginx] Starting in HTTP mode on port 80 (server_name: ${NGINX_SERVER_NAME})"
fi

nginx -t
exec nginx -g 'daemon off;'
