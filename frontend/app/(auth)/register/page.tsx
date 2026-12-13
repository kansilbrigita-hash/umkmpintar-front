"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Store } from "lucide-react";
import { apiFetch } from "@/utils/api";

interface Category {
  id: number;
  name: string;
  description: string | null;
}

interface CategoryResponse {
  data: Category[];
}

interface RegisterResponse {
  message: string;
}

const steps = ["Akun", "Usaha", "Alamat"];
const inputClass = "min-h-11 w-full rounded-xl border border-gray-200 bg-gray-50/70 px-3.5 py-2.5 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-teal-600 focus:bg-white focus:ring-4 focus:ring-teal-600/10";
const labelClass = "mb-1.5 block text-xs font-semibold text-gray-700";

export default function RegisterPage() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [step, setStep] = useState(0);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    password_confirmation: "",
    business_name: "",
    business_category_id: "",
    description: "",
    business_phone: "",
    address: "",
    province: "Sulawesi Utara",
    regency: "Kepulauan Sangihe",
    district: "",
    village: "",
    business_scale: "mikro",
    capital: "",
  });

  useEffect(() => {
    async function fetchCategories() {
      try {
        const response = await apiFetch<CategoryResponse>("/categories");
        setCategories(response.data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal mengambil kategori usaha.");
      } finally {
        setLoadingCategories(false);
      }
    }
    void fetchCategories();
  }, []);

  function handleChange(event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  function nextStep() {
    setError("");
    if (!formRef.current?.reportValidity()) return;
    if (step === 0 && form.password !== form.password_confirmation) {
      setError("Konfirmasi kata sandi belum sama.");
      return;
    }
    setStep((current) => Math.min(steps.length - 1, current + 1));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (form.password !== form.password_confirmation) {
      setError("Konfirmasi kata sandi tidak sama.");
      setStep(0);
      return;
    }
    if (form.password.length < 8) {
      setError("Kata sandi minimal 8 karakter.");
      setStep(0);
      return;
    }

    setLoading(true);
    try {
      const response = await apiFetch<RegisterResponse>("/auth/register", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          business_category_id: Number(form.business_category_id),
          capital: form.capital ? Number(form.capital) : null,
        }),
      });
      setSuccess(response.message);
      window.setTimeout(() => router.push("/login"), 1800);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registrasi gagal. Silakan coba kembali.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="dashboard-canvas relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-7 sm:py-10">
      <div className="pointer-events-none absolute -right-24 -top-28 h-80 w-80 rounded-full bg-emerald-200/30 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-28 -left-24 h-72 w-72 rounded-full bg-accent/10 blur-3xl" />

      <div className="relative w-full max-w-3xl">
        <div className="mb-5 flex items-center justify-between gap-4 px-1">
          <Link href="/login" className="inline-flex items-center gap-2 text-xs font-medium text-gray-500 transition hover:text-teal-800"><ArrowLeft size={15}/> Kembali ke login</Link>
          <span className="text-xs font-medium text-gray-400">UMKM Pintar</span>
        </div>

        <section className="overflow-hidden rounded-[26px] border border-white/80 bg-white/95 shadow-xl shadow-emerald-950/[0.07] backdrop-blur">
          <div className="border-b border-gray-100 px-5 py-5 sm:px-8 sm:py-6">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-800"><Store size={18}/></div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold uppercase tracking-[.14em] text-accent-deep">Pendaftaran pelaku UMKM</p>
                <h1 className="mt-1 text-xl font-semibold tracking-tight text-gray-900 sm:text-2xl">Buat akun dan profil usaha</h1>
                <p className="mt-1 text-sm text-gray-500">Isi informasi berikut untuk mulai menggunakan UMKM Pintar.</p>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-3 gap-2" aria-label="Tahapan pendaftaran">
              {steps.map((title, index) => {
                const complete = index < step;
                const active = index === step;
                return <div key={title} className="min-w-0">
                  <div className={`mb-2 h-1 rounded-full ${complete || active ? "bg-teal-700" : "bg-gray-100"}`} />
                  <div className="flex items-center gap-1.5">
                    <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold ${complete ? "bg-teal-700 text-white" : active ? "bg-teal-50 text-teal-800 ring-1 ring-teal-200" : "bg-gray-100 text-gray-400"}`}>{complete ? <Check size={11}/> : index + 1}</span>
                    <span className={`truncate text-[11px] font-medium sm:text-xs ${active ? "text-gray-800" : "text-gray-400"}`}>{title}</span>
                  </div>
                </div>;
              })}
            </div>
          </div>

          <form ref={formRef} onSubmit={(event) => void handleSubmit(event)} className="px-5 py-5 sm:px-8 sm:py-6">
            {error && <p role="alert" className="mb-4 rounded-xl border border-rose-100 bg-rose-50 px-3.5 py-3 text-sm text-rose-700">{error}</p>}
            {success && <p role="status" className="mb-4 rounded-xl border border-emerald-100 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-800">{success} Anda akan diarahkan ke halaman login.</p>}

            {step === 0 && <section>
              <div className="mb-4"><h2 className="text-sm font-semibold text-gray-900">Informasi akun</h2><p className="mt-1 text-xs text-gray-500">Gunakan data yang mudah dihubungi dan kata sandi minimal 8 karakter.</p></div>
              <div className="grid gap-x-4 gap-y-3.5 sm:grid-cols-2">
                <label className="sm:col-span-2"><span className={labelClass}>Nama lengkap <span className="text-rose-500">*</span></span><input name="name" value={form.name} onChange={handleChange} className={inputClass} placeholder="Nama sesuai identitas" autoComplete="name" required/></label>
                <label><span className={labelClass}>Email <span className="text-rose-500">*</span></span><input type="email" name="email" value={form.email} onChange={handleChange} className={inputClass} placeholder="nama@email.com" autoComplete="email" required/></label>
                <label><span className={labelClass}>Nomor HP</span><input type="tel" name="phone" value={form.phone} onChange={handleChange} className={inputClass} placeholder="08xxxxxxxxxx" autoComplete="tel"/></label>
                <label><span className={labelClass}>Kata sandi <span className="text-rose-500">*</span></span><input type="password" name="password" value={form.password} onChange={handleChange} className={inputClass} placeholder="Minimal 8 karakter" autoComplete="new-password" minLength={8} required/></label>
                <label><span className={labelClass}>Ulangi kata sandi <span className="text-rose-500">*</span></span><input type="password" name="password_confirmation" value={form.password_confirmation} onChange={handleChange} className={inputClass} placeholder="Ketik ulang kata sandi" autoComplete="new-password" required/></label>
              </div>
            </section>}

            {step === 1 && <section>
              <div className="mb-4"><h2 className="text-sm font-semibold text-gray-900">Informasi usaha</h2><p className="mt-1 text-xs text-gray-500">Ceritakan profil singkat usaha yang akan didaftarkan.</p></div>
              <div className="grid gap-x-4 gap-y-3.5 sm:grid-cols-2">
                <label><span className={labelClass}>Nama usaha <span className="text-rose-500">*</span></span><input name="business_name" value={form.business_name} onChange={handleChange} className={inputClass} placeholder="Nama usaha" required/></label>
                <label><span className={labelClass}>Kategori usaha <span className="text-rose-500">*</span></span><select name="business_category_id" value={form.business_category_id} onChange={handleChange} className={inputClass} required disabled={loadingCategories}><option value="">{loadingCategories ? "Memuat kategori..." : "Pilih kategori"}</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
                <label><span className={labelClass}>Telepon usaha</span><input type="tel" name="business_phone" value={form.business_phone} onChange={handleChange} className={inputClass} placeholder="08xxxxxxxxxx"/></label>
                <label><span className={labelClass}>Skala usaha <span className="text-rose-500">*</span></span><select name="business_scale" value={form.business_scale} onChange={handleChange} className={inputClass} required><option value="mikro">Mikro</option><option value="kecil">Kecil</option><option value="menengah">Menengah</option></select></label>
                <label><span className={labelClass}>Modal usaha (Rp)</span><input type="number" name="capital" value={form.capital} onChange={handleChange} className={inputClass} placeholder="Contoh: 5000000" min="0"/></label>
                <label className="sm:col-span-2"><span className={labelClass}>Deskripsi usaha</span><textarea name="description" value={form.description} onChange={handleChange} className={`${inputClass} min-h-20 resize-y`} rows={2} placeholder="Produk atau layanan yang ditawarkan"/></label>
              </div>
            </section>}

            {step === 2 && <section>
              <div className="mb-4"><h2 className="text-sm font-semibold text-gray-900">Alamat usaha</h2><p className="mt-1 text-xs text-gray-500">Masukkan lokasi usaha agar proses verifikasi lebih mudah.</p></div>
              <div className="grid gap-x-4 gap-y-3.5 sm:grid-cols-2">
                <label className="sm:col-span-2"><span className={labelClass}>Alamat lengkap <span className="text-rose-500">*</span></span><textarea name="address" value={form.address} onChange={handleChange} className={`${inputClass} min-h-20 resize-y`} rows={2} placeholder="Nama jalan, nomor, atau patokan lokasi" required/></label>
                <label><span className={labelClass}>Provinsi</span><input name="province" value={form.province} onChange={handleChange} className={inputClass}/></label>
                <label><span className={labelClass}>Kabupaten / kota</span><input name="regency" value={form.regency} onChange={handleChange} className={inputClass}/></label>
                <label><span className={labelClass}>Kecamatan</span><input name="district" value={form.district} onChange={handleChange} className={inputClass} placeholder="Nama kecamatan"/></label>
                <label><span className={labelClass}>Kelurahan / desa</span><input name="village" value={form.village} onChange={handleChange} className={inputClass} placeholder="Nama kelurahan atau desa"/></label>
              </div>
              <div className="mt-4 rounded-xl border border-accent/20 bg-accent-soft px-3.5 py-3 text-xs leading-5 text-accent-ink">Setelah dikirim, pengajuan usaha berstatus <strong>Menunggu verifikasi</strong> Administrator.</div>
            </section>}

            <div className="mt-6 flex items-center justify-between border-t border-gray-100 pt-4">
              <button type="button" onClick={() => { setError(""); setStep((current) => Math.max(0, current - 1)); }} disabled={step === 0 || loading} className="btn-secondary inline-flex items-center gap-2 px-3 py-2.5 text-sm disabled:invisible"><ArrowLeft size={15}/> Sebelumnya</button>
              {step < steps.length - 1 ? <button type="button" onClick={nextStep} disabled={loadingCategories} className="btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm disabled:cursor-wait disabled:opacity-60">Lanjutkan <ArrowRight size={15}/></button> : <button type="submit" disabled={loading || !!success} className="btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm disabled:cursor-wait disabled:opacity-60">{loading ? "Mengirim..." : "Kirim pendaftaran"}<ArrowRight size={15}/></button>}
            </div>
          </form>

          <div className="border-t border-gray-100 bg-gray-50/60 px-5 py-4 text-center text-xs text-gray-500 sm:px-8">Sudah punya akun? <Link href="/login" className="font-semibold text-teal-800 hover:text-accent-deep">Masuk di sini</Link></div>
        </section>
      </div>
    </main>
  );
}
