import { useRef } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { CheckoutRequest, Sale } from "@/lib/posApi";
import { formatRupiah } from "./cart";
import { useCheckout } from "./useCheckout";

type Order = Omit<CheckoutRequest, "requestKey">;

interface CheckoutDialogProps {
  total: number;
  items: Order["items"];
  onClose: () => void;
  onPaid: (sale: Sale) => void;
  requestKeyFor: (order: Order) => string;
}

export function CheckoutDialog({ total, items, onClose, onPaid, requestKeyFor }: CheckoutDialogProps) {
  const checkout = useCheckout();
  const submitting = useRef(false);
  const schema = z.object({
    cash: z.string().trim()
      .regex(/^\d+$/, "Masukkan nominal rupiah dalam angka bulat.")
      .refine((value) => Number.isSafeInteger(Number(value)), "Nominal tunai terlalu besar.")
      .refine((value) => Number(value) >= total, "Uang diterima kurang dari total tagihan."),
  });
  const { register, handleSubmit, control, formState: { errors, isSubmitting } } = useForm({
    defaultValues: { cash: "" },
    resolver: zodResolver(schema),
  });
  const cash = useWatch({ control, name: "cash" }).trim();
  const received = Number(cash);
  const canShowChange = /^\d+$/.test(cash) && Number.isSafeInteger(received) && received >= total;

  async function pay({ cash }: z.infer<typeof schema>) {
    if (submitting.current) return;
    submitting.current = true;
    const order = { cashReceived: Number(cash), items };
    try {
      const sale = await checkout.mutateAsync({ ...order, requestKey: requestKeyFor(order) });
      onPaid(sale);
    } catch {
      // The mutation error is rendered below so the cashier can retry.
    } finally {
      submitting.current = false;
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !submitting.current) onClose(); }}>
      <DialogContent showCloseButton={false} className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Pembayaran tunai</DialogTitle>
          <DialogDescription>Total tagihan {formatRupiah(total)}</DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={(event) => void handleSubmit(pay)(event)} noValidate>
          <div className="space-y-1.5">
            <label htmlFor="cash-received" className="block font-medium">Uang diterima (Rp)</label>
            <Input
              id="cash-received"
              inputMode="numeric"
              autoComplete="off"
              autoFocus
              readOnly={isSubmitting || checkout.isPending}
              aria-invalid={Boolean(errors.cash)}
              aria-describedby={errors.cash ? "cash-error" : undefined}
              className="h-11"
              {...register("cash")}
            />
            {errors.cash && <p id="cash-error" role="alert" className="text-red-700">{errors.cash.message}</p>}
          </div>
          <div className="flex justify-between gap-3 border-t border-slate-200 pt-3" aria-live="polite">
            <span>Kembalian</span>
            <strong className="tabular-nums">{canShowChange ? formatRupiah(received - total) : "Belum tersedia"}</strong>
          </div>
          {checkout.isError && <p role="alert" className="text-red-700">{checkout.error.message}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" className="min-h-11" onClick={onClose} disabled={isSubmitting || checkout.isPending}>Batal</Button>
            <Button type="submit" className="min-h-11" disabled={isSubmitting || checkout.isPending}>
              {checkout.isPending ? "Menyimpan…" : "Konfirmasi pembayaran"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
