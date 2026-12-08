# PHOTO WALE BHAIYA — Studio Content & Asset Guide (Non-Technical)

This guide explains how Vishal Kumar or studio coordinators can add genuine client photography, video reels, and verified reviews without modifying core templates.

---

## 1. Updating Real Client Photographs Across the 8 Services
Each of the eight service disciplines (`/services/tourist-travel-photography/`, `/services/birthday-celebration-shoot/`, `/services/car-bike-delivery-shoot/`, `/services/puja-inauguration-shoot/`, etc.) reads from `_data/services.yml`:
1. Place approved high-resolution images inside `assets/images/portfolio/<category-slug>/` (include `.jpg` plus `.webp` / `.avif` sizes if generating responsive variants).
2. Avoid stock images or unrelated couples — only upload authentic photographs shot by PHOTO WALE BHAIYA with client consent.
3. Update `primary_image`, `secondary_image`, and `asset_note` in `_data/services.yml` once dedicated service assets are added.

## 2. Enabling Live Cinema Reels (`/wedding-films/`)
Edit `_data/films.yml`:
- Add a direct `.mp4` path in `mp4_url`, OR
- Set `video_type: "youtube"` and `video_id: "YOUR_YOUTUBE_ID"` (or `vimeo`).
- Replace `poster_image` with a crisp 16:9 still frame from that real film.

## 3. Updating Leadership Profiles (Vishal Kumar & Vinay Maurya)
Edit `_data/leadership.yml`:
- Authentic portraits live in `assets/images/brand/vishal-kumar-founder.jpg` and `assets/images/brand/vinay-maurya-cofounder.jpg` (with matching `-270` / `-392` responsive `.webp` and `.avif` variants).
- Only publish verified credentials, event certificates, and studio roles.

## 4. Publishing Verified Client Reflections
1. Never add invented names or testimonials.
2. Add genuine permissioned quotes in `_data/testimonials.yml` under `published:`.
3. Set `show_verified_reviews: true` inside `_config.yml`.

## 5. Official Business Details (Synchronized Across Footer, Concierge & Schema)
- **Studio Name:** `PHOTO WALE BHAIYA`
- **Founder & Co-Founder:** `Vishal Kumar` & `Vinay Maurya`
- **Address:** `House No. 100, Vaishnav Nagar Colony, Bhagwanpur, Lanka, Varanasi, Uttar Pradesh – 221005, India.`
- **Phone / WhatsApp:** `+91 6202031810`
- **Email:** `Photowalebhaiya01@gmail.com`
