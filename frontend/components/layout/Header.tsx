"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, LogOut, Menu, UserCircle, X } from "lucide-react";
import { apiFetch } from "@/utils/api";

interface HeaderProps {
  userName: string;
  roleLabel: string;
  onMenuClick: () => void;
  onLogout: () => void;
}

type AppNotification = {
  id: string;
  title: string;
  message: string;
  status?: string;
  business_name?: string;
  reason?: string | null;
  url?: string;
  read_at: string | null;
  created_at: string;
};

type NotificationResponse = { data: AppNotification[]; unread_count: number };

export default function Header({ userName, roleLabel, onMenuClick, onLogout }: HeaderProps) {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [notificationError, setNotificationError] = useState("");
  const router = useRouter();

  const loadNotifications = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token) return;
    try {
      const response = await apiFetch<NotificationResponse>("/notifications", { token });
      setNotifications(response.data || []);
      setUnread(response.unread_count || 0);
      setNotificationError("");
    } catch (error) {
      setNotificationError(error instanceof Error ? error.message : "Notifikasi gagal dimuat.");
    }
  }, []);

  useEffect(() => { void loadNotifications(); }, [loadNotifications]);

  async function openNotification(item: AppNotification) {
    const token = localStorage.getItem("token");
    if (!item.read_at && token) {
      try {
        await apiFetch(`/notifications/${item.id}/read`, { method: "POST", token });
        setNotifications((current) => current.map((note) => note.id === item.id ? { ...note, read_at: new Date().toISOString() } : note));
        setUnread((count) => Math.max(0, count - 1));
      } catch {
        // Navigasi tetap tersedia meskipun pembaruan status baca gagal.
      }
    }
    setOpen(false);
    if (item.url) router.push(item.url);
  }

  async function markAllRead() {
    const token = localStorage.getItem("token");
    if (!token || unread === 0) return;
    try {
      await apiFetch("/notifications/read-all", { method: "POST", token });
      setNotifications((current) => current.map((item) => ({ ...item, read_at: item.read_at || new Date().toISOString() })));
      setUnread(0);
    } catch (error) {
      setNotificationError(error instanceof Error ? error.message : "Notifikasi gagal diperbarui.");
    }
  }

  return (
    <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-emerald-950/[0.06] bg-white/85 px-4 backdrop-blur-xl sm:px-6 lg:px-8 xl:px-10">
      <div className="flex items-center gap-3">
        <button onClick={onMenuClick} className="rounded-xl p-2 text-gray-600 hover:bg-emerald-50 lg:hidden" aria-label="Buka menu"><Menu size={19} /></button>
        <div><p className="text-sm font-semibold tracking-tight text-gray-800">Selamat Datang!</p><p className="text-[11px] text-gray-500">Kelola usaha Anda dengan lebih mudah.</p></div>
      </div>

      <div className="flex items-center gap-3 sm:gap-4">
        <div className="relative">
          <button onClick={() => { setOpen((current) => !current); void loadNotifications(); }} className="relative rounded-xl p-2 text-gray-500 hover:bg-emerald-50 hover:text-teal-700" aria-label={`Notifikasi${unread ? `, ${unread} belum dibaca` : ""}`} aria-expanded={open}>
            <Bell size={18} />
            {unread > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white ring-2 ring-white">{unread > 9 ? "9+" : unread}</span>}
          </button>
          {open && <>
            <button className="fixed inset-0 z-40 cursor-default" aria-label="Tutup notifikasi" onClick={() => setOpen(false)} />
            <section className="absolute right-0 z-50 mt-3 w-[min(92vw,390px)] overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-2xl shadow-gray-900/15">
              <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4"><div><h2 className="font-semibold text-gray-900">Notifikasi</h2><p className="mt-0.5 text-xs text-gray-500">{unread ? `${unread} belum dibaca` : "Semua sudah dibaca"}</p></div><div className="flex items-center gap-1"><button onClick={() => void markAllRead()} disabled={!unread} className="rounded-lg px-2 py-1.5 text-xs font-medium text-teal-700 hover:bg-teal-50 disabled:text-gray-300">Tandai dibaca</button><button onClick={() => setOpen(false)} className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100" aria-label="Tutup"><X size={17}/></button></div></div>
              {notificationError && <p className="px-5 py-3 text-xs text-rose-600">{notificationError}</p>}
              <div className="max-h-[min(65vh,440px)] overflow-y-auto">
                {notifications.length === 0 ? <div className="px-6 py-12 text-center"><Bell className="mx-auto text-gray-300" size={24}/><p className="mt-3 text-sm font-medium text-gray-700">Belum ada notifikasi</p><p className="mt-1 text-xs text-gray-400">Pembaruan usaha dan jadwal pendampingan akan muncul di sini.</p></div> : notifications.map((item) => <button key={item.id} onClick={() => void openNotification(item)} className={`flex w-full gap-3 border-b border-gray-50 px-5 py-4 text-left transition hover:bg-emerald-50/50 ${item.read_at ? "bg-white" : "bg-teal-50/40"}`}><span className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${item.read_at ? "bg-gray-200" : "bg-teal-600"}`} /><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-gray-800">{item.title}</span>{item.business_name && <span className="mt-0.5 block truncate text-xs font-medium text-teal-800">{item.business_name}</span>}<span className="mt-1 block text-xs leading-5 text-gray-500">{item.message}</span>{item.reason && <span className="mt-2 block rounded-lg bg-rose-50 px-3 py-2 text-xs leading-5 text-rose-800">Catatan admin: {item.reason}</span>}<span className="mt-2 block text-[10px] text-gray-400">{new Date(item.created_at).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}</span></span></button>)}
              </div>
            </section>
          </>}
        </div>

        <div className="flex items-center gap-2"><div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-teal-700 ring-1 ring-emerald-900/5"><UserCircle size={19} /></div><div className="hidden sm:block"><p className="text-sm font-semibold text-gray-800">{userName}</p><p className="text-xs text-gray-500">{roleLabel}</p></div></div>
        <button onClick={onLogout} className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-gray-500 transition hover:bg-rose-50 hover:text-rose-600" aria-label="Keluar dari akun"><LogOut size={16} /><span className="hidden sm:inline">Keluar</span></button>
      </div>
    </header>
  );
}
