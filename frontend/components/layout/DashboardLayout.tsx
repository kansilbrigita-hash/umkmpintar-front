
"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Sidebar from "./Sidebar";
import Header from "./Header";
import { apiFetch } from "@/utils/api";

type Role = "admin" | "pendamping" | "pelaku_umkm";

interface DashboardLayoutProps {
  role: Role;
  userName: string;
  children: ReactNode;
}

const roleLabels: Record<Role, string> = {
  admin: "Administrator",
  pendamping: "Pendamping UMKM",
  pelaku_umkm: "Pelaku UMKM",
};

const dashboardRoutes: Record<Role, string> = {
  admin: "/admin/dashboard",
  pendamping: "/pendamping/dashboard",
  pelaku_umkm: "/pelaku-umkm/dashboard",
};

export default function DashboardLayout({
  role,
  userName,
  children,
}: DashboardLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [checking, setChecking] = useState(true);

  const router = useRouter();

  // Memeriksa autentikasi dan role pengguna
  useEffect(() => {
    const token = localStorage.getItem("token");
    const userData = localStorage.getItem("user");

    if (!token || !userData) {
      router.replace("/login");
      return;
    }

    try {
      const user = JSON.parse(userData);

      if (!user.role || !(user.role in dashboardRoutes)) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        router.replace("/login");
        return;
      }

      if (user.role !== role) {
        router.replace(dashboardRoutes[user.role as Role]);
        return;
      }

      setChecking(false);
    } catch {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      router.replace("/login");
    }
  }, [role, router]);

  // Proses logout
  async function handleLogout() {
    const token = localStorage.getItem("token");

    try {
      if (token) {
        await apiFetch("/auth/logout", {
          method: "POST",
          token,
        });
      }
    } catch (error) {
      console.error("Logout API gagal:", error);
    } finally {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      router.replace("/login");
    }
  }

  // Menunggu pemeriksaan akses selesai
  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <p className="text-sm text-teal-700">
          Memeriksa akses pengguna...
        </p>
      </div>
    );
  }

  return (
      <div className="dashboard-canvas min-h-screen">
      <Sidebar
        role={role}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="min-h-screen lg:pl-72">
        <Header
          userName={userName}
          roleLabel={roleLabels[role]}
          onMenuClick={() => setSidebarOpen(true)}
          onLogout={handleLogout}
        />

        <main className="p-4 sm:p-6 lg:p-8 xl:px-10">
          {children}
        </main>
      </div>
    </div>
  );
}
