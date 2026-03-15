# IONOS DNS Manager

A self-hosted web app for managing DNS zones, domains, Dynamic DNS, and SSL certificates via the IONOS Hosting APIs.

Built with React 19, Vite 8, TypeScript, Tailwind CSS v4, shadcn/ui, and TanStack Query/Table.

---

## Features

- **DNS Zone Management** -- list, search, sort zones; create, edit, delete records with type-aware validation
- **Bulk Operations** -- select multiple records and delete them at once
- **Quick Add** -- create A records (subdomain to IPv4) in two clicks
- **Domain Management** -- view domain details, WHOIS privacy, auth codes, DNSSEC, domain protection toggles
- **Domain Transfers** -- retry/cancel incoming transfers, resend FOA for outgoing transfers
- **Dynamic DNS** -- create, edit, delete DynDNS entries with update URLs
- **SSL Certificates** -- list, create, unassign certificates; domain validation (DCV) workflow; quota overview
- **Email Verification** -- resend domain verification emails
- **Data Quality** -- Nominet validation for .uk domains
- **Ownership Certificates** -- download as PDF
- **Dark / Light Mode** -- toggle with system preference support
- **Connection Test** -- verify your API key directly in settings
- **Action Tooltips** -- all buttons and actions have descriptive tooltips

---

## Quick Start with Docker

```bash
docker run -d -p 8080:80 ghcr.io/baronblk/dnsapicontrol_ionos:latest
```

Open [http://localhost:8080](http://localhost:8080) and go to **Settings** to enter your IONOS API key.

### Docker Compose

```bash
docker compose up -d
```

---

## Development Setup

### Requirements

- **Node.js** 22 or later
- An **IONOS API Key** from [developer.hosting.ionos.de/keys](https://developer.hosting.ionos.de/keys)

### Install & Run

```bash
cd ionos-dns-manager
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) and navigate to **Settings** to enter your API key.

> The dev server uses Vite proxies to forward API requests -- no CORS issues during development.

---

## Getting an IONOS API Key

1. Log in at [developer.hosting.ionos.de/keys](https://developer.hosting.ionos.de/keys)
2. Click **Generate API Key**
3. Copy the **Prefix** and **Secret** separately
4. In the app, go to **Settings**, enter both fields, click **Save Credentials**
5. Click **Test Connection** to verify

The API key is stored in your browser's `localStorage`. Do not use this app on shared or public devices.

---

## Building for Production

```bash
cd ionos-dns-manager
npm run build
```

Output is in `dist/`. The Docker image uses nginx to serve the SPA and proxy API calls to IONOS.

### Build Docker Image Locally

```bash
cd ionos-dns-manager
docker build -t ionos-dns-manager .
docker run -d -p 8080:80 ionos-dns-manager
```

---

## Architecture

```
Browser  -->  nginx (port 80)
                |-- /            --> static SPA files (dist/)
                |-- /api/*       --> https://api.hosting.ionos.com/dns/v1/*
                |-- /api-domains/* --> https://api.hosting.ionos.com/domains/v1/*
                |-- /api-ssl/*   --> https://api.hosting.ionos.com/ssl/*
```

All API calls are proxied through nginx. The IONOS API key is stored client-side in `localStorage` and sent via the `X-API-Key` header on every request.

---

## IONOS APIs Integrated

| API | Base URL | Features |
|-----|----------|----------|
| DNS | `/dns/v1` | Zones, Records, DynDNS |
| Domains | `/domains/v1` | Domain details, statuses, privacy, auth codes, nameservers, DNSSEC, TLD features, transfers, email verification, data quality, preregistrations, ownership |
| SSL | `/ssl/v1` | Certificates, quota, DCV actions |

---

## Supported DNS Record Types

| Type | Description |
|------|-------------|
| A | IPv4 address mapping |
| AAAA | IPv6 address mapping |
| CNAME | Canonical name alias |
| MX | Mail server |
| TXT | Text record (SPF, DKIM, etc.) |
| NS | Name server delegation |
| SOA | Start of authority |
| SRV | Service location |
| CAA | Certification authority authorization |
| TLSA | TLS authentication |

---

## Tech Stack

| Library | Version | Purpose |
|---------|---------|---------|
| React | 19 | UI framework |
| Vite | 8 | Build tool |
| TypeScript | 5.9 | Type safety |
| Tailwind CSS | 4 | Styling |
| shadcn/ui | 4 | Component library (base-ui) |
| TanStack Query | 5 | API state and caching |
| TanStack Table | 8 | Records table |
| Axios | 1 | HTTP client |
| Zustand | 5 | Client-side state (API key) |
| React Hook Form | 7 | Form management |
| Zod | 4 | Schema validation |
| Sonner | 2 | Toast notifications |
| Lucide React | latest | Icons |
| nginx | alpine | Production server and API proxy |

---

## License

MIT
