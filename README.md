# ⚡ PX Proxmox Management Panel

<p align="center">
  <strong>A Powerful Self-Hosted Proxmox Infrastructure Management Platform</strong>
</p>

<p align="center">
  Manage your Proxmox VE clusters, KVM virtual machines, and LXC containers from one centralized management panel.
</p>

<p align="center">
  <a href="https://github.com/ItzMePara9/PX-Proxmox-Management">
    <img src="https://img.shields.io/badge/GitHub-PX%20Proxmox%20Management-181717?style=for-the-badge&logo=github" alt="GitHub Repository">
  </a>
  <img src="https://img.shields.io/badge/License-MIT-green?style=for-the-badge" alt="MIT License">
  <img src="https://img.shields.io/badge/Platform-Linux-orange?style=for-the-badge&logo=linux" alt="Linux">
  <img src="https://img.shields.io/badge/Runtime-Node.js-339933?style=for-the-badge&logo=node.js" alt="Node.js">
</p>

---

## 📖 About

**PX Proxmox Management Panel** is a self-hosted web application designed to simplify the management of Proxmox VE infrastructure.

It provides a centralized interface for administrators to connect multiple Proxmox nodes, monitor infrastructure resources, manage virtual machines and containers, access browser-based consoles, and control infrastructure through a scoped REST API.

PX combines infrastructure management, real-time telemetry, secure authentication, provisioning workflows, and administrative controls in one application.

Whether you operate a single Proxmox server or manage a multi-node infrastructure, PX provides a centralized place to monitor and operate your environment.

### ✨ Key Highlights

- 🖥️ Centralized Proxmox VE management.
- 🌐 Multi-node infrastructure connectivity.
- 📊 Real-time CPU, RAM, disk, and network monitoring.
- 🖧 KVM virtual machine management.
- 📦 LXC container management.
- 🚀 VM and container provisioning.
- 🖥️ Browser-based graphical and terminal consoles.
- 🔐 Secure authentication and role-based access control.
- 🔑 Scoped REST API access.
- 🔗 Optional social authentication.
- 🛡️ Security-focused application architecture.
- 📝 Administrative and security audit logging.

---

## 🚀 Features

### 🖥️ Infrastructure & Datacenter Management

Manage your Proxmox infrastructure from a centralized interface.

- Connect multiple Proxmox VE nodes.
- Manage connected infrastructure.
- Monitor node availability and resource utilization.
- View CPU and memory consumption.
- Monitor disk and network activity.
- Receive real-time telemetry through Socket.IO.
- Track Proxmox cluster tasks.
- Perform virtual machine and container lifecycle operations.

### 🖧 Virtual Machine Management

Manage KVM virtual machines through the panel.

Supported lifecycle operations include:

- Start.
- Stop.
- Restart.
- Shutdown.
- Suspend.
- Renew.
- Reinstall.

### 📦 LXC Container Management

Manage your LXC containers through the centralized interface.

- View container information.
- Monitor resource utilization.
- Manage container lifecycle operations.
- Provision containers using available templates.
- Assign resources and IP addresses through configured pools.

### ⚙️ Provisioning & Templates

PX provides provisioning functionality for KVM virtual machines and LXC containers.

- Create virtual machines.
- Create LXC containers.
- Provision using configured templates.
- Assign IP addresses through configured IP pools.
- Configure supported resource allocations.

### 🖥️ Browser-Based Consoles

Access infrastructure directly from your browser without relying on a separate desktop application.

**Graphical console**

- Integrated noVNC support.
- Browser-based graphical VM access.

**Terminal console**

- xterm.js terminal interface.
- WebSocket terminal bridge.
- Single-use console session tickets.
- Same-origin verification.
- Live session validation.

### 🔐 Authentication & Account Security

PX includes multiple authentication and security mechanisms.

- Bcrypt password hashing with cost factor 12.
- Server-side SQLite session storage.
- HttpOnly session cookies.
- CSRF protection.
- Origin verification.
- Optional Google OAuth 2.0 sign-in.
- Optional GitHub OAuth 2.0 sign-in.
- Google PKCE S256 support.
- Browser-bound, single-use OAuth state validation.
- Verified-email enforcement.
- Encrypted OAuth secret storage.
- Optional Discord OAuth 2.0 integration.
- Optional Discord-based two-factor authentication.
- Six-digit verification codes.
- One-time backup recovery codes.
- First-run administrator setup.
- Permanent setup lock after initial administrator creation.

### 🔑 Scoped REST API

PX supports API authentication for external integrations and automation.

- Bearer token authentication.
- `X-API-Key` authentication.
- SHA-256 hashed API key storage.
- IP allowlists.
- Per-key rate limits.
- API key expiration.
- Fine-grained permission scopes.

### 🛡️ Security & Audit Logging

Security is an important part of the PX architecture.

- Helmet security headers.
- Content Security Policy.
- Sensitive file and path traversal protection.
- Image upload validation.
- File magic-byte verification.
- Strict SVG sanitization.
- Resolved-path confinement.
- Restrictive data directory permissions.
- Security-related audit trails.

---

## 🧰 Technology Stack

| Component | Technology |
|---|---|
| Runtime | Node.js |
| Backend | Express.js |
| Real-time communication | Socket.IO |
| WebSocket | ws |
| Database | SQLite |
| Database driver | better-sqlite3 |
| Session storage | connect-sqlite3 |
| Security headers | Helmet |
| Rate limiting | express-rate-limit |
| Password hashing | bcryptjs |
| HTTP client | Axios |
| Frontend rendering | EJS |
| Terminal interface | xterm.js |
| Graphical console | noVNC |
| Typography | Plus Jakarta Sans |

---

# 📥 Installation Guide

This section explains how to install PX Proxmox Management Panel on a Linux server.

The following instructions use Ubuntu/Debian and assume that you have SSH access to your server.

## 📋 1. System Requirements

### Minimum prerequisites

| Requirement | Description |
|---|---|
| Operating system | Ubuntu 22.04+, Debian-based Linux |
| Node.js | Version 20 or newer |
| npm | Compatible with installed Node.js |
| Database | SQLite |
| Memory | 2 GB recommended starting point |
| Storage | SSD or NVMe recommended |
| Network | Access to the Proxmox VE API |
| Domain | Recommended for production |
| SSL certificate | Required for secure production access |

Actual resource requirements depend on the number of connected nodes, active users, and monitoring workload.

### Required access

Before installation, ensure you have:

- SSH access to your Linux server.
- Permission to install system packages.
- A reachable Proxmox VE server.
- Proxmox API credentials.
- A domain name if deploying publicly.
- Access to configure your firewall and reverse proxy.

---

## 🐧 2. Prepare Your Linux Server

Connect to your server using SSH:

```bash
ssh root@YOUR_SERVER_IP
```

Update the operating system:

```bash
apt update
apt upgrade -y
```

Install the required packages:

```bash
apt install -y \
  curl \
  git \
  nginx \
  build-essential \
  python3 \
  ca-certificates \
  sqlite3
```

Verify that the packages are installed:

```bash
git --version
sqlite3 --version
```

## 🟢 3. Install Node.js

PX requires Node.js 20 or newer.

Install a supported Node.js release using an official or trusted Node.js distribution.

Verify your installation:

```bash
node --version
npm --version
```

Make sure the installed Node.js version satisfies the application's requirements.

---

## 📦 4. Download PX Proxmox Management Panel

The official repository is:

**GitHub:** https://github.com/ItzMePara9/PX-Proxmox-Management

Clone the repository:

```bash
git clone https://github.com/ItzMePara9/PX-Proxmox-Management.git
```

Enter the project directory:

```bash
cd PX-Proxmox-Management
```

Install production dependencies:

```bash
npm install --omit=dev
```

If the project requires a production build step, execute the build command documented by the project.

### 📁 Recommended production installation directory

For a production server, the recommended location is:

```text
/opt/px-proxmox
```

Move or clone the project into this location:

```bash
mkdir -p /opt/px-proxmox
```

If you cloned the project elsewhere, move its contents into `/opt/px-proxmox` and ensure that the project files are located directly inside that directory.

Your installation should look similar to:

```text
/opt/px-proxmox/
├── app.js
├── package.json
├── package-lock.json
├── .env
├── .env.example
├── data/
├── node_modules/
├── views/
├── public/
└── LICENSE
```

*The exact project structure may vary depending on the repository version.*

---

## 🔐 5. Configure Environment Variables

Navigate to the application directory:

```bash
cd /opt/px-proxmox
```

Create your environment file:

```bash
cp .env.example .env
```

Generate secure application secrets:

```bash
openssl rand -hex 32
```

Execute this command twice to generate separate values for your session and encryption secrets.

Open the environment file:

```bash
nano .env
```

### ⚙️ Environment configuration

| Variable | Description | Default |
|---|---|---|
| `PORT` | Application listening port | `3000` |
| `HOST` | Network interface to bind | `0.0.0.0` |
| `NODE_ENV` | Runtime environment | `production` |
| `APP_URL` | Public application URL | Required for OAuth |
| `TRUST_PROXY` | Trusted reverse-proxy hop count | `1` |
| `DB_PATH` | SQLite database path | `./data/px-proxmox.sqlite` |
| `SESSION_SECRET` | Session signing secret | Required |
| `ENCRYPTION_KEY` | AES-256-GCM encryption key | Required |
| `COOKIE_SECURE` | HTTPS-only session cookies | `auto` |
| `COOKIE_SAMESITE` | Session cookie SameSite policy | `lax` |
| `ALLOW_FRAME_EMBED` | Allow iframe embedding | `false` |
| `ALLOWED_ORIGINS` | Additional permitted origins | Optional |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID | Optional |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret | Optional |
| `GITHUB_CLIENT_ID` | GitHub OAuth client ID | Optional |
| `GITHUB_CLIENT_SECRET` | GitHub OAuth client secret | Optional |
| `DISCORD_BOT_TOKEN` | Discord bot token | Optional |
| `DISCORD_CLIENT_ID` | Discord application client ID | Optional |
| `DISCORD_CLIENT_SECRET` | Discord OAuth client secret | Optional |
| `DISCORD_REDIRECT_URI` | Discord OAuth callback URL | Optional |
| `PANEL_VERSION_URL` | Optional HTTPS version-check URL | Disabled |

### 📝 Example production configuration

```env
PORT=3000
HOST=127.0.0.1
NODE_ENV=production

APP_URL=https://panel.example.com
TRUST_PROXY=1

DB_PATH=./data/px-proxmox.sqlite

SESSION_SECRET=REPLACE_WITH_GENERATED_SECRET
ENCRYPTION_KEY=REPLACE_WITH_GENERATED_SECRET

COOKIE_SECURE=true
COOKIE_SAMESITE=lax
ALLOW_FRAME_EMBED=false

ALLOWED_ORIGINS=

GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=

DISCORD_BOT_TOKEN=
DISCORD_CLIENT_ID=
DISCORD_CLIENT_SECRET=
DISCORD_REDIRECT_URI=

PANEL_VERSION_URL=
```

Replace the example domain and secret placeholders with your actual configuration.

**Important:** The environment variable names and supported values must match the application's implementation. Do not add unsupported variables and assume they will be used.

### 🔒 Protect your environment file

```bash
chmod 600 .env
```

Make sure `.env` is excluded from Git:

```gitignore
.env
.env.*
!.env.example
```

Never publish real credentials, session secrets, API tokens, or encryption keys.

---

## 🗄️ 6. Configure Application Data Storage

Create the data directory:

```bash
mkdir -p /opt/px-proxmox/data
```

Set restrictive permissions:

```bash
chmod 700 /opt/px-proxmox/data
```

If the database already exists:

```bash
chmod 600 /opt/px-proxmox/data/px-proxmox.sqlite
```

Make sure the application service account has the required access to:

- SQLite database files.
- SQLite journal and WAL files, if used.
- Upload directories.
- Other application-managed data.

Do not run the application as root just to avoid permission errors.

---

## ▶️ 7. Start PX Proxmox Management Panel

Navigate to the installation directory:

```bash
cd /opt/px-proxmox
```

Start the application:

```bash
NODE_ENV=production node app.js
```

If everything is configured correctly, the application should start on the configured port.

For an initial local test, open:

```text
http://YOUR_SERVER_IP:3000
```

### 👤 Initial administrator setup

On the first installation, navigate to:

```text
/setup
```

Create your initial administrator account.

**Important:** The first-run administrator setup permanently locks after the initial administrator has been created.

Make sure you use a strong password and store your administrator credentials securely.

For production deployments, complete the initial setup through a secured HTTPS connection and restrict public access to the setup process as appropriate.

---

# 🏭 Production Deployment

## ⚙️ 8. Create a systemd Service

For production use, configure PX to start automatically and restart if the process crashes.

Create a dedicated Linux service account:

```bash
useradd \
  --system \
  --home-dir /opt/px-proxmox \
  --shell /usr/sbin/nologin \
  pxpanel
```

Assign project ownership:

```bash
chown -R pxpanel:pxpanel /opt/px-proxmox
```

Ensure `.env` and application data permissions remain restrictive.

Create the systemd service:

```bash
nano /etc/systemd/system/px-proxmox.service
```

Add:

```ini
[Unit]
Description=PX Proxmox Management Panel
After=network.target

[Service]
Type=simple

User=pxpanel
Group=pxpanel

WorkingDirectory=/opt/px-proxmox

Environment=NODE_ENV=production
EnvironmentFile=/opt/px-proxmox/.env

ExecStart=/usr/bin/node /opt/px-proxmox/app.js

Restart=always
RestartSec=5

NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=full
ProtectHome=true

[Install]
WantedBy=multi-user.target
```

Check the Node.js binary location:

```bash
which node
```

If it is not `/usr/bin/node`, update `ExecStart` with the correct path.

The service account must be able to write to the configured database and upload directories.

### Enable the service

Reload systemd:

```bash
systemctl daemon-reload
```

Enable automatic startup:

```bash
systemctl enable px-proxmox
```

Start the application:

```bash
systemctl start px-proxmox
```

Check the service status:

```bash
systemctl status px-proxmox
```

### Useful service commands

Restart:

```bash
systemctl restart px-proxmox
```

Stop:

```bash
systemctl stop px-proxmox
```

Start:

```bash
systemctl start px-proxmox
```

View live logs:

```bash
journalctl -u px-proxmox -f
```

View the latest 100 log entries:

```bash
journalctl -u px-proxmox -n 100 --no-pager
```

---

## 🌐 9. Configure Nginx

Nginx can be used as a reverse proxy to expose PX securely through your domain.

Example domain:

```text
panel.example.com
```

Create an Nginx configuration:

```bash
nano /etc/nginx/sites-available/px-proxmox
```

Add the following:

```nginx
server {
    listen 80;
    server_name panel.example.com;

    location / {
        proxy_pass http://127.0.0.1:3000;

        proxy_http_version 1.1;

        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";

        proxy_read_timeout 3600;
        proxy_send_timeout 3600;
    }
}
```

Replace `panel.example.com` with your actual domain.

Enable the configuration:

```bash
ln -s \
  /etc/nginx/sites-available/px-proxmox \
  /etc/nginx/sites-enabled/px-proxmox
```

Test Nginx:

```bash
nginx -t
```

Reload Nginx:

```bash
systemctl reload nginx
```

### 🔒 Enable HTTPS

Use a trusted TLS certificate provider.

For example, Certbot can be installed on Ubuntu/Debian:

```bash
apt install -y certbot python3-certbot-nginx
```

Request a certificate:

```bash
certbot --nginx -d panel.example.com
```

Follow the instructions to complete certificate configuration.

After HTTPS is working, configure your `.env`:

```env
APP_URL=https://panel.example.com
NODE_ENV=production
COOKIE_SECURE=true
COOKIE_SAMESITE=lax
ALLOW_FRAME_EMBED=false
```

Restart the application:

```bash
systemctl restart px-proxmox
```

Your panel should now be accessible through:

```text
https://panel.example.com
```

---

# 🔗 Proxmox Configuration

## 🖥️ 10. Connect Proxmox VE

PX requires access to the Proxmox VE API to manage infrastructure.

Before adding a node:

1. Confirm that the Proxmox management interface is reachable from the PX server.
2. Create a dedicated Proxmox API user or token.
3. Assign the required permissions.
4. Configure the node using the application's supported node management interface.
5. Verify the TLS certificate.
6. Test the connection.

### 🔐 Proxmox API security

Use dedicated credentials rather than sharing your personal Proxmox administrator credentials.

Follow the principle of least privilege.

Grant only the permissions required for the operations you intend to allow.

Depending on your configuration, these may include permissions for:

- Node monitoring.
- VM information.
- Container information.
- VM lifecycle management.
- Container lifecycle management.
- Storage access.
- Template access.
- Resource provisioning.

The exact permissions depend on the enabled features and Proxmox API operations.

**Never disable TLS certificate verification in production.**

---

# 🔑 Authentication Integrations

## 🌐 11. Google OAuth 2.0

Google authentication is optional.

Configure your Google OAuth credentials:

```env
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
```

Register the callback URL required by the application with your Google OAuth configuration.

Example:

```text
https://panel.example.com/auth/callback
```

The callback path must match the application's actual OAuth route.

Google authentication includes PKCE S256 support and verified-email enforcement as described in the application features.

## 🐙 12. GitHub OAuth 2.0

GitHub authentication is optional.

Configure:

```env
GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=
```

Register the application's actual callback URL with GitHub.

Example:

```text
https://panel.example.com/auth/callback
```

Use the callback route supported by the installed application.

## 💬 13. Discord Integration

Discord integration can provide optional authentication-related and two-factor functionality.

Configure:

```env
DISCORD_BOT_TOKEN=
DISCORD_CLIENT_ID=
DISCORD_CLIENT_SECRET=
DISCORD_REDIRECT_URI=
```

Make sure your Discord application has the correct redirect URL registered.

Keep your Discord bot token and client secret private.

---

# 🔌 REST API

## 🔑 14. API Authentication

PX supports scoped API authentication using either Bearer tokens or the `X-API-Key` header.

### Bearer token

```http
Authorization: Bearer px_live_YOUR_SECRET_KEY
```

### X-API-Key

```http
X-API-Key: px_live_YOUR_SECRET_KEY
```

### API security features

- SHA-256 hashed API key storage.
- IP allowlists.
- Per-key rate limits.
- Expiration dates.
- Fine-grained permission scopes.

### Important API security rules

- Never share API keys publicly.
- Never include API keys in URL query parameters.
- Use separate keys for separate integrations.
- Grant only the required scopes.
- Configure IP restrictions where possible.
- Regenerate compromised keys immediately.
- Store API credentials in secure environment or secret-management systems.

Refer to the application's API documentation and available routes for endpoint-specific request formats and permissions.

---

# 🛡️ Security Recommendations

## 🔒 15. Production Security Checklist

Before exposing PX to the internet, review the following:

- [ ] Use HTTPS with a valid TLS certificate.
- [ ] Configure `COOKIE_SECURE=true`.
- [ ] Configure `COOKIE_SAMESITE=lax` for standalone deployments.
- [ ] Keep `ALLOW_FRAME_EMBED=false` unless embedding is required.
- [ ] Generate unique, strong session and encryption secrets.
- [ ] Protect `.env` with restrictive permissions.
- [ ] Never commit secrets to Git.
- [ ] Use dedicated Proxmox API credentials.
- [ ] Follow least-privilege Proxmox permissions.
- [ ] Keep TLS certificate verification enabled.
- [ ] Restrict database access.
- [ ] Restrict unnecessary network ports.
- [ ] Keep Node.js and dependencies updated.
- [ ] Configure regular backups.
- [ ] Monitor application logs.
- [ ] Test your backup restoration process.

### 🔥 Recommended firewall exposure

| Port | Service | Recommendation |
|---|---|---|
| 22 | SSH | Restrict access |
| 80 | HTTP | Public only if required |
| 443 | HTTPS | Public |
| 3000 | PX application | Localhost only when using Nginx |

Do not expose internal application services unnecessarily.

---

# 💾 Backup & Recovery

## 📦 16. Back Up Your Data

PX uses SQLite and stores application-managed data in its configured data directories.

Important items to back up:

- SQLite database.
- Uploaded files.
- `.env` configuration.
- Encryption key.
- Any additional application data directories.

### Create a backup directory

```bash
mkdir -p /opt/px-backups
chmod 700 /opt/px-backups
```

### Back up the SQLite database

Use SQLite's backup mechanism:

```bash
sqlite3 /opt/px-proxmox/data/px-proxmox.sqlite \
  ".backup '/opt/px-backups/px-proxmox.sqlite'"
```

This example assumes the default database location. If you changed `DB_PATH`, use the actual configured path.

### Back up uploads

```bash
tar -czf /opt/px-backups/px-uploads.tar.gz \
  -C /opt/px-proxmox data/uploads
```

### Back up configuration

Back up `.env` to a protected location.

It contains sensitive credentials and encryption material. Do not upload it to a public repository or share it through untrusted services.

### ⚠️ Important encryption warning

Keep your `ENCRYPTION_KEY` safe and persistent.

Losing this key may make encrypted Proxmox node credentials and OAuth secrets unreadable.

Store encrypted backups and their recovery keys separately and securely.

Regularly test restoring backups before relying on them for disaster recovery.

---

# 🔄 Updating PX

## 📥 17. Update Your Installation

Before updating, create a backup of your database, uploads, and environment configuration.

Navigate to the installation directory:

```bash
cd /opt/px-proxmox
```

Stop the application:

```bash
systemctl stop px-proxmox
```

Fetch the latest repository changes:

```bash
git pull
```

Install the production dependencies:

```bash
npm install --omit=dev
```

If the project includes a production build step, execute it according to the updated project instructions.

Restart PX:

```bash
systemctl restart px-proxmox
```

Check the service:

```bash
systemctl status px-proxmox
```

Review the logs:

```bash
journalctl -u px-proxmox -n 100 --no-pager
```

**Important:** Review release changes and database migrations before updating a production installation. Do not blindly overwrite your environment configuration.

---

# 🧰 Troubleshooting

## ❌ Application does not start

Check:

```bash
systemctl status px-proxmox
```

View logs:

```bash
journalctl -u px-proxmox -n 100 --no-pager
```

Verify:

- Node.js installation.
- Environment configuration.
- Application directory.
- File permissions.
- Database availability.
- Port availability.

## ❌ Port already in use

Check the configured port:

```bash
ss -lntp
```

Verify that another process is not already using the application port.

## ❌ Database permission errors

Check the database directory:

```bash
ls -lah /opt/px-proxmox/data
```

Ensure the PX service account has the necessary read and write permissions.

## ❌ Nginx errors

Test the configuration:

```bash
nginx -t
```

Check the Nginx service:

```bash
systemctl status nginx
```

Inspect the logs:

```bash
journalctl -u nginx -n 100 --no-pager
```

## ❌ Proxmox connection failure

Check:

- Proxmox node address.
- API connectivity.
- API credentials.
- Required permissions.
- Firewall configuration.
- TLS certificate validity.
- Node availability.

Do not disable TLS verification to bypass certificate errors.

## ❌ OAuth login failure

Verify:

- OAuth client ID.
- OAuth client secret.
- Public application URL.
- Registered callback URL.
- HTTPS configuration.
- Provider settings.

Make sure the callback URL matches the actual application route.

---

# 📚 Documentation & Resources

| Resource | Link |
|---|---|
| GitHub Repository | [PX Proxmox Management](https://github.com/ItzMePara9/PX-Proxmox-Management) |
| Clone Repository | [GitHub Clone URL](https://github.com/ItzMePara9/PX-Proxmox-Management.git) |
| Proxmox VE Documentation | [Official Documentation](https://pve.proxmox.com/pve-docs/) |
| Proxmox API Documentation | [Proxmox API Viewer](https://pve.proxmox.com/pve-docs/api-viewer/) |
| Node.js | [Official Website](https://nodejs.org/) |
| Nginx | [Official Documentation](https://nginx.org/en/docs/) |
| SQLite | [Official Documentation](https://www.sqlite.org/docs.html) |

---

# 🤝 Contributing

Contributions, suggestions, and improvements are welcome.

If you want to contribute:

1. Fork the repository.
2. Create a new branch.
3. Make your changes.
4. Test your implementation.
5. Submit a pull request.

Please keep changes clean, maintainable, and compatible with the existing application architecture.

For security vulnerabilities, avoid publicly disclosing exploitable details before the issue has been responsibly addressed.

---

# 📄 License

PX Proxmox Management Panel is licensed under the **MIT License**.

You are permitted to:

- Use the software.
- Copy the software.
- Modify the source code.
- Distribute copies.
- Sublicense the software.
- Use the software commercially.

These permissions are subject to the conditions and warranty disclaimer included in the MIT License.

See the [LICENSE](LICENSE) file in the repository for the complete license terms.

---

<p align="center">
  <strong>⚡ PX Proxmox Management Panel</strong>
  <br>
  Centralized control. Complete infrastructure visibility.
  <br><br>
  <a href="https://github.com/ItzMePara9/PX-Proxmox-Management">GitHub Repository</a>
</p>
