import { useQuery } from "@tanstack/react-query";
import {
  columnFilteringFeature,
  createColumnHelper,
  createFilteredRowModel,
  createSortedRowModel,
  globalFilteringFeature,
  rowSortingFeature,
  sortFn_basic,
  tableFeatures,
  useTable,
} from "@tanstack/react-table";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { formatRupiah } from "@/features/pos/cart";
import { transactionsQuery, type Sale } from "@/lib/posApi";

const emptySales: Sale[] = [];
const dateTime = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" });
const features = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  rowSortingFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  sortFns: { basic: sortFn_basic },
});
const column = createColumnHelper<typeof features, Sale>();
const columns = column.columns([
  column.accessor("id", { header: "Struk", cell: ({ getValue }) => `#${getValue()}`, sortFn: "basic" }),
  column.accessor("createdAt", {
    header: "Waktu",
    cell: ({ getValue }) => <time dateTime={getValue()}>{dateTime.format(new Date(getValue()))}</time>,
    sortFn: "basic",
  }),
  column.accessor("itemCount", { header: "Item", sortFn: "basic" }),
  column.accessor("total", { header: "Total", cell: ({ getValue }) => formatRupiah(getValue()), sortFn: "basic" }),
  column.display({ id: "details", header: "Detail", cell: ({ row }) => <SaleDetails sale={row.original} /> }),
]);

function SaleDetails({ sale }: { sale: Sale }) {
  return (
    <Dialog>
      <DialogTrigger
        render={<Button variant="outline" className="min-h-11 min-w-11 px-2 sm:px-4" aria-label={`Lihat struk #${sale.id}`} />}
      >
        Lihat
      </DialogTrigger>
      <DialogContent showCloseButton={false} className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Struk #{sale.id}</DialogTitle>
          <DialogDescription>{dateTime.format(new Date(sale.createdAt))} · {sale.itemCount} item</DialogDescription>
        </DialogHeader>
        <ul className="divide-y divide-slate-200 border-y border-slate-200">
          {sale.items.map((item) => (
            <li key={item.productId} className="flex justify-between gap-3 py-2.5">
              <div className="min-w-0">
                <p className="font-medium wrap-break-word">{item.title}</p>
                <p className="text-slate-600">{item.quantity} × {formatRupiah(item.price)} · {item.sku}</p>
              </div>
              <span className="shrink-0 tabular-nums">{formatRupiah(item.price * item.quantity)}</span>
            </li>
          ))}
        </ul>
        <dl className="space-y-1.5 tabular-nums">
          {[
            ["Subtotal", sale.subtotal],
            ["PPN", sale.tax],
            ["Total", sale.total],
            ["Tunai", sale.cashReceived],
            ["Kembalian", sale.changeDue],
          ].map(([label, amount]) => (
            <div key={label} className="flex justify-between gap-2">
              <dt>{label}</dt>
              <dd className={label === "Total" ? "font-bold text-blue-700" : undefined}>{formatRupiah(Number(amount))}</dd>
            </div>
          ))}
        </dl>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" className="min-h-11" />}>Tutup</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function TransactionsPage() {
  const query = useQuery(transactionsQuery);
  const data = query.data ?? emptySales;
  const table = useTable({
    features,
    columns,
    data,
    getRowId: (sale) => String(sale.id),
    initialState: { sorting: [{ id: "createdAt", desc: true }], globalFilter: "" },
    enableMultiSort: false,
    enableSortingRemoval: false,
    getColumnCanGlobalFilter: (column) => column.id === "id",
    globalFilterFn: (row, _columnId, value) => {
      const term = String(value).trim().toLowerCase();
      const sale = row.original;
      return `#${sale.id} ${sale.items.map(({ title, sku }) => `${title} ${sku}`).join(" ")}`
        .toLowerCase().includes(term);
    },
  });
  const rows = table.getRowModel().rows;

  return (
    <section className="mx-auto w-full max-w-5xl space-y-4 p-3 sm:p-6">
      <h1 className="text-xl font-bold">Riwayat Transaksi</h1>
      {query.isPending && <p role="status" className="text-slate-600">Memuat riwayat…</p>}
      {query.isError && (
        <div className="flex flex-wrap items-center gap-3">
          <p role="alert" className="text-red-700">{query.error.message}</p>
          <Button variant="outline" className="min-h-11" onClick={() => void query.refetch()}>Muat ulang riwayat</Button>
        </div>
      )}
      {query.isSuccess && data.length === 0 && <p role="status" className="text-slate-600">Belum ada transaksi tunai.</p>}
      {data.length > 0 && (
        <>
          <div className="max-w-sm space-y-1.5">
            <label htmlFor="sales-search" className="block text-sm font-semibold">Cari nomor struk, nama produk, atau SKU</label>
            <Input
              id="sales-search"
              type="search"
              className="h-11"
              value={table.state.globalFilter ?? ""}
              onChange={(event) => table.setGlobalFilter(event.target.value)}
            />
          </div>
          <div className="rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left text-xs sm:text-sm">
              <caption className="sr-only">Daftar transaksi tunai</caption>
              <thead className="bg-slate-100">
                {table.getHeaderGroups().map((group) => (
                  <tr key={group.id}>
                    {group.headers.map((header) => {
                      const sorted = header.column.getIsSorted();
                      const label = header.column.columnDef.header;
                      return (
                        <th
                          key={header.id}
                          scope="col"
                          className="px-1 sm:px-4"
                          aria-sort={sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : undefined}
                        >
                          {header.column.getCanSort() ? (
                            <button
                              type="button"
                              onClick={header.column.getToggleSortingHandler()}
                              className="min-h-11 min-w-11 font-semibold hover:underline active:bg-slate-200"
                            >
                              {String(label)} {sorted && <span aria-hidden="true">{sorted === "asc" ? "↑" : "↓"}</span>}
                            </button>
                          ) : <table.FlexRender header={header} />}
                        </th>
                      );
                    })}
                  </tr>
                ))}
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className="border-t border-slate-200">
                    {row.getAllCells().map((cell) => (
                      <td key={cell.id} className="px-1 py-2 tabular-nums sm:px-4">
                        <table.FlexRender cell={cell} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            {rows.length === 0 && <p role="status" className="border-t border-slate-200 p-4 text-sm text-slate-600">Transaksi tidak ditemukan.</p>}
          </div>
        </>
      )}
    </section>
  );
}
