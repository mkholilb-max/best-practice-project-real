import { create } from "zustand";
import { updateCartQuantity, type Cart, type Product } from "./cart";

interface CartState {
  cart: Cart;
  changeQuantity: (product: Product, change: 1 | -1) => void;
  reset: () => void;
}

export const useCartStore = create<CartState>((set) => ({
  cart: {},
  changeQuantity: (product, change) =>
    set((state) => ({ cart: updateCartQuantity(state.cart, product, change) })),
  reset: () => set({ cart: {} }),
}));
