"use client";

import { useEffect, useState } from "react";
import { BookOpen, Plus, Printer, RefreshCw, Search, Trash2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import PrintHeaderF4 from "@/components/PrintHeaderF4";
import PrintSignatureF4 from "@/components/PrintSignatureF4";

type SubjectRow = {
  id: string;
  code: string;
  name: string;
  category?: string | null;
  group_name?: string | null;
  major?: string | null;
  jp?: number | null;
  kktp?: number | null;
};

export default function MapelPage() {
  const [subjects, setSubjects] = useState<SubjectRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [groupFilter, setGroupFilter] = useState("SEMUA");
  const [showForm, setShowForm] = useState(false);

  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [group, setGroup] = useState<"Umum" | "Kejuruan" | "Muatan Lokal" | "Mapel Pilihan">("Kejuruan");
  const [major, setMajor] = useState("Semua Jurusan");
  const [jp, setJp] = useState(4);
  const [kktp, setKktp] = useState(75);
  const [gradeLevel, setGradeLevel] = useState<string>("Semua Kelas");
  const [saving, setSaving] = useState(false);

  const fetchSubjects = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("md_subjects")
        .select("*")
        .order("code", { ascending: true });
      if (error) throw error;
      setSubjects(data || []);
    } catch (err) {
      console.error("Gagal memuat mapel:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubjects();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !name.trim()) return;
    setSaving(true);
    try {
      const cat = group === "Umum" ? "UMUM" : group === "Mapel Pilihan" ? "PILIHAN" : "KEJURUAN";
      const { error } = await supabase.from("md_subjects").insert({
        code: code.trim().toUpperCase(),
        name: name.trim(),
        category: cat,
        group_name: group,
        major,
        jp: Number(jp) || 2,
        kktp: Number(kktp) || 75,,
        grade_level: gradeLevel
      });
      if (error) {
        alert("Gagal menyimpan mapel: " + error.message);
      } else {
        setCode("");
        setName("");
        setShowForm(false);
        fetchSubjects();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus mata pelajaran ini dari database?")) return;
    const { error } = await supabase.from("md_subjects").delete().eq("id", id);
    if (!error) fetchSubjects();
  };

  const filtered = subjects.filter((s) => {
    const grp = s.group_name || s.category || "Umum";
    const matchGroup =
      groupFilter === "SEMUA" || grp.toUpperCase() === groupFilter.toUpperCase();
    const matchSearch =
      (s.code || "").toLowerCase().includes(search.toLowerCase()) ||
      (s.name || "").toLowerCase().includes(search.toLowerCase()) ||
      (s.major || "").toLowerCase().includes(search.toLowerCase());
    return matchGroup && matchSearch;
  });

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-5">
      <PrintHeaderF4
        title="STRUKTUR MATA PELAJARAN"
        subtitle="Tahun Ajaran 2026/2027  Semester Genap"
      />

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Master Mata Pelajaran</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Tersinkronisasi langsung ke database Supabase untuk jadwal &amp; E-Rapor.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchSubjects}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Muat Ulang
          </button>
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-2 rounded-lg border border-emerald-600 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 px-3.5 py-2 text-xs font-semibold"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Mapel
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white"
          >
            <Printer className="h-3.5 w-3.5" />
            Cetak F4
          </button>
        </div>
      </div>

      {showForm && (
        <form
          onSubmit={handleAdd}
          className="bg-white rounded-xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-6 gap-3 items-end print:hidden"
        >
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Kode</label>
            <input
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="KJ-FAR4"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Nama Mapel</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Kimia Farmasi"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Kelompok</label>
            <select
              value={group}
              onChange={(e) => setGroup(e.target.value as "Umum" | "Kejuruan" | "Muatan Lokal" | "Mapel Pilihan")}
              className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs bg-white"
            >
              <option value="Umum">Umum</option>
              <option value="Kejuruan">Kejuruan</option>
              <option value="Muatan Lokal">Muatan Lokal</option>
              <option value="Mapel Pilihan">Mapel Pilihan</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Program Keahlian</label>
            <select
              value={major}
              onChange={(e) => setMajor(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs bg-white"
            >
              <option value="Semua Jurusan">Semua Jurusan</option>
              <option value="Teknologi Farmasi">Teknologi Farmasi</option>
              <option value="Layanan Kesehatan">Layanan Kesehatan</option>
              <option value="Teknik Laboratorium Medik">Teknik Laboratorium Medik</option>
            </select>
          </div>
            <div>
  <label className="block text-xs font-medium text-slate-600 mb-1">Kelas</label>
  <select
    value={gradeLevel}
    onChange={(e) => setGradeLevel(e.target.value)}
    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
    aria-label="Tingkat Kelas"
  >
    <option value="Semua Kelas">Semua Kelas</option>
    <option value="X">Kelas X</option>
    <option value="XI">Kelas XI</option>
    <option value="XII">Kelas XII</option>
  </select>
</div>
          <div className="flex gap-2">
            <div className="w-16">
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">JP</label>
              <input
                type="number"
                min={1}
                value={jp}
                onChange={(e) => setJp(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-200 px-2 py-2 text-xs"
              />
            </div>
            <div className="w-16">
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">KKTP</label>
              <input
                type="number"
                min={50}
                max={100}
                value={kktp}
                onChange={(e) => setKktp(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-200 px-2 py-2 text-xs"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold px-3 py-2"
            >
              {saving ? "..." : "Simpan"}
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200 print:hidden">
        <div className="relative flex-1 max-w-sm">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode, nama mapel, atau jurusan..."
            className="w-full rounded-lg border border-slate-200 pl-9 pr-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {["SEMUA", "Umum", "Kejuruan", "Muatan Lokal", "Mapel Pilihan"].map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGroupFilter(g)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                groupFilter === g
                  ? "bg-emerald-600 text-white border-emerald-600"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              }`}
            >
              {g === "SEMUA" ? "Semua" : g}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto print:border-0 print:rounded-none">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-600 print:bg-slate-100">
              <th className="py-3 px-4 w-12 text-center border-r border-slate-200 print:border">No</th>
              <th className="py-3 px-4 border-r border-slate-200 print:border">Kode</th>
              <th className="py-3 px-4 border-r border-slate-200 print:border">Mata Pelajaran</th>
              <th className="py-3 px-4 border-r border-slate-200 print:border">Kelompok</th>
              <th className="py-3 px-4 border-r border-slate-200 print:border">Program Keahlian</th>
              <th className="py-3 px-4 text-center border-r border-slate-200 print:border">JP</th>
              <th className="py-3 px-4 text-center border-r border-slate-200 print:border">KKTP</th>
              <th className="py-3 px-4 text-center print:hidden">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
            {loading ? (
              <tr>
                <td colSpan={8} className="py-10 text-center text-slate-400">
                  Memuat data dari Supabase...
                </td>
              </tr>
            ) : (
              filtered.map((s, i) => (
                <tr key={s.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-4 text-center text-slate-500 border-r border-slate-100 print:border">
                    {i + 1}
                  </td>
                  <td className="py-2.5 px-4 font-mono font-semibold text-emerald-700 border-r border-slate-100 print:border print:text-slate-900">
                    {s.code}
                  </td>
                  <td className="py-2.5 px-4 font-semibold text-slate-900 border-r border-slate-100 print:border">
                    <span className="inline-flex items-center gap-1.5">
                      <BookOpen className="h-3.5 w-3.5 text-emerald-600 print:hidden" />
                      {s.name}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 border-r border-slate-100 print:border">
                    {s.group_name || s.category || "-"}
                  </td>
                  <td className="py-2.5 px-4 border-r border-slate-100 print:border">
                    {s.major || "Semua Jurusan"}
                  </td>
                  <td className="py-2.5 px-4 text-center border-r border-slate-100 print:border">
                    {s.jp ?? 4}
                  </td>
                  <td className="py-2.5 px-4 text-center font-semibold border-r border-slate-100 print:border">
                    {s.kktp ?? 75}
                  </td>
                  <td className="py-2.5 px-4 text-center print:hidden">
                    <button
                      type="button"
                      onClick={() => handleDelete(s.id)}
                      title="Hapus"
                      className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <PrintSignatureF4 />
    </div>
  );
}
