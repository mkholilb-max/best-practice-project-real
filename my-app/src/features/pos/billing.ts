export const TAX_PERCENT = 11;

export function calculateBill(subtotal: number) {
  const tax = Math.round((subtotal * TAX_PERCENT) / 100);
  return { subtotal, tax, total: subtotal + tax };
}
