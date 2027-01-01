"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import {
  Search,
  Printer,
  FileBadge2,
  ScrollText,
  Pencil,
  Trash2,
  Plus,
} from "lucide-react";

type Grade = {
  id: string;
  academic_year: string;
  semester: string;
  rombel_name: string;
  student_name: string;
  nisn: string | null;
  subject_name: string;
  knowledge_score: number;
  skill_score: number;
  final_score: number;
  predicate: string | null;
};

type Diploma = {
  id: string;
  student_name: string;
  nisn: string | null;
  major_name: string;
  graduation_year: string;
  certificate_number: string | null;
  graduation_date: string | null;
  status: string;
};

const MAJORS = [
  "Teknologi Farmasi (Layanan Penunjang Kefarmasian Klinis dan Komunitas)",
  "Layanan Kesehatan (Layanan Penunjang Keperawatan dan Caregiving)",
  "Teknik Laboratorium Medik (Layanan Penunjang Laboratorium Medik)",
];

export default function TranskripPage() {
  const [grades, setGrades] = useState<Grade[]>([]);
  const [diplomas, setDiplomas] = useState<Diploma[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStudent, setSelectedStudent] = useState("");
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<"transkrip" | "ijazah">("transkrip");
  const [viewMode, setViewMode] = useState<"matrix" | "grouped">("matrix");
  const [today, setToday] = useState("");

  // State form Ijazah / SKL
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [studentName, setStudentName] = useState("");
  const [nisn, setNisn] = useState("");
  const [majorName, setMajorName] = useState(MAJORS[0]);
  const [graduationYear, setGraduationYear] = useState("2026/2027");
  const [certificateNumber, setCertificateNumber] = useState("");
  const [graduationDate, setGraduationDate] = useState("");
  const [status, setStatus] = useState("LULUS");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    const now = new Date();
    setToday(
      now.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    );
    setGraduationDate(now.toISOString().split("T")[0]);
    fetchAll();
  }, []);

  async function fetchAll() {
    setLoading(true);
    const [gRes, dRes] = await Promise.all([
      supabase
        .from("md_grades")
        .select(
          "id, academic_year, semester, rombel_name, student_name, nisn, subject_name, knowledge_score, skill_score, final_score, predicate"
        )
        .order("academic_year", { ascending: true })
        .order("semester", { ascending: true }),
      supabase
        .from("md_diplomas")
        .select(
          "id, student_name, nisn, major_name, graduation_year, certificate_number, graduation_date, status"
        )
        .order("student_name", { ascending: true }),
    ]);

    if (gRes.error) {
      setMessage({ type: "err", text: "Gagal memuat nilai: " + gRes.error.message });
    } else {
      const gData = (gRes.data as Grade[]) || [];
      setGrades(gData);
      if (!selectedStudent && gData.length > 0) {
        setSelectedStudent(gData[0].student_name);
      }
    }

    if (!dRes.error) {
      setDiplomas((dRes.data as Diploma[]) || []);
    }
    setLoading(false);
  }

  // Daftar nama siswa unik dari tabel nilai & ijazah
  const studentList = useMemo(() => {
    const names = new Set<string>();
    grades.forEach((g) => {
      const n = (g.student_name || "").trim();
      if (n && n !== "Tanpa Nama") names.add(n);
    });
    diplomas.forEach((d) => {
      const n = (d.student_name || "").trim();
      if (n && n !== "Tanpa Nama") names.add(n);
    });
    return Array.from(names).sort();
  }, [grades, diplomas]);

  const filteredStudentList = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return studentList;
    return studentList.filter((name) => (name || "").trim().toLowerCase().includes(q));
  }, [studentList, search]);

  // Semua nilai milik siswa yang dipilih
  const studentGrades = useMemo(
    () => grades.filter((g) => (g.student_name || "").trim().toLowerCase() === selectedStudent.trim().toLowerCase()),
    [grades, selectedStudent]
  );

  // Kelompokkan per Tahun Ajaran + Semester
  const groupedByTerm = useMemo(() => {
    const map: Record<string, Grade[]> = {};
    studentGrades.forEach((g) => {
      const key = `${g.academic_year} — Semester ${g.semester} (${g.rombel_name})`;
      if (!map[key]) map[key] = [];
      map[key].push(g);
    });
    return map;
  }, [studentGrades]);
  const matrixData = useMemo(() => {
    const termOrder = (sem: string) => {
      const s = (sem || "").toLowerCase();
      if (s.includes("1") || s.includes("ganjil")) return 1;
      if (s.includes("2") || s.includes("genap")) return 2;
      const n = Number(sem);
      return Number.isFinite(n) ? n : 99;
    };

    const termKeys = Array.from(
      new Set(studentGrades.map((g) => `${g.academic_year || "-"}|||${g.semester || "-"}`))
    ).sort((a, b) => {
      const [ya, sa] = a.split("|||");
      const [yb, sb] = b.split("|||");
      if (ya !== yb) return ya.localeCompare(yb);
      return termOrder(sa) - termOrder(sb);
    });

    const slots = Array.from({ length: 6 }, (_, i) => {
      const key = termKeys[i];
      if (!key) {
        return {
          key: `empty-s${i + 1}`,
          slot: `S${i + 1}`,
          academic_year: "",
          semester: "",
          isEmpty: true,
        };
      }
      const [academic_year, semester] = key.split("|||");
      return {
        key,
        slot: `S${i + 1}`,
        academic_year,
        semester,
        isEmpty: false,
      };
    });

    const activeKeys = new Set(slots.filter((s) => !s.isEmpty).map((s) => s.key));
    const subjectsMap = new Map<string, Record<string, number>>();

    for (const g of studentGrades) {
      const key = `${g.academic_year || "-"}|||${g.semester || "-"}`;
      if (!activeKeys.has(key)) continue;
      if (!subjectsMap.has(g.subject_name)) subjectsMap.set(g.subject_name, {});
      subjectsMap.get(g.subject_name)![key] = Number(g.final_score || 0);
    }

    const rows = Array.from(subjectsMap.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([subject_name, scoresByTerm]) => {
        const vals = slots
          .filter((s) => !s.isEmpty)
          .map((s) => scoresByTerm[s.key])
          .filter((v): v is number => typeof v === "number" && !Number.isNaN(v));
        const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
        return { subject_name, scoresByTerm, avg };
      });

    const slotAverages = slots.map((s) => {
      if (s.isEmpty) return "-";
      const vals = rows
        .map((r) => r.scoresByTerm[s.key])
        .filter((v): v is number => typeof v === "number" && !Number.isNaN(v));
      return vals.length ? (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2) : "-";
    });

    return { slots, rows, slotAverages };
  }, [studentGrades]);

  // Rata-rata keseluruhan
  const overallAverage = useMemo(() => {
    if (studentGrades.length === 0) return 0;
    const sum = studentGrades.reduce((acc, g) => acc + Number(g.final_score || 0), 0);
    return Number((sum / studentGrades.length).toFixed(2));
  }, [studentGrades]);

  const studentNisn = useMemo(() => {
    const fromDiploma = diplomas.find((d) => (d.student_name || "").trim().toLowerCase() === selectedStudent.trim().toLowerCase())?.nisn;
    const fromGrade = studentGrades.find((g) => g.nisn)?.nisn;
    return fromDiploma || fromGrade || "-";
  }, [diplomas, studentGrades, selectedStudent]);

  const currentDiploma = useMemo(
    () => diplomas.find((d) => (d.student_name || "").trim().toLowerCase() === selectedStudent.trim().toLowerCase()) || null,
    [diplomas, selectedStudent]
  );

  function resetForm() {
    setEditingId(null);
    setStudentName(selectedStudent || "");
    setNisn(studentNisn !== "-" ? studentNisn : "");
    setMajorName(MAJORS[0]);
    setGraduationYear("2026/2027");
    setCertificateNumber("");
    setGraduationDate(new Date().toISOString().split("T")[0]);
    setStatus("LULUS");
    setShowForm(false);
  }

  function handleEditDiploma(d: Diploma) {
    setEditingId(d.id);
    setStudentName(d.student_name);
    setNisn(d.nisn || "");
    setMajorName(d.major_name);
    setGraduationYear(d.graduation_year);
    setCertificateNumber(d.certificate_number || "");
    setGraduationDate(d.graduation_date || "");
    setStatus(d.status || "LULUS");
    setShowForm(true);
    setActiveTab("ijazah");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSubmitDiploma(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    const payload = {
      student_name: studentName.trim(),
      nisn: nisn.trim() || null,
      major_name: majorName,
      graduation_year: graduationYear.trim(),
      certificate_number: certificateNumber.trim() || null,
      graduation_date: graduationDate || null,
      status,
    };

    if (editingId) {
      const { error } = await supabase
        .from("md_diplomas")
        .update(payload)
        .eq("id", editingId);
      if (error) {
        setMessage({ type: "err", text: "Gagal memperbarui data Ijazah/SKL: " + error.message });
      } else {
        setMessage({ type: "ok", text: "Data Ijazah / SKL berhasil diperbarui!" });
        setSelectedStudent(payload.student_name);
        resetForm();
        await fetchAll();
      }
    } else {
      const { error } = await supabase.from("md_diplomas").insert([payload]);
      if (error) {
        setMessage({ type: "err", text: "Gagal menyimpan data Ijazah/SKL: " + error.message });
      } else {
        setMessage({ type: "ok", text: "Data Ijazah / SKL berhasil disimpan!" });
        setSelectedStudent(payload.student_name);
        resetForm();
        await fetchAll();
      }
    }
    setSaving(false);
  }

  async function handleDeleteDiploma(id: string, name: string) {
    if (!confirm(`Hapus data Ijazah / SKL untuk "${name}"?`)) return;
    const { error } = await supabase.from("md_diplomas").delete().eq("id", id);
    if (!error) {
      setMessage({ type: "ok", text: `Data Ijazah / SKL "${name}" berhasil dihapus.` });
      setDiplomas((prev) => prev.filter((d) => d.id !== id));
    } else {
      setMessage({ type: "err", text: "Gagal menghapus: " + error.message });
    }
  }
  
const toNum = (v: unknown): number | null => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(String(v).replace(",", "."));
  return Number.isNaN(n) ? null : n;
};

const extractGradeScore = (r: Record<string, any>): number => {
  const parts = [toNum(r.tugas), toNum(r.uts), toNum(r.uas)].filter(
    (n): n is number => n !== null
  );
  if (parts.length > 0) {
    const avg = parts.reduce((a, b) => a + b, 0) / parts.length;
    return Number(avg.toFixed(2));
  }

  const directCandidates = [
    "final_score", "nilai_akhir", "nilai_rapor", "rapor", "nilai",
    "score", "grade", "avg", "average", "rerata", "rata_rata", "value"
  ];
  for (const k of directCandidates) {
    const n = toNum(r[k]);
    if (n !== null) return Number(n.toFixed(2));
  }
  return 0;
};

const syncFromERapor = async () => {
    try {
      const { data: trRows, error: trErr } = await supabase
        .from("tr_grades")
        .select("*");
      if (trErr) throw trErr;
      if (!trRows || trRows.length === 0) {
        alert("Tidak ada data di tr_grades untuk disinkronkan.");
        return;
      }

      const studentById = new Map<string, { name: string; nisn: string | null; rombel: string | null }>();
      const studentByNisn = new Map<string, { name: string; rombel: string | null }>();
      for (const tbl of ["md_students"]) {
        const { data: stRows, error: stErr } = await supabase.from(tbl).select("*");
        if (!stErr && Array.isArray(stRows) && stRows.length > 0) {
          for (const s of stRows as any[]) {
            const name = (s.full_name ?? s.student_name ?? s.name ?? s.nama ?? "").toString().trim();
            const nisn = (s.nisn ?? s.nis ?? "").toString().trim() || null;
            const rombel =
              (s.rombel_name ?? s.rombel ?? s.class_name ?? s.kelas ?? "").toString().trim() || null;
            if (s.id && name) studentById.set(String(s.id), { name, nisn, rombel });
            if (s.user_id && name && !studentById.has(String(s.user_id))) {
              studentById.set(String(s.user_id), { name, nisn, rombel });
            }
            if (nisn && name) studentByNisn.set(nisn, { name, rombel });
          }
        }
      }

      const { data: subjRows } = await supabase.from("md_subjects").select("*");
      const subjById = new Map<string, string>();
      const subjByCode = new Map<string, string>();
      for (const s of (subjRows || []) as any[]) {
        const label = (s.name ?? s.subject_name ?? s.code ?? "").toString().trim();
        if (s.id && label) subjById.set(String(s.id), label);
        if (s.code && label) subjByCode.set(String(s.code).toUpperCase(), label);
      }

      const { data: existingRows, error: exErr } = await supabase
        .from("md_grades")
        .select("*");
      if (exErr) throw exErr;

      const sample = (existingRows && existingRows[0]) || {};
      const allowedKeys = new Set(Object.keys(sample));
      const hasSchemaSample = allowedKeys.size > 0;
      const pickKey = (candidates: string[]) => candidates.find((k) => allowedKeys.has(k));

      const kStudent = pickKey(["student_name", "nama_siswa"]) ?? "student_name";
      const kNisn = pickKey(["nisn"]) ?? "nisn";
      const kRombel = pickKey(["rombel_name", "rombel", "class_name", "kelas"]) ?? "rombel_name";
      const kYear = pickKey(["academic_year", "tahun_ajaran"]) ?? "academic_year";
      const kSem = pickKey(["semester"]) ?? "semester";
      const kSubject = pickKey(["subject_name", "nama_mapel", "mapel"]) ?? "subject_name";
      const kScore = pickKey(["final_score", "nilai_akhir", "nilai", "score", "grade", "value"]) ?? "final_score";

      const existingByKey = new Map<string, any>();
      for (const r of (existingRows || []) as any[]) {
        const key = [
          (r.nisn ?? r.student_name ?? "").toString().trim().toLowerCase(),
          (r.rombel_name ?? r.rombel ?? "").toString().trim().toLowerCase(),
          (r.academic_year ?? r.tahun_ajaran ?? "").toString().trim().toLowerCase(),
          (r.semester ?? "").toString().trim().toLowerCase(),
          (r.subject_name ?? r.nama_mapel ?? r.mapel ?? "").toString().trim().toLowerCase(),
        ].join("|||");
        existingByKey.set(key, r);
      }

      const toInsert: Record<string, any>[] = [];
      const toUpdate: { id: string; patch: Record<string, any> }[] = [];

      for (const r of trRows as any[]) {
        const stId = (r.student_id ?? r.siswa_id ?? "").toString().trim();
        const rawNisn = (r.nisn ?? r.nis ?? "").toString().trim() || null;
        const matchedById = stId ? studentById.get(stId) : undefined;
        const matchedByNisn = rawNisn ? studentByNisn.get(rawNisn) : undefined;

        const studentName =
          (r.student_name ?? r.nama_siswa ?? r.full_name ?? r.nama ?? "").toString().trim() ||
          matchedById?.name ||
          matchedByNisn?.name ||
          (stId ? `Siswa ${stId.slice(0, 8)}` : "Tanpa Nama");
        const nisn = rawNisn || matchedById?.nisn || null;
        const rombelName =
          (r.rombel_name ?? r.rombel ?? r.class_name ?? r.kelas ?? "").toString().trim() ||
          matchedById?.rombel ||
          matchedByNisn?.rombel ||
          "Tanpa Rombel";
        const academicYear = (r.tahun_ajaran ?? r.academic_year ?? "2026/2027").toString().trim();
        const semester = (r.semester ?? "Ganjil").toString().trim();

        const rawCode = (r.subject_code ?? r.kode_mapel ?? r.code ?? "").toString().trim();
        const rawId = (r.subject_id ?? r.mapel_id ?? "").toString().trim();
        const subjectName =
          (r.subject_name ?? r.nama_mapel ?? r.mapel ?? r.subject ?? "").toString().trim() ||
          (rawId && subjById.get(rawId)) ||
          (rawCode && subjByCode.get(rawCode.toUpperCase())) ||
          rawCode ||
          "Mapel";

        const finalScore = extractGradeScore(r);

        if (!studentName || studentName === "Tanpa Nama" || studentName.startsWith("Siswa ")) continue;
        const key = [
          (nisn ?? studentName).toLowerCase(),
          rombelName.toLowerCase(),
          academicYear.toLowerCase(),
          semester.toLowerCase(),
          subjectName.toLowerCase(),
        ].join("|||");

        const existing = existingByKey.get(key);
        if (existing?.id) {
          const prevScore = toNum(existing[kScore] ?? existing.final_score ?? existing.nilai_akhir ?? existing.score) ?? 0;
          const prevName = (existing[kStudent] ?? existing.student_name ?? "").toString().trim();
          const prevRombel = (existing[kRombel] ?? existing.rombel_name ?? "").toString().trim();
          const patch: Record<string, any> = {};

          if (!prevName || prevName === "Tanpa Nama" || prevName.startsWith("Siswa ")) {
            if (!studentName.startsWith("Siswa ") && studentName !== "Tanpa Nama") {
              patch[kStudent] = studentName;
            }
          }
          if (nisn && !existing[kNisn]) patch[kNisn] = nisn;
          if ((!prevRombel || prevRombel === "Tanpa Rombel") && rombelName !== "Tanpa Rombel") {
            patch[kRombel] = rombelName;
          }
          if (Math.abs(finalScore - prevScore) > 0.001) patch[kScore] = finalScore;

          if (Object.keys(patch).length > 0) {
            toUpdate.push({ id: existing.id, patch });
          }
          continue;
        }

        const row: Record<string, any> = {
          [kStudent]: studentName,
          [kRombel]: rombelName,
          [kYear]: academicYear,
          [kSem]: semester,
          [kSubject]: subjectName,
          [kScore]: finalScore,
        };
        if (nisn && (!hasSchemaSample || allowedKeys.has(kNisn))) {
          row[kNisn] = nisn;
        }
        existingByKey.set(key, { ...row, id: "pending" });
        toInsert.push(row);
      }

      if (toInsert.length > 0) {
        const { error: insErr } = await supabase.from("md_grades").insert(toInsert);
        if (insErr) throw insErr;
      }

      for (const item of toUpdate) {
        const { error: updErr } = await supabase
          .from("md_grades")
          .update(item.patch)
          .eq("id", item.id);
        if (updErr) throw updErr;
      }

      const { data: refreshedGrades, error: refErr } = await supabase
        .from("md_grades")
        .select("*");
      if (!refErr && Array.isArray(refreshedGrades)) {
        setGrades(refreshedGrades as Grade[]);
      }

      alert(
        `Sinkronisasi selesai: ${toInsert.length} baru, ${toUpdate.length} diperbarui (total E-Rapor: ${trRows.length}).`
      );
    } catch (e: any) {
      alert("Gagal sinkron E-Rapor: " + (e?.message || e));
    }
  };

  useEffect(() => {
    const q = (search || "").trim().toLowerCase();
    if (!q) return;
    if (!Array.isArray(filteredStudentList) || filteredStudentList.length === 0) return;

    const currentMatches = filteredStudentList.some(
      (name) => (name || "").trim().toLowerCase() === (selectedStudent || "").trim().toLowerCase()
    );
    if (!currentMatches) {
      setSelectedStudent(filteredStudentList[0]);
    }
  }, [search, filteredStudentList, selectedStudent]);
, [selectedStudent, selectedStudent, grades]);

  return (
    <main className="p-6 md:p-10 font-sans print:p-0">
      <style>{`@media print { @page { size: 215mm 330mm; margin: 10mm; } thead { display: table-header-group; } tr, .print-avoid-break { break-inside: avoid; page-break-inside: avoid; } }`}</style>
      <div className="mx-auto max-w-6xl space-y-6 print:max-w-none print:space-y-4">
        {/* Kop Surat Resmi F4 */}
        <div className="hidden print:block text-center border-b-2 border-black pb-3 mb-4">
          <p className="text-xs uppercase tracking-wider font-semibold">
            Yayasan Pendidikan Kesehatan Fania Salsabila
          </p>
          <h1 className="text-xl font-bold uppercase tracking-wide">
            SMKS Kesehatan Fania Salsabila
          </h1>
          <p className="text-[11px] text-slate-800 mt-0.5">
            Jl. Ir. H. Juanda Lrg. Hasanah I, Simpang III Sipin, Kec. Kota Baru, Kota Jambi 36126 | NPSN: 10506165
          </p>
          <p className="text-xs font-semibold mt-1 uppercase">
            {activeTab === "transkrip"
              ? "Transkrip Nilai Siswa (Semester 1 s.d. Akhir)"
              : "Surat Keterangan Lulus / Draf Ijazah"}
          </p>
        </div>

        {/* Header Layar */}
        <header className="print:hidden flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Transkrip & Ijazah / SKL
            </h1>
            <p className="text-sm text-slate-500">
              Rekap nilai semester 1–6 dan draf Ijazah / SKL siap cetak ukuran F4.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 transition-colors"
            >
              <Printer className="h-4 w-4 text-teal-600" />
              Download PDF / Cetak F4
            </button>
          <button
            type="button"
            onClick={syncFromERapor}
            className="rounded-lg border border-teal-600 bg-white px-3.5 py-2 text-sm font-medium text-teal-700 hover:bg-teal-50"
          >
            Sinkron E-Rapor
          </button>
            <button
              onClick={() => {
                setEditingId(null);
                setStudentName(selectedStudent || "");
                setNisn(studentNisn !== "-" ? studentNisn : "");
                setShowForm(true);
                setActiveTab("ijazah");
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-teal-700 transition-colors"
            >
              <Plus className="h-4 w-4" />
              Input Data Ijazah/SKL
            </button>
          </div>
        </header>

        {/* Notifikasi */}
        {message && (
          <div
            className={`print:hidden rounded-xl border p-3 text-sm ${
              message.type === "ok"
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            {message.text}
          </div>
        )}

        {/* Kontrol Pilih Siswa & Tab */}
        <div className="print:hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1 max-w-xs">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama siswa..."
                className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
              />
            </div>
            <select
              value={selectedStudent}
              onChange={(e) => {
    const val = e.target.value;
    setSelectedStudent(val);
  }}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white focus:border-teal-500 focus:outline-none min-w-[200px]"
            >
              {filteredStudentList.length === 0 ? (
                <option value="">Belum ada data siswa</option>
              ) : (
                filteredStudentList.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            <button
              onClick={() => setActiveTab("transkrip")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                activeTab === "transkrip"
                  ? "bg-white text-teal-700 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <ScrollText className="h-3.5 w-3.5" />
              Transkrip Semester 1–6
            </button>
            <button
              onClick={() => setActiveTab("ijazah")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                activeTab === "ijazah"
                  ? "bg-white text-teal-700 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <FileBadge2 className="h-3.5 w-3.5" />
              Draf Ijazah / SKL
            </button>
          </div>
        </div>

        {/* Form Input / Edit Ijazah */}
        {showForm && (
          <form
            onSubmit={handleSubmitDiploma}
            className="print:hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
          >
            <h2 className="text-base font-semibold text-slate-900">
              {editingId ? "Edit Data Ijazah / SKL" : "Form Tambah Data Ijazah / SKL"}
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Nama Siswa *
                </label>
                <input
                  required
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="Contoh: Siti Aisyah"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  NISN
                </label>
                <input
                  value={nisn}
                  onChange={(e) => setNisn(e.target.value)}
                  placeholder="0091234567"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Nomor Seri Ijazah / SKL
                </label>
                <input
                  value={certificateNumber}
                  onChange={(e) => setCertificateNumber(e.target.value)}
                  placeholder="Contoh: M-SMK/K13/2027/001"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Program / Kompetensi Keahlian *
                </label>
                <select
                  value={majorName}
                  onChange={(e) => setMajorName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white focus:border-teal-500 focus:outline-none"
                >
                  {MAJORS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Tahun Lulus
                </label>
                <input
                  value={graduationYear}
                  onChange={(e) => setGraduationYear(e.target.value)}
                  placeholder="2026/2027"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Tanggal Kelulusan
                </label>
                <input
                  type="date"
                  value={graduationDate}
                  onChange={(e) => setGraduationDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white focus:border-teal-500 focus:outline-none"
                >
                  <option value="LULUS">LULUS</option>
                  <option value="PROSES">PROSES</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={resetForm}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-50"
              >
                {saving
                  ? "Menyimpan..."
                  : editingId
                  ? "Simpan Perubahan"
                  : "Simpan Data Ijazah/SKL"}
              </button>
            </div>
          </form>
        )}

        {/* Konten Tab 1: Transkrip Nilai */}
        {activeTab === "transkrip" && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5 print:rounded-none print:border-0 print:p-0 print:shadow-none">
            {loading ? (
              <p className="text-center text-sm text-slate-400 py-8">Memuat data transkrip...</p>
            ) : !selectedStudent || studentGrades.length === 0 ? (
              <p className="text-center text-sm text-slate-400 py-8">
                Belum ada nilai untuk siswa yang dipilih. Tambahkan nilai terlebih dahulu di menu <b>E-Rapor</b>.
              </p>
            ) : (
              <>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm border-b border-slate-100 pb-4 print:border-black">
                  <div>
                    <span className="text-xs text-slate-500 print:text-black block">Nama Siswa</span>
                    <span className="font-semibold text-slate-900 print:text-black">{selectedStudent}</span>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 print:text-black block">NISN</span>
                    <span className="font-mono text-slate-800 print:text-black">{studentNisn}</span>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 print:text-black block">Rata-rata Keseluruhan</span>
                    <span className="font-bold text-teal-700 print:text-black">{Number(overallAverage || 0).toFixed(2)}</span>
                  </div>
                </div>

                <div className="print:hidden flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <span className="text-xs font-medium text-slate-500">Mode Tampilan Rekap</span>
                  <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setViewMode("matrix")}
                      className={`rounded-md px-2.5 py-1 font-medium ${viewMode === "matrix" ? "bg-white text-teal-700 shadow-sm" : "text-slate-600"}`}
                    >
                      Matriks S1–S6
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode("grouped")}
                      className={`rounded-md px-2.5 py-1 font-medium ${viewMode === "grouped" ? "bg-white text-teal-700 shadow-sm" : "text-slate-600"}`}
                    >
                      Per Semester
                    </button>
                  </div>
                </div>

                {viewMode === "matrix" ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border border-slate-200 print:border-black">
                      <thead className="bg-slate-50 text-slate-700 print:bg-slate-100 print:text-black">
                        <tr>
                          <th className="border border-slate-200 print:border-black px-2 py-2 w-10 text-center">No</th>
                          <th className="border border-slate-200 print:border-black px-3 py-2">Mata Pelajaran</th>
                          {matrixData.slots.map((s) => (
                            <th key={s.key} className="border border-slate-200 print:border-black px-2 py-2 text-center w-16" title={s.isEmpty ? `Belum ada nilai ${s.slot}` : `${s.academic_year} - ${s.semester}`}>
                              {s.slot}
                            </th>
                          ))}
                          <th className="border border-slate-200 print:border-black px-2 py-2 text-center w-16">Rata-rata</th>
                        </tr>
                      </thead>
                      <tbody>
                        {matrixData.rows.map((r, idx) => (
                          <tr key={r.subject_name} className="print-avoid-break">
                            <td className="border border-slate-200 print:border-black px-2 py-1.5 text-center">{idx + 1}</td>
                            <td className="border border-slate-200 print:border-black px-3 py-1.5 font-medium">{r.subject_name}</td>
                            {matrixData.slots.map((s) => {
                              const val = r.scoresByTerm[s.key];
                              return (
                                <td key={s.key} className="border border-slate-200 print:border-black px-2 py-1.5 text-center">
                                  {typeof val === "number" ? val.toFixed(2) : "-"}
                                </td>
                              );
                            })}
                            <td className="border border-slate-200 print:border-black px-2 py-1.5 text-center font-semibold">
                              {r.avg !== null ? r.avg.toFixed(2) : "-"}
                            </td>
                          </tr>
                        ))}
                        <tr className="bg-slate-50 font-semibold print:bg-slate-100 print-avoid-break">
                          <td colSpan={2} className="border border-slate-200 print:border-black px-3 py-1.5 text-right">
                            Rata-rata Semester
                          </td>
                          {matrixData.slotAverages.map((avg, i) => (
                            <td key={i} className="border border-slate-200 print:border-black px-2 py-1.5 text-center">
                              {avg}
                            </td>
                          ))}
                          <td className="border border-slate-200 print:border-black px-2 py-1.5 text-center">
                            {Number(overallAverage || 0).toFixed(2)}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {Object.entries(groupedByTerm).map(([term, rows]) => {
                      const avg = (
                        rows.reduce((acc, r) => acc + Number(r.final_score || 0), 0) / rows.length
                      ).toFixed(2);
                      return (
                        <div key={term} className="space-y-2">
                          <div className="flex items-center justify-between text-xs font-semibold text-slate-700 print:text-black">
                            <span>{term}</span>
                            <span>Rata-rata Semester: {avg}</span>
                          </div>
                          <table className="w-full text-left text-xs border border-slate-200 print:border-black">
                            <thead className="bg-slate-50 text-slate-600 print:bg-slate-100 print:text-black">
                              <tr>
                                <th className="border border-slate-200 print:border-black px-3 py-2 w-10 text-center">No</th>
                                <th className="border border-slate-200 print:border-black px-3 py-2">Mata Pelajaran</th>
                                <th className="border border-slate-200 print:border-black px-3 py-2 text-center w-20">Pengetahuan</th>
                                <th className="border border-slate-200 print:border-black px-3 py-2 text-center w-20">Keterampilan</th>
                                <th className="border border-slate-200 print:border-black px-3 py-2 text-center w-24">Nilai Akhir</th>
                                <th className="border border-slate-200 print:border-black px-3 py-2 text-center w-16">Predikat</th>
                              </tr>
                            </thead>
                            <tbody>
                              {rows.map((r, idx) => (
                                <tr key={r.id}>
                                  <td className="border border-slate-200 print:border-black px-3 py-1.5 text-center">{idx + 1}</td>
                                  <td className="border border-slate-200 print:border-black px-3 py-1.5 font-medium">{r.subject_name}</td>
                                  <td className="border border-slate-200 print:border-black px-3 py-1.5 text-center">{r.knowledge_score}</td>
                                  <td className="border border-slate-200 print:border-black px-3 py-1.5 text-center">{r.skill_score}</td>
                                  <td className="border border-slate-200 print:border-black px-3 py-1.5 text-center font-semibold">{r.final_score}</td>
                                  <td className="border border-slate-200 print:border-black px-3 py-1.5 text-center font-semibold">{r.predicate || "-"}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* Konten Tab 2: Draf Ijazah / SKL */}
        {activeTab === "ijazah" && (
          <div className="space-y-6">
            {/* Pratinjau Ijazah / SKL Siap Cetak */}
            <div className="rounded-2xl border-2 border-slate-300 bg-white p-8 shadow-sm print:rounded-none print:border-2 print:border-black print:shadow-none">
              <div className="text-center space-y-2 mb-6">
                <p className="text-xs font-semibold uppercase tracking-widest text-slate-600 print:text-black">
                  Nomor: {currentDiploma?.certificate_number || "....../SMK-FS/SKL/2027"}
                </p>
                <h2 className="text-xl font-bold uppercase tracking-wide text-slate-900 print:text-black">
                  Surat Keterangan Lulus / Draf Ijazah
                </h2>
              </div>

              <p className="text-sm leading-relaxed text-slate-700 print:text-black">
                Kepala <b>SMKS Kesehatan Fania Salsabila</b> Kota Jambi (NPSN: <b>10506165</b>) menerangkan bahwa:
              </p>

              <table className="my-5 w-full max-w-xl text-sm text-slate-800 print:text-black">
                <tbody>
                  <tr>
                    <td className="py-1 w-48">Nama Lengkap</td>
                    <td className="py-1 font-semibold">: {selectedStudent || "-"}</td>
                  </tr>
                  <tr>
                    <td className="py-1">NISN</td>
                    <td className="py-1 font-mono">: {studentNisn}</td>
                  </tr>
                  <tr>
                    <td className="py-1">Program Keahlian</td>
                    <td className="py-1">: {currentDiploma?.major_name || MAJORS[0]}</td>
                  </tr>
                  <tr>
                    <td className="py-1">Tahun Pelajaran</td>
                    <td className="py-1">: {currentDiploma?.graduation_year || "2026/2027"}</td>
                  </tr>
                  <tr>
                    <td className="py-1">Rata-rata Nilai Transkrip</td>
                    <td className="py-1 font-bold">: {Number(overallAverage || 0).toFixed(2)}</td>
                  </tr>
                  <tr>
                    <td className="py-1">Dinyatakan</td>
                    <td className="py-1 font-bold uppercase text-teal-700 print:text-black">
                      : {currentDiploma?.status || "LULUS"}
                    </td>
                  </tr>
                </tbody>
              </table>

              <p className="text-sm leading-relaxed text-slate-700 print:text-black">
                Surat keterangan ini diterbitkan sebagai dokumen sementara / draf ijazah resmi sampai ijazah asli diterbitkan.
              </p>

              <div className="flex justify-end mt-10 text-sm">
                <div className="text-center w-64">
                  <p>Jambi, {currentDiploma?.graduation_date || today}</p>
                  <p className="mt-1">Kepala SMKS Kesehatan Fania Salsabila,</p>
                  <div className="h-16" />
                  <p className="font-bold underline">Arvandi, S.Kep.</p>
                </div>
              </div>
            </div>

            {/* Daftar Data Ijazah/SKL (Edit & Delete) */}
            <div className="print:hidden rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100 text-xs font-semibold uppercase text-slate-500">
                Daftar Data Ijazah / SKL Tersimpan ({diplomas.length})
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-2.5">Siswa</th>
                      <th className="px-4 py-2.5">No. Seri</th>
                      <th className="px-4 py-2.5">Program Keahlian</th>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {diplomas.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                          Belum ada data Ijazah/SKL tersimpan. Klik <b>Input Data Ijazah/SKL</b> di kanan atas.
                        </td>
                      </tr>
                    ) : (
                      diplomas.map((d) => (
                        <tr key={d.id} className="hover:bg-slate-50">
                          <td className="px-4 py-2.5 font-medium">{d.student_name}</td>
                          <td className="px-4 py-2.5 font-mono text-xs">{d.certificate_number || "-"}</td>
                          <td className="px-4 py-2.5 text-xs text-slate-600">{d.major_name}</td>
                          <td className="px-4 py-2.5">
                            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                              {d.status}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 text-right">
                            <div className="inline-flex gap-1">
                              <button
                                onClick={() => handleEditDiploma(d)}
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-amber-50 hover:text-amber-600"
                                title="Edit"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteDiploma(d.id, d.student_name)}
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                                title="Hapus"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Kolom Tanda Tangan (khusus cetak tab Transkrip) */}
        {activeTab === "transkrip" && (
          <div className="hidden print:flex justify-end mt-10 pt-4 text-xs">
            <div className="text-center w-64">
              <p>Jambi, {today}</p>
              <p className="mt-1">Kepala SMKS Kesehatan Fania Salsabila,</p>
              <div className="h-16" />
              <p className="font-bold underline">Arvandi, S.Kep.</p>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
