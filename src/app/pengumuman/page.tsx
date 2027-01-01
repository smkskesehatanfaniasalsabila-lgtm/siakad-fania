"use client";

import { useEffect, useState } from "react";
import { Megaphone, Plus, Printer, Trash2, CheckCircle2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import PrintHeaderF4 from "@/components/PrintHeaderF4";

type Announcement = {
  id: string;
  title: string;
  content: string;
  category: string;
  target_role: string;
  created_by: string | null;
  created_at: string;
};

export default function PengumumanPage() {
  const [items, setItems] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState("SISWA");
  const [userName, setUserName] = useState("Admin");

  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("UMUM");
  const [targetRole, setTargetRole] = useState("SEMUA");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    try {
      const raw = localStorage.getItem("siakad_user");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.role) setRole(String(parsed.role).toUpperCase());
        if (parsed?.name) setUserName(parsed.name);
      }
    } catch {}
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("announcements")
      .select("*")
      .order("created_at", { ascending: false });
    setItems((data || []) as Announcement[]);
    setLoading(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    setSaving(true);
    const { error } = await supabase.from("announcements").insert({
      title: title.trim(),
      content: content.trim(),
      category,
      target_role: targetRole,
      created_by: userName,
    });
    setSaving(false);
    if (error) {
      alert("Gagal menyimpan pengumuman: " + error.message);
      return;
    }
    setTitle("");
    setContent("");
    setShowForm(false);
    setMsg("Pengumuman berhasil dipublikasikan.");
    loadData();
    setTimeout(() => setMsg(""), 3000);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus pengumuman ini?")) return;
    const { error } = await supabase.from("announcements").delete().eq("id", id);
    if (!error) loadData();
  };

  const filtered = items.filter(
    (it) => role === "ADMIN" || it.target_role === "SEMUA" || it.target_role === role
  );

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-5">
      <PrintHeaderF4 title="PENGUMUMAN & AGENDA SEKOLAH" subtitle="SMKS Kesehatan Fania Salsabila Jambi" />

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2 tabular-nums">
            <Megaphone className="h-6 w-6 text-emerald-600" />
            Pengumuman Sekolah
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Informasi resmi sekolah, jadwal ujian, kegiatan PKL, dan agenda akademik.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg border border-[#e2e8e5] bg-white hover:bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700"
          >
            <Printer className="h-3.5 w-3.5" />
            Cetak F4
          </button>
          {role === "ADMIN" && (
            <button
              type="button"
              onClick={() => setShowForm((v) => !v)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0f766e] hover:bg-[#115e59] px-3.5 py-2 text-xs font-semibold text-white"
            >
              <Plus className="h-3.5 w-3.5" />
              Buat Pengumuman
            </button>
          )}
        </div>
      </div>

      {msg && (
        <div className="flex items-center gap-2 rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-medium text-emerald-800 print:hidden">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          {msg}
        </div>
      )}

      {role === "ADMIN" && showForm && (
        <form onSubmit={handleSave} className="bg-white rounded-xl border border-[#e2e8e5] p-5 space-y-3 print:hidden">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Judul Pengumuman</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Jadwal Penilaian Akhir Semester Genap"
                className="w-full rounded-lg border border-[#e2e8e5] px-3 py-2 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Kategori</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-lg border border-[#e2e8e5] px-2 py-2 text-xs bg-white"
                >
                  <option value="UMUM">UMUM</option>
                  <option value="AKADEMIK">AKADEMIK</option>
                  <option value="KEUANGAN">KEUANGAN</option>
                  <option value="PKL">PKL</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Sasaran</label>
                <select
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  className="w-full rounded-lg border border-[#e2e8e5] px-2 py-2 text-xs bg-white"
                >
                  <option value="SEMUA">Semua</option>
                  <option value="GURU">Guru</option>
                  <option value="SISWA">Siswa</option>
                </select>
              </div>
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Isi Pengumuman</label>
            <textarea
              required
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Tuliskan rincian pengumuman..."
              className="w-full rounded-lg border border-[#e2e8e5] px-3 py-2 text-xs"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#0f766e] hover:bg-[#115e59] disabled:opacity-60 text-white text-xs font-semibold px-4 py-2"
            >
              {saving ? "Menyimpan..." : "Publikasikan"}
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {loading ? (
          <div className="bg-white rounded-xl border border-[#e2e8e5] p-8 text-center text-xs text-slate-400">
            Memuat pengumuman...
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-xl border border-[#e2e8e5] p-8 text-center text-xs text-slate-400">
            Belum ada pengumuman saat ini.
          </div>
        ) : (
          filtered.map((item) => (
            <div key={item.id} className="bg-white rounded-xl border border-[#e2e8e5] p-5 space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700">
                      {item.category}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-600">
                      Untuk: {item.target_role}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {new Date(item.created_at).toLocaleDateString("id-ID", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                </div>
                {role === "ADMIN" && (
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 print:hidden"
                    title="Hapus"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
              <p className="text-xs text-slate-600 whitespace-pre-line leading-relaxed">{item.content}</p>
              <div className="text-[10px] text-slate-400 pt-1">
                Diposting oleh: <b className="text-slate-600">{item.created_by || "Admin"}</b>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
