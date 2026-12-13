"use client";

import { useCallback, useEffect, useState } from "react";
import { Package, Plus, Search, Trash2, X } from "lucide-react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { apiFetch } from "@/utils/api";

type Umkm = { id: number; business_name: string; status: string };
type Product = { id: number; name: string; description?: string; unit: string; price: number; stock: number; is_active: boolean };
type Collection<T> = { data: T[]; meta?: { last_page: number } };
const money = (value: number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value || 0);

export default function ProductsPage() {
  const [name, setName] = useState("Pelaku UMKM");
  const [umkm, setUmkm] = useState<Umkm | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [modal, setModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ name: "", description: "", unit: "pcs", price: "", stock: "" });
  const token = typeof window === "undefined" ? null : localStorage.getItem("token");

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true); setError("");
    try {
      const users = JSON.parse(localStorage.getItem("user") || "{}"); setName(users.name || "Pelaku UMKM");
      const businesses = await apiFetch<Collection<Umkm>>("/umkms", { token });
      const active = (businesses.data || []).find((item) => item.status === "verified"); setUmkm(active || null);
      if (active) { const result = await apiFetch<Collection<Product>>(`/umkms/${active.id}/products?page=${page}`, { token }); setProducts(result.data || []); setLastPage(result.meta?.last_page || 1); }
      else { setProducts([]); setLastPage(1); }
    } catch (e) { setError(e instanceof Error ? e.message : "Gagal memuat produk."); }
    finally { setLoading(false); }
  }, [token, page]);
  useEffect(() => { void load(); }, [load]);

  async function save(e: React.FormEvent) {
    e.preventDefault(); if (!umkm || !token) return;
    setSaving(true); setError("");
    try {
      await apiFetch(`/umkms/${umkm.id}/products`, { method: "POST", token, body: JSON.stringify({ ...form, price: Number(form.price), stock: Number(form.stock) }) });
      setForm({ name: "", description: "", unit: "pcs", price: "", stock: "" }); setModal(false); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Produk gagal disimpan."); }
    finally { setSaving(false); }
  }
  async function remove(product: Product) {
    if (!umkm || !token || !window.confirm(`Hapus produk ${product.name}?`)) return;
    try { await apiFetch(`/umkms/${umkm.id}/products/${product.id}`, { method: "DELETE", token }); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Produk gagal dihapus."); }
  }
  const filtered = products.filter((item) => item.name.toLowerCase().includes(query.toLowerCase()));

  return <DashboardLayout role="pelaku_umkm" userName={name}>
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><p className="mb-2 text-xs font-semibold uppercase tracking-[.16em] text-teal-700">Katalog usaha</p><h1 className="text-2xl font-bold tracking-tight text-gray-900">Produk</h1><p className="mt-1 text-sm text-gray-500">Kelola katalog, harga, dan ketersediaan produk Anda. Stok otomatis berkurang saat transaksi dicatat.</p></div><button onClick={() => setModal(true)} disabled={!umkm} className="inline-flex items-center gap-2 rounded-xl bg-teal-800 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-teal-900/10 hover:bg-teal-900 disabled:opacity-50"><Plus size={17}/> Tambah produk</button></div>
    {error && <p className="mb-4 rounded-xl border border-rose-100 bg-rose-50 p-4 text-sm text-rose-700">{error}</p>}
    {!loading && !umkm && <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">Belum ada usaha yang terverifikasi. Produk dapat dikelola setelah pengajuan usaha disetujui.</div>}
    {umkm && <><div className="mb-5 grid gap-4 sm:grid-cols-3"><MiniStat label="Produk di halaman ini" value={products.length}/><MiniStat label="Produk aktif" value={products.filter((p)=>p.is_active).length}/><MiniStat label="Stok menipis" value={products.filter((p)=>p.stock <= 5).length}/></div>
      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 p-4 sm:px-6"><div><h2 className="font-semibold text-gray-800">Daftar produk</h2><p className="mt-1 text-xs text-gray-500">{umkm.business_name}</p></div><label className="flex items-center gap-2 rounded-xl border border-gray-200 px-3 py-2 text-sm text-gray-500"><Search size={16}/><input value={query} onChange={(e)=>setQuery(e.target.value)} placeholder="Cari produk" className="w-36 bg-transparent outline-none sm:w-48"/></label></div>
      {loading ? <div className="p-10 text-center text-sm text-gray-500">Memuat daftar produk…</div> : filtered.length === 0 ? <div className="p-12 text-center"><Package className="mx-auto text-teal-700"/><p className="mt-3 font-medium text-gray-800">Belum ada produk di katalog</p><p className="mt-1 text-sm text-gray-500">Tambahkan produk agar transaksi bisa dicatat dengan cepat.</p></div> : <div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left text-sm"><thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500"><tr><th className="px-6 py-3">Produk</th><th className="px-6 py-3">Harga</th><th className="px-6 py-3">Stok</th><th className="px-6 py-3">Status</th><th className="px-6 py-3">Aksi</th></tr></thead><tbody className="divide-y divide-gray-100">{filtered.map((p)=><tr key={p.id} className="hover:bg-emerald-50/30"><td className="px-6 py-4"><p className="font-semibold text-gray-800">{p.name}</p><p className="mt-1 text-xs text-gray-500">{p.description || "Tanpa deskripsi"}</p></td><td className="px-6 py-4 font-medium">{money(Number(p.price))}<span className="text-gray-400"> / {p.unit}</span></td><td className="px-6 py-4">{p.stock} {p.unit}</td><td className="px-6 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-medium ${p.is_active ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-500"}`}>{p.is_active ? "Aktif" : "Nonaktif"}</span></td><td className="px-6 py-4"><button onClick={()=>void remove(p)} aria-label={`Hapus ${p.name}`} className="rounded-lg p-2 text-gray-400 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={16}/></button></td></tr>)}</tbody></table></div>}{lastPage>1&&<div className="flex items-center justify-between border-t border-gray-100 px-5 py-3 text-sm"><span className="text-gray-500">Halaman {page} dari {lastPage}</span><div className="flex gap-2"><button disabled={page<=1||loading} onClick={()=>setPage(page-1)} className="rounded-lg border border-gray-200 px-3 py-1.5 disabled:opacity-40">Sebelumnya</button><button disabled={page>=lastPage||loading} onClick={()=>setPage(page+1)} className="rounded-lg border border-gray-200 px-3 py-1.5 disabled:opacity-40">Berikutnya</button></div></div>}</div></>}
    {modal && <div className="fixed inset-0 z-[60] flex items-center justify-center bg-gray-950/40 p-4 backdrop-blur-sm"><form onSubmit={(e)=>void save(e)} className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl"><div className="mb-5 flex items-center justify-between"><div><h2 className="text-lg font-bold">Tambah produk</h2><p className="text-sm text-gray-500">Isi informasi produk usaha Anda.</p></div><button type="button" onClick={()=>setModal(false)} className="rounded-lg p-2 text-gray-400 hover:bg-gray-100"><X size={19}/></button></div><div className="grid gap-4 sm:grid-cols-2"><Field label="Nama produk" value={form.name} onChange={(v)=>setForm({...form,name:v})} required/><Field label="Satuan" value={form.unit} onChange={(v)=>setForm({...form,unit:v})} required/><Field label="Harga (Rp)" type="number" value={form.price} onChange={(v)=>setForm({...form,price:v})} required/><Field label="Stok" type="number" value={form.stock} onChange={(v)=>setForm({...form,stock:v})} required/><label className="sm:col-span-2 text-sm font-medium text-gray-700">Deskripsi<textarea value={form.description} onChange={(e)=>setForm({...form,description:e.target.value})} rows={3} className="mt-1.5 w-full rounded-xl border border-gray-200 px-3 py-2 outline-none focus:border-teal-600"/></label></div><button disabled={saving} className="mt-6 w-full rounded-xl bg-teal-800 py-3 text-sm font-semibold text-white hover:bg-teal-900 disabled:opacity-60">{saving ? "Menyimpan…" : "Simpan produk"}</button></form></div>}
  </DashboardLayout>;
}
function MiniStat({label,value}:{label:string;value:number}) { return <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"><p className="text-xs font-medium text-gray-500">{label}</p><p className="mt-2 text-2xl font-bold text-gray-900">{value.toLocaleString("id-ID")}</p></div>; }
function Field({label,value,onChange,type="text",required=false}:{label:string;value:string;onChange:(value:string)=>void;type?:string;required?:boolean}) { return <label className="text-sm font-medium text-gray-700">{label}<input type={type} required={required} min={type==="number"?"0":undefined} value={value} onChange={(e)=>onChange(e.target.value)} className="mt-1.5 w-full rounded-xl border border-gray-200 px-3 py-2.5 outline-none focus:border-teal-600"/></label>; }
