# Expiring File Share

Upload a private file and share it with a link that expires when you choose, from 1 minute to 7 days. Whoever has the link can download the file without an account until then. Images, PDFs and text files can be viewed on the page first. They can also be shared as view only, and destroy themselves when the time is up.

Live at [share.kimanimcleish.com](https://share.kimanimcleish.com).

![The landing page: a page made of thousands of points, next to the words Share a file. The link takes itself down.](docs/images/landing.png)

## Status

| Area | Status |
| --- | --- |
| Project setup, database schema and link expiry rules | Built |
| Sign-in, sign-up and a protected files page | Built |
| Upload, list, download and delete files | Built |
| Create, open and turn off share links | Built |
| Storage limit of 500 MB per user | Built |
| Delete a user's files when their account is deleted | Built |
| View-only files that self-destruct | Built |
| Live site | [share.kimanimcleish.com](https://share.kimanimcleish.com) |

## How it works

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
    A-->>V: Show the file name and a download button
    V->>A: Click download
    A->>D: Is it still active?
    A-->>V: Redirect to a 60-second download URL
    V->>B: Download file
```

A view-only link works differently. The app encrypts a separate copy of the file, and the visitor's browser gets the key only while the link is live. When the link ends, the server deletes the key and the copy. It can't prevent screenshots, so each page carries a faint mark with the link's ID.

The reasons behind the main choices are in [docs/decisions](docs/decisions).

## Stack

Next.js, TypeScript, Tailwind CSS, Clerk, Railway Postgres, a Railway storage bucket and Vercel.

## Design

The landing page draws a file as about 33,000 points, or half that on a phone. As you scroll, the same points become the link's address, then a clock that runs down, then a chain link that snaps.

- [src/components/field](src/components/field) draws the points with WebGL and no 3D library. The positions are worked out once, and the graphics card moves them.
- The same points show real state in the app. On the files page they gather as a file uploads, count down to the next link to expire, and snap when a link is turned off. On a shared link they wear away as time runs out.
- [src/components/landing/story.tsx](src/components/landing/story.tsx) ties the shapes to the scroll position.
- [src/components/time-scale.tsx](src/components/time-scale.tsx) is the ruler that shows how much time a link has left. The time is always written next to it.

Drawing stops when the field is off screen. People who ask their device for less motion get still shapes. Without WebGL, every word is still there.

The typeface is [Plus Jakarta Sans](https://github.com/tokotype/PlusJakartaSans), under the [SIL Open Font License](src/app/fonts/OFL.txt).

## Run it locally

You need Node.js 22 or newer, a [Clerk](https://dashboard.clerk.com) application with email and password, Google and Apple turned on, and a [Railway](https://railway.com) project with Postgres and a storage bucket.

1. Install packages: `npm install`.
2. Copy `.env.example` to `.env.local` and fill in every value. You can leave out the webhook secret on your own computer.
3. Create the tables: `npm run db:setup`. Run it again after any change to `db/schema.sql`. It only adds missing tables.
4. Allow uploads from your computer: `npm run bucket:setup`.
5. Start the app: `npm run dev`, then open http://localhost:3000.

For a live site, run `npm run bucket:setup -- https://your-site.com` with the live bucket's settings.

### Delete files with the account

Clerk tells the app when an account is deleted. On each deployed site:

1. In the Clerk dashboard, open **Webhooks** and add an endpoint: `https://your-site.com/api/webhooks/clerk`.
2. Subscribe it to `user.deleted` only.
3. Copy its signing secret into `CLERK_WEBHOOK_SIGNING_SECRET` on the host.

## Checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

The database tests use an in-memory Postgres, so no setup is needed. CI runs the same checks on every pull request. See [CONTRIBUTING.md](CONTRIBUTING.md) for the branch and commit rules.
