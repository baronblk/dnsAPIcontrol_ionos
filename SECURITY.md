# Security Policy

## Supported Versions

| Version | Supported |
| ------- | --------- |
| 2.x     | Yes       |
| 1.x     | No        |

## Reporting a Vulnerability

If you discover a security vulnerability, please report it responsibly:

1. **GitHub:** Use the [Report a vulnerability](../../security/advisories/new) feature in the Security tab of this repository.
2. **Email:** Send details to the repository owner via their GitHub profile.

Please **do not** open a public issue for security vulnerabilities.

We aim to acknowledge reports within 48 hours and provide a fix or mitigation plan within 7 days for confirmed issues.

## Secrets and Credentials

Never commit secrets, API keys, or passwords to the repository. All sensitive configuration is provided via environment variables at runtime. See [`.env.example`](ionos-dns-manager/.env.example) for the required variables and setup instructions.
