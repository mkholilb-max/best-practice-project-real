import { queryOptions } from "@tanstack/react-query";
import type { Product } from "@/features/pos/cart";

export interface SaleItem {
  productId: number;
  sku: string;
  title: string;
  price: number;
  quantity: number;
}

export interface Sale {
  id: number;
  createdAt: string;
  itemCount: number;
  subtotal: number;
  tax: number;
  total: number;
  cashReceived: number;
  changeDue: number;
  items: SaleItem[];
}

export interface CheckoutRequest {
  requestKey: string;
  cashReceived: number;
  items: { productId: number; quantity: number }[];
}

async function api<T>(path: string, options?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/${path}`, options);
  } catch (error) {
    if (options?.signal?.aborted) throw error;
    throw new Error("API kasir tidak dapat dihubungi. Coba lagi.", { cause: error });
  }
  const body = await response.json().catch(() => null);
  if (!response.ok || body === null) {
    throw new Error(body?.message ?? "API kasir gagal memproses permintaan. Coba lagi.");
  }
  return body;
}

export const productsQuery = queryOptions({
  queryKey: ["products"],
  queryFn: ({ signal }) => api<Product[]>("products", { signal }),
});

export const transactionsQuery = queryOptions({
  queryKey: ["transactions"],
  queryFn: ({ signal }) => api<Sale[]>("transactions", { signal }),
});

export function checkout(order: CheckoutRequest) {
  return api<Sale>("transactions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(order),
  });
}
