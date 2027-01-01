-- otherwise store database. Safe to run more than once.
CREATE TABLE IF NOT EXISTS kv (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  no TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new',
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  gov TEXT NOT NULL,
  city TEXT NOT NULL,
  addr TEXT NOT NULL,
  notes TEXT,
  pay TEXT NOT NULL,
  items TEXT NOT NULL,
  item_count INTEGER NOT NULL,
  subtotal REAL,
  delivery_fee REAL,
  total REAL,
  admin_note TEXT,
  history TEXT NOT NULL DEFAULT '[]'
);
CREATE INDEX IF NOT EXISTS orders_created ON orders(created_at);
CREATE INDEX IF NOT EXISTS orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS orders_phone ON orders(phone);

CREATE TABLE IF NOT EXISTS login_attempts (
  ip TEXT NOT NULL,
  at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS login_attempts_ip ON login_attempts(ip, at);

-- edit history: one row per saved change, with the whole catalog after it
CREATE TABLE IF NOT EXISTS edits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  parent INTEGER,
  at TEXT NOT NULL,
  by TEXT,
  kind TEXT NOT NULL,
  summary TEXT NOT NULL,
  catalog TEXT NOT NULL,
  stock TEXT NOT NULL DEFAULT '{}'
);
CREATE INDEX IF NOT EXISTS edits_parent ON edits(parent);
