"use client";

import { useEffect, useState } from "react";
import { BadgeCheck, Building2, MapPin, Pencil, Phone, Save, ShieldCheck, Timer, X } from "lucide-react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { apiFetch } from "@/utils/api";

type Category = { id: number; name: string };
type Umkm = {
  id: number; business_code: string; business_name: string; description?: string;
  business_phone?: string; address?: string; province?: string; regency?: string;
  district?: string; village?: string; business_scale?: string; capital?: number | string;
  status: string; rejection_reason?: string; created_at: string; category?: Category;
};
type BusinessForm = {
  business_name: string; business_category_id: string; description: string;
  business_phone: string; address: string; province: string; regency: string;
  district: string; village: string; business_scale: string; capital: string;
};
const emptyForm: BusinessForm = { business_name: "", business_category_id: "", description: "", business_phone: "", address: "", province: "", regency: "", district: "", village: "", business_scale: "mikro", capital: "" };
const statusLabels: Record<string, string> = { verified: "Terverifikasi", pending: "Menunggu verifikasi", rejected: "Perlu perbaikan" };

export default function BusinessPage() {
  const [userName, setUserName] = useState("Pelaku UMKM");
  const [items, setItems] = useState<Umkm[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [editing, setEditing] = useState<number | null>(null);
  const [form, setForm] = useState<BusinessForm>(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadBusinesses() {
    const token = localStorage.getItem("token");
    if (!token) { setError("Silakan masuk kembali untuk melihat data usaha."); setLoading(false); return; }
    try {
      const response = await apiFetch<{ data: Umkm[] }>("/umkms", { token });
      setItems(response.data || []);
    } catch (e) { setError(e instanceof Error ? e.message : "Gagal memuat usaha."); }
    finally { setLoading(false); }
  }

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem("user") || "{}");
    setUserName(user.name || "Pelaku UMKM");
    void loadBusinesses();
  }, []);

  async function startEdit(item: Umkm) {
    setError(""); setSuccess("");
    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("Sesi masuk tidak ditemukan.");
      const response = await apiFetch<{ data: Category[] }>("/categories", { token });
      const availableCategories = response.data || [];
      if (item.category && !availableCategories.some((category) => category.id === item.category?.id)) {
        availableCategories.unshift(item.category);
      }
      setCategories(availableCategories);
      setForm({
        business_name: item.business_name,
        business_category_id: String(item.category?.id || ""),
        description: item.description || "", business_phone: item.business_phone || "",
        address: item.address || "", province: item.province || "", regency: item.regency || "",
        district: item.district || "", village: item.village || "",
        business_scale: item.business_scale || "mikro", capital: item.capital == null ? "" : String(item.capital),
      });
      setEditing(item.id);
    } catch (e) { setError(e instanceof Error ? e.message : "Kategori usaha gagal dimuat."); }
  }

  async function resubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const token = localStorage.getItem("token");
    if (!token || editing === null) return;
    setSaving(true); setError(""); setSuccess("");
    try {
      const response = await apiFetch<{ message: string; data: Umkm }>(`/umkms/${editing}`, {
        method: "PATCH", token,
        body: JSON.stringify({ ...form, business_category_id: Number(form.business_category_id), capital: form.capital ? Number(form.capital) : null }),
      });
      setItems((current) => current.map((item) => item.id === editing ? response.data : item));
      setEditing(null); setSuccess("Perbaikan berhasil dikirim. Admin akan menerima notifikasi untuk meninjau pengajuan ini.");
    } catch (e) { setError(e instanceof Error ? e.message : "Pengajuan gagal dikirim kembali."); }
    finally { setSaving(false); }
  }

  const setField = (field: keyof BusinessForm, value: string) => setForm((current) => ({ ...current, [field]: value }));

  return (
    <DashboardLayout role="pelaku_umkm" userName={userName}>
      <div className="mb-7"><p className="mb-2 text-xs font-semibold uppercase tracking-[.16em] text-teal-700">Profil bisnis</p><h1 className="text-2xl font-bold tracking-tight text-gray-900">Data usaha</h1><p className="mt-1 text-sm text-gray-500">Informasi usaha, status verifikasi, dan pendampingan Anda.</p></div>
      {error && <p className="mb-4 rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{error}</p>}
      {success && <p className="mb-4 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">{success}</p>}
      {loading ? <div className="rounded-2xl bg-white p-10 text-center text-sm text-gray-500">Memuat data usaha…</div> : items.length === 0 ? <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center"><Building2 className="mx-auto text-teal-700"/><h2 className="mt-3 font-semibold text-gray-900">Belum ada data usaha</h2><p className="mt-1 text-sm text-gray-500">Data usaha belum terhubung dengan akun ini.</p></div> : <div className="grid gap-5 lg:grid-cols-2">
        {items.map((item) => <article key={item.id} className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
          <div className="bg-gradient-to-r from-[#154e47] to-[#168477] p-6 text-white"><div className="flex items-start justify-between gap-4"><div className="flex items-center gap-3"><div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15"><Building2/></div><div><p className="text-xs text-white/65">{item.business_code}</p><h2 className="mt-1 text-lg font-semibold">{item.business_name}</h2></div></div><span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium"><BadgeCheck size={14}/>{statusLabels[item.status] || item.status}</span></div><p className="mt-5 text-sm leading-6 text-white/75">{item.description || "Belum ada deskripsi usaha."}</p></div>
          <div className="grid gap-4 p-6 sm:grid-cols-2"><Info icon={Building2} label="Kategori" value={item.category?.name || "Belum tersedia"}/><Info icon={ShieldCheck} label="Skala usaha" value={item.business_scale || "Belum diisi"}/><Info icon={MapPin} label="Lokasi" value={[item.village,item.district,item.regency,item.province].filter(Boolean).join(", ") || item.address || "Belum diisi"}/><Info icon={Phone} label="Telepon usaha" value={item.business_phone || "Belum diisi"}/><Info icon={Timer} label="Diajukan pada" value={new Date(item.created_at).toLocaleDateString("id-ID",{day:"numeric",month:"long",year:"numeric"})}/>{item.capital != null && <Info icon={Building2} label="Modal usaha" value={new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(Number(item.capital))}/>}</div>
          {item.status === "pending" && <div className="mx-6 mb-6 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">Pengajuan sedang ditinjau. Status akan diperbarui melalui notifikasi.</div>}
          {item.status === "rejected" && <div className="mx-6 mb-6 rounded-xl border border-rose-100 bg-rose-50 p-4 text-sm text-rose-900"><p className="font-semibold">Perlu diperbaiki sebelum diajukan kembali</p><p className="mt-1 leading-6">{item.rejection_reason || "Admin meminta perbaikan pada data usaha."}</p><button onClick={() => void startEdit(item)} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-rose-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-800"><Pencil size={16}/> Perbaiki & ajukan kembali</button></div>}
          {editing === item.id && <form onSubmit={(event) => void resubmit(event)} className="mx-5 mb-5 rounded-2xl border border-teal-100 bg-teal-50/40 p-5">
            <div className="mb-4 flex items-start justify-between gap-3"><div><h3 className="font-semibold text-gray-900">Perbaiki data pengajuan</h3><p className="mt-1 text-xs leading-5 text-gray-500">Setelah dikirim, status kembali menjadi menunggu verifikasi dan admin menerima notifikasi.</p></div><button type="button" onClick={() => setEditing(null)} className="rounded-lg p-1.5 text-gray-400 hover:bg-white" aria-label="Tutup form"><X size={17}/></button></div>
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Nama usaha" value={form.business_name} onChange={(v)=>setField("business_name",v)} required/>
              <label className="text-xs font-medium text-gray-600">Kategori usaha<select required value={form.business_category_id} onChange={(e)=>setField("business_category_id",e.target.value)} className="mt-1.5 w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm"> <option value="">Pilih kategori</option>{categories.map((category)=><option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
              <label className="text-xs font-medium text-gray-600 sm:col-span-2">Deskripsi<textarea value={form.description} onChange={(e)=>setField("description",e.target.value)} rows={2} className="mt-1.5 w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm"/></label>
              <FormField label="Telepon" value={form.business_phone} onChange={(v)=>setField("business_phone",v)}/>
              <label className="text-xs font-medium text-gray-600">Skala usaha<select value={form.business_scale} onChange={(e)=>setField("business_scale",e.target.value)} className="mt-1.5 w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm"><option value="mikro">Mikro</option><option value="kecil">Kecil</option><option value="menengah">Menengah</option></select></label>
              <FormField label="Modal (Rp)" type="number" value={form.capital} onChange={(v)=>setField("capital",v)}/>
              <FormField label="Alamat lengkap" value={form.address} onChange={(v)=>setField("address",v)} required/>
              <FormField label="Provinsi" value={form.province} onChange={(v)=>setField("province",v)}/><FormField label="Kabupaten / kota" value={form.regency} onChange={(v)=>setField("regency",v)}/><FormField label="Kecamatan" value={form.district} onChange={(v)=>setField("district",v)}/><FormField label="Desa / kelurahan" value={form.village} onChange={(v)=>setField("village",v)}/>
            </div>
            <button disabled={saving} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-800 px-4 py-3 text-sm font-semibold text-white hover:bg-teal-900 disabled:opacity-60"><Save size={16}/>{saving ? "Mengirim pengajuan…" : "Kirim kembali untuk verifikasi"}</button>
          </form>}
        </article>)}
      </div>}
    </DashboardLayout>
  );
}

function Info({icon:Icon,label,value}:{icon:React.ElementType;label:string;value:string}) { return <div className="flex gap-3"><div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-teal-700"><Icon size={17}/></div><div className="min-w-0"><p className="text-[11px] font-medium uppercase tracking-wide text-gray-400">{label}</p><p className="mt-1 break-words text-sm font-medium text-gray-800">{value}</p></div></div>; }
function FormField({label,value,onChange,type="text",required=false}:{label:string;value:string;onChange:(value:string)=>void;type?:string;required?:boolean}) { return <label className="text-xs font-medium text-gray-600">{label}<input type={type} required={required} min={type==="number"?"0":undefined} value={value} onChange={(e)=>onChange(e.target.value)} className="mt-1.5 w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm"/></label>; }
