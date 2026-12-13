"use client";

import { useCallback, useEffect, useState } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { apiFetch } from "@/utils/api";
import { ClipboardCheck, ExternalLink, RefreshCw } from "lucide-react";

interface MentoringReport {
  id: number;
  mentoring_date: string;
  method: "online" | "offline";
  topic: string;
  notes: string | null;
  recommendations: string | null;
  proof_url: string | null;
  proof_submitted_at: string | null;
  umkm?: { business_name: string; business_code: string } | null;
  mentor?: { name: string } | null;
}

interface ReportsResponse {
  data: MentoringReport[];
}

export default function AdminMentoringReportsPage() {
  const [reports, setReports] = useState<MentoringReport[]>([]);
  const [userName, setUserName] = useState("Admin");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadReports = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      setError("Sesi login tidak ditemukan. Silakan masuk kembali.");
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setError("");
      const response = await apiFetch<ReportsResponse>("/admin/mentoring-reports", { token });
      setReports(response.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Laporan bukti kegiatan gagal dimuat.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const savedUser = localStorage.getItem("user");
    if (savedUser) {
      try { setUserName(JSON.parse(savedUser).name || "Admin"); } catch { setUserName("Admin"); }
    }
    loadReports();
  }, [loadReports]);

  const formatDate = (value: string | null) => value
    ? new Date(value).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })
    : "-";

  return (
    <DashboardLayout role="admin" userName={userName}>
      <div className="space-y-6 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[.16em] text-teal-700">Laporan kegiatan</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-gray-900">Bukti Pendampingan</h1>
            <p className="mt-1 text-sm text-gray-500">Bukti kegiatan dan catatan yang dikirim para pendamping.</p>
          </div>
          <button onClick={loadReports} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 shadow-sm hover:bg-gray-50 disabled:opacity-60">
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} /> Muat ulang
          </button>
        </div>

        {error && <p className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</p>}
        {loading ? (
          <div className="flex justify-center rounded-2xl border border-gray-100 bg-white p-12 text-sm text-gray-500"><RefreshCw className="mr-2 animate-spin" size={17} /> Memuat laporan…</div>
        ) : !error && reports.length === 0 ? (
          <div className="rounded-2xl border border-gray-100 bg-white p-12 text-center shadow-sm">
            <ClipboardCheck className="mx-auto text-teal-700" size={30} />
            <p className="mt-3 font-semibold text-gray-800">Belum ada bukti kegiatan</p>
            <p className="mt-1 text-sm text-gray-500">Laporan akan tampil di sini setelah pendamping mengirim bukti.</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {reports.map((report) => (
              <article key={report.id} className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-gray-500">{formatDate(report.proof_submitted_at)}</p>
                    <h2 className="mt-1 text-lg font-semibold text-gray-900">{report.umkm?.business_name || "UMKM"}</h2>
                    <p className="text-sm text-gray-500">Pendamping: {report.mentor?.name || "-"} · Kode UMKM: {report.umkm?.business_code || "-"}</p>
                  </div>
                  {report.proof_url && <a href={report.proof_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-teal-800 px-3.5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"><ExternalLink size={15} /> Buka bukti</a>}
                </div>
                <div className="mt-4 grid gap-3 border-t border-gray-100 pt-4 sm:grid-cols-3">
                  <div><p className="text-xs font-medium text-gray-500">Tanggal kegiatan</p><p className="mt-1 text-sm text-gray-900">{formatDate(report.mentoring_date)}</p></div>
                  <div><p className="text-xs font-medium text-gray-500">Metode</p><p className="mt-1 text-sm text-gray-900">{report.method === "online" ? "Online" : "Offline"}</p></div>
                  <div><p className="text-xs font-medium text-gray-500">Topik</p><p className="mt-1 text-sm text-gray-900">{report.topic}</p></div>
                </div>
                {(report.notes || report.recommendations) && <div className="mt-4 grid gap-4 border-t border-gray-100 pt-4 md:grid-cols-2">
                  {report.notes && <div><p className="text-xs font-semibold text-gray-600">Catatan kegiatan</p><p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-gray-700">{report.notes}</p></div>}
                  {report.recommendations && <div><p className="text-xs font-semibold text-gray-600">Rekomendasi</p><p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-gray-700">{report.recommendations}</p></div>}
                </div>}
              </article>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
