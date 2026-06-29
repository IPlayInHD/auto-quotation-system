const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const dbPath = path.join(__dirname, 'data', 'quotations.db');
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const db = new Database(dbPath);
db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS company (
    id INTEGER PRIMARY KEY DEFAULT 1,
    name TEXT NOT NULL DEFAULT 'My Contracting Company',
    address TEXT DEFAULT '',
    phone TEXT DEFAULT '',
    email TEXT DEFAULT '',
    website TEXT DEFAULT '',
    abn TEXT DEFAULT '',
    logo_url TEXT DEFAULT '',
    quote_prefix TEXT DEFAULT 'QUO',
    next_number INTEGER DEFAULT 1001,
    tax_rate REAL DEFAULT 10,
    payment_terms TEXT DEFAULT 'Payment due within 30 days of invoice date.',
    notes TEXT DEFAULT ''
  );

  INSERT OR IGNORE INTO company (id) VALUES (1);

  CREATE TABLE IF NOT EXISTS clients (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    company TEXT DEFAULT '',
    email TEXT DEFAULT '',
    phone TEXT DEFAULT '',
    address TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    color TEXT DEFAULT '#3B82F6'
  );

  CREATE TABLE IF NOT EXISTS items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    description TEXT DEFAULT '',
    unit TEXT DEFAULT 'each',
    unit_price REAL NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS quotes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    quote_number TEXT NOT NULL UNIQUE,
    client_id INTEGER REFERENCES clients(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    status TEXT DEFAULT 'draft',
    issue_date TEXT DEFAULT (date('now')),
    expiry_date TEXT DEFAULT (date('now', '+30 days')),
    subtotal REAL DEFAULT 0,
    discount_type TEXT DEFAULT 'percent',
    discount_value REAL DEFAULT 0,
    tax_rate REAL DEFAULT 10,
    tax_amount REAL DEFAULT 0,
    total REAL DEFAULT 0,
    notes TEXT DEFAULT '',
    terms TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS quote_lines (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    quote_id INTEGER NOT NULL REFERENCES quotes(id) ON DELETE CASCADE,
    sort_order INTEGER DEFAULT 0,
    item_type TEXT DEFAULT 'item',
    description TEXT NOT NULL,
    quantity REAL DEFAULT 1,
    unit TEXT DEFAULT 'each',
    unit_price REAL DEFAULT 0,
    line_total REAL DEFAULT 0
  );
`);

// Seed default categories if empty
const catCount = db.prepare('SELECT COUNT(*) as n FROM categories').get().n;
if (catCount === 0) {
  const cats = [
    { name: 'Labour', color: '#3B82F6' },
    { name: 'Materials', color: '#10B981' },
    { name: 'Equipment', color: '#F59E0B' },
    { name: 'Subcontractors', color: '#8B5CF6' },
    { name: 'Other', color: '#6B7280' },
  ];
  const ins = db.prepare('INSERT INTO categories (name, color) VALUES (?, ?)');
  for (const c of cats) ins.run(c.name, c.color);
}

module.exports = db;
