
"use client";

import { useCallback, useEffect, useState } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { apiFetch } from "@/utils/api";
import {
  Plus,
  Search,
  RefreshCw,
  Pencil,
  Power,
  X,
  Tag,
  CheckCircle,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

interface Category {
  id: number;
  name: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

interface PaginatedData {
  data: Category[];
  current_page: number;
  last_page: number;
  total: number;
}

interface CategoryResponse {
  message?: string;
  data: PaginatedData | Category;
}

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [userName, setUserName] = useState("Admin");
  const [token, setToken] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] =
    useState<Category | null>(null);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const savedToken = localStorage.getItem("token");
    const savedUser = localStorage.getItem("user");

    if (savedToken) setToken(savedToken);

    if (savedUser) {
      try {
        const user = JSON.parse(savedUser);
        setUserName(user.name || "Admin");
      } catch {
        setUserName("Admin");
      }
    }
  }, []);

  const fetchCategories = useCallback(async () => {
    if (!token) return;

    setLoading(true);
    setError("");

    try {
      const response = await apiFetch<CategoryResponse>(
        `/admin/categories?page=${page}&search=${encodeURIComponent(search)}`,
        { token }
      );

      const result = response.data as PaginatedData;

      setCategories(result.data);
      setLastPage(result.last_page);
      setTotal(result.total);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal mengambil data kategori."
      );
    } finally {
      setLoading(false);
    }
  }, [token, page, search]);

  useEffect(() => {
    if (token) fetchCategories();
  }, [token, fetchCategories]);

  const openCreateModal = () => {
    setEditingCategory(null);
    setName("");
    setDescription("");
    setError("");
    setModalOpen(true);
  };

  const openEditModal = (category: Category) => {
    setEditingCategory(category);
    setName(category.name);
    setDescription(category.description || "");
    setError("");
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!name.trim()) {
      setError("Nama kategori wajib diisi.");
      return;
    }

    setSubmitting(true);
    setError("");
    setMessage("");

    try {
      const endpoint = editingCategory
        ? `/admin/categories/${editingCategory.id}`
        : "/admin/categories";

      await apiFetch(endpoint, {
        method: editingCategory ? "PUT" : "POST",
        token,
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim() || null,
        }),
      });

      setModalOpen(false);
      setMessage(
        editingCategory
          ? "Kategori berhasil diperbarui."
          : "Kategori berhasil ditambahkan."
      );

      setPage(1);

      if (page === 1) {
        await fetchCategories();
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat menyimpan kategori."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (category: Category) => {
    const action = category.is_active ? "menonaktifkan" : "mengaktifkan";

    if (!window.confirm(`Yakin ingin ${action} kategori "${category.name}"?`)) {
      return;
    }

    setError("");
    setMessage("");

    try {
      await apiFetch(
        `/admin/categories/${category.id}/toggle-status`,
        {
          method: "PATCH",
          token,
        }
      );

      setMessage(
        `Kategori "${category.name}" berhasil ${
          category.is_active ? "dinonaktifkan" : "diaktifkan"
        }.`
      );

      await fetchCategories();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal mengubah status kategori."
      );
    }
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <DashboardLayout role="admin" userName={userName}>
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">
              Kategori Usaha
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Kelola kategori usaha yang tersedia di UMKM Pintar.
            </p>
          </div>

          <button
            onClick={openCreateModal}
            className="flex items-center justify-center gap-2 rounded-xl bg-teal-800 px-4 py-3 text-sm font-semibold text-white shadow-sm shadow-teal-950/10 transition hover:bg-teal-700"
          >
            <Plus size={18} />
            Tambah Kategori
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-teal-50 p-3 text-teal-700">
                <Tag size={22} />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Kategori</p>
                <p className="text-2xl font-bold text-gray-800">{total}</p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-emerald-50 p-3 text-emerald-700">
                <CheckCircle size={22} />
              </div>
              <div>
                <p className="text-sm text-gray-500">
                  Kategori Aktif di Halaman Ini
                </p>
                <p className="text-2xl font-bold text-gray-800">
                  {categories.filter((item) => item.is_active).length}
                </p>
              </div>
            </div>
          </div>
        </div>

        {message && (
          <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            <CheckCircle size={18} />
            {message}
            <button
              onClick={() => setMessage("")}
              className="ml-auto"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {error && !modalOpen && (
          <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={18} />
            {error}
            <button
              onClick={() => setError("")}
              className="ml-auto"
            >
              <X size={16} />
            </button>
          </div>
        )}

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="mb-5 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Cari nama kategori..."
                className="w-full rounded-xl border border-gray-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
              />
            </div>

            <button
              onClick={fetchCategories}
              disabled={loading}
              className="flex items-center justify-center gap-2 rounded-xl border border-gray-200 px-4 py-3 text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-gray-500">
                  <th className="px-4 py-3 font-semibold">No.</th>
                  <th className="px-4 py-3 font-semibold">Nama Kategori</th>
                  <th className="px-4 py-3 font-semibold">Deskripsi</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Dibuat</th>
                  <th className="px-4 py-3 text-center font-semibold">
                    Aksi
                  </th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-gray-500">
                      Memuat data kategori...
                    </td>
                  </tr>
                ) : categories.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-gray-500">
                      Tidak ada kategori ditemukan.
                    </td>
                  </tr>
                ) : (
                  categories.map((category, index) => (
                    <tr
                      key={category.id}
                      className="border-b border-gray-50 hover:bg-gray-50"
                    >
                      <td className="px-4 py-4 text-gray-500">
                        {(page - 1) * 10 + index + 1}
                      </td>

                      <td className="px-4 py-4 font-semibold text-gray-800">
                        {category.name}
                      </td>

                      <td className="max-w-xs px-4 py-4 text-gray-500">
                        {category.description || "-"}
                      </td>

                      <td className="px-4 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            category.is_active
                              ? "bg-green-100 text-green-700"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {category.is_active ? "Aktif" : "Nonaktif"}
                        </span>
                      </td>

                      <td className="px-4 py-4 text-gray-500">
                        {formatDate(category.created_at)}
                      </td>

                      <td className="px-4 py-4">
                        <div className="flex justify-center gap-2">
                          <button
                            onClick={() => openEditModal(category)}
                            title="Edit kategori"
                            className="rounded-lg bg-teal-50 p-2 text-teal-700 transition hover:bg-teal-100"
                          >
                            <Pencil size={16} />
                          </button>

                          <button
                            onClick={() => handleToggleStatus(category)}
                            title={
                              category.is_active
                                ? "Nonaktifkan"
                                : "Aktifkan"
                            }
                            className={`rounded-lg p-2 ${
                              category.is_active
                                ? "bg-red-50 text-red-600 hover:bg-red-100"
                                : "bg-green-50 text-green-600 hover:bg-green-100"
                            }`}
                          >
                            <Power size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="mt-5 flex flex-col items-center justify-between gap-3 border-t border-gray-100 pt-4 sm:flex-row">
            <p className="text-sm text-gray-500">
              Total {total} kategori · Halaman {page} dari {lastPage}
            </p>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={page <= 1 || loading}
                className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 disabled:opacity-40"
              >
                <ChevronLeft size={18} />
              </button>

              <span className="text-sm font-medium text-gray-700">
                {page} / {lastPage}
              </span>

              <button
                onClick={() =>
                  setPage((current) => Math.min(lastPage, current + 1))
                }
                disabled={page >= lastPage || loading}
                className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 disabled:opacity-40"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        </div>

        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
              <div className="mb-5 flex items-center justify-between">
                <h2 className="text-lg font-bold text-gray-800">
                  {editingCategory ? "Edit Kategori" : "Tambah Kategori"}
                </h2>

                <button
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                >
                  <X size={20} />
                </button>
              </div>

              {error && (
                <div className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Nama Kategori *
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Contoh: Fashion"
                    maxLength={255}
                    required
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Deskripsi
                  </label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Jelaskan kategori usaha..."
                    rows={4}
                    className="w-full resize-none rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-50"
                  >
                    Batal
                  </button>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="rounded-xl bg-teal-800 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-teal-950/10 transition hover:bg-teal-700 disabled:opacity-50"
                  >
                    {submitting
                      ? "Menyimpan..."
                      : editingCategory
                        ? "Simpan Perubahan"
                        : "Tambah Kategori"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
