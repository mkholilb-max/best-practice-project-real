import { z } from "zod";
import { calculateBill, TAX_PERCENT } from "../src/features/pos/billing.ts";
import { readSales } from "./database.mjs";

const checkoutSchema = z.object({
  requestKey: z.uuid(),
  cashReceived: z.number().int().nonnegative(),
  items: z.array(z.object({
    productId: z.number().int().positive(),
    quantity: z.number().int().positive(),
  })).min(1),
});

export class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export async function readCheckout(request) {
  const chunks = [];
  let bytes = 0;
  for await (const chunk of request) {
    bytes += chunk.length;
    if (bytes > 65_536) throw new RequestError(413, "Pesanan terlalu besar.");
    chunks.push(chunk);
  }

  let body;
  try {
    body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new RequestError(400, "Format permintaan pembayaran tidak valid.");
  }
  return body;
}

export function completeCheckout(db, body) {
  const result = checkoutSchema.safeParse(body);
  if (!result.success) throw new RequestError(400, "Isi pesanan atau nominal tunai tidak valid.");
  const { requestKey, cashReceived } = result.data;
  const items = result.data.items.sort((a, b) => a.productId - b.productId);
  if (new Set(items.map((item) => item.productId)).size !== items.length) {
    throw new RequestError(400, "Produk dalam pesanan tercantum lebih dari sekali.");
  }
  const payload = JSON.stringify({ cashReceived, items });

  db.exec("BEGIN IMMEDIATE");
  try {
    const sale = recordSale(db, requestKey, payload, cashReceived, items);
    db.exec("COMMIT");
    return sale;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

function recordSale(db, requestKey, payload, cashReceived, items) {
  const existing = db.prepare("SELECT id, request_payload FROM sales WHERE request_key = ?").get(requestKey);
  if (existing) {
    if (existing.request_payload !== payload) {
      throw new RequestError(409, "Kode pembayaran sudah digunakan untuk pesanan lain.");
    }
    return readSales(db, existing.id)[0];
  }

  const findProduct = db.prepare("SELECT id, sku, title, price, stock FROM products WHERE id = ?");
  const products = items.map(({ productId, quantity }) => {
    const product = findProduct.get(productId);
    if (!product) throw new RequestError(409, "Ada produk yang sudah tidak tersedia.");
    if (quantity > product.stock) {
      throw new RequestError(409, `Stok ${product.title} tinggal ${product.stock}.`);
    }
    return { ...product, quantity };
  });
  const subtotal = products.reduce((sum, product) => sum + product.price * product.quantity, 0);
  if (!Number.isSafeInteger(subtotal * TAX_PERCENT)) {
    throw new RequestError(400, "Total pesanan di luar batas yang dapat diproses.");
  }
  const { tax, total } = calculateBill(subtotal);
  if (cashReceived < total) throw new RequestError(422, "Uang diterima kurang dari total tagihan.");

  const itemCount = products.reduce((sum, product) => sum + product.quantity, 0);
  const sale = db.prepare(`
    INSERT INTO sales (request_key, request_payload, created_at, item_count, subtotal, tax, total, cash_received, change_due)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(requestKey, payload, new Date().toISOString(), itemCount, subtotal, tax, total, cashReceived, cashReceived - total);
  const reduceStock = db.prepare("UPDATE products SET stock = stock - ? WHERE id = ?");
  const insertItem = db.prepare(`
    INSERT INTO sale_items (sale_id, product_id, sku, title, price, quantity) VALUES (?, ?, ?, ?, ?, ?)
  `);
  for (const { id, sku, title, price, quantity } of products) {
    reduceStock.run(quantity, id);
    insertItem.run(sale.lastInsertRowid, id, sku, title, price, quantity);
  }
  return readSales(db, sale.lastInsertRowid)[0];
}
