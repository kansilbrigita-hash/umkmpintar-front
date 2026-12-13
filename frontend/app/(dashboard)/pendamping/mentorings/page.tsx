
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  Clock,
  CheckCircle2,
  XCircle,
  Search,
  RefreshCw,
  Video,
  Users,
  Plus,
  Eye,
  Trash2,
} from "lucide-react";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { apiFetch } from "@/utils/api";

interface Umkm {
  id: number;
  business_name: string;
  business_code: string;
}

interface UmkmListResponse {
  data: Umkm[];
}

type MentoringStatus = "scheduled" | "completed" | "cancelled";

interface Mentoring {
  id: number;
  umkm_id: number;
  mentor_id: number;
  mentoring_date: string;
  method: "offline" | "online";
  topic: string;
  notes?: string | null;
  recommendations?: string | null;
  status: MentoringStatus;
  umkm?: Umkm;
}

interface MentoringResponse {
  data: Mentoring[];
}

export default function MentoringsPage() {
  const [mentorings, setMentorings] = useState<Mentoring[]>([]);
  const [userName, setUserName] = useState("Pendamping UMKM");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [deletingId, setDeletingId] = useState<number | null>(null);

  async function fetchMentorings() {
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

      const umkmResponse = await apiFetch<UmkmListResponse>(
        "/mentor/umkms",
        { token }
      );

      const umkmList = umkmResponse.data || [];

      const mentoringResponses = await Promise.all(
        umkmList.map(async (umkm) => {
          const response = await apiFetch<MentoringResponse>(
            `/umkms/${umkm.id}/mentorings`,
            { token }
          );

          return (response.data || []).map((item) => ({
            ...item,
            umkm_id: item.umkm_id || umkm.id,
            umkm: item.umkm || umkm,
          }));
        })
      );

      const allMentorings = mentoringResponses.flat();

      allMentorings.sort(
        (a, b) =>
          new Date(b.mentoring_date).getTime() -
          new Date(a.mentoring_date).getTime()
      );

      setMentorings(allMentorings);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal mengambil data pendampingan."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchMentorings();
  }, []);

  const handleDelete = async (item: Mentoring) => {
    const confirmed = window.confirm(
      `Apakah Anda yakin ingin menghapus pendampingan "${item.topic}" untuk UMKM "${item.umkm?.business_name || "-"}"?\n\nData yang dihapus tidak dapat dikembalikan.`
    );

    if (!confirmed) return;

    try {
      setDeletingId(item.id);

      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("Silakan login terlebih dahulu.");
      }

      await apiFetch(
        `/umkms/${item.umkm_id}/mentorings/${item.id}`,
        {
          method: "DELETE",
          token,
        }
      );

      setMentorings((previous) =>
        previous.filter((mentoring) => mentoring.id !== item.id)
      );

      alert("Pendampingan berhasil dihapus.");
    } catch (err) {
      alert(
        err instanceof Error
          ? err.message
          : "Gagal menghapus pendampingan."
      );
    } finally {
      setDeletingId(null);
    }
  };

  const filteredMentorings = mentorings.filter((item) => {
    const keyword = search.toLowerCase();

    const matchesSearch =
      item.topic?.toLowerCase().includes(keyword) ||
      item.umkm?.business_name?.toLowerCase().includes(keyword) ||
      item.umkm?.business_code?.toLowerCase().includes(keyword);

    const matchesStatus =
      statusFilter === "all" || item.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const scheduled = mentorings.filter(
    (item) => item.status === "scheduled"
  ).length;

  const completed = mentorings.filter(
    (item) => item.status === "completed"
  ).length;

  const cancelled = mentorings.filter(
    (item) => item.status === "cancelled"
  ).length;

  function openDetail(item: Mentoring) {
    sessionStorage.setItem(
      "selected_mentoring_umkm_id",
      String(item.umkm_id)
    );
  }

  return (
    <DashboardLayout role="pendamping" userName={userName}>
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">
              Pendampingan
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Kelola jadwal dan riwayat pendampingan UMKM binaan.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              onClick={fetchMentorings}
              disabled={loading || deletingId !== null}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-sm transition hover:bg-gray-50 disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />
              Perbarui Data
            </button>

            <Link
              href="/pendamping/mentorings/create"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800"
            >
              <Plus size={18} />
              Tambah Pendampingan
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total Pendampingan"
            value={mentorings.length}
            icon={CalendarDays}
            color="teal"
          />
          <StatCard
            title="Terjadwal"
            value={scheduled}
            icon={Clock}
            color="blue"
          />
          <StatCard
            title="Selesai"
            value={completed}
            icon={CheckCircle2}
            color="green"
          />
          <StatCard
            title="Dibatalkan"
            value={cancelled}
            icon={XCircle}
            color="red"
          />
        </div>

        <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
          <div className="border-b border-gray-100 p-5">
            <h2 className="font-semibold text-gray-800">
              Daftar Pendampingan
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Jadwal dan riwayat pendampingan seluruh UMKM binaan Anda.
            </p>

            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Search
                  size={18}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari UMKM atau topik pendampingan..."
                  className="w-full rounded-xl border border-gray-200 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm outline-none focus:border-teal-500"
              >
                <option value="all">Semua Status</option>
                <option value="scheduled">Terjadwal</option>
                <option value="completed">Selesai</option>
                <option value="cancelled">Dibatalkan</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="p-12 text-center">
              <RefreshCw
                size={30}
                className="mx-auto animate-spin text-teal-600"
              />
              <p className="mt-3 text-sm text-gray-500">
                Memuat data pendampingan...
              </p>
            </div>
          ) : error ? (
            <div className="p-10 text-center">
              <XCircle size={40} className="mx-auto text-red-400" />
              <p className="mt-3 font-medium text-red-600">
                Gagal memuat data pendampingan.
              </p>
              <p className="mt-1 text-sm text-red-500">{error}</p>
              <button
                onClick={fetchMentorings}
                className="mt-4 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-800"
              >
                Coba Lagi
              </button>
            </div>
          ) : filteredMentorings.length === 0 ? (
            <div className="p-12 text-center">
              <CalendarDays
                size={42}
                className="mx-auto text-gray-300"
              />
              <p className="mt-3 font-semibold text-gray-700">
                {search || statusFilter !== "all"
                  ? "Data tidak ditemukan."
                  : "Belum ada data pendampingan."}
              </p>
              <p className="mt-1 text-sm text-gray-500">
                {search || statusFilter !== "all"
                  ? "Coba ubah kata kunci atau filter status."
                  : "Riwayat pendampingan UMKM binaan akan muncul di sini."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-gray-600">
                  <tr>
                    <th className="whitespace-nowrap px-6 py-4 font-semibold">
                      No.
                    </th>
                    <th className="whitespace-nowrap px-6 py-4 font-semibold">
                      Tanggal
                    </th>
                    <th className="whitespace-nowrap px-6 py-4 font-semibold">
                      Nama UMKM
                    </th>
                    <th className="whitespace-nowrap px-6 py-4 font-semibold">
                      Topik
                    </th>
                    <th className="whitespace-nowrap px-6 py-4 font-semibold">
                      Metode
                    </th>
                    <th className="whitespace-nowrap px-6 py-4 font-semibold">
                      Status
                    </th>
                    <th className="whitespace-nowrap px-6 py-4 text-center font-semibold">
                      Aksi
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {filteredMentorings.map((item, index) => (
                    <tr
                      key={item.id}
                      className="transition hover:bg-gray-50"
                    >
                      <td className="px-6 py-4 text-gray-500">
                        {index + 1}
                      </td>

                      <td className="whitespace-nowrap px-6 py-4 text-gray-700">
                        {new Date(item.mentoring_date).toLocaleDateString(
                          "id-ID",
                          {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          }
                        )}
                      </td>

                      <td className="px-6 py-4">
                        <p className="font-medium text-gray-800">
                          {item.umkm?.business_name || "-"}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          {item.umkm?.business_code || "-"}
                        </p>
                      </td>

                      <td className="px-6 py-4 text-gray-700">
                        {item.topic}
                      </td>

                      <td className="whitespace-nowrap px-6 py-4">
                        <div className="flex items-center gap-2 text-gray-600">
                          {item.method === "online" ? (
                            <Video size={16} className="text-blue-600" />
                          ) : (
                            <Users size={16} className="text-teal-600" />
                          )}
                          {item.method === "online" ? "Online" : "Tatap muka"}
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <StatusBadge status={item.status} />
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex items-center justify-center gap-2">
                          <Link
                            href={`/pendamping/mentorings/${item.id}`}
                            onClick={() => openDetail(item)}
                            className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-700 transition hover:bg-teal-100"
                          >
                            <Eye size={15} />
                            Detail
                          </Link>

                          <button
                            type="button"
                            onClick={() => handleDelete(item)}
                            disabled={deletingId !== null}
                            title="Hapus pendampingan"
                            className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {deletingId === item.id ? (
                              <RefreshCw
                                size={15}
                                className="animate-spin"
                              />
                            ) : (
                              <Trash2 size={15} />
                            )}
                            Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {!loading && !error && filteredMentorings.length > 0 && (
            <div className="border-t border-gray-100 px-6 py-4 text-sm text-gray-500">
              Menampilkan {filteredMentorings.length} dari{" "}
              {mentorings.length} pendampingan
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}

function StatCard({
  title,
  value,
  icon: Icon,
  color,
}: {
  title: string;
  value: number;
  icon: typeof CalendarDays;
  color: "teal" | "blue" | "green" | "red";
}) {
  const colors = {
    teal: "bg-teal-50 text-teal-700",
    blue: "bg-blue-50 text-blue-700",
    green: "bg-green-50 text-green-700",
    red: "bg-red-50 text-red-700",
  };

  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm transition hover:shadow-md">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500">{title}</p>
          <h2 className="mt-2 text-3xl font-bold text-gray-800">
            {value.toLocaleString("id-ID")}
          </h2>
        </div>
        <div className={`rounded-xl p-3 ${colors[color]}`}>
          <Icon size={24} />
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: MentoringStatus }) {
  const styles = {
    scheduled: "bg-blue-50 text-blue-700",
    completed: "bg-green-50 text-green-700",
    cancelled: "bg-red-50 text-red-700",
  };

  const labels = {
    scheduled: "Terjadwal",
    completed: "Selesai",
    cancelled: "Dibatalkan",
  };

  return (
    <span
      className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${styles[status]}`}
    >
      {labels[status]}
    </span>
  );
}
