# IONOS DNS Manager

A self-hosted web application for managing DNS zones, Dynamic DNS, domains, and SSL certificates via the IONOS Hosting APIs.

## Features

- DNS zone and record management
- Dynamic DNS (DynDNS) with update URL generation and CSV bulk import
- Domain management (nameservers, DNSSEC, privacy, transfers)
- SSL certificate management
- Multi-user support with per-user IONOS API credentials
- Credentials stored encrypted at rest (AES-256-GCM)
- Session-based authentication with Argon2id password hashing

## Deployment

### Prerequisites

Generate two secrets before starting:

```bash
# Session signing secret
openssl rand -hex 32

# Encryption key for IONOS API secrets at rest
openssl rand -hex 32
```

### docker-compose

Copy `.env.example` to `.env` and fill in all required values:

```env
IMAGE_TAG=latest
PORT=8080
SESSION_SECRET=<output of openssl rand -hex 32>
ENCRYPTION_KEY=<output of openssl rand -hex 32>
ADMIN_USERNAME=admin
ADMIN_PASSWORD=<strong password, min 12 chars>
```

Then start the container:

```bash
docker compose up -d
```

On first start, the admin account is created from `ADMIN_USERNAME` / `ADMIN_PASSWORD`. After logging in, **change your password immediately** in your profile, then remove `ADMIN_USERNAME` and `ADMIN_PASSWORD` from your environment configuration.

### Data persistence

All data (user accounts, encrypted credentials, DynDNS entries) is stored in the `app_data` Docker volume at `/data/app.db`. This volume persists across container updates and restarts.

### Adding users

Log in as admin, then navigate to your profile to create additional users (admin role required via the API at `/admin/users`).

## Development

```bash
cd ionos-dns-manager
npm install
# Terminal 1: frontend dev server
npm run dev
# Terminal 2: backend server
npm run server:dev
```

The Vite dev server proxies all API requests to the backend at `http://localhost:3000`.

## Security

- Passwords: Argon2id (memoryCost=64MB, timeCost=3)
- IONOS API secrets: AES-256-GCM, encrypted at rest with `ENCRYPTION_KEY`
- Sessions: HTTPOnly, SameSite=Strict cookies, server-side SQLite store
- Session fixation prevention: session regenerated on login
- CSRF: Origin header validation for all state-changing requests
- No self-registration: accounts are created by admins only
- IONOS secrets are never returned to the browser in any response

## API Proxy

The backend proxies requests to the IONOS API using the authenticated user's credentials:

| Frontend path | IONOS API |
|---|---|
| `/api/*` | `https://api.hosting.ionos.com/dns/v1/*` |
| `/api-domains/*` | `https://api.hosting.ionos.com/domains/v1/*` |
| `/api-ssl/*` | `https://api.hosting.ionos.com/ssl/*` |

## Disclaimer

This project is not affiliated with, endorsed by, or officially connected to IONOS SE in any way.
IONOS® is a registered trademark of IONOS SE. All product and company names are trademarks or registered trademarks of their respective owners.

## Haftungsausschluss

Dieses Projekt steht in keiner Verbindung zur IONOS SE und wird von ihr weder unterstützt noch autorisiert.
IONOS® ist eine eingetragene Marke der IONOS SE. Alle Produkt- und Firmennamen sind Marken oder eingetragene Marken ihrer jeweiligen Eigentümer.
