# PHOTO WALE BHAIYA — Official Jekyll Website

Editorial photography, wedding films, and visual storytelling flagship for **PHOTO WALE BHAIYA** (founded by **Vishal Kumar** in Varanasi, Uttar Pradesh, India).

---

## Technology Stack

- **Generator**: Jekyll 4.4+
- **Templating**: Liquid
- **Styling**: Modular Sass (`_sass/*.scss` compiled via `jekyll-sass-converter` / `sass-embedded`)
- **Interactivity**: Zero-dependency Vanilla JavaScript (`assets/js/main.js`)
- **SEO & Discovery**: `jekyll-seo-tag`, `jekyll-sitemap`, `robots.txt`, and validated JSON-LD (`ProfessionalService` + `BreadcrumbList`)
- **Media**: Responsive `<picture>` delivery with AVIF, WebP, and progressive JPEG fallbacks

---

## Local Development & Preview

Ensure Ruby and Bundler/Jekyll are installed (`ruby -v`, `jekyll -v`).

1. Install gems (first time only):
   ```powershell
   bundle install
   ```
2. Start local preview server with live reload at `http://127.0.0.1:4000/` (uses empty `baseurl` via `_config_dev.yml`):
   ```powershell
   bundle exec jekyll serve --config _config.yml,_config_dev.yml --livereload
   ```
   Or override baseurl directly via CLI:
   ```powershell
   bundle exec jekyll serve --baseurl "" --livereload
   ```

> Note: `_config.yml` sets `baseurl: "/photo-wale-bhaiya-website"` for the live GitHub Pages project URL (`https://photowalebhaiya01-byte.github.io/photo-wale-bhaiya-website/`), while `.github/workflows/pages.yml` builds Jekyll 4.4 + Sass Embedded natively via GitHub Actions.

---

## Production Build

Generate the static production site into `_site/`:

```powershell
JEKYLL_ENV=production bundle exec jekyll build
```
In PowerShell:
```powershell
$env:JEKYLL_ENV="production"; bundle exec jekyll build
```

Upload the generated `_site/` directory to any static edge host (**Cloudflare Pages**, **Netlify**, **Vercel**, **GitHub Pages**, or any cPanel/Nginx root). Note that GitHub Pages runs safe-mode gems by default, whereas Cloudflare Pages, Netlify, and GitHub Actions support full Jekyll 4.4 builds out of the box.

---

## Content & Portfolio Management

See [CONTENT-GUIDE.md](./CONTENT-GUIDE.md) for non-technical instructions on:
- Replacing concept placeholder visuals with Vishal's unwatermarked wedding photographs
- Publishing full wedding essays inside `_stories/`
- Embedding 1080p/4K wedding films in `_data/films.yml`
- Enabling verified client testimonials in `_data/testimonials.yml`
- Connecting optional Formspree email alerts and GA4 measurement
