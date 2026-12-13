
"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Save,
  RefreshCw,
} from "lucide-react";
import { apiFetch } from "@/utils/api";
import DashboardLayout from "@/components/layout/DashboardLayout";

type MentoringStatus = "scheduled" | "completed" | "cancelled";
type MentoringMethod = "offline" | "online";

interface Mentoring {
  id: number;
  umkm_id: number;
  mentoring_date: string;
  method: MentoringMethod;
  topic: string;
  notes: string | null;
  recommendations: string | null;
  status: MentoringStatus;
}

interface MentoringResponse {
  data: Mentoring;
}

export default function EditMentoringPage() {
  const router = useRouter();

  const [mentoring, setMentoring] = useState<Mentoring | null>(null);
  const [userName, setUserName] = useState("Pendamping UMKM");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    mentoring_date: "",
    method: "offline" as MentoringMethod,
    topic: "",
    notes: "",
    recommendations: "",
    status: "scheduled" as MentoringStatus,
  });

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
        const mentoringId = pathParts[pathParts.length - 2];

        const umkmId = sessionStorage.getItem(
          "selected_mentoring_umkm_id"
        );

        if (!mentoringId || !umkmId) {
          throw new Error(
            "Data pendampingan tidak ditemukan. Silakan kembali ke daftar pendampingan."
          );
        }

        const response = await apiFetch<MentoringResponse>(
          `/umkms/${umkmId}/mentorings/${mentoringId}`,
          { token }
        );

        const data = response.data;

        setMentoring(data);

        setForm({
          mentoring_date: data.mentoring_date
            ? data.mentoring_date.substring(0, 10)
            : "",
          method: data.method,
          topic: data.topic || "",
          notes: data.notes || "",
          recommendations: data.recommendations || "",
          status: data.status,
        });
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Gagal mengambil data pendampingan."
        );
      } finally {
        setLoading(false);
      }
    };

    loadDetail();
  }, [router]);

  const handleChange = (
    field: keyof typeof form,
    value: string
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!mentoring) return;

    try {
      setSaving(true);
      setError("");

      const token = localStorage.getItem("token");

      if (!token) {
        router.push("/login");
        return;
      }

      const umkmId = sessionStorage.getItem(
        "selected_mentoring_umkm_id"
      );

      if (!umkmId) {
        throw new Error("ID UMKM tidak ditemukan.");
      }

      await apiFetch(
        `/umkms/${umkmId}/mentorings/${mentoring.id}`,
        {
          method: "PUT",
          token,
          body: JSON.stringify({
            mentoring_date: form.mentoring_date,
            method: form.method,
            topic: form.topic,
            notes: form.notes || null,
            recommendations: form.recommendations || null,
            status: form.status,
          }),
        }
      );

      alert("Data pendampingan berhasil diperbarui.");

      router.push(`/pendamping/mentorings/${mentoring.id}`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal memperbarui pendampingan."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout role="pendamping" userName={userName}>
      <div className="flex min-h-[300px] items-center justify-center">
        <RefreshCw className="mr-2 animate-spin" />
        Memuat data pendampingan...
      </div>
      </DashboardLayout>
    );
  }

  if (!mentoring) {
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
      <div>
        <Link
          href={`/pendamping/mentorings/${mentoring.id}`}
          className="mb-3 inline-flex items-center gap-2 text-sm text-gray-500 hover:text-teal-700"
        >
          <ArrowLeft size={17} />
          Kembali ke Detail Pendampingan
        </Link>

        <h1 className="text-2xl font-bold text-gray-800">
          Edit Pendampingan
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          Perbarui informasi kegiatan pendampingan UMKM.
        </p>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="mentoring-form-surface space-y-6 rounded-2xl border bg-white p-6 shadow-sm"
      >
        <div>
          <label className="mb-2 block text-sm font-medium text-gray-900">
            Tanggal Pendampingan
          </label>

          <input
            type="date"
            value={form.mentoring_date}
            onChange={(e) =>
              handleChange("mentoring_date", e.target.value)
            }
            required
            className="w-full rounded-xl border border-gray-200 px-4 py-3 text-black placeholder:text-gray-400 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-gray-900">
            Metode Pendampingan
          </label>

          <select
            value={form.method}
            onChange={(e) =>
              handleChange("method", e.target.value)
            }
            required
            className="w-full rounded-xl border border-gray-200 px-4 py-3 text-black placeholder:text-gray-400 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
          >
            <option value="offline">Offline</option>
            <option value="online">Online</option>
          </select>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-gray-900">
            Topik Pembahasan
          </label>

          <input
            type="text"
            value={form.topic}
            onChange={(e) =>
              handleChange("topic", e.target.value)
            }
            required
            maxLength={255}
            placeholder="Masukkan topik pendampingan"
            className="w-full rounded-xl border border-gray-200 px-4 py-3 text-black placeholder:text-gray-400 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-gray-900">
            Catatan Pendampingan
          </label>

          <textarea
            value={form.notes}
            onChange={(e) =>
              handleChange("notes", e.target.value)
            }
            rows={4}
            placeholder="Masukkan catatan pendampingan"
            className="w-full rounded-xl border border-gray-200 px-4 py-3 text-black placeholder:text-gray-400 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-gray-900">
            Rekomendasi
          </label>

          <textarea
            value={form.recommendations}
            onChange={(e) =>
              handleChange("recommendations", e.target.value)
            }
            rows={4}
            placeholder="Masukkan rekomendasi untuk UMKM"
            className="w-full rounded-xl border border-gray-200 px-4 py-3 text-black placeholder:text-gray-400 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-gray-900">
            Status Pendampingan
          </label>

          <select
            value={form.status}
            onChange={(e) =>
              handleChange("status", e.target.value)
            }
            required
            className="w-full rounded-xl border border-gray-200 px-4 py-3 text-black placeholder:text-gray-400 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
          >
            <option value="scheduled">Terjadwal</option>
            <option value="completed">Selesai</option>
            <option value="cancelled">Dibatalkan</option>
          </select>
        </div>

        <div className="flex flex-wrap justify-end gap-3 border-t pt-5">
          <Link
            href={`/pendamping/mentorings/${mentoring.id}`}
            className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-900 transition hover:border-gray-300 hover:bg-gray-50"
          >
            Batal
          </Link>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-800 px-5 py-3 text-sm font-semibold text-white shadow-sm shadow-teal-950/10 transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? (
              <>
                <RefreshCw size={17} className="animate-spin" />
                Menyimpan...
              </>
            ) : (
              <>
                <Save size={17} />
                Simpan Perubahan
              </>
            )}
          </button>
        </div>
      </form>
    </div>
    </DashboardLayout>
  );
}
