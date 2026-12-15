import { calculateBill } from "./billing.ts";

export interface Product {
  id: number;
  sku: string;
  title: string;
  category: string;
  price: number;
  stock: number;
}

export type Cart = Partial<Record<number, number>>;

const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

export function formatRupiah(amount: number) {
  return rupiah.format(amount);
}

export function filterProducts(
  products: Product[],
  search: string,
  category: string | null,
) {
  const query = search.trim().toLowerCase();
  return products.filter(
    (product) =>
      (category === null || product.category === category) &&
      (product.title.toLowerCase().includes(query) ||
        product.sku.toLowerCase().includes(query)),
  );
}

export function updateCartQuantity(
  cart: Cart,
  product: Product,
  change: number,
): Cart {
  const current = cart[product.id] ?? 0;
  const next = Math.min(product.stock, Math.max(0, current + change));

  if (next === current) return cart;

  const updated = { ...cart };
  if (next === 0) {
    delete updated[product.id];
  } else {
    updated[product.id] = next;
  }
  return updated;
}

export function getCartSummary(products: Product[], cart: Cart) {
  const items = products.flatMap((product) => {
    const quantity = cart[product.id] ?? 0;
    return quantity > 0 ? [{ ...product, quantity }] : [];
  });
  const itemCount = items.reduce((count, item) => count + item.quantity, 0);
  const subtotal = items.reduce(
    (amount, item) => amount + item.price * item.quantity,
    0,
  );
  return { items, itemCount, ...calculateBill(subtotal) };
}

