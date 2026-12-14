import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { MainLayout } from "@/components/layout/MainLayout";
import { PosPage } from "@/features/pos/pages/PosPage";
import { TransactionsPage } from "@/features/transactions/pages/TransactionsPage";

const router = createBrowserRouter([
  {
    path: "/",
    element: <MainLayout />,
    children: [
      { index: true, element: <PosPage /> },
      { path: "transactions", element: <TransactionsPage /> },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
