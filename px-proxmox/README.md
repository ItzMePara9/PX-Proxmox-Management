# PX Proxmox Management Panel

A self-hosted control panel for managing **Proxmox VE** clusters, **KVM virtual machines**, and **LXC containers** with real-time telemetry, browser-based consoles, role-based access control, social OAuth2 sign-in, and scoped REST API management.

## Features

- **Datacenter & Fleet Management:** Multi-node Proxmox VE connectivity, live CPU/RAM/disk/network telemetry over Socket.IO, cluster task tracking, and VM/CT lifecycle controls (start, stop, restart, shutdown, suspend, renew, reinstall).
- **Provisioning & Templates:** Create and assign KVM virtual machines and LXC containers from templates and IP pools.
- **Browser Consoles:** Integrated **noVNC** graphical console and **xterm.js** terminal bridge with single-use session tickets, same-origin checks, and live session validation.
- **Authentication & Access Control:**
  - Bcrypt password hashing (cost 12) and server-side SQLite sessions with `HttpOnly` cookies, CSRF tokens, and Origin verification.
  - Optional **Google** and **GitHub** OAuth 2.0 sign-in (PKCE S256 for Google, single-use browser-bound `state` cookie, verified-email enforcement, and encrypted secret storage).
  - Optional **Discord OAuth2 & 2FA** with 6-digit codes and one-time backup recovery codes.
  - First-run admin setup flow locked permanently after initial administrator creation.
- **Scoped REST API:** Bearer / `X-API-Key` authentication with SHA-256 hashed storage, IP allowlists, per-key rate limits, expiration dates, and fine-grained scopes.
- **Audit Logging & Security Hardening:** Helmet CSP headers, sensitive file/path traversal blocking, validated image uploads (magic-byte checks, strict SVG sanitization, resolved-path confinement), restrictive data directory permissions, and audit trails.

## Tech Stack

- **Backend:** Node.js, Express, Socket.IO, `ws`, `better-sqlite3`, `connect-sqlite3`, `helmet`, `express-rate-limit`, `axios`, `bcryptjs`
- **Frontend:** Server-rendered EJS views, Plus Jakarta Sans typography, xterm.js, noVNC

## Installation & Production Deployment

### 1. Prerequisites

- Node.js 20+ (LTS recommended)
- A reachable Proxmox VE host with an API token (role `PVEVMAdmin` or required scoped privileges)
- HTTPS termination via a reverse proxy (Nginx, Caddy, or Cloudflare) for production

### 2. Install Dependencies

```bash
cd px-proxmox
npm install --omit=dev
```

### 3. Configure Environment Variables

Copy `.env.example` from the project root and populate strong, unique secrets:

```bash
openssl rand -hex 32   # Use for SESSION_SECRET
openssl rand -hex 32   # Use for ENCRYPTION_KEY
```

Key environment variables:

| Variable | Description | Default |
|---|---|---|
| `PORT` | HTTP port to bind | `3000` |
| `HOST` | Interface to bind | `0.0.0.0` |
| `NODE_ENV` | Runtime mode (`production` recommended) | `production` |
| `APP_URL` | Public HTTPS origin (used for OAuth callbacks) | — |
| `TRUST_PROXY` | Reverse-proxy hop count | `1` |
| `DB_PATH` | SQLite database file path | `./data/px-proxmox.sqlite` |
| `SESSION_SECRET` | Random secret (32+ chars) for signing sessions | *required* |
| `ENCRYPTION_KEY` | Random key (32+ chars) for AES-256-GCM DB encryption | *required* |
| `COOKIE_SECURE` | Send session cookies only over HTTPS (`true` in prod) | `auto` (in prod) |
| `COOKIE_SAMESITE` | Cookie SameSite policy (`lax` recommended standalone) | `lax` |
| `ALLOW_FRAME_EMBED` | Allow iframe embedding (`false` recommended in prod) | `false` |
| `ALLOWED_ORIGINS` | Comma-separated extra allowed origins | — |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Optional Google OAuth2 credentials | — |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | Optional GitHub OAuth2 credentials | — |
| `DISCORD_BOT_TOKEN` / `DISCORD_CLIENT_ID` / `DISCORD_CLIENT_SECRET` / `DISCORD_REDIRECT_URI` | Optional Discord 2FA & linking | — |
| `PANEL_VERSION_URL` | Optional HTTPS `github.com` / `raw.githubusercontent.com` version file URL | disabled |

### 4. File Permissions & Start

Lock down environment files and data storage before starting:

```bash
chmod 600 .env
mkdir -p px-proxmox/data
chmod 700 px-proxmox/data
chmod 600 px-proxmox/data/*.sqlite 2>/dev/null || true

cd px-proxmox
NODE_ENV=production node app.js
```

On first launch, navigate to `/setup` to create the initial administrator account (setup locks permanently once created).

### 5. REST API Authentication

Authenticate automated clients using either header:

```http
Authorization: Bearer px_live_YOUR_SECRET_KEY
```

or

```http
X-API-Key: px_live_YOUR_SECRET_KEY
```

Do not pass API keys in URL query strings, as query parameters may be logged by proxies and browsers.

### 6. Social Login Callback URLs

When enabling Google or GitHub OAuth2 (via environment variables or **Admin → Platform Settings → Social Logins**), register the following callback URI with your provider:

```text
https://<your-domain>/auth/callback
```

### 7. Backups

Back up the SQLite database (`DB_PATH`), `data/uploads/`, and your `.env` secrets (`ENCRYPTION_KEY` is required to decrypt stored Proxmox node tokens and OAuth secrets).

## Security Notes

- Always run behind HTTPS with `COOKIE_SECURE=true`, `COOKIE_SAMESITE=lax`, and `ALLOW_FRAME_EMBED=false` in standalone production deployments.
- Restrict Proxmox API tokens to the least-privilege ACL required for your deployment, and keep TLS verification (`tls_verify`) enabled when using valid certificates.
- Store `SESSION_SECRET` and `ENCRYPTION_KEY` persistently; losing `ENCRYPTION_KEY` makes encrypted node credentials unreadable.
- API keys are stored solely as SHA-256 hashes and are shown only once at creation or regeneration.

## License

Check the `LICENSE` file in `px-proxmox/LICENSE` before redistributing, modifying, or deploying commercially. The bundled `px-proxmox/LICENSE` file currently contains proprietary upstream license terms rather than an MIT license; confirm you hold appropriate licensing rights before relicensing or redistributing.
