"use client";

import { useEffect, useState, useMemo } from "react";
import { Award, Printer } from "lucide-react";
import { supabase } from "@/lib/supabase";
import PrintHeaderF4 from "@/components/PrintHeaderF4";
import PrintSignatureF4 from "@/components/PrintSignatureF4";

type GradeRow = { subject_code: string; tugas: number; uts: number; uas: number };

function getPredicate(score: number) {
  if (score >= 90) return { grade: "A", label: "Sangat Baik" };
  if (score >= 80) return { grade: "B", label: "Baik" };
  if (score >= 70) return { grade: "C", label: "Cukup" };
  return { grade: "D", label: "Perlu Bimbingan" };
}

// DEDUPE-PORTAL-GRADES
const dedupeGrades = <T extends Record<string, any>>(rows: T[]): T[] => {
  const map = new Map<string, T>();
  for (const r of rows || []) {
    const key = [
      String(r.subject_code ?? r.kode_mapel ?? r.subject_id ?? r.subject_name ?? "").trim().toLowerCase(),
      String(r.tahun_ajaran ?? r.academic_year ?? "").trim().toLowerCase(),
      String(r.semester ?? "").trim().toLowerCase(),
    ].join("|||");
    const prev = map.get(key);
    if (!prev) {
      map.set(key, r);
      continue;
    }
    const prevTime = Date.parse(String(prev.updated_at ?? prev.created_at ?? 0)) || 0;
    const nextTime = Date.parse(String(r.updated_at ?? r.created_at ?? 0)) || 0;
    if (nextTime >= prevTime) {
      map.set(key, r);
    }
  }
  return Array.from(map.values());
};

export default function NilaiSiswaPage() {
  const [userName, setUserName] = useState("Peserta Didik");
  const [grades, setGrades] = useState<GradeRow[]>([]);
  const [selectedSemester, setSelectedSemester] = useState<string>("ALL");
  const [subjectNames, setSubjectNames] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const { data: authData } = await supabase.auth.getUser();
      const user = authData?.user;
      if (user) {
        const { data: profile } = await supabase
          .from("user_profiles")
          .select("full_name, student_id")
          .eq("id", user.id)
          .single();

        if (profile?.full_name) setUserName(profile.full_name);
        const targetId = profile?.student_id || user.id;

        const [grRes, subRes] = await Promise.all([
          supabase.from("tr_grades").select("subject_code, tugas, uts, uas").eq("student_id", targetId),
          supabase.from("md_subjects").select("code, name"),
        ]);
        setGrades(dedupeGrades(grRes.data || []));
        const map: Record<string, string> = {};
        (subRes.data || []).forEach((s) => (map[s.code] = s.name));
        setSubjectNames(map);
      }
      setLoading(false);
    };
    load();
  }, []);

  const normalizeSemesterLabel = (row: any) => {
    const sem = String(row?.semester ?? row?.term ?? "").trim();
    const ta = String(row?.tahun_ajaran ?? row?.academic_year ?? "").trim();
    if (!sem && !ta) return "Tanpa Semester";
    if (ta && sem) return `${ta} — ${sem}`;
    return sem || ta;
  };

  const semesterOptions = useMemo(() => {
    const set = new Set<string>();
    (grades || []).forEach((g: any) => {
      const label = normalizeSemesterLabel(g);
      if (label) set.add(label);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, "id"));
  }, [grades]);

  const visibleGrades = useMemo(() => {
    const rows = Array.isArray(grades) ? grades : [];
    if (selectedSemester === "ALL") return rows;
    return rows.filter((g: any) => normalizeSemesterLabel(g) === selectedSemester);
  }, [grades, selectedSemester]);

  const semesterSummary = useMemo(() => {
    const scores = visibleGrades
      .map((g: any) => Number(g?.final_score ?? g?.nilai_akhir ?? g?.score ?? NaN))
      .filter((n) => Number.isFinite(n) && n > 0);
    const avg = scores.length
      ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(2)
      : "0.00";
    const missingCount = visibleGrades.filter((g: any) => {
      const val = g?.final_score ?? g?.nilai_akhir ?? g?.score;
      return val === null || val === undefined || val === "" || Number(val) === 0;
    }).length;
    return { totalMapel: visibleGrades.length, avg, missingCount };
  }, [visibleGrades]);

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-5">
      <PrintHeaderF4 title="KARTU HASIL STUDI (KHS) / E-RAPOR" subtitle={`Peserta Didik: ${userName}`} />

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Award className="h-6 w-6 text-emerald-600" />
            Nilai E-Rapor (KHS)
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">Daftar nilai tugas, UTS, UAS, dan predikat hasil belajar.</p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white"
        >
          <Printer className="h-3.5 w-3.5" />
          Download PDF / Cetak F4
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto print:border-0">
        {/* SEMESTER-AUDIT-BAR */}
      <div className="mb-4 flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 md:flex-row md:items-center md:justify-between print:hidden">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Periode / Semester:
          </span>
          <button
            type="button"
            onClick={() => setSelectedSemester("ALL")}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              selectedSemester === "ALL"
                ? "bg-teal-600 text-white"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
            }`}
          >
            Semua Semester
          </button>
          {semesterOptions.map((sem) => (
            <button
              key={sem}
              type="button"
              onClick={() => setSelectedSemester(sem)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                selectedSemester === sem
                  ? "bg-teal-600 text-white"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
              }`}
            >
              {sem}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="rounded-md bg-white px-2.5 py-1 font-medium text-slate-700 border border-slate-200">
            Mapel: <strong>{semesterSummary.totalMapel}</strong>
          </span>
          <span className="rounded-md bg-white px-2.5 py-1 font-medium text-teal-700 border border-teal-200">
            Rata-rata / IPS: <strong>{semesterSummary.avg}</strong>
          </span>
          <span
            className={`rounded-md px-2.5 py-1 font-medium border ${
              semesterSummary.missingCount > 0
                ? "bg-amber-50 text-amber-800 border-amber-200"
                : "bg-emerald-50 text-emerald-700 border-emerald-200"
            }`}
          >
            {semesterSummary.missingCount > 0
              ? `Nilai Kurang/Kosong: ${semesterSummary.missingCount} mapel`
              : "Nilai Lengkap"}
          </span>
        </div>
      </div>
      <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-600">
              <th className="py-3 px-4 border-r border-slate-100">Kode</th>
              <th className="py-3 px-4 border-r border-slate-100">Mata Pelajaran</th>
              <th className="py-3 px-4 text-center border-r border-slate-100">Tugas (30%)</th>
              <th className="py-3 px-4 text-center border-r border-slate-100">UTS (30%)</th>
              <th className="py-3 px-4 text-center border-r border-slate-100">UAS (40%)</th>
              <th className="py-3 px-4 text-center border-r border-slate-100">Nilai Akhir</th>
              <th className="py-3 px-4 text-center">Predikat</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={7} className="py-10 text-center text-slate-400">Memuat nilai...</td></tr>
            ) : grades.length === 0 ? (
              <tr><td colSpan={7} className="py-10 text-center text-slate-400">Belum ada nilai yang dipublikasikan.</td></tr>
            ) : (
              grades.map((g) => {
                const akhir = Math.round(Number(g.tugas) * 0.3 + Number(g.uts) * 0.3 + Number(g.uas) * 0.4);
                const pred = getPredicate(akhir);
                return (
                  <tr key={g.subject_code} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-4 font-mono font-semibold text-emerald-700 border-r border-slate-100">{g.subject_code}</td>
                    <td className="py-2.5 px-4 font-medium text-slate-900 border-r border-slate-100">{subjectNames[g.subject_code] || g.subject_code}</td>
                    <td className="py-2.5 px-4 text-center border-r border-slate-100">{g.tugas}</td>
                    <td className="py-2.5 px-4 text-center border-r border-slate-100">{g.uts}</td>
                    <td className="py-2.5 px-4 text-center border-r border-slate-100">{g.uas}</td>
                    <td className="py-2.5 px-4 text-center font-bold text-slate-900 border-r border-slate-100">{akhir}</td>
                    <td className="py-2.5 px-4 text-center">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700">
                        {pred.grade} ({pred.label})
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <PrintSignatureF4 />
    </div>
  );
}
