# Admin Password Reset — Relyon

This explains, from zero, how to reset the Relyon admin account's
password. Assume you remember almost nothing about this project when
reading this — every step is spelled out.

---

## When to use this

The client contacts you saying they forgot their admin password, or
want their password changed for any reason. There is no in-app
"Forgot Password" flow in this project — this manual process is the
only way to reset it, by design (see "Why no email reset flow"
below).

---

## What you need before starting

1. **Access to the project's GitHub repository** (you must be able
   to clone it — ask whoever owns the GitHub account/organization if
   you've lost access).
2. **The production database credentials** — specifically the
   `DATABASE_URL` and `DIRECT_URL` values for the real, live Supabase
   project (not a test/local one). These are secrets, never stored in
   GitHub — you'll need to retrieve them from wherever you store
   production secrets securely (e.g. a password manager, or logging
   into the Supabase dashboard directly and copying them fresh from
   there under Project Settings → Database).
3. **Node.js installed** on whatever computer you're using (if it's
   a brand new machine, you'll need to install this first).

> **If you don't have access to the production database credentials
> and can't retrieve them**, you cannot proceed — there is no
> alternative path. This is intentional: it means nobody can reset
> the admin password without real access to the real production
> database.

*Ask an AI assistant: "How do I find my Supabase project's
DATABASE_URL and DIRECT_URL connection strings?"*

---

## Step-by-step reset process

### 1. Get the project onto your computer

If the project is already on this computer, skip to step 3.

If not — clone it from GitHub:

```bash
git clone <your-repo-url>
cd relon
```

*Ask an AI assistant: "How do I clone a GitHub repository onto my
computer using the terminal?"*

### 2. Install dependencies

```bash
npm install
```

This downloads everything the project needs to run. It's normal for
this to take a minute or two.

*Ask an AI assistant: "What does npm install actually do, and why do
I need to run it after cloning a project?"*

### 3. Set up your environment variables

In the project's root folder, create a file literally named `.env`
(no other text before or after the dot).

Inside it, you need at minimum:

```
DATABASE_URL="your-real-production-pooled-connection-string"
DIRECT_URL="your-real-production-direct-connection-string"
```

**Do not** paste real production credentials into this
documentation file, into GitHub, or anywhere outside your local
`.env` file. Retrieve them fresh from Supabase or your secure
credential storage each time.

*Ask an AI assistant: "How do I create a .env file in VS Code, and
why shouldn't it be committed to GitHub?"*

### 4. Double-check you're pointed at the REAL production database

Before running anything that changes data, confirm your `.env`'s
`DATABASE_URL` actually points to the live Supabase project — not a
test, staging, or old local database. Open your Supabase dashboard,
go to the correct project, and compare its connection string against
what's in your `.env`.

**This step matters — running this script against the wrong database
does nothing (safely) to the real one, but could confuse you into
thinking a reset worked when it didn't.**

*Ask an AI assistant: "How can I confirm which database a
DATABASE_URL environment variable actually points to?"*

### 5. Run the reset script

```bash
npx tsx scripts/reset-admin.ts
```

*Ask an AI assistant: "What does npx tsx do, and why would a project
use it to run a TypeScript file directly?"*

### 6. Enter the admin's email when prompted

Type it exactly as it appears in the database (case doesn't matter,
but spelling does).

### 7. Enter and confirm the new password when prompted

The characters you type will show as `*` instead of the real letters
— this is intentional, so nobody looking at your screen can read the
password as you type it. You'll be asked to type it twice, to catch
any typos.

### 8. Confirm the result

The script will print either:
- `Success: password updated for <email>.` — the reset worked.
- A clear error message starting with `ERROR:` explaining what went
  wrong (wrong email, passwords didn't match, password too short,
  etc.) — nothing was changed in this case.

### 9. Tell the client their password has been changed

Let them know directly (call, message, however you normally
communicate) — the new password isn't stored anywhere else, so you
should also tell them the new password directly at this point,
through a secure channel, since the script deliberately never logs
or displays it again after this run.

### 10. Verify the new password actually works

Have the client (or you, on their behalf) try logging in at
`/admin/login` with the new password, to confirm everything is
correctly connected end-to-end.

---

## "I no longer have this project on my computer. What do I do?"

This is the same situation as a brand new laptop, a year or more
later, having forgotten everything about this setup. Follow this
exact path:

1. **Clone the GitHub repository** fresh (step 1 above).
2. **Install dependencies** (step 2 above).
3. **Recreate your `.env` file from scratch** — it will not exist on
   a new computer, and should never be recovered from GitHub (it was
   never there to begin with — this is intentional).
4. **Retrieve the real production credentials** from your secure
   credential storage (password manager, or directly from the
   Supabase dashboard under Project Settings → Database) — never
   from GitHub, never from old chat logs, never from documentation.
5. **Continue from step 4 above** (confirm you're pointed at the real
   production database) through to the end.

*Ask an AI assistant: "I need to set up an existing Next.js +
Prisma + Supabase project on a brand new computer — what are all the
steps, starting from literally nothing installed?"*

---

## Why no email-based reset flow

This project intentionally has no "Forgot Password" page, no reset
tokens, and no automated reset email. There is only ever one admin
account, so a developer-run manual reset was chosen instead of
building and maintaining an email-sending system for a single user.

---

## Security warnings — read before doing any of this

- **Never commit `.env` or any file containing real credentials to
  GitHub.** If you're ever unsure whether something is safely
  ignored, check that `.env` is listed in `.gitignore` before
  committing anything.
- **Never put a real password directly into source code, this
  documentation file, or any chat/notes you might save elsewhere.**
- **Never print or log the actual password** — the script is built to
  avoid this already; don't work around that for convenience.
- **Always double-check (step 4) that you're connected to the real
  production database** before running the reset — running it
  against the wrong database wastes time but changes nothing real;
  running the right script against the right database is the whole
  point of this process.
- **This script directly modifies the live, production admin
  account.** Treat running it with the same seriousness as directly
  editing the production database, because that is exactly what it
  does.

*Ask an AI assistant, any time you're unsure: "I'm about to run a
script that directly updates a production database — what should I
double-check first?"*