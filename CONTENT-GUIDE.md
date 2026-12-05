# PHOTO WALE BHAIYA — Owner Content & Replacement Guide

This Jekyll website is structured so **Vishal Kumar** (or a studio manager) can update portfolio stories, wedding photographs, cinema films, reviews, and booking integrations strictly by editing clean YAML/Markdown files—without ever rewriting HTML or CSS layouts.

---

## 1. Uploading Real Wedding Photographs (Zero Layout Edits Needed)

1. Export **unwatermarked** high-resolution images (recommended: `1600×2000px` for `4:5` portrait slots, `2400×1600px` for `3:2` wide spreads, `1920×1080px` for `16:9` film posters). Compress gently (~200–450 KB JPEG/WebP).
2. Place new celebration folders inside:
   ```
   assets/images/stories/<couple-slug>/
     01-cover.jpg
     02-prep.jpg
     ...
   ```
3. Duplicate a file in `_stories/` (for example `_stories/heritage-ghat-wedding-concept.md`), change:
   - `status: "published"`
   - `title`, `slug`, `location_tag`, `venue_label`
   - Set `cover_custom_src: "/assets/images/stories/<couple-slug>/01-cover.jpg"` (and remove `cover_slug` / `cover_badge`).
   - Inside `chapters:`, replace placeholder frames (`slot_code`, `prompt`) with:
     ```yaml
     - custom_src: "/assets/images/stories/<couple-slug>/02-prep.jpg"
       alt: "Descriptive ritual and venue alt text for Google image SEO"
       width: 1600
       height: 2000
       ratio_class: "ratio-4-5"
       caption: "Optional quiet editorial caption"
     ```
4. Delete or unpublish (`published: false`) the concept placeholder files once 4–6 genuine celebrations are live.

---

## 2. Replacing Hero & Founder Moodboard Frames

- **Homepage Hero Lead Frame**: Open `_data/home.yml` -> `hero.image` and update to a custom `2400×1350` landscape wedding frame (or replace `assets/images/brand/varanasi-ghats-dawn.*`), then set `is_concept: false`.
- **Founder Portrait (`/about/` & Homepage Section 06)**: Open `_data/home.yml` -> `founder_preview.image` and `about.html` to point to a candid portrait of Vishal Kumar (`896×1200px` / `4:5`).

---

## 3. Adding Real Wedding Films (`/wedding-films/` & Homepage Theater)

Open `_data/films.yml`:
- Set `status: "published"`
- Set `video_type: "youtube"` or `"vimeo"` or `"mp4"`
- Populate `video_id` (e.g. YouTube/Vimeo ID) or `mp4_url`
- Set a clean 16:9 poster image path.

---

## 4. Enabling Confirmed Pre-Wedding Scope & Verified Client Reviews

- **Pre-Wedding Confirmation**: In `_config.yml`, change `features.pre_wedding_confirmed: true` once Vishal confirms availability and uploads genuine ghat/couple portraits.
- **Verified Testimonials**: Add genuine couple quotes with written permission to `_data/testimonials.yml` under `published:`, then set `features.show_verified_reviews: true` in `_config.yml`. Never publish unverified or synthetic quotes.

---

## 5. External Form Backend & Analytics Integration

- **Enquiry Form Email Delivery (Optional)**: The inquiry concierge already formats all 5 fields into a clean pre-filled WhatsApp thread for `+91 62020 31810` right out of the box. To *also* receive email copies via [Formspree](https://formspree.io/), paste your endpoint URL into `_config.yml` -> `integrations.formspree_endpoint`.
- **Google Analytics 4**: Add your Measurement ID (`G-...`) to `_config.yml` -> `integrations.ga4_measurement_id`. Custom conversion events (`generate_lead`, `click_whatsapp`, `click_phone_call`, `play_wedding_film`) are already wired in `assets/js/main.js`.
- **Canonical Domain & Email**: Update `url` and `brand.email` in `_config.yml` as soon as DNS (`photowalebhaiya.in` or `photowalebhaiyastudio.com`) goes live.
