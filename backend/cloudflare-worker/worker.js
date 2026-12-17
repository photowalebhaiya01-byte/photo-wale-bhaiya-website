/**
 * PHOTO WALE BHAIYA — Serverless Booking & Admin API (Cloudflare Workers + D1)
 * Implements the exact REST contract as backend/server.py.
 */
const VALID_STATUSES = [
  "New",
  "Contacted",
  "Awaiting Confirmation",
  "Confirmed",
  "Completed",
  "Cancelled",
];

const EMAIL_RE = /^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function istTodayIso() {
  return new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
}

function corsHeaders(env, request) {
  const reqOrigin = request.headers.get("Origin") || "";
  const allowed = env.ALLOWED_ORIGIN || "*";
  const allowOrigin =
    allowed === "*" ? reqOrigin || "*" : reqOrigin === allowed ? reqOrigin : allowed;
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    Vary: "Origin",
    "Access-Control-Allow-Methods": "GET, POST, PATCH, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
  };
}

function jsonResp(status, payload, env, request) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...corsHeaders(env, request),
    },
  });
}

async function hmacSign(secret, dataStr) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(dataStr));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function timingSafeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function createToken(secret, payload, ttlSeconds = 28800) {
  const body = { ...payload, exp: Math.floor(Date.now() / 1000) + ttlSeconds };
  const raw = JSON.stringify(body);
  const b64 = btoa(unescape(encodeURIComponent(raw))).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
  const sig = await hmacSign(secret, raw);
  return `${b64}.${sig}`;
}

async function verifyToken(secret, token) {
  if (!token || !token.includes(".")) return null;
  const [b64, sig] = token.split(".", 2);
  try {
    const padded = b64.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((b64.length + 3) % 4);
    const raw = decodeURIComponent(escape(atob(padded)));
    const expected = await hmacSign(secret, raw);
    if (!timingSafeEqual(sig, expected)) return null;
    const payload = JSON.parse(raw);
    if (Number(payload.exp || 0) < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

async function sendResendEmails(env, record) {
  if (!env.RESEND_API_KEY) {
    return {
      ok: false,
      state: "unconfigured",
      note: "Email infrastructure not configured (set RESEND_API_KEY); inquiry stored in database.",
    };
  }
  const fromEmail = env.RESEND_FROM_EMAIL || "Studio Desk <onboarding@resend.dev>";
  const toStudio = env.STUDIO_NOTIFY_EMAIL || "Photowalebhaiya01@gmail.com";
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toStudio],
        subject: `[${record.ref_code}] New Photoshoot Inquiry — ${record.service_title}`,
        text: `Reference: ${record.ref_code}\nService: ${record.service_title}\nDate: ${record.preferred_date} (${record.preferred_time})\nClient: ${record.full_name}\nPhone: ${record.phone}\nCity: ${record.city}\nNotes: ${record.message}`,
      }),
    });
    if (!res.ok) return { ok: false, state: "error", note: "Email provider returned an error; inquiry saved in database." };
    return { ok: true, state: "sent", note: "Studio notification delivered." };
  } catch {
    return { ok: false, state: "error", note: "Email request failed; inquiry saved in database." };
  }
}

function buildWhatsappUrl(env, record) {
  const num = env.STUDIO_WHATSAPP || "916202031810";
  const text =
    `Namaste Vishal ji,\nI submitted a photoshoot inquiry on PHOTO WALE BHAIYA.\n` +
    `Reference: ${record.ref_code}\nService: ${record.service_title}\n` +
    `Preferred Date: ${record.preferred_date} · ${record.preferred_time}\n` +
    `Name: ${record.full_name} (${record.city})\nPhone: ${record.phone}`;
  return `https://wa.me/${num}?text=${encodeURIComponent(text)}`;
}

function serializeRow(row) {
  const out = { ...row };
  try {
    out.preferences = JSON.parse(out.preferences_json || "{}");
  } catch {
    out.preferences = {};
  }
  delete out.preferences_json;
  out.flexible_dates = Boolean(out.flexible_dates);
  return out;
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(env, request) });
    }
    const url = new URL(request.url);
    const path = url.pathname;
    const secret = env.SESSION_SECRET || "pwb-fallback-secret-change-in-prod";

    if (request.method === "GET" && path === "/api/health") {
      return jsonResp(200, {
        ok: true,
        admin_configured: Boolean(env.ADMIN_PASSWORD),
        email_configured: Boolean(env.RESEND_API_KEY),
        today_ist: istTodayIso(),
      }, env, request);
    }

    if (request.method === "POST" && path === "/api/admin/login") {
      if (!env.ADMIN_PASSWORD) {
        return jsonResp(503, { ok: false, error: "ADMIN_PASSWORD secret is not configured." }, env, request);
      }
      let body = {};
      try { body = await request.json(); } catch {}
      if (!timingSafeEqual(String(body.password || ""), String(env.ADMIN_PASSWORD))) {
        return jsonResp(401, { ok: false, error: "Invalid studio password." }, env, request);
      }
      const token = await createToken(secret, { role: "admin" }, 28800);
      return jsonResp(200, { ok: true, token, expires_in: 28800 }, env, request);
    }

    if (request.method === "POST" && path === "/api/inquiries") {
      let d = null;
      try { d = await request.json(); } catch {}
      if (!d) return jsonResp(400, { ok: false, error: "Invalid JSON payload." }, env, request);
      if (String(d.company_website || "").trim()) {
        return jsonResp(400, { ok: false, error: "Spam check rejected submission." }, env, request);
      }

      const todayIst = istTodayIso();
      const fields = {};
      const svcSlug = String(d.service_slug || "").trim();
      const svcTitle = String(d.service_title || "").trim();
      const prefDate = String(d.preferred_date || "").trim();
      const prefTime = String(d.preferred_time || "").trim();
      const fullName = String(d.full_name || "").trim();
      const phone = String(d.phone || "").trim();
      const email = String(d.email || "").trim();
      const city = String(d.city || "").trim();

      if (!svcSlug || !svcTitle) fields.service_slug = "Please select a photography service.";
      if (!DATE_RE.test(prefDate) || prefDate < todayIst) fields.preferred_date = `Choose ${todayIst} or a future date.`;
      if (!prefTime) fields.preferred_time = "Choose a preferred time window.";
      if (fullName.length < 2) fields.full_name = "Full name is required.";
      if (phone.replace(/\D/g, "").length < 10) fields.phone = "Enter a valid phone number.";
      if (!EMAIL_RE.test(email)) fields.email = "Enter a valid email address.";
      if (city.length < 2) fields.city = "City or venue is required.";
      if (Object.keys(fields).length) {
        return jsonResp(422, { ok: false, error: "Please inspect highlighted fields.", fields }, env, request);
      }

      const idem = String(d.idempotency_key || "").trim() || crypto.randomUUID();
      const existing = await env.DB.prepare("SELECT * FROM inquiries WHERE idempotency_key = ?").bind(idem).first();
      if (existing) {
        const rec = serializeRow(existing);
        return jsonResp(200, {
          ok: true,
          duplicate: true,
          inquiry: rec,
          lookup_token: await createToken(secret, { ref: rec.ref_code }, 604800),
          whatsapp_url: buildWhatsappUrl(env, rec),
          email_sent: false,
          email_status: "duplicate",
          email_note: "Duplicate submission matched existing record.",
        }, env, request);
      }

      const hex = Array.from(crypto.getRandomValues(new Uint8Array(2)))
        .map((b) => b.toString(16).padStart(2, "0").toUpperCase())
        .join("");
      const refCode = `PWB-${todayIst.slice(0, 4)}-${hex}`;
      const nowIso = new Date().toISOString().replace(/\.\d+Z$/, "Z");

      await env.DB.prepare(
        `INSERT INTO inquiries (
          ref_code, idempotency_key, service_slug, service_title, preferences_json,
          preferred_date, preferred_time, flexible_dates, full_name, phone,
          whatsapp_number, email, city, preferred_contact, message, status,
          internal_notes, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'New', '', ?, ?)`
      ).bind(
        refCode,
        idem,
        svcSlug,
        svcTitle,
        JSON.stringify(d.preferences || {}),
        prefDate,
        prefTime,
        d.flexible_dates ? 1 : 0,
        fullName,
        phone,
        String(d.whatsapp_number || "").trim(),
        email,
        city,
        String(d.preferred_contact || "WhatsApp").trim(),
        String(d.message || "").trim().slice(0, 2000),
        nowIso,
        nowIso
      ).run();

      const row = await env.DB.prepare("SELECT * FROM inquiries WHERE ref_code = ?").bind(refCode).first();
      const created = serializeRow(row);
      const emailRes = await sendResendEmails(env, created);
      return jsonResp(201, {
        ok: true,
        duplicate: false,
        inquiry: created,
        lookup_token: await createToken(secret, { ref: refCode }, 604800),
        whatsapp_url: buildWhatsappUrl(env, created),
        email_sent: emailRes.ok,
        email_status: emailRes.state,
        email_note: emailRes.note,
      }, env, request);
    }

    if (request.method === "GET" && path === "/api/inquiries/status") {
      const ref = String(url.searchParams.get("ref") || "").trim().toUpperCase();
      const tok = String(url.searchParams.get("token") || "").trim();
      const claims = await verifyToken(secret, tok);
      if (!claims || claims.ref !== ref) {
        return jsonResp(403, { ok: false, error: "Invalid or expired lookup token." }, env, request);
      }
      const row = await env.DB.prepare("SELECT * FROM inquiries WHERE ref_code = ?").bind(ref).first();
      if (!row) return jsonResp(404, { ok: false, error: "Reference not found." }, env, request);
      const r = serializeRow(row);
      return jsonResp(200, {
        ok: true,
        inquiry: {
          ref_code: r.ref_code,
          status: r.status,
          service_title: r.service_title,
          preferred_date: r.preferred_date,
          preferred_time: r.preferred_time,
          city: r.city,
          created_at: r.created_at,
          updated_at: r.updated_at,
        },
      }, env, request);
    }

    const authHdr = request.headers.get("Authorization") || "";
    const claims = authHdr.startsWith("Bearer ") ? await verifyToken(secret, authHdr.slice(7).trim()) : null;

    if (request.method === "GET" && path === "/api/admin/inquiries") {
      if (!claims || claims.role !== "admin") return jsonResp(401, { ok: false, error: "Unauthorized" }, env, request);
      const stFilter = String(url.searchParams.get("status") || "").trim();
      const q = String(url.searchParams.get("q") || "").trim().toLowerCase();
      const allCounts = await env.DB.prepare("SELECT status, COUNT(*) as cnt FROM inquiries GROUP BY status").all();
      const counts = Object.fromEntries(VALID_STATUSES.map((s) => [s, 0]));
      for (const r of allCounts.results || []) counts[r.status] = r.cnt;

      let sql = "SELECT * FROM inquiries WHERE 1=1";
      const binds = [];
      if (VALID_STATUSES.includes(stFilter)) {
        sql += " AND status = ?";
        binds.push(stFilter);
      }
      if (q) {
        sql += " AND (LOWER(ref_code) LIKE ? OR LOWER(full_name) LIKE ? OR LOWER(phone) LIKE ? OR LOWER(city) LIKE ?)";
        const like = `%${q}%`;
        binds.push(like, like, like, like);
      }
      sql += " ORDER BY id DESC LIMIT 150";
      const listRes = await env.DB.prepare(sql).bind(...binds).all();
      return jsonResp(200, {
        ok: true,
        total: (listRes.results || []).length,
        counts,
        inquiries: (listRes.results || []).map(serializeRow),
      }, env, request);
    }

    const patchMatch = path.match(/^\/api\/admin\/inquiries\/([^/]+)$/);
    if (request.method === "PATCH" && patchMatch) {
      if (!claims || claims.role !== "admin") return jsonResp(401, { ok: false, error: "Unauthorized" }, env, request);
      const target = decodeURIComponent(patchMatch[1]);
      let d = {};
      try { d = await request.json(); } catch {}
      if (d.status && !VALID_STATUSES.includes(d.status)) {
        return jsonResp(422, { ok: false, error: "Invalid status value." }, env, request);
      }
      const existing = await env.DB.prepare("SELECT * FROM inquiries WHERE ref_code = ? OR CAST(id AS TEXT) = ?").bind(target, target).first();
      if (!existing) return jsonResp(404, { ok: false, error: "Inquiry not found." }, env, request);

      const finalStatus = d.status !== undefined ? d.status : existing.status;
      const finalNotes = d.internal_notes !== undefined ? String(d.internal_notes).slice(0, 2000) : existing.internal_notes;
      const nowIso = new Date().toISOString().replace(/\.\d+Z$/, "Z");

      await env.DB.prepare("UPDATE inquiries SET status = ?, internal_notes = ?, updated_at = ? WHERE id = ?")
        .bind(finalStatus, finalNotes, nowIso, existing.id)
        .run();
      const updated = await env.DB.prepare("SELECT * FROM inquiries WHERE id = ?").bind(existing.id).first();
      return jsonResp(200, { ok: true, inquiry: serializeRow(updated) }, env, request);
    }

    return jsonResp(404, { ok: false, error: "Endpoint not found." }, env, request);
  },
};
