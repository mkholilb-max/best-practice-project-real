import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";

export function openDatabase(filename) {
  if (filename !== ":memory:") mkdirSync(dirname(filename), { recursive: true });
  const db = new DatabaseSync(filename);
  db.exec(`
    PRAGMA busy_timeout = 5000;
    PRAGMA foreign_keys = ON;
    BEGIN IMMEDIATE;
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY,
      sku TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      price INTEGER NOT NULL CHECK (price >= 0),
      stock INTEGER NOT NULL CHECK (stock >= 0)
    ) STRICT;
    CREATE TABLE IF NOT EXISTS sales (
      id INTEGER PRIMARY KEY,
      request_key TEXT NOT NULL UNIQUE,
      request_payload TEXT NOT NULL,
      created_at TEXT NOT NULL,
      item_count INTEGER NOT NULL,
      subtotal INTEGER NOT NULL,
      tax INTEGER NOT NULL,
      total INTEGER NOT NULL,
      cash_received INTEGER NOT NULL,
      change_due INTEGER NOT NULL
    ) STRICT;
    CREATE TABLE IF NOT EXISTS sale_items (
      sale_id INTEGER NOT NULL REFERENCES sales(id),
      product_id INTEGER NOT NULL,
      sku TEXT NOT NULL,
      title TEXT NOT NULL,
      price INTEGER NOT NULL,
      quantity INTEGER NOT NULL CHECK (quantity > 0),
      PRIMARY KEY (sale_id, product_id)
    ) STRICT;
    CREATE TABLE IF NOT EXISTS migrations (version INTEGER PRIMARY KEY) STRICT;
    INSERT INTO products (id, sku, title, category, price, stock)
    SELECT id, sku, title, category, price, stock
    FROM (
      SELECT 1 AS id, 'MNM-001' AS sku, 'Kopi Susu Gula Aren' AS title, 'Minuman' AS category, 18000 AS price, 24 AS stock
      UNION ALL SELECT 2, 'MNM-002', 'Matcha Latte Ice', 'Minuman', 22000, 15
      UNION ALL SELECT 3, 'PST-001', 'Croissant Butter', 'Pastry', 25000, 8
      UNION ALL SELECT 4, 'MKN-001', 'Nasi Goreng Spesial', 'Makanan', 32000, 12
      UNION ALL SELECT 5, 'SNK-001', 'Kentang Goreng', 'Snack', 15000, 30
      UNION ALL SELECT 6, 'MNM-003', 'Air Mineral 600ml', 'Minuman', 6000, 50
    )
    WHERE NOT EXISTS (SELECT 1 FROM migrations WHERE version = 1);
    INSERT OR IGNORE INTO migrations VALUES (1);
    COMMIT;
  `);
  return db;
}

export function readProducts(db) {
  return db.prepare("SELECT id, sku, title, category, price, stock FROM products ORDER BY id").all();
}

export function readSales(db, id = null) {
  const sales = db.prepare(`
    SELECT id, created_at AS createdAt, item_count AS itemCount, subtotal,
      tax, total, cash_received AS cashReceived, change_due AS changeDue
    FROM sales WHERE (? IS NULL OR id = ?) ORDER BY id DESC
  `).all(id, id);
  const items = db.prepare(`
    SELECT product_id AS productId, sku, title, price, quantity
    FROM sale_items WHERE sale_id = ? ORDER BY product_id
  `);
  return sales.map((sale) => ({ ...sale, items: items.all(sale.id) }));
}
