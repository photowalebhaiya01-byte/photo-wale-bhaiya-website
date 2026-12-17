# PHOTO WALE BHAIYA — Studio Showcase & Booking Platform

Official photography studio showcase, multi-facet visual archive (`/portfolio/`), studio tour (`/studio/`), and 6-step photoshoot reservation desk (`/book/`) for **PHOTO WALE BHAIYA** (Vishal Kumar & Vinay Maurya, Varanasi).

> **Production Domain Protection**: `.github/workflows/pages.yml` deploys strictly `./coming-soon` when `PRODUCTION_COMING_SOON` is `'true'`. Do not run deployments or alter `./coming-soon` during local development.

## Local Preview Workflow

1. **Start Jekyll (`http://127.0.0.1:4000/`)**:
   ```powershell
   bundle exec jekyll serve --config _config.yml,_config_dev.yml --livereload
   ```
2. **Start Local Booking & Admin Backend (`http://127.0.0.1:8787/`)**:
   ```powershell
   $env:PWB_ADMIN_PASSWORD="dev-studio-password"
   python backend/server.py
   ```
   See [SETUP-BOOKING-BACKEND.md](./SETUP-BOOKING-BACKEND.md) for Cloudflare Workers + D1 and SMTP email details.
