
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/utils/api";

interface LoginResponse {
  message: string;
  token: string;
  user: {
    id: number;
    name: string;
    email: string;
    role: "admin" | "pendamping" | "pelaku_umkm";
  };
}

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await apiFetch<LoginResponse>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });

      localStorage.setItem("token", response.token);
      localStorage.setItem("user", JSON.stringify(response.user));

      switch (response.user.role) {
        case "admin":
          router.push("/admin/dashboard");
          break;
        case "pendamping":
          router.push("/pendamping/dashboard");
          break;
        case "pelaku_umkm":
          router.push("/pelaku-umkm/dashboard");
          break;
        default:
          setError("Role pengguna tidak dikenali.");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Login gagal."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="dashboard-canvas relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-8 sm:py-12">
      <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-emerald-200/30 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-28 -right-20 h-80 w-80 rounded-full bg-accent/10 blur-3xl" />
      <div className="relative w-full max-w-[430px] rounded-[26px] border border-white/80 bg-white/95 p-6 shadow-xl shadow-emerald-950/[0.07] backdrop-blur sm:p-9">
        <Link href="/" className="mb-8 inline-flex items-center gap-3 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-800 text-base font-semibold text-white">U</span>
          <span><span className="block text-sm font-semibold tracking-tight text-gray-900">UMKM Pintar</span><span className="block text-[11px] text-gray-500">Tumbuh bersama usaha lokal</span></span>
        </Link>

        <div className="mb-7">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[.14em] text-accent-deep">Selamat datang kembali</p>
          <h1 className="text-2xl font-semibold tracking-tight text-gray-900">Masuk ke akun</h1>
          <p className="mt-2 text-sm text-gray-500">Gunakan email dan kata sandi yang terdaftar.</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="mb-1.5 block text-xs font-semibold text-gray-700">
              Email
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              required
              className="w-full rounded-xl border border-gray-200 bg-gray-50/70 px-3.5 py-3 text-sm outline-none transition placeholder:text-gray-400 focus:border-teal-600 focus:bg-white focus:ring-4 focus:ring-teal-600/10"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="mb-1.5 block text-xs font-semibold text-gray-700">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan kata sandi"
              required
              className="w-full rounded-xl border border-gray-200 bg-gray-50/70 px-3.5 py-3 text-sm outline-none transition placeholder:text-gray-400 focus:border-teal-600 focus:bg-white focus:ring-4 focus:ring-teal-600/10"
            />
          </div>

          {error && (
            <p role="alert" className="rounded-xl border border-rose-100 bg-rose-50 px-3.5 py-3 text-sm text-rose-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full px-4 py-3 text-sm focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-teal-700/20 disabled:cursor-wait disabled:opacity-60"
          >
            {loading ? "Memproses..." : "Masuk"}
          </button>
        </form>

        <p className="mt-6 border-t border-gray-100 pt-5 text-center text-sm text-gray-500">Belum memiliki akun? <Link href="/register" className="font-semibold text-teal-800 hover:text-accent-deep">Daftar sekarang</Link></p>
      </div>
    </main>
  );
}
