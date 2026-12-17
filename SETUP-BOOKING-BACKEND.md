# PHOTO WALE BHAIYA — Booking Backend & Admin Portal Setup Guide

The 6-step reservation desk (`/book/`) and protected staff portal (`/admin/`) run against either:

1. **Local / VPS Zero-Dependency Python + SQLite Server** (`backend/server.py`)
2. **Serverless Production API on Cloudflare Workers + D1** (`backend/cloudflare-worker/`)

## Option 1: Local Server (`backend/server.py`)

```powershell
$env:PWB_ADMIN_PASSWORD="ChooseAStrongStudioPassword"
python backend/server.py
```

Listens on `http://127.0.0.1:8787` and stores inquiries in `backend/bookings.db` (excluded from Git). Supported environment variables: `PWB_ADMIN_PASSWORD`, `PWB_ADMIN_PASSWORD_HASH`, `PWB_SESSION_SECRET`, `PWB_PORT`, `PWB_DB_PATH`, `PWB_ALLOWED_ORIGIN`, `PWB_WHATSAPP_NUMBER`, `STUDIO_NOTIFY_EMAIL`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`.

## Option 2: Cloudflare Workers + D1 (`backend/cloudflare-worker/`)

1. Run `npx wrangler d1 create pwb-bookings` and apply `schema.sql` (`npx wrangler d1 execute pwb-bookings --remote --file=schema.sql`).
2. Add your `database_id` inside `wrangler.toml`.
3. Configure secrets: `ADMIN_PASSWORD`, `SESSION_SECRET`, and optional `RESEND_API_KEY`.
4. Deploy Worker via `npx wrangler deploy` and set `integrations.booking_api_url` in `_config.yml`.
