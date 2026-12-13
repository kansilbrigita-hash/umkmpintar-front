
"use client";

import { useEffect, useState } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { apiFetch } from "@/utils/api";
import Link from "next/link";
import { ArrowRight, Box, ChartNoAxesColumnIncreasing, CircleDollarSign, ClipboardList, Package, ShoppingBag, Wallet } from "lucide-react";

interface DashboardResponse {
  success: boolean;
  role: string;
  data: {
    total_umkm: number;
    total_produk: number;
    total_transaksi: number;
    total_penjualan: number;
    total_pengeluaran: number;
    total_pendampingan: number;
  };
}

export default function OwnerDashboardPage() {
  const [data, setData] = useState<DashboardResponse["data"] | null>(null);
  const [userName, setUserName] = useState("Pelaku UMKM");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    async function fetchDashboard() {
      try {
        setError("");

        const token = localStorage.getItem("token");
        const user = localStorage.getItem("user");

        if (!token) {
          throw new Error("Silakan login terlebih dahulu.");
        }

        if (user) {
          setUserName(JSON.parse(user).name || "Pelaku UMKM");
        }

        const response = await apiFetch<DashboardResponse>(
          "/dashboard",
          { token }
        );

        if (response.role !== "pelaku_umkm") {
          throw new Error(
            "Anda tidak memiliki akses dashboard pelaku UMKM."
          );
        }

        setData(response.data);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Gagal mengambil data."
        );
      } finally {
        setLoading(false);
      }
    }

    fetchDashboard();
  }, [refreshKey]);

  const formatRupiah = (value: number) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(value || 0);

  const formatCompactRupiah = (value: number) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(value || 0);

  const totalPenjualan = Number(data?.total_penjualan) || 0;
  const totalPengeluaran = Number(data?.total_pengeluaran) || 0;
  const totalKeuntungan = totalPenjualan - totalPengeluaran;
  const totalArusKas = totalPenjualan + totalPengeluaran;
  const persentasePenjualan = totalArusKas > 0
    ? Math.min(100, Math.max(0, (totalPenjualan / totalArusKas) * 100))
    : 0;

  return (
    <DashboardLayout role="pelaku_umkm" userName={userName}>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-[.16em] text-teal-700">Ringkasan usaha</p><h1 className="text-2xl font-bold tracking-tight text-gray-900">
            Dashboard Usaha
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Selamat datang, {userName}. Lihat kondisi usaha dari satu tempat.
          </p>
        </div>

        <button
          onClick={() => {
            setLoading(true);
            setRefreshKey((prev) => prev + 1);
          }}
          disabled={loading}
          className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-sm transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Memuat..." : "↻ Perbarui Data"}
        </button>
      </div>

      {loading ? (
        <div className="rounded-xl bg-white p-8 text-center text-gray-500 shadow-sm">
          Memuat data dashboard...
        </div>
      ) : error ? (
        <div className="rounded-xl bg-red-50 p-4 text-red-600">
          {error}
        </div>
      ) : data ? (
        <>
          <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-7">
            <StatCard
              title="Total UMKM"
              value={data.total_umkm}
              icon={ShoppingBag}
            />

            <StatCard
              title="Total Produk"
              value={data.total_produk}
              icon={Package}
            />

            <StatCard
              title="Total Transaksi"
              value={data.total_transaksi}
              icon={ClipboardList}
            />

            <StatCard
              title="Total Penjualan"
              value={formatCompactRupiah(data.total_penjualan)}
              fullValue={formatRupiah(data.total_penjualan)}
              icon={CircleDollarSign}
            />

            <StatCard
              title="Total Pengeluaran"
              value={formatCompactRupiah(data.total_pengeluaran)}
              fullValue={formatRupiah(data.total_pengeluaran)}
              icon={Wallet}
            />

            <StatCard
              title="Total Keuntungan"
              value={formatCompactRupiah(totalKeuntungan)}
              fullValue={formatRupiah(totalKeuntungan)}
              highlight
              icon={ChartNoAxesColumnIncreasing}
            />

            <StatCard
              title="Total Pendampingan"
              value={data.total_pendampingan}
              icon={Box}
            />
          </div>

          <div className="grid gap-5 xl:grid-cols-[1.2fr_.8fr]">
          <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900">
              Ringkasan keuangan
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Ringkasan keseluruhan pemasukan dan pengeluaran usaha.
            </p>

            <div className="mt-5 space-y-5">
              <div className="flex justify-between gap-3">
                <span className="text-sm text-gray-500">
                  Total Penjualan
                </span>
                <span className="font-semibold text-gray-800">
                  {formatRupiah(data.total_penjualan)}
                </span>
              </div>

              <div className="space-y-2"><div className="h-2.5 overflow-hidden rounded-full bg-gray-100"><div className="h-full rounded-full bg-teal-600" style={{width:`${persentasePenjualan}%`}}/></div><div className="flex justify-between text-[11px] text-gray-400"><span>Komposisi penjualan</span><span>{Math.round(persentasePenjualan)}%</span></div></div>

              <div className="flex justify-between gap-3">
                <span className="text-sm text-gray-500">
                  Total Pengeluaran
                </span>
                <span className="font-semibold text-gray-800">
                  {formatRupiah(data.total_pengeluaran)}
                </span>
              </div>

              <div className="border-t border-gray-100 pt-4">
                <div className="flex justify-between gap-3">
                  <span className="font-semibold text-gray-800">
                    Selisih Penjualan dan Pengeluaran
                  </span>
                  <span className="font-bold text-teal-700">
                    {formatRupiah(totalKeuntungan)}
                  </span>
                </div>
              </div>
            </div>
          </div>
          <div className="rounded-2xl bg-gradient-to-br from-[#144c46] to-[#0f766e] p-6 text-white shadow-lg shadow-teal-900/10"><div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15"><ChartNoAxesColumnIncreasing size={21}/></div><h2 className="mt-5 text-lg font-semibold">Langkah berikutnya</h2><p className="mt-1 text-sm leading-6 text-white/70">Perbarui data rutin agar laporan usaha memberi gambaran yang lebih utuh.</p><div className="mt-5 space-y-2"><QuickLink href="/pelaku-umkm/products" label="Periksa katalog produk"/><QuickLink href="/pelaku-umkm/transactions" label="Catat penjualan"/><QuickLink href="/pelaku-umkm/reports" label="Lihat laporan keuangan"/></div></div>
          </div>
        </>
      ) : null}
    </DashboardLayout>
  );
}

function StatCard({
  title,
  value,
  fullValue,
  highlight = false,
  icon: Icon,
}: {
  title: string;
  value: string | number;
  fullValue?: string;
  highlight?: boolean;
  icon: React.ElementType;
}) {
  return (
    <div
      className={`relative min-w-0 overflow-hidden rounded-2xl border bg-gradient-to-br from-white via-white to-gray-50 p-4 shadow-sm ring-1 ring-gray-900/[0.03] transition duration-200 hover:-translate-y-0.5 hover:shadow-md ${
        highlight
          ? "border-teal-200 to-teal-50/60"
          : "border-white"
      }`}
    >
      <span className={`absolute inset-x-0 top-0 h-1 ${highlight ? "bg-teal-500" : "bg-gradient-to-r from-teal-500/75 to-accent/70"}`} />
      <div className="flex items-center justify-between gap-2"><p className="min-w-0 text-xs font-medium leading-4 text-gray-500">{title}</p><span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${highlight?"bg-teal-50 text-teal-700":"bg-accent-soft text-accent-deep"}`}><Icon size={16}/></span></div>

      <h2
        title={fullValue || (typeof value === "string" ? value : value.toLocaleString("id-ID"))}
        className={`mt-2 truncate text-base font-semibold tracking-tight sm:text-lg ${
          highlight ? "text-teal-700" : "text-gray-800"
        }`}
      >
        {typeof value === "number"
          ? value.toLocaleString("id-ID")
          : value}
      </h2>
    </div>
  );
}

function QuickLink({href,label}:{href:string;label:string}){return <Link href={href} className="flex items-center justify-between rounded-xl bg-white/10 px-3.5 py-3 text-sm text-white transition hover:bg-white/15"><span>{label}</span><ArrowRight size={15}/></Link>}
