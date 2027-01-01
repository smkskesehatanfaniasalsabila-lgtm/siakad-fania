"use client";

import { useEffect, useState } from "react";
import { Building2, CheckCircle2, Printer, RefreshCw, Save, Users } from "lucide-react";
import { supabase } from "@/lib/supabase";
import PrintHeaderF4 from "@/components/PrintHeaderF4";
import PrintSignatureF4 from "@/components/PrintSignatureF4";

type RombelRow = {
  id: string;
  name: string;
  level: string;
  major: string;
  homeroom_teacher: string | null;
};

type TeacherRow = {
  id: string;
  full_name?: string | null;
  name?: string | null;
  nama_lengkap?: string | null;
};

function getTeacherName(t: TeacherRow) {
  return (t.full_name || t.name || t.nama_lengkap || "").trim();
}

export default function RombelPage() {
  const [rombels, setRombels] = useState<RombelRow[]>([]);
  const [teachers, setTeachers] = useState<string[]>([]);
  const [studentCounts, setStudentCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedToast, setSavedToast] = useState("");

  const fetchAll = async () => {
    setLoading(true);
    const [rRes, tRes, sRes] = await Promise.all([
      supabase.from("md_rombels").select("*").order("name"),
      supabase.from("md_teachers").select("*"),
      supabase.from("md_students").select("rombel_name, rombel, class_name"),
    ]);

    setRombels(rRes.data || []);

    const tNames = (tRes.data || [])
      .map(getTeacherName)
      .filter((n) => n.length > 0)
      .sort();
    setTeachers(Array.from(new Set(tNames)));

    const counts: Record<string, number> = {};
    (sRes.data || []).forEach((st: { rombel_name?: string | null; rombel?: string | null; class_name?: string | null }) => {
      const rName = (st.rombel_name || st.rombel || st.class_name || "").trim().toUpperCase();
      if (rName) counts[rName] = (counts[rName] || 0) + 1;
    });
    setStudentCounts(counts);
    setLoading(false);
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const handleTeacherChange = (id: string, val: string) => {
    setRombels((prev) =>
      prev.map((r) => (r.id === id ? { ...r, homeroom_teacher: val } : r))
    );
  };

  const handleSaveOne = async (row: RombelRow) => {
    setSavingId(row.id);
    const { error } = await supabase
      .from("md_rombels")
      .update({
        homeroom_teacher: row.homeroom_teacher || "",
        updated_at: new Date().toISOString(),
      })
      .eq("id", row.id);
    setSavingId(null);
    if (!error) {
      setSavedToast(`Wali kelas ${row.name} berhasil disimpan ke Supabase.`);
      setTimeout(() => setSavedToast(""), 2500);
    } else {
      alert("Gagal menyimpan: " + error.message);
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-5">
      <PrintHeaderF4
        title="DAFTAR ROMBONGAN BELAJAR & WALI KELAS"
        subtitle="SMKS Kesehatan Fania Salsabila • Tahun Ajaran 2026/2027"
      />

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2 tabular-nums">
            <Building2 className="h-6 w-6 text-emerald-600" />
            Rombel &amp; Wali Kelas
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Tersinkronisasi langsung dengan database Supabase (16 rombel resmi).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchAll}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#e2e8e5] bg-white hover:bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Muat Ulang
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0f766e] hover:bg-[#115e59] px-3.5 py-2 text-xs font-semibold text-white"
          >
            <Printer className="h-3.5 w-3.5" />
            Cetak F4
          </button>
        </div>
      </div>

      {savedToast && (
        <div className="flex items-center gap-2 rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-medium text-emerald-800 print:hidden">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          {savedToast}
        </div>
      )}

      <div className="bg-white rounded-xl border border-[#e2e8e5] overflow-x-auto print:border-0 print:rounded-none">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-[#e2e8e5] text-[11px] font-semibold uppercase tracking-wider text-slate-600 print:bg-slate-100">
              <th className="py-3 px-4 w-12 text-center border-r border-[#e2e8e5] print:border">No</th>
              <th className="py-3 px-4 border-r border-[#e2e8e5] print:border">Nama Rombel</th>
              <th className="py-3 px-4 border-r border-[#e2e8e5] print:border">Tingkat</th>
              <th className="py-3 px-4 border-r border-[#e2e8e5] print:border">Program Keahlian</th>
              <th className="py-3 px-4 text-center border-r border-[#e2e8e5] print:border">Jml Siswa</th>
              <th className="py-3 px-4 border-r border-[#e2e8e5] print:border">Wali Kelas</th>
              <th className="py-3 px-4 text-center print:hidden">Simpan</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
            {loading ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-slate-400">
                  Memuat data rombel dari Supabase...
                </td>
              </tr>
            ) : (
              rombels.map((r, i) => (
                <tr key={r.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-4 text-center text-slate-500 border-r border-slate-100 print:border">
                    {i + 1}
                  </td>
                  <td className="py-2.5 px-4 font-bold text-slate-900 border-r border-slate-100 print:border">
                    {r.name}
                  </td>
                  <td className="py-2.5 px-4 border-r border-slate-100 print:border">
                    Kelas {r.level}
                  </td>
                  <td className="py-2.5 px-4 border-r border-slate-100 print:border">
                    {r.major}
                  </td>
                  <td className="py-2.5 px-4 text-center border-r border-slate-100 print:border">
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 print:text-slate-900">
                      <Users className="h-3 w-3 print:hidden" />
                      {studentCounts[r.name.toUpperCase()] || 0}
                    </span>
                  </td>
                  <td className="py-2 px-4 border-r border-slate-100 print:border">
                    <select
                      value={r.homeroom_teacher || ""}
                      onChange={(e) => handleTeacherChange(r.id, e.target.value)}
                      className="w-full max-w-xs rounded-lg border border-[#e2e8e5] px-2.5 py-1.5 text-xs bg-white print:hidden"
                    >
                      <option value="">-- Pilih Wali Kelas --</option>
                      {teachers.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                    <span className="hidden print:inline">{r.homeroom_teacher || "-"}</span>
                  </td>
                  <td className="py-2 px-4 text-center print:hidden">
                    <button
                      type="button"
                      disabled={savingId === r.id}
                      onClick={() => handleSaveOne(r)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#0f766e] hover:bg-[#115e59] disabled:opacity-60 px-3 py-1.5 text-[11px] font-semibold text-white"
                    >
                      <Save className="h-3 w-3" />
                      {savingId === r.id ? "..." : "Simpan"}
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
