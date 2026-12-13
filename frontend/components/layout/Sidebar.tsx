
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Store,
  Users,
  UserRound,
  Package,
  ShoppingCart,
  Wallet,
  ClipboardList,
  CalendarDays,
  Tags,
  FileBarChart,
  ClipboardCheck,
  Lightbulb,
  X,
} from "lucide-react";

type Role = "admin" | "pendamping" | "pelaku_umkm";

interface SidebarProps {
  role: Role;
  isOpen: boolean;
  onClose: () => void;
}

const menus = {
  admin: [
    { label: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
    { label: "Data UMKM", href: "/admin/umkms", icon: Store },
    { label: "Data Pengguna", href: "/admin/users", icon: Users },
    { label: "Data Pendamping", href: "/admin/mentors", icon: UserRound },
    { label: "Kategori Usaha", href: "/admin/categories", icon: Tags },
    { label: "Laporan", href: "/admin/reports", icon: FileBarChart },
    { label: "Bukti Pendampingan", href: "/admin/mentoring-reports", icon: ClipboardCheck },
  ],
  pendamping: [
    { label: "Dashboard", href: "/pendamping/dashboard", icon: LayoutDashboard },
    { label: "UMKM Binaan", href: "/pendamping/umkms", icon: Store },
    { label: "Pendampingan", href: "/pendamping/mentorings", icon: CalendarDays },
  ],
  pelaku_umkm: [
    { label: "Dashboard", href: "/pelaku-umkm/dashboard", icon: LayoutDashboard },
    { label: "Data Usaha", href: "/pelaku-umkm/business", icon: Store },
    { label: "Produk", href: "/pelaku-umkm/products", icon: Package },
    { label: "Transaksi", href: "/pelaku-umkm/transactions", icon: ShoppingCart },
    { label: "Pengeluaran", href: "/pelaku-umkm/expenses", icon: Wallet },
    { label: "Laporan Keuangan", href: "/pelaku-umkm/reports", icon: ClipboardList },
    { label: "Asisten Usaha", href: "/pelaku-umkm/assistant", icon: Lightbulb },
  ],
};

export default function Sidebar({
  role,
  isOpen,
  onClose,
}: SidebarProps) {
  const pathname = usePathname();
  const userMenus = menus[role];

  const roleLabels = {
    admin: "Administrator",
    pendamping: "Pendamping UMKM",
    pelaku_umkm: "Pelaku UMKM",
  };

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-gradient-to-b from-[#123f3b] via-[#104b46] to-[#0c3936] text-white shadow-2xl shadow-emerald-950/10 transition-transform duration-300 lg:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-accent/20 text-lg font-bold text-orange-100 ring-1 ring-accent/30">U</div>
            <div>
            <h1 className="text-[17px] font-semibold tracking-tight">UMKM Pintar</h1>
            <p className="mt-1 text-[11px] font-medium tracking-wide text-teal-100/70">
              {roleLabels[role]}
            </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg p-2 hover:bg-teal-800 lg:hidden"
            aria-label="Tutup menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 space-y-1.5 overflow-y-auto px-4 py-7">
          {userMenus.map((menu) => {
            const Icon = menu.icon;
            const active = pathname === menu.href;

            return (
              <Link
                key={menu.href}
                href={menu.href}
                onClick={onClose}
                className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
                  active
                    ? "bg-white/14 text-white shadow-lg shadow-black/10 ring-1 ring-white/10"
                    : "text-teal-100/75 hover:bg-white/8 hover:text-white"
                }`}
              >
                <Icon size={17} strokeWidth={1.8} />
                <span>{menu.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/10 px-6 py-4">
          <p className="text-[11px] text-teal-100/55">
            UMKM Pintar © 2026
          </p>
        </div>
      </aside>
    </>
  );
}
