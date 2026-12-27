# Expiring File Share

Upload a private file and share it with a link that expires after 1 hour, 24 hours or 7 days. Whoever has the link can download the file without an account until then.

## Status

| Area | Status |
| --- | --- |
| Project setup, database schema and link expiry rules | Built |
| Sign-in | Not started |
| Upload, list, download and delete files | Not started |
| Create, open and turn off share links | Not started |
| Live site | Not started |

## How it will work

```mermaid
sequenceDiagram
    participant O as Owner
    participant A as Next.js app
    participant D as Postgres
    participant B as Private bucket
    participant V as Visitor
    O->>A: Ask to upload (signed in with Clerk)
    A-->>O: Short-lived upload URL
    O->>B: Upload file
    O->>A: Create link with an expiry time
    A->>D: Save token and expiry time
    V->>A: Open link
    A->>D: Is it active?
    A-->>V: Redirect to a 60-second download URL
    V->>B: Download file
```

The reasons behind the main choices are in [docs/decisions](docs/decisions).

## Stack

Next.js, TypeScript, Tailwind CSS, Clerk, Railway Postgres, a Railway storage bucket and Vercel.

## Run it locally

You need Node.js 22 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:3000. The current version needs no keys. Once sign-in and uploads are added, copy `.env.example` to `.env.local` and fill it in, then create the tables:

```bash
psql "$DATABASE_URL" -f db/schema.sql
```

## Checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

CI runs the same checks on every pull request. See [CONTRIBUTING.md](CONTRIBUTING.md) for the branch and commit rules.
