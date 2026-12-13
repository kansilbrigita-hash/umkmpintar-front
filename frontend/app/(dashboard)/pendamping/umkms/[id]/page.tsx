
"use client";

import { useEffect, useState, type ElementType } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Store,
  User,
  Tag,
  Hash,
  RefreshCw,
  CalendarDays,
  UserRound,
} from "lucide-react";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { apiFetch } from "@/utils/api";

interface UmkmDetail {
  id: number;
  business_code: string;
  business_name: string;
  status: string;
  owner?: {
    id: number;
    name: string;
  };
  category?: {
    id: number;
    name: string;
  };
  mentor?: {
    id: number;
    name: string;
  };
  created_at?: string;
}

interface UmkmResponse {
  data: UmkmDetail;
}

export default function MentorUmkmDetailPage() {
  const router = useRouter();

  const [umkmId, setUmkmId] = useState("");
  const [umkm, setUmkm] = useState<UmkmDetail | null>(null);
  const [userName, setUserName] = useState("Pendamping UMKM");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Ambil ID dari URL setelah komponen dimuat di browser
  useEffect(() => {
    const segments = window.location.pathname.split("/");
    const id = segments[segments.length - 1];

    setUmkmId(id);

    const user = localStorage.getItem("user");

    if (user) {
      try {
        const parsedUser = JSON.parse(user);
        setUserName(parsedUser.name || "Pendamping UMKM");
      } catch {
        setUserName("Pendamping UMKM");
      }
    }
  }, []);

  async function fetchDetail(id: string) {
    setLoading(true);
    setError("");

    try {
      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("Silakan login terlebih dahulu.");
      }

      const response = await apiFetch<UmkmResponse>(
        `/mentor/umkms/${id}`,
        { token }
      );

      setUmkm(response.data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal mengambil detail UMKM."
      );
    } finally {
      setLoading(false);
    }
  }

  // Ambil detail setelah ID tersedia
  useEffect(() => {
    if (umkmId) {
      fetchDetail(umkmId);
    }
  }, [umkmId]);

  return (
    <DashboardLayout role="pendamping" userName={userName}>
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <button
              onClick={() => router.push("/pendamping/umkms")}
              className="mb-3 inline-flex items-center gap-2 text-sm text-gray-500 hover:text-teal-700"
            >
              <ArrowLeft size={17} />
              Kembali ke UMKM Binaan
            </button>

            <h1 className="text-2xl font-bold text-gray-800">
              Detail UMKM
            </h1>

            <p className="mt-1 text-sm text-gray-500">
              Informasi lengkap UMKM yang menjadi binaan Anda.
            </p>
          </div>

          <button
            onClick={() => umkmId && fetchDetail(umkmId)}
            disabled={loading || !umkmId}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Perbarui Data
          </button>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-gray-100 bg-white p-12 text-center shadow-sm">
            <RefreshCw
              size={30}
              className="mx-auto animate-spin text-teal-600"
            />
            <p className="mt-3 text-sm text-gray-500">
              Memuat detail UMKM...
            </p>
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-100 bg-red-50 p-6">
            <h2 className="font-semibold text-red-700">
              Gagal memuat detail UMKM
            </h2>
            <p className="mt-2 text-sm text-red-600">{error}</p>

            <button
              onClick={() => umkmId && fetchDetail(umkmId)}
              className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
            >
              Coba Lagi
            </button>
          </div>
        ) : umkm ? (
          <>
            <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
                  <Store size={32} />
                </div>

                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-3">
                    <h2 className="text-xl font-bold text-gray-800">
                      {umkm.business_name}
                    </h2>

                    <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
                      Terverifikasi
                    </span>
                  </div>

                  <p className="mt-2 text-sm text-gray-500">
                    Kode UMKM: {umkm.business_code}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-gray-100 bg-white shadow-sm">
              <div className="border-b border-gray-100 p-6">
                <h2 className="font-semibold text-gray-800">
                  Informasi Usaha
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Informasi dasar mengenai UMKM binaan.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-6 p-6 md:grid-cols-2">
                <InfoItem
                  icon={Store}
                  label="Nama Usaha"
                  value={umkm.business_name}
                />

                <InfoItem
                  icon={Hash}
                  label="Kode UMKM"
                  value={umkm.business_code}
                />

                <InfoItem
                  icon={Tag}
                  label="Kategori Usaha"
                  value={umkm.category?.name || "-"}
                />

                <InfoItem
                  icon={User}
                  label="Nama Pemilik"
                  value={umkm.owner?.name || "-"}
                />

                <InfoItem
                  icon={UserRound}
                  label="Pendamping"
                  value={umkm.mentor?.name || userName}
                />

                <InfoItem
                  icon={CalendarDays}
                  label="Tanggal Pendaftaran"
                  value={
                    umkm.created_at
                      ? new Date(umkm.created_at).toLocaleDateString(
                          "id-ID",
                          {
                            day: "numeric",
                            month: "long",
                            year: "numeric",
                          }
                        )
                      : "-"
                  }
                />
              </div>
            </div>

            <button
              onClick={() => router.push("/pendamping/umkms")}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-medium text-white transition hover:bg-teal-800"
            >
              <ArrowLeft size={17} />
              Kembali ke Daftar UMKM
            </button>
          </>
        ) : null}
      </div>
    </DashboardLayout>
  );
}

function InfoItem({
  icon: Icon,
  label,
  value,
}: {
  icon: ElementType;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="rounded-lg bg-gray-50 p-2.5 text-gray-500">
        <Icon size={20} />
      </div>

      <div>
        <p className="text-xs text-gray-500">{label}</p>
        <p className="mt-1 font-medium text-gray-800">{value}</p>
      </div>
    </div>
  );
}
