
"use client";

import { useEffect, useState } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { apiFetch } from "@/utils/api";
import {
  Plus,
  RefreshCw,
  ShoppingCart,
  Trash2,
  X,
} from "lucide-react";

interface Umkm {
  id: number;
  business_name: string;
  status: string;
}

interface Product {
  id: number;
  name: string;
  price: number;
  stock: number;
  unit: string;
  is_active: boolean;
}

interface TransactionItem {
  id: number;
  product_id: number;
  product_name: string;
  quantity: number;
  price: number;
  subtotal: number;
}

interface Transaction {
  id: number;
  transaction_code: string;
  transaction_date: string;
  total_amount: number;
  payment_method: string | null;
  notes: string | null;
  items?: TransactionItem[];
}

interface CollectionResponse<T> {
  data: T[];
}

interface TransactionResponse {
  data: Transaction[];
}

interface TransactionFormItem {
  product_id: number;
  quantity: number;
}

function today() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export default function TransactionsPage() {
  const [userName, setUserName] = useState("Pelaku UMKM");
  const [umkms, setUmkms] = useState<Umkm[]>([]);
  const [selectedUmkm, setSelectedUmkm] = useState<number | null>(null);

  const [products, setProducts] = useState<Product[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [date, setDate] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("tunai");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<TransactionFormItem[]>([
    { product_id: 0, quantity: 1 },
  ]);

  useEffect(() => {
    const user = localStorage.getItem("user");

    if (user) {
      try {
        setUserName(JSON.parse(user).name || "Pelaku UMKM");
      } catch {
        setUserName("Pelaku UMKM");
      }
    }

    setDate(today());
    loadUmkms();
  }, []);

  useEffect(() => {
    if (selectedUmkm) {
      loadTransactionData(selectedUmkm);
    }
  }, [selectedUmkm]);

  async function loadUmkms() {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("Silakan login terlebih dahulu.");
      }

      const response = await apiFetch<CollectionResponse<Umkm>>(
        "/umkms",
        { token }
      );

      setUmkms(response.data || []);

      const verified = (response.data || []).filter(
        (umkm) => umkm.status === "verified"
      );

      if (verified.length > 0) {
        setSelectedUmkm(verified[0].id);
      } else {
        setLoading(false);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal mengambil data UMKM."
      );
      setLoading(false);
    }
  }

  async function loadTransactionData(umkmId: number) {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("Silakan login terlebih dahulu.");
      }

      const [productResponse, transactionResponse] = await Promise.all([
        apiFetch<CollectionResponse<Product>>(
          `/umkms/${umkmId}/products`,
          { token }
        ),
        apiFetch<TransactionResponse>(
          `/umkms/${umkmId}/transactions`,
          { token }
        ),
      ]);

      setProducts(productResponse.data || []);
      setTransactions(transactionResponse.data || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal mengambil data transaksi."
      );
    } finally {
      setLoading(false);
    }
  }

  const formatRupiah = (value: number) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(value || 0);

  function addItem() {
    setItems([...items, { product_id: 0, quantity: 1 }]);
  }

  function removeItem(index: number) {
    setItems(items.filter((_, i) => i !== index));
  }

  function updateItem(
    index: number,
    field: keyof TransactionFormItem,
    value: number
  ) {
    setItems((previous) =>
      previous.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      )
    );
  }

  function getProduct(productId: number) {
    return products.find((product) => product.id === productId);
  }

  function getSubtotal(item: TransactionFormItem) {
    const product = getProduct(item.product_id);

    return product ? Number(product.price) * item.quantity : 0;
  }

  const estimatedTotal = items.reduce(
    (total, item) => total + getSubtotal(item),
    0
  );

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!selectedUmkm) {
      setError("Pilih UMKM terlebih dahulu.");
      return;
    }

    if (!date) {
      setError("Tanggal transaksi wajib diisi.");
      return;
    }

    if (items.length === 0 || items.some((item) => item.product_id === 0)) {
      setError("Pilih produk untuk semua baris transaksi.");
      return;
    }

    const productIds = items.map((item) => item.product_id);

    if (new Set(productIds).size !== productIds.length) {
      setError("Produk yang sama tidak boleh dimasukkan dua kali.");
      return;
    }

    for (const item of items) {
      const product = getProduct(item.product_id);

      if (!product) {
        setError("Produk tidak ditemukan.");
        return;
      }

      if (item.quantity < 1) {
        setError("Jumlah produk minimal 1.");
        return;
      }

      if (item.quantity > product.stock) {
        setError(`Stok ${product.name} tidak mencukupi.`);
        return;
      }
    }

    try {
      setSaving(true);

      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("Silakan login terlebih dahulu.");
      }

      await apiFetch<Transaction>(
        `/umkms/${selectedUmkm}/transactions`,
        {
          method: "POST",
          token,
          body: JSON.stringify({
            transaction_date: date,
            payment_method: paymentMethod,
            notes: notes.trim() || null,
            items,
          }),
        }
      );

      setSuccess("Transaksi berhasil disimpan dan stok produk telah diperbarui.");
      setShowForm(false);
      setDate(today());
      setPaymentMethod("tunai");
      setNotes("");
      setItems([{ product_id: 0, quantity: 1 }]);

      await loadTransactionData(selectedUmkm);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menyimpan transaksi."
      );
    } finally {
      setSaving(false);
    }
  }

  const selectedUmkmData = umkms.find(
    (umkm) => umkm.id === selectedUmkm
  );

  const availableProducts = products.filter(
    (product) => product.is_active
  );

  return (
    <DashboardLayout role="pelaku_umkm" userName={userName}>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            Transaksi Penjualan
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Catat dan pantau penjualan usaha Anda.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => selectedUmkm && loadTransactionData(selectedUmkm)}
            disabled={loading || !selectedUmkm}
            className="flex items-center gap-2 rounded-lg border bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw size={16} />
            Perbarui
          </button>

          <button
            onClick={() => {
              setError("");
              setSuccess("");
              setShowForm(true);
            }}
            disabled={!selectedUmkm}
            className="flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-50"
          >
            <Plus size={17} />
            Tambah Transaksi
          </button>
        </div>
      </div>

      {umkms.length > 1 && (
        <div className="mb-5">
          <label className="mb-2 block text-sm font-medium text-gray-700">
            Pilih UMKM
          </label>

          <select
            value={selectedUmkm ?? ""}
            onChange={(e) => setSelectedUmkm(Number(e.target.value))}
            className="w-full max-w-md rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-teal-600"
          >
            {umkms
              .filter((umkm) => umkm.status === "verified")
              .map((umkm) => (
                <option key={umkm.id} value={umkm.id}>
                  {umkm.business_name}
                </option>
              ))}
          </select>
        </div>
      )}

      {selectedUmkmData && (
        <div className="mb-5 rounded-xl border border-gray-100 bg-white p-4">
          <p className="text-xs text-gray-500">UMKM aktif</p>
          <p className="mt-1 font-semibold text-gray-800">
            {selectedUmkmData.business_name}
          </p>
        </div>
      )}

      {success && (
        <div className="mb-5 rounded-lg bg-teal-50 p-4 text-sm text-teal-700">
          {success}
        </div>
      )}

      {error && (
        <div className="mb-5 rounded-lg bg-red-50 p-4 text-sm text-red-600">
          {error}
        </div>
      )}

      {!loading && umkms.length === 0 && (
        <div className="rounded-xl border bg-white p-8 text-center">
          <ShoppingCart className="mx-auto mb-3 text-gray-400" size={36} />
          <p className="font-medium text-gray-800">
            Anda belum memiliki UMKM.
          </p>
        </div>
      )}

      {!loading &&
        umkms.length > 0 &&
        !umkms.some((umkm) => umkm.status === "verified") && (
          <div className="rounded-xl border bg-white p-8 text-center">
            <p className="font-semibold text-gray-800">
              UMKM belum terverifikasi.
            </p>
            <p className="mt-2 text-sm text-gray-500">
              Transaksi dapat dicatat setelah UMKM Anda diverifikasi admin.
            </p>
          </div>
        )}

      {loading ? (
        <div className="rounded-xl bg-white p-8 text-center text-gray-500">
          Memuat data transaksi...
        </div>
      ) : selectedUmkm ? (
        <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
          <div className="border-b border-gray-100 p-5">
            <h2 className="font-semibold text-gray-800">
              Riwayat Transaksi
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Daftar penjualan yang sudah dicatat.
            </p>
          </div>

          {transactions.length === 0 ? (
            <div className="p-10 text-center">
              <ShoppingCart
                className="mx-auto mb-3 text-gray-300"
                size={40}
              />
              <p className="font-medium text-gray-700">
                Belum ada transaksi.
              </p>
              <p className="mt-1 text-sm text-gray-500">
                Klik Tambah Transaksi untuk mencatat penjualan pertama.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-gray-600">
                  <tr>
                    <th className="px-5 py-3">Kode Transaksi</th>
                    <th className="px-5 py-3">Tanggal</th>
                    <th className="px-5 py-3">Pembayaran</th>
                    <th className="px-5 py-3 text-right">Total</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {transactions.map((transaction) => (
                    <tr key={transaction.id} className="hover:bg-gray-50">
                      <td className="px-5 py-4 font-medium text-gray-800">
                        {transaction.transaction_code}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-gray-600">
                        {transaction.transaction_date}
                      </td>
                      <td className="px-5 py-4 capitalize text-gray-600">
                        {transaction.payment_method || "-"}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-right font-semibold text-teal-700">
                        {formatRupiah(Number(transaction.total_amount))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : null}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4">
          <div className="my-8 w-full max-w-2xl rounded-xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b p-5">
              <div>
                <h2 className="text-lg font-bold text-gray-800">
                  Tambah Transaksi
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Isi detail penjualan di bawah ini.
                </p>
              </div>

              <button
                onClick={() => setShowForm(false)}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                aria-label="Tutup form"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 p-5">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Tanggal Transaksi
                </label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-teal-600"
                />
              </div>

              <div>
                <div className="mb-3 flex items-center justify-between">
                  <label className="text-sm font-semibold text-gray-700">
                    Produk yang Dibeli
                  </label>

                  <button
                    type="button"
                    onClick={addItem}
                    className="flex items-center gap-1 text-sm font-medium text-teal-700 hover:text-teal-800"
                  >
                    <Plus size={16} />
                    Tambah Produk
                  </button>
                </div>

                {availableProducts.length === 0 ? (
                  <div className="rounded-lg bg-yellow-50 p-4 text-sm text-yellow-700">
                    Belum ada produk aktif. Tambahkan dan aktifkan produk
                    terlebih dahulu.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {items.map((item, index) => {
                      const product = getProduct(item.product_id);

                      return (
                        <div
                          key={index}
                          className="rounded-lg border border-gray-200 p-3"
                        >
                          <div className="flex flex-wrap gap-3">
                            <div className="min-w-0 flex-1">
                              <label className="mb-1 block text-xs text-gray-500">
                                Produk
                              </label>

                              <select
                                required
                                value={item.product_id || ""}
                                onChange={(e) =>
                                  updateItem(
                                    index,
                                    "product_id",
                                    Number(e.target.value)
                                  )
                                }
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                              >
                                <option value="">Pilih produk</option>

                                {availableProducts.map((productOption) => (
                                  <option
                                    key={productOption.id}
                                    value={productOption.id}
                                    disabled={items.some(
                                      (other, otherIndex) =>
                                        otherIndex !== index &&
                                        other.product_id === productOption.id
                                    )}
                                  >
                                    {productOption.name} -{" "}
                                    {formatRupiah(Number(productOption.price))}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div className="w-24">
                              <label className="mb-1 block text-xs text-gray-500">
                                Jumlah
                              </label>

                              <input
                                type="number"
                                min="1"
                                max={product?.stock || undefined}
                                required
                                value={item.quantity}
                                onChange={(e) =>
                                  updateItem(
                                    index,
                                    "quantity",
                                    Number(e.target.value)
                                  )
                                }
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                              />
                            </div>

                            <div className="flex items-end">
                              <button
                                type="button"
                                disabled={items.length === 1}
                                onClick={() => removeItem(index)}
                                className="rounded-lg p-2 text-red-500 hover:bg-red-50 disabled:opacity-30"
                                aria-label="Hapus produk"
                              >
                                <Trash2 size={18} />
                              </button>
                            </div>
                          </div>

                          {product && (
                            <div className="mt-3 flex flex-wrap justify-between gap-2 text-xs text-gray-500">
                              <span>
                                Stok tersedia: {product.stock} {product.unit}
                              </span>
                              <span className="font-medium text-gray-700">
                                Subtotal: {formatRupiah(getSubtotal(item))}
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Metode Pembayaran
                </label>

                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm"
                >
                  <option value="tunai">Tunai</option>
                  <option value="transfer">Transfer</option>
                  <option value="qris">QRIS</option>
                  <option value="lainnya">Lainnya</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Catatan (Opsional)
                </label>

                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Catatan transaksi..."
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-teal-600"
                />
              </div>

              <div className="rounded-lg bg-teal-50 p-4">
                <p className="text-sm text-teal-700">
                  Perkiraan Total Transaksi
                </p>
                <p className="mt-1 text-2xl font-bold text-teal-800">
                  {formatRupiah(estimatedTotal)}
                </p>
                <p className="mt-1 text-xs text-teal-700">
                  Total akhir dihitung kembali oleh server berdasarkan harga
                  produk yang tersimpan.
                </p>
              </div>

              <div className="flex justify-end gap-3 border-t pt-4">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-lg border px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50"
                >
                  Batal
                </button>

                <button
                  type="submit"
                  disabled={
                    saving ||
                    availableProducts.length === 0 ||
                    items.some((item) => item.product_id === 0)
                  }
                  className="rounded-lg bg-teal-700 px-5 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? "Menyimpan..." : "Simpan Transaksi"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
