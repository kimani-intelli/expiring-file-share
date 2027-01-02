# 5. Self-destruct by destroying a key

Status: accepted

## Context

Once someone downloads a normal file, the app can't change or delete it. Owners still want to show a file for a short time without handing it over.

## Decision

An owner can make a view-only link for an image, a PDF or a text file. The app makes a separate copy of the file, encrypts it with AES-256-GCM and its own random key, and stores the copy in the bucket and the key in Postgres.

When a visitor opens the file, the server checks the link and returns the key with a 60-second address for the copy. The browser decrypts it in memory and draws it as pictures. There is no download, and the download route refuses these links.

When the link expires or is turned off, the key is deleted first and the copy second. Without the key, the copy can't be read, even if someone kept it. An open page falls apart when its time runs out. It also asks the server every 10 seconds whether the link still works.

The pages turn to dust over the last part of the link's time, and the dust becomes the broken link on the closing screen. It is drawn with WebGL, without a 3D library. Visitors who ask for less motion, or whose browser has no WebGL, see still pages until the link ends.

Keys are destroyed when someone opens a link or a files page, when an owner turns a link off, and once a day by a scheduled job. The server never gives out a key for an ended link, even before that clean-up.

## Consequences

- Nothing can stop a screenshot or a photo of the screen. Each page carries a faint mark with the link's ID, so a leak can be traced to a link.
- A visitor with the right tools can save the key and the picture while the link is live. This makes copying harder, not impossible.
- The owner's original file is not touched, and stays in their files.
- The copy doesn't count towards the owner's storage limit. A file can only have one view-only link at a time.
- Word, Excel, PowerPoint and ZIP files can't be view-only, because browsers can't show them.
- Database backups can hold old keys until they are deleted.
