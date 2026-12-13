"use client";

import { useEffect, useState } from "react";
import {
  Store,
  Search,
  Eye,
  RefreshCw,
  Building2,
} from "lucide-react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { apiFetch } from "@/utils/api";

interface Umkm {
  id: number;
  business_code: string;
  business_name: string;
  owner?: {
    id: number;
    name: string;
  };
  category?: {
    id: number;
    name: string;
  };
  status: string;
}

interface UmkmResponse {
  data: Umkm[];
}

export default function MentorUmkmPage() {
  const [umkms, setUmkms] = useState<Umkm[]>([]);
  const [userName, setUserName] = useState("Pendamping UMKM");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  async function fetchUmkms() {
    setLoading(true);
    setError("");

    try {
      const token = localStorage.getItem("token");
      const user = localStorage.getItem("user");

      if (!token) {
        throw new Error("Silakan login terlebih dahulu.");
      }

      if (user) {
        const parsedUser = JSON.parse(user);
        setUserName(parsedUser.name || "Pendamping UMKM");
      }

      const response = await apiFetch<UmkmResponse>(
        "/mentor/umkms",
        { token }
      );

      setUmkms(response.data || []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal mengambil data UMKM binaan."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchUmkms();
  }, []);

  const filteredUmkms = umkms.filter((umkm) => {
    const keyword = search.toLowerCase();

    return (
      umkm.business_name?.toLowerCase().includes(keyword) ||
      umkm.business_code?.toLowerCase().includes(keyword) ||
      umkm.owner?.name?.toLowerCase().includes(keyword) ||
      umkm.category?.name?.toLowerCase().includes(keyword)
    );
  });

  return (
    <DashboardLayout role="pendamping" userName={userName}>
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">
              UMKM Binaan
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Kelola dan pantau UMKM yang menjadi binaan Anda.
            </p>
          </div>

          <button
            onClick={fetchUmkms}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Perbarui Data
          </button>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">
                  Total UMKM Binaan
                </p>
                <h2 className="mt-2 text-3xl font-bold text-gray-800">
                  {umkms.length}
                </h2>
              </div>
              <div className="rounded-xl bg-teal-50 p-3 text-teal-700">
                <Store size={25} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">
                  Kategori Usaha
                </p>
                <h2 className="mt-2 text-3xl font-bold text-gray-800">
                  {new Set(
                    umkms.map((item) => item.category?.name).filter(Boolean)
                  ).size}
                </h2>
              </div>
              <div className="rounded-xl bg-blue-50 p-3 text-blue-700">
                <Building2 size={25} />
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white shadow-sm">
          <div className="border-b border-gray-100 p-5">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-semibold text-gray-800">
                  Daftar UMKM
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Daftar usaha yang telah ditugaskan kepada Anda.
                </p>
              </div>

              <div className="relative w-full sm:max-w-xs">
                <Search
                  size={18}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari nama usaha..."
                  className="w-full rounded-xl border border-gray-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                />
              </div>
            </div>
          </div>

          {loading ? (
            <div className="p-12 text-center">
              <RefreshCw
                size={28}
                className="mx-auto animate-spin text-teal-600"
              />
              <p className="mt-3 text-sm text-gray-500">
                Memuat data UMKM...
              </p>
            </div>
          ) : error ? (
            <div className="p-8 text-center">
              <p className="font-medium text-red-600">{error}</p>
              <button
                onClick={fetchUmkms}
                className="mt-4 rounded-lg bg-teal-600 px-4 py-2 text-sm text-white hover:bg-teal-700"
              >
                Coba Lagi
              </button>
            </div>
          ) : filteredUmkms.length === 0 ? (
            <div className="p-12 text-center">
              <Store
                size={40}
                className="mx-auto text-gray-300"
              />
              <p className="mt-3 font-medium text-gray-700">
                {search
                  ? "UMKM tidak ditemukan."
                  : "Belum ada UMKM binaan."}
              </p>
              <p className="mt-1 text-sm text-gray-500">
                {search
                  ? "Coba gunakan kata kunci lain."
                  : "UMKM yang telah ditugaskan kepada Anda akan muncul di sini."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-gray-600">
                  <tr>
                    <th className="px-6 py-4 font-semibold">No.</th>
                    <th className="px-6 py-4 font-semibold">Nama Usaha</th>
                    <th className="px-6 py-4 font-semibold">Kode UMKM</th>
                    <th className="px-6 py-4 font-semibold">Pemilik</th>
                    <th className="px-6 py-4 font-semibold">Kategori</th>
                    <th className="px-6 py-4 font-semibold">Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {filteredUmkms.map((umkm, index) => (
                    <tr
                      key={umkm.id}
                      className="transition hover:bg-gray-50"
                    >
                      <td className="px-6 py-4 text-gray-500">
                        {index + 1}
                      </td>
                      <td className="px-6 py-4 font-medium text-gray-800">
                        {umkm.business_name}
                      </td>
                      <td className="px-6 py-4 text-gray-500">
                        {umkm.business_code}
                      </td>
                      <td className="px-6 py-4 text-gray-700">
                        {umkm.owner?.name || "-"}
                      </td>
                      <td className="px-6 py-4 text-gray-700">
                        {umkm.category?.name || "-"}
                      </td>
                      <td className="px-6 py-4">
                        <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-700">
                          Terverifikasi
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {!loading && !error && filteredUmkms.length > 0 && (
            <div className="border-t border-gray-100 px-6 py-4 text-sm text-gray-500">
              Menampilkan {filteredUmkms.length} dari {umkms.length} UMKM
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}