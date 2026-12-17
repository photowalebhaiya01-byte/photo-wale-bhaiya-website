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
);
CREATE INDEX IF NOT EXISTS idx_inquiries_status ON inquiries(status);
CREATE INDEX IF NOT EXISTS idx_inquiries_created ON inquiries(created_at DESC);
