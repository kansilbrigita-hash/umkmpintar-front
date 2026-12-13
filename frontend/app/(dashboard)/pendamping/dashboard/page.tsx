
"use client";

import { useEffect, useState } from "react";
import {
  Store,
  CalendarDays,
  Clock,
  CheckCircle2,
  RefreshCw,
  TrendingUp,
} from "lucide-react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { apiFetch } from "@/utils/api";
import Link from "next/link";

interface DashboardResponse {
  success: boolean;
  role: string;
  data: {
    total_umkm_binaan: number;
    total_pendampingan: number;
    pendampingan_terjadwal: number;
    pendampingan_selesai: number;
  };
}

const initialData = {
  total_umkm_binaan: 0,
  total_pendampingan: 0,
  pendampingan_terjadwal: 0,
  pendampingan_selesai: 0,
};

export default function MentorDashboardPage() {
  const [data, setData] = useState(initialData);
  const [userName, setUserName] = useState("Pendamping UMKM");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function fetchDashboard() {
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

      const response = await apiFetch<DashboardResponse>(
        "/dashboard",
        { token }
      );

      if (response.role !== "pendamping") {
        throw new Error(
          "Anda tidak memiliki akses dashboard pendamping."
        );
      }

      setData(response.data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal mengambil data dashboard."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchDashboard();
  }, []);

  const totalMentorings = Number(data.total_pendampingan) || 0;
  const completedMentorings = Number(data.pendampingan_selesai) || 0;
  const completionPercentage = totalMentorings > 0
    ? Math.min(100, Math.max(0, Math.round((completedMentorings / totalMentorings) * 100)))
    : 0;

  return (
    <DashboardLayout role="pendamping" userName={userName}>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">
              Dashboard Pendamping
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Selamat datang, {userName}. Pantau perkembangan
              UMKM binaan Anda.
            </p>
          </div>

          <button
            onClick={fetchDashboard}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-sm transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Perbarui Data
          </button>
        </div>

        {/* Loading */}
        {loading ? (
          <div className="rounded-2xl border border-gray-100 bg-white p-10 text-center shadow-sm">
            <RefreshCw
              className="mx-auto animate-spin text-teal-600"
              size={30}
            />
            <p className="mt-3 text-sm text-gray-500">
              Memuat data dashboard...
            </p>
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-100 bg-red-50 p-5">
            <p className="font-semibold text-red-700">
              Gagal memuat dashboard
            </p>
            <p className="mt-1 text-sm text-red-600">
              {error}
            </p>
            <button
              onClick={fetchDashboard}
              className="mt-3 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
            >
              Coba Lagi
            </button>
          </div>
        ) : (
          <>
            {/* Statistics */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:gap-4">
              <StatCard
                title="Total UMKM Binaan"
                value={data.total_umkm_binaan}
                description="UMKM yang Anda dampingi"
                icon={Store}
                color="teal"
              />

              <StatCard
                title="Total Pendampingan"
                value={data.total_pendampingan}
                description="Seluruh riwayat pendampingan"
                icon={CalendarDays}
                color="blue"
              />

              <StatCard
                title="Terjadwal"
                value={data.pendampingan_terjadwal}
                description="Pendampingan yang akan dilakukan"
                icon={Clock}
                color="amber"
              />

              <StatCard
                title="Selesai"
                value={data.pendampingan_selesai}
                description="Pendampingan yang telah selesai"
                icon={CheckCircle2}
                color="green"
              />
            </div>

            {/* Progress */}
            <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-teal-50 p-3 text-teal-700">
                  <TrendingUp size={22} />
                </div>

                <div>
                  <h2 className="font-semibold text-gray-800">
                    Ringkasan Pendampingan
                  </h2>
                  <p className="text-sm text-gray-500">
                    Persentase pendampingan yang telah diselesaikan
                  </p>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between">
                <span className="text-sm text-gray-600">
                  Progres penyelesaian
                </span>
                <span className="text-lg font-bold text-teal-700">
                  {completionPercentage}%
                </span>
              </div>

              <div className="mt-3 h-3 overflow-hidden rounded-full bg-gray-100">
                <div
                  className="h-full rounded-full bg-teal-600 transition-all duration-500"
                  style={{ width: `${completionPercentage}%` }}
                />
              </div>

              <div className="mt-4 flex flex-wrap justify-between gap-2 text-sm text-gray-500">
                <span>
                  {data.pendampingan_selesai} selesai
                </span>
                <span>
                  {data.total_pendampingan} total pendampingan
                </span>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Link href="/pendamping/umkms" className="group flex items-center justify-between rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition hover:border-teal-200 hover:shadow-md"><div><p className="text-xs font-medium text-gray-500">Kelola binaan</p><p className="mt-1 font-semibold text-gray-900">{data.total_umkm_binaan} UMKM terhubung</p></div><span className="rounded-xl bg-teal-50 p-2.5 text-teal-700 transition group-hover:bg-teal-100"><Store size={18}/></span></Link>
              <Link href="/pendamping/mentorings/create" className="group flex items-center justify-between rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition hover:border-teal-200 hover:shadow-md"><div><p className="text-xs font-medium text-gray-500">Langkah selanjutnya</p><p className="mt-1 font-semibold text-gray-900">Jadwalkan pendampingan</p></div><span className="rounded-xl bg-amber-50 p-2.5 text-amber-700 transition group-hover:bg-amber-100"><CalendarDays size={18}/></span></Link>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}

function StatCard({
  title,
  value,
  description,
  icon: Icon,
  color,
}: {
  title: string;
  value: number;
  description: string;
  icon: React.ElementType;
  color: "teal" | "blue" | "amber" | "green";
}) {
  const colorStyles = {
    teal: "bg-teal-50 text-teal-700 ring-teal-100",
    blue: "bg-blue-50 text-blue-700 ring-blue-100",
    amber: "bg-amber-50 text-amber-700 ring-amber-100",
    green: "bg-emerald-50 text-emerald-700 ring-emerald-100",
  };

  return (
    <div className="relative min-w-0 overflow-hidden rounded-2xl border border-white bg-gradient-to-br from-white via-white to-gray-50 p-4 shadow-sm ring-1 ring-gray-900/[0.03] transition duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <span className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-teal-500/80 to-accent/70" />
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-xs font-medium text-gray-500">
            {title}
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-gray-900">
            {value.toLocaleString("id-ID")}
          </h2>
        </div>

        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1 ${colorStyles[color]}`}>
          <Icon size={17} />
        </div>
      </div>

      <p className="mt-2 text-[11px] leading-4 text-gray-500">
        {description}
      </p>
    </div>
  );
}
