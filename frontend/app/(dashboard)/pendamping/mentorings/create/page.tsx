
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  Store,
  Video,
  Users,
  FileText,
  Save,
  RefreshCw,
} from "lucide-react";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { apiFetch } from "@/utils/api";

interface Umkm {
  id: number;
  business_name: string;
  business_code: string;
}

interface UmkmResponse {
  data: Umkm[];
}

export default function CreateMentoringPage() {
  const router = useRouter();

  const [userName, setUserName] = useState("Pendamping UMKM");
  const [umkms, setUmkms] = useState<Umkm[]>([]);

  const [umkmId, setUmkmId] = useState("");
  const [mentoringDate, setMentoringDate] = useState("");
  const [method, setMethod] = useState<"offline" | "online">("offline");
  const [topic, setTopic] = useState("");
  const [notes, setNotes] = useState("");
  const [recommendations, setRecommendations] = useState("");

  const [loadingUmkm, setLoadingUmkm] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // ==============================
  // AMBIL DATA UMKM BINAAN
  // ==============================

  async function fetchUmkms() {
    setLoadingUmkm(true);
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
      setLoadingUmkm(false);
    }
  }

  useEffect(() => {
    fetchUmkms();
  }, []);

  // ==============================
  // SIMPAN PENDAMPINGAN
  // ==============================

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (!umkmId) {
      setError("Silakan pilih UMKM binaan.");
      return;
    }

    if (!mentoringDate) {
      setError("Tanggal pendampingan wajib diisi.");
      return;
    }

    if (!topic.trim()) {
      setError("Topik pendampingan wajib diisi.");
      return;
    }

    setSubmitting(true);

    try {
      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("Silakan login terlebih dahulu.");
      }

      await apiFetch(
        `/umkms/${umkmId}/mentorings`,
        {
          method: "POST",
          token,
          body: JSON.stringify({
            mentoring_date: mentoringDate,
            method,
            topic: topic.trim(),
            notes: notes.trim() || null,
            recommendations: recommendations.trim() || null,
            status: "scheduled",
          }),
        }
      );

      alert("Jadwal pendampingan berhasil ditambahkan.");

      router.push("/pendamping/mentorings");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal menyimpan jadwal pendampingan."
      );
    } finally {
      setSubmitting(false);
    }
  }

  // ==============================
  // TAMPILAN
  // ==============================

  return (
    <DashboardLayout role="pendamping" userName={userName}>
      <div className="mx-auto max-w-4xl space-y-6">

        {/* HEADER */}
        <div>
          <button
            onClick={() => router.push("/pendamping/mentorings")}
            className="mb-3 inline-flex items-center gap-2 text-sm text-gray-500 hover:text-teal-700"
          >
            <ArrowLeft size={17} />
            Kembali ke Pendampingan
          </button>

          <h1 className="text-2xl font-bold text-gray-800">
            Tambah Pendampingan
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Buat jadwal pendampingan baru untuk UMKM binaan Anda.
          </p>
        </div>

        {/* FORM */}
        <form onSubmit={handleSubmit} className="mentoring-form-surface space-y-6">

          <div className="rounded-2xl border border-gray-100 bg-white shadow-sm">

            <div className="border-b border-gray-100 p-6">
              <h2 className="font-semibold text-gray-800">
                Informasi Pendampingan
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Lengkapi informasi jadwal pendampingan.
              </p>
            </div>

            <div className="space-y-5 p-6">

              {/* PILIH UMKM */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  UMKM Binaan <span className="text-red-500">*</span>
                </label>

                <div className="relative">
                  <Store
                    size={18}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  />

                  <select
                    value={umkmId}
                    onChange={(e) => setUmkmId(e.target.value)}
                    disabled={loadingUmkm || submitting}
                    required
                    className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-10 pr-4 text-sm text-black outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100 disabled:bg-gray-50"
                  >
                    <option value="">
                      {loadingUmkm
                        ? "Memuat UMKM binaan..."
                        : "Pilih UMKM binaan"}
                    </option>

                    {umkms.map((umkm) => (
                      <option key={umkm.id} value={umkm.id}>
                        {umkm.business_name} ({umkm.business_code})
                      </option>
                    ))}
                  </select>
                </div>

                {!loadingUmkm && umkms.length === 0 && !error && (
                  <p className="mt-2 text-xs text-amber-600">
                    Belum ada UMKM binaan yang tersedia.
                  </p>
                )}
              </div>

              {/* TANGGAL */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Tanggal Pendampingan{" "}
                  <span className="text-red-500">*</span>
                </label>

                <div className="relative">
                  <CalendarDays
                    size={18}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  />

                  <input
                    type="date"
                    value={mentoringDate}
                    onChange={(e) => setMentoringDate(e.target.value)}
                    required
                    disabled={submitting}
                    className="w-full rounded-xl border border-gray-200 py-3 pl-10 pr-4 text-sm text-black outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                  />
                </div>
              </div>

              {/* METODE */}
              <div>
                <label className="mb-3 block text-sm font-medium text-gray-700">
                  Metode Pendampingan{" "}
                  <span className="text-red-500">*</span>
                </label>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setMethod("offline")}
                    className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${
                      method === "offline"
                        ? "border-teal-600 bg-teal-50 ring-1 ring-teal-600"
                        : "border-gray-200 hover:bg-gray-50"
                    }`}
                  >
                    <div className="rounded-lg bg-teal-100 p-3 text-teal-700">
                      <Users size={22} />
                    </div>

                    <div>
                      <p className="font-semibold text-gray-800">
                        Tatap Muka
                      </p>
                      <p className="text-xs text-gray-500">
                        Pendampingan secara langsung
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setMethod("online")}
                    className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${
                      method === "online"
                        ? "border-teal-600 bg-teal-50 ring-1 ring-teal-600"
                        : "border-gray-200 hover:bg-gray-50"
                    }`}
                  >
                    <div className="rounded-lg bg-blue-100 p-3 text-blue-700">
                      <Video size={22} />
                    </div>

                    <div>
                      <p className="font-semibold text-gray-800">
                        Online
                      </p>
                      <p className="text-xs text-gray-500">
                        Pendampingan secara daring
                      </p>
                    </div>
                  </button>

                </div>
              </div>

              {/* TOPIK */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Topik Pendampingan{" "}
                  <span className="text-red-500">*</span>
                </label>

                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  maxLength={255}
                  required
                  disabled={submitting}
                  placeholder="Contoh: Pengelolaan keuangan usaha"
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm text-black placeholder:text-gray-400 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                />

                <p className="mt-1 text-right text-xs text-gray-400">
                  {topic.length}/255 karakter
                </p>
              </div>

              {/* CATATAN */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Catatan Pendampingan
                </label>

                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={4}
                  disabled={submitting}
                  placeholder="Tuliskan catatan atau hasil pembahasan pendampingan..."
                  className="w-full resize-y rounded-xl border border-gray-200 px-4 py-3 text-sm text-black placeholder:text-gray-400 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                />
              </div>

              {/* REKOMENDASI */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Rekomendasi
                </label>

                <textarea
                  value={recommendations}
                  onChange={(e) => setRecommendations(e.target.value)}
                  rows={4}
                  disabled={submitting}
                  placeholder="Tuliskan rekomendasi untuk pengembangan usaha..."
                  className="w-full resize-y rounded-xl border border-gray-200 px-4 py-3 text-sm text-black placeholder:text-gray-400 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                />
              </div>

              {/* STATUS */}
              <div className="rounded-xl bg-blue-50 p-4">
                <p className="text-sm font-medium text-blue-800">
                  Status awal: Terjadwal
                </p>

                <p className="mt-1 text-xs text-blue-600">
                  Jadwal yang baru dibuat otomatis memiliki status Terjadwal.
                </p>
              </div>

            </div>
          </div>

          {/* ERROR */}
          {error && (
            <div className="rounded-xl border border-red-100 bg-red-50 p-4">
              <p className="text-sm font-medium text-red-700">
                {error}
              </p>
            </div>
          )}

          {/* ACTIONS */}
          <div className="flex flex-col-reverse justify-end gap-3 sm:flex-row">

            <button
              type="button"
              onClick={() => router.push("/pendamping/mentorings")}
              disabled={submitting}
              className="rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              Batal
            </button>

            <button
              type="submit"
              disabled={submitting || loadingUmkm || umkms.length === 0}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-6 py-3 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <RefreshCw size={17} className="animate-spin" />
                  Menyimpan...
                </>
              ) : (
                <>
                  <Save size={17} />
                  Simpan Pendampingan
                </>
              )}
            </button>

          </div>

        </form>
      </div>
    </DashboardLayout>
  );
}
