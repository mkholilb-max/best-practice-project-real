import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { MainLayout } from "@/components/layout/MainLayout";
import { PosPage } from "@/features/pos/pages/PosPage";

const router = createBrowserRouter([
  {
    path: "/",
    element: <MainLayout />,
    children: [
      { index: true, element: <PosPage /> },
      {
        path: "transactions",
        lazy: async () => {
          const { TransactionsPage } = await import("@/features/transactions/pages/TransactionsPage");
          return { Component: TransactionsPage };
        },
        HydrateFallback: () => <p role="status" className="p-4">Memuat riwayat…</p>,
      },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
