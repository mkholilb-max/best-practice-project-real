import { NavLink, Outlet } from "react-router-dom";
import { Store, History } from "lucide-react";
import { Button } from "@/components/ui/button";

export function MainLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <header className="h-14 bg-white border-b border-slate-200 px-6 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-2 font-bold text-lg text-slate-800">
          <Store className="w-5 h-5 text-blue-600" />
          <span>KasirPOS</span>
        </div>

        <nav className="flex items-center gap-2">
          <NavLink to="/" end>
            {({ isActive }) => (
              <Button
                variant={isActive ? "default" : "ghost"}
                size="sm"
                className="gap-2"
              >
                <Store className="w-4 h-4" />
                <span>Kasir</span>
              </Button>
            )}
          </NavLink>

          <NavLink to="/transactions">
            {({ isActive }) => (
              <Button
                variant={isActive ? "default" : "ghost"}
                size="sm"
                className="gap-2"
              >
                <History className="w-4 h-4" />
                <span>Riwayat</span>
              </Button>
            )}
          </NavLink>
        </nav>
      </header>

      <main className="flex-1 flex flex-col">
        <Outlet />
      </main>
    </div>
  );
}
