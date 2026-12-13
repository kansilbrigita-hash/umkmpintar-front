
"use client";

import { useCallback, useEffect, useState } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { apiFetch } from "@/utils/api";
import {
  RefreshCw,
  Building2,
  CheckCircle,
  Clock,
  XCircle,
  Users,
  UserCheck,
  Store,
  TrendingUp,
  AlertCircle,
  CalendarDays,
} from "lucide-react";

type PeriodFilter =
  | "7days"
  | "30days"
  | "3months"
  | "6months"
  | "1year"
  | "custom";

interface ReportSummary {
  total_umkm: number;
  verified: number;
  pending: number;
  rejected: number;
}

interface StatusStatistics {
  pending: number;
  verified: number;
  rejected: number;
}

interface CategoryStatistic {
  id: number;
  name: string;
  is_active: boolean;
  total_umkm: number;
}

interface UserStatistics {
  total_users: number;
  admin: number;
  pendamping: number;
  pelaku_umkm: number;
  total_mentors: number;
  total_mentored_umkm: number;
}

interface RegistrationTrend {
  period: string;
  total: number;
}

interface ReportData {
  period: {
    start_date: string;
    end_date: string;
  };
  summary: ReportSummary;
  status_statistics: StatusStatistics;
  category_statistics: CategoryStatistic[];
  user_statistics: UserStatistics;
  registration_trend: RegistrationTrend[];
}

interface ReportResponse {
  success: boolean;
  message: string;
  data: ReportData;
}

function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getDateRange(period: PeriodFilter) {
  const end = new Date();
  const start = new Date();

  if (period === "7days") {
    start.setDate(start.getDate() - 6);
  } else if (period === "30days") {
    start.setDate(start.getDate() - 29);
  } else if (period === "3months") {
    start.setDate(1);
    start.setMonth(start.getMonth() - 2);
  } else if (period === "6months") {
    start.setDate(1);
    start.setMonth(start.getMonth() - 5);
  } else if (period === "1year") {
    start.setDate(1);
    start.setMonth(start.getMonth() - 11);
  }

  return {
    startDate: formatLocalDate(start),
    endDate: formatLocalDate(end),
  };
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat("id-ID").format(value || 0);
}

function formatMonth(period: string): string {
  const [year, month] = period.split("-").map(Number);

  return new Date(year, month - 1, 1).toLocaleDateString("id-ID", {
    month: "short",
    year: "numeric",
  });
}

function formatDate(date: string): string {
  if (!date) return "-";

  return new Date(`${date}T00:00:00`).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export default function AdminReportsPage() {
  const [userName, setUserName] = useState("Admin");
  const [token, setToken] = useState("");

  const [periodFilter, setPeriodFilter] =
    useState<PeriodFilter>("30days");

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [today, setToday] = useState("");

  const [report, setReport] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Inisialisasi tanggal setelah komponen dimuat di browser
  useEffect(() => {
    const currentDate = formatLocalDate(new Date());
    const range = getDateRange("30days");

    setToday(currentDate);
    setStartDate(range.startDate);
    setEndDate(range.endDate);
  }, []);

  // Ambil token dan informasi pengguna
  useEffect(() => {
    const savedToken = localStorage.getItem("token");
    const savedUser = localStorage.getItem("user");

    if (savedToken) {
      setToken(savedToken);
    } else {
      setError("Token login tidak ditemukan. Silakan login kembali.");
      setLoading(false);
    }

    if (savedUser) {
      try {
        const user = JSON.parse(savedUser);
        setUserName(user.name || "Admin");
      } catch {
        setUserName("Admin");
      }
    }
  }, []);

  // Ambil laporan dari API
  const fetchReport = useCallback(async () => {
    if (!token || !startDate || !endDate) return;

    if (startDate > endDate) {
      setError("Tanggal awal tidak boleh melebihi tanggal akhir.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await apiFetch<ReportResponse>(
        `/admin/reports?start_date=${startDate}&end_date=${endDate}`,
        { token }
      );

      setReport(response.data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal mengambil laporan statistik."
      );
    } finally {
      setLoading(false);
    }
  }, [token, startDate, endDate]);

  // Panggil API setelah token dan tanggal tersedia
  useEffect(() => {
    if (token && startDate && endDate) {
      fetchReport();
    }
  }, [token, startDate, endDate, fetchReport]);

  // Mengubah periode filter
  const handlePeriodChange = (value: PeriodFilter) => {
    setPeriodFilter(value);

    if (value !== "custom") {
      const range = getDateRange(value);

      setStartDate(range.startDate);
      setEndDate(range.endDate);
      setToday(formatLocalDate(new Date()));
    }
  };

  const summary = report?.summary;
  const status = report?.status_statistics;
  const users = report?.user_statistics;
  const categories = report?.category_statistics || [];
  const trends = report?.registration_trend || [];

  const maxCategory = Math.max(
    ...categories.map((item) => item.total_umkm),
    1
  );

  const maxTrend = Math.max(
    ...trends.map((item) => item.total),
    1
  );

  const statusItems = [
    {
      label: "Verified",
      value: status?.verified || 0,
      color: "bg-green-500",
      background: "bg-green-50",
      text: "text-green-700",
      icon: CheckCircle,
    },
    {
      label: "Pending",
      value: status?.pending || 0,
      color: "bg-yellow-500",
      background: "bg-yellow-50",
      text: "text-yellow-700",
      icon: Clock,
    },
    {
      label: "Rejected",
      value: status?.rejected || 0,
      color: "bg-red-500",
      background: "bg-red-50",
      text: "text-red-700",
      icon: XCircle,
    },
  ];

  return (
    <DashboardLayout role="admin" userName={userName}>
      <div className="space-y-6">

        {/* HEADER */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">
              Laporan Statistik
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Pantau perkembangan dan statistik UMKM di UMKM Pintar.
            </p>
          </div>

          <button
            onClick={fetchReport}
            disabled={loading || !token || !startDate || !endDate}
            className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={loading ? "animate-spin" : ""}
            />
            Refresh Laporan
          </button>
        </div>

        {/* FILTER PERIODE */}
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center gap-2">
            <CalendarDays size={19} className="text-blue-600" />
            <h2 className="font-semibold text-gray-800">
              Filter Periode Laporan
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-600">
                Pilih Periode
              </label>

              <select
                value={periodFilter}
                onChange={(e) =>
                  handlePeriodChange(e.target.value as PeriodFilter)
                }
                className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
              >
                <option value="7days">7 Hari Terakhir</option>
                <option value="30days">30 Hari Terakhir</option>
                <option value="3months">3 Bulan Terakhir</option>
                <option value="6months">6 Bulan Terakhir</option>
                <option value="1year">1 Tahun Terakhir</option>
                <option value="custom">Custom Periode</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-600">
                Tanggal Awal
              </label>

              <input
                type="date"
                value={startDate}
                max={endDate || today}
                disabled={periodFilter !== "custom"}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-blue-500 disabled:bg-gray-50 disabled:text-gray-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-600">
                Tanggal Akhir
              </label>

              <input
                type="date"
                value={endDate}
                min={startDate}
                max={today}
                disabled={periodFilter !== "custom"}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-blue-500 disabled:bg-gray-50 disabled:text-gray-500"
              />
            </div>
          </div>

          <p className="mt-3 text-xs text-gray-400">
            Periode laporan: {formatDate(startDate)} - {formatDate(endDate)}
          </p>
        </div>

        {/* ERROR */}
        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        {/* LOADING */}
        {loading && !report ? (
          <div className="rounded-2xl border border-gray-100 bg-white p-12 text-center shadow-sm">
            <RefreshCw
              size={28}
              className="mx-auto animate-spin text-blue-600"
            />
            <p className="mt-3 text-sm text-gray-500">
              Memuat laporan statistik...
            </p>
          </div>
        ) : report ? (
          <>
            {/* RINGKASAN UMKM */}
            <div>
              <h2 className="mb-4 text-lg font-bold text-gray-800">
                Ringkasan UMKM
              </h2>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                      <Building2 size={23} />
                    </div>
                    <span className="text-xs font-medium text-gray-400">
                      Keseluruhan
                    </span>
                  </div>
                  <p className="mt-4 text-sm text-gray-500">Total UMKM</p>
                  <p className="mt-1 text-3xl font-bold text-gray-800">
                    {formatNumber(summary?.total_umkm || 0)}
                  </p>
                </div>

                <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                  <div className="rounded-xl bg-green-50 p-3 text-green-600 w-fit">
                    <CheckCircle size={23} />
                  </div>
                  <p className="mt-4 text-sm text-gray-500">
                    UMKM Terverifikasi
                  </p>
                  <p className="mt-1 text-3xl font-bold text-gray-800">
                    {formatNumber(summary?.verified || 0)}
                  </p>
                </div>

                <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                  <div className="rounded-xl bg-yellow-50 p-3 text-yellow-600 w-fit">
                    <Clock size={23} />
                  </div>
                  <p className="mt-4 text-sm text-gray-500">
                    Menunggu Verifikasi
                  </p>
                  <p className="mt-1 text-3xl font-bold text-gray-800">
                    {formatNumber(summary?.pending || 0)}
                  </p>
                </div>

                <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                  <div className="rounded-xl bg-red-50 p-3 text-red-600 w-fit">
                    <XCircle size={23} />
                  </div>
                  <p className="mt-4 text-sm text-gray-500">
                    UMKM Ditolak
                  </p>
                  <p className="mt-1 text-3xl font-bold text-gray-800">
                    {formatNumber(summary?.rejected || 0)}
                  </p>
                </div>
              </div>
            </div>

            {/* STATISTIK STATUS */}
            <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
              <h2 className="text-lg font-bold text-gray-800">
                Statistik Status UMKM
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Perbandingan status seluruh UMKM saat ini.
              </p>

              <div className="mt-6 space-y-5">
                {statusItems.map((item) => {
                  const Icon = item.icon;
                  const total = summary?.total_umkm || 0;
                  const percentage =
                    total > 0 ? (item.value / total) * 100 : 0;

                  return (
                    <div key={item.label}>
                      <div className="mb-2 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className={`rounded-lg p-2 ${item.background} ${item.text}`}>
                            <Icon size={17} />
                          </div>
                          <span className="text-sm font-medium text-gray-700">
                            {item.label}
                          </span>
                        </div>

                        <span className="text-sm font-bold text-gray-800">
                          {formatNumber(item.value)} ({percentage.toFixed(1)}%)
                        </span>
                      </div>

                      <div className="h-3 overflow-hidden rounded-full bg-gray-100">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${item.color}`}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* STATISTIK KATEGORI */}
            <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
              <div>
                <h2 className="text-lg font-bold text-gray-800">
                  Statistik Kategori Usaha
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Jumlah UMKM berdasarkan kategori usaha.
                </p>
              </div>

              <div className="mt-6 space-y-4">
                {categories.length === 0 ? (
                  <p className="py-6 text-center text-sm text-gray-500">
                    Belum ada data kategori.
                  </p>
                ) : (
                  categories.map((category) => (
                    <div key={category.id}>
                      <div className="mb-2 flex items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="truncate text-sm font-medium text-gray-700">
                            {category.name}
                          </span>

                          {!category.is_active && (
                            <span className="shrink-0 rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-500">
                              Nonaktif
                            </span>
                          )}
                        </div>

                        <span className="shrink-0 text-sm font-semibold text-gray-800">
                          {formatNumber(category.total_umkm)} UMKM
                        </span>
                      </div>

                      <div className="h-2.5 overflow-hidden rounded-full bg-gray-100">
                        <div
                          className="h-full rounded-full bg-blue-500 transition-all duration-500"
                          style={{
                            width: `${
                              (category.total_umkm / maxCategory) * 100
                            }%`,
                          }}
                        />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* STATISTIK PENGGUNA */}
            <div>
              <h2 className="mb-4 text-lg font-bold text-gray-800">
                Statistik Pengguna
              </h2>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                  <div className="rounded-xl bg-blue-50 p-3 text-blue-600 w-fit">
                    <Users size={22} />
                  </div>
                  <p className="mt-4 text-sm text-gray-500">Total Pengguna</p>
                  <p className="mt-1 text-2xl font-bold text-gray-800">
                    {formatNumber(users?.total_users || 0)}
                  </p>
                </div>

                <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                  <div className="rounded-xl bg-purple-50 p-3 text-purple-600 w-fit">
                    <UserCheck size={22} />
                  </div>
                  <p className="mt-4 text-sm text-gray-500">Admin</p>
                  <p className="mt-1 text-2xl font-bold text-gray-800">
                    {formatNumber(users?.admin || 0)}
                  </p>
                </div>

                <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                  <div className="rounded-xl bg-green-50 p-3 text-green-600 w-fit">
                    <UserCheck size={22} />
                  </div>
                  <p className="mt-4 text-sm text-gray-500">Pendamping</p>
                  <p className="mt-1 text-2xl font-bold text-gray-800">
                    {formatNumber(users?.pendamping || 0)}
                  </p>
                </div>

                <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                  <div className="w-fit rounded-xl bg-accent-soft p-3 text-accent-deep">
                    <Store size={22} />
                  </div>
                  <p className="mt-4 text-sm text-gray-500">Pelaku UMKM</p>
                  <p className="mt-1 text-2xl font-bold text-gray-800">
                    {formatNumber(users?.pelaku_umkm || 0)}
                  </p>
                </div>
              </div>
            </div>

            {/* STATISTIK PENDAMPING */}
            <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
              <h2 className="text-lg font-bold text-gray-800">
                Statistik Pendampingan
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Informasi jumlah pendamping dan UMKM yang telah dibina.
              </p>

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl bg-blue-50 p-5">
                  <p className="text-sm text-blue-700">
                    Total Pendamping
                  </p>
                  <p className="mt-2 text-3xl font-bold text-blue-800">
                    {formatNumber(users?.total_mentors || 0)}
                  </p>
                </div>

                <div className="rounded-xl bg-green-50 p-5">
                  <p className="text-sm text-green-700">
                    Total UMKM Binaan
                  </p>
                  <p className="mt-2 text-3xl font-bold text-green-800">
                    {formatNumber(users?.total_mentored_umkm || 0)}
                  </p>
                </div>
              </div>
            </div>

            {/* GRAFIK PENDAFTARAN */}
            <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2">
                <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                  <TrendingUp size={22} />
                </div>

                <div>
                  <h2 className="text-lg font-bold text-gray-800">
                    Perkembangan Pendaftaran UMKM
                  </h2>
                  <p className="text-sm text-gray-500">
                    Jumlah pendaftaran berdasarkan bulan.
                  </p>
                </div>
              </div>

              <div className="mt-8">
                {trends.length === 0 ? (
                  <p className="py-8 text-center text-sm text-gray-500">
                    Tidak ada data pendaftaran pada periode ini.
                  </p>
                ) : (
                  <div className="flex h-64 items-end gap-3 overflow-x-auto border-b border-gray-200 pb-2">
                    {trends.map((item) => {
                      const barHeight =
                        item.total > 0
                          ? Math.max((item.total / maxTrend) * 180, 8)
                          : 0;

                      return (
                        <div
                          key={item.period}
                          className="flex min-w-[55px] flex-1 flex-col items-center justify-end gap-2"
                        >
                          <span className="text-xs font-semibold text-gray-700">
                            {item.total}
                          </span>

                          <div className="flex h-[180px] w-full items-end justify-center">
                            <div
                              className={`w-full max-w-12 rounded-t-lg transition-all duration-500 ${
                                item.total > 0
                                  ? "bg-blue-500 hover:bg-blue-600"
                                  : "bg-gray-200"
                              }`}
                              style={{
                                height: `${barHeight || 4}px`,
                              }}
                              title={`${formatMonth(item.period)}: ${item.total} UMKM`}
                            />
                          </div>

                          <span className="whitespace-nowrap text-xs text-gray-500">
                            {formatMonth(item.period)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between text-sm">
                <span className="text-gray-500">
                  Total pendaftaran dalam periode
                </span>
                <span className="font-bold text-gray-800">
                  {formatNumber(
                    trends.reduce((total, item) => total + item.total, 0)
                  )} UMKM
                </span>
              </div>
            </div>

            {/* KETERANGAN PERIODE */}
            <div className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50 p-4">
              <AlertCircle size={19} className="mt-0.5 shrink-0 text-blue-600" />
              <div>
                <p className="text-sm font-semibold text-blue-800">
                  Informasi filter laporan
                </p>
                <p className="mt-1 text-xs leading-relaxed text-blue-700">
                  Filter tanggal hanya memengaruhi grafik perkembangan
                  pendaftaran UMKM. Ringkasan, statistik status, kategori,
                  pengguna, dan pendamping menampilkan kondisi keseluruhan
                  saat ini.
                </p>
              </div>
            </div>
          </>
        ) : !loading && !error ? (
          <div className="rounded-2xl border border-gray-100 bg-white p-10 text-center shadow-sm">
            <p className="text-sm text-gray-500">
              Belum ada data laporan.
            </p>
          </div>
        ) : null}
      </div>
    </DashboardLayout>
  );
}
