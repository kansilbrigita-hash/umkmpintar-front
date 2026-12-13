
"use client";

import { useEffect, useState } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { apiFetch } from "@/utils/api";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock3, Store, Users } from "lucide-react";

interface DashboardResponse {
  success: boolean;
  role: string;
  data: {
    total_umkm: number;
    umkm_pending: number;
    umkm_verified: number;
    umkm_rejected: number;
    total_pendamping: number;
    total_pelaku_umkm: number;
    umkm_per_kecamatan: { district: string; total: number }[];
  };
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<DashboardResponse["data"] | null>(null);
  const [userName, setUserName] = useState("Administrator");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchDashboard() {
      try {
        const token = localStorage.getItem("token");
        const user = localStorage.getItem("user");

        if (!token) {
          throw new Error("Silakan login terlebih dahulu.");
        }

        if (user) {
          const parsedUser = JSON.parse(user);
          setUserName(parsedUser.name);
        }

        const response = await apiFetch<DashboardResponse>(
          "/dashboard",
          { token }
        );

        if (response.role !== "admin") {
          throw new Error("Anda tidak memiliki akses dashboard admin.");
        }

        setData(response.data);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Gagal mengambil data dashboard."
        );
      } finally {
        setLoading(false);
      }
    }

    fetchDashboard();
  }, []);

  return (
    <DashboardLayout role="admin" userName={userName}>
      <div className="mb-7 rounded-3xl bg-gradient-to-r from-[#143f3b] to-[#148174] p-7 text-white shadow-xl shadow-teal-950/10 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[.16em] text-emerald-100/75">Pusat kendali</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
          Dashboard Admin
        </h1>
        <p className="mt-2 text-sm text-white/70">
          Pantau perkembangan UMKM Pintar dan tindak lanjuti pengajuan yang masuk.
        </p>
      </div>

      {loading ? (
        <p className="text-gray-500">Memuat data dashboard...</p>
      ) : error ? (
        <div className="rounded-xl bg-red-50 p-4 text-red-600">
          {error}
        </div>
      ) : data ? (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6 xl:gap-3">
            <StatCard title="Total UMKM" value={data.total_umkm} icon={Store} accent="teal" />
            <StatCard title="Menunggu Verifikasi" value={data.umkm_pending} icon={Clock3} accent="amber" />
            <StatCard title="UMKM Terverifikasi" value={data.umkm_verified} icon={CheckCircle2} accent="green" />
            <StatCard title="UMKM Ditolak" value={data.umkm_rejected} icon={Store} accent="rose" />
            <StatCard title="Total Pendamping" value={data.total_pendamping} icon={Users} accent="blue" />
            <StatCard title="Total Pelaku UMKM" value={data.total_pelaku_umkm} icon={Users} accent="accent" />
          </div>
          <div className="mt-5 grid gap-4 xl:grid-cols-2">
          <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><h2 className="font-semibold text-gray-900">Status verifikasi UMKM</h2><p className="mt-1 text-xs text-gray-500">Distribusi dari {data.total_umkm.toLocaleString("id-ID")} usaha terdaftar</p></div>
              <Link href="/admin/umkms" className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-800 hover:text-teal-600">Tinjau data usaha <ArrowRight size={15}/></Link>
            </div>
            <div className="mt-5 flex h-3 overflow-hidden rounded-full bg-gray-100"><div className="bg-emerald-500" style={{width:`${data.total_umkm?data.umkm_verified/data.total_umkm*100:0}%`}}/><div className="bg-amber-400" style={{width:`${data.total_umkm?data.umkm_pending/data.total_umkm*100:0}%`}}/><div className="bg-rose-400" style={{width:`${data.total_umkm?data.umkm_rejected/data.total_umkm*100:0}%`}}/></div>
            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-xs text-gray-500"><span><i className="mr-2 inline-block h-2 w-2 rounded-full bg-emerald-500"/>Terverifikasi {data.umkm_verified}</span><span><i className="mr-2 inline-block h-2 w-2 rounded-full bg-amber-400"/>Menunggu {data.umkm_pending}</span><span><i className="mr-2 inline-block h-2 w-2 rounded-full bg-rose-400"/>Ditolak {data.umkm_rejected}</span></div>
          </section>
          <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div><h2 className="font-semibold text-gray-900">Sebaran UMKM per kecamatan</h2><p className="mt-1 text-xs text-gray-500">Jumlah usaha terdaftar berdasarkan lokasi kecamatan</p></div>
              <span className="shrink-0 rounded-lg bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800">{data.umkm_per_kecamatan.reduce((sum, item) => sum + item.total, 0).toLocaleString("id-ID")} unit</span>
            </div>
            {data.umkm_per_kecamatan.length ? (
              <div className="mt-5 max-h-72 space-y-4 overflow-y-auto pr-2">
                {data.umkm_per_kecamatan.map((item, index) => {
                  const max = data.umkm_per_kecamatan[0]?.total || 1;
                  const width = Math.max((item.total / max) * 100, 2);
                  return <div key={item.district}>
                    <div className="mb-1.5 flex items-center justify-between gap-3 text-xs"><span className="truncate font-medium text-gray-700">{item.district}</span><span className="shrink-0 font-semibold tabular-nums text-gray-600">{item.total.toLocaleString("id-ID")}</span></div>
                    <div className="h-2 overflow-hidden rounded-full bg-gray-100"><div className={`h-full rounded-full ${index % 4 === 3 ? "bg-accent" : "bg-teal-600"}`} style={{ width: `${width}%` }} /></div>
                  </div>;
                })}
              </div>
            ) : <p className="mt-5 rounded-xl bg-gray-50 px-4 py-8 text-center text-xs text-gray-500">Belum ada data kecamatan untuk ditampilkan.</p>}
          </section>
          </div>
        </>
      ) : null}
    </DashboardLayout>
  );
}

function StatCard({ title, value, icon: Icon, accent }: { title: string; value: number; icon: React.ElementType; accent: "teal"|"amber"|"green"|"rose"|"blue"|"accent" }) {
  const tones={teal:"bg-teal-50 text-teal-700",amber:"bg-amber-50 text-amber-700",green:"bg-emerald-50 text-emerald-700",rose:"bg-rose-50 text-rose-700",blue:"bg-blue-50 text-blue-700",accent:"bg-accent-soft text-accent-deep"};
  const bars={teal:"bg-teal-500",amber:"bg-amber-400",green:"bg-emerald-500",rose:"bg-rose-400",blue:"bg-blue-400",accent:"bg-accent"};
  return (
    <div className="relative min-w-0 overflow-hidden rounded-2xl border border-white bg-gradient-to-br from-white via-white to-gray-50 p-4 shadow-sm ring-1 ring-gray-900/[0.03] transition duration-200 hover:-translate-y-0.5 hover:shadow-md xl:p-3.5">
      <span className={`absolute inset-x-0 top-0 h-1 ${bars[accent]}`} />
      <div className="flex items-center justify-between gap-2"><p className="min-w-0 text-xs font-medium leading-4 text-gray-500">{title}</p><span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${tones[accent]}`}><Icon size={16}/></span></div>
      <h2 className="mt-3 truncate text-2xl font-semibold tracking-tight text-gray-900 xl:text-xl" title={value.toLocaleString("id-ID")}>
        {value.toLocaleString("id-ID")}
      </h2>
    </div>
  );
}
