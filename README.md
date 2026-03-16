# IONOS DNS Manager

A self-hosted web application for managing DNS zones, Dynamic DNS, domains, and SSL certificates via the [IONOS Hosting APIs](https://developer.hosting.ionos.de/).

## Quick Start

```bash
cp ionos-dns-manager/.env.example ionos-dns-manager/.env
# Edit .env — fill in SESSION_SECRET and ENCRYPTION_KEY
docker compose -f ionos-dns-manager/docker-compose.yml up -d
```

Navigate to `http://localhost:8080/setup` to create the initial admin account.

See [ionos-dns-manager/README.md](ionos-dns-manager/README.md) for full documentation including reverse proxy setup, HTTPS configuration, and multi-user management.

## Tech Stack

- **Backend:** Node.js, Express, TypeScript
- **Frontend:** React, Vite, Tailwind CSS, shadcn/ui
- **Database:** SQLite (better-sqlite3)
- **Auth:** Argon2id password hashing, AES-256-GCM credential encryption, optional TOTP 2FA
- **Deployment:** Docker (multi-stage build)

## License

[MIT](LICENSE)

## Disclaimer

This project is not affiliated with, endorsed by, or officially connected to IONOS SE in any way.
IONOS® is a registered trademark of IONOS SE. All product and company names are trademarks or registered trademarks of their respective owners.

## Haftungsausschluss

Dieses Projekt steht in keiner Verbindung zur IONOS SE und wird von ihr weder unterstützt noch autorisiert.
IONOS® ist eine eingetragene Marke der IONOS SE. Alle Produkt- und Firmennamen sind Marken oder eingetragene Marken ihrer jeweiligen Eigentümer.
