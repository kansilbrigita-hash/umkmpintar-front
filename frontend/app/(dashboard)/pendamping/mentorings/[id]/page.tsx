
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  Clock,
  Store,
  FileText,
  Lightbulb,
  RefreshCw,
  Pencil,
  Upload,
} from "lucide-react";
import { apiFetch } from "@/utils/api";
import DashboardLayout from "@/components/layout/DashboardLayout";

type MentoringStatus = "scheduled" | "completed" | "cancelled";

interface Mentoring {
  id: number;
  umkm_id: number;
  mentor_id: number;
  mentoring_date: string;
  method: "offline" | "online";
  topic: string;
  notes: string | null;
  recommendations: string | null;
  status: MentoringStatus;
  proof_url: string | null;
  proof_submitted_at: string | null;
  umkm?: {
    id: number;
    business_name: string;
    business_code: string;
  } | null;
  mentor?: {
    id: number;
    name: string;
  } | null;
}

interface MentoringResponse {
  data: Mentoring;
}

export default function MentoringDetailPage() {
  const router = useRouter();

  const [mentoring, setMentoring] = useState<Mentoring | null>(null);
  const [userName, setUserName] = useState("Pendamping UMKM");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [proofMessage, setProofMessage] = useState("");

  useEffect(() => {
    const loadDetail = async () => {
      try {
        setLoading(true);
        setError("");

        const token = localStorage.getItem("token");
        const savedUser = localStorage.getItem("user");

        if (savedUser) {
          setUserName(JSON.parse(savedUser).name || "Pendamping UMKM");
        }

        if (!token) {
          router.push("/login");
          return;
        }

        const pathParts = window.location.pathname.split("/");
        const mentoringId = pathParts[pathParts.length - 1];

        const storedId = sessionStorage.getItem(
          "selected_mentoring_umkm_id"
        );

        if (!mentoringId || !storedId) {
          throw new Error(
            "Data UMKM tidak ditemukan. Silakan kembali ke daftar pendampingan."
          );
        }

        const response = await apiFetch<MentoringResponse>(
          `/umkms/${storedId}/mentorings/${mentoringId}`,
          { token }
        );

        setMentoring(response.data);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Gagal mengambil detail pendampingan."
        );
      } finally {
        setLoading(false);
      }
    };

    loadDetail();
  }, [router]);

  const formatDate = (value: string) => {
    return new Date(value).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  const statusLabel: Record<MentoringStatus, string> = {
    scheduled: "Terjadwal",
    completed: "Selesai",
    cancelled: "Dibatalkan",
  };

  const statusStyle: Record<MentoringStatus, string> = {
    scheduled: "bg-teal-50 text-teal-800 ring-1 ring-teal-700/10",
    completed: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-700/10",
    cancelled: "bg-rose-50 text-rose-700 ring-1 ring-rose-700/10",
  };

  const handleProofUpload = async () => {
    if (!proofFile || !mentoring) return;
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/login");
      return;
    }

    const umkmId = sessionStorage.getItem("selected_mentoring_umkm_id");
    if (!umkmId) return;

    const formData = new FormData();
    formData.append("proof", proofFile);
    try {
      setUploading(true);
      setProofMessage("");
      const response = await apiFetch<MentoringResponse>(
        `/umkms/${umkmId}/mentorings/${mentoring.id}/proof`,
        { method: "POST", body: formData, token }
      );
      setMentoring(response.data);
      setProofFile(null);
      setProofMessage("Bukti kegiatan berhasil dikirim sebagai laporan ke admin.");
    } catch (err) {
      setProofMessage(err instanceof Error ? err.message : "Bukti gagal diunggah.");
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout role="pendamping" userName={userName}>
      <div className="flex min-h-[300px] items-center justify-center">
        <RefreshCw className="mr-2 animate-spin" />
        Memuat detail pendampingan...
      </div>
      </DashboardLayout>
    );
  }

  if (error || !mentoring) {
    return (
      <DashboardLayout role="pendamping" userName={userName}>
      <div className="space-y-4 p-6">
        <p className="rounded-xl bg-red-50 p-4 text-red-700">
          {error || "Data pendampingan tidak ditemukan."}
        </p>

        <Link
          href="/pendamping/mentorings"
          className="inline-flex items-center gap-2 text-teal-700 hover:text-teal-800"
        >
          <ArrowLeft size={18} />
          Kembali ke daftar
        </Link>
      </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="pendamping" userName={userName}>
    <div className="space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/pendamping/mentorings"
            className="mb-3 inline-flex items-center gap-2 text-sm text-gray-500 hover:text-teal-700"
          >
            <ArrowLeft size={17} />
            Kembali ke Pendampingan
          </Link>

          <h1 className="text-2xl font-bold text-gray-800">
            Detail Pendampingan
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Informasi lengkap kegiatan pendampingan UMKM.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span
            className={`rounded-full px-4 py-2 text-sm font-semibold ${
              statusStyle[mentoring.status]
            }`}
          >
            {statusLabel[mentoring.status]}
          </span>

          <Link
            href={`/pendamping/mentorings/${mentoring.id}/edit`}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-800 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-teal-950/10 transition hover:bg-teal-700"
          >
            <Pencil size={17} />
            Edit Pendampingan
          </Link>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-xl bg-teal-50 p-3 text-teal-700">
              <Store size={22} />
            </div>

            <h2 className="font-semibold text-gray-800">
              Informasi UMKM
            </h2>
          </div>

          <div className="space-y-4">
            <InfoItem
              label="Nama UMKM"
              value={mentoring.umkm?.business_name || "-"}
            />

            <InfoItem
              label="Kode UMKM"
              value={mentoring.umkm?.business_code || "-"}
            />

            <InfoItem
              label="ID UMKM"
              value={String(mentoring.umkm_id)}
            />
          </div>
        </section>

        <section className="rounded-2xl border bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-xl bg-accent-soft p-3 text-accent-deep">
              <CalendarDays size={22} />
            </div>

            <h2 className="font-semibold text-gray-800">
              Informasi Kegiatan
            </h2>
          </div>

          <div className="space-y-4">
            <InfoItem
              label="Tanggal Pendampingan"
              value={formatDate(mentoring.mentoring_date)}
            />

            <InfoItem
              label="Metode"
              value={mentoring.method === "online" ? "Online" : "Offline"}
            />

            <InfoItem
              label="Pendamping"
              value={mentoring.mentor?.name || "-"}
            />
          </div>
        </section>
      </div>

      <section className="rounded-2xl border bg-white p-6 shadow-sm">
        <h2 className="mb-5 font-semibold text-gray-800">
          Rincian Pendampingan
        </h2>

        <div className="space-y-5">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-500">
              <FileText size={18} />
              Topik Pembahasan
            </div>

            <p className="rounded-xl bg-gray-50 p-4 text-gray-800">
              {mentoring.topic}
            </p>
          </div>

          <div>
            <div className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-500">
              <Clock size={18} />
              Catatan Pendampingan
            </div>

            <p className="whitespace-pre-wrap rounded-xl bg-gray-50 p-4 text-gray-700">
              {mentoring.notes || "Belum ada catatan pendampingan."}
            </p>
          </div>

          <div>
            <div className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-500">
              <Lightbulb size={18} />
              Rekomendasi
            </div>

            <p className="whitespace-pre-wrap rounded-xl bg-gray-50 p-4 text-gray-700">
              {mentoring.recommendations || "Belum ada rekomendasi."}
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-teal-100 bg-white p-6 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-teal-50 p-3 text-teal-700"><Upload size={20} /></div>
          <div>
            <h2 className="font-semibold text-gray-900">Bukti Kegiatan Pendampingan</h2>
            <p className="mt-1 text-sm text-gray-600">Unggah foto atau PDF bukti kegiatan. Setelah dikirim, bukti ini langsung tersedia di laporan admin.</p>
          </div>
        </div>
        {mentoring.proof_url && (
          <a href={mentoring.proof_url} target="_blank" rel="noreferrer" className="mt-4 inline-flex text-sm font-semibold text-teal-700 underline">
            Lihat bukti yang sudah dikirim{mentoring.proof_submitted_at ? ` · ${formatDate(mentoring.proof_submitted_at)}` : ""}
          </a>
        )}
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(event) => setProofFile(event.target.files?.[0] ?? null)} className="max-w-full text-sm text-gray-700 file:mr-3 file:rounded-lg file:border-0 file:bg-teal-50 file:px-3 file:py-2 file:font-semibold file:text-teal-800" />
          <button type="button" disabled={!proofFile || uploading} onClick={handleProofUpload} className="inline-flex items-center gap-2 rounded-xl bg-teal-800 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50">
            <Upload size={16} />{uploading ? "Mengunggah…" : "Kirim bukti"}
          </button>
        </div>
        {proofFile && <p className="mt-2 text-xs text-gray-500">{proofFile.name} · Maksimum 10 MB</p>}
        {proofMessage && <p className="mt-3 text-sm text-gray-700" role="status">{proofMessage}</p>}
      </section>
    </div>
    </DashboardLayout>
  );
}

function InfoItem({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div>
      <p className="text-sm text-gray-500">{label}</p>
      <p className="mt-1 font-medium text-gray-800">{value}</p>
    </div>
  );
}
