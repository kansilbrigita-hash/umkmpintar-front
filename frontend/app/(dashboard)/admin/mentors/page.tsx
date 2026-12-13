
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
  GraduationCap,
} from "lucide-react";

type Mentor = {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: "pendamping";
  is_active: boolean;
  created_at: string;
  total_umkm_binaan: number;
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

type MentorsResponse = {
  message: string;
  data: Pagination<Mentor>;
};

export default function AdminMentorsPage() {
  const [mentors, setMentors] = useState<Mentor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] =
    useState<Pagination<Mentor> | null>(null);
  const [userName, setUserName] = useState("Administrator");

  // Mengambil nama admin yang sedang login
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

  // Mengambil data pendamping dari API
  const fetchMentors = useCallback(async () => {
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

      const response = await apiFetch<MentorsResponse>(
        `/admin/mentors?${params.toString()}`,
        { token }
      );

      setMentors(response.data.data);
      setPagination(response.data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal mengambil data pendamping."
      );
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  // Memuat ulang ketika pencarian atau halaman berubah
  useEffect(() => {
    const timeout = setTimeout(() => {
      fetchMentors();
    }, 300);

    return () => clearTimeout(timeout);
  }, [fetchMentors]);

  const handleSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  return (
    <DashboardLayout role="admin" userName={userName}>
      <div className="space-y-6">

        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">
              Data Pendamping
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Kelola dan pantau pendamping UMKM Pintar.
            </p>
          </div>

          <button
            onClick={fetchMentors}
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

        {/* Ringkasan */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                <Users size={24} />
              </div>

              <div>
                <p className="text-sm text-gray-500">
                  Total Pendamping
                </p>
                <p className="text-2xl font-bold text-gray-800">
                  {pagination?.total ?? 0}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                <GraduationCap size={24} />
              </div>

              <div>
                <p className="text-sm text-gray-500">
                  Total UMKM Binaan
                </p>
                <p className="text-2xl font-bold text-gray-800">
                  {mentors.reduce(
                    (total, mentor) =>
                      total + mentor.total_umkm_binaan,
                    0
                  )}
                </p>
                <p className="text-xs text-gray-400">
                  Pada halaman ini
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Pencarian */}
        <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
          <div className="relative">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              type="text"
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder="Cari nama atau email pendamping..."
              className="w-full rounded-lg border border-gray-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
            />
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Tabel */}
        <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-4 font-semibold">
                    Pendamping
                  </th>
                  <th className="px-5 py-4 font-semibold">
                    Nomor HP
                  </th>
                  <th className="px-5 py-4 font-semibold">
                    UMKM Binaan
                  </th>
                  <th className="px-5 py-4 font-semibold">
                    Status
                  </th>
                  <th className="px-5 py-4 font-semibold">
                    Tanggal Bergabung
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
                      Memuat data pendamping...
                    </td>
                  </tr>
                ) : mentors.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-5 py-12 text-center text-gray-500"
                    >
                      <UserRound
                        size={32}
                        className="mx-auto mb-2 text-gray-300"
                      />
                      Tidak ada pendamping ditemukan.
                    </td>
                  </tr>
                ) : (
                  mentors.map((mentor) => (
                    <tr
                      key={mentor.id}
                      className="transition-colors hover:bg-gray-50"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-50 font-semibold text-teal-700">
                            {mentor.name.charAt(0).toUpperCase()}
                          </div>

                          <div>
                            <p className="font-semibold text-gray-800">
                              {mentor.name}
                            </p>
                            <p className="text-xs text-gray-500">
                              {mentor.email}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4 text-gray-600">
                        {mentor.phone || "-"}
                      </td>

                      <td className="px-5 py-4">
                        <span className="inline-flex rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                          {mentor.total_umkm_binaan} UMKM
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                            mentor.is_active
                              ? "bg-green-50 text-green-700"
                              : "bg-red-50 text-red-700"
                          }`}
                        >
                          {mentor.is_active ? "Aktif" : "Nonaktif"}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-gray-600">
                        {new Date(
                          mentor.created_at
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
              {pagination?.total ?? 0} pendamping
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
