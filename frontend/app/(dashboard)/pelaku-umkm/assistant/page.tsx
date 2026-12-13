"use client";

import { type FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { Bot, LoaderCircle, MessageCircle, Plus, Send, Sparkles, UserRound } from "lucide-react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { apiFetch } from "@/utils/api";

type ChatMessage = { id: number | string; sender: "user" | "assistant"; message: string; created_at?: string };
type Conversation = { id: number; title: string; updated_at: string; last_message?: string };
const starters = ["Bagaimana cara meningkatkan penjualan usaha saya?", "Bantu saya menghitung harga jual produk.", "Apa yang perlu saya perhatikan dari arus kas usaha?"];

export default function AssistantPage() {
  const [userName, setUserName] = useState("Pelaku UMKM");
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [conversationId, setConversationId] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  const loadConversations = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token) return [];
    const response = await apiFetch<{ data: Conversation[] }>("/assistant/conversations", { token });
    setConversations(response.data || []);
    return response.data || [];
  }, []);

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem("user") || "{}");
    setUserName(user.name || "Pelaku UMKM");
    setLoading(true);
    loadConversations()
      .then(async (items) => {
        const token = localStorage.getItem("token");
        if (!token) return;
        const first = items[0];
        if (first) await selectConversation(first.id, token);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Riwayat chat gagal dimuat."))
      .finally(() => setLoading(false));
    // load a selected conversation after the list is received
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadConversations]);

  async function selectConversation(id: number, token = localStorage.getItem("token")) {
    if (!token) return;
    setError(""); setLoading(true);
    try {
      const response = await apiFetch<{ data: { id: number; messages: ChatMessage[] } }>(`/assistant/conversations/${id}`, { token });
      setConversationId(response.data.id);
      setMessages(response.data.messages || []);
    } catch (e) { setError(e instanceof Error ? e.message : "Percakapan gagal dibuka."); }
    finally { setLoading(false); }
  }

  function newConversation() { setConversationId(null); setMessages([]); setInput(""); setError(""); }

  async function sendMessage(event?: FormEvent, suggestedText?: string) {
    event?.preventDefault();
    const message = (suggestedText ?? input).trim();
    const token = localStorage.getItem("token");
    if (!message || !token || sending) return;
    setInput(""); setError(""); setSending(true);
    const optimistic: ChatMessage = { id: `local-${Date.now()}`, sender: "user", message };
    setMessages((current) => [...current, optimistic]);
    try {
      const response = await apiFetch<{ conversation_id: number; assistant_message: ChatMessage }>("/assistant/chat", {
        method: "POST", token,
        body: JSON.stringify({ message, conversation_id: conversationId }),
      });
      setConversationId(response.conversation_id);
      setMessages((current) => [...current, response.assistant_message]);
      await loadConversations();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Pesan gagal dikirim. Pastikan server LM Studio aktif.");
      setMessages((current) => [...current, { id: `error-${Date.now()}`, sender: "assistant", message: "Saya belum bisa menjawab saat ini. Periksa apakah server LM Studio sudah berjalan dan modelnya dimuat, lalu coba kirim pesan kembali." }]);
    } finally { setSending(false); }
  }

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, sending]);

  return (
    <DashboardLayout role="pelaku_umkm" userName={userName}>
      <div className="mb-5"><p className="mb-2 text-xs font-semibold uppercase tracking-[.16em] text-teal-700">Asisten lokal</p><h1 className="text-2xl font-bold tracking-tight text-gray-900">Chat Asisten Usaha</h1><p className="mt-1 text-sm text-gray-500">Diskusikan penjualan, produk, biaya, dan pengelolaan usaha Anda.</p></div>
      <div className="grid min-h-[min(720px,calc(100vh-190px))] overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm lg:grid-cols-[255px_1fr]">
        <aside className="hidden border-r border-gray-100 bg-gray-50/70 p-4 lg:block">
          <button onClick={newConversation} className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-800 px-3 py-2.5 text-sm font-semibold text-white hover:bg-teal-900"><Plus size={16}/> Chat baru</button>
          <p className="mb-2 mt-6 px-2 text-[11px] font-semibold uppercase tracking-wider text-gray-400">Percakapan</p>
          <div className="space-y-1">{conversations.map((item) => <button key={item.id} onClick={() => void selectConversation(item.id)} className={`w-full rounded-xl p-3 text-left transition ${conversationId === item.id ? "bg-white shadow-sm ring-1 ring-gray-100" : "hover:bg-white/80"}`}><span className="block truncate text-sm font-medium text-gray-700">{item.title || "Percakapan baru"}</span><span className="mt-1 block truncate text-xs text-gray-400">{item.last_message || "Belum ada pesan"}</span></button>)}</div>
          <div className="mt-6 rounded-xl border border-teal-100 bg-teal-50 p-3"><p className="flex items-center gap-2 text-xs font-semibold text-teal-800"><Sparkles size={14}/> LM Studio lokal</p><p className="mt-1 text-[11px] leading-5 text-teal-800/70">Jawaban dibuat oleh model di komputer atau jaringan lokal Anda.</p></div>
        </aside>

        <section className="flex min-h-[600px] min-w-0 flex-col">
          <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3 sm:px-6"><div className="flex items-center gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-teal-50 text-teal-700"><Bot size={21}/></div><div><p className="text-sm font-semibold text-gray-900">Asisten UMKM Pintar</p><p className="flex items-center gap-1.5 text-[11px] text-emerald-700"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500"/>{loading ? "Memuat percakapan…" : "Model lokal"}</p></div></div><button onClick={newConversation} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-50 lg:hidden"><Plus size={15}/> Baru</button></div>

          <div className="flex-1 space-y-5 overflow-y-auto bg-[radial-gradient(ellipse_at_top,_rgba(220,245,237,.28),_transparent_55%)] px-4 py-6 sm:px-7">
            {messages.length === 0 && <div className="mx-auto flex min-h-[390px] max-w-xl flex-col items-center justify-center text-center"><div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-700"><MessageCircle size={25}/></div><h2 className="mt-4 text-lg font-semibold text-gray-900">Apa yang ingin Anda diskusikan?</h2><p className="mt-2 max-w-md text-sm leading-6 text-gray-500">Tanyakan ide promosi, harga jual, stok, pencatatan, atau tantangan sehari-hari. Asisten akan menggunakan ringkasan data usaha terverifikasi Anda bila tersedia.</p><div className="mt-6 grid w-full gap-2 sm:grid-cols-1">{starters.map((starter) => <button key={starter} disabled={sending} onClick={() => void sendMessage(undefined, starter)} className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-left text-sm text-gray-600 transition hover:border-teal-200 hover:bg-teal-50/50">{starter}</button>)}</div></div>}
            {messages.map((message) => <div key={message.id} className={`flex items-start gap-3 ${message.sender === "user" ? "flex-row-reverse" : ""}`}><div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${message.sender === "assistant" ? "bg-teal-50 text-teal-700" : "bg-gray-100 text-gray-600"}`}>{message.sender === "assistant" ? <Bot size={17}/> : <UserRound size={16}/>}</div><div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-6 sm:max-w-[75%] ${message.sender === "assistant" ? "rounded-tl-md bg-white text-gray-700 shadow-sm ring-1 ring-gray-100" : "rounded-tr-md bg-teal-800 text-white"}`}><p className="whitespace-pre-wrap">{message.message}</p></div></div>)}
            {sending && <div className="flex items-center gap-3"><div className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-50 text-teal-700"><Bot size={17}/></div><div className="flex items-center gap-2 rounded-2xl rounded-tl-md bg-white px-4 py-3 text-xs text-gray-500 shadow-sm ring-1 ring-gray-100"><LoaderCircle className="animate-spin" size={15}/>Sedang berpikir…</div></div>}
            <div ref={bottomRef}/>
          </div>

          {error && <p className="mx-4 mb-2 rounded-xl bg-rose-50 px-4 py-2.5 text-xs text-rose-700 sm:mx-6">{error}</p>}
          <form onSubmit={(event) => void sendMessage(event)} className="border-t border-gray-100 bg-white p-3 sm:p-5"><div className="flex items-end gap-2 rounded-2xl border border-gray-200 bg-gray-50 p-2 focus-within:border-teal-300 focus-within:ring-2 focus-within:ring-teal-50"><textarea value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void sendMessage(); } }} rows={1} maxLength={4000} placeholder="Tulis pertanyaan untuk asisten…" className="max-h-32 min-h-10 flex-1 resize-y bg-transparent px-2 py-2 text-sm text-gray-800 outline-none placeholder:text-gray-400"/><button disabled={!input.trim() || sending} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-800 text-white transition hover:bg-teal-900 disabled:cursor-not-allowed disabled:bg-gray-300" aria-label="Kirim pesan"><Send size={17}/></button></div><p className="mt-2 text-center text-[10px] text-gray-400">AI berjalan lokal. Periksa kembali saran penting sebelum mengambil keputusan usaha.</p></form>
        </section>
      </div>
    </DashboardLayout>
  );
}
