#!/usr/bin/env python3
"""
PHOTO WALE BHAIYA — Zero-Dependency Booking & Studio Admin API Server
Python 3 stdlib + SQLite3 server matching backend/cloudflare-worker/worker.js.

Required environment variable for /admin/ login:
  PWB_ADMIN_PASSWORD   (or PWB_ADMIN_PASSWORD_HASH as pbkdf2_sha256$...)
Optional environment variables:
  PWB_SESSION_SECRET   (random runtime secret generated if omitted)
  PWB_PORT             (default: 8787)
  PWB_DB_PATH          (default: backend/bookings.db)
  PWB_ALLOWED_ORIGIN   (default: *)
  PWB_WHATSAPP_NUMBER  (default: 916202031810)
  STUDIO_NOTIFY_EMAIL  (default: Photowalebhaiya01@gmail.com)
  SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS
"""

import base64
import datetime
import hashlib
import hmac
import http.server
import json
import os
import re
import secrets
import smtplib
import sqlite3
import sys
import time
import urllib.parse
from email.message import EmailMessage

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.environ.get("PWB_DB_PATH", os.path.join(BASE_DIR, "bookings.db"))
PORT = int(os.environ.get("PWB_PORT", "8787"))
ALLOWED_ORIGIN = os.environ.get("PWB_ALLOWED_ORIGIN", "*")
SESSION_SECRET = os.environ.get("PWB_SESSION_SECRET") or secrets.token_hex(32)
ADMIN_PASSWORD = os.environ.get("PWB_ADMIN_PASSWORD", "")
ADMIN_PASSWORD_HASH = os.environ.get("PWB_ADMIN_PASSWORD_HASH", "")
STUDIO_WHATSAPP = os.environ.get("PWB_WHATSAPP_NUMBER", "916202031810")
STUDIO_NOTIFY_EMAIL = os.environ.get("STUDIO_NOTIFY_EMAIL", "Photowalebhaiya01@gmail.com")

VALID_STATUSES = (
    "New",
    "Contacted",
    "Awaiting Confirmation",
    "Confirmed",
    "Completed",
    "Cancelled",
)

EMAIL_RE = re.compile(r"^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$")
DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
RATE_BUCKETS = {}


def ist_today_iso():
    ist = datetime.timezone(datetime.timedelta(hours=5, minutes=30))
    return datetime.datetime.now(ist).date().isoformat()


def utc_now_iso():
    return datetime.datetime.now(datetime.timezone.utc).replace(microsecond=0).isoformat()


def init_db():
    os.makedirs(os.path.dirname(DB_PATH) or ".", exist_ok=True)
    with sqlite3.connect(DB_PATH) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS inquiries (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                ref_code TEXT UNIQUE NOT NULL,
                idempotency_key TEXT UNIQUE NOT NULL,
                service_slug TEXT NOT NULL,
                service_title TEXT NOT NULL,
                preferences_json TEXT NOT NULL DEFAULT '{}',
                preferred_date TEXT NOT NULL,
                preferred_time TEXT NOT NULL,
                flexible_dates INTEGER NOT NULL DEFAULT 0,
                full_name TEXT NOT NULL,
                phone TEXT NOT NULL,
                whatsapp_number TEXT DEFAULT '',
                email TEXT NOT NULL,
                city TEXT NOT NULL,
                preferred_contact TEXT NOT NULL DEFAULT 'WhatsApp',
                message TEXT DEFAULT '',
                status TEXT NOT NULL DEFAULT 'New',
                internal_notes TEXT DEFAULT '',
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )
            """
        )
        conn.commit()


def sign_token(payload, ttl_seconds=28800):
    body = dict(payload)
    body["exp"] = int(time.time()) + ttl_seconds
    raw = json.dumps(body, separators=(",", ":")).encode("utf-8")
    b64 = base64.urlsafe_b64encode(raw).decode("ascii").rstrip("=")
    sig = hmac.new(SESSION_SECRET.encode("utf-8"), raw, hashlib.sha256).hexdigest()
    return f"{b64}.{sig}"


def verify_token(token):
    if not token or "." not in token:
        return None
    b64, sig = token.split(".", 1)
    try:
        padded = b64 + "=" * (-len(b64) % 4)
        raw = base64.urlsafe_b64decode(padded.encode("ascii"))
        expected = hmac.new(SESSION_SECRET.encode("utf-8"), raw, hashlib.sha256).hexdigest()
        if not hmac.compare_digest(sig, expected):
            return None
        payload = json.loads(raw.decode("utf-8"))
        if int(payload.get("exp", 0)) < int(time.time()):
            return None
        return payload
    except Exception:
        return None


def verify_admin_secret(candidate):
    if ADMIN_PASSWORD_HASH.startswith("pbkdf2_sha256$"):
        try:
            _, iters, salt, digest = ADMIN_PASSWORD_HASH.split("$", 3)
            dk = hashlib.pbkdf2_hmac(
                "sha256", candidate.encode("utf-8"), salt.encode("utf-8"), int(iters)
            ).hex()
            return hmac.compare_digest(dk, digest)
        except Exception:
            return False
    if ADMIN_PASSWORD:
        return hmac.compare_digest(candidate, ADMIN_PASSWORD)
    return False


def rate_ok(bucket, ip, limit=18, window=600):
    now = time.time()
    key = (bucket, ip)
    arr = [ts for ts in RATE_BUCKETS.get(key, []) if now - ts < window]
    if len(arr) >= limit:
        RATE_BUCKETS[key] = arr
        return False
    arr.append(now)
    RATE_BUCKETS[key] = arr
    return True


def serialize_row(row):
    d = dict(row)
    try:
        d["preferences"] = json.loads(d.pop("preferences_json", "{}") or "{}")
    except Exception:
        d["preferences"] = {}
    d["flexible_dates"] = bool(d.get("flexible_dates", 0))
    return d


def try_send_smtp_emails(record):
    host = os.environ.get("SMTP_HOST", "").strip()
    user = os.environ.get("SMTP_USER", "").strip()
    pwd = os.environ.get("SMTP_PASS", "").strip()
    port = int(os.environ.get("SMTP_PORT", "587"))
    if not host or not user or not pwd:
        return (
            False,
            "unconfigured",
            "Email infrastructure not configured; inquiry stored in studio database.",
        )

    try:
        studio_msg = EmailMessage()
        studio_msg["Subject"] = f"[{record['ref_code']}] New Photoshoot Inquiry — {record['service_title']}"
        studio_msg["From"] = user
        studio_msg["To"] = STUDIO_NOTIFY_EMAIL
        studio_msg.set_content(
            f"Reference: {record['ref_code']}\n"
            f"Service: {record['service_title']}\n"
            f"Preferred Date: {record['preferred_date']} ({record['preferred_time']})\n"
            f"Client: {record['full_name']}\n"
            f"Phone: {record['phone']} | Email: {record['email']}\n"
            f"City/Venue: {record['city']}\n"
            f"Notes: {record['message']}\n"
        )

        client_msg = EmailMessage()
        client_msg["Subject"] = f"Request Received ({record['ref_code']}) — PHOTO WALE BHAIYA"
        client_msg["From"] = user
        client_msg["To"] = record["email"]
        client_msg.set_content(
            f"Namaste {record['full_name']},\n\n"
            f"We have recorded your photoshoot inquiry ({record['ref_code']}) for {record['service_title']}.\n"
            f"Requested Date: {record['preferred_date']} ({record['preferred_time']})\n"
            f"Vishal Kumar & Vinay Maurya will verify crew availability and reply shortly via {record['preferred_contact']}.\n"
        )

        with smtplib.SMTP(host, port, timeout=10) as smtp:
            smtp.starttls()
            smtp.login(user, pwd)
            smtp.send_message(studio_msg)
            smtp.send_message(client_msg)
        return True, "sent", "Notification & client acknowledgment emails sent."
    except Exception:
        return False, "error", "Email dispatch failed; inquiry saved securely in studio database."


def build_whatsapp_url(record):
    txt = (
        f"Namaste Vishal ji,\n"
        f"Photoshoot inquiry submitted via PHOTO WALE BHAIYA.\n"
        f"Reference: {record['ref_code']}\n"
        f"Service: {record['service_title']}\n"
        f"Preferred Date: {record['preferred_date']} · {record['preferred_time']}\n"
        f"Name: {record['full_name']} ({record['city']})\n"
        f"Phone: {record['phone']}"
    )
    return f"https://wa.me/{STUDIO_WHATSAPP}?text={urllib.parse.quote(txt)}"


class Handler(http.server.BaseHTTPRequestHandler):
    def log_message(self, format, *args):
        sys.stderr.write(f"[PWB API] {self.address_string()} - {format % args}\n")

    def send_cors_headers(self):
        origin = self.headers.get("Origin", "")
        allow = origin if (ALLOWED_ORIGIN == "*" and origin) else ALLOWED_ORIGIN
        self.send_header("Access-Control-Allow-Origin", allow)
        self.send_header("Vary", "Origin")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PATCH, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")

    def send_json(self, status, payload):
        raw = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_cors_headers()
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def read_json(self):
        length = int(self.headers.get("Content-Length", "0") or "0")
        if length <= 0 or length > 65536:
            return None
        try:
            return json.loads(self.rfile.read(length).decode("utf-8"))
        except Exception:
            return None

    def auth_admin(self):
        hdr = self.headers.get("Authorization", "")
        if not hdr.startswith("Bearer "):
            return None
        payload = verify_token(hdr[7:].strip())
        if not payload or payload.get("role") != "admin":
            return None
        return payload

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_cors_headers()
        self.end_headers()

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        qs = urllib.parse.parse_qs(parsed.query)

        if path == "/api/health":
            return self.send_json(
                200,
                {
                    "ok": True,
                    "admin_configured": bool(ADMIN_PASSWORD or ADMIN_PASSWORD_HASH),
                    "email_configured": bool(os.environ.get("SMTP_HOST")),
                    "today_ist": ist_today_iso(),
                },
            )

        if path == "/api/inquiries/status":
            ref = (qs.get("ref", [""])[0] or "").strip().upper()
            tok = (qs.get("token", [""])[0] or "").strip()
            claims = verify_token(tok)
            if not claims or claims.get("ref") != ref:
                return self.send_json(403, {"ok": False, "error": "Invalid or expired lookup token."})
            with sqlite3.connect(DB_PATH) as conn:
                conn.row_factory = sqlite3.Row
                row = conn.execute("SELECT * FROM inquiries WHERE ref_code = ?", (ref,)).fetchone()
            if not row:
                return self.send_json(404, {"ok": False, "error": "Reference not found."})
            r = serialize_row(row)
            return self.send_json(
                200,
                {
                    "ok": True,
                    "inquiry": {
                        "ref_code": r["ref_code"],
                        "status": r["status"],
                        "service_title": r["service_title"],
                        "preferred_date": r["preferred_date"],
                        "preferred_time": r["preferred_time"],
                        "city": r["city"],
                        "created_at": r["created_at"],
                        "updated_at": r["updated_at"],
                    },
                },
            )

        if path == "/api/admin/inquiries":
            if not self.auth_admin():
                return self.send_json(401, {"ok": False, "error": "Unauthorized"})
            st_filter = (qs.get("status", [""])[0] or "").strip()
            q = (qs.get("q", [""])[0] or "").strip().lower()
            limit = min(300, max(1, int((qs.get("limit", ["150"])[0] or "150"))))

            with sqlite3.connect(DB_PATH) as conn:
                conn.row_factory = sqlite3.Row
                counts = {s: 0 for s in VALID_STATUSES}
                for st, cnt in conn.execute("SELECT status, COUNT(*) FROM inquiries GROUP BY status"):
                    counts[st] = cnt
                sql = "SELECT * FROM inquiries WHERE 1=1"
                params = []
                if st_filter in VALID_STATUSES:
                    sql += " AND status = ?"
                    params.append(st_filter)
                if q:
                    sql += " AND (LOWER(ref_code) LIKE ? OR LOWER(full_name) LIKE ? OR LOWER(phone) LIKE ? OR LOWER(service_title) LIKE ? OR LOWER(city) LIKE ?)"
                    like = f"%{q}%"
                    params.extend([like] * 5)
                sql += " ORDER BY id DESC LIMIT ?"
                params.append(limit)
                rows = [serialize_row(r) for r in conn.execute(sql, params).fetchall()]

            return self.send_json(200, {"ok": True, "total": len(rows), "counts": counts, "inquiries": rows})

        return self.send_json(404, {"ok": False, "error": "Endpoint not found."})

    def do_POST(self):
        path = urllib.parse.urlparse(self.path).path
        ip = self.client_address[0]
        data = self.read_json()
        if data is None:
            return self.send_json(400, {"ok": False, "error": "Invalid JSON body."})

        if path == "/api/admin/login":
            if not (ADMIN_PASSWORD or ADMIN_PASSWORD_HASH):
                return self.send_json(503, {"ok": False, "error": "Studio admin password not configured on server."})
            if not rate_ok("admin_login", ip, limit=12, window=300):
                return self.send_json(429, {"ok": False, "error": "Too many attempts. Wait 5 minutes."})
            if not verify_admin_secret(str(data.get("password", ""))):
                return self.send_json(401, {"ok": False, "error": "Invalid studio password."})
            tok = sign_token({"role": "admin"}, ttl_seconds=28800)
            return self.send_json(200, {"ok": True, "token": tok, "expires_in": 28800})

        if path == "/api/inquiries":
            if str(data.get("company_website", "")).strip():
                return self.send_json(400, {"ok": False, "error": "Spam check failed."})
            if not rate_ok("inquiry_create", ip, limit=25, window=600):
                return self.send_json(429, {"ok": False, "error": "Rate limit exceeded."})

            idem = str(data.get("idempotency_key", "")).strip() or secrets.token_hex(12)
            svc_slug = str(data.get("service_slug", "")).strip()
            svc_title = str(data.get("service_title", "")).strip()
            pref_date = str(data.get("preferred_date", "")).strip()
            pref_time = str(data.get("preferred_time", "")).strip()
            full_name = str(data.get("full_name", "")).strip()
            phone = str(data.get("phone", "")).strip()
            wa = str(data.get("whatsapp_number", "")).strip()
            email = str(data.get("email", "")).strip()
            city = str(data.get("city", "")).strip()
            pref_contact = str(data.get("preferred_contact", "WhatsApp")).strip() or "WhatsApp"
            msg = str(data.get("message", "")).strip()[:2000]
            flex = 1 if data.get("flexible_dates") else 0
            prefs = data.get("preferences") if isinstance(data.get("preferences"), dict) else {}

            fields = {}
            today_ist = ist_today_iso()
            if not svc_slug or not svc_title:
                fields["service_slug"] = "Please select a photography service."
            if not DATE_RE.match(pref_date) or pref_date < today_ist:
                fields["preferred_date"] = f"Choose today ({today_ist}) or a future date."
            if not pref_time:
                fields["preferred_time"] = "Choose a preferred lighting/time window."
            if len(full_name) < 2:
                fields["full_name"] = "Full name is required."
            if len(re.sub(r"\D", "", phone)) < 10:
                fields["phone"] = "Enter at least 10 phone digits."
            if not EMAIL_RE.match(email):
                fields["email"] = "Enter a valid email address."
            if len(city) < 2:
                fields["city"] = "Enter city or venue."

            if fields:
                return self.send_json(
                    422,
                    {"ok": False, "error": "Please review highlighted fields.", "fields": fields},
                )

            now_iso = utc_now_iso()
            with sqlite3.connect(DB_PATH) as conn:
                conn.row_factory = sqlite3.Row
                existing = conn.execute(
                    "SELECT * FROM inquiries WHERE idempotency_key = ?", (idem,)
                ).fetchone()
                if existing:
                    rec = serialize_row(existing)
                    return self.send_json(
                        200,
                        {
                            "ok": True,
                            "duplicate": True,
                            "inquiry": rec,
                            "lookup_token": sign_token({"ref": rec["ref_code"]}, ttl_seconds=604800),
                            "whatsapp_url": build_whatsapp_url(rec),
                            "email_sent": False,
                            "email_status": "duplicate",
                            "email_note": "Already recorded with this reference ID.",
                        },
                    )

                year = today_ist[:4]
                ref_code = f"PWB-{year}-{secrets.token_hex(2).upper()}"
                conn.execute(
                    """
                    INSERT INTO inquiries (
                        ref_code, idempotency_key, service_slug, service_title, preferences_json,
                        preferred_date, preferred_time, flexible_dates, full_name, phone,
                        whatsapp_number, email, city, preferred_contact, message,
                        status, internal_notes, created_at, updated_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'New', '', ?, ?)
                    """,
                    (
                        ref_code,
                        idem,
                        svc_slug,
                        svc_title,
                        json.dumps(prefs),
                        pref_date,
                        pref_time,
                        flex,
                        full_name,
                        phone,
                        wa,
                        email,
                        city,
                        pref_contact,
                        msg,
                        now_iso,
                        now_iso,
                    ),
                )
                conn.commit()
                created = serialize_row(
                    conn.execute("SELECT * FROM inquiries WHERE ref_code = ?", (ref_code,)).fetchone()
                )

            email_ok, email_st, email_note = try_send_smtp_emails(created)
            return self.send_json(
                201,
                {
                    "ok": True,
                    "duplicate": False,
                    "inquiry": created,
                    "lookup_token": sign_token({"ref": ref_code}, ttl_seconds=604800),
                    "whatsapp_url": build_whatsapp_url(created),
                    "email_sent": email_ok,
                    "email_status": email_st,
                    "email_note": email_note,
                },
            )

        return self.send_json(404, {"ok": False, "error": "Endpoint not found."})

    def do_PATCH(self):
        path = urllib.parse.urlparse(self.path).path
        m = re.match(r"^/api/admin/inquiries/([^/]+)$", path)
        if not m:
            return self.send_json(404, {"ok": False, "error": "Endpoint not found."})
        if not self.auth_admin():
            return self.send_json(401, {"ok": False, "error": "Unauthorized"})

        target = urllib.parse.unquote(m.group(1)).strip()
        data = self.read_json() or {}
        new_status = data.get("status")
        new_notes = data.get("internal_notes")

        if new_status is not None and new_status not in VALID_STATUSES:
            return self.send_json(422, {"ok": False, "error": "Invalid booking status value."})

        with sqlite3.connect(DB_PATH) as conn:
            conn.row_factory = sqlite3.Row
            row = conn.execute(
                "SELECT * FROM inquiries WHERE ref_code = ? OR CAST(id AS TEXT) = ?", (target, target)
            ).fetchone()
            if not row:
                return self.send_json(404, {"ok": False, "error": "Inquiry not found."})

            final_status = new_status if new_status is not None else row["status"]
            final_notes = str(new_notes) if new_notes is not None else row["internal_notes"]
            now_iso = utc_now_iso()
            conn.execute(
                "UPDATE inquiries SET status = ?, internal_notes = ?, updated_at = ? WHERE id = ?",
                (final_status, final_notes[:2000], now_iso, row["id"]),
            )
            conn.commit()
            updated = serialize_row(
                conn.execute("SELECT * FROM inquiries WHERE id = ?", (row["id"],)).fetchone()
            )
        return self.send_json(200, {"ok": True, "inquiry": updated})


def main():
    init_db()
    server = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    print(f"PHOTO WALE BHAIYA Booking API running on http://127.0.0.1:{PORT}/ (DB: {DB_PATH})")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        server.shutdown()


if __name__ == "__main__":
    main()
