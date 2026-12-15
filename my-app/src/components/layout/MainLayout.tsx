import { NavLink, Outlet } from "react-router-dom";
import { Store, History } from "lucide-react";

const navLink = ({ isActive }: { isActive: boolean }) =>
  `inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold active:scale-[0.98] sm:px-3 ${
    isActive ? "bg-primary text-primary-foreground hover:bg-blue-800" : "hover:bg-slate-100"
  }`;

export function MainLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <header className="h-14 shrink-0 bg-white border-b border-slate-200 px-3 sm:px-6 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-2 font-bold text-lg text-slate-800">
          <Store aria-hidden="true" className="w-5 h-5 text-blue-700" />
          <span>KasirPOS</span>
        </div>

        <nav aria-label="Menu utama" className="flex items-center gap-1 sm:gap-2">
          <NavLink to="/" end className={navLink}>
            <Store aria-hidden="true" className="w-4 h-4" />
            <span>Kasir</span>
          </NavLink>

          <NavLink to="/transactions" className={navLink}>
            <History aria-hidden="true" className="w-4 h-4" />
            <span>Riwayat</span>
          </NavLink>
        </nav>
      </header>

      <main className="flex-1 flex flex-col">
        <Outlet />
      </main>
    </div>
  );
}
