# L7+ Universal API Security Framework

An interactive, Staff/Principal-level API security reference framework covering platform-level controls across all major API types.

![Framework](https://img.shields.io/badge/Level-Staff%2FPrincipal-red) ![APIs](https://img.shields.io/badge/API%20Types-7-blue) ![Controls](https://img.shields.io/badge/Controls-60%2B-green)

## What Is This?

A comprehensive security control matrix for securing APIs at the platform layer — not developer checklists, but architectural controls enforced via gateways, service mesh, CI/CD, and policy-as-code.

### API Types Covered

| Type | Key Threat Surface |
|------|-------------------|
| **Universal** | AuthN/AuthZ, TLS, rate limiting, secrets — applies to all APIs |
| **REST** | BOLA/IDOR, mass assignment, excessive data exposure |
| **GraphQL** | Query depth/complexity attacks, introspection leak, batch abuse |
| **gRPC** | Stream abuse, reflection endpoint exposure, deadline propagation |
| **SOAP/XML** | XXE, XML bombs, XSLT injection, WS-Security |
| **WebSocket** | CSWSH, connection hijacking, message flooding |
| **Webhook** | HMAC forgery, SSRF on outbound, replay attacks |

### Control Tiers

- **PREVENT** — Kill the vulnerability class at the source
- **DETECT** — Catch what slips through
- **RESPOND** — Automated containment
- **GOVERN** — Policy-as-code enforcement

Each control is tagged with **Lift** (implementation effort) and **ROI** (security impact).

## Quick Start

```bash
# Clone the repo
git clone https://github.com/<your-username>/api-security-framework.git
cd api-security-framework

# Install dependencies
npm install

# Run locally
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

## Build for Production

```bash
npm run build
```

Static files output to `dist/`. Deploy anywhere — Vercel, Netlify, GitHub Pages, S3+CloudFront.

## Deploy to GitHub Pages

```bash
# Install gh-pages
npm install --save-dev gh-pages

# Add to package.json scripts:
# "deploy": "vite build --base=/api-security-framework/ && gh-pages -d dist"

npm run deploy
```

## Tech Stack

- React 19
- Vite
- Zero external UI dependencies — pure CSS-in-JS

## Use Cases

- **Interview prep** — Walk through the framework to demonstrate Staff/Principal-level API security architecture thinking
- **Security program design** — Use as a baseline when building an org-wide API security program
- **Gap analysis** — Filter by API type and identify missing controls in your current stack
- **Team reference** — Share with AppSec and platform engineering teams as a living control catalog

## License

MIT
