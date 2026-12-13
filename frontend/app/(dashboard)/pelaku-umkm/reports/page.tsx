"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowDownRight,
  BarChart3,
  Download,
  Package,
  Receipt,
  ShoppingBag,
  TrendingUp,
} from "lucide-react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { apiFetch } from "@/utils/api";

type Umkm = { id: number; business_name: string; status: string };
type Collection<T> = { data: T[] };
type SalesItem = { product_name: string; quantity: number; price: number; subtotal: number };
type Sale = { id: number; transaction_code: string; transaction_date: string; total_amount: number; items: SalesItem[] };
type Expense = { id: number; description: string; category: string; amount: number; expense_date: string; notes?: string | null };
type Report = {
  period: { start_date: string; end_date: string };
  summary: { total_sales: number; total_expenses: number; profit_loss: number; total_transactions: number };
  sales_details: Sale[];
  expense_details: Expense[];
};

const categories: Record<string, string> = {
  bahan_baku: "Bahan baku",
  operasional: "Operasional",
  transportasi: "Transportasi",
  gaji: "Gaji",
  sewa: "Sewa",
  lainnya: "Lainnya",
};
const numberValue = (value: unknown) => Number(value) || 0;
const money = (value: number) => new Intl.NumberFormat("id-ID", {
  style: "currency", currency: "IDR", maximumFractionDigits: 0,
}).format(numberValue(value));
const localDate = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
function formatDate(value: string) {
  const datePart = value?.match(/^\d{4}-\d{2}-\d{2}/)?.[0];
  const parsed = new Date(datePart ? `${datePart}T00:00:00` : value);
  return Number.isNaN(parsed.getTime()) ? "-" : parsed.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}

export default function ReportsPage() {
  const [userName, setUserName] = useState("Pelaku UMKM");
  const [umkm, setUmkm] = useState<Umkm | null>(null);
  const [report, setReport] = useState<Report | null>(null);
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const token = typeof window === "undefined" ? null : localStorage.getItem("token");

  const load = useCallback(async () => {
    if (!token || !start || !end) return;
    setLoading(true);
    setError("");
    try {
      const user = JSON.parse(localStorage.getItem("user") || "{}");
      setUserName(user.name || "Pelaku UMKM");
      let selectedUmkm = umkm;
      if (!selectedUmkm) {
        const businesses = await apiFetch<Collection<Umkm>>("/umkms", { token });
        selectedUmkm = businesses.data?.find((item) => item.status === "verified") || null;
        setUmkm(selectedUmkm);
      }
      if (!selectedUmkm) {
        setReport(null);
        return;
      }
      const response = await apiFetch<{ data: Report }>(
        `/umkms/${selectedUmkm.id}/reports/financial?start_date=${start}&end_date=${end}`,
        { token },
      );
      setReport(response.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat laporan.");
    } finally {
      setLoading(false);
    }
  }, [token, umkm, start, end]);

  useEffect(() => {
    const now = new Date();
    setStart(localDate(new Date(now.getFullYear(), now.getMonth(), 1)));
    setEnd(localDate(now));
  }, []);
  useEffect(() => { if (start && end) void load(); }, [load, start, end]);

  const totalSales = numberValue(report?.summary.total_sales);
  const totalExpenses = numberValue(report?.summary.total_expenses);
  const profit = numberValue(report?.summary.profit_loss);
  const transactionCount = numberValue(report?.summary.total_transactions);
  const averageSale = transactionCount > 0 ? totalSales / transactionCount : 0;
  const profitMargin = totalSales > 0 ? (profit / totalSales) * 100 : 0;

  const monthly = useMemo(() => {
    const values: Record<string, { label: string; sales: number; expenses: number }> = {};
    const ensureMonth = (date: string) => {
      const key = date?.slice(0, 7);
      if (!key || key.length !== 7) return null;
      values[key] ??= {
        label: new Date(`${key}-01T00:00:00`).toLocaleDateString("id-ID", { month: "short" }),
        sales: 0,
        expenses: 0,
      };
      return values[key];
    };
    report?.sales_details.forEach((sale) => {
      const month = ensureMonth(sale.transaction_date);
      if (month) month.sales += numberValue(sale.total_amount);
    });
    report?.expense_details.forEach((expense) => {
      const month = ensureMonth(expense.expense_date);
      if (month) month.expenses += numberValue(expense.amount);
    });
    return Object.values(values).slice(-6);
  }, [report]);

  const expenseCategories = useMemo(() => {
    const totals = new Map<string, number>();
    report?.expense_details.forEach((expense) => {
      totals.set(expense.category, (totals.get(expense.category) || 0) + numberValue(expense.amount));
    });
    return [...totals.entries()].map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount);
  }, [report]);

  const topProducts = useMemo(() => {
    const totals = new Map<string, { quantity: number; revenue: number }>();
    report?.sales_details.forEach((sale) => sale.items?.forEach((item) => {
      const current = totals.get(item.product_name) || { quantity: 0, revenue: 0 };
      current.quantity += numberValue(item.quantity);
      current.revenue += numberValue(item.subtotal);
      totals.set(item.product_name, current);
    }));
    return [...totals.entries()].map(([name, values]) => ({ name, ...values }))
      .sort((a, b) => b.quantity - a.quantity).slice(0, 5);
  }, [report]);

  const maxChartValue = Math.max(1, ...monthly.flatMap((item) => [item.sales, item.expenses]));
  const maxCategoryValue = Math.max(1, ...expenseCategories.map((item) => item.amount));

  function exportCsv() {
    if (!report) return;
    const rows = [
      ["Jenis", "Kode/Keterangan", "Tanggal", "Nominal"],
      ...report.sales_details.map((sale) => ["Penjualan", sale.transaction_code, sale.transaction_date, sale.total_amount]),
      ...report.expense_details.map((expense) => ["Pengeluaran", expense.description, expense.expense_date, expense.amount]),
    ];
    const csv = rows.map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `laporan-umkm-${start}-${end}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <DashboardLayout role="pelaku_umkm" userName={userName}>
      <div className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[.16em] text-teal-700">Analitik usaha</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-gray-900">Laporan keuangan</h1>
            <p className="mt-1 text-sm text-gray-500">Pantau pemasukan, biaya, laba, dan produk terlaris pada periode pilihan.</p>
          </div>
          {report && <button onClick={exportCsv} className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 shadow-sm hover:bg-gray-50"><Download size={16} /> Ekspor CSV</button>}
        </div>

        {umkm && <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
          <label className="text-xs font-medium text-gray-500">Dari<input type="date" value={start} max={end} onChange={(event) => setStart(event.target.value)} className="mt-1 block rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-800" /></label>
          <label className="text-xs font-medium text-gray-500">Sampai<input type="date" value={end} min={start} onChange={(event) => setEnd(event.target.value)} className="mt-1 block rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-800" /></label>
          <button onClick={() => void load()} disabled={loading} className="rounded-lg bg-teal-800 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-900 disabled:opacity-50">{loading ? "Memuat…" : "Perbarui laporan"}</button>
          <span className="ml-auto text-xs text-gray-400">{umkm.business_name}</span>
        </div>}

        {error && <p className="rounded-xl border border-rose-100 bg-rose-50 p-4 text-sm text-rose-700">{error}</p>}
        {!loading && !umkm && <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">Laporan tersedia setelah usaha Anda terverifikasi.</div>}
        {loading ? <div className="rounded-2xl bg-white p-10 text-center text-sm text-gray-500">Memuat laporan keuangan…</div> : report && <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Metric label="Total penjualan" value={money(totalSales)} detail={`${transactionCount.toLocaleString("id-ID")} transaksi`} tone="emerald" icon={ShoppingBag} />
            <Metric label="Total pengeluaran" value={money(totalExpenses)} detail={`${report.expense_details.length.toLocaleString("id-ID")} catatan biaya`} tone="rose" icon={Receipt} />
            <Metric label="Laba / rugi bersih" value={money(profit)} detail={`${profitMargin.toFixed(1)}% margin dari penjualan`} tone={profit >= 0 ? "teal" : "rose"} icon={profit >= 0 ? TrendingUp : ArrowDownRight} />
            <Metric label="Rata-rata transaksi" value={money(averageSale)} detail="Penjualan dibagi jumlah transaksi" tone="slate" icon={BarChart3} />
          </div>

          <div className="grid gap-5 xl:grid-cols-[1.35fr_.85fr]">
            <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex items-start justify-between"><div><h2 className="font-semibold text-gray-900">Arus usaha per bulan</h2><p className="mt-1 text-xs text-gray-500">Penjualan dibandingkan pengeluaran dalam rentang laporan</p></div><BarChart3 className="text-teal-700" size={20} /></div>
              {monthly.length === 0 ? <p className="py-14 text-center text-sm text-gray-400">Belum ada transaksi atau pengeluaran pada periode ini.</p> : <>
                <div className="mt-7 flex h-48 items-end justify-around gap-3 border-b border-gray-100 px-2">
                  {monthly.map((month) => <div key={month.label} className="flex h-full flex-1 items-end justify-center gap-1.5">
                    <div title={`Penjualan ${month.label}: ${money(month.sales)}`} className="w-5 rounded-t-md bg-teal-600 sm:w-8" style={{ height: `${month.sales ? Math.max(3, (month.sales / maxChartValue) * 100) : 0}%` }} />
                    <div title={`Pengeluaran ${month.label}: ${money(month.expenses)}`} className="w-5 rounded-t-md bg-rose-300 sm:w-8" style={{ height: `${month.expenses ? Math.max(3, (month.expenses / maxChartValue) * 100) : 0}%` }} />
                  </div>)}
                </div>
                <div className="mt-3 flex justify-around text-xs text-gray-500">{monthly.map((month) => <span key={month.label}>{month.label}</span>)}</div>
              </>}
              <div className="mt-5 flex flex-wrap gap-5 text-xs text-gray-500"><span className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full bg-teal-600" />Penjualan</span><span className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full bg-rose-300" />Pengeluaran</span></div>
            </section>

            <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex items-start justify-between"><div><h2 className="font-semibold text-gray-900">Komposisi pengeluaran</h2><p className="mt-1 text-xs text-gray-500">Kategori biaya terbesar dalam periode ini</p></div><Receipt className="text-rose-500" size={19} /></div>
              {expenseCategories.length === 0 ? <p className="py-12 text-center text-sm text-gray-400">Belum ada pengeluaran pada periode ini.</p> : <div className="mt-5 space-y-4">
                {expenseCategories.map((item) => <div key={item.category}>
                  <div className="mb-1.5 flex items-center justify-between gap-3 text-xs"><span className="font-medium text-gray-700">{categories[item.category] || item.category}</span><span className="font-semibold text-gray-800">{money(item.amount)}</span></div>
                  <div className="h-2 overflow-hidden rounded-full bg-gray-100"><div className="h-full rounded-full bg-rose-400" style={{ width: `${Math.min(100, (item.amount / maxCategoryValue) * 100)}%` }} /></div>
                </div>)}
              </div>}
            </section>
          </div>

          <div className="grid gap-5 xl:grid-cols-2">
            <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-gray-100 p-5"><div><h2 className="font-semibold text-gray-900">Produk terlaris</h2><p className="mt-1 text-xs text-gray-500">Urut berdasarkan jumlah unit terjual</p></div><Package className="text-teal-700" size={19} /></div>
              {topProducts.length === 0 ? <p className="p-8 text-center text-sm text-gray-400">Belum ada rincian produk terjual.</p> : <div className="divide-y divide-gray-50">{topProducts.map((product, index) => <div key={product.name} className="flex items-center justify-between gap-3 px-5 py-3.5"><div className="flex min-w-0 items-center gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-xs font-bold text-teal-800">{index + 1}</span><div className="min-w-0"><p className="truncate text-sm font-medium text-gray-800">{product.name}</p><p className="text-xs text-gray-400">{product.quantity.toLocaleString("id-ID")} unit terjual</p></div></div><span className="shrink-0 text-sm font-semibold text-gray-800">{money(product.revenue)}</span></div>)}</div>}
            </section>

            <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-gray-100 p-5"><div><h2 className="font-semibold text-gray-900">Pengeluaran terbaru</h2><p className="mt-1 text-xs text-gray-500">Catatan biaya pada periode laporan</p></div><Receipt className="text-rose-500" size={19} /></div>
              {report.expense_details.length === 0 ? <p className="p-8 text-center text-sm text-gray-400">Belum ada pengeluaran pada periode ini.</p> : <div className="divide-y divide-gray-50">{report.expense_details.slice(0, 5).map((expense) => <div key={expense.id} className="flex items-center justify-between gap-3 px-5 py-3.5"><div className="min-w-0"><p className="truncate text-sm font-medium text-gray-800">{expense.description}</p><p className="mt-0.5 text-xs text-gray-400">{formatDate(expense.expense_date)} · {categories[expense.category] || expense.category}</p></div><span className="shrink-0 text-sm font-semibold text-rose-600">−{money(numberValue(expense.amount))}</span></div>)}</div>}
            </section>
          </div>

          <div className="flex items-start gap-3 rounded-2xl border border-teal-100 bg-teal-50/70 p-5">
            <TrendingUp className="mt-0.5 shrink-0 text-teal-800" size={19} />
            <div><p className="text-sm font-semibold text-teal-950">Ringkasan periode</p><p className="mt-1 text-sm leading-6 text-teal-900">{profit >= 0 ? "Penjualan lebih besar daripada pengeluaran" : "Pengeluaran lebih besar daripada penjualan"} sebesar <strong>{money(Math.abs(profit))}</strong>. {transactionCount > 0 ? `Rata-rata nilai tiap transaksi adalah ${money(averageSale)}.` : "Catat transaksi penjualan untuk melihat nilai rata-rata per transaksi."}</p></div>
          </div>
        </>}
      </div>
    </DashboardLayout>
  );
}

function Metric({ label, value, detail, tone, icon: Icon }: { label: string; value: string; detail: string; tone: "emerald" | "rose" | "teal" | "slate"; icon: React.ElementType }) {
  const styles = {
    emerald: "border-emerald-100 bg-emerald-50/60 text-emerald-700",
    rose: "border-rose-100 bg-rose-50/60 text-rose-700",
    teal: "border-teal-100 bg-teal-50/60 text-teal-800",
    slate: "border-gray-100 bg-gray-50 text-gray-700",
  };
  return <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"><div className="flex items-center justify-between gap-3"><p className="text-xs font-medium text-gray-500">{label}</p><span className={`rounded-xl border p-2 ${styles[tone]}`}><Icon size={17} /></span></div><p className="mt-3 text-xl font-bold tracking-tight text-gray-900">{value}</p><p className="mt-1 text-xs text-gray-500">{detail}</p></div>;
}
