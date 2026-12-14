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
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

// Data dummy sementara untuk menguji tampilan layout 2 kolom
const MOCK_PRODUCTS = [
  {
    id: 1,
    title: "Kopi Susu Gula Aren",
    category: "Minuman",
    price: "Rp 18.000",
    stock: 24,
    inCart: 2,
  },
  {
    id: 2,
    title: "Matcha Latte Ice",
    category: "Minuman",
    price: "Rp 22.000",
    stock: 15,
    inCart: 0,
  },
  {
    id: 3,
    title: "Croissant Butter",
    category: "Pastry",
    price: "Rp 25.000",
    stock: 8,
    inCart: 1,
  },
  {
    id: 4,
    title: "Nasi Goreng Spesial",
    category: "Makanan",
    price: "Rp 32.000",
    stock: 12,
    inCart: 0,
  },
  {
    id: 5,
    title: "Kentang Goreng",
    category: "Snack",
    price: "Rp 15.000",
    stock: 30,
    inCart: 0,
  },
  {
    id: 6,
    title: "Air Mineral 600ml",
    category: "Minuman",
    price: "Rp 6.000",
    stock: 50,
    inCart: 0,
  },
];

export function PosPage() {
  return (
    <div className="flex-1 flex flex-col lg:flex-row h-[calc(100vh-3.5rem)] overflow-hidden">
      {/* KOLOM KIRI: Area Katalog & Pencarian */}
      <section className="flex-1 flex flex-col min-w-0 bg-slate-50/70">
        {/* Header Pencarian & Filter Kategori */}
        <div className="p-4 bg-white border-b border-slate-200 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <Input
              placeholder="Cari nama produk atau kode SKU..."
              className="pl-10 h-11 rounded-xl bg-slate-50 border-slate-200"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <Button variant="default" size="sm">
              Semua
            </Button>
            <Button variant="outline" size="sm">
              Minuman
            </Button>
            <Button variant="outline" size="sm">
              Makanan
            </Button>
            <Button variant="outline" size="sm">
              Pastry
            </Button>
            <Button variant="outline" size="sm">
              Snack
            </Button>
          </div>
        </div>

        {/* Grid Produk */}
        <ScrollArea className="flex-1 p-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3.5">
            {MOCK_PRODUCTS.map((item) => (
              <Card key={item.id} interactive isSelected={item.inCart > 0}>
                <CardHeader className="relative">
                  <div className="aspect-4/3 rounded-xl bg-slate-100 flex items-center justify-center text-xs text-slate-400 font-medium">
                    Foto Produk
                  </div>
                  {item.inCart > 0 && (
                    <Badge className="absolute top-5 right-5 bg-blue-600 text-white">
                      {item.inCart}x
                    </Badge>
                  )}
                </CardHeader>

                <CardContent className="flex-1 pt-2.5">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                    {item.category}
                  </span>
                  <CardTitle className="mt-0.5 line-clamp-2">
                    {item.title}
                  </CardTitle>
                </CardContent>

                <CardFooter className="justify-between pt-2 border-t border-slate-100">
                  <div>
                    <p className="font-bold text-sm text-blue-600">
                      {item.price}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Stok: {item.stock}
                    </p>
                  </div>
                  <Button
                    size="icon"
                    variant="secondary"
                    className="rounded-lg size-8"
                  >
                    <Plus className="w-4 h-4" />
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        </ScrollArea>
      </section>

      {/* KOLOM KANAN: Sidebar Keranjang & Pembayaran */}
      <aside className="w-full lg:w-[380px] xl:w-[420px] bg-white border-t lg:border-t-0 lg:border-l border-slate-200 flex flex-col h-[45vh] lg:h-full">
        {/* Header Keranjang */}
        <div className="p-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-slate-800">
            <ShoppingBag className="w-5 h-5 text-blue-600" />
            <span>Pesanan Aktif</span>
            <Badge variant="secondary" className="ml-1">
              3 Item
            </Badge>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="text-red-500 hover:text-red-600 hover:bg-red-50 h-8 px-2"
          >
            <Trash2 className="w-4 h-4 mr-1" />
            Reset
          </Button>
        </div>

        {/* Daftar Item di Keranjang */}
        <ScrollArea className="flex-1 p-4">
          <div className="space-y-3">
            {MOCK_PRODUCTS.filter((p) => p.inCart > 0).map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-800 truncate">
                    {item.title}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">{item.price}</p>
                </div>

                <div className="flex items-center gap-1.5">
                  <Button
                    variant="outline"
                    size="icon"
                    className="size-8 rounded-lg bg-white"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </Button>
                  <span className="w-7 text-center text-sm font-bold">
                    {item.inCart}
                  </span>
                  <Button
                    variant="outline"
                    size="icon"
                    className="size-8 rounded-lg bg-white"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>

        {/* Ringkasan Tagihan & Tombol Bayar */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 space-y-3">
          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between text-slate-500">
              <span>Subtotal</span>
              <span>Rp 61.000</span>
            </div>
            <div className="flex justify-between text-slate-500">
              <span>PPN (11%)</span>
              <span>Rp 6.710</span>
            </div>
            <Separator className="my-2" />
            <div className="flex justify-between items-center font-bold text-base text-slate-900">
              <span>Total Tagihan</span>
              <span className="text-lg text-blue-600">Rp 67.710</span>
            </div>
          </div>

          <Button
            variant="posPrimary"
            size="posAction"
            className="w-full gap-2"
          >
            <Receipt className="w-5 h-5" />
            <span>Lanjut Pembayaran</span>
          </Button>
        </div>
      </aside>
    </div>
  );
}
