# 2. The app checks expiry, not only the storage URL

Status: accepted

## Context

Storage providers can sign a URL that expires by itself. Handing that URL to visitors would be simple, but the owner could not turn off one link early.

## Decision

Each share link is a random token stored in Postgres with a required expiry time. When a visitor opens it, the server checks that it is active and shows the file name with a download button. The button checks the link again, then redirects to a storage URL that lasts 60 seconds.

Unknown, expired and turned-off links all show the same message, so nobody can tell whether a link ever existed.

## Consequences

- Owners can turn off a single link at any time.
- Every visit needs a database lookup.
- Chat apps that preview links load the page, not the file.
- Someone who already has the 60-second URL can use it until it runs out, even if the link was just turned off.
