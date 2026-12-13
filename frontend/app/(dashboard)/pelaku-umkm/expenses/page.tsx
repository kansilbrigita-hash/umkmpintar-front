"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowDownRight, Camera, ImagePlus, Plus, Receipt, ScanLine, Trash2, X } from "lucide-react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { apiFetch } from "@/utils/api";

type Umkm = { id: number; business_name: string; status: string };
type Expense = { id: number; description: string; category: string; amount: number; expense_date: string | null; notes?: string; proof?: string | null };
type Collection<T> = { data: T[]; meta?: { last_page: number } };
type ReceiptRead = { description: string | null; category: string | null; amount: number | null; expense_date: string | null; notes: string | null };
type ExpenseForm = { description: string; category: string; amount: string; expense_date: string; notes: string };

const categories = ["bahan_baku", "operasional", "transportasi", "gaji", "sewa", "lainnya"];
const labels: Record<string,string> = { bahan_baku:"Bahan baku", operasional:"Operasional", transportasi:"Transportasi", gaji:"Gaji", sewa:"Sewa", lainnya:"Lainnya" };
const money = (n:number) => new Intl.NumberFormat("id-ID", { style:"currency", currency:"IDR", maximumFractionDigits:0 }).format(n || 0);
function localToday() { const date = new Date(); date.setMinutes(date.getMinutes() - date.getTimezoneOffset()); return date.toISOString().slice(0,10); }
function formatExpenseDate(value?: string | null) {
  if (!value) return "-";
  const dateOnly = value.match(/^\d{4}-\d{2}-\d{2}/)?.[0];
  const date = new Date(dateOnly ? `${dateOnly}T00:00:00` : value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("id-ID", { day:"numeric", month:"short", year:"numeric" });
}
const newExpenseForm = (): ExpenseForm => ({ description:"", category:"bahan_baku", amount:"", expense_date:localToday(), notes:"" });

function parseReceiptText(text: string): ReceiptRead {
  const lines = text.split(/\r?\n/).map(line => line.replace(/\s+/g, " ").trim()).filter(Boolean);
  const fullText = lines.join(" ");
  const totalLineIndexes = lines.map((line, index) => /\b(total|jumlah|tagihan|grand total|total bayar|harus dibayar)\b/i.test(line) ? index : -1).filter(index => index >= 0);
  const amountLines = totalLineIndexes.flatMap(index => [lines[index], lines[index + 1] || ""]);
  let amount: number | null = null;

  for (const line of amountLines) {
    const candidates = line.match(/(?:rp\.?\s*)?\d[\d.,]*/gi) || [];
    const parsed = candidates.map(value => {
      let normalized = value.replace(/rp\.?/gi, "").replace(/\s/g, "");
      if (normalized.includes(".") && normalized.includes(",")) {
        normalized = normalized.replace(/\./g, "").replace(",", ".");
      } else if (/[.,]\d{3}$/.test(normalized)) {
        normalized = normalized.replace(/[.,]/g, "");
      } else if (normalized.includes(",")) {
        normalized = normalized.replace(",", ".");
      }
      return Number(normalized);
    }).filter(value => Number.isFinite(value) && value > 0);
    if (parsed.length) {
      amount = Math.max(...parsed);
      break;
    }
  }

  const monthNames: Record<string, string> = {
    januari:"01", jan:"01", februari:"02", feb:"02", maret:"03", mar:"03", april:"04", apr:"04",
    mei:"05", may:"05", juni:"06", jun:"06", juli:"07", jul:"07", agustus:"08", agu:"08", agt:"08",
    september:"09", sep:"09", oktober:"10", okt:"10", november:"11", nov:"11", desember:"12", des:"12",
  };
  let expense_date: string | null = null;
  const numericDate = fullText.match(/\b(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{2,4})\b/);
  const isoDate = fullText.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/);
  const namedDate = fullText.match(/\b(\d{1,2})\s+(januari|jan|februari|feb|maret|mar|april|apr|mei|may|juni|jun|juli|jul|agustus|agu|agt|september|sep|oktober|okt|november|nov|desember|des)\w*\s+(\d{4})\b/i);
  if (isoDate) {
    expense_date = `${isoDate[1]}-${isoDate[2].padStart(2, "0")}-${isoDate[3].padStart(2, "0")}`;
  } else if (numericDate) {
    const year = numericDate[3].length === 2 ? `20${numericDate[3]}` : numericDate[3];
    expense_date = `${year}-${numericDate[2].padStart(2, "0")}-${numericDate[1].padStart(2, "0")}`;
  } else if (namedDate) {
    const month = monthNames[namedDate[2].toLowerCase().slice(0, 3)] || monthNames[namedDate[2].toLowerCase()];
    if (month) expense_date = `${namedDate[3]}-${month}-${namedDate[1].padStart(2, "0")}`;
  }

  const description = lines.find(line => /[a-z]/i.test(line) && !/^(nota|struk|receipt|invoice|tanggal|date|jam|time)\b/i.test(line)) || null;
  const normalizedText = fullText.toLowerCase();
  let category: string | null = "lainnya";
  if (/bahan baku|tepung|gula|beras|minyak goreng|sayur|buah|daging/i.test(normalizedText)) category = "bahan_baku";
  else if (/bensin|pertalite|pertamax|solar|transport|tol|parkir/i.test(normalizedText)) category = "transportasi";
  else if (/gaji|upah|honor/i.test(normalizedText)) category = "gaji";
  else if (/sewa|kontrak/i.test(normalizedText)) category = "sewa";
  else if (/listrik|token|air|internet|pulsa|atk|perlengkapan|operasional/i.test(normalizedText)) category = "operasional";

  return {
    description: description?.slice(0, 255) || null,
    category,
    amount,
    expense_date,
    notes: lines.slice(1).join(" | ").slice(0, 1800) || null,
  };
}

async function compressReceipt(file: File): Promise<File> {
  const maxBytes = 1.8 * 1024 * 1024;
  if (file.size <= maxBytes && ["image/jpeg", "image/png", "image/webp"].includes(file.type)) return file;
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  let scale = Math.min(1, 1800 / bitmap.width, 1800 / bitmap.height);
  let blob: Blob | null = null;
  for (let attempt = 0; attempt < 8; attempt++) {
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Foto nota tidak dapat diproses di browser ini.");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const quality = Math.max(0.52, 0.86 - attempt * 0.05);
    blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    if (blob && blob.size <= maxBytes) break;
    scale *= 0.82;
  }
  bitmap.close();
  if (!blob || blob.size > maxBytes) throw new Error("Ukuran foto masih terlalu besar. Pilih gambar yang lebih kecil.");
  return new File([blob], `nota-${Date.now()}.jpg`, { type:"image/jpeg" });
}

export default function ExpensesPage() {
  const [userName,setUserName]=useState("Pelaku UMKM");
  const [umkm,setUmkm]=useState<Umkm|null>(null);
  const [items,setItems]=useState<Expense[]>([]);
  const [loading,setLoading]=useState(true);
  const [saving,setSaving]=useState(false);
  const [scanning,setScanning]=useState(false);
  const [scanProgress,setScanProgress]=useState("");
  const [compressing,setCompressing]=useState(false);
  const [modal,setModal]=useState(false);
  const [mode,setMode]=useState<"manual"|"ocr">("manual");
  const [error,setError]=useState("");
  const [page,setPage]=useState(1);
  const [lastPage,setLastPage]=useState(1);
  const [currentMonth,setCurrentMonth]=useState("");
  const [form,setForm]=useState<ExpenseForm>({description:"",category:"bahan_baku",amount:"",expense_date:"",notes:""});
  const [receipt,setReceipt]=useState<File|null>(null);
  const [preview,setPreview]=useState("");
  const [ocrComplete,setOcrComplete]=useState(false);
  const token=typeof window==="undefined"?null:localStorage.getItem("token");

  const load=useCallback(async()=>{
    if(!token)return;
    setLoading(true);setError("");
    try {
      const user=JSON.parse(localStorage.getItem("user")||"{}");setUserName(user.name||"Pelaku UMKM");
      const businesses=await apiFetch<Collection<Umkm>>("/umkms",{token});
      const selected=(businesses.data||[]).find(x=>x.status==="verified");setUmkm(selected||null);
      if(selected){const r=await apiFetch<Collection<Expense>>(`/umkms/${selected.id}/expenses?page=${page}`,{token});setItems(r.data||[]);setLastPage(r.meta?.last_page||1);}else{setItems([]);setLastPage(1);}
    } catch(e){setError(e instanceof Error?e.message:"Gagal memuat pengeluaran.");}
    finally{setLoading(false);}
  },[token,page]);
  useEffect(()=>{void load();},[load]);
  useEffect(()=>{setCurrentMonth(localToday().slice(0,7));},[]);
  useEffect(()=>{if(!receipt){setPreview("");return;}const url=URL.createObjectURL(receipt);setPreview(url);return()=>URL.revokeObjectURL(url);},[receipt]);

  function openForm(nextMode:"manual"|"ocr") { setMode(nextMode);setForm(newExpenseForm());setReceipt(null);setOcrComplete(false);setError("");setModal(true); }
  async function chooseReceipt(file?:File) {
    if(!file)return;
    setCompressing(true);setError("");setOcrComplete(false);
    try { setReceipt(await compressReceipt(file)); }
    catch(e){setError(e instanceof Error?e.message:"Foto nota gagal diproses.");}
    finally{setCompressing(false);}
  }
  async function readReceipt() {
    if(!receipt||!preview)return;
    setScanning(true);setScanProgress("Menyiapkan OCR…");setError("");
    let terminateWorker: (() => Promise<unknown>) | undefined;
    try {
      const { createWorker } = await import("tesseract.js");
      const worker = await createWorker("ind+eng", undefined, {
        logger: message => setScanProgress(`${message.status}${message.progress ? ` ${Math.round(message.progress * 100)}%` : ""}`),
      });
      terminateWorker = () => worker.terminate();
      const result = await worker.recognize(preview);
      const data = parseReceiptText(result.data.text);
      if (!result.data.text.trim()) throw new Error("Teks pada nota belum terbaca. Coba foto yang lebih terang dan fokus.");
      setForm(current=>({...current,description:data.description||current.description,category:data.category||current.category,amount:data.amount==null?current.amount:String(data.amount),expense_date:data.expense_date||current.expense_date,notes:data.notes||current.notes}));
      setOcrComplete(true);
    } catch(e){setError(e instanceof Error?e.message:"Nota gagal dibaca. Pastikan koneksi tersedia untuk memuat data bahasa OCR.");}
    finally{try{await terminateWorker?.();}catch{}setScanning(false);setScanProgress("");}
  }
  async function save(event:React.FormEvent<HTMLFormElement>) {
    event.preventDefault();if(!umkm||!token)return;
    setSaving(true);setError("");
    try {
      const body=new FormData();
      Object.entries(form).forEach(([key,value])=>body.append(key,value));
      if(receipt)body.append("proof",receipt);
      await apiFetch(`/umkms/${umkm.id}/expenses`,{method:"POST",token,body});
      setModal(false);setForm(newExpenseForm());setReceipt(null);setOcrComplete(false);await load();
    } catch(e){setError(e instanceof Error?e.message:"Pengeluaran gagal disimpan.");}
    finally{setSaving(false);}
  }
  async function remove(item:Expense) {
    if(!umkm||!token||!window.confirm(`Hapus catatan "${item.description}"?`))return;
    try{await apiFetch(`/umkms/${umkm.id}/expenses/${item.id}`,{method:"DELETE",token});await load();}
    catch(e){setError(e instanceof Error?e.message:"Gagal menghapus catatan.");}
  }

  const total=items.reduce((sum,item)=>sum+Number(item.amount),0);
  const thisMonth=items.filter(item=>(item.expense_date||"").slice(0,7)===currentMonth).reduce((sum,item)=>sum+Number(item.amount),0);
  const setField=(key:keyof ExpenseForm,value:string)=>setForm(current=>({...current,[key]:value}));

  return <DashboardLayout role="pelaku_umkm" userName={userName}>
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><p className="mb-2 text-xs font-semibold uppercase tracking-[.16em] text-teal-700">Keuangan usaha</p><h1 className="text-2xl font-bold tracking-tight text-gray-900">Pengeluaran</h1><p className="mt-1 text-sm text-gray-500">Catat biaya atau ambil data dari nota secara otomatis.</p></div><div className="flex flex-wrap gap-2"><button disabled={!umkm} onClick={()=>openForm("ocr")} className="inline-flex items-center gap-2 rounded-xl border border-teal-200 bg-white px-4 py-2.5 text-sm font-semibold text-teal-800 shadow-sm hover:bg-teal-50 disabled:opacity-50"><ScanLine size={17}/> Scan nota</button><button disabled={!umkm} onClick={()=>openForm("manual")} className="inline-flex items-center gap-2 rounded-xl bg-teal-800 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-teal-900/10 hover:bg-teal-900 disabled:opacity-50"><Plus size={17}/> Catat manual</button></div></div>
    {error&&!modal&&<p className="mb-4 rounded-xl border border-rose-100 bg-rose-50 p-4 text-sm text-rose-700">{error}</p>}
    {!loading&&!umkm&&<div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">Belum ada usaha terverifikasi. Pengeluaran dapat dicatat setelah pengajuan disetujui.</div>}
    {umkm&&<><div className="mb-5 grid gap-4 sm:grid-cols-2"><div className="rounded-2xl bg-gradient-to-br from-[#144c46] to-[#0f766e] p-6 text-white shadow-lg shadow-teal-900/10"><p className="text-sm text-teal-50/75">Total di halaman ini</p><p className="mt-3 text-3xl font-semibold tracking-tight">{money(total)}</p><div className="mt-5 flex items-center gap-2 text-xs text-teal-50/80"><Receipt size={15}/> {items.length} catatan biaya</div></div><div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm"><p className="text-sm text-gray-500">Bulan ini · halaman aktif</p><p className="mt-3 text-3xl font-semibold tracking-tight text-gray-900">{money(thisMonth)}</p><div className="mt-5 flex items-center gap-2 text-xs text-gray-500"><ArrowDownRight size={15} className="text-rose-500"/> {umkm.business_name}</div></div></div>
      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm"><div className="border-b border-gray-100 p-5 sm:px-6"><h2 className="font-semibold text-gray-800">Riwayat pengeluaran</h2><p className="mt-1 text-xs text-gray-500">Catatan terbaru ditampilkan lebih dulu. Ringkasan di atas menghitung halaman ini.</p></div>{loading?<div className="p-10 text-center text-sm text-gray-500">Memuat riwayat…</div>:items.length===0?<div className="p-12 text-center"><Receipt className="mx-auto text-teal-700"/><p className="mt-3 font-medium text-gray-800">Belum ada pengeluaran</p><p className="mt-1 text-sm text-gray-500">Catat biaya pertama atau scan nota untuk memulai.</p></div>:<div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left text-sm"><thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500"><tr><th className="px-6 py-3">Keterangan</th><th className="px-6 py-3">Kategori</th><th className="px-6 py-3">Tanggal</th><th className="px-6 py-3">Nominal</th><th className="px-6 py-3">Bukti</th><th className="px-6 py-3">Aksi</th></tr></thead><tbody className="divide-y divide-gray-100">{items.map(item=><tr key={item.id} className="hover:bg-emerald-50/30"><td className="px-6 py-4"><p className="font-semibold text-gray-800">{item.description}</p>{item.notes&&<p className="mt-1 text-xs text-gray-500">{item.notes}</p>}</td><td className="px-6 py-4"><span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">{labels[item.category]||item.category}</span></td><td className="px-6 py-4 text-gray-600">{formatExpenseDate(item.expense_date)}</td><td className="px-6 py-4 font-semibold text-gray-800">{money(Number(item.amount))}</td><td className="px-6 py-4 text-gray-500">{item.proof?<span className="inline-flex items-center gap-1 text-xs text-teal-700"><Receipt size={14}/> Tersimpan</span>:"—"}</td><td className="px-6 py-4"><button onClick={()=>void remove(item)} aria-label="Hapus catatan" className="rounded-lg p-2 text-gray-400 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={16}/></button></td></tr>)}</tbody></table></div>}{lastPage>1&&<div className="flex items-center justify-between border-t border-gray-100 px-5 py-3 text-sm"><span className="text-gray-500">Halaman {page} dari {lastPage}</span><div className="flex gap-2"><button disabled={page<=1||loading} onClick={()=>setPage(page-1)} className="rounded-lg border border-gray-200 px-3 py-1.5 disabled:opacity-40">Sebelumnya</button><button disabled={page>=lastPage||loading} onClick={()=>setPage(page+1)} className="rounded-lg border border-gray-200 px-3 py-1.5 disabled:opacity-40">Berikutnya</button></div></div>}</div></>}

    {modal&&<div className="fixed inset-0 z-[60] flex items-center justify-center bg-gray-950/40 p-4 backdrop-blur-sm"><form onSubmit={event=>void save(event)} className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl sm:p-7"><div className="mb-5 flex items-center justify-between"><div><p className="text-xs font-semibold uppercase tracking-wider text-teal-700">{mode==="ocr"?"Pindai bukti transaksi":"Input manual"}</p><h2 className="mt-1 text-lg font-bold text-gray-900">{mode==="ocr"?"Scan nota pengeluaran":"Catat pengeluaran"}</h2><p className="mt-1 text-sm text-gray-500">{mode==="ocr"?"Ambil foto atau unggah nota, lalu periksa hasil pembacaan.":"Rincian biaya usaha Anda."}</p></div><button type="button" onClick={()=>setModal(false)} className="rounded-lg p-2 text-gray-400 hover:bg-gray-100" aria-label="Tutup"><X size={19}/></button></div>
      {mode==="ocr"&&<div className="mb-5 rounded-2xl border border-dashed border-teal-200 bg-teal-50/50 p-4 sm:p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-3"><div className="rounded-xl bg-white p-2.5 text-teal-700 shadow-sm"><Camera size={20}/></div><div><p className="text-sm font-semibold text-gray-800">Foto atau unggah nota</p><p className="text-xs text-gray-500">JPG, PNG, atau WebP · OCR dibaca di browser</p></div></div><label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-teal-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-teal-800 hover:bg-teal-50"><ImagePlus size={16}/>{receipt?"Ganti nota":"Pilih foto nota"}<input className="sr-only" type="file" accept="image/*" capture="environment" onChange={event=>void chooseReceipt(event.target.files?.[0])}/></label></div>{compressing&&<p className="mt-3 text-xs text-teal-800">Menyiapkan gambar…</p>}{preview&&<div className="mt-4 flex flex-wrap items-start gap-4"><img src={preview} alt="Pratinjau nota" className="max-h-44 max-w-full rounded-xl border border-gray-200 bg-white object-contain"/><div className="min-w-48 flex-1"><p className="text-xs text-gray-600">{receipt?.name}</p><button type="button" disabled={scanning||compressing} onClick={()=>void readReceipt()} className="mt-3 inline-flex items-center gap-2 rounded-xl bg-teal-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-900 disabled:opacity-50"><ScanLine size={16}/>{scanning?(scanProgress||"Membaca nota..."):"Baca detail nota"}</button>{ocrComplete&&<p className="mt-2 text-xs font-medium text-emerald-700">Hasil terbaca. Periksa kembali seluruh kolom sebelum menyimpan.</p>}</div></div>}{!receipt&&!compressing&&<p className="mt-3 text-xs leading-5 text-gray-500">Pastikan tulisan, tanggal, dan total pembayaran terlihat jelas. Setelah memilih foto, teks nota dibaca langsung di browser.</p>}</div>}
      {error&&<p className="mb-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
      {mode==="manual"&&<div className="mb-4"><label className="text-xs font-medium text-gray-600">Bukti nota (opsional)<input type="file" accept="image/*" capture="environment" onChange={event=>void chooseReceipt(event.target.files?.[0])} className="mt-1.5 block w-full rounded-xl border border-gray-200 bg-white p-2 text-sm"/></label>{receipt&&<p className="mt-1 text-xs text-teal-700">Bukti siap dilampirkan: {receipt.name}</p>}</div>}
      <div className="grid gap-4 sm:grid-cols-2"><label className="sm:col-span-2 text-sm font-medium text-gray-700">Keterangan<input required maxLength={255} value={form.description} onChange={event=>setField("description",event.target.value)} className="mt-1.5 w-full rounded-xl border border-gray-200 px-3 py-2.5 outline-none focus:border-teal-600" placeholder="Contoh: Pembelian bahan baku"/></label><label className="text-sm font-medium text-gray-700">Kategori<select required value={form.category} onChange={event=>setField("category",event.target.value)} className="mt-1.5 w-full rounded-xl border border-gray-200 px-3 py-2.5">{categories.map(category=><option key={category} value={category}>{labels[category]}</option>)}</select></label><label className="text-sm font-medium text-gray-700">Nominal (Rp)<input type="number" min="1" required value={form.amount} onChange={event=>setField("amount",event.target.value)} className="mt-1.5 w-full rounded-xl border border-gray-200 px-3 py-2.5"/></label><label className="text-sm font-medium text-gray-700">Tanggal<input type="date" required value={form.expense_date} onChange={event=>setField("expense_date",event.target.value)} className="mt-1.5 w-full rounded-xl border border-gray-200 px-3 py-2.5"/></label><label className="text-sm font-medium text-gray-700">Catatan<input value={form.notes} onChange={event=>setField("notes",event.target.value)} className="mt-1.5 w-full rounded-xl border border-gray-200 px-3 py-2.5"/></label></div><button disabled={saving||compressing||scanning} className="mt-6 w-full rounded-xl bg-teal-800 py-3 text-sm font-semibold text-white hover:bg-teal-900 disabled:opacity-60">{saving?"Menyimpan…":"Simpan pengeluaran"}</button><p className="mt-2 text-center text-[11px] text-gray-400">Hasil OCR hanya draf awal. Cocokkan jumlah dan tanggal dengan nota asli.</p></form></div>}
  </DashboardLayout>;
}
