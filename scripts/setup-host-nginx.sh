#!/usr/bin/env bash
set -euo pipefail

if [ "$(id -u)" -ne 0 ]; then
  echo "Run with sudo: sudo ./scripts/setup-host-nginx.sh <domain> <email> [upstream_port] [webhook_port]" >&2
  echo "Example: sudo ./scripts/setup-host-nginx.sh smackgym.com admin@smackgym.com 8086 9002" >&2
  exit 1
fi

if [ "$#" -lt 2 ]; then
  echo "Usage: sudo ./scripts/setup-host-nginx.sh <domain> <email> [upstream_port] [webhook_port]" >&2
  exit 1
fi

PRIMARY_DOMAIN="$1"
EMAIL="$2"
UPSTREAM_PORT="${3:-8086}"
WEBHOOK_PORT="${4:-9002}"

if ! printf '%s' "${PRIMARY_DOMAIN}" | grep -Eq '^[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?(\.[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?)+$'; then
  echo "ERROR: Invalid domain name '${PRIMARY_DOMAIN}'." >&2
  exit 1
fi

if ! printf '%s' "${UPSTREAM_PORT}" | grep -Eq '^[0-9]+$' || ! printf '%s' "${WEBHOOK_PORT}" | grep -Eq '^[0-9]+$'; then
  echo "ERROR: Ports must be numeric." >&2
  exit 1
fi

WWW_DOMAIN=""
SERVER_NAMES="${PRIMARY_DOMAIN}"
if ! printf '%s' "${PRIMARY_DOMAIN}" | grep -q '^www\.'; then
  WWW_DOMAIN="www.${PRIMARY_DOMAIN}"
  SERVER_NAMES="${PRIMARY_DOMAIN} ${WWW_DOMAIN}"
fi

AVAILABLE_CONF="/etc/nginx/sites-available/${PRIMARY_DOMAIN}"
ENABLED_LINK="/etc/nginx/sites-enabled/${PRIMARY_DOMAIN}"
BACKUP_CONF=""
CREATED_LINK=0

restore_on_error() {
  if [ -n "${BACKUP_CONF}" ] && [ -f "${BACKUP_CONF}" ]; then
    cp "${BACKUP_CONF}" "${AVAILABLE_CONF}"
    rm -f "${BACKUP_CONF}"
  elif [ "${CREATED_LINK}" -eq 1 ]; then
    rm -f "${ENABLED_LINK}" "${AVAILABLE_CONF}"
  fi
}

if [ -f "${AVAILABLE_CONF}" ]; then
  BACKUP_CONF="$(mktemp "/tmp/nginx-${PRIMARY_DOMAIN}.XXXXXX.bak")"
  cp "${AVAILABLE_CONF}" "${BACKUP_CONF}"
fi

write_http_only_conf() {
  cat > "${AVAILABLE_CONF}" <<EOF
server {
    listen 80;
    listen [::]:80;
    server_name ${SERVER_NAMES};

    client_max_body_size 1m;

    location = /hooks/deploy {
        proxy_pass http://127.0.0.1:${WEBHOOK_PORT};
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_connect_timeout 5s;
        proxy_send_timeout 15s;
        proxy_read_timeout 15s;
    }

    location / {
        proxy_pass http://127.0.0.1:${UPSTREAM_PORT};
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_set_header X-Forwarded-Host \$host;
        proxy_read_timeout 60s;
    }
}
EOF
}

write_full_https_conf() {
  local cert_dir="/etc/letsencrypt/live/${PRIMARY_DOMAIN}"
  local ssl_includes=""
  if [ -f "/etc/letsencrypt/options-ssl-nginx.conf" ]; then
    ssl_includes="${ssl_includes}    include /etc/letsencrypt/options-ssl-nginx.conf;\n"
  fi
  if [ -f "/etc/letsencrypt/ssl-dhparams.pem" ]; then
    ssl_includes="${ssl_includes}    ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;\n"
  fi

  cat > "${AVAILABLE_CONF}" <<EOF
server {
    listen 80;
    listen [::]:80;
    server_name ${SERVER_NAMES};
    return 301 https://${PRIMARY_DOMAIN}\$request_uri;
}
EOF

  if [ -n "${WWW_DOMAIN}" ]; then
    cat >> "${AVAILABLE_CONF}" <<EOF

server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name ${WWW_DOMAIN};

    ssl_certificate ${cert_dir}/fullchain.pem;
    ssl_certificate_key ${cert_dir}/privkey.pem;
$(printf '%b' "${ssl_includes}")
    return 301 https://${PRIMARY_DOMAIN}\$request_uri;
}
EOF
  fi

  cat >> "${AVAILABLE_CONF}" <<EOF

server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name ${PRIMARY_DOMAIN};

    ssl_certificate ${cert_dir}/fullchain.pem;
    ssl_certificate_key ${cert_dir}/privkey.pem;
$(printf '%b' "${ssl_includes}")
    client_max_body_size 1m;

    location = /hooks/deploy {
        proxy_pass http://127.0.0.1:${WEBHOOK_PORT};
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_connect_timeout 5s;
        proxy_send_timeout 15s;
        proxy_read_timeout 15s;
    }

    location / {
        proxy_pass http://127.0.0.1:${UPSTREAM_PORT};
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_set_header X-Forwarded-Host \$host;
        proxy_read_timeout 60s;
    }
}
EOF
}

CERT_FULLCHAIN="/etc/letsencrypt/live/${PRIMARY_DOMAIN}/fullchain.pem"
CERT_PRIVKEY="/etc/letsencrypt/live/${PRIMARY_DOMAIN}/privkey.pem"

if [ ! -e "${ENABLED_LINK}" ]; then
  CREATED_LINK=1
fi

trap restore_on_error ERR

echo "[1/3] Writing isolated Nginx site config (${AVAILABLE_CONF}) without touching existing sites..."
write_http_only_conf
ln -sfn "${AVAILABLE_CONF}" "${ENABLED_LINK}"
nginx -t
systemctl reload nginx

if [ -f "${CERT_FULLCHAIN}" ] && [ -f "${CERT_PRIVKEY}" ]; then
  echo "[2/3] Reusing existing Let's Encrypt certificate for ${PRIMARY_DOMAIN}..."
else
  echo "[2/3] Requesting Let's Encrypt SSL certificate via Certbot for: ${SERVER_NAMES}..."
  if [ -n "${WWW_DOMAIN}" ]; then
    certbot certonly --nginx --non-interactive --agree-tos -m "${EMAIL}" -d "${PRIMARY_DOMAIN}" -d "${WWW_DOMAIN}"
  else
    certbot certonly --nginx --non-interactive --agree-tos -m "${EMAIL}" -d "${PRIMARY_DOMAIN}"
  fi
fi

echo "[3/3] Enabling canonical HTTPS virtual host for ${PRIMARY_DOMAIN}..."
write_full_https_conf
nginx -t
systemctl reload nginx

trap - ERR
if [ -n "${BACKUP_CONF}" ]; then
  rm -f "${BACKUP_CONF}"
fi

echo "Done! https://${PRIMARY_DOMAIN} -> http://127.0.0.1:${UPSTREAM_PORT} (webhook -> 127.0.0.1:${WEBHOOK_PORT})."
