# SMACKGYM Pre-Booking Waitlist — GitHub to VPS Docker Deployment Guide

This repository runs as a production **Docker Compose + Nginx + Express API** stack backed by **MongoDB Atlas**. Only **Nginx (`80` / `443`)** is exposed to the public internet; the Node.js API (`5000`) runs inside a private Docker network (`smackgym_internal`).

---

## 1. VPS Prerequisites (Ubuntu / Debian)

SSH into your VPS and install Docker Engine, Docker Compose v2, Git, Python 3 (for the GitHub webhook receiver), and UFW firewall:

```bash
sudo apt update && sudo apt install -y ca-certificates curl git python3 ufw

# Install official Docker Engine + Compose plugin
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker "$USER"
newgrp docker

# Verify installation
docker --version
docker compose version

# Configure firewall (OpenSSH, HTTP 80, HTTPS 443)
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw --force enable
sudo ufw status
```

---

## 2. Whitelist VPS IP in MongoDB Atlas

Find your VPS public IPv4 address:

```bash
curl -4 ifconfig.me
```

In **MongoDB Atlas -> Security -> Network Access -> Add IP Address**, add that VPS IPv4 address. Without this step, the `api` container stays unhealthy at boot because Atlas rejects connections from unknown IPs.

---

## 3. Point Your Domain (DNS `A` Record) to the VPS

In your domain registrar / DNS dashboard (Namecheap, Cloudflare, GoDaddy, Route53, etc.), create an **`A` record**:

| Type | Host / Name | Value / Target | TTL |
| --- | --- | --- | --- |
| `A` | `@` (or subdomain, e.g. `waitlist`) | `YOUR_VPS_IP` | Auto / 300s |

Verify DNS points to your VPS before issuing SSL:

```bash
dig +short yourdomain.com
# Should print YOUR_VPS_IP
```

> [!NOTE]
> If you use **Cloudflare**, set the proxy status to **DNS only (grey cloud)** while issuing the initial Let's Encrypt certificate in Step 7 so ACME HTTP-01 validation hits Nginx directly. Afterwards, if you enable Cloudflare proxy (orange cloud), always set Cloudflare SSL/TLS mode to **Full (strict)**.

---

## 4. Clone from GitHub & Configure `server/.env`

```bash
git clone https://github.com/Bishal136/PreBookingSmackGym.git
cd PreBookingSmackGym
cp server/.env.example server/.env
```

Generate two strong 64-character hex secrets for JWT signing:

```bash
openssl rand -hex 32
openssl rand -hex 32
```

Edit `server/.env` (`nano server/.env`) and set:
- `DOMAIN_NAME=yourdomain.com` *(if also supporting `www`, write `yourdomain.com www.yourdomain.com`)*
- `CLIENT_ORIGIN=https://yourdomain.com` *(or `http://YOUR_VPS_IP` temporarily if testing before DNS)*
- `COOKIE_SECURE=auto` — automatically sets `Secure` on cookies once Nginx proxies HTTPS
- `MONGODB_URI` — your MongoDB Atlas `mongodb+srv://...` connection string
- `JWT_ACCESS_SECRET` & `JWT_REFRESH_SECRET` — the two random 64-char hex strings generated above
- `EMAIL_FROM`, `RESEND_API_KEY`, and optional `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` / `GOOGLE_CALLBACK_URL=https://yourdomain.com/api/v1/auth/google/callback`

---

## 5. Build & Launch Containers (Initial HTTP Port 80 Boot)

Start the stack:

```bash
docker compose --env-file server/.env up -d --build
docker compose --env-file server/.env ps
```

Even with `DOMAIN_NAME=yourdomain.com` set in `server/.env`, Nginx checks if SSL certificates exist first; on initial boot it safely listens on port **80 (HTTP)** so Let's Encrypt ACME verification succeeds without startup errors.

Confirm both services are `healthy`:

```bash
curl -s http://127.0.0.1/nginx-health
curl -s http://127.0.0.1/api/v1/health
```

Expected `/api/v1/health` response:
```json
{"success":true,"status":"ok","dbState":"connected"}
```

---

## 6. Create Staff Admin Account in Production

Because `tsx` is excluded from the production Node image, run the compiled production admin CLI inside the running `api` container:

```bash
docker compose exec api npm run create:admin:prod -- \
  --email "admin@yourdomain.com" \
  --password "UseAStrong12PlusCharPassword!" \
  --name "SMACKGYM Admin" \
  --role super_admin
```

---

## 7. Issue Free Let's Encrypt SSL Certificate & Enable HTTPS

You do **not** need to buy an SSL certificate separately—only your domain's `A` record pointing to the VPS (Step 3) is required.

Run the SSL bootstrap script with `<domain>` as the first argument and `<your-email>` as the second argument (Let's Encrypt uses your email solely for certificate expiration/security alerts):

```bash
chmod +x scripts/init-ssl.sh
./scripts/init-ssl.sh yourdomain.com your@email.com
```

*(If serving `www` too, append it as a third argument: `./scripts/init-ssl.sh yourdomain.com your@email.com www.yourdomain.com`.)*

What this script does automatically:
1. Uses Certbot (`--webroot`) via `http://yourdomain.com/.well-known/acme-challenge/` to verify domain ownership.
2. Stores the free TLS certificate in `./certbot/conf/live/yourdomain.com/`.
3. Recreates `nginx` & `api` containers so Nginx switches to `https.conf.template` (HTTP `:80` redirects to HTTPS `:443`, TLS 1.2/1.3 + HSTS active).

Your live site is now open at `https://yourdomain.com` and admin panel at `https://yourdomain.com/admin/login`.

### Automatic SSL Certificate Renewal (Cron)

Add a twice-daily check (`crontab -e`):

```cron
15 3,15 * * * cd /home/ubuntu/PreBookingSmackGym && docker compose --env-file server/.env --profile ssl run --rm --entrypoint certbot certbot renew --quiet && docker compose --env-file server/.env exec -T nginx nginx -s reload
```

*(Replace `/home/ubuntu/PreBookingSmackGym` with your actual cloned directory path.)*

---

## 8. Auto-Deploy via GitHub Webhook (`git push` -> Live VPS)

For security, the `smackgym-api` container never has access to `/var/run/docker.sock`. Instead, a lightweight zero-dependency Python 3 listener ([scripts/github-webhook.py](./scripts/github-webhook.py)) runs on the VPS host (`systemd`), verifies GitHub's `X-Hub-Signature-256` HMAC secret, rejects any non-private/non-Docker-bridge TCP source IP, and runs [scripts/deploy.sh](./scripts/deploy.sh) safely with `flock`.

Nginx proxies `POST https://yourdomain.com/hooks/deploy` -> `http://host.docker.internal:9000` so you do **not** open port `9000` to the public internet.

### Step A: Install & Start the Webhook Service on the VPS

From your cloned repository directory:

```bash
sudo ./scripts/install-webhook.sh main
```

This installer:
1. Generates a random 64-char `GITHUB_WEBHOOK_SECRET` in `.env.webhook` (`chmod 600`, git-ignored).
2. Allows only Docker's private bridge subnet (`172.16.0.0/12`) to reach host port `9000` in UFW if UFW is active.
3. Installs and starts `smackgym-webhook.service` as your non-root repo user and prints your webhook secret.

*(Make sure `git pull` on the VPS works non-interactively: if the repo is public, HTTPS `git clone` works out of the box; if private, use a GitHub Deploy Key via SSH URL `git@github.com:...`.)*

### Step B: Configure the Webhook in GitHub

In your GitHub repository -> **Settings -> Webhooks -> Add webhook**:
- **Payload URL:** `https://yourdomain.com/hooks/deploy`
- **Content type:** `application/json`
- **Secret:** paste the `GITHUB_WEBHOOK_SECRET` printed by `install-webhook.sh`
- **SSL verification:** `Enable SSL verification`
- **Which events would you like to trigger this webhook?:** `Just the push event`
- Click **Add webhook** (GitHub sends a `ping` event and receives `200 {"success": true, "message": "pong"}`).

Whenever you push to `main`, GitHub triggers `POST /hooks/deploy`, receives `202 Accepted`, and [scripts/deploy.sh](./scripts/deploy.sh) runs `git pull --ff-only`, `docker compose up -d --build --remove-orphans`, and `docker image prune -f`.

### Inspect Auto-Deploy Logs or Manual Deploy

```bash
# Watch webhook & deployment logs
sudo journalctl -u smackgym-webhook -f

# Manual deploy fallback anytime
./scripts/deploy.sh
```

---

## 9. Quick Troubleshooting

- **Containers / logs:**
  ```bash
  docker compose ps
  docker compose logs -f --tail=100 api nginx
  ```
- **API stuck `unhealthy`:** Run `docker compose logs api` — usually VPS public IPv4 is missing in MongoDB Atlas Network Access or `MONGODB_URI` is invalid.
- **GitHub Webhook returns `502` or `504` from Nginx:** Ensure `smackgym-webhook.service` is running (`sudo systemctl status smackgym-webhook`) and UFW allows Docker's bridge (`sudo ufw allow from 172.16.0.0/12 to any port 9000 proto tcp`).
- **Admin login redirects back to `/admin/login`:** Verify `CLIENT_ORIGIN` in `server/.env` matches your exact browser origin (`https://yourdomain.com`), keep `COOKIE_SECURE=auto`, and run `docker compose --env-file server/.env up -d --force-recreate api`.
