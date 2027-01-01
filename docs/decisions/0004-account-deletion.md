# 4. Delete files when Clerk reports a deleted account

Status: accepted

## Context

Clerk owns the accounts and the app owns the files. Deleting an account in Clerk left that person's files in the bucket, and their share links still worked until they expired.

## Decision

Clerk sends a signed `user.deleted` webhook to `/api/webhooks/clerk`. The app checks the signature, then deletes that user's database rows and everything in their bucket folder.

The rows are deleted in a transaction that only completes once the bucket is empty. If the bucket fails, the app returns an error and Clerk sends the webhook again. Running it twice does no harm.

## Consequences

- Share links stop working as soon as the clean-up runs.
- Each deployed site needs its own webhook endpoint and signing secret.
- If the webhook is not set up, files stay behind and nothing warns about it.
