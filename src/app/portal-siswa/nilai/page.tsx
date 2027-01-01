"use client";

import { useEffect, useState, useMemo } from "react";
import { Award, Printer } from "lucide-react";
import { supabase } from "@/lib/supabase";
import PrintHeaderF4 from "@/components/PrintHeaderF4";
import PrintSignatureF4 from "@/components/PrintSignatureF4";

type GradeRow = {
  id?: string | number;
  subject_code: string;
  tugas: number;
  uts: number;
  uas: number;
  semester?: string | null;
  term?: string | null;
  tahun_ajaran?: string | null;
  academic_year?: string | null;
  final_score?: number | null;
  nilai_akhir?: number | null;
  updated_at?: string | null;
  created_at?: string | null;
};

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
  const [onlyEntered, setOnlyEntered] = useState<boolean>(true);
  const [userPickedSemester, setUserPickedSemester] = useState<boolean>(false);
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
          supabase.from("tr_grades").select("*").eq("student_id", targetId),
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
    const rawSem = String(row?.semester ?? row?.term ?? "").trim();
    const rawTa = String(row?.tahun_ajaran ?? row?.academic_year ?? "").trim();
    const semClean = rawSem
      .replace(/^semester\s*/i, "Semester ")
      .replace(/\bganjil\b/i, "Ganjil")
      .replace(/\bgenap\b/i, "Genap");
    if (!rawTa && !semClean) return "Tanpa Semester";
    if (rawTa && semClean) {
      return semClean.toLowerCase().includes(rawTa.toLowerCase())
        ? semClean
        : `${rawTa} — ${semClean}`;
    }
    return semClean || rawTa;
  };

  const semesterRank = (label: string) => {
    const yr = Number(label.match(/(20\d{2})/)?.[1] ?? 0);
    const semNum = Number(label.match(/semester\s*([1-6])/i)?.[1] ?? 0);
    const half = /ganjil|1/i.test(label) ? 1 : /genap|2/i.test(label) ? 2 : 0;
    return yr * 100 + semNum * 10 + half;
  };

  const semesterOptions = useMemo(() => {
    const set = new Set<string>();
    (grades || []).forEach((g: any) => {
      const label = normalizeSemesterLabel(g);
      if (label) set.add(label);
    });
    return Array.from(set).sort(
      (a, b) => semesterRank(a) - semesterRank(b) || a.localeCompare(b, "id")
    );
  }, [grades]);

  useEffect(() => {
    if (userPickedSemester || semesterOptions.length === 0) return;
    const latest = semesterOptions[semesterOptions.length - 1];
    if (latest) setSelectedSemester(latest);
  }, [semesterOptions, userPickedSemester]);

  const visibleGrades = useMemo(() => {
    const rows = Array.isArray(grades) ? grades : [];
    if (selectedSemester === "ALL") return rows;
    return rows.filter((g: any) => normalizeSemesterLabel(g) === selectedSemester);
  }, [grades, selectedSemester]);

  const hasEnteredGrade = (g: GradeRow) => {
    const vals = [g?.tugas, g?.uts, g?.uas];
    const hasComponent = vals.some(
      (v) => v !== null && v !== undefined && String(v).trim() !== "" && Number(v) > 0
    );
    const finalVal = g?.final_score ?? g?.nilai_akhir;
    const hasFinal =
      finalVal !== null && finalVal !== undefined && String(finalVal).trim() !== "" && Number(finalVal) > 0;
    return hasComponent || hasFinal;
  };

  const calcFinalScore = (g: GradeRow) => {
    const direct = g?.final_score ?? g?.nilai_akhir;
    if (direct !== null && direct !== undefined && String(direct).trim() !== "" && Number.isFinite(Number(direct))) {
      return Number(direct);
    }
    return Math.round(
      Number(g?.tugas ?? 0) * 0.3 + Number(g?.uts ?? 0) * 0.3 + Number(g?.uas ?? 0) * 0.4
    );
  };

  const semesterSummary = useMemo(() => {
    const scores = visibleGrades
      .map((g) => calcFinalScore(g))
      .filter((n) => Number.isFinite(n) && n > 0);
    const avg = scores.length
      ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(2)
      : "0.00";
    const missingCount = visibleGrades.filter((g) => {
      const hasRaw = [g?.tugas, g?.uts, g?.uas].some(
        (v) => v === null || v === undefined || String(v).trim() === "" || Number(v) === 0
      );
      return hasRaw;
    }).length;
    return { totalMapel: visibleGrades.length, avg, missingCount };
  }, [visibleGrades]);

  const groupedGrades = useMemo(() => {
    const rows = Array.isArray(visibleGrades) ? visibleGrades : [];
    const map = new Map<string, GradeRow[]>();
    for (const g of rows) {
      const label = normalizeSemesterLabel(g);
      const list = map.get(label) || [];
      list.push(g);
      map.set(label, list);
    }
    return Array.from(map.entries())
      .sort((a, b) => semesterRank(b[0]) - semesterRank(a[0]) || b[0].localeCompare(a[0], "id"))
      .map(([label, items]) => [
        label,
        [...items].sort((a, b) =>
          (subjectNames[a.subject_code] || a.subject_code || "")
            .trim()
            .localeCompare((subjectNames[b.subject_code] || b.subject_code || "").trim(), "id", {
              sensitivity: "base",
            })
        ),
      ] as [string, GradeRow[]]);
  }, [visibleGrades, subjectNames]);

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
            <select
              aria-label="Pilih Semester"
              value={selectedSemester}
              onChange={(e) => { setUserPickedSemester(true); setSelectedSemester(e.target.value); }}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-teal-600 focus:outline-none"
            >
              <option value="ALL">Semua Semester (2020–2027)</option>
              {semesterOptions.map((sem) => (
                <option key={sem} value={sem}>
                  {sem}
                </option>
              ))}
            </select>
          <button
            type="button"
            onClick={() => { setUserPickedSemester(true); setSelectedSemester("ALL"); }}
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
              onClick={() => { setUserPickedSemester(true); setSelectedSemester(sem); }}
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
              {selectedSemester === "ALL" && (
                <th className="py-3 px-4 border-r border-slate-100">Periode</th>
              )}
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
            ) : visibleGrades.length === 0 ? (
              <tr><td colSpan={7} className="py-10 text-center text-slate-400">Belum ada nilai yang dipublikasikan.</td></tr>
            ) : (
              selectedSemester === "ALL"
                ? groupedGrades.flatMap(([semLabel, rows]) => [
                    <tr key={`group-${semLabel}`} className="bg-emerald-50/70 border-y border-emerald-200/70">
                      <td colSpan={8} className="py-2 px-4 text-[11px] font-bold uppercase tracking-wide text-emerald-900">
                        {semLabel} ({rows.length} mapel)
                      </td>
                    </tr>,
                    ...rows.map((g, idx) => {
                      const akhir = calcFinalScore(g);
                      const pred = getPredicate(akhir);
                      return (
                        <tr key={`${semLabel}-${g.subject_code}-${idx}`} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-4 font-mono font-semibold text-emerald-700 border-r border-slate-100">{g.subject_code}</td>
                          <td className="py-2.5 px-4 text-slate-600 border-r border-slate-100 whitespace-nowrap">{semLabel}</td>
                          <td className="py-2.5 px-4 font-medium text-slate-800 border-r border-slate-100">
                            {subjectNames[g.subject_code] || g.subject_code}
                          </td>
                          <td className="py-2.5 px-4 text-center border-r border-slate-100">{g.tugas ?? 0}</td>
                          <td className="py-2.5 px-4 text-center border-r border-slate-100">{g.uts ?? 0}</td>
                          <td className="py-2.5 px-4 text-center border-r border-slate-100">{g.uas ?? 0}</td>
                          <td className="py-2.5 px-4 text-center font-bold text-slate-900 border-r border-slate-100">{akhir}</td>
                          <td className="py-2.5 px-4 text-center">
                            <span className="inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700">
                              {pred.grade} ({pred.label})
                            </span>
                          </td>
                        </tr>
                      );
                    }),
                  ])
                : visibleGrades.map((g, idx) => {
                    const akhir = calcFinalScore(g);
                    const pred = getPredicate(akhir);
                    return (
                      <tr key={`${normalizeSemesterLabel(g)}-${g.subject_code}-${idx}`} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-4 font-mono font-semibold text-emerald-700 border-r border-slate-100">{g.subject_code}</td>
                        <td className="py-2.5 px-4 font-medium text-slate-800 border-r border-slate-100">
                          {subjectNames[g.subject_code] || g.subject_code}
                        </td>
                        <td className="py-2.5 px-4 text-center border-r border-slate-100">{g.tugas ?? 0}</td>
                        <td className="py-2.5 px-4 text-center border-r border-slate-100">{g.uts ?? 0}</td>
                        <td className="py-2.5 px-4 text-center border-r border-slate-100">{g.uas ?? 0}</td>
                        <td className="py-2.5 px-4 text-center font-bold text-slate-900 border-r border-slate-100">{akhir}</td>
                        <td className="py-2.5 px-4 text-center">
                          <span className="inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700">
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
