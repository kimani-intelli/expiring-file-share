# 3. Reserve storage before each upload

Status: accepted

## Context

Files go straight from the browser to the bucket. Without a limit, one user could use up the storage for everyone. Adding up saved files is not enough, because someone could start many uploads at once before any of them is saved.

## Decision

Each user gets 500 MB. Before an upload starts, the server reserves its size in the `uploads` table and refuses it if the total would pass the limit. A lock lets only one reservation per user run at a time. The signed upload accepts exactly the reserved size.

When the upload finishes, the reservation is replaced by a row in `files`. Reservations older than an hour belong to abandoned uploads. The user's next upload clears them and deletes anything they left in the bucket.

## Consequences

- A failed upload counts towards the limit for up to an hour.
- Space left by an abandoned upload is only freed when that user uploads again.
- Changing the limit means changing one number, `MAX_USER_BYTES`.
