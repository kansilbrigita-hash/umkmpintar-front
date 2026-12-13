
"use client";

import { useCallback, useEffect, useState } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { apiFetch } from "@/utils/api";
import {
  Search,
  Users,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  UserRound,
} from "lucide-react";

type User = {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: "admin" | "pendamping" | "pelaku_umkm";
  is_active: boolean;
  created_at: string;
};

type Pagination<T> = {
  current_page: number;
  data: T[];
  last_page: number;
  total: number;
  per_page: number;
  from: number | null;
  to: number | null;
};

type UsersResponse = {
  message: string;
  data: Pagination<User>;
};

const roleLabels: Record<User["role"], string> = {
  admin: "Admin",
  pendamping: "Pendamping",
  pelaku_umkm: "Pelaku UMKM",
};

export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] =
    useState<Pagination<User> | null>(null);
  const [userName, setUserName] = useState("Administrator");

  // Mengambil nama pengguna yang sedang login
  useEffect(() => {
    const userData = localStorage.getItem("user");

    if (userData) {
      try {
        const user = JSON.parse(userData);
        setUserName(user.name || "Administrator");
      } catch {
        console.error("Gagal membaca data pengguna.");
      }
    }
  }, []);

  // Mengambil data pengguna dari API
  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error(
          "Sesi login tidak ditemukan. Silakan login kembali."
        );
      }

      const params = new URLSearchParams({
        page: String(page),
      });

      if (search.trim()) {
        params.set("search", search.trim());
      }

      if (role) {
        params.set("role", role);
      }

      const response = await apiFetch<UsersResponse>(
        `/admin/users?${params.toString()}`,
        { token }
      );

      setUsers(response.data.data);
      setPagination(response.data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal mengambil data pengguna."
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, role]);

  // Memuat ulang data ketika pencarian, filter, atau halaman berubah
  useEffect(() => {
    const timeout = setTimeout(() => {
      fetchUsers();
    }, 300);

    return () => clearTimeout(timeout);
  }, [fetchUsers]);

  const handleSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleRole = (value: string) => {
    setRole(value);
    setPage(1);
  };

  return (
    <DashboardLayout role="admin" userName={userName}>
      <div className="space-y-6">

        {/* Header Halaman */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">
              Data Pengguna
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Kelola dan pantau seluruh pengguna UMKM Pintar.
            </p>
          </div>

          <button
            onClick={fetchUsers}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>

        {/* Total Pengguna */}
        <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <Users size={24} />
            </div>

            <div>
              <p className="text-sm text-gray-500">
                Total Pengguna
              </p>
              <p className="text-2xl font-bold text-gray-800">
                {pagination?.total ?? 0}
              </p>
            </div>
          </div>
        </div>

        {/* Pencarian dan Filter */}
        <div className="flex flex-col gap-3 rounded-xl border border-gray-100 bg-white p-4 shadow-sm sm:flex-row">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              type="text"
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder="Cari nama atau email pengguna..."
              className="w-full rounded-lg border border-gray-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
            />
          </div>

          <select
            value={role}
            onChange={(e) => handleRole(e.target.value)}
            className="rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-700 outline-none focus:border-teal-600"
          >
            <option value="">Semua Role</option>
            <option value="admin">Admin</option>
            <option value="pendamping">Pendamping</option>
            <option value="pelaku_umkm">Pelaku UMKM</option>
          </select>
        </div>

        {/* Pesan Error */}
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Tabel Pengguna */}
        <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-4 font-semibold">
                    Pengguna
                  </th>
                  <th className="px-5 py-4 font-semibold">
                    Nomor HP
                  </th>
                  <th className="px-5 py-4 font-semibold">
                    Role
                  </th>
                  <th className="px-5 py-4 font-semibold">
                    Status
                  </th>
                  <th className="px-5 py-4 font-semibold">
                    Tanggal Daftar
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {loading ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-5 py-12 text-center text-gray-500"
                    >
                      Memuat data pengguna...
                    </td>
                  </tr>
                ) : users.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-5 py-12 text-center text-gray-500"
                    >
                      <UserRound
                        size={32}
                        className="mx-auto mb-2 text-gray-300"
                      />
                      Tidak ada pengguna ditemukan.
                    </td>
                  </tr>
                ) : (
                  users.map((user) => (
                    <tr
                      key={user.id}
                      className="transition-colors hover:bg-gray-50"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-50 font-semibold text-teal-700">
                            {user.name.charAt(0).toUpperCase()}
                          </div>

                          <div>
                            <p className="font-semibold text-gray-800">
                              {user.name}
                            </p>
                            <p className="text-xs text-gray-500">
                              {user.email}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4 text-gray-600">
                        {user.phone || "-"}
                      </td>

                      <td className="px-5 py-4">
                        <span className="inline-flex rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                          {roleLabels[user.role] ?? user.role}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                            user.is_active
                              ? "bg-green-50 text-green-700"
                              : "bg-red-50 text-red-700"
                          }`}
                        >
                          {user.is_active ? "Aktif" : "Nonaktif"}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-gray-600">
                        {new Date(
                          user.created_at
                        ).toLocaleDateString("id-ID", {
                          day: "2-digit",
                          month: "long",
                          year: "numeric",
                        })}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex flex-col gap-3 border-t border-gray-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-gray-500">
              Menampilkan {pagination?.from ?? 0}–
              {pagination?.to ?? 0} dari{" "}
              {pagination?.total ?? 0} pengguna
            </p>

            <div className="flex items-center gap-2">
              <button
                onClick={() =>
                  setPage((prev) => Math.max(1, prev - 1))
                }
                disabled={!pagination || page <= 1 || loading}
                className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={16} />
                Sebelumnya
              </button>

              <span className="px-2 text-sm text-gray-600">
                {pagination?.current_page ?? 1} /{" "}
                {pagination?.last_page ?? 1}
              </span>

              <button
                onClick={() =>
                  setPage((prev) =>
                    Math.min(
                      pagination?.last_page ?? prev,
                      prev + 1
                    )
                  )
                }
                disabled={
                  !pagination ||
                  page >= pagination.last_page ||
                  loading
                }
                className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Berikutnya
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
