import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Search,
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  Receipt,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  filterProducts,
  formatRupiah,
  getCartSummary,
} from "../cart";
import { useCartStore } from "../cartStore";
import { TAX_PERCENT } from "../billing";
import { productsQuery, type CheckoutRequest, type Sale } from "@/lib/posApi";

const CheckoutDialog = lazy(async () => {
  const { CheckoutDialog } = await import("../CheckoutDialog");
  return { default: CheckoutDialog };
});
const checkoutAttempts = new Map<string, string>();

export function PosPage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);
  const [receipt, setReceipt] = useState<Sale | null>(null);
  const payButton = useRef<HTMLButtonElement>(null);
  const receiptStatus = useRef<HTMLParagraphElement>(null);
  const returningFocus = useRef(false);
  const { cart, changeQuantity, reset } = useCartStore();
  const catalogQuery = useQuery(productsQuery);
  const catalog = catalogQuery.data ?? [];
  const categories = [...new Set(catalog.map((product) => product.category))];
  const products = filterProducts(catalog, search, category);
  const { items, itemCount, subtotal, tax, total } = getCartSummary(
    catalog,
    cart,
  );
  const orderItems = Object.entries(cart).flatMap(([id, quantity]) =>
    quantity ? [{ productId: Number(id), quantity }] : [],
  );

  useEffect(() => {
    if (paying || !returningFocus.current) return;
    returningFocus.current = false;
    if (receipt) receiptStatus.current?.focus();
    else payButton.current?.focus();
  }, [paying, receipt]);

  function requestKeyFor(order: Omit<CheckoutRequest, "requestKey">) {
    const payload = JSON.stringify(order);
    const existing = checkoutAttempts.get(payload);
    if (existing) return existing;
    const key = crypto.randomUUID();
    checkoutAttempts.set(payload, key);
    return key;
  }

  function closeCheckout() {
    returningFocus.current = true;
    setPaying(false);
  }

  function finishCheckout(sale: Sale) {
    reset();
    checkoutAttempts.clear();
    setReceipt(sale);
    closeCheckout();
  }

  return (
    <div className="flex flex-1 flex-col lg:h-[calc(100dvh-3.5rem)] lg:flex-row lg:overflow-hidden">
      {/* KOLOM KIRI: Area Katalog & Pencarian */}
      <section aria-labelledby="catalog-heading" className="flex min-w-0 flex-1 flex-col bg-slate-50/70">
        {/* Header Pencarian & Filter Kategori */}
        <div className="p-4 bg-white border-b border-slate-200 space-y-3">
          <h1 id="catalog-heading" className="text-xl font-bold">Katalog</h1>
          <label htmlFor="catalog-search" className="block text-sm font-semibold">Cari nama produk atau SKU</label>
          <div className="relative">
            <Search aria-hidden="true" className="w-4 h-4 text-slate-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <Input
              id="catalog-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="pl-10 h-11 rounded-xl bg-slate-50 border-slate-200"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant={category === null ? "default" : "outline"}
              size="sm"
              className="min-h-11"
              aria-pressed={category === null}
              onClick={() => setCategory(null)}
            >
              Semua
            </Button>
            {categories.map((name) => (
              <Button
                key={name}
                variant={category === name ? "default" : "outline"}
                size="sm"
                className="min-h-11"
                aria-pressed={category === name}
                onClick={() => setCategory(name)}
              >
                {name}
              </Button>
            ))}
          </div>
        </div>

        {/* Grid Produk */}
        <div className="flex-1 p-4 lg:min-h-0 lg:overflow-y-auto">
          {catalogQuery.isPending && (
            <p role="status" className="p-4 text-sm text-slate-600">Memuat katalog…</p>
          )}
          {catalogQuery.isError && (
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <p role="alert" className="text-sm text-red-700">{catalogQuery.error.message}</p>
              <Button variant="outline" className="min-h-11" onClick={() => void catalogQuery.refetch()}>Muat ulang katalog</Button>
            </div>
          )}
          {catalogQuery.isSuccess && products.length === 0 && (
            <p role="status" className="p-4 text-sm text-slate-600">
              {catalog.length === 0 ? "Katalog masih kosong." : "Produk tidak ditemukan."}
            </p>
          )}
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3.5">
            {products.map((item) => {
              const quantity = cart[item.id] ?? 0;
              return (
                <Card key={item.id} className="min-w-0" isSelected={quantity > 0}>
                  <CardHeader className="flex-row items-start justify-between gap-1">
                    <span className="text-xs font-medium text-slate-600">{item.category}</span>
                    {quantity > 0 && (
                      <Badge className="bg-blue-700 text-white">
                        {quantity}x
                      </Badge>
                    )}
                  </CardHeader>

                  <CardContent className="flex-1 pt-2.5">
                    <CardTitle className="wrap-break-word">
                      {item.title}
                    </CardTitle>
                  </CardContent>

                  <CardFooter className="flex-wrap justify-between gap-1 pt-2 border-t border-slate-100">
                    <div className="min-w-0">
                      <p className="font-bold text-sm tabular-nums text-blue-700">
                        {formatRupiah(item.price)}
                      </p>
                      <p className="text-xs text-slate-600">
                        {item.sku} · Stok: {item.stock}
                      </p>
                    </div>
                    <Button
                      size="icon"
                      variant="secondary"
                      className="size-11 rounded-lg"
                      aria-label={`Tambah ${item.title}`}
                      disabled={quantity >= item.stock}
                      onClick={() => changeQuantity(item, 1)}
                    >
                      <Plus aria-hidden="true" className="w-4 h-4" />
                    </Button>
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* KOLOM KANAN: Sidebar Keranjang & Pembayaran */}
      <aside aria-labelledby="cart-heading" className="flex w-full flex-col border-t border-slate-200 bg-white lg:h-full lg:w-95 lg:border-t-0 lg:border-l xl:w-105">
        {/* Header Keranjang */}
        <div className="p-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-slate-800">
            <ShoppingBag aria-hidden="true" className="w-5 h-5 text-blue-700" />
            <h2 id="cart-heading">Pesanan Aktif</h2>
            <Badge variant="secondary" className="ml-1">
              {itemCount} Item
            </Badge>
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={orderItems.length === 0}
            onClick={() => { reset(); checkoutAttempts.clear(); }}
            className="min-h-11 px-2 text-red-700 hover:bg-red-50 hover:text-red-800"
          >
            <Trash2 aria-hidden="true" className="w-4 h-4 mr-1" />
            Reset
          </Button>
        </div>

        {/* Daftar Item di Keranjang */}
        <div className="flex-1 p-4 lg:min-h-0 lg:overflow-y-auto">
          <div className="space-y-3">
            {items.length === 0 && (
              <p className="text-sm text-slate-600">Keranjang masih kosong.</p>
            )}
            {items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-800 wrap-break-word">
                    {item.title}
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">{formatRupiah(item.price)}</p>
                </div>

                <div className="flex items-center gap-1.5">
                  <Button
                    variant="outline"
                    size="icon"
                    className="size-11 rounded-lg bg-white"
                    aria-label={`Kurangi ${item.title}`}
                    onClick={() => changeQuantity(item, -1)}
                  >
                    <Minus aria-hidden="true" className="w-3.5 h-3.5" />
                  </Button>
                  <span className="w-7 text-center text-sm font-bold">
                    {item.quantity}
                  </span>
                  <Button
                    variant="outline"
                    size="icon"
                    className="size-11 rounded-lg bg-white"
                    aria-label={`Tambah ${item.title} di keranjang`}
                    disabled={item.quantity >= item.stock}
                    onClick={() => changeQuantity(item, 1)}
                  >
                    <Plus aria-hidden="true" className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Ringkasan Tagihan & Tombol Bayar */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 space-y-3">
          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span>{formatRupiah(subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>PPN ({TAX_PERCENT}%)</span>
              <span>{formatRupiah(tax)}</span>
            </div>
            <Separator className="my-2" />
            <div className="flex justify-between items-center font-bold text-base text-slate-900">
              <span>Total Tagihan</span>
              <span className="text-lg tabular-nums text-blue-700">{formatRupiah(total)}</span>
            </div>
          </div>

          {catalogQuery.data && orderItems.length !== items.length && (
            <p role="alert" className="text-sm text-red-700">Ada produk yang sudah tidak tersedia. Reset pesanan untuk mulai kembali.</p>
          )}
          {receipt && (
            <p ref={receiptStatus} role="status" tabIndex={-1} className="border-t border-slate-200 pt-3 text-sm text-slate-800">
              Transaksi #{receipt.id} tersimpan. Kembalian <strong>{formatRupiah(receipt.changeDue)}</strong>.
            </p>
          )}
          <Button
            ref={payButton}
            variant="posPrimary"
            size="posAction"
            className="w-full gap-2"
            disabled={itemCount === 0 || orderItems.length !== items.length || catalogQuery.isError}
            onClick={() => { setReceipt(null); setPaying(true); }}
          >
            <Receipt aria-hidden="true" className="w-5 h-5" />
            <span>Lanjut Pembayaran</span>
          </Button>
          {paying && (
            <Suspense fallback={<p role="status">Memuat pembayaran…</p>}>
              <CheckoutDialog
                total={total}
                items={orderItems}
                requestKeyFor={requestKeyFor}
                onClose={closeCheckout}
                onPaid={finishCheckout}
              />
            </Suspense>
          )}
        </div>
      </aside>
    </div>
  );
}
