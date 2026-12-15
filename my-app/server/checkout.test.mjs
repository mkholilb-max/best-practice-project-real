import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

async function startApi(filename) {
  const child = spawn(process.execPath, [fileURLToPath(new URL("./index.mjs", import.meta.url))], {
    env: { ...process.env, KASIR_DB_PATH: filename, KASIR_API_PORT: "0" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let startupOutput = "";
  let errors = "";
  child.stderr.setEncoding("utf8").on("data", (chunk) => { errors += chunk; });
  const address = await new Promise((resolve, reject) => {
    child.on("error", reject);
    child.on("exit", (code) => reject(new Error(`API exited (${code}): ${errors}`)));
    child.stdout.setEncoding("utf8").on("data", (chunk) => {
      startupOutput += chunk;
      const match = startupOutput.match(/http:\/\/127\.0\.0\.1:\d+/);
      if (match) resolve(match[0]);
    });
  });
  return {
    async request(path, body) {
      const response = await fetch(`${address}/api/${path}`, body && {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(5000),
      });
      return { status: response.status, data: await response.json() };
    },
    async stop() {
      if (child.exitCode !== null || child.signalCode !== null) return;
      const exited = once(child, "exit");
      child.kill();
      await exited;
    },
  };
}

test("HTTP checkout is atomic, stock-limited, idempotent, and durable", { timeout: 20_000 }, async (t) => {
  const directory = mkdtempSync(join(tmpdir(), "kasirpos-"));
  const filename = join(directory, "test.sqlite");
  let api;
  t.after(async () => {
    await api?.stop();
    rmSync(directory, { recursive: true, force: true });
  });
  api = await startApi(filename);
  const initial = (await api.request("products")).data;
  assert.equal(initial.length, 6);
  const order = {
    requestKey: randomUUID(),
    cashReceived: 50_000,
    items: [{ productId: 1, quantity: 1 }, { productId: 3, quantity: 1 }],
  };
  const lowCash = await api.request("transactions", { ...order, cashReceived: 43_000 });
  assert.equal(lowCash.status, 422);
  const overstock = await api.request("transactions", {
    ...order,
    items: [{ productId: 1, quantity: 25 }],
  });
  assert.equal(overstock.status, 409);
  assert.deepEqual((await api.request("transactions")).data, []);
  assert.deepEqual((await api.request("products")).data, initial);

  const db = new DatabaseSync(filename);
  try {
    db.exec(`
      CREATE TRIGGER reject_croissant BEFORE INSERT ON sale_items
      WHEN NEW.product_id = 3 BEGIN SELECT RAISE(ABORT, 'simulated write failure'); END;
    `);
    assert.equal((await api.request("transactions", order)).status, 500);
    assert.deepEqual((await api.request("transactions")).data, []);
    assert.deepEqual((await api.request("products")).data, initial);
    db.exec("DROP TRIGGER reject_croissant");

    const [first, duplicate] = await Promise.all([
      api.request("transactions", order),
      api.request("transactions", order),
    ]);
    assert.equal(first.status, 201);
    assert.deepEqual(duplicate, first);
    assert.equal(first.data.subtotal, 43_000);
    assert.equal(first.data.total, 47_730);
    assert.equal(first.data.changeDue, 2_270);
    assert.equal(first.data.itemCount, 2);
    assert.equal((await api.request("transactions", { ...order, cashReceived: 60_000 })).status, 409);
    db.exec("UPDATE products SET title = 'Kopi Baru', price = 20000 WHERE id = 1");

    await api.stop();
    api = await startApi(filename);
    const history = (await api.request("transactions")).data;
    assert.deepEqual(history, [first.data]);
    assert.equal(history[0].items[0].title, "Kopi Susu Gula Aren");
    assert.equal(history[0].items[0].price, 18_000);
    const products = (await api.request("products")).data;
    assert.equal(products.find(({ id }) => id === 1).stock, 23);
    assert.equal(products.find(({ id }) => id === 3).stock, 7);
  } finally {
    db.close();
  }
});
