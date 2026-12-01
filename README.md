# Inkwell

A small, no-login notes app. Write in Markdown, synced across devices by a
sync ID instead of an account — type one in, or scan a QR code.

Built with SvelteKit 5 + a tiny SQLite-backed API, set in
[Bricolage Grotesque](https://fonts.google.com/specimen/Bricolage+Grotesque),
a Google Font designed around ink-trap detailing (the notched corners
traditionally cut into bold type so ink doesn't fill them in at small sizes
or on rough paper).

## Features

- Full CRUD on notes (title + Markdown body), autosaved as you type
- Markdown is rendered live (via `marked`) and sanitized (via `DOMPurify`)
- No accounts: every browser gets a permanent random device ID (stored in
  `localStorage`). Notes are grouped by a "sync ID", which defaults to your
  device's own ID.
- To see notes from another device, open **Sync**, enter its ID (or scan its
  QR code with your camera), and your app switches context to that pool of
  notes. Share your own ID/QR the same way so another device can see yours.
- Storage is SQLite via `@libsql/client` — a local file for development, or
  a hosted [Turso](https://turso.tech) database in production (see
  **Deploying** below).
- **Copy**: copies the whole note (title as a heading + Markdown body) to the
  clipboard, e.g. to paste into Slack or another app.
- **Export .md**: downloads the current note's body as `<title>.md`.
- **Import**: pick one or more `.md`/`.markdown`/`.txt` files and each becomes
  a new note (filename → title, file contents → body).
- **Search**: filters the note list by title or body text as you type.

## Developing

```sh
npm install
npm run dev -- --open
```

This runs the SvelteKit dev server (Vite) with the API routes and database
both served from the same process. With no `TURSO_DATABASE_URL` set (the
default — see `.env.example`), notes are stored in a local SQLite file
created on first run at `data/inkwell.db` (gitignored — it's local runtime
data, not part of the source).

## Deploying (Netlify + Turso)

This project uses `@sveltejs/adapter-netlify`, so `npm run build` targets
Netlify's serverless functions directly — just connect the repo on
[netlify.com](https://app.netlify.com) (build command `npm run build`,
publish directory `build` — adapter-netlify fills these in automatically if
you deploy via `netlify.toml`/the Netlify UI defaults for SvelteKit).

Netlify Functions have no persistent disk, so a local SQLite **file** doesn't
work there — each request can land on a different, throwaway filesystem.
Instead, point the app at [Turso](https://turso.tech), a hosted SQLite-
compatible database that `@libsql/client` talks to over HTTP, exactly the
same code path as the local file:

```sh
# one-time: install the CLI and sign up/log in (opens a browser)
brew install tursodatabase/tap/turso   # or see https://docs.turso.tech/cli/installation
turso auth signup                      # or: turso auth login

# create a database and get its connection details
turso db create inkwell
turso db show inkwell --url            # -> TURSO_DATABASE_URL
turso db tokens create inkwell         # -> TURSO_AUTH_TOKEN
```

Then, in the Netlify dashboard under **Site configuration → Environment
variables**, add:

- `TURSO_DATABASE_URL` — the `libsql://...` URL from `turso db show`
- `TURSO_AUTH_TOKEN` — the token from `turso db tokens create`

Redeploy (or trigger a new deploy) after setting them. Locally, leave both
unset and it keeps using the local SQLite file — no Turso account needed for
day-to-day development.

## How sync works

There's no auth and no server-side notion of a "user" — just a `device_id`
column on each note. The client:

1. Generates a short 6-character code (from a 32-symbol alphabet with
   look-alike characters removed) the first time it loads, and keeps it
   forever in `localStorage` as `inkwell.ownDeviceId`.
2. Uses a second `localStorage` value, `inkwell.activeSyncId`, as the key it
   actually queries the API with. This defaults to the device's own ID.
3. Lets you overwrite `activeSyncId` at any time (by typing an ID or
   scanning a QR code), which just repoints the app at a different note
   pool. "Use this device's own ID instead" switches back.

Because everything hinges on knowing the ID, anyone with it can read/write
that pool of notes — there's no password. That's an intentional trade-off
for a zero-setup personal tool, not meant for sensitive data.

## Project layout

```
src/env.ts                  declares TURSO_DATABASE_URL / TURSO_AUTH_TOKEN
src/lib/server/db.ts        SQLite access (@libsql/client, lazy-initialized)
src/routes/api/notes/       REST-ish CRUD endpoints
src/lib/deviceId.ts         device/sync ID persistence (client-side)
src/lib/markdown.ts         marked + DOMPurify rendering
src/lib/components/         Editor, NoteList, SyncModal (QR generate/scan)
src/routes/+page.svelte     main app shell
```
