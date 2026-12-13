
"use client";

import { useEffect, useState } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { apiFetch } from "@/utils/api";
import {
  Search,
  Store,
  ChevronLeft,
  ChevronRight,
  Eye,
  X,
  UserRound,
} from "lucide-react";

interface Umkm {
  id: number;
  business_code: string;
  business_name: string;
  description?: string;
  business_phone?: string;
  address: string;
  province?: string;
  regency?: string;
  district?: string;
  village?: string;
  business_scale: string;
  capital: string;
  status: "pending" | "verified" | "rejected";
  rejection_reason?: string | null;
  verified_at?: string | null;
  owner: {
    name: string;
    email: string;
    phone?: string;
  };
  mentor: {
    id?: number;
    name: string;
    email?: string;
  } | null;
  category: {
    name: string;
  };
}

interface UmkmResponse {
  data: Umkm[];
  meta: {
    current_page: number;
    last_page: number;
    total: number;
  };
}

interface MentorOption {
  id: number;
  name: string;
  email: string;
  is_active: boolean;
  total_umkm_binaan: number;
}

export default function AdminUmkmPage() {
  const [umkms, setUmkms] = useState<Umkm[]>([]);
  const [userName, setUserName] = useState("Administrator");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [selectedUmkm, setSelectedUmkm] = useState<Umkm | null>(null);

  const [actionLoading, setActionLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState("");
  const [actionError, setActionError] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [mentors, setMentors] = useState<MentorOption[]>([]);
  const [selectedMentorId, setSelectedMentorId] = useState("");
  const [mentorLoading, setMentorLoading] = useState(false);

  useEffect(() => {
    if (!selectedUmkm || selectedUmkm.status !== "verified") {
      setMentors([]);
      setSelectedMentorId("");
      return;
    }

    let active = true;
    async function fetchMentors() {
      setMentorLoading(true);
      try {
        const token = localStorage.getItem("token");
        if (!token) throw new Error("Silakan login terlebih dahulu.");
        const response = await apiFetch<{ data: { data: MentorOption[] } }>(
          "/admin/mentors?per_page=100",
          { token }
        );
        if (active) setMentors(response.data.data.filter((mentor) => mentor.is_active));
      } catch (err) {
        if (active) {
          setMentors([]);
          setActionError(true);
          setActionMessage(err instanceof Error ? err.message : "Gagal memuat pendamping.");
        }
      } finally {
        if (active) setMentorLoading(false);
      }
    }
    setSelectedMentorId(selectedUmkm.mentor?.id ? String(selectedUmkm.mentor.id) : "");
    void fetchMentors();
    return () => { active = false; };
  }, [selectedUmkm]);

  useEffect(() => {
    const user = localStorage.getItem("user");

    if (user) {
      setUserName(JSON.parse(user).name);
    }
  }, []);

  useEffect(() => {
    async function fetchUmkms() {
      setLoading(true);
      setError("");

      try {
        const token = localStorage.getItem("token");

        if (!token) {
          throw new Error("Silakan login terlebih dahulu.");
        }

        const response = await apiFetch<UmkmResponse>(
          `/admin/umkms?page=${page}`,
          { token }
        );

        setUmkms(response.data);
        setLastPage(response.meta.last_page);
        setTotal(response.meta.total);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Gagal mengambil data UMKM."
        );
      } finally {
        setLoading(false);
      }
    }

    fetchUmkms();
  }, [page]);

  const filteredUmkms = umkms.filter((umkm) => {
    const keyword = search.toLowerCase();

    const matchesSearch =
      umkm.business_name.toLowerCase().includes(keyword) ||
      umkm.business_code.toLowerCase().includes(keyword) ||
      umkm.owner.name.toLowerCase().includes(keyword);

    const matchesStatus =
      status === "all" || umkm.status === status;

    return matchesSearch && matchesStatus;
  });

  const formatRupiah = (value: string) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(Number(value));

  const formatDate = (value?: string | null) => {
    if (!value) return "-";

    return new Date(value).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  const statusStyle = {
    pending: "bg-amber-100 text-amber-700",
    verified: "bg-green-100 text-green-700",
    rejected: "bg-red-100 text-red-700",
  };

  const statusLabel = {
    pending: "Menunggu",
    verified: "Terverifikasi",
    rejected: "Ditolak",
  };

  // Menyetujui UMKM
  async function handleApprove() {
    if (!selectedUmkm) return;

    const confirmed = window.confirm(
      `Apakah kamu yakin ingin menyetujui UMKM ${selectedUmkm.business_name}?`
    );

    if (!confirmed) return;

    setActionLoading(true);
    setActionMessage("");
    setActionError(false);

    try {
      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("Silakan login terlebih dahulu.");
      }

      await apiFetch(
        `/admin/umkms/${selectedUmkm.id}/approve`,
        {
          method: "PATCH",
          token,
        }
      );

      const updatedUmkm: Umkm = {
        ...selectedUmkm,
        status: "verified",
      };

      setSelectedUmkm(updatedUmkm);

      setUmkms((prev) =>
        prev.map((umkm) =>
          umkm.id === selectedUmkm.id ? updatedUmkm : umkm
        )
      );

      setActionMessage("UMKM berhasil diverifikasi. Pemilik menerima notifikasi status.");
    } catch (err) {
      setActionError(true);
      setActionMessage(
        err instanceof Error
          ? err.message
          : "Gagal menyetujui UMKM."
      );
    } finally {
      setActionLoading(false);
    }
  }

  // Menolak pengajuan UMKM
  async function handleReject() {
    if (!selectedUmkm) return;

    const reason = rejectionReason.trim();

    if (!reason) {
      setActionError(true);
      setActionMessage("Alasan penolakan wajib diisi.");
      return;
    }

    const confirmed = window.confirm(
      `Apakah kamu yakin ingin menolak UMKM ${selectedUmkm.business_name}?`
    );

    if (!confirmed) return;

    setActionLoading(true);
    setActionMessage("");
    setActionError(false);

    try {
      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("Silakan login terlebih dahulu.");
      }

      await apiFetch(
        `/admin/umkms/${selectedUmkm.id}/reject`,
        {
          method: "PATCH",
          token,
          body: JSON.stringify({
            rejection_reason: reason,
          }),
        }
      );

      const updatedUmkm: Umkm = {
        ...selectedUmkm,
        status: "rejected",
        rejection_reason: reason,
        verified_at: null,
      };

      setSelectedUmkm(updatedUmkm);

      setUmkms((prev) =>
        prev.map((umkm) =>
          umkm.id === selectedUmkm.id ? updatedUmkm : umkm
        )
      );

      setActionMessage("Pengajuan ditolak. Catatan perbaikan dikirim kepada pemilik melalui notifikasi.");
      setRejectionReason("");
    } catch (err) {
      setActionError(true);
      setActionMessage(
        err instanceof Error
          ? err.message
          : "Gagal menolak pengajuan UMKM."
      );
    } finally {
      setActionLoading(false);
    }
  }

  async function handleAssignMentor() {
    if (!selectedUmkm || !selectedMentorId) return;
    setActionLoading(true);
    setActionMessage("");
    setActionError(false);
    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("Silakan login terlebih dahulu.");
      const response = await apiFetch<{ data: Umkm }>(
        `/admin/umkms/${selectedUmkm.id}/mentor`,
        {
          method: "PATCH",
          token,
          body: JSON.stringify({ mentor_id: Number(selectedMentorId) }),
        }
      );
      setSelectedUmkm(response.data);
      setUmkms((current) => current.map((item) => item.id === response.data.id ? response.data : item));
      setActionMessage("Pendamping berhasil ditetapkan untuk UMKM ini.");
    } catch (err) {
      setActionError(true);
      setActionMessage(err instanceof Error ? err.message : "Gagal menetapkan pendamping.");
    } finally {
      setActionLoading(false);
    }
  }

  function openDetail(umkm: Umkm) {
    setSelectedUmkm(umkm);
    setActionMessage("");
    setActionError(false);
    setRejectionReason("");
    setSelectedMentorId("");
  }

  return (
    <DashboardLayout role="admin" userName={userName}>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800">
          Data UMKM
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Kelola dan pantau seluruh UMKM yang terdaftar.
        </p>
      </div>

      <div className="mb-5 rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-teal-100 p-3 text-teal-700">
            <Store size={24} />
          </div>
          <div>
            <p className="text-sm text-gray-500">
              Total UMKM Terdaftar
            </p>
            <p className="text-2xl font-bold text-gray-800">
              {total.toLocaleString("id-ID")}
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
        <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <h2 className="font-semibold text-gray-800">
            Daftar UMKM
          </h2>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="text"
                placeholder="Cari nama, kode, pemilik..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-lg border border-gray-200 py-2 pl-10 pr-3 text-sm outline-none focus:border-teal-600 sm:w-64"
              />
            </div>

            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-teal-600"
            >
              <option value="all">Semua Status</option>
              <option value="pending">Menunggu</option>
              <option value="verified">Terverifikasi</option>
              <option value="rejected">Ditolak</option>
            </select>
          </div>
        </div>

        {loading ? (
          <p className="py-10 text-center text-sm text-gray-500">
            Memuat data UMKM...
          </p>
        ) : error ? (
          <p className="rounded-lg bg-red-50 p-4 text-sm text-red-600">
            {error}
          </p>
        ) : filteredUmkms.length === 0 ? (
          <p className="py-10 text-center text-sm text-gray-500">
            Tidak ada data UMKM yang sesuai.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="px-4 py-3">Nama UMKM</th>
                  <th className="px-4 py-3">Pemilik</th>
                  <th className="px-4 py-3">Kategori</th>
                  <th className="px-4 py-3">Skala</th>
                  <th className="px-4 py-3">Modal</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-center">Aksi</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {filteredUmkms.map((umkm) => (
                  <tr key={umkm.id} className="hover:bg-gray-50">
                    <td className="px-4 py-4">
                      <p className="font-semibold text-gray-800">
                        {umkm.business_name}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {umkm.business_code}
                      </p>
                    </td>

                    <td className="px-4 py-4">
                      <p className="text-gray-800">
                        {umkm.owner.name}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {umkm.owner.email}
                      </p>
                    </td>

                    <td className="px-4 py-4 text-gray-700">
                      {umkm.category.name}
                    </td>

                    <td className="px-4 py-4 capitalize text-gray-700">
                      {umkm.business_scale}
                    </td>

                    <td className="px-4 py-4 text-gray-700">
                      {formatRupiah(umkm.capital)}
                    </td>

                    <td className="px-4 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${statusStyle[umkm.status]}`}
                      >
                        {statusLabel[umkm.status]}
                      </span>
                    </td>

                    <td className="px-4 py-4 text-center">
                      <button
                        onClick={() => openDetail(umkm)}
                        className="inline-flex items-center gap-2 rounded-lg bg-teal-50 px-3 py-2 text-xs font-medium text-teal-700 hover:bg-teal-100"
                      >
                        <Eye size={15} />
                        Detail
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-5 flex items-center justify-between border-t border-gray-100 pt-4">
          <p className="text-xs text-gray-500">
            Halaman {page} dari {lastPage}
          </p>

          <div className="flex gap-2">
            <button
              disabled={page <= 1 || loading}
              onClick={() => setPage((prev) => prev - 1)}
              className="rounded-lg border p-2 text-gray-600 hover:bg-gray-50 disabled:opacity-40"
              aria-label="Halaman sebelumnya"
            >
              <ChevronLeft size={18} />
            </button>

            <button
              disabled={page >= lastPage || loading}
              onClick={() => setPage((prev) => prev + 1)}
              className="rounded-lg border p-2 text-gray-600 hover:bg-gray-50 disabled:opacity-40"
              aria-label="Halaman berikutnya"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>

      {selectedUmkm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-3 backdrop-blur-sm sm:p-5">
          <div className="flex max-h-[min(92vh,900px)] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-white/70 bg-white shadow-2xl shadow-slate-950/20">
            <div className="flex shrink-0 items-center justify-between border-b border-gray-100 px-5 py-4 sm:px-6">
              <div>
                <h2 className="text-lg font-bold text-gray-800">
                  Detail UMKM
                </h2>
                <p className="text-sm text-gray-500">
                  Informasi lengkap usaha terdaftar
                </p>
              </div>

              <button
                onClick={() => setSelectedUmkm(null)}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                aria-label="Tutup detail"
              >
                  <X size={17} />
              </button>
            </div>

            <div className="grid min-h-0 gap-3 overflow-y-auto p-4 sm:grid-cols-2 sm:p-5">
              {actionMessage && (
                <p
                  className={`sm:col-span-2 rounded-xl border p-3 text-sm ${
                    actionError
                      ? "border-red-100 bg-red-50 text-red-700"
                      : "border-teal-100 bg-teal-50 text-teal-700"
                  }`}
                >
                  {actionMessage}
                </p>
              )}

              <section className="rounded-2xl border border-gray-100 bg-gray-50/70 p-4">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-gray-800">Informasi Usaha</h3>
                  <span
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusStyle[selectedUmkm.status]}`}
                  >
                    {statusLabel[selectedUmkm.status]}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                  <DetailItem label="Nama UMKM" value={selectedUmkm.business_name} />
                  <DetailItem label="Kode UMKM" value={selectedUmkm.business_code} />
                  <DetailItem label="Kategori" value={selectedUmkm.category.name} />
                  <DetailItem label="Skala Usaha" value={selectedUmkm.business_scale} />
                  <DetailItem label="Modal Usaha" value={formatRupiah(selectedUmkm.capital)} />
                  <DetailItem label="Telepon Usaha" value={selectedUmkm.business_phone || "-"} />
                  <div className="col-span-2"><DetailItem label="Deskripsi" value={selectedUmkm.description || "-"} /></div>
                </div>
              </section>

              <section className="rounded-2xl border border-gray-100 bg-gray-50/70 p-4">
                <h3 className="mb-3 text-sm font-semibold text-gray-800">Alamat Usaha</h3>
                <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                  <DetailItem label="Alamat" value={selectedUmkm.address} />
                  <DetailItem label="Desa/Kelurahan" value={selectedUmkm.village || "-"} />
                  <DetailItem label="Kecamatan" value={selectedUmkm.district || "-"} />
                  <DetailItem label="Kabupaten" value={selectedUmkm.regency || "-"} />
                  <DetailItem label="Provinsi" value={selectedUmkm.province || "-"} />
                </div>
              </section>

              <section className="rounded-2xl border border-gray-100 bg-gray-50/70 p-4">
                <h3 className="mb-3 text-sm font-semibold text-gray-800">Informasi Pemilik</h3>
                <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                  <DetailItem label="Nama Pemilik" value={selectedUmkm.owner.name} />
                  <DetailItem label="Email" value={selectedUmkm.owner.email} />
                  <DetailItem label="Nomor Telepon" value={selectedUmkm.owner.phone || "-"} />
                </div>
              </section>

              <section className="rounded-2xl border border-teal-100 bg-teal-50/45 p-4">
                <div className="mb-3 flex items-center gap-2"><UserRound size={16} className="text-teal-700"/><h3 className="text-sm font-semibold text-gray-800">Pendamping UMKM</h3></div>
                {selectedUmkm.status === "verified" ? (
                  <>
                    {selectedUmkm.mentor && <div className="mb-3 grid grid-cols-2 gap-x-4 gap-y-2"><DetailItem label="Saat ini" value={selectedUmkm.mentor.name}/><DetailItem label="Email" value={selectedUmkm.mentor.email || "-"}/></div>}
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <select value={selectedMentorId} onChange={(event) => setSelectedMentorId(event.target.value)} disabled={mentorLoading || actionLoading} className="min-w-0 flex-1 rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-700 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100">
                        <option value="">{mentorLoading ? "Memuat pendamping..." : "Pilih pendamping aktif"}</option>
                        {mentors.map((mentor) => <option key={mentor.id} value={mentor.id}>{mentor.name} · {mentor.total_umkm_binaan} UMKM binaan</option>)}
                      </select>
                      <button onClick={() => void handleAssignMentor()} disabled={!selectedMentorId || mentorLoading || actionLoading} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-teal-800 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-900 disabled:cursor-not-allowed disabled:opacity-50">
                        <UserRound size={15}/>{actionLoading ? "Menyimpan..." : selectedUmkm.mentor ? "Ganti pendamping" : "Tetapkan"}
                      </button>
                    </div>
                    {!mentorLoading && mentors.length === 0 && <p className="mt-2 text-xs text-amber-700">Belum ada pendamping aktif yang tersedia.</p>}
                  </>
                ) : <p className="text-sm leading-5 text-gray-600">Pendamping dapat ditetapkan setelah usaha ini terverifikasi.</p>}
              </section>

              {/* Form alasan penolakan */}
              {selectedUmkm.status === "pending" && (
                <section className="rounded-2xl border border-rose-100 bg-rose-50/40 p-4 sm:col-span-2">
                  <label htmlFor="rejection_reason" className="mb-2 block text-sm font-semibold text-gray-800">Catatan Penolakan</label>
                  <textarea
                    id="rejection_reason"
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    rows={2}
                    maxLength={1000}
                    placeholder="Tuliskan alasan penolakan yang perlu diperbaiki oleh pemilik UMKM..."
                    className="w-full resize-y rounded-xl border border-gray-200 bg-white p-3 text-sm outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-100"
                  />
                  <div className="mt-2 flex flex-wrap justify-between gap-2 text-xs text-gray-500"><span>Catatan dikirim lewat notifikasi sebagai panduan perbaikan.</span><span>{rejectionReason.length}/1000</span></div>
                </section>
              )}

              {selectedUmkm.status === "rejected" && (
                <section className="rounded-2xl border border-rose-100 bg-rose-50/50 p-4 sm:col-span-2">
                  <h3 className="mb-2 text-sm font-semibold text-gray-800">Alasan Penolakan</h3>
                  <p className="rounded-xl bg-white/80 p-3 text-sm leading-5 text-rose-700">
                    {selectedUmkm.rejection_reason || "Tidak ada keterangan."}
                  </p>
                </section>
              )}
            </div>

            <div className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-gray-100 bg-white px-5 py-3.5 sm:px-6">
              {selectedUmkm.status === "pending" && (
                <>
                  <button
                    onClick={handleReject}
                    disabled={actionLoading}
                    className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
                  >
                    {actionLoading ? "Memproses..." : "Tolak UMKM"}
                  </button>

                  <button
                    onClick={handleApprove}
                    disabled={actionLoading}
                    className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-50"
                  >
                    {actionLoading ? "Memproses..." : "Setujui UMKM"}
                  </button>
                </>
              )}

              <button
                onClick={() => setSelectedUmkm(null)}
                disabled={actionLoading}
                className="rounded-lg bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200 disabled:opacity-50"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}

function DetailItem({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div>
      <p className="text-xs text-gray-500">{label}</p>
      <p className="mt-1 break-words text-sm font-medium text-gray-800">
        {value}
      </p>
    </div>
  );
}
