# SMACKGYM Pre-Booking Waitlist — GitHub to VPS Docker Deployment Guide

This repository runs as a production **Docker Compose + Nginx + Express API** stack. By default, [docker-compose.yml](./docker-compose.yml) binds `smackgym-nginx` to **`127.0.0.1:8086`** (localhost-only) so host Nginx can route multiple domains (such as `smackgym.com` alongside other VPS sites) on ports `80` / `443` with **zero port conflicts or changes to sibling sites**.

*(For a dedicated single-site VPS with no host Nginx, use [docker-compose.standalone.yml](./docker-compose.standalone.yml) alongside [docker-compose.yml](./docker-compose.yml).)*

---

## 1. VPS Prerequisites (Ubuntu / Debian)

Ensure Docker Engine, Docker Compose v2, Git, Python 3, Nginx, Certbot, and UFW (`22`, `80`, `443`) are installed:

```bash
sudo apt update && sudo apt install -y ca-certificates curl git python3 nginx certbot python3-certbot-nginx ufw
```

---

## 2. Database Access

- If using **MongoDB Atlas**, add your VPS public IPv4 (`curl -4 ifconfig.me`) in **MongoDB Atlas -> Security -> Network Access**.
- If using VPS-hosted MongoDB, set `MONGODB_URI` in `server/.env` accordingly (`172.17.0.1` / VPS IP if accessed from inside Docker).

---

## 3. Point Your Domain (DNS `A` Record) to the VPS

Create `A` records pointing `@` (`smackgym.com`) and `www` (`www.smackgym.com`) to your VPS IPv4 address (`87.106.110.91`), or proxy them via Cloudflare (**Full** / **Full (strict)** SSL).

---

## 4. Clone & Configure `server/.env`

```bash
git clone https://github.com/Bishal136/PreBookingSmackGym.git
cd PreBookingSmackGym
cp server/.env.example server/.env
```

Edit `server/.env` (`nano server/.env`):
- `CLIENT_ORIGIN=https://smackgym.com,https://www.smackgym.com`
- `DOMAIN_NAME=smackgym.com www.smackgym.com`
- `NGINX_HTTP_BIND=127.0.0.1:8086`
- `WEBHOOK_PORT=9002` *(avoids port `9000` / `9001` collisions with sibling apps)*
- `COOKIE_SECURE=auto` *(respects `X-Forwarded-Proto: https` forwarded from host Nginx)*
- `MONGODB_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` (random 64-char hex via `openssl rand -hex 32`), and `GOOGLE_CALLBACK_URL=https://smackgym.com/api/v1/auth/google/callback`

---

## 5. Start Docker Containers (`127.0.0.1:8086`)

```bash
docker compose --env-file server/.env up -d --build
docker compose --env-file server/.env ps
curl -s http://127.0.0.1:8086/nginx-health
curl -s http://127.0.0.1:8086/api/v1/health
```

Expected `/api/v1/health`:
```json
{"success":true,"status":"ok","dbState":"connected"}
```

---

## 6. Create Staff Admin Account in Production

```bash
docker compose --env-file server/.env exec api npm run create:admin:prod -- \
  --email "admin@smackgym.com" \
  --password "UseAStrong12PlusCharPassword!" \
  --name "SMACKGYM Admin" \
  --role super_admin
```

---

## 7. Expose `smackgym.com` via Host Nginx + Free Let's Encrypt SSL

> [!IMPORTANT]
> On a multi-site VPS, never let requests for `smackgym.com` fall back to the first virtual host alphabetically in `/etc/nginx/sites-enabled/`. Creating an isolated site file `/etc/nginx/sites-available/smackgym.com` fixes `smackgym.com` routing without editing any other website's config.

```bash
chmod +x scripts/setup-host-nginx.sh
sudo ./scripts/setup-host-nginx.sh smackgym.com your@email.com 8086 9002
```

This creates `/etc/nginx/sites-available/smackgym.com`, obtains `/etc/letsencrypt/live/smackgym.com/` certificates via Certbot, enables canonical HTTPS (`www.smackgym.com` -> `https://smackgym.com`), proxies `/` to `127.0.0.1:8086` and `/hooks/deploy` to `127.0.0.1:9002`, and leaves all other `/etc/nginx/sites-available/*` files untouched.

---

## 8. Auto-Deploy via GitHub Webhook (`git push` -> Live VPS)

Install the host `systemd` webhook listener on port `9002`:

```bash
chmod +x scripts/install-webhook.sh
sudo ./scripts/install-webhook.sh main 9002
```

In GitHub -> **Settings -> Webhooks -> Add webhook**:
- **Payload URL:** `https://smackgym.com/hooks/deploy`
- **Content type:** `application/json`
- **Secret:** paste `GITHUB_WEBHOOK_SECRET` from `.env.webhook`
- **Which events:** `Just the push event`

Check webhook or container logs anytime:
```bash
sudo journalctl -u smackgym-webhook -f
docker compose --env-file server/.env logs -f --tail=100 api nginx
```
