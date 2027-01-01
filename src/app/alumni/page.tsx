"use client";

import { useEffect, useState } from "react";
import { GraduationCap, Printer, Search } from "lucide-react";
import { supabase } from "@/lib/supabase";
import PrintHeaderF4 from "@/components/PrintHeaderF4";

type AlumniRow = {
  id: string;
  name: string;
  nisn: string;
  rombel: string;
  status: string;
};

export default function AlumniPage() {
  const [rows, setRows] = useState<AlumniRow[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const { data } = await supabase.from("md_students").select("*");
      const list: AlumniRow[] = (data || [])
        .map((s: Record<string, unknown>) => ({
          id: String(s.id),
          name: String(s.full_name || s.name || s.nama_lengkap || "-"),
          nisn: String(s.nisn || "-"),
          rombel: String(s.rombel_name || s.rombel || s.class_name || "-"),
          status: String(s.status || "AKTIF").toUpperCase(),
        }))
        .filter((s) => s.status === "LULUS" || s.rombel.toUpperCase().startsWith("XII"))
        .sort((a, b) => a.rombel.localeCompare(b.rombel) || a.name.localeCompare(b.name));
      setRows(list);
      setLoading(false);
    };
    load();
  }, []);

  const filtered = rows.filter(
    (r) =>
      r.name.toLowerCase().includes(search.toLowerCase()) ||
      r.rombel.toLowerCase().includes(search.toLowerCase()) ||
      r.nisn.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-5">
      <PrintHeaderF4 title="DATA ALUMNI & CALON LULUSAN (KELAS XII)" subtitle="SMKS Kesehatan Fania Salsabila Jambi" />

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2 tabular-nums">
            <GraduationCap className="h-6 w-6 text-emerald-600" />
            Alumni &amp; Kelulusan
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Daftar arsip siswa lulusan dan calon lulusan kelas XII ({rows.length} siswa).
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-lg bg-[#0f766e] hover:bg-[#115e59] px-3.5 py-2 text-xs font-semibold text-white"
        >
          <Printer className="h-3.5 w-3.5" />
          Cetak F4
        </button>
      </div>

      <div className="relative max-w-sm print:hidden">
        <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nama, NISN, atau rombel XII..."
          className="w-full rounded-lg border border-[#e2e8e5] bg-white pl-9 pr-3 py-2 text-xs"
        />
      </div>

      <div className="bg-white rounded-xl border border-[#e2e8e5] overflow-x-auto print:border-0">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 border-b border-[#e2e8e5] text-[11px] uppercase text-slate-600">
              <th className="py-3 px-4 w-12 text-center border-r border-slate-100">No</th>
              <th className="py-3 px-4 border-r border-slate-100">NISN</th>
              <th className="py-3 px-4 border-r border-slate-100">Nama Lengkap</th>
              <th className="py-3 px-4 border-r border-slate-100">Rombel Terakhir</th>
              <th className="py-3 px-4 text-center">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={5} className="py-10 text-center text-slate-400">Memuat data alumni...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={5} className="py-10 text-center text-slate-400">Tidak ada data alumni / kelas XII.</td></tr>
            ) : (
              filtered.map((r, i) => (
                <tr key={r.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-4 text-center text-slate-500 border-r border-slate-100">{i + 1}</td>
                  <td className="py-2.5 px-4 font-mono text-slate-700 border-r border-slate-100">{r.nisn}</td>
                  <td className="py-2.5 px-4 font-semibold text-slate-900 border-r border-slate-100">{r.name}</td>
                  <td className="py-2.5 px-4 text-slate-600 border-r border-slate-100">{r.rombel}</td>
                  <td className="py-2.5 px-4 text-center">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        r.status === "LULUS"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-blue-50 text-blue-700"
                      }`}
                    >
                      {r.status === "LULUS" ? "LULUS" : "CALON LULUSAN"}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
