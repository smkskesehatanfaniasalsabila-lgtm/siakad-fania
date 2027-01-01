"use client";


import PrintHeaderF4 from "@/components/PrintHeaderF4";
import PrintSignatureF4 from "@/components/PrintSignatureF4";
import BukuAgendaTable from "@/components/BukuAgendaTable";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Plus, Search, Trash2, Pencil, Printer, ClipboardCheck } from "lucide-react";

type Journal = {
  id: string;
  journal_date: string;
  rombel_name: string;
  subject_name: string;
  teacher_name: string | null;
  topic: string;
  present_count: number;
  absent_count: number;
  notes: string | null;
};

const ROMBELS = [
  "X AK", "X FAR-A", "X FAR-B", "X FAR-C", "X KEP-A", "X KEP-B", "X KEP-C",
  "XI AK", "XI FAR-A", "XI FAR-B", "XI KEP-A", "XI KEP-B",
  "XII AK", "XII FAR-A", "XII FAR-B", "XII KEP-A",
];

export default function PresensiPage() {
  const [isStudentBlocked, setIsStudentBlocked] = useState(false);
  useEffect(() => {
    try {
      const raw = localStorage.getItem("siakad_user") || localStorage.getItem("siakad_session");
      const parsed = raw ? JSON.parse(raw) : null;
      const r = String(parsed?.role || "").toUpperCase();
      setSessionRole(r || "ADMIN");
      const sessName = String(parsed?.full_name || parsed?.name || parsed?.user_metadata?.full_name || "").trim();
      if (sessName && r === "GURU") {
        setLockedTeacherName(sessName);
        setTeacherName(sessName);
      }
      if (r === "SISWA") {
        setIsStudentBlocked(true);
        window.location.replace("/portal-siswa/presensi");
      }
    } catch {}
  }, []);
  if (isStudentBlocked) {
    return (
      <div className="p-6 max-w-2xl mx-auto">
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          Halaman input presensi hanya untuk Admin/Guru. Mengalihkan ke rekap presensi siswa...
        </div>
      </div>
    );
  }
  const [items, setItems] = useState<Journal[]>([]);
  const [attendanceRecap, setAttendanceRecap] = useState<
    Array<{ student_id: string; rombel_name: string; status: string; academic_year?: string | null; semester?: string | null; subject_code?: string | null; attendance_date?: string | null }>
  >([]);
  const [recapFilter, setRecapFilter] = useState<"ALL" | "A" | "I" | "S">("ALL");
  const [recapClass, setRecapClass] = useState<string>("ALL");
  const [recapSemester, setRecapSemester] = useState<string>("ACTIVE");
  const [recapTeacher, setRecapTeacher] = useState<string>("ALL");
  const [masterTeachers, setMasterTeachers] = useState<string[]>([]);
  const [sessionRole, setSessionRole] = useState<string>("ADMIN");
  const [lockedTeacherName, setLockedTeacherName] = useState<string>("");
  const [allowedSubjects, setAllowedSubjects] = useState<string[]>([]);
  const [studentNamesMap, setStudentNamesMap] = useState<Record<string, { name: string; rombel: string }>>({});
  const [profileNamesMap, setProfileNamesMap] = useState<Record<string, { name: string; rombel: string }>>({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);

  // Auto-isi form dari tombol "Isi Jurnal" di halaman /jadwal
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const qRombel = params.get("rombel");
      const qSubject = params.get("subject");
      const qOpen = params.get("openForm");
      if (qRombel) setRombelName(qRombel);
      if (qSubject) setSubjectName(qSubject);
      if (qOpen === "1" || qRombel || qSubject) {
        setShowForm(true);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch {}
  }, []);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [today, setToday] = useState("");

  // State form jurnal
  const [journalDate, setJournalDate] = useState("");
  const [rombelName, setRombelName] = useState("X FAR-A");
  const [subjectName, setSubjectName] = useState("");
  const [teacherName, setTeacherName] = useState("");
  const [topic, setTopic] = useState("");
  const [presentCount, setPresentCount] = useState(0);
  const [absentCount, setAbsentCount] = useState(0);
  const [notes, setNotes] = useState("");
  const [jamKe, setJamKe] = useState("");
  const [prStatus, setPrStatus] = useState<"Tidak" | "Ada">("Tidak");
  type RosterStudent = { id: string; name: string; nisn?: string | null };
  const [roster, setRoster] = useState<RosterStudent[]>([]);
  const [rosterSearch, setRosterSearch] = useState("");
  const [availableRombels, setAvailableRombels] = useState<string[]>([]);
  const [attendanceMap, setAttendanceMap] = useState<Record<string, "H" | "S" | "I" | "A">>({});
  const [academicYear, setAcademicYear] = useState("2026/2027");
  const [semesterLabel, setSemesterLabel] = useState("Ganjil");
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
    setJournalDate(now.toISOString().split("T")[0]);
    fetchData();
    if (!isStudentBlocked) {
      supabase
        .from("app_settings")
        .select("tahun_ajaran, semester")
        .limit(1)
        .maybeSingle()
        .then(({ data, error }) => {
          if (error || !data) return;
          if (data.tahun_ajaran) setAcademicYear(String(data.tahun_ajaran));
        }, () => {});
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function loadRoster() {
      const norm = (v: unknown) =>
        String(v ?? "")
          .toLowerCase()
          .replace(/[^a-z0-9]/g, "");
      const targetNorm = norm(rombelName);
      const collected: RosterStudent[] = [];
      const seen = new Set<string>();
      const foundRombels = new Set<string>();

      const { data: mdData, error: mdErr } = await supabase
        .from("md_students")
        .select("*")
        .limit(2000);

      if (!mdErr && Array.isArray(mdData)) {
        for (const r of mdData) {
          const rRombel = String(
            r?.rombel_name ?? r?.rombel ?? r?.kelas ?? r?.class_name ?? ""
          ).trim();
          if (rRombel) foundRombels.add(rRombel);
          if (targetNorm && norm(rRombel) !== targetNorm) continue;

          const name = String(
            r?.full_name ?? r?.student_name ?? r?.nama_siswa ?? r?.nama ?? r?.name ?? ""
          ).trim();
          if (!name) continue;

          const nisnVal = r?.nisn ?? r?.nis ?? null;
          const id = String(r?.id ?? r?.student_id ?? nisnVal ?? name).trim();
          const dedupeKey = String(nisnVal || name).trim().toLowerCase();
          if (seen.has(dedupeKey)) continue;
          seen.add(dedupeKey);

          collected.push({
            id,
            name,
            nisn: nisnVal ? String(nisnVal).trim() : null,
          });
        }
      }

      if (!active) return;
      setAvailableRombels(Array.from(foundRombels).sort((a, b) => a.localeCompare(b, "id")));
      collected.sort((a, b) => a.name.localeCompare(b.name, "id"));
      setRoster(collected);

      const nextMap: Record<string, "H" | "S" | "I" | "A"> = {};
      for (const s of collected) nextMap[s.id] = "H";
      setAttendanceMap(nextMap);
      setPresentCount(collected.length);
      setAbsentCount(0);
    }
    loadRoster();
    return () => {
      active = false;
    };
  }, [rombelName]);

  const [editingRecapRow, setEditingRecapRow] = useState<{
    id?: string;
    student_id: string;
    student_name: string;
    rombel_name: string;
    subject_code: string;
    attendance_date: string;
    academic_year: string;
    semester: string;
    status: "H" | "A" | "I" | "S";
  } | null>(null);
  const [savingRecapEdit, setSavingRecapEdit] = useState(false);

  async function handleSaveRecapEdit() {
    if (!editingRecapRow) return;
    setSavingRecapEdit(true);
    try {
      const payload = {
        student_id: editingRecapRow.student_id,
        rombel_name: editingRecapRow.rombel_name,
        subject_code: editingRecapRow.subject_code || "UMUM",
        attendance_date: editingRecapRow.attendance_date,
        academic_year: editingRecapRow.academic_year || academicYear,
        semester: editingRecapRow.semester || semesterLabel,
        status: editingRecapRow.status,
        updated_at: new Date().toISOString(),
      };
      const { error } = await supabase
        .from("attendance_records")
        .upsert([payload], { onConflict: "student_id,rombel_name,subject_code,attendance_date" });
      if (error) {
        setMessage({ type: "err", text: "Gagal mengubah status absensi: " + error.message });
        return;
      }
      setMessage({ type: "ok", text: "Status absensi " + editingRecapRow.student_name + " diperbarui menjadi " + editingRecapRow.status + "." });
      setEditingRecapRow(null);
      await fetchData();
    } finally {
      setSavingRecapEdit(false);
    }
  }

  
  function canonTeacherKey(raw: string): string {
    return String(raw || "")
      .toLowerCase()
      .replace(/\b(drs?|dra|prof|h|hj|s\.pd|s\.kom|s\.si|s\.sos|s\.e|m\.pd|m\.kom|m\.si|gr|apt|ners)\b/gi, " ")
      .replace(/[^a-z0-9]+/g, " ")
      .trim()
      .replace(/\s+/g, " ");
  }
  function canonClassKey(raw: string): string {
    return String(raw || "").trim().toLowerCase().replace(/\s+/g, " ");
  }

  function setStudentStatus(studentId: string, st: "H" | "S" | "I" | "A") {
    setAttendanceMap((prev) => {
      const next = { ...prev, [studentId]: st };
      let h = 0;
      let ab = 0;
      for (const s of roster) {
        const val = next[s.id] || "H";
        if (val === "H") h++;
        else ab++;
      }
      setPresentCount(h);
      setAbsentCount(ab);
      return next;
    });
  }

  function checkAllPresent() {
    const next: Record<string, "H" | "S" | "I" | "A"> = {};
    for (const s of roster) next[s.id] = "H";
    setAttendanceMap(next);
    setPresentCount(roster.length);
    setAbsentCount(0);
  }

  async function fetchData() {
    setLoading(true);
    const { data, error } = await supabase
      .from("md_journals")
      .select("id, journal_date, rombel_name, subject_name, teacher_name, topic, present_count, absent_count, notes")
      .order("journal_date", { ascending: false })
      .order("created_at", { ascending: false });
      const { data: tRows } = await supabase.from("md_teachers").select("id, full_name, status").order("full_name", { ascending: true }).limit(1000);
      if (Array.isArray(tRows)) {
        const tSet = new Set<string>();
        for (const raw of tRows as Array<{ full_name?: string | null; status?: string | null }>) {
          const st = String(raw.status || "Aktif").trim().toLowerCase();
          if (st === "nonaktif" || st === "inactive") continue;
          const nm = String(raw.full_name || "").trim();
          if (nm) tSet.add(nm);
        }
        setMasterTeachers(Array.from(tSet).sort((a, b) => a.localeCompare(b, "id")));
      }
      const { data: recData, error: recError } = await supabase
        .from("attendance_records").select("student_id, rombel_name, status, academic_year, semester, subject_code, attendance_date")
        .in("status", ["A", "I", "S"])
        .limit(5000);
      if (recError) console.warn("[rekap-audit] recError:", recError.message);
      if (Array.isArray(recData)) {
        setAttendanceRecap(recData as Array<{ student_id: string; rombel_name: string; status: string; academic_year?: string | null; semester?: string | null; subject_code?: string | null; attendance_date?: string | null }>);
        const byClass: Record<string, number> = {};
        for (const r of recData as Array<{ rombel_name?: string }>) {
          const k = String(r.rombel_name || "-").trim();
          byClass[k] = (byClass[k] || 0) + 1;
        }
        console.info("[rekap-audit] attendance_records AIS:", recData.length, byClass, "err:", recError?.message || null);
      }
      const ids = Array.from(
        new Set(
          (recData as Array<{ student_id?: string }>)
            .map((x) => String(x.student_id || "").trim())
            .filter(Boolean)
        )
      );
      if (ids.length > 0) {
        const { data: stRows } = await supabase
          .from("md_students").select("*").limit(2000);
        if (Array.isArray(stRows)) {
          const mapObj: Record<string, { name: string; rombel: string }> = {};
          for (const raw of stRows as Array<Record<string, unknown>>) {
            const id = String(raw.id || "").trim();
            if (!id) continue;
            const name = String(
              raw.full_name || raw.nama_lengkap || raw.name || raw.nama || ""
            ).trim();
            const rombel = String(
              raw.rombel_name || raw.rombel || raw.class_name || raw.kelas || "-"
            ).trim();
            if (name) mapObj[id] = { name, rombel };
          }
          setStudentNamesMap(mapObj);
        }
      
      // Sinkronkan nama guru kanonis dari md_teachers berdasarkan user_profiles.teacher_id
      try {
        const { data: authData } = await supabase.auth.getUser();
        const uid = authData?.user?.id;
        if (uid && Array.isArray(tRows)) {
          const { data: myProf } = await supabase
            .from("user_profiles")
            .select("role, teacher_id, full_name")
            .eq("id", uid)
            .maybeSingle();
          const roleUpper = String(myProf?.role || "").toUpperCase();
          if (roleUpper === "GURU" && myProf?.teacher_id) {
            const matched = (tRows as Array<{ id?: string | number; full_name?: string | null }>).find(
              (t) => String(t.id) === String(myProf.teacher_id)
            );
            const canonicalName = String(matched?.full_name || "").trim();
            if (canonicalName) {
              setLockedTeacherName(canonicalName);
              setTeacherName(canonicalName);
            }
          }
        }
      } catch (e) {
        console.warn("[presensi] sync teacher_id err:", e);
      }

      const { data: profRows, error: profErr } = await supabase.from("user_profiles").select("*").limit(2000);
      if (profErr) console.warn("[rekap] user_profiles err:", profErr.message);
      const pMap: Record<string, { name: string; rombel: string }> = {};
      for (const raw of (profRows || []) as Array<Record<string, unknown>>) {
        const nm = String(raw.full_name || raw.name || raw.nama || raw.email || "").trim();
        const rb = String(raw.rombel_name || raw.rombel || "-").trim();
        for (const k of [raw.id, raw.user_id, raw.student_id]) {
          const key = String(k || "").trim();
          if (key && nm) { pMap[key] = { name: nm, rombel: rb }; pMap[key.toLowerCase()] = { name: nm, rombel: rb }; }
        }
      }
      setProfileNamesMap(pMap);
      console.info("[rekap] counts:", { rec: (recData || []).length, st: (stRows || []).length, prof: (profRows || []).length, sampleId: ids[0] });
      }

    if (error) {
      setMessage({ type: "err", text: "Gagal memuat jurnal: " + error.message });
    } else {
      setItems((data as Journal[]) || []);
    }
    setLoading(false);
  }

  function resetForm() {
    setEditingId(null);
    setJournalDate(new Date().toISOString().split("T")[0]);
    setRombelName("X FAR-A");
    setSubjectName("");
    setTeacherName("");
    setTopic("");
    setPresentCount(0);
    setAbsentCount(0);
    setNotes("");
    setJamKe("");
    setPrStatus("Tidak");
    setShowForm(false);
  }

  function handleEdit(item: Journal) {
    setEditingId(item.id);
    setJournalDate(item.journal_date);
    setRombelName(item.rombel_name);
    setSubjectName(item.subject_name);
    setTeacherName(item.teacher_name || "");
    setTopic(item.topic);
    setPresentCount(item.present_count || 0);
    setAbsentCount(item.absent_count || 0);
    setNotes(item.notes || "");
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    const payload = {
      journal_date: journalDate,
      rombel_name: rombelName,
      subject_name: subjectName.trim(),
      teacher_name: teacherName.trim() || null,
      topic: topic.trim(),
      present_count: Number(presentCount) || 0,
      absent_count: Number(absentCount) || 0,
      notes: [jamKe.trim() ? `Jam Ke: ${jamKe.trim()}` : "", `PR/Tugas: ${prStatus}`, notes.trim()].filter(Boolean).join(" | ") || null,
    };

    if (editingId) {
      const { error } = await supabase
        .from("md_journals")
        .update(payload)
        .eq("id", editingId);

      if (error) {
        setMessage({ type: "err", text: "Gagal memperbarui jurnal: " + error.message });
      } else {
        setMessage({ type: "ok", text: "Presensi & jurnal berhasil diperbarui!" });
        resetForm();
        await fetchData();
      }
    } else {
      const { data: insertedJournal, error } = await supabase
        .from("md_journals")
        .insert([payload])
        .select("id")
        .single();

      if (error) {
        setMessage({ type: "err", text: "Gagal menambah jurnal: " + error.message });
      } else {
        setMessage({ type: "ok", text: "Presensi & jurnal baru berhasil ditambahkan!" });
        resetForm();
        if (roster.length > 0 && journalDate) {
          const rows = roster.map((s) => ({
            student_id: s.id,
            nisn: s.nisn || null,
            rombel_name: rombelName,
            subject_code: subjectName.trim() || "UMUM",
            academic_year: academicYear,
            semester: semesterLabel,
            attendance_date: journalDate,
            status: attendanceMap[s.id] || "H",
            journal_id: (editingId || (typeof insertedJournal !== "undefined" ? insertedJournal?.id : null)) || null,
            updated_at: new Date().toISOString(),
          }));
          const stSummary = rows.reduce<Record<string, number>>((acc, r) => { const k = String(r.status || "H"); acc[k] = (acc[k] || 0) + 1; return acc; }, {});
          console.info("[rekap-audit] upsert rows:", rows.length, stSummary);
          if (editingId) {
            await supabase.from("attendance_records").delete().eq("journal_id", editingId);
          }
          const { error: upsertRecError } = await supabase
            .from("attendance_records").insert(rows);
          if (upsertRecError) console.error("[rekap-audit] upsert attendance_records err:", upsertRecError.message);
        }
        await fetchData();
      }
    }
    setSaving(false);
  }

  async function handleDelete(id: string, subject: string, rombel: string) {
    if (!confirm(`Hapus jurnal "${subject}" kelas ${rombel}?`)) return;
    const { error } = await supabase.from("md_journals").delete().eq("id", id);
    if (!error) {
      setMessage({ type: "ok", text: `Jurnal "${subject}" berhasil dihapus.` });
      setItems((prev) => prev.filter((i) => i.id !== id));
    } else {
      setMessage({ type: "err", text: "Gagal menghapus: " + error.message });
    }
  }

  const filtered = items.filter(
    (i) =>
      i.subject_name.toLowerCase().includes(search.toLowerCase()) ||
      i.rombel_name.toLowerCase().includes(search.toLowerCase()) ||
      i.topic.toLowerCase().includes(search.toLowerCase()) ||
      (i.teacher_name && i.teacher_name.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <>
    <main className="p-6 md:p-10 font-sans print:p-0">
      <div className="mx-auto max-w-6xl space-y-6 print:max-w-none print:space-y-4">
        {/* Kop Surat Resmi (Hanya muncul saat Download/Cetak F4) */}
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
            Rekapitulasi Presensi & Jurnal Mengajar — Tahun Ajaran 2026/2027
          </p>
        </div>

        {/* Header Layar */}
        <header className="print:hidden flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
              Presensi & Jurnal
            </h1>
            <p className="text-sm text-slate-500">
              Catat kehadiran siswa & jurnal mengajar lengkap dengan Edit, Delete, dan Download PDF F4.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-xl border border-[#cfe0da] bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 transition-colors"
            >
              <Printer className="h-4 w-4 text-teal-600" />
              Download PDF / Cetak F4
            </button>
            <button
              onClick={() => {
                if (showForm && !editingId) {
                  resetForm();
                } else {
                  setEditingId(null);
                  setShowForm(true);
                }
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-teal-700 transition-colors"
            >
              <Plus className="h-4 w-4" />
              Tambah Jurnal
            </button>
          </div>
        </header>

        {/* Notifikasi */}
        {message && (
          <div
            className={`print:hidden rounded-xl border p-3 text-sm ${
              message.type === "ok"
                ? "border-emerald-200 bg-[#e0f2ee] text-[#0f766e]"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            {message.text}
          </div>
        )}

        {/* Form Tambah / Edit Jurnal */}
        {showForm && (
          <form
            onSubmit={handleSubmit}
            className="print:hidden rounded-2xl border border-[#cfe0da] bg-white p-6 shadow-sm space-y-4"
          >
            <h2 className="text-base font-semibold text-slate-900">
              {editingId ? "Edit Presensi & Jurnal" : "Form Input Presensi & Jurnal Baru"}
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Tanggal *
                </label>
                <input
                  required
                  type="date"
                  value={journalDate}
                  onChange={(e) => setJournalDate(e.target.value)}
                  className="w-full rounded-xl border border-[#cfe0da] px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
                />
                <datalist id="md-teachers-list">
                  {masterTeachers.map((t) => (<option key={t} value={t} />))}
                </datalist>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Rombel / Kelas *
                </label>
                <select
                  value={rombelName}
                  onChange={(e) => setRombelName(e.target.value)}
                  className="w-full rounded-xl border border-[#cfe0da] px-3 py-2 text-sm focus:border-teal-500 focus:outline-none bg-white"
                >
                  {ROMBELS.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Mata Pelajaran *
                </label>
                <input
                  required
                  value={subjectName}
                  onChange={(e) => setSubjectName(e.target.value)}
                  list={sessionRole === "GURU" && allowedSubjects.length > 0 ? "guru-allowed-subjects" : undefined}
                  placeholder="Contoh: Koding dan KA"
                  className="w-full rounded-xl border border-[#cfe0da] px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
                />
                {sessionRole === "GURU" && allowedSubjects.length > 0 && (
                  <datalist id="guru-allowed-subjects">
                    {allowedSubjects.map((sub) => (<option key={sub} value={sub} />))}
                  </datalist>
                )}
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Guru Pengampu
                </label>
                <input
                  value={sessionRole === "GURU" ? (lockedTeacherName || teacherName) : teacherName}
                  readOnly={sessionRole === "GURU"}
                  disabled={sessionRole === "GURU"}
                  onChange={(e) => { if (sessionRole !== "GURU") setTeacherName(e.target.value); }}
                  list="md-teachers-list"
                  placeholder="Contoh: A. Rahman, S.Kom."
                  className="w-full rounded-xl border border-[#cfe0da] px-3 py-2 text-sm focus:border-teal-500 focus:outline-none disabled:bg-slate-100 disabled:text-slate-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Jumlah Siswa Hadir
                </label>
                <input
                  type="number"
                  min={0}
                  value={presentCount}
                  onChange={(e) => setPresentCount(Number(e.target.value))}
                  className="w-full rounded-xl border border-[#cfe0da] px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Jumlah Tidak Hadir (S/I/A)
                </label>
                <input
                  type="number"
                  min={0}
                  value={absentCount}
                  onChange={(e) => setAbsentCount(Number(e.target.value))}
                  className="w-full rounded-xl border border-[#cfe0da] px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Materi / Pokok Bahasan *
                </label>
                <input
                  required
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="Contoh: Pengenalan Algoritma & Logika Dasar"
                  className="w-full rounded-xl border border-[#cfe0da] px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Catatan (Opsional)
                </label>
                <input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Misal: 1 siswa izin lomba"
                  className="w-full rounded-xl border border-[#cfe0da] px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
                />
              </div>
            </div>
            {/* QUICK-ATTENDANCE-MATRIX */}
            <div className="rounded-xl border border-[#cfe0da] bg-slate-50/60 p-4 space-y-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Absen Cepat per Siswa ({rombelName})
                  </h3>
                  <p className="text-xs text-slate-500">
                    Klik Ceklis Semua Hadir, lalu ubah pengecualian lewat ✓ / S / I / A. Rekap per akun otomatis tampil di Portal Siswa.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    value={rosterSearch}
                    onChange={(e) => setRosterSearch(e.target.value)}
                    placeholder="Cari nama / NISN..."
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={checkAllPresent}
                    className="rounded-lg bg-[#0f766e] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#115e59]"
                  >
                    ✓ Ceklis Semua Hadir
                  </button>
                </div>
              </div>
              <div className="max-h-72 overflow-y-auto rounded-lg border border-[#cfe0da] bg-white">
                <table  className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-[#cfe0da] text-[11px] uppercase text-slate-600 sticky top-0">
                    <tr>
                      <th className="py-2 px-3 w-10">No</th>
                      <th className="py-2 px-3">NISN</th>
                      <th className="py-2 px-3">Nama Siswa</th>
                      <th className="py-2 px-3 text-center">Status (✓ / S / I / A)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {roster.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-6 text-center text-slate-400">
                          Belum ada siswa terdaftar di rombel {rombelName} (atau jumlah hadir/tidak hadir bisa diisi manual di atas).
                          {availableRombels.length > 0 && (
                            <div className="mt-1 text-[11px] text-slate-500">
                              Rombel terdeteksi di md_students: {availableRombels.join(", ")}
                            </div>
                          )}
                        </td>
                      </tr>
                    ) : (
                      roster
                        .filter((s) => {
                          const q = rosterSearch.trim().toLowerCase();
                          if (!q) return true;
                          return (
                            s.name.toLowerCase().includes(q) ||
                            String(s.nisn || "").toLowerCase().includes(q)
                          );
                        })
                        .map((s, i) => {
                          const cur = attendanceMap[s.id] || "H";
                          return (
                            <tr key={s.id} className="hover:bg-slate-50">
                              <td className="py-2 px-3 text-slate-500">{i + 1}</td>
                              <td className="py-2 px-3 font-mono text-slate-600">{s.nisn || "-"}</td>
                              <td className="py-2 px-3 font-medium text-slate-900">{s.name}</td>
                              <td className="py-2 px-3">
                                <div className="flex items-center justify-center gap-1">
                                  {(["H", "S", "I", "A"] as const).map((code) => (
                                    <button
                                      key={code}
                                      type="button"
                                      onClick={() => setStudentStatus(s.id, code)}
                                      className={`px-2.5 py-1 rounded border text-[11px] font-semibold ${
                                        cur === code
                                          ? code === "H"
                                            ? "bg-[#0f766e] text-white border-emerald-600"
                                            : code === "S"
                                            ? "bg-amber-500 text-white border-amber-500"
                                            : code === "I"
                                            ? "bg-sky-600 text-white border-sky-600"
                                            : "bg-rose-600 text-white border-rose-600"
                                          : "bg-white text-slate-700 border-[#cfe0da] hover:bg-slate-100"
                                      }`}
                                    >
                                      {code === "H" ? "✓" : code}
                                    </button>
                                  ))}
                                </div>
                              </td>
                            </tr>
                          );
                        })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
<div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={resetForm}
                className="rounded-xl border border-[#cfe0da] px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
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
                  : "Simpan Jurnal"}
              </button>
            </div>
          </form>
        )}

        {/* Tabel Data Jurnal */}
        <div className="rounded-2xl border border-[#cfe0da] bg-white shadow-sm overflow-hidden print:rounded-none print:border-black print:shadow-none">
          <div className="print:hidden flex items-center justify-between border-b border-slate-100 p-4 gap-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari mapel, kelas, materi, atau guru..."
                className="w-full rounded-xl border border-[#cfe0da] pl-9 pr-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
              />
            </div>
            <span className="text-xs font-medium text-slate-500 inline-flex items-center gap-1.5">
              <ClipboardCheck className="h-4 w-4 text-teal-600" />
              {filtered.length} Jurnal
            </span>
          </div>

          <div className="overflow-x-auto">
            {/* REKAP-SISWA-AIS */}
          {(() => {
            const q = String(search || "").trim().toLowerCase();
            const studentLookup = new Map<string, { name: string; rombel: string }>();
            const studentLookupLower = new Map<string, { name: string; rombel: string }>();
            for (const st of (roster || []) as Array<Record<string, unknown>>) {
              const name = String(st.full_name || st.name || st.nama_lengkap || "").trim();
              const rombel = String(st.rombel_name || st.rombel || st.class_name || "-").trim();
              if (!name) continue;
              for (const k of [st.id, st.student_id, st.nisn]) {
                const key = String(k || "").trim();
                if (!key) continue;
                studentLookup.set(key, { name, rombel });
                studentLookupLower.set(key.toLowerCase(), { name, rombel });
              }
            }

            const counts = { A: 0, I: 0, S: 0 };
            const perStudent = new Map<
              string,
              { student_id: string; name: string; rombel: string; A: number; I: number; S: number }
            >();

            const classOptions = Array.from(
              new Set([
                ...(availableRombels || []),
                ...attendanceRecap.map((x) => String(x.rombel_name || "").trim()).filter(Boolean),
              ])
            ).sort((a, b) => a.localeCompare(b, "id"));

            const journalTeacherMap = new Map<string, string>();
            const teacherOptionsSet = new Set<string>();
            const teacherCanonicalMap = new Map<string, string>();
            for (const mt of masterTeachers) {
              const clean = String(mt || "").trim();
              const k = canonTeacherKey(clean);
              if (!k) continue;
              if (!teacherCanonicalMap.has(k)) teacherCanonicalMap.set(k, clean);
              teacherOptionsSet.add(teacherCanonicalMap.get(k)!);
            }
            for (const j of (items || []) as Array<Record<string, unknown>>) {
              const tName = String(j.teacher_name || "").trim();
              const k = canonTeacherKey(tName);
              const dKey = String(j.journal_date || "").slice(0, 10);
              const rKey = canonClassKey(String(j.rombel_name || ""));
              const sRaw = String(j.subject_name || "").trim().toLowerCase();
              const sCode = sRaw.replace(/[^a-z0-9]+/g, "");
              if (k) {
                const canon = teacherCanonicalMap.get(k) || tName;
                teacherCanonicalMap.set(k, canon);
                teacherOptionsSet.add(canon);
                if (dKey && rKey) {
                  if (sRaw) journalTeacherMap.set(`${dKey}|${rKey}|${sRaw}`, canon);
                  if (sCode) journalTeacherMap.set(`${dKey}|${rKey}|${sCode}`, canon);
                  journalTeacherMap.set(`${dKey}|${rKey}|`, canon);
                }
              }
            }
            const teacherOptions = Array.from(teacherOptionsSet).sort((a, b) => a.localeCompare(b, "id"));
            const activeSemKey = `${String(academicYear || "").trim()}|${String(semesterLabel || "").trim()}`.toLowerCase();

            for (const r of attendanceRecap) {
              const rowClass = String(r.rombel_name || "-").trim();
              if (recapClass !== "ALL" && rowClass.toLowerCase() !== recapClass.toLowerCase()) continue;

              const rowSemKey = `${String(r.academic_year || academicYear || "").trim()}|${String(r.semester || semesterLabel || "").trim()}`.toLowerCase();
              if (recapSemester === "ACTIVE" && activeSemKey !== "|" && rowSemKey !== activeSemKey) continue;

              const dKey = String(r.attendance_date || "").slice(0, 10);
              const rKey = rowClass.toLowerCase();
              const sKey = String(r.subject_code || "").trim().toLowerCase();
              const sRawRec = String(r.subject_code || "").trim().toLowerCase();
              const sCodeRec = sRawRec.replace(/[^a-z0-9]+/g, "");
              const rowTeacher =
                journalTeacherMap.get(`${dKey}|${rKey}|${sRawRec}`) ||
                journalTeacherMap.get(`${dKey}|${rKey}|${sCodeRec}`) ||
                journalTeacherMap.get(`${dKey}|${rKey}|`) ||
                "-";
              const effectiveSelectedTeacher = sessionRole === "GURU" && lockedTeacherName ? lockedTeacherName : recapTeacher;
              const fallbackTeacherKey = effectiveSelectedTeacher !== "ALL" ? canonTeacherKey(effectiveSelectedTeacher) : "";
              const effectiveTeacherKey = canonTeacherKey(rowTeacher) || (rowTeacher === "-" && sessionRole === "GURU" ? canonTeacherKey(lockedTeacherName) : "");
              if (effectiveSelectedTeacher !== "ALL" && effectiveTeacherKey !== fallbackTeacherKey) continue;
              if (recapClass !== "ALL" && canonClassKey(rowClass) !== canonClassKey(recapClass)) continue;
              const stCode = String(r.status || "").toUpperCase();
              if (stCode !== "A" && stCode !== "I" && stCode !== "S") continue;
              const sid = String(r.student_id || "").trim();
              const sidLow = sid.toLowerCase();
              const dbInfo = studentNamesMap[sid] || studentNamesMap[sidLow] || profileNamesMap[sid] || profileNamesMap[sidLow];
              const info = studentLookup.get(sid) || studentLookupLower.get(sidLow);
              const rombel = String(r.rombel_name || dbInfo?.rombel || info?.rombel || "-").trim();
              const shortId = sid ? `ID #${sid.slice(0, 8)}` : "Siswa";
              const name = dbInfo?.name || info?.name || `Siswa (${shortId})`;
              if (q && !`${name} ${rombel}`.toLowerCase().includes(q)) continue;

              counts[stCode] += 1;
              const mapKey = `${sid}|${canonClassKey(rowClass)}|${effectiveSelectedTeacher === "ALL" ? "ALL" : canonTeacherKey(effectiveSelectedTeacher)}`;
              const cur = perStudent.get(mapKey) || {
                student_id: String(r.student_id || ""),
                name,
                rombel,
                A: 0,
                I: 0,
                S: 0,
              };
              cur[stCode] += 1;
              perStudent.set(mapKey, cur);
            }

            const list = Array.from(perStudent.values())
              .filter((row) => {
                if (recapFilter === "ALL") return row.A + row.I + row.S > 0;
                return row[recapFilter] > 0;
              })
              .sort((a, b) => b.A - a.A || b.S - a.S || b.I - a.I || a.name.localeCompare(b.name, "id"));

            return (
              <div className="mb-5 rounded-2xl border border-[#cfe0da] bg-[#f7fbf9] p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-800">
                      Rekap Kehadiran Siswa (Alpa, Izin, Sakit)
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Klik kartu angka untuk menyaring daftar siswa yang perlu ditindaklanjuti.
                    </p>
                  </div>
                  <select
                      value={recapClass}
                      onChange={(e) => setRecapClass(e.target.value)}
                      className="rounded-lg border border-[#cfe0da] bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 focus:border-[#0f766e] focus:outline-none"
                    >
                      <option value="ALL">Semua Kelas</option>
                      {classOptions.map((cls) => (
                        <option key={cls} value={cls}>
                          {cls}
                        </option>
                      ))}
                    </select>
                    <select
                      value={recapSemester}
                      onChange={(e) => setRecapSemester(e.target.value)}
                      className="rounded-lg border border-[#cfe0da] bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 focus:border-[#0f766e] focus:outline-none"
                    >
                      <option value="ACTIVE">Semester Aktif ({academicYear} · {semesterLabel})</option>
                      <option value="ALL">Semua Semester</option>
                    </select>
                    {sessionRole !== "GURU" && (
                      <select
                      value={recapTeacher}
                      onChange={(e) => setRecapTeacher(e.target.value)}
                      className="rounded-lg border border-[#cfe0da] bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 focus:border-[#0f766e] focus:outline-none"
                    >
                      <option value="ALL">Semua Guru</option>
                      {teacherOptions.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                    )}
                    {recapFilter !== "ALL" && (
                    <button
                      type="button"
                      onClick={() => setRecapFilter("ALL")}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Tampilkan Semua
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-3 mb-3">
                  <button
                    type="button"
                    onClick={() => setRecapFilter((prev) => (prev === "A" ? "ALL" : "A"))}
                    className={`rounded-xl border p-3 text-left transition ${
                      recapFilter === "A"
                        ? "border-rose-400 bg-rose-100/80"
                        : "border-rose-200 bg-white hover:bg-rose-50/50"
                    }`}
                  >
                    <div className="text-[11px] font-medium text-rose-700">Total Alpa (A)</div>
                    <div className="mt-0.5 text-xl font-bold text-rose-800">{counts.A}</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRecapFilter((prev) => (prev === "I" ? "ALL" : "I"))}
                    className={`rounded-xl border p-3 text-left transition ${
                      recapFilter === "I"
                        ? "border-sky-400 bg-sky-100/80"
                        : "border-sky-200 bg-white hover:bg-sky-50/50"
                    }`}
                  >
                    <div className="text-[11px] font-medium text-sky-700">Total Izin (I)</div>
                    <div className="mt-0.5 text-xl font-bold text-sky-800">{counts.I}</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRecapFilter((prev) => (prev === "S" ? "ALL" : "S"))}
                    className={`rounded-xl border p-3 text-left transition ${
                      recapFilter === "S"
                        ? "border-amber-400 bg-amber-100/80"
                        : "border-amber-200 bg-white hover:bg-amber-50/50"
                    }`}
                  >
                    <div className="text-[11px] font-medium text-amber-700">Total Sakit (S)</div>
                    <div className="mt-0.5 text-xl font-bold text-amber-800">{counts.S}</div>
                  </button>
                </div>

                {list.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 bg-white px-3 py-3 text-center text-xs text-slate-500">
                    Belum ada catatan Alpa, Izin, atau Sakit pada filter saat ini.
                  </div>
                ) : (
                  <div className="max-h-80 overflow-y-auto rounded-2xl border border-slate-200/80 bg-white shadow-sm">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50/95 backdrop-blur-sm">
                        <tr className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          <th className="py-3 pl-4 pr-3">Nama Siswa</th>
                          <th className="w-32 py-3 px-3">Kelas</th>
                          <th className="w-20 py-3 px-2 text-center text-rose-700">Alpa</th>
                          <th className="w-20 py-3 px-2 text-center text-amber-700">Sakit</th>
                          <th className="w-20 py-3 px-2 text-center text-sky-700">Izin</th>
                          <th className="w-24 py-3 pl-2 pr-4 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {list.map((row) => {
                          const aVal = recapFilter === "ALL" || recapFilter === "A" ? row.A : 0;
                          const sVal = recapFilter === "ALL" || recapFilter === "S" ? row.S : 0;
                          const iVal = recapFilter === "ALL" || recapFilter === "I" ? row.I : 0;
                          return (
                            <tr
                              key={`${row.student_id}-${row.rombel}`}
                              className="group transition-colors hover:bg-teal-50/40"
                            >
                              <td className="py-3 pl-4 pr-3 font-semibold text-slate-800 group-hover:text-teal-900">
                                {row.name}
                              </td>
                              <td className="py-3 px-3">
                                <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 ring-1 ring-inset ring-slate-200/80">
                                  {row.rombel}
                                </span>
                              </td>
                              <td className="py-3 px-2 text-center">
                                {aVal > 0 ? (
                                  <span className="inline-flex h-6 min-w-[24px] items-center justify-center rounded-full bg-rose-50 px-2 text-[11px] font-bold text-rose-700 ring-1 ring-inset ring-rose-200">
                                    {aVal}
                                  </span>
                                ) : (
                                  <span className="text-slate-300 font-medium">0</span>
                                )}
                              </td>
                              <td className="py-3 px-2 text-center">
                                {sVal > 0 ? (
                                  <span className="inline-flex h-6 min-w-[24px] items-center justify-center rounded-full bg-amber-50 px-2 text-[11px] font-bold text-amber-700 ring-1 ring-inset ring-amber-200">
                                    {sVal}
                                  </span>
                                ) : (
                                  <span className="text-slate-300 font-medium">0</span>
                                )}
                              </td>
                              <td className="py-3 px-2 text-center">
                                {iVal > 0 ? (
                                  <span className="inline-flex h-6 min-w-[24px] items-center justify-center rounded-full bg-sky-50 px-2 text-[11px] font-bold text-sky-700 ring-1 ring-inset ring-sky-200">
                                    {iVal}
                                  </span>
                                ) : (
                                  <span className="text-slate-300 font-medium">0</span>
                                )}
                              </td>
                              <td className="py-3 pl-2 pr-4 text-right">
                                <button
                                  type="button"
                                  onClick={() => {
                                    const sample = attendanceRecap.find(
                                      (rec) =>
                                        String(rec.student_id || "").trim() === String(row.student_id || "").trim() &&
                                        canonClassKey(String(rec.rombel_name || "")) === canonClassKey(row.rombel)
                                    );
                                    const fallbackDate = new Date().toISOString().slice(0, 10);
                                    setEditingRecapRow({
                                      student_id: row.student_id,
                                      student_name: row.name,
                                      rombel_name: row.rombel,
                                      subject_code: String(sample?.subject_code || "UMUM"),
                                      attendance_date: String(sample?.attendance_date || fallbackDate).slice(0, 10),
                                      academic_year: String(sample?.academic_year || academicYear),
                                      semester: String(sample?.semester || semesterLabel),
                                      status: (String(sample?.status || "A").toUpperCase() as "H" | "A" | "I" | "S"),
                                    });
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 shadow-2xs transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700"
                                >
                                  Edit
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })()}
          <BukuAgendaTable
            journals={items.map((j) => ({ ...j, date: j.journal_date }))}
            teacherName={teacherName}
            onQuickAdd={(dateStr) => {
              setJournalDate(dateStr);
              setShowForm(true);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
          <table className="w-full text-left text-sm print:text-xs">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 border-b border-slate-100 print:bg-slate-100 print:text-black print:border-black">
                <tr>
                  <th className="px-4 py-3 print:border print:border-black print:py-2 w-12 text-center">No</th>
                  <th className="px-4 py-3 print:border print:border-black print:py-2">Tanggal & Kelas</th>
                  <th className="px-4 py-3 print:border print:border-black print:py-2">Mapel & Guru</th>
                  <th className="px-4 py-3 print:border print:border-black print:py-2">Materi / Pokok Bahasan</th>
                  <th className="px-4 py-3 print:border print:border-black print:py-2 text-center">PR / Tugas</th>
                  <th className="px-4 py-3 print:border print:border-black print:py-2 text-center">Hadir / Absen</th>
                  <th className="print:hidden px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 print:divide-black">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                      Memuat data dari Supabase...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                      Belum ada jurnal mengajar. Klik tombol <b>Tambah Jurnal</b> untuk memulai.
                    </td>
                  </tr>
                ) : (
                  filtered.map((item, idx) => (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 text-center text-slate-500 print:border print:border-black print:py-1.5 print:text-black">
                        {idx + 1}
                      </td>
                      <td className="px-4 py-3 print:border print:border-black print:py-1.5 print:text-black">
                        <div className="font-mono text-xs text-slate-600 print:text-black">{item.journal_date}</div>
                        <span className="mt-0.5 inline-block rounded-lg bg-teal-50 px-2 py-0.5 text-xs font-medium text-teal-700 print:bg-transparent print:p-0 print:text-black">
                          {item.rombel_name}
                        </span>
                      </td>
                      <td className="px-4 py-3 print:border print:border-black print:py-1.5 print:text-black">
                        <div className="font-medium text-slate-900 print:text-black">{item.subject_name}</div>
                        <div className="text-xs text-slate-500 print:text-black">{item.teacher_name || "-"}</div>
                      </td>
                      <td className="px-4 py-3 print:border print:border-black print:py-1.5 print:text-black">
                        <div className="text-slate-800 print:text-black">{item.topic}</div>
                        {item.notes && (
                          <div className="text-xs text-slate-400 print:text-black">{item.notes}</div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center print:border print:border-black print:py-1.5 print:text-black">
                        <span className="text-[#0f766e] font-semibold print:text-black">{item.present_count}</span>
                        {" / "}
                        <span className="text-red-600 font-semibold print:text-black">{item.absent_count}</span>
                      </td>
                      <td className="print:hidden px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => handleEdit(item)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-amber-50 hover:text-amber-600 transition-colors"
                            title="Edit jurnal"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(item.id, item.subject_name, item.rombel_name)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                            title="Hapus jurnal"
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

        {/* Kolom Tanda Tangan Kepala Sekolah */}
        <div className="hidden print:flex justify-end mt-10 pt-4 text-xs">
          <div className="text-center w-64">
            <p>Jambi, {today}</p>
            <p className="mt-1">Kepala SMKS Kesehatan Fania Salsabila,</p>
            <div className="h-16" />
            <p className="font-bold underline">Arvandi, S.Kep.</p>
          </div>
        </div>
      </div>
    </main>
      {editingRecapRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#cfe0da] bg-white p-5 shadow-xl space-y-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Koreksi Status Absensi</h3>
              <p className="text-xs text-slate-500">
                {editingRecapRow.student_name} · {editingRecapRow.rombel_name}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-medium text-slate-600 mb-1">Tanggal</label>
                <input
                  type="date"
                  value={editingRecapRow.attendance_date}
                  onChange={(e) => setEditingRecapRow((prev) => prev ? { ...prev, attendance_date: e.target.value } : null)}
                  className="w-full rounded-lg border border-[#cfe0da] px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-600 mb-1">Kode Mapel</label>
                <input
                  type="text"
                  value={editingRecapRow.subject_code}
                  onChange={(e) => setEditingRecapRow((prev) => prev ? { ...prev, subject_code: e.target.value } : null)}
                  className="w-full rounded-lg border border-[#cfe0da] px-2.5 py-1.5"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Status Baru</label>
              <select
                value={editingRecapRow.status}
                onChange={(e) => setEditingRecapRow((prev) => prev ? { ...prev, status: e.target.value as "H" | "A" | "I" | "S" } : null)}
                className="w-full rounded-lg border border-[#cfe0da] px-3 py-2 text-sm"
              >
                <option value="H">H — Hadir (menghapus dari rekap A/I/S)</option>
                <option value="A">A — Alpa</option>
                <option value="I">I — Izin</option>
                <option value="S">S — Sakit</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingRecapRow(null)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={savingRecapEdit}
                onClick={handleSaveRecapEdit}
                className="rounded-lg bg-[#0f766e] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
              >
                {savingRecapEdit ? "Menyimpan..." : "Simpan Status"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

