import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { openDatabase, readProducts, readSales } from "./database.mjs";
import { completeCheckout, readCheckout, RequestError } from "./checkout.mjs";

const databasePath = process.env.KASIR_DB_PATH ??
  fileURLToPath(new URL("./data/kasir.sqlite", import.meta.url));
const db = openDatabase(databasePath);
const port = Number(process.env.KASIR_API_PORT ?? 3001);

function respond(response, status, body) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  response.end(JSON.stringify(body));
}

const server = createServer(async (request, response) => {
  try {
    if (request.method === "GET" && request.url === "/api/products") {
      return respond(response, 200, readProducts(db));
    }
    if (request.method === "GET" && request.url === "/api/transactions") {
      return respond(response, 200, readSales(db));
    }
    if (request.method === "POST" && request.url === "/api/transactions") {
      const body = await readCheckout(request);
      return respond(response, 201, completeCheckout(db, body));
    }
    return respond(response, 404, { message: "Alamat API tidak ditemukan." });
  } catch (error) {
    if (error instanceof RequestError) {
      return respond(response, error.status, { message: error.message });
    }
    console.error(error);
    return respond(response, 500, { message: "API kasir gagal memproses permintaan." });
  }
});

server.listen(port, "127.0.0.1", () => {
  console.log(`KasirPOS API http://127.0.0.1:${server.address().port}`);
});
