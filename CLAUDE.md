# CLAUDE.md

## Project Overview

IONOS DNS Manager -- a self-hosted React SPA for managing DNS zones, domains, DynDNS, and SSL certificates via the IONOS Hosting APIs. Deployed as a Docker container with nginx.

## Repository Structure

```
dnsAPIcontrol_ionos/
  .github/workflows/docker.yml   -- CI/CD: build + push Docker image on tag
  ionos-dns-manager/              -- the React application
    src/
      api/                        -- Axios clients + API functions (client.ts, domainsClient.ts, sslClient.ts, dns.ts, domains.ts, ssl.ts)
      components/                 -- React components organized by feature (certificates/, domains/, dyndns/, records/, zones/, common/, layout/, settings/, ui/)
      hooks/                      -- React Query hooks (useZones, useRecords, useDynDns, useDomains, useCertificates)
      pages/                      -- Route-level pages (Dashboard, ZoneDetail, DynDns, Domains, Certificates, Settings)
      store/                      -- Zustand stores (apiKeyStore, dyndnsStore)
      types/                      -- TypeScript types (dns.ts, domains.ts, ssl.ts)
      utils/                      -- Helpers (recordHelpers, validation)
    nginx.conf                    -- Production nginx config (SPA + API proxy)
    Dockerfile                    -- Multi-stage build (node -> nginx)
    docker-compose.yml
```

## Key Patterns

- **API clients** use relative proxy paths (`/api`, `/api-domains`, `/api-ssl`). Vite proxies in dev, nginx proxies in production.
- **React Query** for all server state. Query key factories in each hook file (e.g. `certKeys`, `domainKeys`, `zoneKeys`).
- **Mutations** invalidate relevant query keys on success and show toast notifications.
- **Polling**: `useCertificate` polls every 5s when status is PENDING. `useRequestStatusWithToast` polls domain request statuses.
- **UI components** from shadcn/ui (base-ui variant). Tooltip component uses `<Tooltip>/<TooltipTrigger render={...}>/<TooltipContent>` pattern.
- **Forms** use react-hook-form + zod for validation.

## Commands

```bash
cd ionos-dns-manager
npm install          # install dependencies
npm run dev          # start dev server (port 5173)
npm run build        # typecheck + production build
npm run lint         # ESLint
npm run preview      # preview production build
```

## Docker

```bash
cd ionos-dns-manager
docker build -t ionos-dns-manager .
docker run -p 8080:80 ionos-dns-manager
```

## API Proxy Routes (nginx)

| Path | Target |
|------|--------|
| `/api/*` | `https://api.hosting.ionos.com/dns/v1/*` |
| `/api-domains/*` | `https://api.hosting.ionos.com/domains/v1/*` |
| `/api-ssl/*` | `https://api.hosting.ionos.com/ssl/*` |

## Notes

- API key is stored in browser localStorage, sent via `X-API-Key` header.
- The app is a pure SPA with no server-side rendering.
- All dates formatted with `de-DE` locale.
- Dark mode via CSS class toggle on `<html>`.
