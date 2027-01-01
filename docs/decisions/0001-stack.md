# 1. Clerk for accounts, Railway for data

Status: accepted

## Context

The app needs accounts, a relational database, private file storage and hosting for a Next.js site.

## Decision

- Clerk manages accounts and sessions.
- Railway Postgres stores file details and share links.
- A private Railway bucket stores the files.
- Vercel hosts the Next.js app.

## Consequences

- Clerk and the database are separate, so the server must check file ownership on every request.
- Files go straight from the browser to the bucket, so large uploads do not pass through Vercel.
- Deleting a Clerk account does not delete that person's files. A webhook does that, see [decision 4](0004-account-deletion.md).
