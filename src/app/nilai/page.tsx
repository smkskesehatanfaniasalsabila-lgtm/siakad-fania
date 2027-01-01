"use client";

import { useEffect, useState, useMemo } from "react";
import { CheckCircle2, FileSpreadsheet, Printer, RotateCcw, Save, Sparkles, Users } from "lucide-react";
import { supabase } from "@/lib/supabase";
import PrintHeaderF4 from "@/components/PrintHeaderF4";
import PrintSignatureF4 from "@/components/PrintSignatureF4";
import { ACADEMIC_YEARS } from "@/lib/academic-years";

type Student = {
  id: string;
  nisn?: string | null;
  full_name?: string | null;
  name?: string | null;
  nama_lengkap?: string | null;
  rombel_name?: string | null;
  rombel?: string | null;
  class_name?: string | null;
};

type Subject = {
  code: string;
  name: string;
  kktp: number;
};

type ScoreEntry = {
  tugas: number;
  uts: number;
  uas: number;
};

const ROMBELS = [
  "SEMUA",
  "X AK", "X FAR-A", "X FAR-B", "X FAR-C", "X KEP-A", "X KEP-B", "X KEP-C",
  "XI AK", "XI FAR-A", "XI FAR-B", "XI KEP-A", "XI KEP-B",
  "XII AK", "XII FAR-A", "XII FAR-B", "XII KEP-A",
];

function getStudentName(s: Student) {
  return (s.full_name || s.name || s.nama_lengkap || "-").trim();
}

function getStudentRombel(s: Student) {
  return (s.rombel_name || s.rombel || s.class_name || "-").trim();
}

function calcFinal(s: ScoreEntry) {
  return Math.round(s.tugas * 0.3 + s.uts * 0.3 + s.uas * 0.4);
}

function getPredicate(score: number) {
  if (score >= 90) return "A";
  if (score >= 80) return "B";
  if (score >= 70) return "C";
  return "D";
}

export default function NilaiPage() {
  const [rombel, setRombel] = useState("SEMUA");
  const [selectedAcademicYear, setSelectedAcademicYear] = useState<string>("2026/2027");
  const [selectedSemester, setSelectedSemester] = useState<string>("Genap");
  const [academicYearOptions, setAcademicYearOptions] = useState<string[]>(ACADEMIC_YEARS);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [selectedMapel, setSelectedMapel] = useState("");
  const [showAllSubjects, setShowAllSubjects] = useState<boolean>(false);
  const [allStudents, setAllStudents] = useState<Student[]>([]);
  const [scores, setScores] = useState<Record<string, ScoreEntry>>({});
  const [tahunAjaran, setTahunAjaran] = useState("2026/2027");
  const [semester, setSemester] = useState("Genap");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    const loadMaster = async () => {
      setLoading(true);
      const [cfgRes, mapelRes, siswaRes] = await Promise.all([
        supabase.from("app_settings").select("*").eq("id", 1).single(),
        supabase.from("md_subjects").select("code, name, kktp, grade_level").order("code"),
        supabase.from("md_students").select("*").order("full_name", { ascending: true }),
      ]);

      if (cfgRes.data) {
        setTahunAjaran(cfgRes.data.tahun_ajaran || "2026/2027");
        setSemester(cfgRes.data.semester || "Genap");
        const cfgYear = cfgRes.data.tahun_ajaran || "2026/2027";
        setSelectedAcademicYear(cfgYear);
        setAcademicYearOptions((prev) => Array.from(new Set([...prev, cfgYear])).sort());
        setSelectedSemester(cfgRes.data.semester || "Genap");
      }

      if (mapelRes.data && mapelRes.data.length > 0) {
        const list = mapelRes.data.map((m) => ({
          code: m.code,
          name: m.name,
          kktp: Number(m.kktp) || 75,
          grade_level: m.grade_level || "Semua Kelas",
        }));
        setSubjects(list);
        setSelectedMapel(list[0].code);
      }

      setAllStudents(siswaRes.data || []);
      setLoading(false);
    };
    loadMaster();
  }, []);

  useEffect(() => {
    if (!selectedMapel) return;
    const loadGrades = async () => {
      setScores({});
      const { data } = await supabase
        .from("tr_grades")
        .select("student_id, tugas, uts, uas")
        .eq("subject_code", selectedMapel)
        .eq("tahun_ajaran", selectedAcademicYear)
        .eq("semester", selectedSemester);

      const map: Record<string, ScoreEntry> = {};
      (data || []).forEach((row) => {
        map[row.student_id] = {
          tugas: Number(row.tugas) || 0,
          uts: Number(row.uts) || 0,
          uas: Number(row.uas) || 0,
        };
      });
      setScores(map);
    };
    loadGrades();
  }, [selectedMapel, selectedAcademicYear, selectedSemester]);

  const students = allStudents
    .filter((s) => {
      if (rombel === "SEMUA") return true;
      return getStudentRombel(s).toUpperCase() === rombel.toUpperCase();
    })
    .sort((a, b) =>
      String(a.full_name ?? "").trim()
        .localeCompare(String(b.full_name ?? "").trim(), "id", { sensitivity: "base" })
    );

  
  const activeGradeLevel = useMemo(() => {
    if (!rombel || rombel === "SEMUA") return "";
    const token = rombel.trim().split(/[\s_-]+/)[0]?.toUpperCase() || "";
    if (token === "X" || token === "XI" || token === "XII") return token;
    return "";
  }, [rombel]);

  const filteredSubjects = useMemo(() => {
    if (showAllSubjects || !activeGradeLevel) return subjects;
    const matched = subjects.filter((m) => {
      const gl = ((m as Subject & { grade_level?: string }).grade_level || "Semua Kelas").trim();
      return gl === "Semua Kelas" || gl === activeGradeLevel;
    });
    return matched.length > 0 ? matched : subjects;
  }, [subjects, activeGradeLevel, showAllSubjects]);

  const activeSubject = filteredSubjects.find((m: any) => m.code === selectedMapel) || subjects.find((m) => m.code === selectedMapel) || { code: "-", name: "-", kktp: 75 };
  const kktp = activeSubject.kktp;
  useEffect(() => {
    if (filteredSubjects.length === 0) return;
    if (!filteredSubjects.some((m: any) => m.code === selectedMapel)) {
      setSelectedMapel(filteredSubjects[0].code);
    }
  }, [filteredSubjects, selectedMapel]);
  const periode = `TA ${selectedAcademicYear} • Semester ${selectedSemester}`;

  
  const shiftAcademicYear = (year: string, delta: number) => {
    const parts = year.split("/").map((n) => Number(n));
    if (parts.length === 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1])) {
      return `${parts[0] + delta}/${parts[1] + delta}`;
    }
    return year;
  };

  const handleStepPeriod = (direction: "prev" | "next") => {
    if (direction === "next") {
      if (selectedSemester === "Ganjil") {
        setSelectedSemester("Genap");
      } else {
        const nextYear = shiftAcademicYear(selectedAcademicYear, 1);
        setAcademicYearOptions((prev) => Array.from(new Set([...prev, nextYear])).sort());
        setSelectedAcademicYear(nextYear);
        setSelectedSemester("Ganjil");
      }
    } else {
      if (selectedSemester === "Genap") {
        setSelectedSemester("Ganjil");
      } else {
        const prevYear = shiftAcademicYear(selectedAcademicYear, -1);
        setAcademicYearOptions((prev) => Array.from(new Set([...prev, prevYear])).sort());
        setSelectedAcademicYear(prevYear);
        setSelectedSemester("Genap");
      }
    }
  };

  const handleChangeScore = (studentId: string, field: keyof ScoreEntry, val: string) => {
    const num = Math.max(0, Math.min(100, Number(val) || 0));
    setScores((prev) => ({
      ...prev,
      [studentId]: {
        tugas: prev[studentId]?.tugas ?? 0,
        uts: prev[studentId]?.uts ?? 0,
        uas: prev[studentId]?.uas ?? 0,
        [field]: num,
      },
    }));
  };

  const handleSave = async () => {
    if (!selectedMapel || students.length === 0) return;
    setSaving(true);
    const payload = students.map((st) => {
      const entry = scores[st.id] || { tugas: 0, uts: 0, uas: 0 };
      return {
        student_id: String(st.id),
        subject_code: selectedMapel,
        tahun_ajaran: selectedAcademicYear,
        semester: selectedSemester,
        tugas: entry.tugas,
        uts: entry.uts,
        uas: entry.uas,
        updated_at: new Date().toISOString(),
      };
    });

    const { error } = await supabase
      .from("tr_grades")
      .upsert(payload, { onConflict: "student_id,subject_code,tahun_ajaran,semester" });

    setSaving(false);
    if (!error) {
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 3000);
    } else {
      alert("Gagal menyimpan nilai ke Supabase: " + error.message);
    }
  };

  const handleQuickFill = () => {
    const next = { ...scores };
    students.forEach((st) => {
      next[st.id] = { tugas: 85, uts: 80, uas: 88 };
    });
    setScores(next);
  };

  const handleReset = () => {
    const next = { ...scores };
    students.forEach((st) => {
      next[st.id] = { tugas: 0, uts: 0, uas: 0 };
    });
    setScores(next);
  };

  const finals = students.map((st) => calcFinal(scores[st.id] || { tugas: 0, uts: 0, uas: 0 }));
  const avg = finals.length > 0 ? (finals.reduce((a, b) => a + b, 0) / finals.length).toFixed(1) : "0.0";
  const countTuntas = finals.filter((f) => f >= kktp).length;
  const countRemedial = finals.length - countTuntas;

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-5">
      <PrintHeaderF4
        title="LEGER NILAI E-RAPOR"
        subtitle={`${periode} • ${rombel === "SEMUA" ? "Semua Rombel" : `Kelas ${rombel}`} • ${activeSubject.name}`}
      />

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2 tabular-nums">
            <FileSpreadsheet className="h-6 w-6 text-emerald-600" />
            E-Rapor &amp; Penilaian
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Tersimpan di Supabase (Tugas 30%, UTS 30%, UAS 40%) — {periode}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleQuickFill}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#e2e8e5] bg-white hover:bg-slate-50 text-slate-700 px-3 py-2 text-xs font-medium"
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-500" />
            Isi Nilai Cepat
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#e2e8e5] bg-white hover:bg-slate-50 text-slate-700 px-3 py-2 text-xs font-medium"
          >
            <RotateCcw className="h-3.5 w-3.5 text-slate-500" />
            Reset
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg border border-emerald-600 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 disabled:opacity-60 px-3.5 py-2 text-xs font-semibold"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? "Menyimpan..." : "Simpan ke Supabase"}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0f766e] hover:bg-[#115e59] px-3.5 py-2 text-xs font-semibold text-white"
          >
            <Printer className="h-3.5 w-3.5" />
            Cetak Leger F4
          </button>
        </div>
      </div>

      {savedToast && (
        <div className="flex items-center gap-2 rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-medium text-emerald-800 print:hidden">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          Nilai mata pelajaran {activeSubject.name} berhasil disimpan ke Supabase.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 print:hidden">
        <div className="lg:col-span-2 bg-white rounded-xl border border-[#e2e8e5] p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Filter Rombel
            </label>
            <select
              value={rombel}
              onChange={(e) => setRombel(e.target.value)}
              className="w-full rounded-lg border border-[#e2e8e5] px-3 py-2 text-xs bg-white"
            >
              {ROMBELS.map((r) => (
                <option key={r} value={r}>
                  {r === "SEMUA" ? "Semua Siswa (Tampilkan Semua)" : r}
                </option>
              ))}
            </select>
          </div>
            {/* Filter Tahun Ajaran & Semester (Historis & Berikutnya) */}
<div className="flex flex-wrap items-center gap-2">
  <button
    type="button"
    onClick={() => handleStepPeriod("prev")}
    className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
    title="Semester sebelumnya"
  >
    &larr; Prev
  </button>
  <select
    value={selectedAcademicYear}
    onChange={(e) => setSelectedAcademicYear(e.target.value)}
    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
    aria-label="Filter Tahun Ajaran"
  >
    {academicYearOptions.map((yr) => (
      <option key={yr} value={yr}>
        TA {yr}
      </option>
    ))}
  </select>
  <select
    value={selectedSemester}
    onChange={(e) => setSelectedSemester(e.target.value)}
    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
    aria-label="Filter Semester"
  >
    <option value="Ganjil">Semester Ganjil</option>
    <option value="Genap">Semester Genap</option>
  </select>
  <button
    type="button"
    onClick={() => handleStepPeriod("next")}
    className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
    title="Semester berikutnya"
  >
    Next &rarr;
  </button>
  <span
    className={`rounded-full px-2.5 py-1 text-xs font-medium ${
      selectedAcademicYear === tahunAjaran && selectedSemester === semester
        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
        : "bg-amber-50 text-amber-700 border border-amber-200"
    }`}
  >
    {selectedAcademicYear === tahunAjaran && selectedSemester === semester
      ? "Periode Aktif"
      : "Mode Revisi / Periode Lain"}
  </span>
</div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Pilih Mata Pelajaran ({subjects.length})
            </label>
            <select
              value={selectedMapel}
              onChange={(e) => setSelectedMapel(e.target.value)}
              className="w-full rounded-lg border border-[#e2e8e5] px-3 py-2 text-xs bg-white"
            >
              {filteredSubjects.map((m: any) => (
                <option key={m.code} value={m.code}>
                  {m.code} — {m.name} (KKTP: {m.kktp})
                </option>
              ))}
            </select>
  <button
    type="button"
    onClick={() => setShowAllSubjects((v: boolean) => !v)}
    className="mt-1 text-[11px] text-teal-700 hover:underline"
  >
    {showAllSubjects ? "Kunci ke kelas rombel" : "Semua Mapel (Override)"}
  </button>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#e2e8e5] p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold text-slate-500 uppercase">Rata-rata Nilai</p>
            <p className="text-2xl font-bold text-slate-900 mt-0.5 tabular-nums">{avg}</p>
          </div>
          <div className="h-9 w-9 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600">
            <Users className="h-4 w-4" />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#e2e8e5] p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold text-slate-500 uppercase">Ketuntasan (KKTP {kktp})</p>
            <p className="text-sm font-bold mt-1">
              <span className="text-emerald-700">{countTuntas} Tuntas</span>
              <span className="text-slate-300 mx-1.5">•</span>
              <span className="text-rose-600">{countRemedial} Remedial</span>
            </p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-[#e2e8e5] overflow-x-auto print:border-0 print:rounded-none">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-[#e2e8e5] text-[11px] font-semibold uppercase tracking-wider text-slate-600 print:bg-slate-100">
              <th className="py-3 px-3 w-10 text-center border-r border-[#e2e8e5] print:border">No</th>
              <th className="py-3 px-3 border-r border-[#e2e8e5] print:border">NISN</th>
              <th className="py-3 px-3 border-r border-[#e2e8e5] print:border">Nama Peserta Didik</th>
              <th className="py-3 px-3 border-r border-[#e2e8e5] print:border">Rombel</th>
              <th className="py-3 px-3 text-center w-24 border-r border-[#e2e8e5] print:border">Tugas (30%)</th>
              <th className="py-3 px-3 text-center w-24 border-r border-[#e2e8e5] print:border">UTS (30%)</th>
              <th className="py-3 px-3 text-center w-24 border-r border-[#e2e8e5] print:border">UAS (40%)</th>
              <th className="py-3 px-3 text-center w-20 border-r border-[#e2e8e5] print:border">Akhir</th>
              <th className="py-3 px-3 text-center w-16 border-r border-[#e2e8e5] print:border">Pred</th>
              <th className="py-3 px-3 text-center w-28 print:border">Keterangan</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
            {loading ? (
              <tr>
                <td colSpan={10} className="py-10 text-center text-slate-400">
                  Memuat data dari Supabase...
                </td>
              </tr>
            ) : students.length === 0 ? (
              <tr>
                <td colSpan={10} className="py-10 text-center text-slate-400">
                  Tidak ada siswa pada filter <b>{rombel}</b>.
                </td>
              </tr>
            ) : (
              students.map((st, idx) => {
                const entry = scores[st.id] || { tugas: 0, uts: 0, uas: 0 };
                const finalScore = calcFinal(entry);
                const pred = getPredicate(finalScore);
                const tuntas = finalScore >= kktp;
                return (
                  <tr key={st.id} className="hover:bg-slate-50/60">
                    <td className="py-2 px-3 text-center text-slate-500 border-r border-slate-100 print:border">
                      {idx + 1}
                    </td>
                    <td className="py-2 px-3 font-mono border-r border-slate-100 print:border">
                      {st.nisn || "-"}
                    </td>
                    <td className="py-2 px-3 font-semibold text-slate-900 border-r border-slate-100 print:border">
                      {getStudentName(st)}
                    </td>
                    <td className="py-2 px-3 text-slate-600 border-r border-slate-100 print:border">
                      {getStudentRombel(st)}
                    </td>
                    {(["tugas", "uts", "uas"] as const).map((field) => (
                      <td key={field} className="py-1.5 px-2 text-center border-r border-slate-100 print:border">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={entry[field]}
                          onChange={(e) => handleChangeScore(st.id, field, e.target.value)}
                          className="w-16 text-center rounded border border-[#e2e8e5] py-1 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 print:hidden"
                        />
                        <span className="hidden print:inline">{entry[field]}</span>
                      </td>
                    ))}
                    <td className="py-2 px-3 text-center font-bold text-slate-900 border-r border-slate-100 print:border">
                      {finalScore}
                    </td>
                    <td className="py-2 px-3 text-center font-bold text-emerald-700 border-r border-slate-100 print:border print:text-slate-900">
                      {pred}
                    </td>
                    <td className="py-2 px-3 text-center print:border">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold print:bg-transparent print:text-slate-900 print:p-0 ${
                          tuntas ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {tuntas ? "Tuntas" : "Remedial"}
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
