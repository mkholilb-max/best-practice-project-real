import { useMutation, useQueryClient } from "@tanstack/react-query";
import { checkout, productsQuery, transactionsQuery } from "@/lib/posApi";

export function useCheckout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: checkout,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: productsQuery.queryKey }),
        queryClient.invalidateQueries({ queryKey: transactionsQuery.queryKey }),
      ]);
    },
  });
}
